/**
 * MotionPlus: the retention motion pack on top of kit/Motion3D. Same hero, same Chewbert: these only move them.
 * Pure functions of the frame (repeatable renders).
 *
 *   floppyFall(pos, facing, frame, at)  + <DizzyStars/>        loose-limbed fall, dazed wobble, gets back up
 *   anticipate(frame, at)                                       wind-up squash before an action, overshoot after
 *   holdFrame(frame, at, dur)                                   freeze an actor for a comic beat
 *   doubleTake(frame, at)                                       look, look away, snap back (re-hook beat)
 *   runPlus(pts, frame, start)                                  arms pumping, leaning into corners, skid at the end
 *   jumpTo(), climbUp(), slideAlong()                           jump over / up / along things
 *   <Rider/> with Bike, Scooter, CartRide, Convertible          riding things
 *   <CrowdSim/>                                                 crowds that stroll, gather, flee, stare, point, part
 *   goatTrot(), headbutt(), <ChewbertActor/>                    Chewbert trots, sneaks and head-butts
 *   lipSync(timeline, frame)                                    mouth closes on m/b/p, opens per vowel
 *   idle(frame, seed)                                           breathing, weight shifts, glances, phone checks
 *   blendMotion(a, b, k)                                        smooth hand-off between any two moves
 */
import React from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {Character, POSES, mixPose, person, runPose, walkPose, type CharacterProps, type Expression, type Hair, type Pose} from './Characters3D';
import {Actor, fallDown, walkPath, headingOf, type Motion} from './Motion3D';
import {Chewbert} from './Vending3D';
import type {GoatFace} from './BuyLow3D';
import {pm, BoxCar} from './PhysicsPlus';
import type {Vec3} from './materials';

