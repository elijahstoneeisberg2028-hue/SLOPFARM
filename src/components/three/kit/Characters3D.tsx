/**
 * 3D kit: characters. Generic "studio clay" figures (no likenesses of real people), with
 * outfits, a jointed rig, named poses, procedural walk/run cycles and simple expressive faces.
 *
 * Rig (all angles in radians, positive = the natural direction):
 *   shoulder.fwd  raises the arm forward, shoulder.out raises it sideways, elbow bends the forearm forward;
 *   hip.fwd swings the leg forward, knee bends the shin back; spine leans the torso forward;
 *   head.turn looks left/right (+ = to the figure's left), head.tilt nods down.
 * A standing adult is 1.8 tall; origin between the feet; faces +Z.
 */
import React, {createContext, useContext, useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {color} from '../../../design/tokens';
import {MAT, lerp, type Vec3} from './materials';
import type {GalleryItem} from './gallery';
import {ActingFace, ClothesDetail, FacePaint, SculptedHair, ShoeDetail, Thumb, VolumeBeard, creaseSkin, moodOf, paintFor, rigFor, uniformLook, type CharacterKit, type FaceRig} from './Faces3D';

/* ------------------------------------------------------------------ pose model */
/** `twist` turns the upper arm about its own axis, steering the elbow bend: +π/2 bends the forearm inwards/upwards. */
export type Limb = {fwd: number; out: number; bend: number; twist?: number};
export type Pose = {
	lArm: Limb;
	rArm: Limb;
	lLeg: {fwd: number; bend: number};
	rLeg: {fwd: number; bend: number};
	spine: number;
	head: {turn: number; tilt: number};
	/** Vertical body offset (bob, jump, crouch). */
	lift: number;
};

const arm = (fwd: number, out: number, bend: number, twist = 0): Limb => ({fwd, out, bend, twist});
const leg = (fwd: number, bend: number) => ({fwd, bend});

export const POSES = {
	stand: {lArm: arm(0, 0.08, 0.12), rArm: arm(0, 0.08, 0.12), lLeg: leg(0, 0), rLeg: leg(0, 0), spine: 0, head: {turn: 0, tilt: 0}, lift: 0},
	/** Right arm pointing straight ahead. */
	point: {lArm: arm(0.05, 0.1, 0.2), rArm: arm(1.5, 0.12, 0), lLeg: leg(0, 0), rLeg: leg(-0.05, 0.05), spine: 0.04, head: {turn: 0, tilt: -0.05}, lift: 0},
	/** Arms thrown up and out, leaning back. */
	shocked: {lArm: arm(0.25, 1.35, 1.0, 1.57), rArm: arm(0.25, 1.35, 1.0, 1.57), lLeg: leg(-0.1, 0.1), rLeg: leg(0.12, 0.05), spine: -0.16, head: {turn: 0, tilt: -0.12}, lift: 0},
	/** Both hands on the head. */
	panic: {lArm: arm(0.3, 2.05, 2.25, 1.57), rArm: arm(0.3, 2.05, 2.25, 1.57), lLeg: leg(0, 0.05), rLeg: leg(0.05, 0.1), spine: 0.08, head: {turn: 0, tilt: 0.1}, lift: 0},
	/** Both hands forward at chest height, as if holding something out. */
	holdMoney: {lArm: arm(0.75, 0.18, 0.95), rArm: arm(0.75, 0.18, 0.95), lLeg: leg(0, 0), rLeg: leg(0, 0), spine: 0.02, head: {turn: 0, tilt: 0.12}, lift: 0},
	/** Right hand offered forward (handing over). */
	give: {lArm: arm(0, 0.08, 0.15), rArm: arm(1.15, 0.05, 0.35), lLeg: leg(-0.08, 0.05), rLeg: leg(0.15, 0.05), spine: 0.14, head: {turn: 0, tilt: 0.05}, lift: 0},
	/** Both arms raised in triumph. */
	cheer: {lArm: arm(0.25, 2.6, 0.15), rArm: arm(0.25, 2.6, 0.15), lLeg: leg(0, 0), rLeg: leg(0, 0), spine: -0.08, head: {turn: 0, tilt: -0.2}, lift: 0.04},
	/** Slumped, head down, arms hanging. */
	worried: {lArm: arm(0.1, 0.04, 0.5), rArm: arm(0.35, 0.15, 1.9), lLeg: leg(0, 0.05), rLeg: leg(0, 0.05), spine: 0.2, head: {turn: 0.05, tilt: 0.28}, lift: -0.02},
	/** Arms crossed-ish, confident. */
	smug: {lArm: arm(0.3, 0.12, 1.75, -0.75), rArm: arm(0.38, 0.12, 1.6, -0.75), lLeg: leg(0, 0), rLeg: leg(0.08, 0), spine: -0.05, head: {turn: 0, tilt: -0.08}, lift: 0},
	/** Seated (bench, chair): thighs forward, shins down, hands resting on the knees. */
	sit: {lArm: arm(0.55, 0.12, 0.85), rArm: arm(0.55, 0.12, 0.85), lLeg: leg(1.5, 1.5), rLeg: leg(1.5, 1.5), spine: 0.12, head: {turn: 0, tilt: 0.1}, lift: -0.5},
	/** Right arm carries a briefcase/bag at the side. */
	carry: {lArm: arm(0.05, 0.1, 0.15), rArm: arm(0, 0.14, 0), lLeg: leg(0, 0), rLeg: leg(0, 0), spine: 0, head: {turn: 0, tilt: 0}, lift: 0},
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

const mixLimb = (a: Limb, b: Limb, t: number): Limb => ({fwd: lerp(a.fwd, b.fwd, t), out: lerp(a.out, b.out, t), bend: lerp(a.bend, b.bend, t), twist: lerp(a.twist ?? 0, b.twist ?? 0, t)});
const mixLeg = (a: {fwd: number; bend: number}, b: {fwd: number; bend: number}, t: number) => ({fwd: lerp(a.fwd, b.fwd, t), bend: lerp(a.bend, b.bend, t)});
/** Blend two poses (t = 0 → a, 1 → b). */
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
	lArm: mixLimb(a.lArm, b.lArm, t),
	rArm: mixLimb(a.rArm, b.rArm, t),
	lLeg: mixLeg(a.lLeg, b.lLeg, t),
	rLeg: mixLeg(a.rLeg, b.rLeg, t),
	spine: lerp(a.spine, b.spine, t),
	head: {turn: lerp(a.head.turn, b.head.turn, t), tilt: lerp(a.head.tilt, b.head.tilt, t)},
	lift: lerp(a.lift, b.lift, t),
});

