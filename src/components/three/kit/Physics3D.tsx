/**
 * Cheap deterministic physics for kit scenes (pure functions of the frame, so renders stay repeatable across tabs).
 * Real gravity in metres, bounces with energy loss, ground friction, air drag, tumbling spin, landing squash.
 *
 *   const s = fly([0,1,0], [3,6,0], frame, at);                 // thrown object: s.p position, s.r rotation
 *   <group position={s.p} rotation={s.r} scale={squash(s.sinceHit)}>…</group>
 *   {burst(center, 20, frame, at).map((b,i) => <group key={i} position={b.p} rotation={b.r}>…</group>)}
 *   <MoneyBurst center={[0,1,0]} frame={frame} at={cue} />      // bills flutter, coins bounce
 *   const car = launch(carStart, frame, at, {up: 9, forward: 6}); // ramp launch with tumble
 */
import React from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';

const FPS = 30;
const G = 9.8;

export type BodyOpts = {
	/** Floor height the body bounces on. */
	ground?: number;
	/** 0..1 energy kept on each bounce (0 = thud, 0.6 = rubber ball). */
	bounce?: number;
	/** 0..1 horizontal speed kept per bounce / per frame on the ground. */
	friction?: number;
	/** Air drag per second (0 = cannonball, 2 = paper). */
	drag?: number;
	/** Tumble speed in rad/s per axis. */
	spin?: Vec3;
	/** Half-height above its origin, so it rests on the floor. */
	radius?: number;
	/** Gravity multiplier (0.15 for floaty paper, 0 for space). */
	gravity?: number;
};
export type BodyState = {p: Vec3; r: Vec3; v: Vec3; landed: boolean; sinceHit: number; hits: number};

/** Simulate a body for `frames` frames (fractional ok) from p0 with velocity v0 (m/s). */
export const sim = (p0: Vec3, v0: Vec3, frames: number, o: BodyOpts = {}): BodyState => {
	const {ground = 0, bounce = 0.35, friction = 0.8, drag = 0, spin = [0, 0, 0], radius = 0, gravity = 1} = o;
	const p: Vec3 = [...p0];
	const v: Vec3 = [...v0];
	const r: Vec3 = [0, 0, 0];
	let spinK = 1;
	let landed = false;
	let lastHit = -999;
	let hits = 0;
	const n = Math.max(0, frames);
	const steps = Math.ceil(n * 2);
	const dt = steps ? n / steps / FPS : 0;
	for (let i = 0; i < steps; i++) {
		if (!landed) {
			const d = Math.exp(-drag * dt);
			v[0] *= d;
			v[2] *= d;
			v[1] = v[1] * d - G * gravity * dt;
			p[0] += v[0] * dt;
			p[1] += v[1] * dt;
			p[2] += v[2] * dt;
			const floor = ground + radius;
			if (p[1] <= floor && v[1] < 0) {
				p[1] = floor;
				hits++;
				lastHit = (i + 1) / 2;
				if (-v[1] * bounce < 0.6) {
					landed = true;
					v[1] = 0;
				} else v[1] = -v[1] * bounce;
				v[0] *= friction;
				v[2] *= friction;
				spinK *= 0.5;
			}
		} else {
			const f = Math.pow(friction, dt * 10);
			v[0] *= f;
			v[2] *= f;
			p[0] += v[0] * dt;
			p[2] += v[2] * dt;
			spinK *= Math.pow(0.2, dt);
		}
		r[0] += spin[0] * spinK * dt;
		r[1] += spin[1] * spinK * dt;
		r[2] += spin[2] * spinK * dt;
	}
	return {p, r, v, landed, sinceHit: lastHit < -100 ? 999 : n - lastHit, hits};
};

/** A body released at frame `at` (before that it sits at p0). */
export const fly = (p0: Vec3, v0: Vec3, frame: number, at: number, o: BodyOpts = {}): BodyState =>
	frame < at ? {p: p0, r: [0, 0, 0], v: v0, landed: false, sinceHit: 999, hits: 0} : sim(p0, v0, frame - at, o);

/** Ramp/bump launch: thrown up and forward along `heading` (radians, 0 = +x) with a tumble. */
export const launch = (p0: Vec3, frame: number, at: number, o: BodyOpts & {up?: number; forward?: number; heading?: number} = {}) => {
	const {up = 8, forward = 6, heading = 0, spin = [0, 0, -2.2]} = o;
	return fly(p0, [Math.cos(heading) * forward, up, -Math.sin(heading) * forward], frame, at, {bounce: 0.25, friction: 0.6, spin, ...o});
};

