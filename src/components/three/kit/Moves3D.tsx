/**
 * LOOK OVERHAUL step 4: movement basics (docs/LOOK_OVERHAUL.md section 8, items 66-125 and the motion bible 8J-8X).
 *
 * Everything here is a pure function of the frame (30 fps, 1 unit = 1 m) with fixed seeds, so stills and re-renders
 * match frame for frame. Nothing pops for a single frame: snaps take 3 frames, shakes decay smoothly, no flashes.
 *
 * Timing (8K):    spring, wobble, snap, snapPose, beats, breathe, beatBefore, reactDelay, rippleDelay, comedyThird
 * Bodies (8L):    gait, walkLine, skidStop, sitDown, standUp, leadTurn, stepTurn, pickUp, carryHeavy, runBreath
 * Reactions:      reaction('shocked' | 'defeated' | 'smug' | 'panic' | 'disbelief' | 'faint', frame, at)
 * Hands (8N):     GESTURES (stop, thumbsUp, shrug, facepalm, count, fingerGuns, chefKiss, slowClap, phone, cup), gesture()
 * Big gags (8O):  plankFall, slip, wallSplat, launchArc (ragdoll-lite trailing limbs), belly flop squash
 * Goat (8P):      goatWalk4, villainWalk, hindStand + <GoatStand>, lensStare, goatEat, chewAt, earFlick
 * Secondary (8T): follow (spring lag for hair, ties, ears, beards), <Dangle>
 * Effects (8C, 8R, 8U): <Puffs>, <DustRing>, <SpeedLines>, <SoundWord>, <Steam>, <CartoonFire>, <Sparks>,
 *                 <ScreenCrack>, <WoodBreak>, <SkidMarks>, <FlutterBills>, <BouncingCoins>
 * Vehicles (8S):  drive (speed, pitch, lean, wheel spin, steer), <Suspended>
 * Crowds (8V):    crowdCue, crowdPose ('cheer' | 'clap' | 'point' | 'phones' | 'flinch' | 'faint' | 'idle')
 * Camera (8W):    kick (2-3 % push on a hit, eased back), bigShake (low-frequency, decays, biggest hit only)
 * Physics (8J):   MASS, BOUNCE, FRICTION tables, asleep()
 *
 * All of it is opt-in: nothing here changes an existing episode.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {mixPose, POSES, type Expression, type Limb, type Pose} from './Characters3D';
import type {Motion} from './Motion3D';
import type {GoatMotion} from './MotionPlus';
import type {Cam} from './CameraFX';
import {burst} from './Physics3D';
import {TextPlane} from './PhysicsPlus';
import {clamp01, type Vec3} from './materials';

const FPS = 30;
const G = 9.8;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
const arm = (fwd: number, out: number, bend: number, twist = 0): Limb => ({fwd, out, bend, twist});
const leg = (fwd: number, bend: number) => ({fwd, bend});

/* ═════════════ 8J physics tables ═════════════ */
/** Mass classes in kg (8J). Heavy things never bounce off light things. */
export const MASS = {paper: 0.001, coin: 0.008, phone: 0.2, chair: 6, person: 75, goat: 60, car: 1400} as const;
/** Energy kept per bounce (8J). */
export const BOUNCE = {coinOnTile: 0.45, person: 0.1, car: 0.15, rubberBall: 0.8, glassShard: 0.2, cashStack: 0.05, hay: 0} as const;
/** Sliding friction per surface (8J). */
export const FRICTION = {marble: 0.15, wood: 0.4, carpet: 0.8, asphalt: 0.7, ice: 0.03} as const;
/** Speed after a hit between two mass classes: the light one takes nearly all of it. */
export const transfer = (speed: number, hitter: number, target: number) => (speed * 2 * hitter) / (hitter + target);
/** A thing is asleep once it has moved under 1 cm a frame for 5 frames (8J). Pass its position per frame. */
export const asleep = (posAt: (f: number) => Vec3, frame: number) => {
	for (let k = 0; k < 5; k++) {
		const a = posAt(frame - k);
		const b = posAt(frame - k - 1);
		if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) >= 0.01) return false;
	}
	return true;
};

/* ═════════════ 8K timing ═════════════ */
/** Damped spring step response 0 → 1 (with overshoot). Defaults settle in about 8 frames with 1-2 wobbles. */
export const spring = (t: number, o: {freq?: number; damp?: number} = {}) => {
	if (t <= 0) return 0;
	const w = o.freq ?? 0.7;
	const z = o.damp ?? 0.6;
	const wd = w * Math.sqrt(1 - z * z);
	return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
};
/** A decaying wobble after a kick at `at` (for things that keep moving after the body stops). Starts at 0. */
export const wobble = (frame: number, at: number, amp = 1, o: {freq?: number; damp?: number} = {}) => {
	const t = frame - at;
	if (t < 0) return 0;
	const w = o.freq ?? 0.75;
	const z = o.damp ?? 0.35;
	return amp * Math.exp(-z * w * t) * Math.sin(w * Math.sqrt(1 - z * z) * t);
};
/**
 * The comedy snap (8K): 1 frame of anticipation the other way, 2 frames to the new pose (80 % of the way in the first),
 * then a 2-4 frame overshoot settle. Returns the blend factor (can go a little below 0 and above 1).
 */
export const snap = (frame: number, at: number, o: {antic?: number; overshoot?: number} = {}) => {
	const antic = o.antic ?? 0.08;
	const over = o.overshoot ?? 0.12;
	const t = frame - at;
	if (t < -1) return 0;
	if (t < 0) return -antic * (t + 1);
	if (t < 2) return lerp(-antic, 1, t < 1 ? 0.8 * t : 0.8 + 0.2 * (t - 1));
	const s = t - 2;
	return 1 + over * Math.exp(-s / 2) * Math.sin(s * 1.4 + Math.PI / 2) * (s < 8 ? 1 : 0);
};
/** Snap between two poses at `at`. */
export const snapPose = (a: Pose, b: Pose, frame: number, at: number) => mixPose(a, b, snap(frame, at));
/** Hold-then-snap through a list of [frame, pose] keys: each pose is held still until the next key snaps in. */
export const beats = (frame: number, keys: Array<[number, Pose]>): Pose => {
	if (!keys.length) return POSES.stand;
	let pose = keys[0]![1];
	for (let i = 1; i < keys.length; i++) {
		const [at, next] = keys[i]!;
		if (frame >= at - 1) pose = snapPose(pose, next, frame, at);
	}
	return pose;
};
/** Moving hold (8K): breathing (chest up 1 cm every 3.5 s), shoulders following, a whisper of head drift. */
export const breathe = (pose: Pose, frame: number, seed = 0, o: {rate?: number; depth?: number} = {}): Pose => {
	const period = (o.rate ?? 3.5) * FPS;
	const b = Math.sin((frame / period) * Math.PI * 2 + seed);
	const d = o.depth ?? 1;
	return {
		...pose,
		lift: pose.lift + b * 0.006 * d,
		spine: pose.spine - b * 0.008 * d,
		lArm: {...pose.lArm, out: pose.lArm.out + b * 0.012 * d},
		rArm: {...pose.rArm, out: pose.rArm.out + b * 0.012 * d},
		head: {turn: pose.head.turn + Math.sin(frame * 0.013 + seed * 2) * 0.01, tilt: pose.head.tilt + b * 0.006},
	};
};
/** True in the 6-10 frame beat before a punchline, where nothing moves but the eyes. */
export const beatBefore = (frame: number, punch: number, len = 8) => frame >= punch - len && frame < punch;
/** Background reaction delay (8K): 4-8 frames, plus 1 frame per metre from the event in a crowd. */
export const reactDelay = (dist = 0, seed = 'rd') => 4 + Math.round(rnd(seed, 1) * 4) + Math.round(dist);
/** Crowd ripple (8A 80): each person 0-3 frames apart. */
export const rippleDelay = (i: number, seed = 'rip') => Math.floor(rnd(seed, i) * 4);
/** Comedy multiples: 1 normal, 2 quicker, 3 the escalation. Returns the speed factor for repeat n (1-based). */
export const comedyThird = (n: number) => (n <= 1 ? 1 : n === 2 ? 1.4 : 2.2);