/*
 * PLANTED-FOOT GAIT (owner's review: no sliding feet). Each leg spends part of the cycle on the ground (stance) and the
 * rest swinging forward. In stance the foot moves back in a straight line at exactly the speed the body moves forward
 * (Motion3D advances the phase by distance: one cycle = one stride), so it stays planted; the hips sit as high as the
 * stance legs allow and each leg is solved (two-bone IK) to put its foot exactly where it belongs: on the ground in
 * stance, lifted a little in swing. So no foot slides, floats or sinks into the floor.
 * Geometry: foot forward of the hip = thigh·sin(fwd) + shin·sin(fwd − bend), foot below the hip = thigh·cos(fwd) + shin·cos(fwd − bend).
 */
const THIGH = 0.44;
const SHIN = 0.43;
const LEG = THIGH + SHIN;
const ss = (k: number) => {
	const x = Math.min(1, Math.max(0, k));
	return x * x * (3 - 2 * x);
};
/** Two-bone IK: hip angle and knee bend that put the foot x forward of and h below the hip. */
const solveLeg = (x: number, h: number): {fwd: number; bend: number} => {
	const d = Math.min(LEG - 1e-4, Math.max(0.2, Math.hypot(x, h)));
	const knee = Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN))));
	const a = Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))));
	return {fwd: Math.atan2(x, h) + a, bend: Math.PI - knee};
};
type Foot = {x: number; up: number; stance: boolean};
/** One foot at cycle position u (0..1): on the ground for the first `duty` of the cycle, then swinging forward. */
const footAt = (u: number, duty: number, reach: number, clearance: number): Foot => {
	const v = u - Math.floor(u);
	if (v < duty) return {x: reach * (1 - (2 * v) / duty), up: 0, stance: true}; // from in front of the hip to behind it, steady
	const k = (v - duty) / (1 - duty);
	return {x: -reach + 2 * reach * ss(k), up: Math.sin(Math.PI * k) * clearance, stance: false};
};
/** Shared cycle: `stride` metres per cycle, so phase 2π = one stride (matches Motion3D STRIDE_WALK / STRIDE_RUN). */
const gait = (phase: number, o: {stride: number; duty: number; clearance: number; crouch: number; bob: number; arms: number; armBend: number; spine: number; tilt: number; hop: number}): Pose => {
	const u = phase / (Math.PI * 2);
	const reach = (o.duty * o.stride) / 2;
	const L = footAt(u, o.duty, reach, o.clearance);
	const R = footAt(u + 0.5, o.duty, reach, o.clearance);
	const reachOf = (x: number) => Math.sqrt(Math.max(0, (LEG - o.crouch) ** 2 - x * x)); // hip height a slightly bent stance leg gives
	// hips: as high as every planted foot allows; in the air (running) a small hop between the two landings
	let hip: number;
	if (L.stance || R.stance) hip = Math.min(L.stance ? reachOf(L.x) : 9, R.stance ? reachOf(R.x) : 9, reachOf(reach) + o.bob); // knees soften mid-step: a gentle rise and fall
	else {
		const v = (u - Math.floor(u)) % 0.5;
		const k = Math.max(0, Math.min(1, (v - o.duty) / (0.5 - o.duty)));
		hip = reachOf(reach) + Math.sin(Math.PI * k) * o.hop;
	}
	const l = solveLeg(L.x, hip - L.up);
	const r = solveLeg(R.x, hip - R.up);
	// arms swing against the legs (left arm with the right leg)
	const la = (R.x / Math.max(0.01, reach)) * o.arms;
	const ra = (L.x / Math.max(0.01, reach)) * o.arms;
	return {
		lArm: arm(la, 0.09, o.armBend + Math.max(0, la) * 0.3),
		rArm: arm(ra, 0.09, o.armBend + Math.max(0, ra) * 0.3),
		lLeg: leg(l.fwd, l.bend),
		rLeg: leg(r.fwd, r.bend),
		spine: o.spine,
		head: {turn: 0, tilt: o.tilt},
		lift: hip - LEG,
	};
};

/** Walk cycle at `phase` (radians; one cycle = a 1.4 m stride, so the planted foot never slides). */
export const walkPose = (phase: number, amount = 1): Pose => mixPose(POSES.stand, gait(phase, {stride: 1.4, duty: 0.58, clearance: 0.1, crouch: 0.012, bob: 0.04, arms: 0.42, armBend: 0.25, spine: 0.05, tilt: 0, hop: 0}), amount);

/** Run cycle at `phase` (one cycle = a 2.4 m stride: short ground contact, a little time in the air). */
export const runPose = (phase: number, amount = 1): Pose => mixPose(POSES.stand, gait(phase, {stride: 2.4, duty: 0.38, clearance: 0.38, crouch: 0.06, bob: 0.03, arms: 0.95, armBend: 1.5, spine: 0.32, tilt: -0.15, hop: 0.06}), amount);

/* ------------------------------------------------------------------ outfits */
export type Outfit = 'generic' | 'businessperson' | 'investor' | 'banker' | 'executive' | 'worker';
/** deadpan (owner's review): half-closed eyes, flat brows, a flat mouth: the bored straight face of the format. */
export type Expression = 'neutral' | 'happy' | 'worried' | 'shocked' | 'angry' | 'smug' | 'deadpan';
export type Hair = 'none' | 'short' | 'bun' | 'cap' | 'long' | 'bob' | 'curly' | 'side' | 'buzz' | 'spiky' | 'ponytail' | 'beanie' | 'bald';
export type Facial = 'none' | 'beard' | 'mustache' | 'goatee';
export type HeadShape = 'round' | 'long' | 'wide';
export type Build = 'regular' | 'slim' | 'wide';

type OutfitSpec = {
	jacket?: THREE.Material;
	trousers?: THREE.Material;
	shirt?: boolean;
	tie?: THREE.Material;
	hat?: 'bowler' | 'hardhat' | 'none';
	glasses?: boolean;
	vest?: THREE.Material;
	shoes: THREE.Material;
	hair: Hair;
};

const mat = (c: string, roughness = 0.7) => new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, envMapIntensity: 0.3});
const CLOTH = {
	suit: mat('#2A2B31', 0.65),
	suitDark: mat('#16161A', 0.55),
	cardigan: mat('#7D7466', 0.95),
	overalls: mat('#4A4F5C', 0.9),
	hardhat: mat(color.goldBright, 0.45),
	shoe: mat('#121214', 0.4),
	hair: mat('#1C1A18', 0.8),
};

