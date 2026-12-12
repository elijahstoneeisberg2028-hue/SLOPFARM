/**
 * LOOK OVERHAUL step 2: faces and characters (docs/LOOK_OVERHAUL.md items 1-10, 75, 77-78, 8M).
 *
 * Opt-in through Character's new `kit` prop (see Characters3D):
 *   <Character {...HERO} kit={{face: rigFor('deadpan'), paint: paintFor('hero'), detail: true}} />
 *
 * - ActingFace: eyeballs with pupils that look around, upper/lower lids (deadpan 50%, smug 40%, tired 65%, shock 0%
 *   with dot pupils), thick brows, and real mouths (closed line, small, O, talk, shout, yawn, grin, grimace) with a dark
 *   inside, top teeth and a tongue. Driven by a FaceRig (pure data, so scenes can key it per frame).
 * - FacePaint: a painted overlay on the head (darker eye sockets, cheek blush, freckles, stubble, lip line, jaw line,
 *   warm crease shading under the chin). Seeded per person.
 * - SculptHair: 8 chunky sculpted hairstyles with a real hairline; VolumeBeard: facial hair with volume.
 * - UNIFORMS: 10 work uniforms (torso, legs, hat pieces) for SWAT, cop, nurse, doctor, chef, security, judge, pilot,
 *   construction, delivery.
 * - ClothesDetail: collar, belt, pocket lines and wrinkles; skin-crease shading pieces.
 * - Face helpers: blinkAt (2-6 s seeded blinks, 4 frames, never during a stare), dartAt (eye darts), takeAt (big take),
 *   lipSyncRig (mouth from stressed syllables).
 * - GoatHD bits for Chewbert (fur, muzzle, pupils, beard tuft, yawn/shout mouth) live in BuyLow3D's Goat `hd` prop.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';
import {OFF_WHITE} from './Look3D';

const R = 0.145; // head radius (Characters3D D.headR)
const Z = R * 0.93;

const mats = new Map<string, THREE.MeshStandardMaterial>();
const m = (c: string, rough = 0.7, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
	const k = `${c}:${rough}:${JSON.stringify(extra)}`;
	let x = mats.get(k);
	if (!x) {
		x = new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness: rough, envMapIntensity: 0.3, ...extra});
		mats.set(k, x);
	}
	return x;
};
const INK = m('#17141A', 0.5);
const EYE_WHITE = m(OFF_WHITE, 0.35);
const MOUTH_IN = m('#3A1218', 0.8);
const TEETH = m('#EDE6D6', 0.35);
const TONGUE = m('#C8505A', 0.6);

/* ───────── the face rig ───────── */
export type MouthShape = 'closed' | 'small' | 'o' | 'talk' | 'shout' | 'yawn' | 'grin' | 'grimace' | 'smirk' | 'frown';
export type FaceRig = {
	/** upper lid closed 0..1 (0 open, 0.5 deadpan, 1 closed). Per side overrides below. */
	lid?: number;
	lidL?: number;
	lidR?: number;
	/** lower lid raise 0..1 (squint) */
	squint?: number;
	/** pupil look direction, -1..1 each (x right, y up from the character's view) */
	look?: [number, number];
	/** pupil size multiplier (shock = 0.5, dot pupils) */
	pupil?: number;
	/** eye size multiplier (wide eyes 1.25) */
	eyeSize?: number;
	/** brow height (-1 down .. 1 up) and angle (-1 worried .. 1 angry V), per side lift for a raised eyebrow */
	brow?: number;
	browAngle?: number;
	browL?: number;
	browR?: number;
	mouth?: MouthShape;
	/** mouth open amount 0..1 scales the open shapes (talking) */
	open?: number;
	/** sideways mouth shift (smirk) -1..1 */
	mouthSide?: number;
	/** puffed cheeks (holding breath) 0..1 */
	puff?: number;
	/** face redness 0..1 (holding breath, embarrassment) */
	flush?: number;
	/** face squash on a slap: + wider, - taller (spring it with faceSquashAt) */
	squash?: number;
};
/** Eyelid moods from the motion bible (8M). */
export const LID = {open: 0, smug: 0.4, deadpan: 0.5, tired: 0.65, angry: 0.3, closed: 1} as const;
export type FaceMood = 'neutral' | 'happy' | 'worried' | 'shocked' | 'angry' | 'smug' | 'deadpan' | 'tired' | 'disbelief' | 'yawn' | 'shout' | 'defeated' | 'panic';
/** A ready-made rig per mood. Spread and override: {...rigFor('smug'), look: [0.6, 0]}. */
export const rigFor = (mood: FaceMood): FaceRig => {
	switch (mood) {
		case 'happy':
			return {lid: 0.15, squint: 0.35, brow: 0.3, mouth: 'grin', open: 0.5};
		case 'worried':
			return {lid: 0.05, brow: 0.4, browAngle: -0.8, mouth: 'frown'};
		case 'shocked':
			return {lid: 0, eyeSize: 1.28, pupil: 0.5, brow: 1, mouth: 'o', open: 0.9};
		case 'angry':
			return {lid: LID.angry, brow: -0.6, browAngle: 1, mouth: 'grimace', open: 0.4};
		case 'smug':
			return {lid: LID.smug, brow: 0, browR: 0.7, mouth: 'smirk', mouthSide: 0.5};
		case 'deadpan':
			return {lid: LID.deadpan, brow: -0.2, mouth: 'closed'};
		case 'tired':
			return {lid: LID.tired, brow: -0.3, browAngle: -0.3, mouth: 'closed'};
		case 'disbelief':
			return {lid: 0.1, brow: 0.6, browL: 0.9, mouth: 'small', open: 0.3};
		case 'yawn':
			return {lid: 0.9, squint: 0.5, brow: 0.5, mouth: 'yawn', open: 1};
		case 'shout':
			return {lid: 0, eyeSize: 1.15, brow: -0.4, browAngle: 0.8, mouth: 'shout', open: 1};
		case 'defeated':
			return {lid: 0.55, brow: 0.2, browAngle: -0.9, mouth: 'frown', look: [0, -0.6]};
		case 'panic':
			return {lid: 0, eyeSize: 1.3, pupil: 0.55, brow: 1, browAngle: -0.6, mouth: 'shout', open: 0.8};
		default:
			return {lid: 0.08, mouth: 'closed'};
	}
};
/** Linear blend of two rigs (numbers mix, mouth/shape switches at the half way point). */
export const mixRig = (a: FaceRig, b: FaceRig, t: number): FaceRig => {
	const out: FaceRig = {...(t < 0.5 ? a : b)};
	const keys: Array<keyof FaceRig> = ['lid', 'lidL', 'lidR', 'squint', 'pupil', 'eyeSize', 'brow', 'browAngle', 'browL', 'browR', 'open', 'mouthSide', 'puff', 'flush', 'squash'];
	for (const k of keys) {
		const va = (a[k] as number | undefined) ?? (k === 'pupil' || k === 'eyeSize' ? 1 : 0);
		const vb = (b[k] as number | undefined) ?? (k === 'pupil' || k === 'eyeSize' ? 1 : 0);
		(out as Record<string, unknown>)[k] = va + (vb - va) * t;
	}
	const la = a.look ?? [0, 0];
	const lb = b.look ?? [0, 0];
	out.look = [la[0] + (lb[0] - la[0]) * t, la[1] + (lb[1] - la[1]) * t];
	return out;
};

