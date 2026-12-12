/**
 * The "new look" toolkit (Dec 2026): faceted low-poly shading, swoosh arcs around fast things, and smooth pose
 * transitions. Switch the low-poly look on with <Stage3D lowPoly>.
 */
import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {useCurrentFrame} from 'remotion';
import {mixPose, type Pose} from './Characters3D';
import {ease} from './materials';

/* ───────── low-poly pass ───────── */
const lowCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const lowOf = (g: THREE.BufferGeometry): THREE.BufferGeometry | null => {
	const hit = lowCache.get(g);
	if (hit) return hit;
	const p = (g as THREE.BufferGeometry & {parameters?: Record<string, number | boolean>}).parameters;
	if (!p) return null;
	let out: THREE.BufferGeometry | null = null;
	if (g.type === 'SphereGeometry') {
		const big = (p.radius as number) > 0.5;
		out = new THREE.SphereGeometry(p.radius as number, Math.min(p.widthSegments as number, big ? 16 : 9), Math.min(p.heightSegments as number, big ? 11 : 6), p.phiStart as number, p.phiLength as number, p.thetaStart as number, p.thetaLength as number);
	} else if (g.type === 'CapsuleGeometry') {
		// three r0.187 names the middle section `height` (older versions: `length`)
		out = new THREE.CapsuleGeometry(p.radius as number, (p.height ?? p.length) as number, 3, 8);
	} else if (g.type === 'CylinderGeometry') {
		out = new THREE.CylinderGeometry(p.radiusTop as number, p.radiusBottom as number, p.height as number, Math.min(p.radialSegments as number, 7), 1, p.openEnded as boolean, p.thetaStart as number, p.thetaLength as number);
	} else if (g.type === 'ConeGeometry') {
		out = new THREE.ConeGeometry(p.radius as number, p.height as number, Math.min(p.radialSegments as number, 6), 1, p.openEnded as boolean, p.thetaStart as number, p.thetaLength as number);
	} else if (g.type === 'TorusGeometry') {
		out = new THREE.TorusGeometry(p.radius as number, p.tube as number, Math.min(p.radialSegments as number, 5), Math.min(p.tubularSegments as number, 10), p.arc as number);
	}
	if (out) lowCache.set(g, out);
	return out;
};
const flatten = (m: THREE.Material) => {
	if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial && !m.userData.flat) {
		(m as THREE.MeshStandardMaterial).flatShading = true;
		m.userData.flat = true;
		m.needsUpdate = true;
	}
};
/** Swaps round geometry for low-segment versions and turns on flat shading, every frame, after the scene has updated. */
export const LowPolyPass: React.FC = () => {
	const scene = useThree((s) => s.scene);
	const frame = useCurrentFrame();
	useLayoutEffect(() => {
		scene.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.isMesh || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh || mesh.userData.keepSmooth) return;
			const low = lowOf(mesh.geometry);
			if (low && mesh.geometry !== low) mesh.geometry = low;
			const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
			mats.forEach(flatten);
		});
	});
	return <group userData={{frame}} />;
};

/* ───────── swoosh arcs ───────── */
const SWOOSH = new THREE.MeshBasicMaterial({color: '#FFFFFF', toneMapped: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide});
/** White curved motion lines around something spinning or flying (cartoon "whoosh"). `k` 0..1 fades them in and out. */
export const Swoosh: React.FC<{r?: number; frame: number; k?: number; count?: number; tilt?: number; spin?: number; tube?: number}> = ({r = 1, frame, k = 1, count = 3, tilt = 0.3, spin = 0.35, tube = 0.025}) => {
	if (k <= 0) return null;
	return (
		<group rotation={[tilt, 0, 0]} scale={0.85 + 0.15 * k}>
			{Array.from({length: count}, (_, i) => (
				<mesh key={i} rotation={[Math.PI / 2, 0, frame * spin + (i * Math.PI * 2) / count]} material={SWOOSH} userData={{keepSmooth: true}}>
					<torusGeometry args={[r * (1 + i * 0.08), tube * r, 4, 24, 0.9 + 0.5 * k]} />
				</mesh>
			))}
		</group>
	);
};
/** Fade envelope for a swoosh: up fast at `start`, holds, fades over the last 4 frames of `dur`. */
export const swooshK = (frame: number, start: number, dur: number) => {
	const t = frame - start;
	if (t < 0 || t > dur) return 0;
	return Math.min(1, t / 2) * Math.min(1, (dur - t) / 4);
};