/* ═════════════ 8L bodies ═════════════ */
export type GaitKind = 'walk' | 'run' | 'sprint' | 'carry' | 'sneak';
/** Cycle length in metres and frames for each gait (8L). */
export const GAIT = {
	walk: {speed: 1.3, cycle: 1.4},
	run: {speed: 4, cycle: 3.2},
	sprint: {speed: 6, cycle: 3.6},
	carry: {speed: 0.9, cycle: 1.1},
	sneak: {speed: 0.6, cycle: 1.0},
} as const;
/**
 * A full gait pose for a cycle phase (0..1): arms swing opposite the legs, shoulders and hips counter-rotate,
 * the head stays level, a run leans forward with bigger arm pumps, the sprint flails.
 */
export const gait = (phase: number, kind: GaitKind = 'walk', k = 1): Pose => {
	const a = phase * Math.PI * 2;
	const s = Math.sin(a);
	const bob = Math.abs(Math.cos(a));
	if (kind === 'run' || kind === 'sprint') {
		const sprint = kind === 'sprint';
		const legA = sprint ? 1.25 : 0.95;
		return {
			lLeg: leg(s * legA * k, (0.5 + Math.max(0, s) * (sprint ? 1.6 : 1.1)) * k),
			rLeg: leg(-s * legA * k, (0.5 + Math.max(0, -s) * (sprint ? 1.6 : 1.1)) * k),
			lArm: sprint ? arm(-0.6 - s * 0.9, 0.5, 0.6) : arm(-s * 0.87 * k, 0.1, 1.57),
			rArm: sprint ? arm(-0.6 + s * 0.9, 0.5, 0.6) : arm(s * 0.87 * k, 0.1, 1.57),
			spine: (sprint ? 0.44 : 0.21) * k,
			head: {turn: -s * 0.05, tilt: (sprint ? -0.35 : -0.12) * k},
			lift: (0.02 + bob * (sprint ? 0.08 : 0.06)) * k,
		};
	}
	const legA = kind === 'sneak' ? 0.3 : kind === 'carry' ? 0.32 : 0.45;
	return {
		lLeg: leg(s * legA * k, Math.max(0, s) * 0.35 * k + (kind === 'sneak' ? 0.35 : 0)),
		rLeg: leg(-s * legA * k, Math.max(0, -s) * 0.35 * k + (kind === 'sneak' ? 0.35 : 0)),
		lArm: kind === 'carry' ? arm(0.9, 0.12, 0.1) : kind === 'sneak' ? arm(0.6, 0.3, 1.4) : arm(-s * 0.44 * k, 0.08, 0.26),
		rArm: kind === 'carry' ? arm(0.9, 0.12, 0.1) : kind === 'sneak' ? arm(0.6, 0.3, 1.4) : arm(s * 0.44 * k, 0.08, 0.26),
		spine: kind === 'carry' ? -0.12 : kind === 'sneak' ? 0.3 : 0.03,
		head: {turn: s * 0.03 * k, tilt: kind === 'sneak' ? -0.2 : 0},
		lift: (bob * 0.03 - 0.015) * k - (kind === 'sneak' ? 0.08 : 0),
	};
};
/**
 * Walk/run in a straight line from `a` to `b`, starting at `start`: a two-step speed-up, distance-driven cycle
 * (so the feet don't slide) and a two-step slow-down.
 */
export const walkLine = (a: Vec3, b: Vec3, frame: number, start: number, kind: GaitKind = 'walk'): Motion & {done: boolean; s: number; speed: number} => {
	const {speed, cycle} = GAIT[kind];
	const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const ramp = cycle; // two steps to speed up, two to slow down
	const t = Math.max(0, frame - start) / FPS;
	// distance with linear ramp-in/out (accelerate over `ramp` metres)
	const accT = (2 * Math.min(ramp, len / 2)) / speed;
	const cruise = Math.max(0, len - 2 * Math.min(ramp, len / 2)) / speed;
	const total = accT * 2 + cruise;
	let s: number;
	if (t < accT) s = 0.5 * (speed / accT) * t * t;
	else if (t < accT + cruise) s = Math.min(ramp, len / 2) + speed * (t - accT);
	else if (t < total) {
		const u = total - t;
		s = len - 0.5 * (speed / accT) * u * u;
	} else s = len;
	const k = clamp01(s / len || 0);
	const pos: Vec3 = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
	const facing = Math.atan2(b[0] - a[0], b[2] - a[2]);
	const moving = t > 0 && t < total;
	const vNow = t < accT ? (speed * t) / accT : t < accT + cruise ? speed : t < total ? (speed * (total - t)) / accT : 0;
	const amp = clamp01(vNow / speed + 0.2) * (moving ? 1 : 0);
	const pose = moving ? gait(s / cycle, kind, amp) : POSES.stand;
	return {position: pos, facing, pose, done: t >= total, s, speed: vNow};
};
/** Sudden stop (8L): an 8-frame skid with heels dug in, 0.6 m slide, leaning back 20°, arms windmilling. */
export const skidStop = (frame: number, at: number, dur = 8): {slide: number; pose: Pose; smoke: boolean} => {
	const t = frame - at;
	if (t < 0) return {slide: 0, pose: POSES.stand, smoke: false};
	const k = clamp01(t / dur);
	const slide = 0.6 * (1 - Math.pow(1 - k, 2));
	const wind = t < dur + 6 ? t * 0.9 : 0;
	const back = t < dur ? 1 : Math.max(0, 1 - (t - dur) / 8);
	return {
		slide,
		smoke: t < dur,
		pose: {
			lArm: arm(Math.sin(wind) * 1.6 * back, 0.9 * back + 0.08, 0.3),
			rArm: arm(Math.sin(wind + Math.PI) * 1.6 * back, 0.9 * back + 0.08, 0.3),
			lLeg: leg(0.45 * back, 0.1),
			rLeg: leg(0.25 * back, 0.25 * back),
			spine: -0.35 * back,
			head: {turn: 0, tilt: -0.15 * back},
			lift: -0.05 * back,
		},
	};
};
/**
 * Sitting down over 24 frames (8L): look back at the seat, hips back and down, hands to the knees from frame 8,
 * a 1 cm bounce on landing. `chair` is how far the chair slides back (3 cm) and `cushion` its squash (0..1).
 */