const OUTFITS: Record<Outfit, OutfitSpec> = {
	generic: {shoes: MAT.clayDim, hair: 'none'},
	businessperson: {jacket: CLOTH.suit, trousers: CLOTH.suit, shirt: true, tie: MAT.gold, shoes: CLOTH.shoe, hair: 'short'},
	investor: {vest: CLOTH.cardigan, trousers: MAT.graphite, glasses: true, shoes: CLOTH.shoe, hair: 'bun'},
	banker: {jacket: CLOTH.suitDark, trousers: CLOTH.suitDark, shirt: true, tie: MAT.goldDeep, hat: 'bowler', shoes: CLOTH.shoe, hair: 'none'},
	executive: {jacket: CLOTH.suitDark, trousers: CLOTH.suitDark, shirt: true, tie: MAT.crimson, shoes: CLOTH.shoe, hair: 'short'},
	worker: {vest: CLOTH.overalls, trousers: CLOTH.overalls, hat: 'hardhat', shoes: CLOTH.shoe, hair: 'none'},
};

/* ------------------------------------------------------------------ dimensions */
const D = {
	hipY: 0.93,
	hipX: 0.1,
	thigh: 0.44,
	shin: 0.43,
	shoulderY: 1.43,
	shoulderX: 0.215,
	upperArm: 0.29,
	forearm: 0.27,
	headY: 1.63,
	headR: 0.145,
	limbR: 0.052,
};

/** "Chunky" figures (the Dec 2026 low-poly look): thick six-sided block limbs with flat ends, short sleeves,
 *  big block hands and a boxy torso. Switched on for everything inside <Stage3D lowPoly>. */
export const ChunkyCtx = createContext(false);
const CHUNKY_SKIN = '#D99A6C';
const CHUNKY_TEE = '#F1F1EE';
const CHUNKY_PANTS = '#2F3B5C';
const useChunky = () => useContext(ChunkyCtx);

const Seg: React.FC<{len: number; r: number; material: THREE.Material; r2?: number}> = ({len, r, material}) => {
	const chunky = useChunky();
	return (
		<mesh position={[0, -len / 2, 0]} castShadow receiveShadow material={material}>
			{chunky ? <cylinderGeometry args={[r * 1.5, r * 1.32, len + 0.03, 6]} /> : <capsuleGeometry args={[r, Math.max(0.001, len - r * 2 + 0.02), 6, 12]} />}
		</mesh>
	);
};

/* ------------------------------------------------------------------ face */
/** Acting-face rig for a Character: the kit's rig, or one built from the expression, with talking mapped to the mouth. */
const faceRigOf = (f: FaceRig | true, expression: Expression, talk: number): FaceRig => {
	const base = f === true ? rigFor(moodOf(expression)) : f;
	return talk > 0.05 ? {...base, mouth: 'talk', open: talk} : base;
};

const Face: React.FC<{expression: Expression; glasses?: boolean; blink?: boolean; nose?: THREE.Material; talk?: number; noFace?: boolean}> = ({expression, glasses, blink, nose, talk = 0, noFace}) => {
	if (noFace)
		return nose ? (
			<mesh position={[0, -0.018, D.headR * 0.93 + 0.012]} rotation={[-0.25, Math.PI / 4, 0]} material={nose} castShadow>
				<coneGeometry args={[0.024, 0.055, 4]} />
			</mesh>
		) : null;
	const R = D.headR;
	const z = R * 0.93;
	const eyeY = 0.012;
	const eyeX = 0.052;
	const shocked = expression === 'shocked';
	const happy = expression === 'happy' || expression === 'smug';
	const eyeScale: Vec3 = blink ? [1.1, 0.15, 0.6] : expression === 'deadpan' ? [1.05, 0.55, 0.6] : shocked ? [1.45, 1.75, 0.6] : happy ? [1.05, 0.5, 0.6] : expression === 'angry' ? [1.1, 0.75, 0.6] : [1, 1.15, 0.6];
	// brows: [rotation of left brow, height]
	const browRot = expression === 'worried' ? -0.45 : expression === 'angry' ? 0.55 : expression === 'shocked' ? -0.2 : expression === 'smug' ? 0.18 : 0;
	const browY = expression === 'deadpan' ? 0.04 : expression === 'shocked' ? 0.08 : expression === 'worried' ? 0.062 : expression === 'angry' ? 0.044 : 0.052;
	const mouth = (() => {
		if (talk > 0.05)
			return (
				<mesh position={[0, -0.06, z - 0.01]} scale={[0.9 + 0.2 * talk, 0.25 + 1.1 * talk, 0.5]} material={MAT.ink}>
					<sphereGeometry args={[0.03, 14, 10]} />
				</mesh>
			);
		switch (expression) {
			case 'happy':
				return (
					<mesh position={[0, -0.05, z - 0.006]} rotation={[0, 0, Math.PI]} material={MAT.ink}>
						<torusGeometry args={[0.038, 0.009, 6, 16, Math.PI]} />
					</mesh>
				);
			case 'smug':
				return (
					<mesh position={[0.012, -0.052, z - 0.006]} rotation={[0, 0, Math.PI + 0.35]} material={MAT.ink}>
						<torusGeometry args={[0.03, 0.008, 6, 14, Math.PI * 0.7]} />
					</mesh>
				);
			case 'worried':
			case 'angry':
				return (
					<mesh position={[0, -0.075, z - 0.012]} material={MAT.ink}>
						<torusGeometry args={[0.032, 0.008, 6, 14, Math.PI]} />
					</mesh>
				);
			case 'shocked':
				return (
					<mesh position={[0, -0.062, z - 0.01]} scale={[0.8, 1.15, 0.5]} material={MAT.ink}>
						<sphereGeometry args={[0.03, 14, 10]} />
					</mesh>
				);
			default:
				return (
					<mesh position={[0, -0.055, z - 0.008]} material={MAT.ink}>
						<boxGeometry args={[0.05, 0.011, 0.01]} />
					</mesh>
				);
		}
	})();
	return (
		<group>
			{[-1, 1].map((side) => (
				<group key={side}>
					<mesh position={[side * eyeX, eyeY, z - 0.01]} scale={eyeScale} material={MAT.ink}>
						<sphereGeometry args={[0.017, 12, 10]} />
					</mesh>
					<mesh position={[side * eyeX, eyeY + browY, z - 0.004]} rotation={[0, 0, side * browRot]} material={MAT.ink}>
						<boxGeometry args={[0.048, 0.011, 0.012]} />
					</mesh>
					{glasses ? (
						<mesh position={[side * eyeX, eyeY, z + 0.012]} material={MAT.goldDeep}>
							<torusGeometry args={[0.03, 0.0045, 6, 20]} />
						</mesh>
					) : null}
				</group>
			))}
			{glasses ? (
				<mesh position={[0, eyeY, z + 0.012]} material={MAT.goldDeep}>
					<boxGeometry args={[0.045, 0.006, 0.006]} />
				</mesh>
			) : null}
			{mouth}
			{nose ? (
				<mesh position={[0, -0.018, z + 0.012]} rotation={[-0.25, Math.PI / 4, 0]} material={nose} castShadow>
					<coneGeometry args={[0.024, 0.055, 4]} />
				</mesh>
			) : null}
		</group>
	);
};

