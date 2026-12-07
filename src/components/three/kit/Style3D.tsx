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
