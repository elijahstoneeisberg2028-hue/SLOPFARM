/**
 * LOOK OVERHAUL step 1: colour, light and haze (docs/LOOK_OVERHAUL.md items 11-16 and 24-31).
 *
 * Everything here is opt-in. Existing Shorts (Yawn, Breath, EngineEpisode) do not change unless they pass the new
 * Stage3D props (`grade`, `lighting="shot"`, `haze`) or drop these pieces into a scene.
 *
 * - GRADES / GradeName: one colour grade per scene type (home, office, night, flashback, club, city times of day).
 *   A grade sets the three-light rig colours, the sky/hemisphere tint, the haze colour and the post grade.
 * - ShotLights: one warm key from one side, a cool fill, a rim light outlining the character (item 11).
 * - ColorLight / TvGlow / LampGlow / ClubLights: coloured light that falls on characters (item 12).
 * - ContactShadow / FeetShadows: soft dark spots under feet and objects (item 13, 120).
 * - OFF_WHITE / offWhite(): no blown-out whites (item 15, 27).
 * - GlowPanel / LedWall / NeonTube: glowing things that spill coloured light (item 16).
 * - GradientSky / SunDisc / SunGlint / DistanceHaze / LightBeam / DustMotes: sky, sun, glints, haze (items 24-31).
 *
 * All animation is a pure function of `frame` (seeded, no useFrame state), so stills and re-renders match exactly.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';

/* ───────── whites ───────── */
/** The overhaul's white: warm off-white so nothing blows out under the key light (Chewbert, cash, sidewalks). */
export const OFF_WHITE = '#E8E0D2';
const offCache = new Map<string, THREE.MeshStandardMaterial>();
/** Matte off-white material (or a tinted variant). Shared, do not mutate. */
export const offWhite = (tint: string = OFF_WHITE, roughness = 0.8): THREE.MeshStandardMaterial => {
	const k = `${tint}:${roughness}`;
	let m = offCache.get(k);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: new THREE.Color(tint), roughness, envMapIntensity: 0.25});
		offCache.set(k, m);
	}
	return m;
};
/** Pull any colour away from pure white (keeps hue, caps lightness at the off-white level). */
export const tame = (c: string, maxL = 0.86): string => {
	const col = new THREE.Color(c);
	const hsl = {h: 0, s: 0, l: 0};
	col.getHSL(hsl);
	if (hsl.l <= maxL) return c;
	col.setHSL(hsl.h, Math.max(hsl.s, 0.12), maxL);
	return `#${col.getHexString()}`;
};

/* ───────── grades ───────── */
export type GradeName =
	| 'neutral'
	| 'home'
	| 'office'
	| 'night'
	| 'flashback'
	| 'club'
	| 'tv'
	| 'morning'
	| 'midday'
	| 'golden'
	| 'oldtown'
	| 'cityNight'
	| 'lair';

export type Grade = {
	/** warm key light colour and strength */
	key: [string, number];
	/** cool fill colour and strength (shadow side) */
	fill: [string, number];
	/** rim/back light colour and strength (outline) */
	rim: [string, number];
	/** hemisphere sky / ground / strength (low: one key light per shot, not even light from everywhere) */
	hemi: [string, string, number];
	/** fog / haze colour (distance fades to this) */
	haze: string;
	/** background / sky colour for the day look */
	sky: string;
	/** post grade: multiply in shadows, multiply in highlights, saturation, soft white cap (0 = off, 1 = strong) */
	post: {shadows: Vec3; highlights: Vec3; sat: number; whiteCap: number; contrast: number};
	/** studio environment reflections */
	env: number;
	/** tone-mapping exposure */
	exposure: number;
};