/* ------------------------------------------------------------------ hair, facial hair, builds (variety) */
const BUILD_W: Record<Build, number> = {regular: 1, slim: 0.88, wide: 1.2};
const HEAD_SCALE: Record<HeadShape, Vec3> = {round: [0.94, 1.05, 0.96], long: [0.86, 1.16, 0.92], wide: [1.06, 0.98, 1.0]};
const hatMats = new Map<string, THREE.Material>();
const hatMat = (c: string) => {
	if (!hatMats.has(c)) hatMats.set(c, mat(c, 0.9));
	return hatMats.get(c)!;
};
/** Extra hair styles (head space: origin at head centre, front +Z). 'short' and 'bun' are drawn by Character itself. */
const HairExtra: React.FC<{style: Hair; m: THREE.Material; hat: string}> = ({style, m, hat}) => {
	const R = D.headR;
	const cap = (rx = -0.3, scaleY = 0.85, theta = 0.52) => (
		<mesh position={[0, 0.03, -0.012]} rotation={[rx, 0, 0]} material={m} scale={[1.0, scaleY, 1.02]} castShadow>
			<sphereGeometry args={[R + 0.008, 16, 10, 0, Math.PI * 2, 0, Math.PI * theta]} />
		</mesh>
	);
	switch (style) {
		case 'long':
			return (
				<group>
					{cap()}
					<mesh position={[0, -0.09, -0.085]} material={m} castShadow>
						<boxGeometry args={[0.3, 0.32, 0.09]} />
					</mesh>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.138, -0.07, -0.01]} material={m} castShadow>
							<boxGeometry args={[0.05, 0.28, 0.17]} />
						</mesh>
					))}
				</group>
			);
		case 'bob':
			return (
				<group>
					{cap(-0.2, 0.9)}
					<mesh position={[0, -0.03, -0.07]} material={m} castShadow>
						<boxGeometry args={[0.31, 0.17, 0.12]} />
					</mesh>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.14, -0.03, 0.01]} material={m} castShadow>
							<boxGeometry args={[0.05, 0.17, 0.2]} />
						</mesh>
					))}
					<mesh position={[0, 0.09, 0.105]} rotation={[0.5, 0, 0]} material={m}>
						<boxGeometry args={[0.24, 0.05, 0.06]} />
					</mesh>
				</group>
			);
		case 'curly':
			return (
				<group>
					{cap(-0.25, 0.9)}
					{Array.from({length: 11}, (_, i) => {
						const a = (i / 11) * Math.PI * 2;
						const ring = i % 2 ? 0.1 : 0.06;
						return (
							<mesh key={i} position={[Math.sin(a) * ring, 0.12 + (i % 3) * 0.015, Math.cos(a) * ring - 0.02]} material={m} castShadow>
								<sphereGeometry args={[0.055, 7, 5]} />
							</mesh>
						);
					})}
				</group>
			);
		case 'side':
			return (
				<group>
					{cap(-0.3, 0.85)}
					<mesh position={[0.03, 0.115, 0.08]} rotation={[0.35, 0, -0.35]} material={m} castShadow>
						<boxGeometry args={[0.22, 0.05, 0.12]} />
					</mesh>
				</group>
			);
		case 'buzz':
			return cap(-0.25, 0.78, 0.46);
		case 'spiky':
			return (
				<group>
					{cap(-0.3, 0.8)}
					{Array.from({length: 7}, (_, i) => {
						const a = ((i - 3) / 3) * 0.9;
						return (
							<mesh key={i} position={[Math.sin(a) * 0.08, 0.15, Math.cos(a) * 0.02 - 0.02]} rotation={[-0.2, 0, -a * 0.6]} material={m} castShadow>
								<coneGeometry args={[0.035, 0.1, 4]} />
							</mesh>
						);
					})}
				</group>
			);
		case 'ponytail':
			return (
				<group>
					{cap(-0.35, 0.85)}
					<mesh position={[0, 0.02, -0.16]} rotation={[0.5, 0, 0]} material={m} castShadow>
						<cylinderGeometry args={[0.035, 0.02, 0.2, 6]} />
					</mesh>
				</group>
			);
		case 'beanie':
			return (
				<group>
					<mesh position={[0, 0.04, -0.01]} rotation={[-0.2, 0, 0]} material={hatMat(hat)} scale={[1.04, 1.0, 1.06]} castShadow>
						<sphereGeometry args={[R + 0.012, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
					</mesh>
					<mesh position={[0, 0.04, -0.01]} rotation={[-0.2, 0, 0]} material={hatMat(hat)} castShadow>
						<cylinderGeometry args={[R + 0.022, R + 0.022, 0.05, 10]} />
					</mesh>
					<mesh position={[0, 0.19, -0.04]} material={hatMat('#F4F1EA')} castShadow>
						<sphereGeometry args={[0.03, 6, 4]} />
					</mesh>
				</group>
			);
		case 'bald':
			return (
				<mesh position={[0, -0.005, -0.02]} rotation={[0.15, 0, 0]} material={m}>
					<torusGeometry args={[R - 0.005, 0.022, 4, 12, Math.PI * 1.1]} />
				</mesh>
			);
		default:
			return null;
	}
};
/** Beard / moustache / goatee in the hair colour (head space). */
const FacialHair: React.FC<{kind: Facial; m: THREE.Material}> = ({kind, m}) => {
	if (kind === 'none') return null;
	const R = D.headR;
	const z = R * 0.93;
	const tache = (
		<mesh position={[0, -0.038, z + 0.004]} material={m}>
			<boxGeometry args={[0.075, 0.018, 0.02]} />
		</mesh>
	);
	if (kind === 'mustache') return tache;
	if (kind === 'goatee')
		return (
			<group>
				{tache}
				<mesh position={[0, -0.105, z - 0.03]} material={m}>
					<boxGeometry args={[0.05, 0.05, 0.05]} />
				</mesh>
			</group>
		);
	return (
		<group>
			{tache}
			<mesh material={m} scale={[1.0, 1.06, 1.0]} castShadow>
				<sphereGeometry args={[R + 0.01, 14, 9, -Math.PI * 0.12, Math.PI * 1.24, Math.PI * 0.66, Math.PI * 0.34]} />
			</mesh>
		</group>
	);
};

