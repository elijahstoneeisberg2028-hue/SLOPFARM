/**
 * Character motion: walking/running along a path with planted feet (stride matched to speed, no sliding),
 * stumbling + face-plants, ragdoll tumbles when launched (uses kit/Physics3D), and getting back up.
 * Pure functions of the frame. Render with <Actor m={motion} {...HERO} expression=… />.
 *
 *   const m = walkPath([[0,0,0],[4,0,0],[4,0,3]], frame, startFrame, {speed: 1.4});
 *   const m = fallDown(YOU, facing, frame, at, {getUp: 20});
 *   const m = tumble(YOU, [3, 7, 0], frame, at);           // launched: spins in the air, lands flat, bounces
 *   <Actor {...HERO} m={m} expression="shocked" />
 */
import React from 'react';
import {Character, POSES, mixPose, runPose, walkPose, type CharacterProps, type Pose} from './Characters3D';
import {fly, squash as squashAt, type BodyOpts} from './Physics3D';
import type {Vec3} from './materials';

const FPS = 30;
const HALF_PI = Math.PI / 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
	const t = clamp01(x);
	return t * t * (3 - 2 * t);
};
const angLerp = (a: number, b: number, k: number) => {
	let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
	if (d < -Math.PI) d += Math.PI * 2;
	return a + d * k;
};
/** Facing angle for a ground direction (characters face +z at facing 0). */
export const headingOf = (dx: number, dz: number) => Math.atan2(dx, dz);

export type Motion = {position: Vec3; facing: number; pose: Pose; rot?: Vec3; pivot?: number; squash?: number};

/** A Character driven by a Motion: outer group = feet position + heading, inner group = body rotation about `pivot` height. */
export const Actor: React.FC<Omit<CharacterProps, 'position' | 'facing' | 'pose'> & {m: Motion}> = ({m, ...c}) => {
	const pv = m.pivot ?? 0;
	return (
		<group position={m.position} rotation={[0, m.facing, 0]}>
			<group position={[0, pv, 0]} rotation={m.rot ?? [0, 0, 0]}>
				<group position={[0, -pv, 0]}>
					<Character {...c} position={[0, 0, 0]} facing={0} pose={m.pose} squash={m.squash ?? c.squash} />
				</group>
			</group>
		</group>
	);
};

const STRIDE_WALK = 1.4; // metres per full walk cycle (two steps)
const STRIDE_RUN = 2.4;

/**
 * Walk (or run) along a polyline starting at frame `start`. Eases in over `ramp` s and to a stop at the end;
 * the leg cycle advances with distance travelled so feet don't skate; turns are smoothed near corners.
 */
export const walkPath = (pts: Vec3[], frame: number, start: number, o: {speed?: number; run?: boolean; ramp?: number} = {}): Motion & {done: boolean; s: number; length: number} => {
	const {run = false, ramp = 0.3} = o;
	const speed = o.speed ?? (run ? 5 : 1.4);
	const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[2] - pts[i]![2]));
	const L = seg.reduce((a, b) => a + b, 0);
	const t = Math.max(0, frame - start) / FPS;
	let s = t < ramp ? (speed * t * t) / (2 * ramp) : speed * (t - ramp / 2);
	const stopD = speed * ramp * 0.5;
	if (s > L - stopD) s = L - stopD * Math.pow(Math.max(0, 1 - (s - (L - stopD)) / (stopD * 2)), 2);
	s = Math.min(L, Math.max(0, s));
	let i = 0;
	let acc = 0;
	while (i < seg.length - 1 && acc + seg[i]! < s) acc += seg[i++]!;
	const a = pts[i]!;
	const b = pts[i + 1] ?? a;
	const k = seg[i] ? (s - acc) / seg[i]! : 0;
	const position: Vec3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
	let facing = headingOf(b[0] - a[0], b[2] - a[2]);
	const c = pts[i + 2];
	const toCorner = (seg[i] ?? 0) - (s - acc);
	if (c && toCorner < 0.6) facing = angLerp(facing, headingOf(c[0] - b[0], c[2] - b[2]), smooth(1 - toCorner / 0.6) * 0.5);
	const moving = clamp01(t / ramp) * clamp01((L - s) / 0.25 + (L - s > 0.01 ? 0.3 : 0));
	const phase = (s / (run ? STRIDE_RUN : STRIDE_WALK)) * Math.PI * 2;
	const pose = mixPose(POSES.stand, run ? runPose(phase) : walkPose(phase), moving);
	return {position, facing, pose, done: s >= L - 0.001, s, length: L};
};