/** Shadows are tinted blue-purple, never grey (item 26). Whites capped (item 15). */
export const GRADES: Record<GradeName, Grade> = {
	neutral: {key: ['#FFF1DE', 2.2], fill: ['#9DB4E8', 0.55], rim: ['#FFFFFF', 1.1], hemi: ['#E6EEF8', '#6E6488', 0.45], haze: '#C9D8E6', sky: '#BFE3F2', post: {shadows: [0.96, 0.97, 1.05], highlights: [1.02, 1.0, 0.97], sat: 1.08, whiteCap: 0.6, contrast: 1.05}, env: 0.35, exposure: 0.95},
	home: {key: ['#FFD9A8', 2.4], fill: ['#8FA6E0', 0.5], rim: ['#FFC98A', 1.3], hemi: ['#FFE9CF', '#6B5878', 0.4], haze: '#E9CFAE', sky: '#F3DDBF', post: {shadows: [0.98, 0.94, 1.02], highlights: [1.06, 1.0, 0.9], sat: 1.12, whiteCap: 0.7, contrast: 1.06}, env: 0.3, exposure: 0.95},
	office: {key: ['#EAF2FF', 2.1], fill: ['#7FA0D8', 0.65], rim: ['#CFE3FF', 1.2], hemi: ['#E1ECF7', '#55607A', 0.5], haze: '#C7D6E4', sky: '#D6E4EE', post: {shadows: [0.92, 0.98, 1.08], highlights: [0.98, 1.01, 1.04], sat: 0.98, whiteCap: 0.7, contrast: 1.05}, env: 0.35, exposure: 0.95},
	night: {key: ['#FFB062', 2.0], fill: ['#3E5BC8', 0.7], rim: ['#FF5FD2', 1.6], hemi: ['#2A3570', '#1A1430', 0.35], haze: '#1B2246', sky: '#141B33', post: {shadows: [0.88, 0.92, 1.18], highlights: [1.08, 0.98, 1.04], sat: 1.3, whiteCap: 0.8, contrast: 1.1}, env: 0.2, exposure: 1.0},
	flashback: {key: ['#FFD48A', 2.3], fill: ['#C9A27A', 0.5], rim: ['#FFE2A6', 1.4], hemi: ['#FFE7B8', '#7A5A44', 0.5], haze: '#E8C98E', sky: '#EED6A6', post: {shadows: [1.04, 0.96, 0.84], highlights: [1.1, 1.0, 0.82], sat: 0.85, whiteCap: 0.8, contrast: 1.0}, env: 0.25, exposure: 0.98},
	/** Club (fix 6.1): a near-white warm key keeps skin natural; the colour lives in the cyan fill, the magenta rim
	 *  and the set's own coloured lights, and the post shift is gentler. */
	club: {key: ['#FFE6D6', 1.7], fill: ['#2FD6FF', 0.75], rim: ['#FF3FA8', 2.2], hemi: ['#3A2368', '#120A22', 0.3], haze: '#2A1446', sky: '#120A22', post: {shadows: [0.95, 0.9, 1.14], highlights: [1.02, 0.99, 1.02], sat: 1.22, whiteCap: 0.8, contrast: 1.1}, env: 0.2, exposure: 1.0},
	tv: {key: ['#7FB2FF', 1.7], fill: ['#2B3A6E', 0.5], rim: ['#9CC8FF', 1.2], hemi: ['#28345C', '#120E1E', 0.3], haze: '#18203A', sky: '#101628', post: {shadows: [0.88, 0.94, 1.16], highlights: [0.96, 1.0, 1.08], sat: 1.1, whiteCap: 0.8, contrast: 1.1}, env: 0.2, exposure: 1.0},
	morning: {key: ['#FFC9A8', 2.1], fill: ['#A7B8F0', 0.55], rim: ['#FFD9C2', 1.0], hemi: ['#FFE0D2', '#7B6C92', 0.55], haze: '#F4D3C4', sky: '#F6CDB8', post: {shadows: [0.96, 0.94, 1.06], highlights: [1.06, 0.99, 0.95], sat: 1.06, whiteCap: 0.6, contrast: 1.03}, env: 0.3, exposure: 0.95},
	midday: {key: ['#FFF0D0', 2.5], fill: ['#9BB6F2', 0.55], rim: ['#FFFFFF', 0.9], hemi: ['#DDEEFF', '#6E6A96', 0.6], haze: '#C4DDF0', sky: '#4A9BE8', post: {shadows: [0.93, 0.95, 1.08], highlights: [1.03, 1.0, 0.96], sat: 1.26, whiteCap: 0.6, contrast: 1.09}, env: 0.3, exposure: 0.95},
	/** Golden hour at half the old strength (fix 4.3): warm, but skin and walls keep their own colours. */
	golden: {key: ['#FFD2A4', 2.3], fill: ['#8DA1E0', 0.55], rim: ['#FFE4C4', 1.35], hemi: ['#F2E3D4', '#6C5981', 0.5], haze: '#DDD0C3', sky: '#EED5B8', post: {shadows: [0.95, 0.935, 1.065], highlights: [1.06, 0.995, 0.915], sat: 1.15, whiteCap: 0.65, contrast: 1.06}, env: 0.28, exposure: 0.95},
	/** The Old Town midday look the owner signed off (the original golden grade, kept as is). */
	oldtown: {key: ['#FFB46B', 2.4], fill: ['#7D8FD8', 0.55], rim: ['#FFC98A', 1.6], hemi: ['#FFD9B0', '#6A4F7A', 0.45], haze: '#F2C9A0', sky: '#F2C9A0', post: {shadows: [0.94, 0.9, 1.08], highlights: [1.1, 0.99, 0.86], sat: 1.15, whiteCap: 0.7, contrast: 1.06}, env: 0.25, exposure: 0.95},
	cityNight: {key: ['#FFA350', 1.2], fill: ['#2E4CB8', 0.6], rim: ['#FF4FC0', 1.2], hemi: ['#223060', '#0E0C20', 0.35], haze: '#141B33', sky: '#141B33', post: {shadows: [0.86, 0.92, 1.2], highlights: [1.08, 0.98, 0.98], sat: 1.3, whiteCap: 0.8, contrast: 1.1}, env: 0.2, exposure: 1.0},
	lair: {key: ['#FFC24A', 2.2], fill: ['#7A2E9E', 0.8], rim: ['#FF4A3A', 1.8], hemi: ['#5A3A20', '#1A0E22', 0.3], haze: '#2A1A14', sky: '#120B10', post: {shadows: [0.95, 0.86, 1.08], highlights: [1.1, 1.0, 0.82], sat: 1.2, whiteCap: 0.8, contrast: 1.12}, env: 0.5, exposure: 1.0},
};
/** City time of day → grade (item 29). k: 0 morning, 0.33 midday, 0.66 golden, 1 night. */
export const cityGrade = (time: 'morning' | 'midday' | 'golden' | 'night'): GradeName => (time === 'night' ? 'cityNight' : time);