/* ───────── face timing helpers (8M) ───────── */
/**
 * Seeded natural blinks: one every 2-6 s, 4 frames each (close 1, closed 1, open 2). Returns the lid amount 0..1 to
 * add on top of the mood's lid. Pass `stare` ranges where blinking is forbidden (deadpan stare, lens stare).
 */
export const blinkAt = (frame: number, seed = 'b', stare: Array<[number, number]> = [], double = false): number => {
	for (const [a, b] of stare) if (frame >= a && frame <= b) return 0;
	let t = Math.floor(random(`${seed}-0`) * 60);
	for (let i = 0; t <= frame + 4 && i < 400; i++) {
		const f = frame - t;
		if (f >= 0 && f < 4) return f === 0 ? 0.7 : f === 1 ? 1 : f === 2 ? 0.6 : 0.25;
		if (double && f >= 6 && f < 10) return f === 6 ? 0.7 : f === 7 ? 1 : f === 8 ? 0.6 : 0.25;
		t += 60 + Math.floor(random(`${seed}-${i + 1}`) * 120);
	}
	return 0;
};
/** Eye dart: pupils jump (no in-between) to `to` at frame `at`. Before it they sit at `from`. */
export const dartAt = (frame: number, at: number, from: [number, number], to: [number, number]): [number, number] => (frame >= at ? to : from);
/** Big take (8M): head stretch 0..1 and eye pop, 3 frames up and 6 frames settle, from frame `at`. */
export const takeAt = (frame: number, at: number): {stretch: number; eyes: number} => {
	const f = frame - at;
	if (f < 0) return {stretch: 0, eyes: 1};
	if (f < 3) return {stretch: (f + 1) / 3 * 0.2, eyes: 1 + 0.05 * (f + 1) / 3 + 0.25};
	if (f < 9) {
		const k = 1 - (f - 3) / 6;
		return {stretch: 0.2 * k * k, eyes: 1 + 0.3 * k};
	}
	return {stretch: 0, eyes: 1};
};
/** Face squash on impact: 15% sideways for 2 frames, then a spring back with cheek wobble. */
export const faceSquashAt = (frame: number, at: number): number => {
	const f = frame - at;
	if (f < 0) return 0;
	if (f < 2) return 0.15;
	return 0.15 * Math.exp(-(f - 2) / 2.5) * Math.cos((f - 2) * 1.6);
};
/** Talking from stressed-syllable frames: the jaw opens one frame before each stress and closes over 5 frames. */
export const lipSyncRig = (frame: number, stresses: number[], size = 1): {mouth: MouthShape; open: number} => {
	let open = 0;
	for (const s of stresses) {
		const f = frame - (s - 1);
		if (f >= 0 && f < 6) open = Math.max(open, f < 1 ? 0.7 : 1 - (f - 1) / 5);
	}
	return {mouth: open > 0.05 ? 'talk' : 'closed', open: open * size};
};

/* ───────── eyes, brows, mouth ───────── */
const lidGeo = new Map<number, THREE.SphereGeometry>();
const capGeo = (frac: number, r: number) => {
	const q = Math.round(frac * 20);
	const key = q * 1000 + Math.round(r * 1000);
	let g = lidGeo.get(key);
	if (!g) {
		g = new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.max(0.01, (q / 20) * Math.PI));
		lidGeo.set(key, g);
	}
	return g;
};

const Eye: React.FC<{side: 1 | -1; rig: FaceRig; skin: THREE.Material; blink: number}> = ({side, rig, skin, blink}) => {
	const size = rig.eyeSize ?? 1;
	const r = 0.024 * size;
	const lidBase = (side === -1 ? rig.lidL : rig.lidR) ?? rig.lid ?? 0.08;
	const lid = Math.min(1, lidBase + blink * (1 - lidBase));
	const look = rig.look ?? [0, 0];
	const pr = 0.011 * (rig.pupil ?? 1);
	const px = look[0] * r * 0.45;
	const py = look[1] * r * 0.35;
	const squint = rig.squint ?? 0;
	return (
		<group position={[side * 0.052, 0.012, Z - 0.012]} scale={[1, 1, 0.62]}>
			<mesh material={EYE_WHITE}>
				<sphereGeometry args={[r, 16, 12]} />
			</mesh>
			{lid < 0.97 ? (
				<group>
					<mesh position={[px, py, r * 0.82]} material={INK} scale={[1, 1, 0.5]}>
						<sphereGeometry args={[pr, 12, 10]} />
					</mesh>
					{/* catchlight */}
					<mesh position={[px + pr * 0.35, py + pr * 0.4, r * 0.82 + pr * 0.45]} material={EYE_WHITE}>
						<sphereGeometry args={[pr * 0.28, 6, 5]} />
					</mesh>
				</group>
			) : null}
			{/* upper lid: a skin cap over the top fraction of the eye */}
			{lid > 0.02 ? <mesh geometry={capGeo(lid, r * 1.08)} material={skin} /> : null}
			{/* lower lid (squint) */}
			{squint > 0.02 ? <mesh geometry={capGeo(squint * 0.35, r * 1.07)} rotation={[Math.PI, 0, 0]} material={skin} /> : null}
		</group>
	);
};