export const sitDown = (frame: number, at: number): {pose: Pose; back: number; chair: number; cushion: number; headTurn: number} => {
	const t = frame - at;
	const look = t < 0 ? 0 : t < 4 ? smooth(t / 4) : Math.max(0, 1 - (t - 4) / 6);
	const down = smooth((t - 4) / 16);
	const land = t >= 20 ? wobble(frame, at + 20, 0.01) : 0;
	const pose = mixPose(POSES.stand, POSES.sit, down);
	return {
		pose: {...pose, spine: pose.spine + 0.25 * Math.sin(Math.PI * down), lift: pose.lift - land, head: {turn: 0.9 * look, tilt: pose.head.tilt + 0.2 * look}},
		back: -0.2 * down,
		chair: t >= 20 ? 0.03 * smooth((t - 20) / 4) : 0,
		cushion: t >= 20 ? 1 - Math.max(0, wobble(frame, at + 20, 0.3)) : 0,
		headTurn: 0.9 * look,
	};
};
/** Standing up over 20 frames (8L): lean forward 25°, push with the hands, rise, a small balance sway. */
export const standUp = (frame: number, at: number): {pose: Pose; forward: number} => {
	const t = frame - at;
	const lean = t < 0 ? 0 : t < 6 ? smooth(t / 6) : Math.max(0, 1 - (t - 6) / 12);
	const rise = smooth((t - 4) / 12);
	const pose = mixPose(POSES.sit, POSES.stand, rise);
	const sway = t >= 16 ? wobble(frame, at + 16, 0.04) : 0;
	return {pose: {...pose, spine: pose.spine + 0.44 * lean + sway, lArm: {...pose.lArm, bend: pose.lArm.bend + 0.4 * lean}, rArm: {...pose.rArm, bend: pose.rArm.bend + 0.4 * lean}}, forward: 0.2 * (1 - rise)};
};
/** Eye lead on a turn (8M): eyes first, head 3 frames later, body 3 frames after that. Angles in radians. */
export const leadTurn = (frame: number, at: number, from: number, to: number, dur = 6): {eyes: number; head: number; body: number} => {
	const step = (d: number) => lerp(from, to, smooth((frame - at - d) / dur));
	const body = step(6);
	const headWorld = step(3);
	// eyes reach the target in 2 frames; returned angles are relative: eyes to head, head to body
	return {eyes: lerp(from, to, smooth((frame - at) / 2)) - headWorld, head: headWorld - body, body};
};
/** Turning on the spot with 3-4 small steps (8L): the body never spins like a statue. */
export const stepTurn = (frame: number, at: number, from: number, to: number, steps = 3, perStep = 6): {facing: number; pose: Pose} => {
	const t = frame - at;
	const total = steps * perStep;
	if (t < 0 || t >= total) return {facing: t < 0 ? from : to, pose: POSES.stand};
	const idx = Math.floor(t / perStep);
	const within = (t - idx * perStep) / perStep;
	const k = (idx + smooth(within)) / steps;
	const stepK = Math.sin(within * Math.PI);
	const side = idx % 2 ? 1 : -1;
	return {
		facing: lerp(from, to, k),
		pose: {...POSES.stand, lLeg: leg(side < 0 ? 0.25 * stepK : 0, side < 0 ? 0.4 * stepK : 0), rLeg: leg(side > 0 ? 0.25 * stepK : 0, side > 0 ? 0.4 * stepK : 0), lift: 0.015 * stepK, head: {turn: (to - from) * 0.25 * (1 - k), tilt: 0}},
	};
};
/** Picking something up (8L): the hand reaches 2 frames before the body leans; knees for heavy, waist for light. */
export const pickUp = (frame: number, at: number, heavy = false): {pose: Pose; grabbed: boolean; liftK: number} => {
	const t = frame - at;
	const reach = smooth(t / 8);
	const lean = smooth((t - 2) / 8);
	const up = smooth((t - 14) / 10);
	const down = lean * (1 - up);
	const pose: Pose = heavy
		? {lArm: arm(0.6 * reach, 0.25, 0.2), rArm: arm(0.6 * reach, 0.25, 0.2), lLeg: leg(0.9 * down, 1.6 * down), rLeg: leg(0.9 * down, 1.6 * down), spine: 0.45 * down - (up > 0 ? 0.12 * up : 0), head: {turn: 0, tilt: 0.2 * down}, lift: -0.42 * down}
		: {lArm: arm(0.05, 0.08, 0.15), rArm: arm(1.1 * reach, 0.1, 0.1), lLeg: leg(0, 0.1 * down), rLeg: leg(0, 0.1 * down), spine: 1.1 * down, head: {turn: 0, tilt: 0.3 * down}, lift: -0.02 * down};
	return {pose, grabbed: t >= 12, liftK: up};
};
/** Carrying something heavy (8L): leaning back against it, short steps, arms straight. Use with walkLine(..., 'carry'). */
export const carryHeavy = (pose: Pose): Pose => ({...pose, lArm: arm(0.7, 0.2, 0.15), rArm: arm(0.7, 0.2, 0.15), spine: -0.15});
/** After running (8L): 1.5 s breaths with visible shoulder heaves, fading over `recover` seconds. */
export const runBreath = (pose: Pose, frame: number, since: number, recover = 4): Pose => {
	const t = frame - since;
	if (t < 0) return pose;
	const k = Math.max(0, 1 - t / (recover * FPS));
	const b = Math.sin((t / (1.5 * FPS)) * Math.PI * 2);
	return {...pose, spine: pose.spine + 0.25 * k, lift: pose.lift + b * 0.02 * k, lArm: {...pose.lArm, out: pose.lArm.out + 0.1 * k}, rArm: {...pose.rArm, out: pose.rArm.out + 0.1 * k}, head: {...pose.head, tilt: pose.head.tilt + 0.15 * k + b * 0.04 * k}};
};

/* ═════════════ 8A 75 reactions ═════════════ */
export type ReactionKind = 'shocked' | 'defeated' | 'smug' | 'panic' | 'disbelief' | 'faint';
export type ReactionOut = {pose: Pose; expression: Expression; squash: number; lift: number; blink: boolean; lookAtCamera: number; rot?: Vec3};
/** One call per reaction (8A item 75), starting at `at`. */
export const reaction = (kind: ReactionKind, frame: number, at: number, base: Pose = POSES.stand): ReactionOut => {
	const t = frame - at;
	const none: ReactionOut = {pose: base, expression: 'neutral', squash: 0, lift: 0, blink: false, lookAtCamera: 0};
	if (t < -2) return none;
	switch (kind) {
		case 'shocked': {
			const jump = t >= 0 && t < 10 ? Math.sin((t / 10) * Math.PI) * 0.18 : 0;
			const sq = t < 0 ? -0.06 * smooth((t + 2) / 2) : t < 4 ? 0.12 * Math.sin((t / 4) * Math.PI) : t < 10 ? 0 : -0.1 * Math.exp(-(t - 10) / 3) * Math.cos((t - 10) * 0.9);
			return {pose: snapPose(base, POSES.shocked, frame, at), expression: 'shocked', squash: sq, lift: jump, blink: false, lookAtCamera: 0};
		}
		case 'defeated': {
			const k = smooth(t / 30);
			const slump: Pose = {...POSES.worried, lArm: arm(0, 0.02, 0.05), rArm: arm(0, 0.02, 0.05), head: {turn: 0, tilt: 0.55}, spine: 0.32, lift: -0.05};
			return {pose: mixPose(base, slump, k), expression: 'worried', squash: -0.04 * k, lift: 0, blink: false, lookAtCamera: 0};
		}
		case 'smug':
			return {pose: snapPose(base, {...POSES.smug, head: {turn: 0.1, tilt: -0.22}}, frame, at), expression: 'smug', squash: 0, lift: 0, blink: false, lookAtCamera: 0.3};
		case 'panic': {
			const fl = Math.max(0, t) * 0.55;
			const flail: Pose = {lArm: arm(0.8 + Math.sin(fl) * 1.1, 1.2 + Math.sin(fl * 1.3) * 0.6, 0.6), rArm: arm(0.8 + Math.sin(fl + 2) * 1.1, 1.2 + Math.sin(fl * 1.1 + 1) * 0.6, 0.6), lLeg: leg(Math.max(0, Math.sin(fl)) * 0.5, Math.max(0, Math.sin(fl)) * 0.8), rLeg: leg(Math.max(0, -Math.sin(fl)) * 0.5, Math.max(0, -Math.sin(fl)) * 0.8), spine: 0.05, head: {turn: Math.sin(fl * 0.8) * 0.3, tilt: -0.1}, lift: Math.abs(Math.sin(fl)) * 0.04};
			return {pose: mixPose(base, flail, smooth((t + 2) / 4)), expression: 'shocked', squash: 0, lift: 0, blink: false, lookAtCamera: 0};
		}
		case 'disbelief': {
			// a slow blink (8 frames), then a stare into the lens, no blinking
			const blink = t >= 0 && t < 8 && t >= 2 && t < 6;
			return {pose: base, expression: 'deadpan', squash: 0, lift: 0, blink, lookAtCamera: smooth((t - 8) / 20)};
		}
		case 'faint': {
			const p = plankFall([0, 0, 0], 0, frame, at + 6, {back: true});
			return {pose: t < 6 ? mixPose(base, {...POSES.stand, head: {turn: 0, tilt: -0.3}}, smooth(t / 6)) : p.pose, expression: 'deadpan', squash: p.squash ?? 0, lift: 0, blink: t > 3, lookAtCamera: 0, rot: p.rot};
		}
	}
};