const FPS = 30;
const HALF_PI = Math.PI / 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (k: number) => {
	const t = clamp01(k);
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const angLerp = (a: number, b: number, k: number) => {
	let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
	if (d < -Math.PI) d += Math.PI * 2;
	return a + d * k;
};

/* ───────── 28. blending ───────── */
/** Blend two motions (position, facing, pose, tilt, squash). Use across a hand-off of ~6 frames. */
export const blendMotion = (a: Motion, b: Motion, k: number): Motion => {
	const t = smooth(k);
	const ra = a.rot ?? [0, 0, 0];
	const rb = b.rot ?? [0, 0, 0];
	return {
		position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
		facing: angLerp(a.facing, b.facing, t),
		pose: mixPose(a.pose, b.pose, t),
		rot: [lerp(ra[0], rb[0], t), lerp(ra[1], rb[1], t), lerp(ra[2], rb[2], t)],
		pivot: lerp(a.pivot ?? 0, b.pivot ?? 0, t),
		squash: lerp(a.squash ?? 0, b.squash ?? 0, t),
	};
};
/** Pick between motion segments by frame with automatic blends: [[startFrame, motion], …] sorted by start. */
export const sequence = (frame: number, segs: Array<[number, Motion]>, blend = 6): Motion => {
	let i = 0;
	while (i < segs.length - 1 && frame >= segs[i + 1]![0]) i++;
	const cur = segs[i]![1];
	const prev = segs[i - 1];
	if (prev && frame - segs[i]![0] < blend) return blendMotion(prev[1], cur, (frame - segs[i]![0]) / blend);
	return cur;
};

/* ───────── 19. acting beats ───────── */
/** Wind-up before `at` (crouch / squash) and overshoot after it (stretch, settle). Returns squash + lift + lean. */
export const anticipate = (frame: number, at: number, o: {wind?: number; amount?: number} = {}): {squash: number; lift: number; lean: number} => {
	const {wind = 8, amount = 1} = o;
	const u = frame - at;
	if (u < -wind || u > 14) return {squash: 0, lift: 0, lean: 0};
	if (u < 0) {
		const k = smooth((u + wind) / wind);
		return {squash: -0.16 * k * amount, lift: -0.06 * k * amount, lean: -0.12 * k * amount};
	}
	const e = Math.exp(-u / 3.5) * Math.cos(u * 0.75);
	return {squash: 0.2 * e * amount, lift: 0.04 * Math.max(0, e) * amount, lean: 0.1 * e * amount};
};
/** Comic hold: returns the frame to animate an actor with, frozen between at and at + dur. */
export const holdFrame = (frame: number, at: number, dur: number) => (frame < at ? frame : frame < at + dur ? at : frame - dur);

/* ───────── 20. double take ───────── */
/** Look at something, look away, freeze, snap back wide-eyed. `side` +1 = look to the actor's left. */
export const doubleTake = (frame: number, at: number, side = 1): {turn: number; expression: Expression; squash: number; done: boolean} => {
	const u = frame - at;
	if (u < 0) return {turn: 0, expression: 'neutral', squash: 0, done: false};
	let turn = 0;
	let expression: Expression = 'neutral';
	let sq = 0;
	if (u < 5) turn = 0.8 * smooth(u / 5);
	else if (u < 11) turn = 0.8 * (1 - smooth((u - 5) / 6));
	else if (u < 19) turn = 0;
	else if (u < 22) {
		turn = 0.95 * smooth((u - 19) / 3);
		expression = 'shocked';
	} else {
		turn = 0.95 - Math.sin((u - 22) * 0.9) * Math.exp(-(u - 22) / 4) * 0.12;
		expression = 'shocked';
		sq = Math.exp(-(u - 22) / 3) * Math.cos((u - 22) * 0.8) * 0.18;
	}
	return {turn: turn * side, expression, squash: sq, done: u > 30};
};
/** Apply a head turn/tilt on top of any pose. */
export const withHead = (pose: Pose, turn: number, tilt = pose.head.tilt): Pose => ({...pose, head: {turn: pose.head.turn + turn, tilt}});

/* ───────── 4. floppy falls ───────── */
const jiggleLimb = (l: Pose['lArm'], a: number, ph: number) => ({...l, fwd: l.fwd + Math.sin(ph) * a, out: l.out + Math.cos(ph * 1.3) * a * 0.8, bend: Math.max(0, l.bend + Math.sin(ph * 0.7) * a)});
/** Loose limbs on top of a pose: amount 0..1, decays as you like. */
export const jiggle = (pose: Pose, amount: number, frame: number): Pose => ({
	...pose,
	lArm: jiggleLimb(pose.lArm, amount * 0.9, frame * 1.1),
	rArm: jiggleLimb(pose.rArm, amount * 0.9, frame * 1.3 + 2),
	lLeg: {fwd: pose.lLeg.fwd + Math.sin(frame * 0.9) * amount * 0.4, bend: Math.max(0, pose.lLeg.bend + Math.cos(frame * 1.2) * amount * 0.4)},
	rLeg: {fwd: pose.rLeg.fwd + Math.sin(frame * 1.05 + 1) * amount * 0.4, bend: Math.max(0, pose.rLeg.bend + Math.cos(frame * 0.8) * amount * 0.4)},
	head: {turn: pose.head.turn + Math.sin(frame * 0.6) * amount * 0.3, tilt: pose.head.tilt + Math.cos(frame * 0.75) * amount * 0.25},
});
/**
 * Floppy fall: arms flail as you go over, limbs bounce loose on impact, you lie there a beat, get up dazed
 * (head wobbling, stars circling). `dizzy` tells you when to draw <DizzyStars/> above the head.
 */
export const floppyFall = (pos: Vec3, facing: number, frame: number, at: number, o: {back?: boolean; getUp?: number; daze?: number} = {}): Motion & {dizzy: number; down: boolean} => {
	const {back = false, getUp = 22, daze = 40} = o;
	const m = fallDown(pos, facing, frame, at, {back, getUp, stumble: 4, drop: 8});
	const u = frame - at;
	const hit = 12;
	let pose = m.pose;
	if (u >= 0 && u < hit) pose = jiggle(POSES.panic, 0.9, frame * 1.6);
	else if (u >= hit) {
		const v = u - hit;
		pose = jiggle(m.pose, 0.7 * Math.exp(-v / 6), frame);
	}
	const upAt = hit + getUp + 14;
	let dizzy = 0;
	if (u > hit && u < upAt + daze) dizzy = clamp01((u - hit) / 6) * (u > upAt ? 1 - clamp01((u - upAt - daze + 10) / 10) : 1);
	if (u >= upAt && u < upAt + daze) {
		const w = u - upAt;
		pose = withHead(mixPose(POSES.stand, POSES.worried, 0.4), Math.sin(w * 0.35) * 0.35, 0.15 + Math.sin(w * 0.5) * 0.1);
		return {...m, pose, rot: [Math.sin(w * 0.3) * 0.06, 0, Math.sin(w * 0.35) * 0.08], pivot: 0, dizzy, down: false};
	}
	return {...m, pose, dizzy};
};
/** Little stars circling a head at `p` (world head position), `k` 0..1 fade. */
export const DizzyStars: React.FC<{p: Vec3; frame: number; k?: number}> = ({p, frame, k = 1}) => {
	if (k <= 0) return null;
	const m = pm('#FFE14D', 0.4, 0, {emissive: '#FFD21F', emissiveIntensity: 0.8});
	return (
		<group position={p} scale={k}>
			{[0, 1, 2, 3].map((i) => {
				const a = frame * 0.25 + (i / 4) * Math.PI * 2;
				return (
					<mesh key={i} position={[Math.cos(a) * 0.28, 0.06 * Math.sin(a * 2), Math.sin(a) * 0.28]} rotation={[0, a, frame * 0.2]} material={m}>
						<octahedronGeometry args={[0.05, 0]} />
					</mesh>
				);
			})}
		</group>
	);
};

/* ───────── 21. punchy runs ───────── */
/** Running with pumping arms, a forward lean, banking into corners and a skid to a stop (with `skid` dust cue). */
export const runPlus = (pts: Vec3[], frame: number, start: number, o: {speed?: number} = {}): Motion & {done: boolean; skid: number} => {
	const speed = o.speed ?? 5.5;
	const a = walkPath(pts, frame, start, {run: true, speed, ramp: 0.25});
	const b = walkPath(pts, frame - 2, start, {run: true, speed, ramp: 0.25});
	let turn = a.facing - b.facing;
	turn = ((turn + Math.PI) % (Math.PI * 2)) - Math.PI;
	const moving = frame > start && !a.done;
	const bank = Math.max(-0.35, Math.min(0.35, -turn * 2.2));
	const remain = a.length - a.s;
	const skid = moving && remain < 1.2 ? 1 - remain / 1.2 : 0;
	const pose = moving ? {...a.pose, spine: a.pose.spine + 0.18 - skid * 0.35, lArm: {...a.pose.lArm, fwd: a.pose.lArm.fwd * 1.4, bend: 1.4}, rArm: {...a.pose.rArm, fwd: a.pose.rArm.fwd * 1.4, bend: 1.4}} : a.pose;
	return {...a, pose, rot: [moving ? 0.08 - skid * 0.25 : 0, 0, moving ? bank : 0], pivot: 0, skid};
};

/* ───────── 22. jumping, climbing, sliding ───────── */
/** Jump from `from` to `to` (feet) peaking `height` above the higher end; crouch before, squash on landing. */
export const jumpTo = (from: Vec3, to: Vec3, frame: number, at: number, o: {height?: number; air?: number; facing?: number} = {}): Motion & {airborne: boolean} => {
	const {height = 0.8, air = 16} = o;
	const facing = o.facing ?? headingOf(to[0] - from[0], to[2] - from[2]);
	const u = frame - at;
	const ant = anticipate(frame, at, {wind: 7});
	if (u < 0) return {position: from, facing, pose: mixPose(POSES.stand, POSES.sit, -ant.squash * 1.6), squash: ant.squash, airborne: false};
	if (u < air) {
		const k = u / air;
		const top = Math.max(from[1], to[1]) + height;
		const y = (1 - k) * (1 - k) * from[1] + 2 * (1 - k) * k * (2 * top - (from[1] + to[1]) / 2) + k * k * to[1];
		return {position: [lerp(from[0], to[0], k), y, lerp(from[2], to[2], k)], facing, pose: mixPose(POSES.cheer, POSES.sit, 0.35 + 0.3 * Math.sin(k * Math.PI)), rot: [-0.15 + 0.3 * k, 0, 0], pivot: 0.9, squash: 0.12 * Math.sin(k * Math.PI), airborne: true};
	}
	const v = u - air;
	const sq = -Math.exp(-v / 3) * Math.cos(v * 0.9) * 0.22;
	return {position: to, facing, pose: mixPose(POSES.sit, POSES.stand, smooth(v / 8)), squash: sq, airborne: false};
};
/** Climb straight up from `base` by `height` over `frames` (ladder, fence, wall), hand over hand. */
export const climbUp = (base: Vec3, height: number, facing: number, frame: number, at: number, frames = 40): Motion => {
	const k = clamp01((frame - at) / frames);
	const step = Math.sin(k * Math.PI * 6);
	const pose: Pose = {
		...POSES.stand,
		lArm: {fwd: 2.6 + step * 0.3, out: 0.2, bend: 0.4 - step * 0.3},
		rArm: {fwd: 2.6 - step * 0.3, out: 0.2, bend: 0.4 + step * 0.3},
		lLeg: {fwd: 0.6 + step * 0.4, bend: 1.0 + step * 0.4},
		rLeg: {fwd: 0.6 - step * 0.4, bend: 1.0 - step * 0.4},
		spine: 0.1,
		head: {turn: 0, tilt: -0.3},
		lift: 0,
	};
	return {position: [base[0], base[1] + height * smooth(k), base[2]], facing, pose: k >= 1 ? POSES.stand : pose};
};
/** Slide along a rail / down a slope from a to b (crouched, arms out for balance). */
export const slideAlong = (a: Vec3, b: Vec3, frame: number, at: number, frames = 24): Motion => {
	const k = clamp01((frame - at) / frames);
	const e = k * k;
	const facing = headingOf(b[0] - a[0], b[2] - a[2]);
	const pose: Pose = {...POSES.stand, lArm: {fwd: 0.2, out: 1.4, bend: 0.1}, rArm: {fwd: 0.2, out: 1.4, bend: 0.1}, lLeg: {fwd: 0.5, bend: 0.8}, rLeg: {fwd: -0.1, bend: 0.5}, spine: 0.2, head: {turn: 0, tilt: -0.1}, lift: -0.15};
	return {position: [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)], facing: facing + 0.6, pose: k >= 1 ? POSES.stand : pose, rot: [0, 0, Math.sin(frame * 0.5) * 0.06], pivot: 0};
};