const Brows: React.FC<{rig: FaceRig; hair: THREE.Material}> = ({rig, hair}) => {
	const h = rig.brow ?? 0;
	const ang = rig.browAngle ?? 0;
	return (
		<group>
			{[-1, 1].map((side) => {
				const lift = (side === -1 ? rig.browL : rig.browR) ?? 0;
				const y = 0.012 + 0.046 + 0.018 * h + 0.016 * lift + (rig.eyeSize ? (rig.eyeSize - 1) * 0.03 : 0);
				return (
					<mesh key={side} position={[side * 0.054, y, Z + 0.002]} rotation={[0.1, side * 0.25, side * (ang * 0.45 - lift * 0.15)]} material={hair} castShadow>
						<boxGeometry args={[0.062, 0.017, 0.02]} />
					</mesh>
				);
			})}
		</group>
	);
};

/** The open-mouth recipe: dark inside, top teeth, tongue. w/h in metres. */
const OpenMouth: React.FC<{w: number; h: number; teethBottom?: boolean; lips: THREE.Material}> = ({w, h, teethBottom, lips}) => (
	<group>
		<mesh scale={[w, h, 0.02]} material={MOUTH_IN}>
			<sphereGeometry args={[1, 18, 12]} />
		</mesh>
		<mesh position={[0, h * 0.62, 0.006]} scale={[w * 0.72, Math.min(h * 0.32, 0.012), 0.012]} material={TEETH}>
			<boxGeometry args={[1.6, 1.6, 1]} />
		</mesh>
		{teethBottom ? (
			<mesh position={[0, -h * 0.62, 0.006]} scale={[w * 0.62, Math.min(h * 0.28, 0.01), 0.012]} material={TEETH}>
				<boxGeometry args={[1.6, 1.6, 1]} />
			</mesh>
		) : (
			<mesh position={[0, -h * 0.45, 0.004]} scale={[w * 0.62, h * 0.42, 0.012]} material={TONGUE}>
				<sphereGeometry args={[1, 12, 8]} />
			</mesh>
		)}
		{/* lip rim */}
		<mesh scale={[w * 1.02, h * 1.04, 0.5]} material={lips}>
			<torusGeometry args={[1, 0.08 / Math.max(0.3, Math.min(w, h) * 40), 6, 24]} />
		</mesh>
	</group>
);

const Mouth: React.FC<{rig: FaceRig; lips: THREE.Material}> = ({rig, lips}) => {
	const shape = rig.mouth ?? 'closed';
	const o = rig.open ?? (shape === 'closed' ? 0 : 1);
	const side = (rig.mouthSide ?? 0) * 0.012;
	const y = -0.062;
	const zz = Z - 0.006;
	switch (shape) {
		case 'small':
			return (
				<group position={[side, y, zz]}>
					<OpenMouth w={0.012} h={0.006 + 0.008 * o} lips={lips} />
				</group>
			);
		case 'o':
			return (
				<group position={[side, y - 0.004, zz]}>
					<OpenMouth w={0.016 + 0.006 * o} h={0.016 + 0.014 * o} lips={lips} />
				</group>
			);
		case 'talk':
			return (
				<group position={[side, y, zz]}>
					<OpenMouth w={0.026 + 0.004 * o} h={0.004 + 0.016 * o} lips={lips} />
				</group>
			);
		case 'shout':
			return (
				<group position={[side, y - 0.01, zz]}>
					<OpenMouth w={0.034 + 0.008 * o} h={0.016 + 0.03 * o} teethBottom lips={lips} />
				</group>
			);
		case 'yawn':
			return (
				<group position={[side, y - 0.014, zz]}>
					<OpenMouth w={0.026 + 0.006 * o} h={0.02 + 0.04 * o} lips={lips} />
				</group>
			);
		case 'grin':
			return (
				<group position={[side, y + 0.002, zz]}>
					<mesh position={[0, -0.004, 0]} scale={[0.04, 0.012 + 0.01 * o, 0.012]} material={MOUTH_IN}>
						<sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
					</mesh>
					<mesh position={[0, -0.002, 0.004]} scale={[0.032, 0.007, 0.01]} material={TEETH}>
						<boxGeometry args={[2, 1, 1]} />
					</mesh>
				</group>
			);
		case 'grimace':
			return (
				<group position={[side, y, zz]}>
					<mesh scale={[0.036, 0.008 + 0.01 * o, 0.012]} material={MOUTH_IN}>
						<boxGeometry args={[2, 2, 1]} />
					</mesh>
					<mesh position={[0, 0, 0.005]} scale={[0.034, 0.006 + 0.008 * o, 0.01]} material={TEETH}>
						<boxGeometry args={[2, 2, 1]} />
					</mesh>
					{[-3, -1, 1, 3].map((i) => (
						<mesh key={i} position={[i * 0.0085, 0, 0.011]} material={MOUTH_IN}>
							<boxGeometry args={[0.0012, 0.012 + 0.012 * o, 0.002]} />
						</mesh>
					))}
				</group>
			);
		case 'smirk':
			return (
				<mesh position={[side + 0.006, y + 0.002, zz]} rotation={[0, 0, 0.22]} material={lips}>
					<boxGeometry args={[0.05, 0.008, 0.012]} />
				</mesh>
			);
		case 'frown':
			return (
				<mesh position={[side, y - 0.012, zz - 0.004]} material={lips}>
					<torusGeometry args={[0.024, 0.0055, 6, 14, Math.PI]} />
				</mesh>
			);
		default:
			return (
				<mesh position={[side, y, zz]} material={lips}>
					<boxGeometry args={[0.046, 0.0075, 0.012]} />
				</mesh>
			);
	}
};