/* ------------------------------------------------------------------ character */
export type CharacterProps = {
	position?: Vec3;
	/** Facing angle around Y (0 = towards camera / +Z; Math.PI/2 = towards +X). */
	facing?: number;
	scale?: number;
	outfit?: Outfit;
	pose?: Pose;
	expression?: Expression;
	/** Override the skin/body material colour (e.g. dim crowd members). */
	skin?: string;
	/** Tie / accent material override. */
	accent?: 'gold' | 'crimson' | 'cream';
	hair?: Hair;
	/** Facial hair (uses the hair colour). */
	facial?: Facial;
	headShape?: HeadShape;
	/** Body width: slim / regular / wide. */
	build?: Build;
	/** Beanie colour for hair="beanie". */
	hatColor?: string;
	/** Eyes closed this frame. */
	blink?: boolean;
	/** Whole-figure opacity (0..1) for fades. */
	opacity?: number;
	/** Props held in the hands, positioned at the palm (hand space: −Y runs along the forearm). */
	rightHand?: React.ReactNode;
	leftHand?: React.ReactNode;
	/** Shirt/top colour for outfits without a jacket or vest (e.g. a bright T-shirt). */
	top?: string;
	/** Extra props worn on the head (head space: origin at the head centre, front = +Z), e.g. sunglasses or a cap. */
	headProp?: React.ReactNode;
	/** Hair colour override (default near-black), e.g. '#D9D9DE' for grey. */
	hairColor?: string;
	/** Force glasses on/off regardless of outfit. */
	glasses?: boolean;
	/** Glossy black leather moto jacket (shiny material, wide collar + lapels, silver zips) over a dark tee. */
	leather?: boolean;
	/** Override the trouser colour (otherwise skin/outfit). */
	legs?: string;
	/** body parts that have been 'paid' away (comedy): hidden limbs / nose */
	missing?: {lArm?: boolean; rArm?: boolean; lLeg?: boolean; rLeg?: boolean; nose?: boolean};
	/** Mouth open 0..1 (talking / shouting; see talkAt). Overrides the expression's mouth when > 0.05. */
	talk?: number;
	/** Squash & stretch: + stretches tall/thin, - squashes short/wide (volume kept). Use react() for a pop. */
	squash?: number;
	/** LOOK OVERHAUL (opt-in): acting face, painted face, sculpted hair, volume beard, uniform, clothes detail and
	 *  sturdier proportions. See Faces3D. Leave unset and the figure is drawn exactly as before. */
	kit?: CharacterKit;
	/** Extra props worn on the torso (torso space: waist at origin, front = +Z), e.g. a badge or a vest. */
	torsoProp?: React.ReactNode;
};

/** Glossy black leather (moto jacket). */
const LEATHER = new THREE.MeshStandardMaterial({color: new THREE.Color('#0E0E10'), roughness: 0.2, metalness: 0.25, envMapIntensity: 1.6});
const ZIP = new THREE.MeshStandardMaterial({color: new THREE.Color('#D8DCE2'), roughness: 0.2, metalness: 1, envMapIntensity: 1.4});
const TEE = new THREE.MeshStandardMaterial({color: new THREE.Color('#202023'), roughness: 0.9});

/** Moto-jacket details on the torso (torso group: waist at origin, front +Z): dark tee in the V, wide glossy lapels,
 *  a stand-up collar, an off-centre silver zip and two zipped chest pockets. */
const LeatherDetails: React.FC = () => (
	<group>
		{/* tee in the open V */}
		<mesh position={[0, 0.36, 0.112]} rotation={[0.12, 0, Math.PI]} material={TEE}>
			<coneGeometry args={[0.075, 0.2, 3]} />
		</mesh>
		{/* lapels */}
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.075, 0.37, 0.118]} rotation={[0.18, s * 0.12, s * -0.42]} material={LEATHER} castShadow>
				<boxGeometry args={[0.085, 0.2, 0.022]} />
			</mesh>
		))}
		{/* stand-up collar */}
		<mesh position={[0, 0.47, -0.005]} rotation={[0.08, 0, 0]} material={LEATHER} scale={[1, 1, 0.82]}>
			<cylinderGeometry args={[0.085, 0.1, 0.06, 18, 1, true]} />
		</mesh>
		{/* off-centre zip */}
		<mesh position={[0.045, 0.16, 0.122]} rotation={[0.08, 0, 0.07]} material={ZIP}>
			<boxGeometry args={[0.008, 0.26, 0.008]} />
		</mesh>
		{/* chest pocket zips */}
		{[-1, 1].map((s) => (
			<mesh key={`p${s}`} position={[s * 0.09, 0.26, 0.116]} rotation={[0.1, 0, s * 0.5]} material={ZIP}>
				<boxGeometry args={[0.006, 0.075, 0.006]} />
			</mesh>
		))}
	</group>
);

const useFaded = (base: THREE.Material, opacity: number, override?: string) =>
	useMemo(() => {
		if (opacity >= 1 && !override) return base;
		const m = base.clone() as THREE.MeshStandardMaterial;
		if (override) m.color = new THREE.Color(override);
		if (opacity < 1) {
			m.transparent = true;
			m.opacity = opacity;
			m.depthWrite = opacity > 0.6;
		}
		return m;
	}, [base, opacity, override]);