/* ═════════════ 8N hands and gestures ═════════════ */
export const GESTURES = {
	/** "Stop" palm out. */
	stop: {...POSES.stand, rArm: arm(1.45, 0.1, 0.25, 1.4), spine: -0.03},
	thumbsUp: {...POSES.stand, rArm: arm(0.9, 0.15, 1.4, 0.4), head: {turn: 0.05, tilt: -0.05}},
	/** Palms up, shoulders 4 cm up, head tilted. */
	shrug: {...POSES.stand, lArm: arm(0.35, 0.45, 1.5, -1.2), rArm: arm(0.35, 0.45, 1.5, -1.2), head: {turn: 0, tilt: 0.12}, lift: 0.04, spine: -0.02},
	facepalm: {...POSES.stand, rArm: arm(1.2, 0.25, 2.5), spine: 0.15, head: {turn: 0, tilt: 0.35}},
	count: {...POSES.stand, lArm: arm(0.9, 0.2, 1.4), rArm: arm(0.9, 0.2, 1.5)},
	fingerGuns: {...POSES.stand, lArm: arm(1.2, 0.25, 0.3), rArm: arm(1.2, 0.25, 0.3), spine: -0.06, head: {turn: 0, tilt: -0.08}},
	chefKiss: {...POSES.stand, rArm: arm(1.1, 0.1, 2.3), head: {turn: 0, tilt: -0.12}},
	slowClap: {...POSES.stand, lArm: arm(1.0, 0.2, 1.2), rArm: arm(1.0, 0.2, 1.2)},
	/** Phone held up to the face: tilted toward it, head bent 15°. */
	phone: {...POSES.stand, rArm: arm(0.85, 0.12, 1.9, 0.3), head: {turn: 0, tilt: 0.26}},
	cup: {...POSES.stand, rArm: arm(0.6, 0.12, 1.75)},
} satisfies Record<string, Pose>;
export type GestureName = keyof typeof GESTURES;
/** A gesture as a pose at `frame` (slow clap and phone taps are animated; others breathe). */
export const gesture = (name: GestureName, frame: number, at = 0): Pose => {
	const base = snapPose(POSES.stand, GESTURES[name], frame, at);
	const t = frame - at;
	if (name === 'slowClap' && t > 3) {
		const c = (Math.sin((t / 24) * Math.PI * 2) + 1) / 2;
		return {...base, lArm: {...base.lArm, out: 0.2 - 0.18 * (1 - c)}, rArm: {...base.rArm, out: 0.2 - 0.18 * (1 - c)}};
	}
	if (name === 'phone' && t > 3) {
		const tap = t % 4 < 2 ? 0.05 : 0; // thumb taps: 2 frames down, 2 up
		return {...base, rArm: {...base.rArm, bend: base.rArm.bend + tap}};
	}
	return breathe(base, frame);
};

/* ═════════════ 8O big physical gags ═════════════ */
/**
 * The plank fall (8O): rigid body tips like a tree, 90° in 14 frames under gravity, 1 bounce, then a 10-frame hold.
 * Use as a Motion for <Actor>; pivot is the feet.
 */
export const plankFall = (pos: Vec3, facing: number, frame: number, at: number, o: {back?: boolean; dur?: number} = {}): Motion & {landed: boolean} => {
	const dur = o.dur ?? 14;
	const t = frame - at;
	const dir = o.back ? -1 : 1;
	const k = t < 0 ? 0 : t < dur ? Math.pow(t / dur, 2) : 1;
	const bounce = t >= dur ? Math.abs(wobble(frame, at + dur, 0.06, {freq: 0.9, damp: 0.5})) : 0;
	const ang = dir * (Math.PI / 2) * k - dir * bounce;
	const stiff: Pose = {...POSES.stand, lArm: arm(0, 0.1, 0.05), rArm: arm(0, 0.1, 0.05), head: {turn: 0, tilt: 0}};
	return {position: pos, facing, pose: stiff, rot: [ang, 0, 0], pivot: 0, squash: t >= dur && t < dur + 3 ? -0.08 : 0, landed: t >= dur};
};
/**
 * The slip (8O): feet shoot forward 0.5 m in 3 frames, the body hangs in mid-air 3 frames with arms up,
 * drops flat in 4 frames and lands with a slap.
 */
export const slip = (pos: Vec3, facing: number, frame: number, at: number): Motion & {landed: boolean; slipped: number} => {
	const t = frame - at;
	const fx = Math.sin(facing);
	const fz = Math.cos(facing);
	if (t < 0) return {position: pos, facing, pose: POSES.stand, landed: false, slipped: 0};
	const shoot = smooth(t / 3);
	const hang = t >= 3 && t < 6;
	const drop = t < 6 ? 0 : smooth((t - 6) / 4);
	const air = (t < 6 ? 0.55 * shoot : 0.55 * (1 - drop * drop)) + (t >= 10 ? Math.abs(wobble(frame, at + 10, 0.03)) : 0);
	const tilt = -(Math.PI / 2) * (t < 3 ? 0.6 * shoot : t < 6 ? 0.6 + 0.4 * ((t - 3) / 3) : 1);
	const up: Pose = {...POSES.stand, lArm: arm(0.3, 2.4, 0.2), rArm: arm(0.3, 2.4, 0.2), lLeg: leg(0.3, 0), rLeg: leg(0.5, 0.1), head: {turn: 0, tilt: 0.25}};
	return {
		position: [pos[0] + fx * 0.5 * shoot, pos[1] + air, pos[2] + fz * 0.5 * shoot],
		facing,
		pose: hang ? up : mixPose(up, {...POSES.stand, lArm: arm(0, 1.4, 0.1), rArm: arm(0, 1.4, 0.1)}, drop),
		rot: [tilt, 0, 0],
		pivot: 0.95,
		squash: t >= 10 && t < 13 ? -0.1 : 0,
		landed: t >= 10,
		slipped: shoot,
	};
};
/**
 * Wall splat (8O): flat against the wall, hold 8 frames, then slide down 1.5 m over 20 frames.
 * `wall` is the contact point on the wall, `facing` points into the wall.
 */
export const wallSplat = (wall: Vec3, facing: number, frame: number, at: number): Motion => {
	const t = frame - at;
	const slide = t < 8 ? 0 : smooth((t - 8) / 20) * 1.5;
	const flat: Pose = {...POSES.stand, lArm: arm(0.2, 1.6, 0.1), rArm: arm(0.2, 1.6, 0.1), lLeg: leg(0, 0), rLeg: leg(0, 0), head: {turn: 0, tilt: 0}};
	const pose = slide > 1.0 ? mixPose(flat, POSES.sit, smooth((slide - 1.0) / 0.5)) : flat;
	return {position: [wall[0] - Math.sin(facing) * 0.18, Math.max(0, wall[1] + 0.6 - slide), wall[2] - Math.cos(facing) * 0.18], facing, pose, squash: t >= 0 && t < 3 ? -0.12 * (1 - t / 3) : 0};
};
/**
 * Launch arc (8O): a hit sends the body on a real arc (1.3x gravity for comedy falls), spinning 1-2 slow turns,
 * limbs trailing the torso (ragdoll-lite), landing with a squash and one small bounce, then a hold.
 */
export const launchArc = (p0: Vec3, v0: Vec3, frame: number, at: number, o: {turns?: number; ground?: number; facing?: number} = {}): Motion & {landed: boolean; air: number} => {
	const g = G * 1.3;
	const ground = o.ground ?? 0;
	const t = Math.max(0, frame - at) / FPS;
	const tLand = (v0[1] + Math.sqrt(v0[1] * v0[1] + 2 * g * (p0[1] - ground))) / g;
	const turns = o.turns ?? 1.25;
	const facing = o.facing ?? Math.atan2(v0[0], v0[2]);
	if (frame < at) return {position: p0, facing, pose: POSES.stand, landed: false, air: 0};
	if (t < tLand) {
		const k = t / tLand;
		const spin = turns * Math.PI * 2 * k;
		const trail = Math.sin(spin) * 0.6; // limbs lag the spin
		const pose: Pose = {lArm: arm(-0.6 + trail, 1.7, 0.4), rArm: arm(-0.6 - trail, 1.7, 0.4), lLeg: leg(-0.3 + trail * 0.5, 0.5), rLeg: leg(0.4 - trail * 0.5, 0.3), spine: -0.2, head: {turn: 0, tilt: -0.1}, lift: 0};
		return {position: [p0[0] + v0[0] * t, p0[1] + v0[1] * t - 0.5 * g * t * t, p0[2] + v0[2] * t], facing, pose, rot: [spin, 0, 0], pivot: 0.9, landed: false, air: k};
	}
	const after = (frame - at) - tLand * FPS;
	const pLand: Vec3 = [p0[0] + v0[0] * tLand, ground, p0[2] + v0[2] * tLand];
	const slideD = Math.hypot(v0[0], v0[2]) * 0.12 * (1 - Math.exp(-after / 5));
	const dirx = Math.sin(facing);
	const dirz = Math.cos(facing);
	const hop = after < 12 ? Math.max(0, Math.sin((after / 12) * Math.PI)) * 0.08 * BOUNCE.person * 10 : 0;
	return {
		position: [pLand[0] + dirx * slideD, ground + hop, pLand[2] + dirz * slideD],
		facing,
		pose: {...POSES.stand, lArm: arm(0, 1.5, 0.2), rArm: arm(0, 1.3, 0.4), lLeg: leg(0.1, 0.2), rLeg: leg(-0.1, 0.1)},
		rot: [Math.PI / 2, 0, 0],
		pivot: 0,
		squash: after < 3 ? -0.2 : 0,
		landed: true,
		air: 1,
	};
};
/** Frame offset at which a launchArc lands (for timing puffs and camera kicks). */
export const landFrame = (p0: Vec3, v0: Vec3, at: number, ground = 0) => {
	const g = G * 1.3;
	return at + Math.round(((v0[1] + Math.sqrt(v0[1] * v0[1] + 2 * g * (p0[1] - ground))) / g) * FPS);
};