/* ───────── 23. riding things (vehicles face +Z) ───────── */
const tyre = pm('#1D1D1F', 0.8);
const frameM = (c: string) => pm(c, 0.35, 0.4);
const Wheel: React.FC<{p: Vec3; r: number; spin: number; w?: number}> = ({p, r, spin, w = 0.05}) => (
	<group position={p} rotation={[spin, 0, 0]}>
		<mesh rotation={[0, 0, HALF_PI]} material={tyre} castShadow>
			<torusGeometry args={[r * 0.85, r * 0.15, 8, 20]} />
		</mesh>
		{[0, 1, 2].map((i) => (
			<mesh key={i} rotation={[(i * Math.PI) / 3, 0, 0]} scale={[w * 0.4, r * 1.6, 0.015]} material={pm('#B9BEC4', 0.3, 0.9)}>
				<boxGeometry args={[1, 1, 1]} />
			</mesh>
		))}
	</group>
);
export const Bike: React.FC<{spin?: number; color?: string}> = ({spin = 0, color = '#2F80ED'}) => (
	<group>
		<Wheel p={[0, 0.34, 0.52]} r={0.34} spin={spin} />
		<Wheel p={[0, 0.34, -0.52]} r={0.34} spin={spin} />
		<mesh position={[0, 0.55, 0]} rotation={[HALF_PI - 0.15, 0, 0]} material={frameM(color)} castShadow>
			<cylinderGeometry args={[0.025, 0.025, 1.0, 8]} />
		</mesh>
		<mesh position={[0, 0.5, -0.25]} rotation={[0.35, 0, 0]} material={frameM(color)}>
			<cylinderGeometry args={[0.022, 0.022, 0.5, 8]} />
		</mesh>
		<mesh position={[0, 0.82, -0.25]} scale={[0.12, 0.04, 0.24]} material={pm('#222', 0.7)}>
			<boxGeometry args={[1, 1, 1]} />
		</mesh>
		<mesh position={[0, 0.95, 0.45]} rotation={[0, 0, HALF_PI]} material={frameM('#333')}>
			<cylinderGeometry args={[0.02, 0.02, 0.55, 8]} />
		</mesh>
	</group>
);
export const Scooter: React.FC<{spin?: number; color?: string}> = ({spin = 0, color = '#3DAA6B'}) => (
	<group>
		<Wheel p={[0, 0.1, 0.42]} r={0.1} spin={spin} />
		<Wheel p={[0, 0.1, -0.42]} r={0.1} spin={spin} />
		<mesh position={[0, 0.14, 0]} scale={[0.16, 0.04, 0.85]} material={frameM(color)} castShadow>
			<boxGeometry args={[1, 1, 1]} />
		</mesh>
		<mesh position={[0, 0.6, 0.42]} rotation={[-0.12, 0, 0]} material={frameM('#333')}>
			<cylinderGeometry args={[0.022, 0.022, 0.95, 8]} />
		</mesh>
		<mesh position={[0, 1.06, 0.48]} rotation={[0, 0, HALF_PI]} material={frameM('#333')}>
			<cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
		</mesh>
	</group>
);
export const ShoppingCart: React.FC<{spin?: number}> = ({spin = 0}) => {
	const wire = pm('#C9CED3', 0.3, 0.9);
	return (
		<group>
			{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Wheel key={`${sx}${sz}`} p={[sx * 0.25, 0.07, sz * 0.35]} r={0.07} spin={spin} w={0.03} />))}
			{[
				[0, 0.45, 0, 0.6, 0.02, 0.85],
				[0, 0.72, -0.43, 0.6, 0.55, 0.02],
				[0, 0.72, 0.43, 0.6, 0.55, 0.02],
				[-0.3, 0.72, 0, 0.02, 0.55, 0.85],
				[0.3, 0.72, 0, 0.02, 0.55, 0.85],
			].map((b, i) => (
				<mesh key={i} position={[b[0]!, b[1]!, b[2]!]} scale={[b[3]!, b[4]!, b[5]!]} material={pm('#C9CED3', 0.3, 0.9, {transparent: true, opacity: 0.55})}>
					<boxGeometry args={[1, 1, 1]} />
				</mesh>
			))}
			<mesh position={[0, 1.05, -0.5]} rotation={[0, 0, HALF_PI]} material={pm('#E05A47', 0.5)}>
				<cylinderGeometry args={[0.025, 0.025, 0.62, 8]} />
			</mesh>
			{[-1, 1].map((s) => <mesh key={s} position={[s * 0.3, 0.25, 0.4]} scale={[0.02, 0.4, 0.02]} material={wire}><boxGeometry args={[1, 1, 1]} /></mesh>)}
		</group>
	);
};
/** Open-top car (front = +Z) so the driver shows. */
export const Convertible: React.FC<{spin?: number; color?: string}> = ({spin = 0, color = '#E05A47'}) => (
	<group rotation={[0, -HALF_PI, 0]}>
		<group scale={[1, 1, 1]}>
			<mesh position={[0, 0.55, 0]} scale={[3.6, 0.6, 1.7]} material={pm(color, 0.4)} castShadow receiveShadow>
				<boxGeometry args={[1, 1, 1]} />
			</mesh>
			<mesh position={[0.45, 1.0, 0]} rotation={[0, 0, 0.5]} scale={[0.03, 0.42, 1.4]} material={pm('#9FC7E0', 0.05, 0.1, {transparent: true, opacity: 0.5})}>
				<boxGeometry args={[1, 1, 1]} />
			</mesh>
			<mesh position={[-0.35, 0.9, 0]} scale={[0.5, 0.1, 1.4]} material={pm('#2B2B2B', 0.8)}>
				<boxGeometry args={[1, 1, 1]} />
			</mesh>
			{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
				<group key={`${sx}${sz}`} position={[sx * 1.15, 0.33, sz * 0.82]} rotation={[0, HALF_PI, 0]}>
					<Wheel p={[0, 0, 0]} r={0.33} spin={-spin} w={0.12} />
				</group>
			)))}
		</group>
	</group>
);
export type RideKind = 'bike' | 'scooter' | 'cart' | 'car';
const SEAT: Record<RideKind, number> = {bike: 0.86, scooter: 0.18, cart: 0.5, car: 0.85};
/**
 * A character riding along a path (uses walkPath for the route). bike: sits and pedals; scooter: stands and kicks;
 * cart: sits in a rolling shopping cart; car: drives an open car. Spread character props (e.g. {...HERO}).
 */