/** The acting face: eyes, lids, pupils, brows and mouth from a FaceRig. Goes in head space (origin = head centre). */
export const ActingFace: React.FC<{rig: FaceRig; skin: THREE.Material; hair?: THREE.Material; lips?: string; blink?: number; glasses?: boolean}> = ({
	rig,
	skin,
	hair = INK,
	lips = '#7A3A32',
	blink = 0,
	glasses,
}) => {
	const lipM = m(lips, 0.6);
	const puff = rig.puff ?? 0;
	const flush = rig.flush ?? 0;
	const sq = rig.squash ?? 0;
	return (
		<group scale={[1 + sq, 1 - sq * 0.7, 1]}>
			<Eye side={-1} rig={rig} skin={skin} blink={blink} />
			<Eye side={1} rig={rig} skin={skin} blink={blink} />
			<Brows rig={rig} hair={hair} />
			<Mouth rig={rig} lips={lipM} />
			{puff > 0.02
				? [-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.07, -0.045, Z - 0.03]} scale={[1, 0.9, 0.8]} material={skin}>
							<sphereGeometry args={[0.028 + 0.022 * puff, 12, 10]} />
						</mesh>
					))
				: null}
			{flush > 0.02 ? (
				<mesh position={[0, -0.01, Z - 0.004]} scale={[1.6, 1, 0.3]}>
					<sphereGeometry args={[0.06, 14, 10]} />
					<meshBasicMaterial color="#E0444A" transparent opacity={0.35 * flush} depthWrite={false} />
				</mesh>
			) : null}
			{glasses ? (
				<group>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.052, 0.012, Z + 0.014]} material={INK}>
							<torusGeometry args={[0.032, 0.005, 6, 20]} />
						</mesh>
					))}
					<mesh position={[0, 0.012, Z + 0.014]} material={INK}>
						<boxGeometry args={[0.04, 0.006, 0.006]} />
					</mesh>
				</group>
			) : null}
		</group>
	);
};

/* ───────── painted face (items 1, 7) ───────── */
export type FacePaintOpts = {
	/** 0..1 stubble shadow on the jaw */
	stubble?: number;
	/** 0..1 freckles over the nose and cheeks */
	freckles?: number;
	/** 0..1 cheek blush */
	blush?: number;
	/** darker eye sockets 0..1 */
	sockets?: number;
	/** jaw line + under-chin crease shadow 0..1 (warm, never grey) */
	jaw?: number;
	/** lip line under the mouth 0..1 */
	lipLine?: number;
	/** shade colour for creases (default warm brown-red) */
	crease?: string;
	seed?: string;
};
/** Paint presets: the hero (light stubble, blush), and seeded variety for background people. */
export const paintFor = (who: 'hero' | 'clean' | 'rough' | 'freckled' | string): FacePaintOpts => {
	if (who === 'hero') return {stubble: 0.35, blush: 0.4, sockets: 0.5, jaw: 0.6, lipLine: 0.5, seed: 'hero'};
	if (who === 'clean') return {blush: 0.3, sockets: 0.4, jaw: 0.5, lipLine: 0.4, seed: 'clean'};
	if (who === 'rough') return {stubble: 0.8, sockets: 0.7, jaw: 0.7, lipLine: 0.4, seed: 'rough'};
	if (who === 'freckled') return {freckles: 0.8, blush: 0.5, sockets: 0.4, jaw: 0.5, seed: 'frk'};
	const r = (n: number) => random(`${who}-paint-${n}`);
	return {stubble: r(1) < 0.4 ? 0.3 + r(2) * 0.6 : 0, freckles: r(3) < 0.2 ? 0.5 + r(4) * 0.4 : 0, blush: 0.2 + r(5) * 0.4, sockets: 0.35 + r(6) * 0.35, jaw: 0.4 + r(7) * 0.3, lipLine: 0.3 + r(8) * 0.3, seed: who};
};
const paintCache = new Map<string, THREE.CanvasTexture>();
/** UV layout: SphereGeometry u = phi/2π (front +Z at u = 0.25), v = 1 - theta/π. Canvas 512×256. */
const facePaintTexture = (o: FacePaintOpts): THREE.CanvasTexture => {
	const key = JSON.stringify(o);
	const hit = paintCache.get(key);
	if (hit) return hit;
	const W = 512;
	const H = 256;
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const g = c.getContext('2d')!;
	const fx = W * 0.25; // face centre x
	const yAt = (yHead: number) => (Math.acos(Math.max(-1, Math.min(1, yHead / R))) / Math.PI) * H; // head-space y -> canvas y
	const xAt = (xHead: number) => fx + (Math.asin(Math.max(-1, Math.min(1, xHead / R))) / (Math.PI * 2)) * W;
	const crease = o.crease ?? '#7A3226';
	const rad = (x: number, y: number, r: number, col: string, a: number, sy = 1) => {
		g.save();
		g.translate(x, y);
		g.scale(1, sy);
		const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
		grd.addColorStop(0, col);
		grd.addColorStop(1, 'rgba(0,0,0,0)');
		g.globalAlpha = a;
		g.fillStyle = grd;
		g.beginPath();
		g.arc(0, 0, r, 0, Math.PI * 2);
		g.fill();
		g.restore();
	};
	const rr = (n: number) => random(`${o.seed ?? 'p'}-${n}`);
	// eye sockets
	if (o.sockets) for (const s of [-1, 1]) rad(xAt(s * 0.052), yAt(0.016), 22, '#5A2A30', 0.55 * o.sockets, 0.75);
	// blush
	if (o.blush) for (const s of [-1, 1]) rad(xAt(s * 0.078), yAt(-0.03), 20, '#E0645A', 0.55 * o.blush, 0.8);
	// freckles
	if (o.freckles)
		for (let i = 0; i < 46; i++) {
			const s = rr(i) < 0.5 ? -1 : 1;
			const x = xAt(s * (0.02 + rr(i + 100) * 0.07));
			const y = yAt(-0.005 - rr(i + 200) * 0.04);
			g.globalAlpha = 0.6 * o.freckles;
			g.fillStyle = '#8A4A2E';
			g.beginPath();
			g.arc(x, y, 1 + rr(i + 300) * 1.2, 0, Math.PI * 2);
			g.fill();
		}
	// stubble: speckle over the jaw and upper lip
	if (o.stubble) {
		g.globalAlpha = 1;
		for (let i = 0; i < 900; i++) {
			const ang = (rr(i + 1000) - 0.5) * 1.5;
			const yH = -0.03 - rr(i + 2000) * 0.1;
			const x = xAt(Math.sin(ang) * R * 0.95);
			const y = yAt(yH);
			if (Math.abs(x - fx) < 10 && yH > -0.075 && yH < -0.05) continue; // keep the lips clear
			g.fillStyle = `rgba(40,30,30,${0.35 * o.stubble})`;
			g.fillRect(x, y, 1.2, 1.2);
		}
		g.fillStyle = `rgba(50,38,38,${0.22 * o.stubble})`;
		g.beginPath();
		g.ellipse(fx, yAt(-0.085), 44, 20, 0, 0, Math.PI * 2);
		g.fill();
	}
	// lip line (under the lower lip) and nose-to-mouth creases
	if (o.lipLine) {
		g.globalAlpha = 0.45 * o.lipLine;
		g.strokeStyle = crease;
		g.lineWidth = 2;
		g.beginPath();
		g.moveTo(fx - 8, yAt(-0.075));
		g.quadraticCurveTo(fx, yAt(-0.08), fx + 8, yAt(-0.075));
		g.stroke();
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(xAt(s * 0.026), yAt(-0.028));
			g.quadraticCurveTo(xAt(s * 0.04), yAt(-0.05), xAt(s * 0.034), yAt(-0.07));
			g.stroke();
		}
	}
	// jaw line and the warm crease under the chin (skin shading, item 7)
	if (o.jaw) {
		const grd = g.createLinearGradient(0, yAt(-0.09), 0, H);
		grd.addColorStop(0, 'rgba(0,0,0,0)');
		grd.addColorStop(0.45, crease);
		grd.addColorStop(1, crease);
		g.globalAlpha = 0.5 * o.jaw;
		g.fillStyle = grd;
		g.fillRect(fx - 128, yAt(-0.09), 256, H);
	}
	g.globalAlpha = 1;
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	paintCache.set(key, t);
	return t;
};
/** The painted face overlay: a shell just outside the head, transparent except for the paint. Head space. */
export const FacePaint: React.FC<{opts: FacePaintOpts; scale?: Vec3}> = ({opts, scale = [1, 1, 1]}) => {
	const mat = useMemo(
		() => new THREE.MeshStandardMaterial({map: facePaintTexture(opts), transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1}),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[JSON.stringify(opts)],
	);
	return (
		<mesh scale={scale} material={mat} renderOrder={2}>
			<sphereGeometry args={[R * 1.004, 32, 24]} />
		</mesh>
	);
};