/* ───────── the three-light rig ───────── */
export type ShotLightOpts = {
	/** which side of the subject the warm key comes from (camera's view) */
	keySide?: 'left' | 'right';
	/** where the subject stands (lights aim here) */
	target?: Vec3;
	/** override the grade's colours */
	key?: [string, number];
	fill?: [string, number];
	rim?: [string, number];
	/** key elevation in radians (default ~35°, long shadows) */
	elevation?: number;
	/** distance of the lights from the target (shadow camera covers ±size) */
	size?: number;
	/** overall dimmer */
	dim?: number;
	/** cast shadows from the key (default true) */
	shadows?: boolean;
};
/**
 * One key light per shot (item 11): a warm key from one side (casts the shadows), a cool fill from the other side
 * at a quarter strength, and a strong rim from behind that outlines the character against the background.
 * The camera is assumed to look roughly down −Z; `keySide` is from the camera's point of view.
 */
export const ShotLights: React.FC<ShotLightOpts & {grade?: GradeName}> = ({
	grade = 'neutral',
	keySide = 'left',
	target = [0, 1, 0],
	key,
	fill,
	rim,
	elevation = 0.62,
	size = 12,
	dim = 1,
	shadows = true,
}) => {
	const g = GRADES[grade];
	const s = keySide === 'left' ? -1 : 1;
	const [kc, ki] = key ?? g.key;
	const [fc, fi] = fill ?? g.fill;
	const [rc, ri] = rim ?? g.rim;
	const d = 10;
	const kp: Vec3 = [target[0] + s * d * Math.cos(elevation) * 0.8, target[1] + d * Math.sin(elevation), target[2] + d * Math.cos(elevation) * 0.6];
	const fp: Vec3 = [target[0] - s * d * 0.9, target[1] + 2.2, target[2] + d * 0.5];
	const rp: Vec3 = [target[0] - s * d * 0.35, target[1] + d * 0.55, target[2] - d];
	const tgt = useMemo(() => {
		const o = new THREE.Object3D();
		o.position.set(...target);
		return o;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [target[0], target[1], target[2]]);
	return (
		<group>
			<primitive object={tgt} />
			<directionalLight
				position={kp}
				target={tgt}
				intensity={ki * dim}
				color={kc}
				castShadow={shadows}
				shadow-mapSize-width={2048}
				shadow-mapSize-height={2048}
				shadow-camera-left={-size}
				shadow-camera-right={size}
				shadow-camera-top={size}
				shadow-camera-bottom={-size}
				shadow-camera-near={0.5}
				shadow-camera-far={40}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-radius={5}
			/>
			<directionalLight position={fp} target={tgt} intensity={fi * dim} color={fc} />
			<directionalLight position={rp} target={tgt} intensity={ri * dim} color={rc} />
		</group>
	);
};

/* ───────── coloured light (item 12) ───────── */
/** A coloured point light that lights characters (not just walls). `source` shows a small glowing bulb/panel. */
export const ColorLight: React.FC<{position: Vec3; color: string; intensity?: number; distance?: number; source?: boolean; size?: number}> = ({
	position,
	color,
	intensity = 6,
	distance = 7,
	source = false,
	size = 0.06,
}) => (
	<group position={position}>
		<pointLight color={color} intensity={intensity} distance={distance} decay={1.6} />
		{source ? (
			<mesh>
				<sphereGeometry args={[size, 10, 8]} />
				<meshBasicMaterial color={color} toneMapped={false} />
			</mesh>
		) : null}
	</group>
);
/** Smooth seeded flicker 0..1 (no single-frame pops: values change slowly between keys every `period` frames). */
export const softFlicker = (frame: number, seed: string, period = 9, depth = 0.25): number => {
	const i = Math.floor(frame / period);
	const t = (frame % period) / period;
	const a = random(`${seed}-${i}`);
	const b = random(`${seed}-${i + 1}`);
	const s = t * t * (3 - 2 * t);
	return 1 - depth + depth * (a + (b - a) * s);
};
/** Blue TV glow on a face: a soft blue light in front of the viewer that breathes like a changing picture. */
export const TvGlow: React.FC<{position: Vec3; frame: number; color?: string; intensity?: number; seed?: string}> = ({position, frame, color = '#6FA8FF', intensity = 5, seed = 'tv'}) => (
	<pointLight position={position} color={color} intensity={intensity * softFlicker(frame, seed, 12, 0.35)} distance={4.5} decay={1.4} />
);
/** Warm orange lamp pool. */
export const LampGlow: React.FC<{position: Vec3; color?: string; intensity?: number; distance?: number}> = ({position, color = '#FF9A3C', intensity = 5, distance = 5}) => (
	<pointLight position={position} color={color} intensity={intensity} distance={distance} decay={1.5} castShadow={false} />
);
/** Purple/pink/cyan club lights that sweep slowly across the room (spot lights aimed at moving points). */
export const ClubLights: React.FC<{frame: number; center?: Vec3; radius?: number; height?: number; colors?: string[]; intensity?: number}> = ({
	frame,
	center = [0, 0, 0],
	radius = 4,
	height = 5,
	colors = ['#A64DFF', '#FF3FA8', '#2FD6FF'],
	intensity = 40,
}) => {
	const targets = useMemo(() => colors.map(() => new THREE.Object3D()), [colors]);
	return (
		<group>
			{colors.map((c, i) => {
				const a = frame * 0.03 + (i / colors.length) * Math.PI * 2;
				// fix 6.1: the beams sweep a ring round the subject (on the floor and the set), not across their face
				const tx = center[0] + Math.cos(a) * radius * 0.75;
				const tz = center[2] + Math.sin(a) * radius * 0.75;
				targets[i]!.position.set(tx, center[1], tz);
				const px = center[0] + Math.cos((i / colors.length) * Math.PI * 2) * radius;
				const pz = center[2] + Math.sin((i / colors.length) * Math.PI * 2) * radius;
				return (
					<group key={i}>
						<primitive object={targets[i]!} />
						<spotLight position={[px, center[1] + height, pz]} target={targets[i]} color={c} intensity={intensity} distance={14} angle={0.32} penumbra={0.6} decay={1.4} />
					</group>
				);
			})}
		</group>
	);
};

/* ───────── contact shadows (item 13) ───────── */
let blobTex: THREE.CanvasTexture | null = null;
const blob = () => {
	if (blobTex) return blobTex;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grd.addColorStop(0, 'rgba(18,14,32,1)');
	grd.addColorStop(0.45, 'rgba(18,14,32,0.55)');
	grd.addColorStop(1, 'rgba(18,14,32,0)');
	g.fillStyle = grd;
	g.fillRect(0, 0, 128, 128);
	blobTex = new THREE.CanvasTexture(c);
	return blobTex;
};
const blobMats = new Map<number, THREE.MeshBasicMaterial>();
const blobMat = (opacity: number) => {
	const q = Math.round(opacity * 20) / 20;
	let m = blobMats.get(q);
	if (!m) {
		m = new THREE.MeshBasicMaterial({map: blob(), transparent: true, opacity: q, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2});
		blobMats.set(q, m);
	}
	return m;
};
/** A soft dark spot where something touches the floor (purple-black, never grey). Sits 3 mm above `position`. */
export const ContactShadow: React.FC<{position: Vec3; size?: number | [number, number]; opacity?: number; rotation?: number}> = ({position, size = 0.5, opacity = 0.55, rotation = 0}) => {
	const [sx, sz] = Array.isArray(size) ? size : [size, size];
	return (
		<mesh position={[position[0], position[1] + 0.003, position[2]]} rotation={[-Math.PI / 2, 0, rotation]} material={blobMat(opacity)} renderOrder={1} userData={{noOcclude: true}}>
			<planeGeometry args={[sx, sz]} />
		</mesh>
	);
};
/** Two foot spots plus a body spot under a standing character at `position` facing `facing`. `lift` fades them as feet leave the floor. */
export const FeetShadows: React.FC<{position: Vec3; facing?: number; lift?: number; scale?: number}> = ({position, facing = 0, lift = 0, scale = 1}) => {
	const fade = Math.max(0, 1 - lift / 0.6);
	if (fade <= 0.02) return null;
	const c = Math.cos(facing);
	const s = Math.sin(facing);
	const foot = (x: number, z: number): Vec3 => [position[0] + (x * c + z * s) * scale, position[1], position[2] + (-x * s + z * c) * scale];
	return (
		<group>
			<ContactShadow position={position} size={[0.75 * scale * (1 + lift), 0.55 * scale * (1 + lift)]} opacity={0.35 * fade} rotation={facing} />
			<ContactShadow position={foot(-0.1, 0.04)} size={[0.18 * scale, 0.3 * scale]} opacity={0.6 * fade} rotation={facing} />
			<ContactShadow position={foot(0.1, 0.04)} size={[0.18 * scale, 0.3 * scale]} opacity={0.6 * fade} rotation={facing} />
		</group>
	);
};

/* ───────── glowing things (item 16) ───────── */
const screenCache = new Map<string, THREE.CanvasTexture>();
/** Canvas picture for screens: 'chart' | 'sheet' | 'news' | 'game' | 'cartoon' | 'blank' (generic, no brands). */
export const screenPicture = (kind: 'chart' | 'sheet' | 'news' | 'game' | 'cartoon' | 'blank' | 'goat', tint = '#3A7BFF'): THREE.CanvasTexture => {
	const k = `${kind}:${tint}`;
	const hit = screenCache.get(k);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 160;
	const g = c.getContext('2d')!;
	const bg = g.createLinearGradient(0, 0, 0, 160);
	bg.addColorStop(0, tint);
	bg.addColorStop(1, '#0B1230');
	g.fillStyle = bg;
	g.fillRect(0, 0, 256, 160);
	g.lineWidth = 6;
	g.strokeStyle = '#E8E0D2';
	g.fillStyle = '#E8E0D2';
	if (kind === 'chart') {
		g.beginPath();
		const pts = [20, 120, 60, 100, 100, 110, 140, 70, 180, 85, 236, 30];
		g.moveTo(pts[0]!, pts[1]!);
		for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!);
		g.stroke();
	} else if (kind === 'sheet') {
		g.lineWidth = 2;
		for (let y = 20; y < 160; y += 18) g.strokeRect(10, y, 236, 18);
		for (let x = 70; x < 246; x += 60) g.fillRect(x, 20, 2, 130);
	} else if (kind === 'news') {
		g.fillStyle = '#C8283C';
		g.fillRect(0, 120, 256, 30);
		g.fillStyle = '#E8E0D2';
		g.font = '700 20px sans-serif';
		g.fillText('BREAKING: GOAT WINS AGAIN', 8, 142);
		g.fillRect(30, 25, 80, 80);
	} else if (kind === 'game') {
		g.fillStyle = '#2FD66F';
		g.fillRect(0, 110, 256, 50);
		g.fillStyle = '#FFD400';
		g.fillRect(60, 80, 26, 30);
		g.fillStyle = '#E8E0D2';
		g.beginPath();
		g.arc(190, 40, 18, 0, Math.PI * 2);
		g.fill();
	} else if (kind === 'cartoon') {
		g.fillStyle = '#FFB13B';
		g.beginPath();
		g.arc(128, 80, 50, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#1A1C22';
		g.fillRect(105, 65, 10, 14);
		g.fillRect(141, 65, 10, 14);
	} else if (kind === 'goat') {
		g.fillStyle = '#E8E0D2';
		g.beginPath();
		g.ellipse(128, 86, 44, 52, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#1A1C22';
		g.fillRect(108, 70, 10, 10);
		g.fillRect(138, 70, 10, 10);
		g.font = '700 22px sans-serif';
		g.fillText('GOAT', 98, 152);
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	screenCache.set(k, t);
	return t;
};
/**
 * A glowing screen / panel that spills its colour onto nearby faces and walls (TV, monitor, LED wall, vending front).
 * The face is unlit (always bright) but capped below white; `spill` adds a coloured point light in front of it.
 */
export const GlowPanel: React.FC<{
	position: Vec3;
	rotation?: Vec3;
	size: [number, number];
	color?: string;
	picture?: THREE.Texture;
	glow?: number;
	spill?: number;
	spillDistance?: number;
	frame?: number;
}> = ({position, rotation = [0, 0, 0], size, color = '#6FA8FF', picture, glow = 1, spill = 4, spillDistance = 4, frame}) => {
	const k = frame === undefined ? 1 : softFlicker(frame, `gp${position.join(',')}`, 14, 0.15);
	const mat = useMemo(() => {
		const m = new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(0.9 * glow), map: picture ?? null, toneMapped: true});
		if (picture) m.color = new THREE.Color(0.88 * glow, 0.88 * glow, 0.88 * glow);
		return m;
	}, [color, picture, glow]);
	const off = Math.max(size[0], size[1]) * 0.6;
	return (
		<group position={position} rotation={rotation}>
			<mesh material={mat} userData={{noOcclude: true}}>
				<planeGeometry args={size} />
			</mesh>
			{spill > 0 ? <pointLight position={[0, 0, off]} color={color} intensity={spill * k} distance={spillDistance + off} decay={1.5} /> : null}
		</group>
	);
};
/** A neon tube (straight run) with its own glow light. */
export const NeonTube: React.FC<{from: Vec3; to: Vec3; color?: string; r?: number; light?: number}> = ({from, to, color = '#FF3FA8', r = 0.025, light = 2}) => {
	const a = new THREE.Vector3(...from);
	const b = new THREE.Vector3(...to);
	const mid = a.clone().add(b).multiplyScalar(0.5);
	const len = a.distanceTo(b);
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
	return (
		<group>
			<mesh position={mid} quaternion={q}>
				<cylinderGeometry args={[r, r, len, 8]} />
				<meshBasicMaterial color={color} toneMapped={false} />
			</mesh>
			{light > 0 ? <pointLight position={mid.toArray() as Vec3} color={color} intensity={light} distance={3 + len} decay={1.6} /> : null}
		</group>
	);
};
/** A wall of LED tiles (stadium/casino/club). `pattern` picks the animated look; tiles change smoothly. */
export const LedWall: React.FC<{position: Vec3; rotation?: Vec3; cols?: number; rows?: number; tile?: number; frame: number; colors?: string[]; spill?: number}> = ({
	position,
	rotation = [0, 0, 0],
	cols = 12,
	rows = 7,
	tile = 0.3,
	frame,
	colors = ['#A64DFF', '#FF3FA8', '#2FD6FF', '#FFD400'],
	spill = 5,
}) => {
	const mesh = useMemo(() => {
		const geo = new THREE.PlaneGeometry(tile * 0.92, tile * 0.92);
		const m = new THREE.MeshBasicMaterial({toneMapped: true});
		const im = new THREE.InstancedMesh(geo, m, cols * rows);
		im.userData.noOcclude = true;
		return im;
	}, [cols, rows, tile]);
	const tmp = useMemo(() => new THREE.Object3D(), []);
	const col = useMemo(() => new THREE.Color(), []);
	let i = 0;
	for (let y = 0; y < rows; y++)
		for (let x = 0; x < cols; x++) {
			tmp.position.set((x - (cols - 1) / 2) * tile, (y - (rows - 1) / 2) * tile, 0);
			tmp.updateMatrix();
			mesh.setMatrixAt(i, tmp.matrix);
			const w = Math.sin(x * 0.55 + y * 0.35 - frame * 0.08) * 0.5 + 0.5;
			const ci = Math.floor((x + y + Math.floor(frame / 24)) % colors.length);
			col.set(colors[ci]!).multiplyScalar(0.35 + 0.55 * w);
			mesh.setColorAt(i, col);
			i++;
		}
	mesh.instanceMatrix.needsUpdate = true;
	if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
	return (
		<group position={position} rotation={rotation}>
			<primitive object={mesh} />
			<pointLight position={[0, 0, 1.2]} color={colors[Math.floor(frame / 24) % colors.length]} intensity={spill} distance={cols * tile + 4} decay={1.4} />
		</group>
	);
};

/* ───────── sky, sun, haze (items 24-31) ───────── */
const skyMats = new Map<string, THREE.ShaderMaterial>();
/** Vertical gradient sky dome: rich blue at the top (#4A9BE8) to a pale horizon (#CFE8F7) by default. */
export const GradientSky: React.FC<{top?: string; horizon?: string; bottom?: string; radius?: number}> = ({top = '#4A9BE8', horizon = '#CFE8F7', bottom, radius = 2500}) => {
	const k = `${top}${horizon}${bottom}`;
	let m = skyMats.get(k);
	if (!m) {
		m = new THREE.ShaderMaterial({
			side: THREE.BackSide,
			depthWrite: false,
			fog: false,
			uniforms: {top: {value: new THREE.Color(top)}, hor: {value: new THREE.Color(horizon)}, bot: {value: new THREE.Color(bottom ?? horizon)}},
			vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
			fragmentShader:
				'uniform vec3 top; uniform vec3 hor; uniform vec3 bot; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(hor, top, pow(smoothstep(0.0, 0.6, y), 0.8)) : mix(hor, bot, smoothstep(0.0, -0.2, y)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
		});
		skyMats.set(k, m);
	}
	return (
		<mesh material={m} renderOrder={-10} userData={{noOcclude: true}} frustumCulled={false}>
			<sphereGeometry args={[radius, 32, 16]} />
		</mesh>
	);
};
/** Sky colours per city time of day. */
export const SKY: Record<'morning' | 'midday' | 'golden' | 'night', {top: string; horizon: string}> = {
	morning: {top: '#7FA8E8', horizon: '#F8C9B0'},
	midday: {top: '#4A9BE8', horizon: '#CFE8F7'},
	golden: {top: '#5A86CC', horizon: '#F2CDA4'},
	night: {top: '#0B1026', horizon: '#26305E'},
};
/** A sun disc in the sky (direction from the origin, ~35° up by default), unlit, capped below pure white. */
export const SunDisc: React.FC<{dir?: Vec3; color?: string; size?: number; dist?: number}> = ({dir = [-0.55, 0.57, -0.6], color = '#FFF0D0', size = 60, dist = 2200}) => {
	const v = new THREE.Vector3(...dir).normalize().multiplyScalar(dist);
	return (
		<mesh position={v} userData={{noOcclude: true}}>
			<sphereGeometry args={[size, 16, 12]} />
			<meshBasicMaterial color={color} fog={false} toneMapped={false} />
		</mesh>
	);
};
let glintTex: THREE.CanvasTexture | null = null;
const glint = () => {
	if (glintTex) return glintTex;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grd.addColorStop(0, 'rgba(255,246,224,1)');
	grd.addColorStop(0.2, 'rgba(255,236,200,0.6)');
	grd.addColorStop(1, 'rgba(255,236,200,0)');
	g.fillStyle = grd;
	g.fillRect(0, 0, 128, 128);
	g.fillStyle = 'rgba(255,246,224,0.7)';
	g.fillRect(0, 62, 128, 4);
	g.fillRect(62, 0, 4, 128);
	glintTex = new THREE.CanvasTexture(c);
	return glintTex;
};
/** Sun glint on glass (item 31): a soft star sprite that brightens as `k` rises (drive it from the camera angle). */
export const SunGlint: React.FC<{position: Vec3; size?: number; k?: number}> = ({position, size = 1.5, k = 1}) =>
	k <= 0.01 ? null : (
		<sprite position={position} scale={[size, size, 1]} userData={{noOcclude: true}}>
			<spriteMaterial map={glint()} transparent opacity={Math.min(1, k)} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
		</sprite>
	);
/** Distance haze (item 28): exponential fog in the grade's haze colour. Put inside Stage3D (overrides its fog). */
export const DistanceHaze: React.FC<{color: string; density?: number}> = ({color, density = 0.005}) => <fogExp2 attach="fog" args={[color, density]} />;

let beamTex: THREE.CanvasTexture | null = null;
const beam = () => {
	if (beamTex) return beamTex;
	const c = document.createElement('canvas');
	c.width = 8;
	c.height = 128;
	const g = c.getContext('2d')!;
	const grd = g.createLinearGradient(0, 0, 0, 128);
	grd.addColorStop(0, 'rgba(255,255,255,0)');
	grd.addColorStop(0.15, 'rgba(255,255,255,0.9)');
	grd.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grd;
	g.fillRect(0, 0, 8, 128);
	beamTex = new THREE.CanvasTexture(c);
	return beamTex;
};
/** A visible light beam cone (spotlight in haze, window shaft, throne spotlight). Additive, soft-edged. */
export const LightBeam: React.FC<{position: Vec3; rotation?: Vec3; length?: number; radius?: number; color?: string; opacity?: number}> = ({
	position,
	rotation = [0, 0, 0],
	length = 6,
	radius = 1.2,
	color = '#FFE6B0',
	opacity = 0.18,
}) => (
	<group position={position} rotation={rotation}>
		<mesh position={[0, -length / 2, 0]} userData={{noOcclude: true}} renderOrder={5}>
			<cylinderGeometry args={[radius * 0.12, radius, length, 24, 1, true]} />
			<meshBasicMaterial color={color} map={beam()} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
		</mesh>
	</group>
);
/** Floating dust motes in light (instanced, drift is a pure function of frame). */
export const DustMotes: React.FC<{center: Vec3; size?: Vec3; count?: number; frame: number; color?: string; seed?: string}> = ({
	center,
	size = [4, 4, 4],
	count = 160,
	frame,
	color = '#FFE9C0',
	seed = 'dust',
}) => {
	const mesh = useMemo(() => {
		const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false}), count);
		im.userData.noOcclude = true;
		return im;
	}, [count, color]);
	const tmp = useMemo(() => new THREE.Object3D(), []);
	for (let i = 0; i < count; i++) {
		const r = (n: number) => random(`${seed}-${i}-${n}`);
		const x = (r(1) - 0.5) * size[0] + Math.sin(frame * 0.01 + r(4) * 6) * 0.2;
		const y = ((r(2) + frame * 0.0006 * (0.5 + r(5))) % 1) * size[1] - size[1] / 2;
		const z = (r(3) - 0.5) * size[2] + Math.cos(frame * 0.012 + r(6) * 6) * 0.2;
		tmp.position.set(center[0] + x, center[1] + y, center[2] + z);
		tmp.scale.setScalar(0.6 + r(7) * 0.9);
		tmp.updateMatrix();
		mesh.setMatrixAt(i, tmp.matrix);
	}
	mesh.instanceMatrix.needsUpdate = true;
	return <primitive object={mesh} />;
};
/** Ceiling haze: a soft horizontal glow layer that makes tall spaces read as big (lair, stadium, casino). */
export const CeilingHaze: React.FC<{y: number; size?: number; color?: string; opacity?: number}> = ({y, size = 40, color = '#FFE6B0', opacity = 0.12}) => (
	<mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} userData={{noOcclude: true}}>
		<planeGeometry args={[size, size]} />
		<meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} fog={false} />
	</mesh>
);