export const Rider: React.FC<{kind: RideKind; pts: Vec3[]; frame: number; start: number; speed?: number; character: Omit<CharacterProps, 'position' | 'facing' | 'pose'>; color?: string; expression?: Expression}> = ({kind, pts, frame, start, speed = 4, character, color, expression = 'happy'}) => {
	const m = walkPath(pts, frame, start, {speed, ramp: 0.5});
	const wheelR = kind === 'bike' ? 0.34 : kind === 'car' ? 0.33 : kind === 'cart' ? 0.07 : 0.1;
	const spin = m.s / wheelR;
	const ph = m.s * 2.2;
	let pose: Pose;
	let off: Vec3 = [0, SEAT[kind] - 0.43, 0];
	if (kind === 'bike') pose = {...POSES.sit, lLeg: {fwd: 1.1 + Math.sin(ph) * 0.45, bend: 1.2 + Math.cos(ph) * 0.4}, rLeg: {fwd: 1.1 - Math.sin(ph) * 0.45, bend: 1.2 - Math.cos(ph) * 0.4}, lArm: {fwd: 1.2, out: 0.25, bend: 0.3}, rArm: {fwd: 1.2, out: 0.25, bend: 0.3}, spine: 0.35, head: {turn: 0, tilt: -0.2}, lift: -0.5};
	else if (kind === 'scooter') {
		const kick = Math.max(0, Math.sin(ph * 0.5));
		pose = {...POSES.stand, lArm: {fwd: 1.1, out: 0.2, bend: 0.4}, rArm: {fwd: 1.1, out: 0.2, bend: 0.4}, rLeg: {fwd: -0.5 * kick, bend: 0.3 * kick}, lLeg: {fwd: 0.05, bend: 0.1}, spine: 0.1, head: {turn: 0, tilt: 0}, lift: 0};
		off = [0, SEAT.scooter, 0];
	} else if (kind === 'cart') pose = {...POSES.sit, lArm: POSES.cheer.lArm, rArm: POSES.cheer.rArm, lLeg: {fwd: 1.4, bend: 0.4}, rLeg: {fwd: 1.4, bend: 0.4}};
	else pose = {...POSES.sit, lArm: {fwd: 1.1, out: 0.15, bend: 0.6}, rArm: {fwd: 1.1, out: 0.15, bend: 0.6}};
	if (kind === 'car') off = [0.35, SEAT.car - 0.43, -0.3];
	const vehicle = kind === 'bike' ? <Bike spin={spin} color={color} /> : kind === 'scooter' ? <Scooter spin={spin} color={color} /> : kind === 'cart' ? <ShoppingCart spin={spin} /> : <Convertible spin={spin} color={color} />;
	return (
		<group position={m.position} rotation={[0, m.facing, 0]}>
			{vehicle}
			<Character {...character} position={off} facing={0} pose={pose} expression={expression} />
		</group>
	);
};