/* ═════════════ 8P Chewbert ═════════════ */
/**
 * Four-beat goat walk (8P): 24 frames a cycle, hips sway ±4°, head nods 3 cm a step. `villain` is the signature
 * extra-slow walk (0.5 m/s) with the head held perfectly level.
 */
export const goatWalk4 = (a: Vec3, b: Vec3, frame: number, start: number, o: {villain?: boolean; speed?: number} = {}): GoatMotion & {done: boolean; sway: number} => {
	const speed = o.speed ?? (o.villain ? 0.5 : 0.9);
	const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const t = Math.max(0, frame - start) / FPS;
	const s = Math.min(len, speed * t);
	const k = len ? s / len : 1;
	const moving = frame > start && s < len;
	const ph = ((frame - start) / 24) * Math.PI * 2;
	const nod = moving && !o.villain ? Math.sin(ph * 2) * 0.03 : 0;
	return {
		position: [lerp(a[0], b[0], k), a[1] + (moving ? Math.abs(Math.sin(ph * 2)) * 0.01 : 0), lerp(a[2], b[2], k)],
		facing: Math.atan2(b[0] - a[0], b[2] - a[2]),
		walk: moving ? s * 7 : 0,
		headTilt: nod * 3,
		headTurn: 0,
		lunge: 0,
		low: 0,
		done: s >= len,
		sway: moving ? Math.sin(ph) * 0.07 : 0,
	};
};
export const villainWalk = (a: Vec3, b: Vec3, frame: number, start: number) => goatWalk4(a, b, frame, start, {villain: true});
/** Hind-leg stand for the deal (8P): rises over 16 frames, wobbles every 2 s, back down in 10. Returns 0..1 rise + wobble. */
export const hindStand = (frame: number, at: number, hold = 60): {rise: number; wobble: number} => {
	const t = frame - at;
	const up = smooth(t / 16);
	const down = smooth((t - 16 - hold) / 10);
	const rise = up * (1 - down);
	return {rise, wobble: rise * Math.sin((t / 60) * Math.PI * 2) * 0.04};
};
/** Wrap Chewbert to stand him on his hind legs: rotates up about the rear hips. */
export const GoatStand: React.FC<{rise: number; wobble?: number; children: React.ReactNode}> = ({rise, wobble: w = 0, children}) => {
	const hip: Vec3 = [0, 0.42, -0.32];
	return (
		<group position={[hip[0], hip[1] * (1 - 0.15 * rise), hip[2]]} rotation={[-1.15 * rise + w, 0, w * 0.5]}>
			<group position={[-hip[0], -hip[1], -hip[2]]}>{children}</group>
		</group>
	);
};
/** The lens stare (8P): head turns to camera over 12 frames, chewing stops, no blinking for 30 frames, then chewing resumes. */
export const lensStare = (frame: number, at: number, toCamera: number, hold = 30): {headTurn: number; chewing: boolean; blink: boolean} => {
	const t = frame - at;
	const turn = smooth(t / 12) * (1 - smooth((t - 12 - hold) / 12));
	return {headTurn: toCamera * turn, chewing: !(t >= 0 && t < 12 + hold), blink: false};
};
/** Chewing (8M): 1 chew every 10 frames, side to side, stopping dead on a reveal at `stopAt`. */
export const chewAt = (frame: number, stopAt?: number) => (stopAt !== undefined && frame >= stopAt ? 0 : Math.sin((frame / 10) * Math.PI * 2));
/** Ear flick every 4-8 s (seeded): returns an angle offset that springs back within about 14 frames. */
export const earFlick = (frame: number, seed = 'ear') => {
	let start = 0;
	for (let i = 0; i < 500; i++) {
		const gap = Math.round(30 * (4 + rnd(seed, i) * 4));
		if (start + gap > frame) break;
		start += gap;
	}
	return start > 0 && frame - start < 14 ? wobble(frame, start, 0.35, {freq: 1.2, damp: 0.4}) : 0;
};
/** Eating paper (8P): a sideways head jerk to tear, 3 big chews, a swallow (neck bulge 4 frames). */
export const goatEat = (frame: number, at: number): {headTurn: number; chew: number; swallow: number; tear: boolean} => {
	const t = frame - at;
	const jerk = t >= 0 && t < 6 ? Math.sin((t / 6) * Math.PI) * 0.5 : 0;
	const chew = t >= 6 && t < 36 ? Math.sin(((t - 6) / 10) * Math.PI * 2) : 0;
	const swallow = t >= 36 && t < 40 ? Math.sin(((t - 36) / 4) * Math.PI) : 0;
	return {headTurn: jerk, chew, swallow, tear: t >= 2 && t < 4};
};

/* ═════════════ 8T secondary motion ═════════════ */
/** Spring follow-through (8T): an angle that lags a driver and settles in 6-10 frames (damping 0.6). */
export const follow = (driverAt: (f: number) => number, frame: number, o: {freq?: number; damp?: number; window?: number} = {}) => {
	// convolve the driver's change with the spring step response over a short window (pure function of frame)
	const win = o.window ?? 18;
	let out = driverAt(frame - win);
	for (let k = win - 1; k >= 0; k--) {
		const d = driverAt(frame - k) - driverAt(frame - k - 1);
		if (d !== 0) out += d * spring(k + 1, {freq: o.freq ?? 0.7, damp: o.damp ?? 0.6});
	}
	return out;
};
/** A dangling part (tie, bag, ear) that swings with `swing` (radians) about its top. */
export const Dangle: React.FC<{p: Vec3; swing: number; axis?: 'x' | 'z'; children: React.ReactNode}> = ({p, swing, axis = 'x', children}) => (
	<group position={p} rotation={axis === 'x' ? [swing, 0, 0] : [0, 0, swing]}>
		{children}
	</group>
);

/* ═════════════ 8C, 8U, 8R effects ═════════════ */
const puffMat = (c: string) => new THREE.MeshStandardMaterial({color: c, roughness: 1, transparent: true, depthWrite: false});
/**
 * Cartoon smoke puffs (8U): 3-7 soft round puffs that grow to full size in 4 frames, drift up 20 cm and fade over 12.
 * Every puff has its own material instance so opacity can fade without touching the others.
 */