export const Character: React.FC<CharacterProps> = ({
	position = [0, 0, 0],
	facing = 0,
	scale = 1,
	outfit = 'generic',
	pose = POSES.stand,
	expression = 'neutral',
	skin,
	accent,
	hair,
	blink = false,
	opacity = 1,
	rightHand,
	leftHand,
	top,
	headProp,
	missing = {},
	hairColor,
	glasses,
	leather = false,
	legs,
	facial = 'none',
	headShape = 'round',
	build = 'regular',
	hatColor = '#C0392B',
	talk = 0,
	squash = 0,
	kit,
	torsoProp,
}) => {
	const o = OUTFITS[outfit];
	const uni = kit?.uniform ? uniformLook(kit.uniform) : undefined;
	const topIn = uni ? uni.top : top;
	const legsIn = uni ? uni.legs : legs;
	const detail = !!kit?.detail;
	const hairM = useMemo(() => (hairColor ? mat(hairColor, 0.85) : CLOTH.hair), [hairColor]);
	const q = Math.round(opacity * 20) / 20; // quantise to limit material clones
	const chunkyNow = useChunky();
	// chunky look: warm tan skin and a plain white tee unless the scene says otherwise
	const skinC = skin ?? (chunkyNow ? CHUNKY_SKIN : undefined);
	const topC = topIn ?? (chunkyNow && !o.jacket && !o.vest ? CHUNKY_TEE : undefined);
	const skinM = useFaded(MAT.clay, q, skinC);
	const jacketBase = useFaded(o.jacket ?? o.vest ?? MAT.clay, q, o.jacket || o.vest ? undefined : (topC ?? skinC));
	const jacketM = useMemo(() => (leather ? LEATHER : jacketBase), [leather, jacketBase]);
	const trouserM = useFaded(o.trousers ?? MAT.clay, q, legsIn ?? (o.trousers ? undefined : chunkyNow ? CHUNKY_PANTS : skinC));
	const shoeM = useFaded(o.shoes, q);
	const tieM = accent === 'gold' ? MAT.gold : accent === 'crimson' ? MAT.crimson : accent === 'cream' ? MAT.paper : o.tie;
	const sleeveM = o.jacket || topC ? jacketM : skinM;
	const hairStyle = kit?.sculpt || uni?.hair === 'none' ? 'none' : (hair ?? o.hair);
	const chunky = useChunky();
	// chunky T-shirt figures: short sleeves, bare forearms
	const forearmM = chunky && topC && !o.jacket ? skinM : sleeveM;

	const Arm: React.FC<{side: 1 | -1; l: Limb; children?: React.ReactNode}> = ({side, l, children}) => (
		<group position={[side * D.shoulderX, 0, 0]} rotation={[0, 0, side * l.out]}>
			<group rotation={[-l.fwd, 0, 0]}>
				<group rotation={[0, side * (l.twist ?? 0), 0]}>
				<Seg len={D.upperArm} r={D.limbR + 0.004} material={sleeveM} />
				<group position={[0, -D.upperArm + 0.02, 0]} rotation={[-l.bend, 0, 0]}>
					<Seg len={D.forearm} r={D.limbR - 0.004} material={forearmM} />
					<group position={[0, -D.forearm, 0]}>
						<group scale={detail ? 1.15 : 1}>
							<mesh castShadow material={skinM} position={chunky ? [0, -0.03, 0] : [0, 0, 0]} scale={chunky ? [1, 1, 1] : [0.95, 1.15, 0.8]}>
								{chunky ? <boxGeometry args={[0.085, 0.12, 0.065]} /> : <sphereGeometry args={[0.056, 14, 12]} />}
							</mesh>
							{detail ? <Thumb skin={skinM} side={side} /> : null}
						</group>
						{children ? <group position={[0, -0.06, 0.02]}>{children}</group> : null}
					</group>
				</group>
				</group>
			</group>
		</group>
	);
	const Leg: React.FC<{side: 1 | -1; l: {fwd: number; bend: number}}> = ({side, l}) => (
		<group position={[side * D.hipX, D.hipY, 0]} rotation={[-l.fwd, 0, 0]}>
			<Seg len={D.thigh} r={D.limbR + 0.016} material={trouserM} />
			<group position={[0, -D.thigh + 0.02, 0]} rotation={[l.bend, 0, 0]}>
				<Seg len={D.shin} r={D.limbR + 0.008} material={trouserM} />
				<group position={[0, -D.shin + 0.035, 0.045]} rotation={[-l.bend * 0.5 + l.fwd * 0.3, 0, 0]}>
					<mesh castShadow receiveShadow material={shoeM}>
						<boxGeometry args={[0.1, 0.07, 0.21]} />
					</mesh>
					{detail ? <ShoeDetail /> : null}
				</group>
			</group>
		</group>
	);

	const p = pose;
	return (
		<group userData={{keepInView: true}} position={position} rotation={[0, facing, 0]} scale={[scale / Math.sqrt(1 + squash), scale * (1 + squash), scale / Math.sqrt(1 + squash)]}>
			<group position={[0, p.lift, 0]} scale={[BUILD_W[build], 1, BUILD_W[build]]}>
				{missing.lLeg ? null : <Leg side={-1} l={p.lLeg} />}
				{missing.rLeg ? null : <Leg side={1} l={p.rLeg} />}
				{/* pelvis */}
				<mesh position={[0, D.hipY + 0.02, 0]} castShadow material={trouserM} scale={[1, 0.75, 0.75]}>
					{chunky ? <cylinderGeometry args={[0.17, 0.15, 0.2, 6]} /> : <sphereGeometry args={[0.15, 18, 14]} />}
				</mesh>
				{/* upper body pivots at the waist */}
				<group position={[0, D.hipY + 0.05, 0]} rotation={[p.spine, 0, 0]}>
					{/* torso */}
					<mesh position={[0, 0.25, 0]} castShadow receiveShadow material={o.jacket || o.vest || topC ? jacketM : skinM} scale={[1, 1, 0.72]}>
						{chunky ? <cylinderGeometry args={[0.21, 0.17, 0.52, 6]} /> : <capsuleGeometry args={[0.165, 0.2, 8, 18]} />}
					</mesh>
					{leather ? <LeatherDetails /> : null}
					{detail ? <ClothesDetail top={jacketM} legs={trouserM} collar={o.jacket || leather ? 'none' : 'crew'} belt={!uni?.torso} /> : null}
					{uni?.torso}
					{torsoProp}
					{o.shirt ? (
						<group position={[0, 0.36, 0.118]}>
							<mesh rotation={[0.18, 0, Math.PI]} material={MAT.paper}>
								<coneGeometry args={[0.06, 0.16, 3]} />
							</mesh>
							{tieM ? (
								<mesh position={[0, -0.04, 0.012]} rotation={[0.16, 0, 0]} castShadow material={tieM}>
									<boxGeometry args={[0.035, 0.2, 0.012]} />
								</mesh>
							) : null}
						</group>
					) : null}
					{outfit === 'worker' ? (
						<mesh position={[0, 0.08, 0]} material={MAT.goldDeep} scale={[1, 1, 0.75]}>
							<torusGeometry args={[0.165, 0.018, 6, 24]} />
						</mesh>
					) : null}
					{/* shoulders + arms */}
					<group position={[0, D.shoulderY - D.hipY - 0.05, 0]}>
						<mesh castShadow material={o.jacket || topC ? jacketM : skinM} scale={detail ? [1.68, 0.48, 0.66] : [1.55, 0.45, 0.62]}>
							<sphereGeometry args={[0.15, 18, 12]} />
						</mesh>
						{missing.lArm ? null : (
							<Arm side={-1} l={p.lArm}>
								{leftHand}
							</Arm>
						)}
						{missing.rArm ? null : (
							<Arm side={1} l={p.rArm}>
								{rightHand}
							</Arm>
						)}
					</group>
					{/* neck + head */}
					<mesh position={[0, D.headY - D.hipY - 0.19, 0]} castShadow material={detail ? creaseSkin(skinM) : skinM} scale={detail ? [1.22, 1, 1.18] : [1, 1, 1]}>
						{chunky ? <cylinderGeometry args={[0.055, 0.062, 0.12, 6]} /> : <cylinderGeometry args={[0.045, 0.055, 0.1, 12]} />}
					</mesh>
					<group position={[0, D.headY - D.hipY - 0.05, 0]} rotation={[p.head.tilt, p.head.turn, 0]} scale={[1 / BUILD_W[build] / (1 + (kit?.stretch ?? 0) * 0.5), 1 + (kit?.stretch ?? 0), 1 / BUILD_W[build] / (1 + (kit?.stretch ?? 0) * 0.5)]}>
						<mesh castShadow receiveShadow material={skinM} scale={HEAD_SCALE[headShape]}>
							<sphereGeometry args={[D.headR, 28, 22]} />
						</mesh>
						{kit?.paint ? <FacePaint opts={kit.paint === true ? paintFor(kit.seed ?? 'p') : kit.paint} scale={HEAD_SCALE[headShape]} /> : null}
						{kit?.face ? (
							<group>
								<ActingFace rig={faceRigOf(kit.face, expression, talk)} skin={skinM} hair={hairM} blink={blink ? 1 : (kit.blink ?? 0)} glasses={glasses ?? o.glasses} />
								{chunky && !missing.nose ? <Face expression="neutral" nose={skinM} noFace /> : null}
							</group>
						) : (
							<Face expression={expression} glasses={glasses ?? o.glasses} blink={blink} nose={chunky && !missing.nose ? skinM : undefined} talk={talk} />
						)}
						{kit?.sculpt ? <SculptedHair style={kit.sculpt} color={hairColor ?? '#1E1A18'} seed={kit.seed} /> : null}
						{kit?.beard ? <VolumeBeard kind={kit.beard} color={hairColor ?? '#1E1A18'} seed={kit.seed} /> : null}
						{uni?.hat}
						{headProp}
						{hairStyle === 'short' ? (
							<mesh position={[0, 0.035, -0.012]} rotation={[-0.35, 0, 0]} material={hairM} scale={[0.99, 0.82, 1]}>
								<sphereGeometry args={[D.headR + 0.006, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
							</mesh>
						) : null}
						<HairExtra style={hairStyle} m={hairM} hat={hatColor} />
						<FacialHair kind={kit?.beard ? 'none' : facial} m={hairM} />
						{hairStyle === 'bun' ? (
							<group>
								<mesh position={[0, 0.03, -0.015]} rotation={[-0.45, 0, 0]} material={hairM} scale={[1, 0.85, 1]}>
									<sphereGeometry args={[D.headR + 0.006, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
								</mesh>
								<mesh position={[0, 0.11, -0.11]} material={hairM}>
									<sphereGeometry args={[0.055, 14, 12]} />
								</mesh>
							</group>
						) : null}
						{o.hat === 'bowler' ? (
							<group position={[0, 0.1, -0.005]} rotation={[-0.08, 0, 0]}>
								<mesh castShadow material={MAT.ink}>
									<cylinderGeometry args={[0.215, 0.215, 0.014, 28]} />
								</mesh>
								<mesh position={[0, 0.005, 0]} castShadow material={MAT.ink}>
									<sphereGeometry args={[0.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
								</mesh>
								<mesh position={[0, 0.02, 0]} material={MAT.goldDeep}>
									<cylinderGeometry args={[0.152, 0.152, 0.025, 28, 1, true]} />
								</mesh>
							</group>
						) : null}
						{o.hat === 'hardhat' ? (
							<group position={[0, 0.06, 0]} rotation={[-0.12, 0, 0]}>
								<mesh castShadow material={CLOTH.hardhat}>
									<sphereGeometry args={[0.165, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
								</mesh>
								<mesh position={[0, 0.002, 0.04]} castShadow material={CLOTH.hardhat} scale={[1, 1, 1.15]}>
									<cylinderGeometry args={[0.2, 0.2, 0.016, 28]} />
								</mesh>
								<mesh position={[0, 0.09, 0]} material={CLOTH.hardhat} scale={[0.25, 1, 1.1]}>
									<sphereGeometry args={[0.1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
								</mesh>
							</group>
						) : null}
					</group>
				</group>
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------ crowd */
export type CrowdProps = {
	count: number;
	/** Centre of the crowd's starting area. */
	center: Vec3;
	/** Spread of the area [x, z]. */
	spread?: [number, number];
	seed?: string;
	frame: number;
	/** Optional run target: everyone runs towards it from `startFrame`, arriving over `duration` frames. */
	target?: Vec3;
	startFrame?: number;
	duration?: number;
	mode?: 'idle' | 'walk' | 'run';
	expression?: Expression;
	/** Dim figures slightly so the crowd reads as background. */
	tone?: number;
	opacity?: number;
	scale?: number;
};

const CROWD_OUTFITS: Outfit[] = ['generic', 'businessperson', 'investor', 'worker', 'generic', 'banker'];
const SKINS = ['#EFE6D2', '#E2D7BF', '#D6CAAF', '#C9BC9F'];

/** A deterministic crowd of mixed figures that can mill about or run/walk to a target. */
export const Crowd: React.FC<CrowdProps> = ({
	count,
	center,
	spread = [3, 2],
	seed = 'crowd',
	frame,
	target,
	startFrame = 0,
	duration = 90,
	mode = 'idle',
	expression = 'neutral',
	tone = 1,
	opacity = 1,
	scale = 1,
}) => (
	<group>
		{new Array(count).fill(0).map((_, i) => {
			const r = (k: string) => random(`${seed}-${i}-${k}`);
			const start: Vec3 = [center[0] + (r('x') - 0.5) * spread[0], 0, center[2] + (r('z') - 0.5) * spread[1]];
			const delay = r('d') * 18;
			const t = target ? Math.max(0, Math.min(1, (frame - startFrame - delay) / (duration * (0.85 + r('s') * 0.3)))) : 0;
			const end: Vec3 = target ? [target[0] + (r('tx') - 0.5) * 1.6, 0, target[2] + (r('tz') - 0.5) * 1.0] : start;
			const pos: Vec3 = [lerp(start[0], end[0], t), 0, lerp(start[2], end[2], t)];
			const moving = target ? t > 0 && t < 1 : mode !== 'idle';
			const heading = target ? Math.atan2(end[0] - start[0], end[2] - start[2]) : (r('h') - 0.5) * 0.8;
			const phase = frame * (mode === 'run' ? 0.5 : 0.3) + r('p') * 6;
			const pose = moving ? (mode === 'run' ? runPose(phase) : walkPose(phase)) : mixPose(POSES.stand, POSES.worried, expression === 'worried' ? 0.6 : 0);
			const skin = SKINS[Math.floor(r('k') * SKINS.length)]!;
			const dimSkin = tone >= 1 ? skin : `#${new THREE.Color(skin).multiplyScalar(tone).getHexString()}`;
			return (
				<Character
					key={i}
					position={pos}
					facing={heading}
					scale={scale * (0.9 + r('sc') * 0.16)}
					outfit={CROWD_OUTFITS[Math.floor(r('o') * CROWD_OUTFITS.length)]}
					pose={pose}
					expression={expression}
					skin={dimSkin}
					opacity={opacity}
				/>
			);
		})}
	</group>
);

/* ------------------------------------------------------------------ gallery */
const Note: React.FC = () => (
	<mesh rotation={[0.2, 0, 0.1]} castShadow material={MAT.paper}>
		<boxGeometry args={[0.17, 0.005, 0.08]} />
	</mesh>
);

const cycle = (frame: number, period: number) => (Math.sin((frame / period) * Math.PI * 2) + 1) / 2;

export const GALLERY_CHARACTERS: GalleryItem[] = [
	{name: 'generic-walk', label: 'Generic · walk', render: (f) => <Character pose={walkPose(f * 0.3)} />},
	{name: 'business-point', label: 'Businessperson · point', render: (f) => <Character outfit="businessperson" pose={mixPose(POSES.stand, POSES.point, cycle(f, 70))} expression="smug" />},
	{name: 'investor-money', label: 'Investor · hold money', render: () => <Character outfit="investor" pose={POSES.holdMoney} expression="happy" rightHand={<Note />} leftHand={<Note />} />},
	{name: 'banker-cheer', label: 'Banker · cheer', render: (f) => <Character outfit="banker" pose={mixPose(POSES.stand, POSES.cheer, cycle(f, 50))} expression="happy" />},
	{name: 'exec-shocked', label: 'Executive · shocked', render: (f) => <Character outfit="executive" pose={mixPose(POSES.stand, POSES.shocked, cycle(f, 60))} expression="shocked" />},
	{name: 'worker-run', label: 'Worker · run', render: (f) => <Character outfit="worker" pose={runPose(f * 0.5)} expression="worried" />},
	{name: 'exec-give', label: 'Executive · give', render: (f) => <Character outfit="executive" pose={mixPose(POSES.stand, POSES.give, cycle(f, 60))} expression="smug" rightHand={<Note />} />},
	{name: 'investor-worried', label: 'Investor · worried', render: () => <Character outfit="investor" pose={POSES.worried} expression="worried" />},
	{name: 'generic-panic', label: 'Generic · panic', render: () => <Character pose={POSES.panic} expression="shocked" />},
	{name: 'business-angry', label: 'Businessperson · angry', render: () => <Character outfit="businessperson" pose={POSES.point} expression="angry" accent="crimson" />},
	{name: 'banker-smug', label: 'Banker · smug', render: () => <Character outfit="banker" pose={POSES.smug} expression="smug" />},
	{name: 'crowd', label: 'Crowd', fit: 0.5, render: (f) => <Crowd count={7} center={[0, 0, 0]} spread={[3, 1.6]} frame={f} mode="walk" />},
];

/** The Money Mistakes hero in the chunky look: signature yellow tee, jeans, short dark hair. Spread into <Character {...HERO}/>. */
export const HERO = {outfit: 'generic' as Outfit, top: '#F5C518', legs: '#2E3A55', hair: 'short' as Hair};

/* ------------------------------------------------------------------ random people */
export const SKIN_TONES = ['#F2CDB0', '#E8B994', '#D99A6C', '#BE8256', '#9A6440', '#6E452C'];
const HAIR_COLORS = ['#1E1A17', '#1E1A17', '#3B2618', '#6B4423', '#A8743F', '#D8B66A', '#B7B2AA', '#8A2E1E'];
const TOPS = ['#E74C3C', '#3E7CB1', '#27AE60', '#8E44AD', '#E67E22', '#F4F1EA', '#2C3E50', '#16A085', '#D35480', '#7F8C8D', '#C0392B', '#5DADE2'];
const PANTS = ['#2E3A55', '#3B3B3B', '#5A4632', '#2C3E50', '#6B6B6B', '#1F2A44', '#7A6A4F'];
const STYLES: Hair[] = ['short', 'long', 'bob', 'curly', 'side', 'buzz', 'spiky', 'ponytail', 'beanie', 'bald', 'bun'];
/** A random but repeatable background person (same seed → same person). Spread into <Character {...person('a1')} />.
 *  Never uses the hero's yellow tee. */
/** Well-mixed 0..1 hash (FNV-1a + a mulberry32 step): nearby seeds like "cast1"/"cast2" get unrelated values. */
const hash01 = (str: string) => {
	let h = 2166136261;
	for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
	let t = (h += 0x6d2b79f5);
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const person = (seed: string) => {
	const r = (k: string) => hash01(`${k}|${seed}|${k}`);
	const pick = <T,>(arr: readonly T[], k: string): T => arr[Math.floor(r(k) * arr.length)]!;
	const hair = pick(STYLES, 'hair');
	const older = r('age') > 0.8;
	const facialRoll = r('facial');
	const longHair = hair === 'long' || hair === 'bob' || hair === 'ponytail' || hair === 'bun';
	const facial: Facial = longHair ? 'none' : facialRoll > 0.8 ? 'beard' : facialRoll > 0.68 ? 'mustache' : facialRoll > 0.6 ? 'goatee' : 'none';
	return {
		outfit: 'generic' as Outfit,
		skin: pick(SKIN_TONES, 'skin'),
		top: pick(TOPS, 'top'),
		legs: pick(PANTS, 'legs'),
		hair,
		hairColor: older ? '#C9C4BC' : pick(HAIR_COLORS, 'hc'),
		hatColor: pick(TOPS, 'hat'),
		facial,
		headShape: pick<HeadShape>(['round', 'round', 'long', 'wide'], 'head'),
		build: pick<Build>(['regular', 'regular', 'slim', 'wide'], 'build'),
		glasses: r('glasses') > 0.78,
	};
};

/** Mouth-open 0..1 while the narration speaks, from timeline word timings (a rough syllable flap per word).
 *  scenes: only flap during these scene ids (e.g. the lines this character "says"); omit = every word. */
export const talkAt = (tl: {words: Array<{text: string; start: number; end: number; scene?: string}>; scenes?: Record<string, number>}, frame: number, scenes?: string[]): number => {
	const w = tl.words.find((x) => frame >= x.start && frame < x.end + 1);
	if (!w) return 0;
	if (scenes && tl.scenes) {
		const ids = Object.entries(tl.scenes).sort((a, b) => a[1] - b[1]);
		let cur = ids[0]![0];
		for (const [id, f0] of ids) if (w.start >= f0) cur = id;
		if (!scenes.includes(cur)) return 0;
	}
	const syl = Math.max(1, (w.text.toLowerCase().match(/[aeiouy]+/g) ?? []).length);
	const u = (frame - w.start) / Math.max(1, w.end - w.start);
	return 0.25 + 0.75 * Math.abs(Math.sin(Math.PI * syl * Math.min(1, u)));
};
/** Cartoon reaction pop for `squash`: quick squash (anticipation), big stretch, wobbly settle. 0 outside ~18 frames. */
export const react = (frame: number, at: number, amount = 1): number => {
	const t = frame - at;
	if (t < -3 || t > 18) return 0;
	if (t < 0) return -0.12 * amount * ((t + 3) / 3);
	return amount * 0.22 * Math.exp(-t / 5) * Math.cos(t * 0.9);
};