/** Squash & stretch scale for a landing `sinceHit` frames ago (1 = rest). */
export const squash = (sinceHit: number, amount = 0.35): Vec3 => {
	if (sinceHit > 10 || sinceHit < 0) return [1, 1, 1];
	const k = Math.exp(-sinceHit / 3) * Math.cos(sinceHit * 0.9) * amount;
	return [1 + k * 0.6, 1 - k, 1 + k * 0.6];
};

export type BurstOpts = BodyOpts & {speed?: number; up?: number; seed?: string; cone?: number};
/** n pieces exploding from `center` at frame `at`: deterministic random directions, bounces, tumbling. */
export const burst = (center: Vec3, n: number, frame: number, at: number, o: BurstOpts = {}): BodyState[] => {
	const {speed = 5, up = 5, seed = 'b', cone = 1, ...body} = o;
	return Array.from({length: n}, (_, i) => {
		const a = random(`${seed}a${i}`) * Math.PI * 2;
		const s = speed * (0.4 + random(`${seed}s${i}`) * 0.8) * cone;
		const vy = up * (0.6 + random(`${seed}u${i}`) * 0.8);
		const sp: Vec3 = [(random(`${seed}x${i}`) - 0.5) * 14, (random(`${seed}y${i}`) - 0.5) * 14, (random(`${seed}z${i}`) - 0.5) * 14];
		return fly(center, [Math.cos(a) * s, vy, Math.sin(a) * s], frame, at, {spin: sp, ...body});
	});
};

/** Paper flutter: sideways sway added to a slow-falling body (use with drag ~2.5, gravity ~0.35). */
export const flutter = (s: BodyState, i: number, frame: number): Vec3 => (s.landed ? s.p : [s.p[0] + Math.sin(frame * 0.25 + i) * 0.25, s.p[1], s.p[2] + Math.cos(frame * 0.21 + i * 1.3) * 0.2]);

const BILL = new THREE.MeshStandardMaterial({color: '#7FC46A', roughness: 0.8, side: THREE.DoubleSide});
const BILL_MARK = new THREE.MeshStandardMaterial({color: '#4E8C3E', roughness: 0.8, side: THREE.DoubleSide});
const COIN = new THREE.MeshStandardMaterial({color: '#E7C14A', metalness: 0.9, roughness: 0.25});
const billGeo = new THREE.PlaneGeometry(0.32, 0.15);
const markGeo = new THREE.PlaneGeometry(0.1, 0.1);
const coinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.015, 14);

/** Cash explosion: bills flutter down, coins bounce and roll. Drop-in for crashes, launches, "money everywhere". */
export const MoneyBurst: React.FC<{center: Vec3; frame: number; at: number; bills?: number; coins?: number; power?: number; ground?: number; seed?: string; scale?: number}> = ({center, frame, at, bills = 30, coins = 14, power = 1, ground = 0, seed = 'm', scale = 1}) => {
	if (frame < at) return null;
	const b = burst(center, bills, frame, at, {speed: 4 * power, up: 6 * power, drag: 2.6, gravity: 0.35, bounce: 0, friction: 0.3, ground, seed: seed + 'b'});
	const c = burst(center, coins, frame, at, {speed: 3.5 * power, up: 5 * power, bounce: 0.45, friction: 0.7, ground, radius: 0.06, seed: seed + 'c'});
	return (
		<group>
			{b.map((s, i) => (
				<group key={`b${i}`} position={flutter(s, i, frame)} rotation={s.landed ? [-Math.PI / 2, 0, s.r[2]] : s.r} scale={scale}>
					<mesh geometry={billGeo} material={BILL} />
					<mesh geometry={markGeo} material={BILL_MARK} position={[0, 0, 0.002]} />
				</group>
			))}
			{c.map((s, i) => (
				<mesh key={`c${i}`} geometry={coinGeo} material={COIN} position={s.p} rotation={s.landed ? [0, 0, 0] : s.r} scale={scale} />
			))}
		</group>
	);
};

/** Generic debris: renders `piece(i)` for n bursting pieces (bricks, glass, popcorn, furniture bits). */
export const Debris: React.FC<{center: Vec3; n: number; frame: number; at: number; opts?: BurstOpts; piece: (i: number) => React.ReactNode}> = ({center, n, frame, at, opts, piece}) => {
	if (frame < at) return null;
	return <group>{burst(center, n, frame, at, opts).map((s, i) => <group key={i} position={s.p} rotation={s.r} scale={squash(s.sinceHit, 0.2)}>{piece(i)}</group>)}</group>;
};