export const Puffs: React.FC<{center: Vec3; frame: number; at: number; n?: number; size?: number; color?: string; seed?: string; spread?: number}> = ({center, frame, at, n = 5, size = 0.25, color = '#F2EEE6', seed = 'pf', spread = 0.35}) => {
	const t = frame - at;
	const mats = useMemo(() => Array.from({length: n}, () => puffMat(color)), [n, color]);
	if (t < 0 || t > 16) return null;
	return (
		<group position={center}>
			{mats.map((m, i) => {
				const a = rnd(seed, i) * Math.PI * 2;
				const r = spread * (0.4 + rnd(seed, i + 9) * 0.6);
				const grow = smooth(t / 4);
				const fade = 1 - smooth((t - 4) / 12);
				m.opacity = 0.9 * fade;
				const s = size * (0.6 + rnd(seed, i + 20) * 0.6) * (0.5 + 0.7 * grow);
				return (
					<mesh key={i} material={m} position={[Math.cos(a) * r * (0.5 + 0.5 * grow), 0.05 + 0.2 * smooth(t / 16) + rnd(seed, i + 30) * 0.1, Math.sin(a) * r * (0.5 + 0.5 * grow)]} scale={s}>
						<sphereGeometry args={[1, 10, 8]} />
					</mesh>
				);
			})}
		</group>
	);
};
/** Dust ring (8U): a flat ring of dust that spreads along the floor and hangs for 20 frames. */
export const DustRing: React.FC<{center: Vec3; frame: number; at: number; radius?: number; color?: string}> = ({center, frame, at, radius = 1.4, color = '#D9CBB2'}) => {
	const t = frame - at;
	const m = useMemo(() => puffMat(color), [color]);
	if (t < 0 || t > 32) return null;
	m.opacity = 0.75 * (1 - smooth((t - 12) / 20));
	const r = radius * (1 - Math.exp(-t / 5));
	return (
		<group position={center}>
			{Array.from({length: 14}, (_, i) => {
				const a = (i / 14) * Math.PI * 2 + rnd('dr', i) * 0.3;
				return (
					<mesh key={i} material={m} position={[Math.cos(a) * r, 0.08 + rnd('dr', i + 3) * 0.05, Math.sin(a) * r]} scale={[0.25 + rnd('dr', i + 6) * 0.15, 0.12, 0.25]}>
						<sphereGeometry args={[1, 8, 6]} />
					</mesh>
				);
			})}
		</group>
	);
};
/** Speed lines behind a moving subject (sprint starts, the panic run). `dir` is the travel heading. */
export const SpeedLines: React.FC<{p: Vec3; dir: number; frame: number; k?: number; n?: number; h?: number}> = ({p, dir, frame, k = 1, n = 7, h = 1.6}) => {
	if (k <= 0.01) return null;
	return (
		<group position={p} rotation={[0, dir, 0]}>
			{Array.from({length: n}, (_, i) => {
				const y = 0.2 + (i / (n - 1)) * h;
				const len = (0.5 + rnd('sl', i) * 0.8) * k;
				const z = -0.5 - len / 2 - ((frame * 0.17 + rnd('sl', i + 7)) % 1) * 0.3;
				return (
					<mesh key={i} position={[(rnd('sl', i + 3) - 0.5) * 0.6, y, z]}>
						<boxGeometry args={[0.015, 0.015, len]} />
						<meshBasicMaterial color="#FFFFFF" transparent opacity={0.7 * k} depthWrite={false} />
					</mesh>
				);
			})}
		</group>
	);
};
/** A sound word in the scene ("CLANG!", "BONK!", 8C item 88): pops out with an overshoot, holds, fades. Once per video. */
export const SoundWord: React.FC<{p: Vec3; text: string; frame: number; at: number; w?: number; color?: string; tilt?: number}> = ({p, text, frame, at, w = 1.4, color = '#FFD400', tilt = 0.12}) => {
	const t = frame - at;
	if (t < 0 || t > 26) return null;
	const pop = t < 6 ? 0.4 + 0.6 * spring(t + 1, {freq: 0.9, damp: 0.45}) : 1;
	const fade = 1 - smooth((t - 16) / 10);
	return (
		<group position={[p[0], p[1] + 0.15 * smooth(t / 26), p[2]]} rotation={[0, 0, tilt]} scale={pop * (0.95 + 0.05 * fade)}>
			<group scale={[fade > 0.02 ? 1 : 0, 1, 1]}>
				<TextPlane w={w} h={w * 0.4} text={text} fg={color} />
			</group>
		</group>
	);
};
/** Steam (8U): rising wiggly columns from a cup, kettle or manhole, fading at the top. */
export const Steam: React.FC<{p: Vec3; frame: number; n?: number; h?: number; size?: number}> = ({p, frame, n = 3, h = 0.6, size = 0.05}) => {
	const m = useMemo(() => puffMat('#FFFFFF'), []);
	m.opacity = 0.45;
	return (
		<group position={p}>
			{Array.from({length: n * 6}, (_, i) => {
				const col = i % n;
				const k = (((frame * 0.012 + i / (n * 6)) % 1) + 1) % 1;
				const y = k * h;
				const x = Math.sin(frame * 0.08 + col * 2 + y * 9) * 0.04 + (col - (n - 1) / 2) * size * 1.2;
				const s = size * (0.6 + k * 1.4) * (1 - k * 0.7);
				return (
					<mesh key={i} material={m} position={[x, y, Math.cos(frame * 0.07 + col) * 0.02]} scale={s}>
						<sphereGeometry args={[1, 8, 6]} />
					</mesh>
				);
			})}
		</group>
	);
};
/** Cartoon fire (8U): three layers (red, orange, yellow) of flame shapes flickering smoothly, an orange glow, smoke on top. */
export const CartoonFire: React.FC<{p: Vec3; frame: number; size?: number; smoke?: boolean}> = ({p, frame, size = 0.5, smoke = true}) => {
	const layers: Array<[string, number]> = [
		['#E2412B', 1],
		['#F58A1F', 0.72],
		['#FFD23F', 0.45],
	];
	return (
		<group position={p}>
			{layers.map(([c, k], li) =>
				Array.from({length: 5}, (_, i) => {
					const ph = frame * 0.22 + i * 1.7 + li;
					const hgt = size * k * (0.9 + 0.25 * Math.sin(ph) + 0.1 * Math.sin(ph * 2.3));
					return (
						<mesh key={`${li}${i}`} position={[(i - 2) * size * 0.18 * k, hgt / 2, li * 0.02 + Math.sin(i) * 0.04]} rotation={[0, 0, Math.sin(ph * 0.7) * 0.15]}>
							<coneGeometry args={[size * 0.16 * k, hgt, 7]} />
							<meshBasicMaterial color={c} toneMapped={false} />
						</mesh>
					);
				}),
			)}
			<pointLight position={[0, size * 0.6, 0.2]} color="#FF8A3A" intensity={1.4 + 0.25 * Math.sin(frame * 0.3)} distance={size * 8} decay={2} />
			{smoke ? <Steam p={[0, size * 1.1, 0]} frame={frame} n={2} h={size * 2} size={size * 0.2} /> : null}
		</group>
	);
};
/** Sparks (8U): short bright streaks on a metal hit or a screen death, over 10 frames. */
export const Sparks: React.FC<{center: Vec3; frame: number; at: number; n?: number; seed?: string}> = ({center, frame, at, n = 12, seed = 'sp'}) => {
	const t = frame - at;
	if (t < 0 || t > 12) return null;
	return (
		<group position={center}>
			{Array.from({length: n}, (_, i) => {
				const a = rnd(seed, i) * Math.PI * 2;
				const up = 0.3 + rnd(seed, i + 5) * 0.9;
				const sp = 0.06 + rnd(seed, i + 9) * 0.06;
				const x = Math.cos(a) * sp * t;
				const z = Math.sin(a) * sp * t;
				const y = up * sp * t * 1.2 - 0.004 * t * t;
				return (
					<mesh key={i} position={[x, y, z]} rotation={[0, -a, Math.atan2(up, 1)]}>
						<boxGeometry args={[0.08, 0.008, 0.008]} />
						<meshBasicMaterial color="#FFE08A" transparent opacity={1 - t / 12} toneMapped={false} />
					</mesh>
				);
			})}
		</group>
	);
};
/**
 * A screen dying (8R): a spider crack spreads from the hit point over 3 frames, the picture glitches for 6 frames
 * (slow steady bands, no single-frame flashes), then turns black with a small spark.
 */