/**
 * Stumble and face-plant (or fall on your back with back: true) at frame `at`, then optionally get up `getUp`
 * frames after hitting the ground. Rotates about the feet, so the body lands ahead of where you stood.
 */
export const fallDown = (pos: Vec3, facing: number, frame: number, at: number, o: {back?: boolean; getUp?: number; stumble?: number; drop?: number} = {}): Motion & {down: boolean} => {
	const {back = false, getUp, stumble = 5, drop = 9} = o;
	const u = frame - at;
	const dir = back ? -1 : 1;
	if (u < 0) return {position: pos, facing, pose: POSES.stand, down: false};
	const hit = stumble + drop;
	let pitch: number;
	let pose: Pose;
	let sq = 0;
	if (u < stumble) {
		pitch = 0.22 * smooth(u / stumble);
		pose = mixPose(POSES.stand, POSES.panic, u / stumble);
	} else if (u < hit) {
		const k = (u - stumble) / drop;
		pitch = 0.22 + (HALF_PI - 0.22) * k * k;
		pose = POSES.panic;
	} else {
		const v = u - hit;
		pitch = HALF_PI + Math.sin(v * 1.3) * Math.exp(-v / 2.5) * 0.12;
		pose = mixPose(POSES.panic, POSES.cheer, 0.4);
		sq = squashAt(v, 0.25)[1] - 1;
		if (getUp !== undefined && v > getUp) {
			const g = smooth((v - getUp) / 14);
			pitch = HALF_PI * (1 - g);
			pose = mixPose(POSES.sit, POSES.stand, g);
			sq = 0;
		}
	}
	return {position: pos, facing, pose, rot: [pitch * dir, 0, 0], pivot: 0, squash: sq, down: u >= hit};
};

/**
 * Ragdoll tumble: launched from feet position `p0` with velocity `v0` (m/s) at frame `at`; spins in the air with
 * flailing limbs, lands flat (front or back, whichever is nearer), bounces and settles. Optional `getUp` frames
 * after landing.
 */
export const tumble = (p0: Vec3, v0: Vec3, frame: number, at: number, o: BodyOpts & {facing?: number; getUp?: number} = {}): Motion & {landed: boolean; airborne: boolean} => {
	const {facing = headingOf(v0[0], v0[2]), getUp, ...body} = o;
	const PIV = 0.9;
	const s = fly([p0[0], p0[1] + PIV, p0[2]], v0, frame, at, {radius: 0.18, bounce: 0.3, friction: 0.5, spin: [7, 0, 2.5], ...body});
	const airborne = frame >= at && s.hits === 0;
	const flail = Math.sin(frame * 1.7);
	let pose: Pose = frame < at ? POSES.stand : mixPose(POSES.panic, POSES.cheer, 0.5 + 0.5 * flail);
	let rot: Vec3 = [s.r[0], 0, s.r[2]];
	let y = s.p[1] - PIV;
	if (s.hits > 0) {
		const flat = Math.round((s.r[0] - HALF_PI) / Math.PI) * Math.PI + HALF_PI;
		const k = smooth(Math.min(s.sinceHit, s.landed ? 99 : s.sinceHit) / 5);
		rot = [s.r[0] + (flat - s.r[0]) * (s.landed ? 1 : k), 0, s.r[2] * (1 - (s.landed ? 1 : k))];
		if (s.landed) pose = mixPose(POSES.panic, POSES.cheer, 0.4);
		if (s.landed && getUp !== undefined && s.sinceHit > getUp) {
			const g = smooth((s.sinceHit - getUp) / 14);
			const up = Math.round(rot[0] / (Math.PI * 2)) * Math.PI * 2;
			rot = [rot[0] + (up - rot[0]) * g, 0, 0];
			y = y * (1 - g) + (s.p[1] - 0.18) * g;
			pose = mixPose(POSES.sit, POSES.stand, g);
		}
	}
	return {position: [s.p[0], y, s.p[2]], facing, pose, rot, pivot: PIV, squash: s.hits > 0 ? squashAt(s.sinceHit, 0.2)[1] - 1 : 0, landed: s.landed, airborne};
};