/* ───────── 24. crowds ───────── */
/** chant: gathered round the focus, fists pumping in time; cheer: gathered, both arms up and bouncing. */
export type CrowdMode = 'stroll' | 'gather' | 'flee' | 'stare' | 'point' | 'part' | 'chant' | 'cheer' | 'run' | 'turn' | 'dogpile';
export type CrowdEvent = {at: number; mode: CrowdMode; focus?: Vec3};
/**
 * Background people with a timeline of moods: stroll past, gather round a focus, flee from it, stare at it (shocked),
 * point at it, part to make way, chant, cheer, run past (all the same way), turn (everyone turns to look, nearest
 * first) or dogpile (everyone runs at the focus and piles on top of it).
 * People keep 0.55 m apart and stay out of the `avoid` circles (the hero, Chewbert, furniture), so nobody walks
 * through anyone or anything. The walk cycle follows the total distance walked, so feet never jump between moods.
 */
const cheerBounce = (mode: CrowdMode, moving: boolean, frame: number, i: number) => (mode === 'cheer' && !moving ? Math.abs(Math.sin(frame * 0.35 + i * 1.7)) * 0.08 : 0);
type Agent = {p: Vec3; mode: CrowdMode; moving: boolean; run: boolean; travelled: number; since: number; focus: Vec3; target: Vec3; i: number; pile: number};
export const CROWD_GAP = 0.55;
export const CrowdSim: React.FC<{n: number; center: Vec3; area?: [number, number]; frame: number; events: CrowdEvent[]; seed?: string; scale?: number; avoid?: Array<[Vec3, number]>; runDir?: Vec3}> = ({n, center, area = [10, 4], frame, events, seed = 'cs', scale = 1, avoid = [], runDir = [1, 0, 0]}) => {
	const agents = crowdAgents(n, center, area, frame, events, seed, avoid, runDir);
	return (
		<group>
			{agents.map((ag) => {
				const {i, p, mode, moving, run, travelled, since, focus, target, pile} = ag;
				const r = (k: string) => random(`${seed}${i}${k}`);
				const ph = ((travelled + r('ph') * 3) / (run ? 2.4 : 1.4)) * Math.PI * 2;
				const toFocus = headingOf(focus[0] - p[0], focus[2] - p[2]);
				let facing = moving ? headingOf(target[0] - p[0], target[2] - p[2]) : mode === 'stroll' ? r('h') * 6 : toFocus;
				let pose: Pose = moving ? (run ? runPose(ph) : walkPose(ph)) : idle(frame, i).pose;
				let expression: Expression = 'neutral';
				let lie = 0;
				if (mode === 'stare' || mode === 'point') {
					facing = angLerp(facing, toFocus, smooth(since / 8));
					expression = 'shocked';
					pose = mode === 'point' ? POSES.point : mixPose(POSES.stand, POSES.shocked, smooth(since / 6));
				}
				if (mode === 'turn') {
					// nearest first: the turn ripples back through the crowd, a beat apart
					const d = Math.hypot(focus[0] - p[0], focus[2] - p[2]);
					const k = smooth((since - d * 1.2) / 7);
					facing = angLerp(moving ? facing : r('h') * 6, toFocus, k);
					expression = k > 0.5 ? 'shocked' : 'neutral';
					if (k > 0.5) pose = mixPose(pose, POSES.shocked, 0.4);
				}
				if (mode === 'flee' || mode === 'run') expression = mode === 'flee' ? 'shocked' : 'happy';
				if (mode === 'chant' && !moving) {
					// everyone in time (a chant), fists pumping, facing the focus
					facing = toFocus;
					expression = 'angry';
					const beat = Math.max(0, Math.sin(frame * 0.42));
					pose = mixPose(POSES.point, POSES.cheer, 0.35 + 0.55 * beat);
				}
				if (mode === 'cheer' && !moving) {
					facing = toFocus;
					expression = 'happy';
					pose = POSES.cheer;
				}
				if (mode === 'gather' && !moving) {
					facing = toFocus;
					expression = 'happy';
					pose = mixPose(POSES.stand, POSES.cheer, 0.3 + 0.3 * Math.sin(frame * 0.2 + i));
				}
				if (mode === 'dogpile' && !moving) {
					// arrived: dive flat onto the pile (face down, arms out), each one a layer higher
					facing = toFocus + (r('dp') - 0.5) * 1.2;
					expression = 'happy';
					lie = smooth(since / 5);
					pose = mixPose(POSES.stand, POSES.cheer, lie);
				}
				// Variety (owner's review): each passer-by gets their own hair style and colour, facial hair, hat, glasses,
				// build and clothes from person(); a quarter wear office clothes. The hero and Chewbert are never in a crowd.
				const look = person(`${seed}-${i}`);
				const k = scale * (0.9 + r('sc') * 0.16);
				const y = p[1] + cheerBounce(mode, moving, frame, i) + pile * 0.32 * lie;
				return (
					<group key={i} position={[p[0], y, p[2]]} rotation={[0, facing, 0]}>
						<group position={[0, 0.25 * lie, 0]} rotation={[(Math.PI / 2) * 0.92 * lie, 0, 0]}>
							<Character {...look} position={[0, 0, 0]} facing={0} pose={pose} expression={expression} scale={k} outfit={r('o') > 0.75 ? 'businessperson' : 'generic'} blink={(frame + Math.floor(r('b') * 60)) % 80 < 3} />
						</group>
					</group>
				);
			})}
		</group>
	);
};