/* ───────── smooth poses ───────── */
/** Pose at `frame` from keys [[frame, pose], …], blending into each new pose over `blend` frames (no snapping). */
export const poseAt = (frame: number, keys: Array<[number, Pose]>, blend = 5): Pose => {
	let cur = keys[0]![1];
	for (let i = 1; i < keys.length; i++) {
		const [f, p] = keys[i]!;
		if (frame < f) break;
		cur = mixPose(cur, p, ease.inOut(Math.min(1, (frame - f) / blend)));
	}
	return cur;
};

/* ───────── background blur (depth of field) ───────── */
/**
 * Soft background behind whatever the camera is focused on (cinematic close-ups). `focus` = distance in metres from
 * the camera to the sharp plane; `amount` 0..1 = how soft the far background gets. Renders the frame itself
 * (a multisampled render target keeps edges smooth; OutputPass applies the same tone mapping as the normal path).
 */
export const DepthBlur: React.FC<{focus: number; amount?: number}> = ({focus, amount = 1}) => {
	const gl = useThree((s) => s.gl);
	const scene = useThree((s) => s.scene);
	const camera = useThree((s) => s.camera);
	const size = useThree((s) => s.size);
	const fx = useMemo(() => {
		const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
		const composer = new EffectComposer(gl, rt);
		composer.setPixelRatio(1);
		composer.setSize(size.width, size.height);
		composer.addPass(new RenderPass(scene, camera));
		const bokeh = new BokehPass(scene, camera, {focus, aperture: 0.004, maxblur: 0.007});
		composer.addPass(bokeh);
		composer.addPass(new OutputPass());
		return {composer, bokeh};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [gl, scene, camera, size.width, size.height]);
	useEffect(() => () => fx.composer.dispose(), [fx]);
	const u = (fx.bokeh as unknown as {uniforms: Record<string, {value: number}>}).uniforms;
	u.focus!.value = focus;
	u.aperture!.value = 0.006 * amount;
	u.maxblur!.value = 0.014 * amount;
	useFrame(() => {
		fx.composer.render();
	}, 1);
	return null;
};

/* ───────── POLISH: one post stack for the "premium" look ───────── */
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';

export type PolishOpts = {
	/** glow on bright things (lamps, lit windows, coins, sky highlights). 0 = off. */
	bloom?: number;
	/** depth-of-field background blur 0..1 (focus = Stage3D focus/target distance). */
	blur?: number;
	/** vignette 0..1 */
	vignette?: number;
	/** film grain 0..1 */
	grain?: number;
	/** colour grade: warm highlights / teal shadows strength 0..1 */
	grade?: number;
	/** screen-space motion blur: dir = pixels of smear this frame [x, y] (from cameraBlur), zoom = radial smear. */
	motion?: {dx: number; dy: number; zoom: number};
	/** Per-scene colour grade (Look3D GRADES[..].post): shadow/highlight tints, saturation, soft white cap, contrast. Neutral when unset. */
	look?: {shadows: [number, number, number]; highlights: [number, number, number]; sat: number; whiteCap: number; contrast: number};
};
export const POLISH: PolishOpts = {bloom: 0.3, vignette: 0.3, grain: 0.2, grade: 0.45};

const FinishShader = {
	uniforms: {tDiffuse: {value: null}, res: {value: new THREE.Vector2(1080, 1920)}, dir: {value: new THREE.Vector2()}, zoom: {value: 0}, vig: {value: 0}, grain: {value: 0}, grade: {value: 0}, seed: {value: 0}, lsh: {value: new THREE.Vector3(1, 1, 1)}, lhi: {value: new THREE.Vector3(1, 1, 1)}, lsat: {value: 1}, lcap: {value: 0}, lcon: {value: 1}},
	vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
	fragmentShader: `
uniform sampler2D tDiffuse; uniform vec2 res; uniform vec2 dir; uniform float zoom; uniform float vig; uniform float grain; uniform float grade; uniform float seed; uniform vec3 lsh; uniform vec3 lhi; uniform float lsat; uniform float lcap; uniform float lcon;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + seed) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  vec4 c = vec4(0.0);
  vec2 d = dir / res;
  vec2 rz = (uv - 0.5) * zoom;
  float n = (length(dir) > 0.5 || abs(zoom) > 0.002) ? 12.0 : 1.0;
  for (int i = 0; i < 12; i++) {
    if (float(i) >= n) break;
    float t = n > 1.0 ? (float(i) / (n - 1.0) - 0.5) : 0.0;
    c += texture2D(tDiffuse, uv + d * t + rz * t);
  }
  c /= n;
  vec3 col = c.rgb;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, col * mix(vec3(0.92, 1.0, 1.06), vec3(1.07, 1.0, 0.9), smoothstep(0.2, 0.8, l)), grade);
  col = mix(vec3(l), col, 1.0 + 0.12 * grade);
  col = (col - 0.5) * (1.0 + 0.12 * grade) + 0.5;
  float ll = dot(col, vec3(0.299, 0.587, 0.114));
  col *= mix(lsh, lhi, smoothstep(0.15, 0.75, ll));
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, lsat);
  col = (col - 0.5) * lcon + 0.5;
  // soft white cap: highlights roll off towards ~0.92 instead of clipping to pure white
  vec3 over = max(col - 0.78, 0.0);
  col = mix(col, col - over + over / (1.0 + over * 4.0), lcap);
  float v = smoothstep(0.85, 0.25, length((uv - 0.5) * vec2(0.9, 1.1)));
  col *= mix(1.0, v, vig);
  col += (h(uv * res) - 0.5) * 0.06 * grain;
  gl_FragColor = vec4(col, c.a);
}`,
};

/** Renders the frame through bloom / depth blur / motion blur / grade / vignette / grain. Replaces DepthBlur. */
export const Polish: React.FC<{opts: PolishOpts; focus: number}> = ({opts, focus}) => {
	const gl = useThree((s) => s.gl);
	const scene = useThree((s) => s.scene);
	const camera = useThree((s) => s.camera);
	const size = useThree((s) => s.size);
	const frame = useCurrentFrame();
	const fx = useMemo(() => {
		const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
		const composer = new EffectComposer(gl, rt);
		composer.setPixelRatio(1);
		composer.setSize(size.width, size.height);
		composer.addPass(new RenderPass(scene, camera));
		const bokeh = new BokehPass(scene, camera, {focus, aperture: 0.004, maxblur: 0.007});
		composer.addPass(bokeh);
		// threshold 1.8 (was 1.15): sunlit white pavement, shop windows and yellow shirts were blooming into a white haze
		const bloom = new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.3, 0.25, 1.8);
		composer.addPass(bloom);
		composer.addPass(new OutputPass());
		const fin = new ShaderPass(FinishShader);
		composer.addPass(fin);
		return {composer, bokeh, bloom, fin};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [gl, scene, camera, size.width, size.height]);
	useEffect(() => () => fx.composer.dispose(), [fx]);
	const b = opts.blur ?? 0;
	fx.bokeh.enabled = b > 0;
	const u = (fx.bokeh as unknown as {uniforms: Record<string, {value: number}>}).uniforms;
	u.focus!.value = focus;
	u.aperture!.value = 0.006 * b;
	u.maxblur!.value = 0.014 * b;
	fx.bloom.enabled = (opts.bloom ?? 0) > 0;
	fx.bloom.strength = Math.min(opts.bloom ?? 0, 0.35); // capped: strong bloom reads as a white flash on phones
	const fu = fx.fin.uniforms as Record<string, {value: unknown}>;
	(fu.res!.value as THREE.Vector2).set(size.width, size.height);
	(fu.dir!.value as THREE.Vector2).set(opts.motion?.dx ?? 0, opts.motion?.dy ?? 0);
	fu.zoom!.value = opts.motion?.zoom ?? 0;
	fu.vig!.value = opts.vignette ?? 0;
	fu.grain!.value = opts.grain ?? 0;
	fu.grade!.value = opts.grade ?? 0;
	fu.seed!.value = (frame % 97) * 0.731;
	const lk = opts.look;
	(fu.lsh!.value as THREE.Vector3).set(...(lk?.shadows ?? [1, 1, 1]));
	(fu.lhi!.value as THREE.Vector3).set(...(lk?.highlights ?? [1, 1, 1]));
	fu.lsat!.value = lk?.sat ?? 1;
	fu.lcap!.value = lk?.whiteCap ?? 0;
	fu.lcon!.value = lk?.contrast ?? 1;
	useFrame(() => {
		fx.composer.render();
	}, 1);
	return null;
};