export const ScreenCrack: React.FC<{w: number; h: number; frame: number; at: number; hit?: [number, number]; children?: React.ReactNode}> = ({w, h, frame, at, hit = [0.1, 0.1], children}) => {
	const t = frame - at;
	const crack = clamp01(t / 3);
	const dead = t >= 9;
	return (
		<group>
			{!dead ? children : null}
			{t >= 3 && t < 9 ? (
				<mesh position={[0, ((t - 3) / 6 - 0.5) * h * 0.8, 0.003]}>
					<planeGeometry args={[w, h * 0.18]} />
					<meshBasicMaterial color="#8FE3FF" transparent opacity={0.35} depthWrite={false} />
				</mesh>
			) : null}
			{dead ? (
				<mesh position={[0, 0, 0.002]}>
					<planeGeometry args={[w, h]} />
					<meshBasicMaterial color="#050506" />
				</mesh>
			) : null}
			{t >= 0
				? Array.from({length: 9}, (_, i) => {
						const a = (i / 9) * Math.PI * 2 + rnd('sc', i) * 0.4;
						const len = Math.min(w, h) * (0.35 + rnd('sc', i + 3) * 0.5) * crack;
						return (
							<mesh key={i} position={[hit[0] * w + (Math.cos(a) * len) / 2, hit[1] * h + (Math.sin(a) * len) / 2, 0.004]} rotation={[0, 0, a]}>
								<planeGeometry args={[len, 0.006]} />
								<meshBasicMaterial color="#F4F7FF" />
							</mesh>
						);
					})
				: null}
			<Sparks center={[hit[0] * w, hit[1] * h, 0.02]} frame={frame} at={at + 9} n={6} seed="scs" />
		</group>
	);
};
/** Wood breaking (8R): a table, door or crate splits into 4-8 planks that tumble and rattle (3 bounces), plus sawdust. */
export const WoodBreak: React.FC<{center: Vec3; frame: number; at: number; n?: number; color?: string; whole?: React.ReactNode; size?: Vec3}> = ({center, frame, at, n = 6, color = '#A0683E', whole, size = [1.2, 0.05, 0.15]}) => {
	if (frame < at) return <group position={center}>{whole}</group>;
	const planks = burst(center, n, frame, at, {speed: 2.4, up: 3, seed: 'wood', bounce: 0.35, friction: 0.6, radius: 0.03});
	const m = softMatWood(color);
	return (
		<group>
			{planks.map((b, i) => (
				<mesh key={i} position={b.p} rotation={b.r} castShadow material={m}>
					<boxGeometry args={[size[0] * (0.35 + rnd('wl', i) * 0.4), size[1], size[2]]} />
				</mesh>
			))}
			<Puffs center={[center[0], Math.max(0.05, center[1] - 0.3), center[2]]} frame={frame} at={at} n={5} color="#E3C99A" seed="saw" />
		</group>
	);
};
const WOOD = new Map<string, THREE.MeshStandardMaterial>();
const softMatWood = (c: string) => {
	let m = WOOD.get(c);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: c, roughness: 0.8});
		WOOD.set(c, m);
	}
	return m;
};
/** Skid marks (8S): two black strips growing behind the wheels along `from` → `to`, with smoke puffs at the wheels. */
export const SkidMarks: React.FC<{from: Vec3; to: Vec3; frame: number; at: number; dur?: number; track?: number}> = ({from, to, frame, at, dur = 12, track = 1.5}) => {
	const t = frame - at;
	if (t < 0) return null;
	const k = clamp01(t / dur);
	const dx = to[0] - from[0];
	const dz = to[2] - from[2];
	const len = Math.hypot(dx, dz) * k;
	const yaw = Math.atan2(dx, dz);
	const nx = Math.cos(yaw);
	const nz = -Math.sin(yaw);
	return (
		<group>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[from[0] + (dx * k) / 2 + nx * s * track * 0.5, 0.006, from[2] + (dz * k) / 2 + nz * s * track * 0.5]} rotation={[-Math.PI / 2, 0, -yaw]} receiveShadow>
					<planeGeometry args={[0.22, Math.max(0.001, len)]} />
					<meshBasicMaterial color="#141416" transparent opacity={0.75} depthWrite={false} />
				</mesh>
			))}
			{t < dur + 4 ? <Puffs center={[from[0] + dx * k, 0.05, from[2] + dz * k]} frame={frame} at={at + Math.floor(t / 4) * 4} n={4} size={0.3} seed={`sk${Math.floor(t / 4)}`} /> : null}
		</group>
	);
};
/**
 * Falling bills (8Q): each a thin card bent in two segments, drifting down at about 1.2 m/s, rocking ±30° every
 * 20-30 frames like a leaf, slowly spinning, sometimes flipping; on landing they slide 5-15 cm and rest.
 * Generic green notes (no real currency design).
 */
export const FlutterBills: React.FC<{center: Vec3; frame: number; at: number; n?: number; height?: number; spread?: number; ground?: number; wind?: number; seed?: string}> = ({center, frame, at, n = 24, height = 3, spread = 1.5, ground = 0, wind = 0, seed = 'fb'}) => {
	const t = (frame - at) / FPS;
	const m = BILL;
	if (frame < at) return null;
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const delay = rnd(seed, i) * 1.2;
				const tt = Math.max(0, t - delay);
				const x0 = center[0] + (rnd(seed, i + 100) - 0.5) * spread;
				const z0 = center[2] + (rnd(seed, i + 200) - 0.5) * spread;
				const y0 = center[1] + height * (0.7 + rnd(seed, i + 300) * 0.3);
				const fallT = (y0 - ground) / 1.2;
				const period = (20 + rnd(seed, i + 400) * 10) / FPS;
				const tf = Math.min(tt, fallT);
				const rock = Math.sin((tf / period) * Math.PI * 2 + i);
				const land = tt > fallT;
				const slide = land ? (0.05 + rnd(seed, i + 500) * 0.1) * (1 - Math.exp(-(tt - fallT) * 10)) : 0;
				const x = x0 + rock * 0.18 + wind * tf + (land ? slide * Math.sign(rock || 1) : 0);
				const y = land ? ground + 0.003 + i * 0.0004 : y0 - 1.2 * tf;
				const z = z0 + Math.cos(tf * 2 + i) * 0.08;
				const spin = tf * (0.6 + rnd(seed, i + 600)) + rnd(seed, i + 700) * 6;
				const flip = rnd(seed, i + 800) > 0.7 ? Math.min(Math.PI, tf * 2) : 0;
				const bend = land ? 0.05 : 0.18 + 0.12 * Math.abs(rock);
				return (
					<group key={i} position={[x, y, z]} rotation={[land ? 0 : rock * 0.52 + flip, spin, land ? 0 : rock * 0.3]}>
						<mesh position={[-0.0775, 0, 0]} rotation={[0, 0, bend]} material={m}>
							<boxGeometry args={[0.155, 0.002, 0.066]} />
						</mesh>
						<mesh position={[0.0775, 0, 0]} rotation={[0, 0, -bend]} material={m}>
							<boxGeometry args={[0.155, 0.002, 0.066]} />
						</mesh>
					</group>
				);
			})}
		</group>
	);
};
const BILL = new THREE.MeshStandardMaterial({color: '#7FA884', roughness: 0.85, side: THREE.DoubleSide});
/**
 * Coins bouncing (8Q): each bounce at 45 % of the last height (2-3 bounces), then a roll in a curve that spirals down
 * like a spinning disc and slaps flat.
 */
export const BouncingCoins: React.FC<{center: Vec3; frame: number; at: number; n?: number; height?: number; seed?: string}> = ({center, frame, at, n = 8, height = 1.2, seed = 'bc'}) => {
	const coin = COIN;
	if (frame < at) return null;
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const t = (frame - at - rnd(seed, i) * 8) / FPS;
				if (t < 0) return null;
				const h0 = height * (0.7 + rnd(seed, i + 1) * 0.5);
				const a = rnd(seed, i + 2) * Math.PI * 2;
				const v = 0.4 + rnd(seed, i + 3) * 0.5;
				// bounce schedule: drop from h0, then 45 % heights
				let y = 0;
				let tt = t;
				let h = h0;
				let tb = Math.sqrt((2 * h) / G);
				let bounces = 0;
				if (tt < tb) y = h - 0.5 * G * tt * tt;
				else {
					tt -= tb;
					let done = false;
					while (bounces < 3) {
						h *= BOUNCE.coinOnTile;
						tb = 2 * Math.sqrt((2 * h) / G);
						if (tt < tb) {
							const vy = Math.sqrt(2 * G * h);
							y = vy * tt - 0.5 * G * tt * tt;
							break;
						}
						tt -= tb;
						bounces++;
						if (bounces === 3) done = true;
					}
					if (done) y = 0;
				}
				const settled = bounces >= 3;
				const roll = settled ? Math.min(tt, 1.2) : 0;
				const curve = roll * 1.2;
				const dist = Math.min(t, 1.6) * v * 0.6 + roll * 0.4 * (1 - roll / 2.4);
				const x = center[0] + Math.cos(a + curve) * dist;
				const z = center[2] + Math.sin(a + curve) * dist;
				const wob = settled ? Math.min(1, roll / 1.2) : 0;
				const lean = settled ? (Math.PI / 2) * (1 - wob) + (wob < 1 ? Math.sin(roll * 30 * (1 + wob * 3)) * 0.15 * wob : 0) : Math.PI / 2;
				return (
					<group key={i} position={[x, center[1] + y + 0.04 * Math.sin(lean) + 0.002, z]} rotation={[0, a + curve + (settled ? roll * 12 : t * 9), settled && wob >= 1 ? 0 : lean]}>
						<mesh material={coin} castShadow rotation={[0, 0, 0]}>
							<cylinderGeometry args={[0.04, 0.04, 0.006, 18]} />
						</mesh>
					</group>
				);
			})}
		</group>
	);
};
const COIN = new THREE.MeshStandardMaterial({color: '#D4AF37', roughness: 0.25, metalness: 0.9});

/* ═════════════ 8S vehicles ═════════════ */
/**
 * Drive from a to b with real suspension (8S): speed-up / brake phases, nose dips 4° braking and lifts 3° speeding up,
 * wheels spin at road speed. `heavy` (bus, truck) halves the acceleration and deepens the lean.
 */