/** The crowd's positions at a frame (pure, so the smoke check can count overlaps). */
export const crowdAgents = (n: number, center: Vec3, area: [number, number], frame: number, events: CrowdEvent[], seed: string, avoid: Array<[Vec3, number]> = [], runDir: Vec3 = [1, 0, 0]): Agent[] => {
	const evs = [...events].sort((a, b) => a.at - b.at);
	const out: Agent[] = [];
	for (let i = 0; i < n; i++) {
		const r = (k: string) => random(`${seed}${i}${k}`);
		let home: Vec3 = [center[0] + (r('x') - 0.5) * area[0], center[1], center[2] + (r('z') - 0.5) * area[1]];
		home = pushOut(home, avoid, 0.3);
		let pos: Vec3 = home;
		let mode: CrowdMode = 'stroll';
		let focus: Vec3 = center;
		let speed = 1.3;
		let travelled = 0;
		let target: Vec3 = home;
		const react = r('r') * 8;
		const step = (from: Vec3, to: Vec3, frames: number, sp: number): [Vec3, number] => {
			const dx = to[0] - from[0];
			const dz = to[2] - from[2];
			const d = Math.hypot(dx, dz);
			const go = Math.min(d, (sp * Math.max(0, frames)) / FPS);
			return [d > 0 ? [from[0] + (dx / d) * go, from[1], from[2] + (dz / d) * go] : from, go];
		};
		const targetFor = (mo: CrowdMode, from: Vec3, f: Vec3): [Vec3, number] => {
			if (mo === 'stroll') {
				const dir = r('d') > 0.5 ? 1 : -1;
				return [[from[0] + dir * 14, from[1], from[2]], 1.1 + r('v') * 0.5];
			}
			if (mo === 'gather' || mo === 'chant' || mo === 'cheer') {
				const a = r('ga') * Math.PI * 2;
				const rad = 1.6 + r('gr') * 1.4;
				return [[f[0] + Math.sin(a) * rad, from[1], f[2] + Math.cos(a) * rad], 2.2];
			}
			if (mo === 'flee') {
				const dx = from[0] - f[0];
				const dz = from[2] - f[2];
				const d = Math.hypot(dx, dz) || 1;
				return [[from[0] + (dx / d) * 14, from[1], from[2] + (dz / d) * 14], 5 + r('fv') * 1.5];
			}
			if (mo === 'run') return [[from[0] + runDir[0] * 18, from[1], from[2] + runDir[2] * 18], 4.6 + r('rv') * 1.4];
			if (mo === 'dogpile') {
				// a tight heap on the focus: everyone lands within half a metre of it
				const a = r('pa') * Math.PI * 2;
				const rad = 0.15 + r('pr') * 0.45;
				return [[f[0] + Math.sin(a) * rad, from[1], f[2] + Math.cos(a) * rad], 4.8 + r('pv') * 1.2];
			}
			if (mo === 'part') return [[from[0], from[1], from[2] + (from[2] >= f[2] ? 1.6 : -1.6)], 2];
			return [from, 0];
		};
		let segStart = 0;
		[target, speed] = targetFor('stroll', home, center);
		for (const e of evs) {
			if (frame < e.at + react) break;
			let go: number;
			[pos, go] = step(pos, target, e.at + react - segStart, speed);
			travelled += go;
			mode = e.mode;
			focus = e.focus ?? center;
			segStart = e.at + react;
			[target, speed] = targetFor(mode, pos, focus);
		}
		const since = frame - segStart;
		const [p, go] = step(pos, target, since, speed);
		travelled += go;
		const moving = speed > 0 && Math.hypot(target[0] - p[0], target[2] - p[2]) > 0.02;
		out.push({p, mode, moving, run: mode === 'flee' || mode === 'run' || mode === 'dogpile', travelled, since, focus, target, i, pile: 0});
	}
	// spacing: push people apart (a few relaxation passes), then out of the keep-out circles; a dogpile stacks instead
	for (let pass = 0; pass < 4; pass++) {
		for (let a = 0; a < out.length; a++) {
			for (let b = a + 1; b < out.length; b++) {
				const A = out[a]!;
				const Bb = out[b]!;
				if (A.mode === 'dogpile' && Bb.mode === 'dogpile' && !A.moving && !Bb.moving) continue;
				const dx = Bb.p[0] - A.p[0];
				const dz = Bb.p[2] - A.p[2];
				const d = Math.hypot(dx, dz);
				if (d >= CROWD_GAP) continue;
				const ux = d > 1e-4 ? dx / d : Math.cos(a * 2.4 + b);
				const uz = d > 1e-4 ? dz / d : Math.sin(a * 2.4 + b);
				const push = (CROWD_GAP - d) / 2;
				A.p = [A.p[0] - ux * push, A.p[1], A.p[2] - uz * push];
				Bb.p = [Bb.p[0] + ux * push, Bb.p[1], Bb.p[2] + uz * push];
			}
		}
		for (const ag of out) if (!(ag.mode === 'dogpile' && !ag.moving)) ag.p = pushOut(ag.p, avoid, 0.3);
	}
	let layer = 0;
	for (const ag of out) if (ag.mode === 'dogpile' && !ag.moving) ag.pile = layer++ % 4;
	return out;
};
/** Moves a point out of every keep-out circle (centre, radius), plus a body radius. */
export const pushOut = (p: Vec3, avoid: Array<[Vec3, number]>, body = 0): Vec3 => {
	let q = p;
	for (let k = 0; k < 3; k++) {
		for (const [c, rad] of avoid) {
			const dx = q[0] - c[0];
			const dz = q[2] - c[2];
			const d = Math.hypot(dx, dz);
			const need = rad + body;
			if (d >= need) continue;
			const ux = d > 1e-4 ? dx / d : 0;
			const uz = d > 1e-4 ? dz / d : 1;
			q = [c[0] + ux * need, q[1], c[2] + uz * need];
		}
	}
	return q;
};