/* ───────── sculpted hair (item 6) ───────── */
export type SculptHair = 'quiff' | 'swoop' | 'afro' | 'crop' | 'waves' | 'mohawk' | 'mullet' | 'topknot';
export const SCULPT_HAIRS: SculptHair[] = ['quiff', 'swoop', 'afro', 'crop', 'waves', 'mohawk', 'mullet', 'topknot'];
/** A chunky faceted clump (low-poly icosahedron). */
const Clump: React.FC<{p: Vec3; s: Vec3; r?: Vec3; mat: THREE.Material}> = ({p, s, r = [0, 0, 0], mat}) => (
	<mesh position={p} scale={s} rotation={r} material={mat} castShadow>
		<icosahedronGeometry args={[1, 0]} />
	</mesh>
);
/** A hair cap that starts at a real hairline (forehead stays bare). */
const HairCap: React.FC<{mat: THREE.Material; theta?: number; tilt?: number; puff?: number}> = ({mat, theta = 0.44, tilt = -0.42, puff = 1.04}) => (
	<mesh position={[0, 0.012, -0.01]} rotation={[tilt, 0, 0]} scale={[puff, puff * 0.95, puff]} material={mat} castShadow>
		<sphereGeometry args={[R + 0.006, 14, 9, 0, Math.PI * 2, 0, Math.PI * theta]} />
	</mesh>
);
/** 8 sculpted chunky hairstyles with volume and a hairline. Head space. */
export const SculptedHair: React.FC<{style: SculptHair; color?: string; seed?: string}> = ({style, color = '#2A1E18', seed = 'h'}) => {
	const mat = m(color, 0.85, {flatShading: true});
	const rr = (n: number) => random(`${seed}-${style}-${n}`);
	switch (style) {
		case 'quiff':
			return (
				<group>
					<HairCap mat={mat} />
					<Clump p={[0, 0.13, 0.07]} s={[0.075, 0.05, 0.06]} r={[-0.5, 0, 0]} mat={mat} />
					<Clump p={[0.03, 0.14, 0.03]} s={[0.06, 0.045, 0.06]} mat={mat} />
					<Clump p={[-0.04, 0.13, 0.02]} s={[0.055, 0.04, 0.06]} mat={mat} />
				</group>
			);
		case 'swoop':
			return (
				<group>
					<HairCap mat={mat} theta={0.47} />
					<Clump p={[0.05, 0.12, 0.08]} s={[0.09, 0.035, 0.055]} r={[-0.3, 0, -0.35]} mat={mat} />
					<Clump p={[-0.06, 0.12, 0.04]} s={[0.06, 0.04, 0.07]} r={[0, 0, 0.3]} mat={mat} />
				</group>
			);
		case 'afro':
			return (
				<group>
					<HairCap mat={mat} theta={0.5} puff={1.08} />
					{Array.from({length: 14}, (_, i) => {
						const a = (i / 14) * Math.PI * 2;
						const up = 0.08 + rr(i) * 0.05;
						return <Clump key={i} p={[Math.sin(a) * 0.13, up, Math.cos(a) * 0.11 - 0.03]} s={[0.075, 0.07, 0.075]} r={[rr(i + 20), rr(i + 40), 0]} mat={mat} />;
					})}
					<Clump p={[0, 0.18, -0.02]} s={[0.12, 0.07, 0.12]} mat={mat} />
				</group>
			);
		case 'crop':
			return (
				<group>
					<HairCap mat={mat} theta={0.42} puff={1.02} />
					<Clump p={[0, 0.12, 0.06]} s={[0.08, 0.025, 0.045]} r={[-0.6, 0, 0]} mat={mat} />
				</group>
			);
		case 'waves':
			return (
				<group>
					<HairCap mat={mat} theta={0.5} />
					{[-1, 1].map((s) =>
						[0, 1, 2].map((k) => <Clump key={`${s}${k}`} p={[s * (0.12 + k * 0.012), 0.05 - k * 0.07, -0.02 - k * 0.02]} s={[0.04, 0.05, 0.07]} r={[0, 0, s * 0.3]} mat={mat} />),
					)}
					<Clump p={[0, 0.0, -0.12]} s={[0.12, 0.12, 0.05]} mat={mat} />
				</group>
			);
		case 'mohawk':
			return (
				<group>
					{[0, 1, 2, 3, 4].map((k) => (
						<mesh key={k} position={[0, 0.15 - Math.abs(k - 1.5) * 0.01, 0.07 - k * 0.045]} rotation={[-0.3 + k * 0.25, 0, 0]} material={mat} castShadow>
							<coneGeometry args={[0.03, 0.09, 4]} />
						</mesh>
					))}
					<HairCap mat={m(color, 0.95, {transparent: true, opacity: 0.35})} theta={0.42} puff={1.0} />
				</group>
			);
		case 'mullet':
			return (
				<group>
					<HairCap mat={mat} theta={0.46} />
					<Clump p={[0, 0.12, 0.05]} s={[0.07, 0.03, 0.05]} mat={mat} />
					<Clump p={[0, -0.07, -0.11]} s={[0.1, 0.11, 0.05]} mat={mat} />
					<Clump p={[0, -0.16, -0.1]} s={[0.08, 0.06, 0.04]} mat={mat} />
				</group>
			);
		case 'topknot':
			return (
				<group>
					<HairCap mat={mat} theta={0.48} puff={1.02} />
					<mesh position={[0, 0.19, -0.03]} material={mat} castShadow>
						<sphereGeometry args={[0.05, 8, 6]} />
					</mesh>
				</group>
			);
	}
};
/** Facial hair with volume (item 6): 'full' beard, 'chin' strap, 'handlebar' moustache, 'scruff'. Head space. */
export const VolumeBeard: React.FC<{kind: 'full' | 'chin' | 'handlebar' | 'scruff'; color?: string; seed?: string}> = ({kind, color = '#2A1E18', seed = 'bd'}) => {
	const mat = m(color, 0.9, {flatShading: true});
	const rr = (n: number) => random(`${seed}-${n}`);
	const tache = (
		<group>
			{[-1, 1].map((s) => (
				<Clump key={s} p={[s * 0.022, -0.04, Z + 0.006]} s={[0.026, 0.011, 0.014]} r={[0, 0, s * -0.25]} mat={mat} />
			))}
		</group>
	);
	if (kind === 'handlebar')
		return (
			<group>
				{tache}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.05, -0.036, Z]} rotation={[0, 0, s * 0.9]} material={mat}>
						<torusGeometry args={[0.016, 0.005, 5, 10, Math.PI]} />
					</mesh>
				))}
			</group>
		);
	const n = kind === 'full' ? 12 : kind === 'scruff' ? 9 : 7;
	return (
		<group>
			{kind !== 'chin' ? tache : null}
			{Array.from({length: n}, (_, i) => {
				const a = (i / (n - 1) - 0.5) * (kind === 'chin' ? 2.4 : 2.0);
				const drop = kind === 'full' ? 0.13 : 0.1;
				const y = -0.06 - Math.cos(a) * (drop - 0.06) - rr(i) * 0.01;
				const sz = kind === 'full' ? 0.04 : kind === 'scruff' ? 0.026 : 0.02;
				return <Clump key={i} p={[Math.sin(a) * 0.12, y, Math.cos(a) * 0.1 + 0.01]} s={[sz, sz * 1.1, sz * 0.8]} r={[rr(i + 9), rr(i + 19), 0]} mat={mat} />;
			})}
		</group>
	);
};