export const drive = (a: Vec3, b: Vec3, frame: number, start: number, o: {speed?: number; heavy?: boolean; wheelR?: number} = {}): {position: Vec3; heading: number; pitch: number; roll: number; wheelSpin: number; speed: number; done: boolean} => {
	const acc = o.heavy ? 2.5 : 5;
	const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const top = Math.min(o.speed ?? 12, Math.sqrt(acc * len)); // a short run never reaches full speed
	const t = Math.max(0, frame - start) / FPS;
	const tAcc = top / acc;
	const dAcc = 0.5 * acc * tAcc * tAcc;
	const cruise = Math.max(0, len - 2 * dAcc) / top;
	const total = 2 * tAcc + cruise;
	let s: number;
	let v: number;
	let phase: 'acc' | 'cruise' | 'brake' | 'stop';
	if (t < tAcc) {
		s = 0.5 * acc * t * t;
		v = acc * t;
		phase = 'acc';
	} else if (t < tAcc + cruise) {
		s = dAcc + top * (t - tAcc);
		v = top;
		phase = 'cruise';
	} else if (t < total) {
		const u = total - t;
		s = len - 0.5 * acc * u * u;
		v = acc * u;
		phase = 'brake';
	} else {
		s = len;
		v = 0;
		phase = 'stop';
	}
	const k = clamp01(len ? s / len : 1);
	const heavy = o.heavy ? 1.4 : 1;
	const tStop = t - total;
	// nose lift and dip blend in over 6 frames (never a one-frame jump), then the stop rocks and settles
	const aW = smooth((t * FPS) / 6) * (1 - smooth(((t - tAcc) * FPS) / 6));
	const bW = smooth(((t - tAcc - cruise) * FPS) / 6);
	const pitchDeg = phase === 'stop' ? 4 * bW * Math.exp(-tStop * 6) * Math.cos(tStop * 14) : -3 * aW + 4 * bW * (phase === 'brake' ? 1 : 0);
	return {
		position: [lerp(a[0], b[0], k), a[1], lerp(a[2], b[2], k)],
		heading: Math.atan2(b[0] - a[0], b[2] - a[2]),
		pitch: (pitchDeg * heavy * Math.PI) / 180,
		roll: 0,
		wheelSpin: s / (o.wheelR ?? 0.33),
		speed: v,
		done: t >= total,
	};
};
/** Body lean on a turn (8S): 3-5° to the outside, settling over 10 frames. Pass the turn rate in rad/s. */
export const turnLean = (turnRate: number, speed: number, heavy = false) => Math.max(-0.09, Math.min(0.09, -turnRate * speed * 0.004 * (heavy ? 1.5 : 1)));
/** Puts children (a car body) on springs: pitch about the axle midpoint, roll about the centre line. */
export const Suspended: React.FC<{pitch?: number; roll?: number; height?: number; children: React.ReactNode}> = ({pitch = 0, roll = 0, height = 0.5, children}) => (
	<group position={[0, height, 0]} rotation={[pitch, 0, roll]}>
		<group position={[0, -height, 0]}>{children}</group>
	</group>
);

/* ═════════════ 8V crowds ═════════════ */
/** When a crowd member starts an action (8V): event frame + distance ripple (1 m per frame) + 0-8 frame scatter. */
export const crowdCue = (at: number, dist: number, i: number, seed = 'cc') => at + Math.round(dist) + Math.floor(rnd(seed, i) * 9);
export type CrowdAction = 'idle' | 'cheer' | 'clap' | 'point' | 'phones' | 'flinch' | 'faint';
/** A crowd member's pose for a group action (8V), each at its own speed (±15 %) and phase. */
export const crowdPose = (action: CrowdAction, frame: number, start: number, i: number, seed = 'cp'): Pose & {expression?: Expression} => {
	const t = frame - start;
	const sp = 0.85 + rnd(seed, i) * 0.3;
	const ph = rnd(seed, i + 50) * Math.PI * 2;
	if (t < 0 || action === 'idle') return idlePose(frame, i, seed);
	switch (action) {
		case 'cheer': {
			const p = snapPose(POSES.stand, POSES.cheer, frame, start);
			const pump = Math.sin(t * 0.35 * sp + ph) * 0.25;
			return {...p, lArm: {...p.lArm, out: p.lArm.out + pump}, rArm: {...p.rArm, out: p.rArm.out - pump}, lift: Math.max(0, Math.sin(t * 0.35 * sp + ph)) * 0.05};
		}
		case 'clap': {
			const c = (Math.sin(t * 0.8 * sp + ph) + 1) / 2;
			return {...POSES.stand, lArm: arm(1.0, 0.05 + 0.2 * c, 1.2), rArm: arm(1.0, 0.05 + 0.2 * c, 1.2)};
		}
		case 'point':
			return snapPose(POSES.stand, POSES.point, frame, start);
		case 'phones':
			return {...snapPose(POSES.stand, {...POSES.stand, rArm: arm(1.9, 0.15, 0.5), lArm: arm(0.1, 0.1, 0.2), head: {turn: 0, tilt: -0.15}}, frame, start)};
		case 'flinch':
			return mixPose(POSES.stand, {...POSES.stand, lArm: arm(1.2, 0.3, 2.2), rArm: arm(1.2, 0.3, 2.2), spine: 0.35, head: {turn: 0, tilt: 0.4}, lift: -0.12}, t < 4 ? smooth(t / 3) : 1 - smooth((t - 14) / 10));
		case 'faint':
			return {...plankFall([0, 0, 0], 0, frame, start, {back: true}).pose};
	}
};
/** Idle life (8A 79): shift weight, scratch, check a phone, sip, chat with hands. Never statue-still. */
export const idlePose = (frame: number, i: number, seed = 'ip'): Pose => {
	const kind = Math.floor(rnd(seed, i + 7) * 4);
	const cycle = 90 + Math.floor(rnd(seed, i + 8) * 90);
	const t = (frame + Math.floor(rnd(seed, i + 9) * cycle)) % cycle;
	const on = smooth(t / 10) * (1 - smooth((t - cycle + 20) / 10));
	const shift = Math.sin(frame / (60 + i * 7)) * 0.05;
	const base = breathe({...POSES.stand, lLeg: leg(shift, Math.max(0, shift) * 2), rLeg: leg(-shift, Math.max(0, -shift) * 2), spine: 0.02}, frame, i);
	if (kind === 0) return mixPose(base, GESTURES.phone, on);
	if (kind === 1) return mixPose(base, {...base, rArm: arm(0.9, 0.5, 2.3 + Math.sin(frame * 0.6) * 0.15)}, on * (t < cycle / 3 ? 1 : 0)); // scratch head
	if (kind === 2) return mixPose(base, GESTURES.cup, on);
	return {...base, lArm: arm(0.5 + Math.sin(frame * 0.12 + i) * 0.3, 0.2, 1.2), rArm: arm(0.45 + Math.sin(frame * 0.1 + i * 2) * 0.3, 0.2, 1.1)}; // chatting hands
};

/* ═════════════ 8W camera feel ═════════════ */
/** Camera kick on impact (8W): 2-3 % push toward the hit in 1-2 frames, eased back over 6 frames. */
export const kick = (c: Cam, frame: number, at: number, amount = 0.025): Cam => {
	const t = frame - at;
	if (t < 0 || t > 8) return c;
	const k = t < 2 ? smooth(t / 2) : 1 - smooth((t - 2) / 6);
	const p: Vec3 = [lerp(c.p[0], c.t[0], amount * k), lerp(c.p[1], c.t[1], amount * k), lerp(c.p[2], c.t[2], amount * k)];
	return {...c, p};
};
/** The one big shake (8W): low frequency, decays over 8-12 frames, never a per-frame jitter. */
export const bigShake = (c: Cam, frame: number, at: number, amp = 1, dur = 10): Cam => {
	const t = frame - at;
	if (t < 0 || t > dur) return c;
	const e = (1 - smooth(t / dur)) * 0.05 * amp;
	const s1 = Math.sin(t * 1.1);
	const s2 = Math.sin(t * 0.8 + 1.3);
	return {...c, p: [c.p[0] + s1 * e, c.p[1] + s2 * e * 0.6, c.p[2]], t: [c.t[0] + s1 * e * 0.5, c.t[1] + s2 * e * 0.4, c.t[2]]};
};