/* ───────── 25. Chewbert moves ───────── */
export type GoatMotion = {position: Vec3; facing: number; walk: number; headTilt: number; headTurn: number; lunge: number; low: number};
/** Chewbert trotting (or sneaking, head low and slow) along a path. */
export const goatTrot = (pts: Vec3[], frame: number, start: number, o: {speed?: number; sneak?: boolean} = {}): GoatMotion & {done: boolean; s: number} => {
	const sneak = o.sneak ?? false;
	const m = walkPath(pts, frame, start, {speed: o.speed ?? (sneak ? 0.7 : 2.4), ramp: 0.3});
	const moving = frame > start && !m.done;
	const bob = moving ? Math.abs(Math.sin(m.s * (sneak ? 3 : 5))) * (sneak ? 0.01 : 0.05) : 0;
	return {position: [m.position[0], m.position[1] + bob, m.position[2]], facing: m.facing, walk: m.s * (sneak ? 6 : 9), headTilt: sneak ? 0.45 : 0, headTurn: sneak ? Math.sin(frame * 0.12) * 0.4 : 0, lunge: 0, low: sneak ? 0.12 : 0, done: m.done, s: m.s};
};
/** Head-butt at `at`: rear back, lunge forward 0.5 m, recoil. Add to a GoatMotion. */
export const headbutt = (frame: number, at: number): {lunge: number; headTilt: number; hit: boolean} => {
	const u = frame - at;
	if (u < -8 || u > 20) return {lunge: 0, headTilt: 0, hit: false};
	if (u < 0) return {lunge: -0.15 * smooth((u + 8) / 8), headTilt: -0.3 * smooth((u + 8) / 8), hit: false};
	if (u < 3) return {lunge: lerp(-0.15, 0.5, u / 3), headTilt: lerp(-0.3, 0.5, u / 3), hit: u >= 2};
	return {lunge: 0.5 * Math.exp(-(u - 3) / 6), headTilt: 0.5 * Math.exp(-(u - 3) / 5), hit: false};
};
/** Draw Chewbert from a GoatMotion (the same Chewbert as every episode). */
export const ChewbertActor: React.FC<{m: GoatMotion; frame: number; face?: GoatFace; chewing?: boolean; scale?: number; mouth?: React.ReactNode}> = ({m, frame, face, chewing = true, scale = 1, mouth}) => (
	<group userData={{keepInView: true}} position={m.position} rotation={[0, m.facing, 0]} scale={scale}>
		<group position={[0, -m.low, m.lunge]} scale={[1, 1 - m.low, 1]}>
			<Chewbert frame={frame} face={face} chewing={chewing} walk={m.walk} headTilt={m.headTilt} headTurn={m.headTurn} mouth={mouth} />
		</group>
	</group>
);
export const goatStill = (position: Vec3, facing = 0): GoatMotion => ({position, facing, walk: 0, headTilt: 0, headTurn: 0, lunge: 0, low: 0});