/* ───────── night city light (item 30) ───────── */
/** A street-lamp light pool on the ground: a warm spot light plus a soft bright disc. */
export const LampPool: React.FC<{position: Vec3; height?: number; color?: string; intensity?: number}> = ({position, height = 4.2, color = '#FFB062', intensity = 18}) => {
	const tgt = useMemo(() => new THREE.Object3D(), []);
	tgt.position.set(position[0], position[1], position[2]);
	return (
		<group>
			<primitive object={tgt} />
			<spotLight position={[position[0], position[1] + height, position[2]]} target={tgt} color={color} intensity={intensity} distance={height * 2.2} angle={0.75} penumbra={0.8} decay={1.4} />
		</group>
	);
};
/** Glowing headlights (front) and taillights (back) for a car of length `len` at the origin facing +X. */
export const CarLights: React.FC<{len?: number; width?: number; y?: number; on?: boolean; brake?: boolean}> = ({len = 4.2, width = 1.7, y = 0.6, on = true, brake = false}) =>
	!on ? null : (
		<group>
			{[-1, 1].map((s) => (
				<group key={s}>
					<mesh position={[len / 2 + 0.01, y, s * width * 0.36]} rotation={[0, Math.PI / 2, 0]}>
						<circleGeometry args={[0.11, 12]} />
						<meshBasicMaterial color="#FFF3D6" toneMapped={false} />
					</mesh>
					<mesh position={[-len / 2 - 0.01, y, s * width * 0.38]} rotation={[0, -Math.PI / 2, 0]}>
						<planeGeometry args={[0.24, 0.1]} />
						<meshBasicMaterial color={brake ? '#FF2A2A' : '#B8141E'} toneMapped={false} />
					</mesh>
				</group>
			))}
			<spotLight position={[len / 2, y, 0]} color="#FFEFD0" intensity={10} distance={14} angle={0.5} penumbra={0.7} decay={1.3} />
		</group>
	);

/** Convenience: the Stage3D props for a graded scene (fog colour, sky, exposure). Spread into <Stage3D>. */
export const gradeStage = (grade: GradeName, opts: {lighting?: 'shot' | 'even'; keySide?: 'left' | 'right'; target?: Vec3} = {}) => ({
	grade,
	lighting: opts.lighting ?? ('shot' as const),
	keySide: opts.keySide,
	lightTarget: opts.target,
});