/* ───────── uniforms (item 9) ───────── */
export type Uniform = 'swat' | 'cop' | 'nurse' | 'doctor' | 'chef' | 'security' | 'judge' | 'pilot' | 'construction' | 'delivery';
export const UNIFORMS_LIST: Uniform[] = ['swat', 'cop', 'nurse', 'doctor', 'chef', 'security', 'judge', 'pilot', 'construction', 'delivery'];
export type UniformLook = {top: string; legs: string; hat?: React.ReactNode; torso?: React.ReactNode; hair?: 'none' | 'keep'};
const Badge: React.FC<{p: Vec3; c?: string}> = ({p, c = '#D9B24A'}) => (
	<mesh position={p} material={m(c, 0.3, {metalness: 0.9})}>
		<cylinderGeometry args={[0.022, 0.022, 0.008, 6]} />
	</mesh>
);
const Cap: React.FC<{c: string; band?: string; peak?: string; crown?: number}> = ({c, band, peak = '#141416', crown = 1}) => (
	<group position={[0, 0.085, 0]} rotation={[-0.12, 0, 0]}>
		<mesh material={m(c, 0.7)} scale={[1, 0.55 * crown, 1]} castShadow>
			<cylinderGeometry args={[0.165, 0.15, 0.13, 14]} />
		</mesh>
		{band ? (
			<mesh position={[0, -0.02, 0]} material={m(band, 0.5)}>
				<cylinderGeometry args={[0.152, 0.152, 0.025, 14, 1, true]} />
			</mesh>
		) : null}
		<mesh position={[0, -0.035, 0.12]} rotation={[0.3, 0, 0]} material={m(peak, 0.4)} scale={[1, 1, 0.6]}>
			<cylinderGeometry args={[0.1, 0.1, 0.012, 12, 1, false, -Math.PI / 2, Math.PI]} />
		</mesh>
	</group>
);
const Stripe: React.FC<{y: number; c: string; r?: number}> = ({y, c, r = 0.205}) => (
	<mesh position={[0, y, 0]} material={m(c, 0.3, {emissive: new THREE.Color(c), emissiveIntensity: 0.25})} scale={[1, 1, 0.74]}>
		<cylinderGeometry args={[r, r, 0.035, 6, 1, true]} />
	</mesh>
);
const Coat: React.FC<{c: string; len?: number}> = ({c, len = 0.7}) => (
	<group>
		<mesh position={[0, 0.2 - len / 2 + 0.25, 0]} material={m(c, 0.85)} scale={[1, 1, 0.78]} castShadow>
			<cylinderGeometry args={[0.215, 0.24, len, 6, 1, true]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.06, 0.38, 0.13]} rotation={[0.15, 0, s * -0.4]} material={m(c, 0.85)}>
				<boxGeometry args={[0.06, 0.18, 0.015]} />
			</mesh>
		))}
	</group>
);
/** What each uniform adds. Torso pieces use torso space (waist at origin, front +Z); hats use head space. */
export const uniformLook = (u: Uniform): UniformLook => {
	switch (u) {
		case 'swat':
			return {
				top: '#20242C',
				legs: '#20242C',
				hat: (
					<mesh position={[0, 0.06, 0]} material={m('#16181D', 0.5)} castShadow>
						<sphereGeometry args={[0.175, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
					</mesh>
				),
				torso: (
					<group>
						<mesh position={[0, 0.26, 0]} material={m('#2B3038', 0.8)} scale={[1, 1, 0.82]} castShadow>
							<cylinderGeometry args={[0.235, 0.205, 0.42, 6]} />
						</mesh>
						{[-1, 0, 1].map((i) => (
							<mesh key={i} position={[i * 0.07, 0.18, 0.15]} material={m('#16181D', 0.7)}>
								<boxGeometry args={[0.055, 0.08, 0.04]} />
							</mesh>
						))}
						<mesh position={[0, 0.34, 0.165]} material={m('#E8E0D2', 0.6)}>
							<boxGeometry args={[0.13, 0.035, 0.005]} />
						</mesh>
					</group>
				),
			};
		case 'cop':
			return {top: '#2C3E6B', legs: '#1E2740', hat: <Cap c="#1E2740" band="#141416" />, torso: <Badge p={[-0.09, 0.34, 0.135]} />};
		case 'nurse':
			return {top: '#5FB7C9', legs: '#5FB7C9', torso: <mesh position={[0.08, 0.34, 0.133]} material={m('#E8E0D2', 0.6)}><boxGeometry args={[0.06, 0.02, 0.004]} /></mesh>};
		case 'doctor':
			return {
				top: '#8FBFD8',
				legs: '#2E3A55',
				torso: (
					<group>
						<Coat c={OFF_WHITE} len={0.8} />
						<mesh position={[0, 0.36, 0.14]} rotation={[0.3, 0, 0]} material={m('#2A2A30', 0.4, {metalness: 0.6})}>
							<torusGeometry args={[0.07, 0.006, 6, 16, Math.PI]} />
						</mesh>
					</group>
				),
			};
		case 'chef':
			return {
				top: OFF_WHITE,
				legs: '#2A2A30',
				hair: 'none',
				hat: (
					<group position={[0, 0.12, 0]}>
						<mesh material={m(OFF_WHITE, 0.8)} castShadow>
							<cylinderGeometry args={[0.13, 0.12, 0.12, 14]} />
						</mesh>
						{[0, 1, 2, 3, 4].map((k) => (
							<mesh key={k} position={[Math.sin(k * 1.26) * 0.08, 0.1, Math.cos(k * 1.26) * 0.08]} material={m(OFF_WHITE, 0.8)}>
								<sphereGeometry args={[0.075, 10, 8]} />
							</mesh>
						))}
					</group>
				),
				torso: (
					<group>
						{[0, 1, 2].map((k) => [-1, 1].map((s) => <mesh key={`${k}${s}`} position={[s * 0.05, 0.38 - k * 0.09, 0.133]} material={m('#2A2A30', 0.4)}><sphereGeometry args={[0.009, 6, 5]} /></mesh>))}
						<mesh position={[0, -0.05, 0.12]} material={m('#D9D2C4', 0.9)}>
							<boxGeometry args={[0.32, 0.4, 0.02]} />
						</mesh>
					</group>
				),
			};
		case 'security':
			return {top: '#2A2B31', legs: '#2A2B31', hat: <Cap c="#2A2B31" />, torso: <mesh position={[0, 0.33, 0.135]} material={m('#D9B24A', 0.5)}><boxGeometry args={[0.22, 0.04, 0.004]} /></mesh>};
		case 'judge':
			return {
				top: '#111114',
				legs: '#111114',
				torso: (
					<group>
						<Coat c="#111114" len={1.05} />
						<mesh position={[0, 0.42, 0.1]} rotation={[0.3, 0, 0]} material={m(OFF_WHITE, 0.7)}>
							<boxGeometry args={[0.08, 0.06, 0.01]} />
						</mesh>
					</group>
				),
			};
		case 'pilot':
			return {
				top: OFF_WHITE,
				legs: '#1E2740',
				hat: <Cap c="#1E2740" band="#D9B24A" crown={1.15} />,
				torso: (
					<group>
						{[-1, 1].map((s) => (
							<mesh key={s} position={[s * 0.15, 0.48, 0]} material={m('#1E2740', 0.6)}>
								<boxGeometry args={[0.08, 0.012, 0.12]} />
							</mesh>
						))}
						<mesh position={[-0.09, 0.36, 0.135]} material={m('#D9B24A', 0.3, {metalness: 0.9})}>
							<boxGeometry args={[0.07, 0.016, 0.004]} />
						</mesh>
						<mesh position={[0, 0.3, 0.14]} material={m('#1E2740', 0.5)}>
							<boxGeometry args={[0.03, 0.2, 0.01]} />
						</mesh>
					</group>
				),
			};
		case 'construction':
			return {
				top: '#3B5A8A',
				legs: '#3A4E6E',
				hair: 'none',
				hat: (
					<group position={[0, 0.06, 0]} rotation={[-0.12, 0, 0]}>
						<mesh castShadow material={m('#F2B21A', 0.45)}>
							<sphereGeometry args={[0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
						</mesh>
						<mesh position={[0, 0.002, 0.04]} material={m('#F2B21A', 0.45)} scale={[1, 1, 1.15]}>
							<cylinderGeometry args={[0.2, 0.2, 0.016, 18]} />
						</mesh>
					</group>
				),
				torso: (
					<group>
						<mesh position={[0, 0.25, 0]} material={m('#FF7A1A', 0.7)} scale={[1, 1, 0.76]}>
							<cylinderGeometry args={[0.218, 0.178, 0.46, 6, 1, true]} />
						</mesh>
						<Stripe y={0.15} c="#E8E0D2" r={0.2} />
						<Stripe y={0.3} c="#E8E0D2" r={0.21} />
					</group>
				),
			};
		case 'delivery':
			return {
				top: '#C8283C',
				legs: '#2A2A30',
				hat: <Cap c="#C8283C" peak="#C8283C" />,
				torso: (
					<group>
						<mesh position={[0.02, 0.25, 0]} rotation={[0, 0, 0.75]} material={m('#2A2A30', 0.6)} scale={[1, 1, 0.75]}>
							<torusGeometry args={[0.22, 0.012, 5, 18]} />
						</mesh>
						<mesh position={[-0.2, 0.05, 0.02]} material={m('#B88A4A', 0.8)}>
							<boxGeometry args={[0.08, 0.2, 0.22]} />
						</mesh>
					</group>
				),
			};
	}
};

/* ───────── clothes detail (item 5) ───────── */
/** Collar, belt, pocket lines and a couple of painted wrinkles. Torso space (waist at origin, front +Z). */
export const ClothesDetail: React.FC<{top: THREE.Material; legs: THREE.Material; collar?: 'crew' | 'polo' | 'none'; belt?: boolean}> = ({top, legs, collar = 'crew', belt = true}) => {
	const dark = m('#1B1A20', 0.6);
	return (
		<group>
			{collar !== 'none' ? (
				<mesh position={[0, 0.5, 0.0]} rotation={[0.1, 0, 0]} material={top} scale={[1, 1, 0.75]}>
					<torusGeometry args={[0.075, 0.014, 6, 16]} />
				</mesh>
			) : null}
			{collar === 'polo'
				? [-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.04, 0.48, 0.07]} rotation={[0.5, 0, s * 0.6]} material={top}>
							<boxGeometry args={[0.06, 0.04, 0.01]} />
						</mesh>
					))
				: null}
			{belt ? (
				<group>
					<mesh position={[0, -0.03, 0]} material={dark} scale={[1, 1, 0.74]}>
						<cylinderGeometry args={[0.175, 0.175, 0.04, 6, 1, true]} />
					</mesh>
					<mesh position={[0, -0.03, 0.128]} material={m('#C9C6BF', 0.25, {metalness: 1})}>
						<boxGeometry args={[0.04, 0.03, 0.01]} />
					</mesh>
				</group>
			) : null}
			{/* pocket lines on the trousers */}
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * 0.1, -0.09, 0.105]} rotation={[0, 0, s * 0.5]} material={legs === top ? dark : m('#151520', 0.7, {transparent: true, opacity: 0.6})}>
					<boxGeometry args={[0.004, 0.07, 0.004]} />
				</mesh>
			))}
			{/* wrinkles: a few soft darker lines near the waist and under the arms */}
			{[0.06, 0.1].map((y, i) => (
				<mesh key={i} position={[0.03 * (i ? -1 : 1), y, 0.132]} rotation={[0, 0, 0.2 * (i ? 1 : -1)]} material={m('#000000', 1, {transparent: true, opacity: 0.12})}>
					<boxGeometry args={[0.09, 0.004, 0.002]} />
				</mesh>
			))}
		</group>
	);
};
/** Shoe sole + laces. Shoe space (Characters3D leg's foot group). */
export const ShoeDetail: React.FC<{sole?: string}> = ({sole = '#E8E0D2'}) => (
	<group>
		<mesh position={[0, -0.04, 0]} material={m(sole, 0.8)}>
			<boxGeometry args={[0.108, 0.022, 0.218]} />
		</mesh>
		{[0, 1, 2].map((k) => (
			<mesh key={k} position={[0, 0.037, 0.03 - k * 0.025]} material={m(OFF_WHITE, 0.6)}>
				<boxGeometry args={[0.05, 0.005, 0.006]} />
			</mesh>
		))}
	</group>
);
/** A separate thumb for the chunky block hand (hand space). */
export const Thumb: React.FC<{skin: THREE.Material; side: 1 | -1; curl?: number}> = ({skin, side, curl = 0.3}) => (
	<mesh position={[-side * 0.048, -0.015, 0.02]} rotation={[0.3, 0, -side * (0.5 + curl)]} material={skin} castShadow>
		<boxGeometry args={[0.03, 0.07, 0.03]} />
	</mesh>
);
/** A warmer, darker skin material for creases (neck, elbows): derived from the skin colour. */
const creaseCache = new Map<string, THREE.MeshStandardMaterial>();
export const creaseSkin = (skin: THREE.Material): THREE.Material => {
	const c = (skin as THREE.MeshStandardMaterial).color;
	if (!c) return skin;
	const key = c.getHexString();
	let x = creaseCache.get(key);
	if (!x) {
		const col = c.clone();
		col.multiply(new THREE.Color('#D9A08C'));
		x = new THREE.MeshStandardMaterial({color: col, roughness: 0.75, envMapIntensity: 0.3});
		creaseCache.set(key, x);
	}
	return x;
};

/** Options for Character's `kit` prop. */
export type CharacterKit = {
	/** acting face (true = rig from the expression) */
	face?: FaceRig | true;
	/** painted face overlay (true = seeded from `seed`) */
	paint?: FacePaintOpts | true;
	/** extra lid closure added on top of the rig (use blinkAt) */
	blink?: number;
	/** clothes detail, skin creases, thicker neck, broader shoulders, longer arms, bigger hands with thumbs */
	detail?: boolean;
	/** sculpted hairstyle (replaces `hair`) */
	sculpt?: SculptHair;
	/** volume beard (replaces `facial`) */
	beard?: 'full' | 'chin' | 'handlebar' | 'scruff';
	/** work uniform */
	uniform?: Uniform;
	/** big-take head stretch (takeAt().stretch) */
	stretch?: number;
	/** seed for paint variety */
	seed?: string;
};
/** Expression → mood for the acting face. */
export const moodOf = (e: string): FaceMood => (['neutral', 'happy', 'worried', 'shocked', 'angry', 'smug', 'deadpan'].includes(e) ? (e as FaceMood) : 'neutral');