/* ───────── 26. lip sync ───────── */
/**
 * Mouth openness 0..1 from a word timeline: opens on each vowel group, closes on m/b/p, rests between words.
 * Drop-in for talkAt: <Character talk={lipSync(timeline, frame)} />.
 */
export const lipSync = (tl: {words: Array<{text: string; start: number; end: number}>}, frame: number): number => {
	const w = tl.words.find((x) => frame >= x.start && frame <= x.end);
	if (!w) return 0;
	const word = w.text.toLowerCase().replace(/[^a-z]/g, '') || 'a';
	const u = clamp01((frame - w.start) / Math.max(1, w.end - w.start));
	const idx = Math.min(word.length - 1, Math.floor(u * word.length));
	const ch = word[idx]!;
	if ('mbp'.includes(ch)) return 0.05;
	if ('aeiouy'.includes(ch)) return 'ao'.includes(ch) ? 0.95 : 'eiy'.includes(ch) ? 0.55 : 0.7;
	if ('fv'.includes(ch)) return 0.2;
	return 0.35 + 0.15 * Math.sin(frame * 1.7);
};

/* ───────── 27. idle life ───────── */
/** A living stand: breathing, weight shifts, glances around, an occasional phone check; plus a blink flag. */
export const idle = (frame: number, seed = 0, o: {phone?: boolean} = {}): {pose: Pose; blink: boolean} => {
	const s = seed * 1.37;
	const shift = Math.sin(frame * 0.035 + s);
	const glance = Math.sin(frame * 0.021 + s * 2) > 0.7 ? Math.sin(frame * 0.021 + s * 2) - 0.7 : 0;
	const breathe = Math.sin(frame * 0.12 + s) * 0.012;
	let pose: Pose = {
		...POSES.stand,
		lLeg: {fwd: shift > 0 ? 0.08 * shift : 0, bend: shift > 0 ? 0.12 * shift : 0},
		rLeg: {fwd: shift < 0 ? -0.08 * shift : 0, bend: shift < 0 ? -0.12 * shift : 0},
		spine: 0.02 + breathe,
		head: {turn: glance * 2.5 * (seed % 2 ? 1 : -1), tilt: breathe * 2},
		lift: breathe * 0.5,
	};
	const phoneOn = o.phone && Math.sin(frame * 0.017 + s) > 0.3;
	if (phoneOn) pose = {...pose, rArm: {fwd: 1.2, out: 0.15, bend: 1.6}, head: {turn: 0, tilt: 0.45}};
	return {pose, blink: (frame + Math.floor(seed * 17)) % 76 < 3};
};
