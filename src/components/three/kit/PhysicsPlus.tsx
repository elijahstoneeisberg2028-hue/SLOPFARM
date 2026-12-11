/**
 * PhysicsPlus: the retention physics pack on top of kit/Physics3D. Every function is a pure function of the frame
 * (same input, same picture), so renders repeat exactly and nothing needs to be "simulated ahead".
 *
 *   <ChainReaction items={…} frame={f} at={cue} />            dominoes / carts / cones knock each other over
 *   chainTimes(items, at)                                      the frame each piece gets hit (for sounds + camera)
 *   <Shatter center size frame at glass />                     glass / crates break into bouncing shards
 *   <PiggySmash center frame at />                             piggy bank shatters and coins spill out
 *   <BreakWall center frame at hit />                          bricks knocked out from an impact point
 *   <CoinPour from to frame at dur />                          a stream of coins builds a growing heap
 *   <CoinSpill center frame at />                              a heap that slumps and slides outward
 *   <TowerTopple base n frame at />                            a stack leans, breaks apart and falls
 *   pendulum(), <SwingingSign/>, <WreckingBall/>               ropes, chains and swinging things
 *   throwTo(from, to, frames, frame, at)                       a throw that always lands exactly on target
 *   <Splash/>, <Fountain/>, <Puddle/>                          water
 *   windAt(), <Flag/>, <BlowingLeaves/>, <UmbrellaFlip/>       wind
 *   <CrashCar/>                                                car drives in, crumples, hubcap rolls off, airbag
 *   hitPop(frame, at)                                          cartoon squash & stretch for any hit
 *   <PaperFall/>, <Confetti/>                                  paper that flutters like real paper
 *   rollCoin(), <RollingCoin/>                                 a coin rolls on its edge, wobbles and falls flat
 *   flyFixed()                                                 fixed-step body that stays smooth in slow motion
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {burst, fly, sim, squash, type BodyOpts, type BodyState, type BurstOpts} from './Physics3D';
import {CoinPile} from './Money3D';
import type {Vec3} from './materials';

const FPS = 30;
const G = 9.81;
const HALF_PI = Math.PI / 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (k: number) => {
	const t = clamp01(k);
	return t * t * (3 - 2 * t);
};

/* ───────── shared materials ───────── */
const mats = new Map<string, THREE.MeshStandardMaterial>();
export const pm = (c: string, rough = 0.7, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
	const k = `${c}|${rough}|${metal}|${JSON.stringify(extra)}`;
	let m = mats.get(k);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness: rough, metalness: metal, ...extra});
		mats.set(k, m);
	}
	return m;
};
const GLASS = pm('#BFE3F2', 0.05, 0.1, {transparent: true, opacity: 0.55});
const GOLD = pm('#E7C14A', 0.25, 0.9);
const WATER = pm('#6FB7E6', 0.05, 0, {transparent: true, opacity: 0.75});
const WHITE = pm('#FFFFFF', 0.6);
const shardGeo = new THREE.TetrahedronGeometry(1, 0);
const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
const dropGeo = new THREE.SphereGeometry(1, 8, 6);
const coinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.015, 16);

/* ───────── 18. fixed-step body (slow-motion safe) ───────── */
/** Like fly(), but steps at exactly 1/60 s and blends between steps, so fractional (slow-motion) frames never jitter. */
export const flyFixed = (p0: Vec3, v0: Vec3, frame: number, at: number, o: BodyOpts = {}): BodyState => {
	if (frame < at) return fly(p0, v0, frame, at, o);
	const u = (frame - at) * 2;
	const k0 = Math.floor(u);
	const a = sim(p0, v0, k0 / 2, o);
	const f = u - k0;
	if (f < 1e-6) return a;
	const b = sim(p0, v0, (k0 + 1) / 2, o);
	const l = (x: number, y: number) => x + (y - x) * f;
	return {...b, p: [l(a.p[0], b.p[0]), l(a.p[1], b.p[1]), l(a.p[2], b.p[2])], r: [l(a.r[0], b.r[0]), l(a.r[1], b.r[1]), l(a.r[2], b.r[2])]};
};

/* ───────── 15. squash & stretch for any hit ───────── */
/** Cartoon pop scale `frame - at` frames after a hit (1 = rest). Spread into a group's scale. */
export const hitPop = (frame: number, at: number, amount = 0.3): Vec3 => squash(frame - at, amount);

/* ───────── 1. chain reactions ───────── */
export type ChainItem = {
	/** Base centre of the piece on the ground. */
	p: Vec3;
	/** Height and depth (along the fall direction) in metres. */
	h: number;
	d?: number;
	/** What to draw, built standing on y = 0 and centred on x/z. Defaults to a domino. */
	node?: React.ReactNode;
};
const tipAngle = (u: number, T: number) => {
	if (u <= 0) return 0;
	if (u < T) return HALF_PI * (u / T) * (u / T);
	const v = u - T;
	return HALF_PI - Math.abs(Math.sin(v * 0.9)) * Math.exp(-v / 3) * 0.18;
};
/** The frame each piece is hit (piece 0 is pushed at `at`). Use these for sound effects and camera shakes. */
export const chainTimes = (items: ChainItem[], at: number, tip = 14): number[] => {
	const t = [at];
	for (let i = 1; i < items.length; i++) {
		const a = items[i - 1]!;
		const b = items[i]!;
		const gap = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) - ((a.d ?? 0.12) + (b.d ?? 0.12)) / 2;
		const reach = Math.asin(Math.min(1, Math.max(0.05, gap / a.h)));
		t.push(t[i - 1]! + tip * Math.sqrt(reach / HALF_PI) * (a.h < 0.6 ? 0.8 : 1));
	}
	return t;
};
const heading = (a: Vec3, b: Vec3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
/** Pieces that knock each other over in order: dominoes, cones, bins, shopping carts. Pivots on each base edge. */
export const ChainReaction: React.FC<{items: ChainItem[]; frame: number; at: number; tip?: number; color?: string}> = ({items, frame, at, tip = 14, color = '#F4F1EA'}) => {
	const times = chainTimes(items, at, tip);
	return (
		<group>
			{items.map((it, i) => {
				const nb = items[i + 1] ?? items[i - 1];
				let hd = nb ? heading(it.p, nb.p) : 0;
				if (!items[i + 1] && items[i - 1]) hd = heading(items[i - 1]!.p, it.p);
				const d = it.d ?? 0.12;
				const ang = tipAngle(frame - times[i]!, tip * (it.h < 0.6 ? 0.8 : 1));
				return (
					<group key={i} position={[it.p[0] + Math.sin(hd) * d * 0.5, it.p[1], it.p[2] + Math.cos(hd) * d * 0.5]} rotation={[0, hd, 0]}>
						<group rotation={[ang, 0, 0]}>
							<group position={[0, 0, -d * 0.5]}>
								{it.node ?? (
									<mesh position={[0, it.h / 2, 0]} scale={[it.h * 0.5, it.h, d]} geometry={cubeGeo} material={pm(color, 0.4)} castShadow receiveShadow />
								)}
							</group>
						</group>
					</group>
				);
			})}
		</group>
	);
};
/** A line (or curve) of dominoes from a to b, optionally bending through `via`. */
export const dominoLine = (a: Vec3, b: Vec3, n: number, h = 0.5, via?: Vec3): ChainItem[] =>
	Array.from({length: n}, (_, i) => {
		const t = n === 1 ? 0 : i / (n - 1);
		if (!via) return {p: [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t], h, d: h * 0.18};
		const u = 1 - t;
		return {p: [u * u * a[0] + 2 * u * t * via[0] + t * t * b[0], a[1], u * u * a[2] + 2 * u * t * via[2] + t * t * b[2]], h, d: h * 0.18};
	});

/* ───────── 2. breaking ───────── */
/** Breaks `whole` (drawn until `at`) into shards that burst out, bounce and settle. glass = clear shards. */
export const Shatter: React.FC<{center: Vec3; size?: number; frame: number; at: number; whole?: React.ReactNode; glass?: boolean; color?: string; n?: number; power?: number; ground?: number; seed?: string}> = ({center, size = 0.5, frame, at, whole, glass = false, color = '#B07A4A', n = 26, power = 1, ground = 0, seed = 'sh'}) => {
	if (frame < at) return <group position={center}>{whole}</group>;
	const pieces = burst(center, n, frame, at, {speed: 3.2 * power, up: 3.6 * power, bounce: 0.3, friction: 0.55, radius: 0.02, ground, seed});
	const mat = glass ? GLASS : pm(color, 0.75);
	return (
		<group>
			{pieces.map((s, i) => {
				const sc = size * (0.12 + random(`${seed}k${i}`) * 0.16);
				return <mesh key={i} position={s.p} rotation={s.r} scale={[sc, sc * (glass ? 0.25 : 0.7), sc * 0.8]} geometry={shardGeo} material={mat} castShadow />;
			})}
			<Puff center={center} frame={frame} at={at} size={size} />
		</group>
	);
};
/** Soft dust puff (white spheres that grow and fade). */
export const Puff: React.FC<{center: Vec3; frame: number; at: number; size?: number; color?: string}> = ({center, frame, at, size = 0.5, color = '#EDE7DA'}) => {
	const u = frame - at;
	if (u < 0 || u > 22) return null;
	const k = u / 22;
	const m = pm(color, 1, 0, {transparent: true, opacity: 1});
	m.opacity = 0.6 * (1 - k);
	return (
		<group position={center}>
			{[0, 1, 2, 3, 4, 5].map((i) => {
				const a = (i / 6) * Math.PI * 2;
				const r = size * (0.3 + k * 0.9);
				return <mesh key={i} position={[Math.cos(a) * r, k * size * 0.5, Math.sin(a) * r]} scale={size * (0.2 + k * 0.35)} geometry={dropGeo} material={m} />;
			})}
		</group>
	);
};
/** A simple pink piggy bank (front = +Z), about 0.35 m tall. */
export const PiggyBank: React.FC<{scale?: number}> = ({scale = 1}) => {
	const pink = pm('#F4A6B8', 0.45);
	return (
		<group scale={scale}>
			<mesh position={[0, 0.2, 0]} scale={[0.2, 0.17, 0.26]} geometry={dropGeo} material={pink} castShadow />
			<mesh position={[0, 0.22, 0.26]} rotation={[HALF_PI, 0, 0]} material={pink} castShadow>
				<cylinderGeometry args={[0.06, 0.07, 0.06, 14]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * 0.09, 0.36, 0.12]} rotation={[0.3, 0, s * 0.4]} material={pink} castShadow>
					<coneGeometry args={[0.04, 0.08, 4]} />
				</mesh>
			))}
			{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * 0.1, 0.05, sz * 0.13]} material={pink} castShadow><cylinderGeometry args={[0.035, 0.035, 0.1, 8]} /></mesh>))}
			<mesh position={[0, 0.37, 0]} scale={[0.08, 0.008, 0.012]} geometry={cubeGeo} material={pm('#2A2A2A', 0.8)} />
			{[-1, 1].map((s) => <mesh key={`e${s}`} position={[s * 0.07, 0.27, 0.22]} scale={0.018} geometry={dropGeo} material={pm('#1A1A1A', 0.3)} />)}
		</group>
	);
};
/** Piggy bank smashes: pink shards plus a spill of coins. */
export const PiggySmash: React.FC<{center: Vec3; frame: number; at: number; coins?: number; ground?: number}> = ({center, frame, at, coins = 30, ground = 0}) => (
	<group>
		<Shatter center={center} size={0.6} frame={frame} at={at} whole={<PiggyBank />} color="#F4A6B8" n={22} ground={ground} seed="pig" />
		{frame >= at
			? burst([center[0], center[1] + 0.2, center[2]], coins, frame, at, {speed: 2.6, up: 3.2, bounce: 0.45, friction: 0.7, radius: 0.008, ground, seed: 'pigc'}).map((s, i) => (
					<mesh key={i} position={s.p} rotation={s.landed ? [0, 0, 0] : s.r} geometry={coinGeo} material={GOLD} castShadow />
				))
			: null}
	</group>
);
/** A brick wall (width × height, facing +Z) that gets bricks knocked out around `hit` at frame `at`. */
export const BreakWall: React.FC<{center: Vec3; w?: number; h?: number; frame: number; at: number; hit?: Vec3; radius?: number; power?: number; color?: string; facing?: number}> = ({center, w = 3, h = 2, frame, at, hit, radius = 1, power = 1, color = '#B5543C', facing = 0}) => {
	const bw = 0.4;
	const bh = 0.2;
	const rows = Math.round(h / bh);
	const cols = Math.round(w / bw);
	const hp: Vec3 = hit ?? [0, h * 0.5, 0];
	const mat = pm(color, 0.85);
	const mortar = pm('#D8D0C2', 0.95);
	return (
		<group position={center} rotation={[0, facing, 0]}>
			<mesh position={[0, h / 2, -0.06]} scale={[w, h, 0.02]} geometry={cubeGeo} material={mortar} receiveShadow />
			{Array.from({length: rows}).flatMap((_, r) =>
				Array.from({length: cols}).map((__, c) => {
					const x = -w / 2 + bw / 2 + c * bw + (r % 2 ? bw / 2 : 0) - (r % 2 && c === cols - 1 ? bw / 2 : 0);
					const y = bh / 2 + r * bh;
					const dx = x - hp[0];
					const dy = y - hp[1];
					const dist = Math.hypot(dx, dy);
					const key = `${r}-${c}`;
					if (dist > radius || frame < at) return <mesh key={key} position={[x, y, 0]} scale={[bw - 0.015, bh - 0.015, 0.2]} geometry={cubeGeo} material={mat} castShadow receiveShadow />;
					const f = (1 - dist / radius) * power;
					const delay = Math.round((dist / radius) * 3);
					const s = fly([x, y, 0], [dx * 2 * f + (random(`bw${key}x`) - 0.5), dy * 2 * f + 1.5 * f, -(5 + random(`bw${key}z`) * 3) * f], frame, at + delay, {bounce: 0.25, friction: 0.5, radius: 0.1, ground: -center[1], spin: [random(`bw${key}a`) * 8 - 4, random(`bw${key}b`) * 8 - 4, 0]});
					return <mesh key={key} position={s.p} rotation={s.r} scale={[bw - 0.015, bh - 0.015, 0.2]} geometry={cubeGeo} material={mat} castShadow />;
				}),
			)}
		</group>
	);
};

/* ───────── 11. throws that land on target ───────── */
/** Position of an object thrown from `from` that lands exactly on `to` after `frames` frames, then settles. */
export const throwTo = (from: Vec3, to: Vec3, frames: number, frame: number, at: number, spin: Vec3 = [6, 0, 3]): {p: Vec3; r: Vec3; landed: boolean; sinceHit: number} => {
	const u = frame - at;
	if (u <= 0) return {p: from, r: [0, 0, 0], landed: false, sinceHit: 999};
	const T = frames / FPS;
	const t = Math.min(u, frames) / FPS;
	const vy = (to[1] - from[1] + 0.5 * G * T * T) / T;
	const p: Vec3 = [from[0] + ((to[0] - from[0]) * t) / T, from[1] + vy * t - 0.5 * G * t * t, from[2] + ((to[2] - from[2]) * t) / T];
	const r: Vec3 = [spin[0] * t, spin[1] * t, spin[2] * t];
	return {p, r: u >= frames ? [Math.round(r[0] / Math.PI) * Math.PI, r[1], Math.round(r[2] / Math.PI) * Math.PI] : r, landed: u >= frames, sinceHit: u >= frames ? u - frames : 999};
};

/* ───────── 3. money piles that pour and spill ───────── */
/** A stream of coins from `from` lands on a heap at `to` that grows from 0 to full over `dur` frames. */
export const CoinPour: React.FC<{from: Vec3; to: Vec3; frame: number; at: number; dur?: number; rate?: number; radius?: number; height?: number; flight?: number}> = ({from, to, frame, at, dur = 60, rate = 2, radius = 0.6, height = 0.45, flight = 12}) => {
	if (frame < at) return null;
	const level = clamp01((frame - at - flight) / dur);
	const total = Math.floor(dur * rate);
	const coins: React.ReactNode[] = [];
	const first = Math.max(0, Math.floor((frame - at - flight) * rate));
	const last = Math.min(total, Math.floor((frame - at) * rate));
	for (let i = first; i <= last; i++) {
		const born = at + i / rate;
		const lvl = clamp01((born - at) / dur);
		const land: Vec3 = [to[0] + (random(`cp${i}x`) - 0.5) * radius * 0.6, to[1] + height * Math.sqrt(lvl), to[2] + (random(`cp${i}z`) - 0.5) * radius * 0.6];
		const s = throwTo([from[0] + (random(`cp${i}a`) - 0.5) * 0.1, from[1], from[2]], land, flight, frame, born, [9, 0, 5]);
		if (!s.landed) coins.push(<mesh key={i} position={s.p} rotation={s.r} geometry={coinGeo} material={GOLD} castShadow />);
	}
	return (
		<group>
			{level > 0 ? (
				<group position={to}>
					<CoinPile level={level} radius={radius} height={height} />
				</group>
			) : null}
			{coins}
		</group>
	);
};
/** A coin heap that slumps at `at`: coins slide outward low and fast, the heap sinks. */
export const CoinSpill: React.FC<{center: Vec3; frame: number; at: number; radius?: number; height?: number; n?: number}> = ({center, frame, at, radius = 0.6, height = 0.45, n = 60}) => {
	const k = clamp01((frame - at) / 24);
	return (
		<group>
			<group position={center}>
				<CoinPile level={1 - 0.65 * smooth(k)} radius={radius * (1 + 0.5 * smooth(k))} height={height} />
			</group>
			{frame >= at
				? burst([center[0], center[1] + height * 0.5, center[2]], n, frame, at, {speed: 3.4, up: 0.8, bounce: 0.2, friction: 0.82, radius: 0.008, ground: center[1], seed: 'spill', cone: 1}).map((s, i) => (
						<mesh key={i} position={s.p} rotation={s.landed ? [0, 0, 0] : s.r} geometry={coinGeo} material={GOLD} castShadow />
					))
				: null}
		</group>
	);
};

/* ───────── 9. stacking and toppling ───────── */
/** A stack of n boxes (each `size`) that leans from its base edge at `at`, breaks apart and falls. `dir` = fall heading. */
export const TowerTopple: React.FC<{base: Vec3; n?: number; size?: Vec3; frame: number; at: number; dir?: number; lean?: number; colors?: string[]; node?: (i: number) => React.ReactNode; ground?: number}> = ({base, n = 6, size = [0.5, 0.3, 0.5], frame, at, dir = 0, lean = 16, colors = ['#C9A26B', '#B88A55', '#D8B57E'], node, ground}) => {
	const u = frame - at;
	const maxA = 0.42;
	const a = u <= 0 ? 0 : maxA * Math.min(1, (u / lean) * (u / lean));
	const omega = (2 * maxA) / lean; // rad per frame at release
	const gnd = ground ?? base[1];
	return (
		<group position={base} rotation={[0, dir, 0]}>
			{Array.from({length: n}, (_, i) => {
				const y = (i + 0.5) * size[1];
				const sway = Math.sin(i * 1.7) * 0.03 * Math.min(1, Math.max(0, u) / lean);
				let p: Vec3 = [sway, y, Math.sin(a) * y];
				let r: Vec3 = [a, 0, 0];
				if (u > lean) {
					const v0: Vec3 = [(random(`tt${i}`) - 0.5) * 0.8, -Math.sin(maxA) * omega * y * FPS * 0.5, Math.cos(maxA) * omega * y * FPS];
					const s = fly([sway, Math.cos(maxA) * y, Math.sin(maxA) * y], v0, frame, at + lean, {radius: size[1] / 2, bounce: 0.2, friction: 0.55, ground: gnd - base[1], spin: [omega * FPS * (1 + i * 0.15), (random(`ts${i}`) - 0.5) * 3, (random(`tr${i}`) - 0.5) * 2]});
					p = s.p;
					r = s.landed ? [Math.round((maxA + s.r[0]) / HALF_PI) * HALF_PI, s.r[1], 0] : [maxA + s.r[0], s.r[1], s.r[2]];
				}
				return (
					<group key={i} position={p} rotation={r}>
						{node ? node(i) : <mesh scale={size} geometry={cubeGeo} material={pm(colors[i % colors.length]!, 0.8)} castShadow receiveShadow />}
					</group>
				);
			})}
		</group>
	);
};

/* ───────── 10. ropes, chains and swinging ───────── */
/** Damped pendulum angle (radians) `frame - at` frames after release from `angle0`. Length in metres sets the period. */
export const pendulum = (frame: number, at: number, angle0: number, length = 2, damping = 0.15): number => {
	const t = Math.max(0, frame - at) / FPS;
	return angle0 * Math.cos(Math.sqrt(G / length) * t) * Math.exp(-damping * t);
};
/** A sign on two short chains from a wall bracket, swinging after a bump at `at`. Faces +Z. */
export const SwingingSign: React.FC<{p: Vec3; text?: string; frame: number; at?: number; kick?: number; color?: string}> = ({p, text, frame, at = 0, kick = 0.5, color = '#3E7CB1'}) => {
	const a = pendulum(frame, at, kick, 0.5, 0.35) + Math.sin(frame * 0.07) * 0.03;
	const link = pm('#3A3D42', 0.4, 0.9);
	return (
		<group position={p}>
			<mesh position={[0, 0, -0.35]} scale={[0.05, 0.05, 0.75]} geometry={cubeGeo} material={link} />
			<group rotation={[a, 0, 0]}>
				{[-0.25, 0.25].map((x) => <mesh key={x} position={[x, -0.15, 0]} scale={[0.015, 0.3, 0.015]} geometry={cubeGeo} material={link} />)}
				<mesh position={[0, -0.5, 0]} scale={[0.7, 0.4, 0.04]} geometry={cubeGeo} material={pm(color, 0.6)} castShadow />
				{text ? <TextPlane p={[0, -0.5, 0.025]} w={0.62} h={0.3} text={text} /> : null}
			</group>
		</group>
	);
};
/** A crane wrecking ball on a chain, swinging from `angle0` at `at` around `pivot` in the plane of `dir`. */
export const WreckingBall: React.FC<{pivot: Vec3; length?: number; frame: number; at: number; angle0?: number; dir?: number; stopAt?: number}> = ({pivot, length = 5, frame, at, angle0 = 1.0, dir = 0, stopAt}) => {
	let a = frame < at ? angle0 : pendulum(frame, at, angle0, length, 0.1);
	if (stopAt !== undefined && frame >= stopAt) a = pendulum(stopAt, at, angle0, length, 0.1) * Math.exp(-(frame - stopAt) / 5) * Math.cos((frame - stopAt) * 0.6);
	const links = 14;
	const chain = pm('#3A3D42', 0.35, 0.9);
	return (
		<group position={pivot} rotation={[0, dir, 0]}>
			<group rotation={[a, 0, 0]}>
				{Array.from({length: links}, (_, i) => (
					<mesh key={i} position={[0, -((i + 0.5) / links) * length, 0]} rotation={[0, i % 2 ? HALF_PI : 0, 0]} material={chain}>
						<torusGeometry args={[0.07, 0.02, 6, 10]} />
					</mesh>
				))}
				<mesh position={[0, -length - 0.45, 0]} material={pm('#2A2C30', 0.35, 0.8)} castShadow>
					<sphereGeometry args={[0.5, 20, 14]} />
				</mesh>
			</group>
		</group>
	);
};
/** The frame the wrecking ball reaches the bottom of its first swing (where to put the wall). */
export const wreckHitFrame = (at: number, length = 5) => at + Math.round((Math.PI / 2 / Math.sqrt(G / length)) * FPS);

/** A flat text plane (helper). */
const texCache = new Map<string, THREE.CanvasTexture>();
export const textTex = (text: string, fg = '#FFFFFF', bg = 'transparent', w = 512, h = 192) => {
	const k = `${text}|${fg}|${bg}|${w}|${h}`;
	let t = texCache.get(k);
	if (!t) {
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		const g = c.getContext('2d')!;
		if (bg !== 'transparent') {
			g.fillStyle = bg;
			g.fillRect(0, 0, w, h);
		}
		g.fillStyle = fg;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		let size = h * 0.7;
		g.font = `800 ${size}px Archivo, Arial, sans-serif`;
		while (g.measureText(text).width > w * 0.92 && size > 8) {
			size -= 2;
			g.font = `800 ${size}px Archivo, Arial, sans-serif`;
		}
		g.fillText(text, w / 2, h / 2 + size * 0.04);
		t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		texCache.set(k, t);
	}
	return t;
};
export const TextPlane: React.FC<{p?: Vec3; r?: Vec3; w: number; h: number; text: string; fg?: string; bg?: string; glow?: number}> = ({p, r, w, h, text, fg = '#FFFFFF', bg = 'transparent', glow = 0}) => (
	<mesh position={p} rotation={r}>
		<planeGeometry args={[w, h]} />
		{glow > 0 ? (
			<meshBasicMaterial map={textTex(text, fg, bg, 512, Math.round((512 * h) / w))} transparent toneMapped={false} color={new THREE.Color(1 + glow, 1 + glow, 1 + glow)} />
		) : (
			<meshStandardMaterial map={textTex(text, fg, bg, 512, Math.round((512 * h) / w))} transparent roughness={0.6} />
		)}
	</mesh>
);

/* ───────── 12. water ───────── */
/** Droplets fly up and fall, a ring ripples out. `size` 1 = a person cannonballing. */
export const Splash: React.FC<{center: Vec3; frame: number; at: number; size?: number; n?: number}> = ({center, frame, at, size = 1, n = 40}) => {
	const u = frame - at;
	if (u < 0) return null;
	const drops = burst(center, n, frame, at, {speed: 2.2 * size, up: 5.5 * size, bounce: 0, friction: 0, ground: center[1] - 0.05, seed: 'spl', cone: 1});
	const ring = pm('#FFFFFF', 0.2, 0, {transparent: true, opacity: 0.8});
	ring.opacity = Math.max(0, 0.8 - u / 40);
	return (
		<group>
			{drops.map((s, i) => (s.landed ? null : <mesh key={i} position={s.p} scale={0.035 * size * (0.6 + random(`sd${i}`) * 0.8)} geometry={dropGeo} material={WATER} />))}
			{[0, 6, 12].map((d) =>
				u > d ? (
					<mesh key={d} position={[center[0], center[1] + 0.01, center[2]]} rotation={[-HALF_PI, 0, 0]} scale={size * (0.2 + (u - d) * 0.06)} material={ring}>
						<ringGeometry args={[0.9, 1, 32]} />
					</mesh>
				) : null,
			)}
		</group>
	);
};
/** A round fountain: basin, rippling water and a looping jet of droplets. */
export const Fountain: React.FC<{p: Vec3; frame: number; radius?: number; jet?: number}> = ({p, frame, radius = 1.4, jet = 3}) => {
	const stone = pm('#CFC8BA', 0.85);
	const life = 34;
	const drops: React.ReactNode[] = [];
	for (let i = 0; i < 70; i++) {
		const age = (frame + random(`fj${i}`) * life) % life;
		const t = age / FPS;
		const a = random(`fa${i}`) * Math.PI * 2;
		const sp = 0.5 + random(`fs${i}`) * 0.5;
		const vy = jet * 1.6;
		const y = 1.0 + vy * t - 0.5 * G * t * t;
		if (y < 0.55) continue;
		drops.push(<mesh key={i} position={[Math.cos(a) * sp * t, y, Math.sin(a) * sp * t]} scale={0.03} geometry={dropGeo} material={WATER} />);
	}
	return (
		<group position={p}>
			<mesh position={[0, 0.25, 0]} material={stone} castShadow receiveShadow>
				<cylinderGeometry args={[radius, radius * 1.05, 0.5, 32, 1, true]} />
			</mesh>
			<mesh position={[0, 0.5, 0]} rotation={[-HALF_PI, 0, 0]} material={stone}>
				<ringGeometry args={[radius - 0.12, radius + 0.02, 32]} />
			</mesh>
			<mesh position={[0, 0.42, 0]} rotation={[-HALF_PI, 0, 0]} material={pm('#5AA6DA', 0.05, 0.2)} receiveShadow>
				<circleGeometry args={[radius - 0.1, 32]} />
			</mesh>
			<mesh position={[0, 0.7, 0]} material={stone} castShadow>
				<cylinderGeometry args={[0.12, 0.2, 0.6, 12]} />
			</mesh>
			<mesh position={[0, 0.98, 0]} material={stone} castShadow>
				<cylinderGeometry args={[0.45, 0.3, 0.1, 20]} />
			</mesh>
			{drops}
		</group>
	);
};
/** A shiny puddle; with `rain` it shows little rings popping. */
export const Puddle: React.FC<{p: Vec3; w?: number; d?: number; frame?: number; rain?: boolean}> = ({p, w = 1.6, d = 1, frame = 0, rain = false}) => {
	const ring = pm('#E8F4FF', 0.2, 0, {transparent: true, opacity: 0.6});
	return (
		<group position={p}>
			<mesh rotation={[-HALF_PI, 0, 0]} scale={[w / 2, d / 2, 1]} material={pm('#5E6B78', 0.02, 0.85)} receiveShadow>
				<circleGeometry args={[1, 28]} />
			</mesh>
			{rain
				? Array.from({length: 6}, (_, i) => {
						const age = (frame + i * 7) % 20;
						return (
							<mesh key={i} position={[(random(`pr${i}${Math.floor((frame + i * 7) / 20)}`) - 0.5) * w * 0.7, 0.005, (random(`pz${i}${Math.floor((frame + i * 7) / 20)}`) - 0.5) * d * 0.7]} rotation={[-HALF_PI, 0, 0]} scale={0.02 + age * 0.008} material={ring}>
								<ringGeometry args={[0.8, 1, 16]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

/* ───────── 13. wind ───────── */
/** Wind strength 0..1+ at a frame: a steady breeze with gusts. */
export const windAt = (frame: number, strength = 1, seed = 1) => strength * (0.45 + 0.3 * Math.sin(frame * 0.05 + seed) + 0.25 * Math.max(0, Math.sin(frame * 0.13 + seed * 2.1)) ** 3);
/** A cloth flag on a pole that ripples in the wind. Faces +Z, flies toward +X. */
export const Flag: React.FC<{p: Vec3; frame: number; color?: string; w?: number; h?: number; pole?: number; wind?: number}> = ({p, frame, color = '#C0392B', w = 1.2, h = 0.75, pole = 4, wind = 1}) => {
	const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 16, 6), [w, h]);
	const pos = geo.attributes.position as THREE.BufferAttribute;
	const s = windAt(frame, wind);
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i) + w / 2;
		const k = x / w;
		pos.setZ(i, Math.sin(x * 5 - frame * (0.35 + s * 0.3)) * 0.12 * k * (0.5 + s) + Math.sin(pos.getY(i) * 3 + frame * 0.2) * 0.03 * k);
	}
	pos.needsUpdate = true;
	geo.computeVertexNormals();
	return (
		<group position={p}>
			<mesh position={[0, pole / 2, 0]} material={pm('#C9CED3', 0.3, 0.9)} castShadow>
				<cylinderGeometry args={[0.03, 0.04, pole, 8]} />
			</mesh>
			<mesh position={[w / 2, pole - h / 2 - 0.05, 0]} geometry={geo} material={pm(color, 0.8, 0, {side: THREE.DoubleSide})} castShadow userData={{keepSmooth: true}} />
		</group>
	);
};
/** Leaves (or bills with `bills`) blown across the area by the wind, tumbling as they go. Loops forever. */
export const BlowingLeaves: React.FC<{center: Vec3; frame: number; n?: number; area?: [number, number]; wind?: number; bills?: boolean}> = ({center, frame, n = 30, area = [12, 6], wind = 1, bills = false}) => {
	const colors = bills ? ['#7FC46A'] : ['#D9822B', '#C0532F', '#E0B040', '#8C6A2F'];
	return (
		<group position={center}>
			{Array.from({length: n}, (_, i) => {
				const speed = (1.2 + random(`lv${i}`) * 1.6) * wind;
				const x = (((random(`lx${i}`) * area[0] + (frame / FPS) * speed) % area[0]) + area[0]) % area[0] - area[0] / 2;
				const z = (random(`lz${i}`) - 0.5) * area[1];
				const y = 0.1 + Math.abs(Math.sin(frame * 0.09 + i)) * 0.9 * random(`ly${i}`) + 0.05;
				return (
					<mesh key={i} position={[x, y, z + Math.sin(frame * 0.07 + i) * 0.3]} rotation={[frame * 0.2 + i, frame * 0.13, frame * 0.17 + i]} material={pm(colors[i % colors.length]!, 0.8, 0, {side: THREE.DoubleSide})}>
						<planeGeometry args={bills ? [0.32, 0.15] : [0.12, 0.08]} />
					</mesh>
				);
			})}
		</group>
	);
};
/** An umbrella that blows inside out at `at` (and flies off with `fly`). Hold it with a hand or place it. */
export const UmbrellaFlip: React.FC<{frame: number; at: number; color?: string; flyAway?: boolean}> = ({frame, at, color = '#2F80ED', flyAway = true}) => {
	const k = smooth((frame - at) / 5);
	const away = flyAway && frame > at + 10 ? fly([0, 0, 0], [3, 3, 0], frame, at + 10, {gravity: 0.2, drag: 0.5, spin: [2, 4, 1]}) : null;
	return (
		<group position={away?.p} rotation={away?.r}>
			<mesh position={[0, 0.45, 0]} material={pm('#3A3D42', 0.4, 0.8)}>
				<cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
			</mesh>
			<mesh position={[0, 0.9 + k * 0.1, 0]} scale={[1, 1 - 2 * k, 1]} material={pm(color, 0.6, 0, {side: THREE.DoubleSide})} castShadow>
				<coneGeometry args={[0.55, 0.25, 8, 1, true]} />
			</mesh>
		</group>
	);
};

/* ───────── 14. car crashes ───────── */
/**
 * A car (front = +X in its own space) driving from `from` to `to` over `drive` frames, hitting something at `at`:
 * it crumples at the front, bounces back, a hubcap rolls away, smoke puffs and the airbag pops.
 */
export const CrashCar: React.FC<{from: Vec3; to: Vec3; frame: number; at: number; drive?: number; color?: string; car?: React.ReactNode}> = ({from, to, frame, at, drive = 30, color = '#D9B23A', car}) => {
	const hd = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
	const u = frame - at;
	const k = clamp01((frame - (at - drive)) / drive);
	let p: Vec3 = [from[0] + (to[0] - from[0]) * k, from[1], from[2] + (to[2] - from[2]) * k];
	let pitch = 0;
	let crush = 0;
	if (u >= 0) {
		const back = 0.35 * (1 - Math.exp(-u / 4));
		p = [to[0] - Math.cos(hd) * back, to[1], to[2] + Math.sin(hd) * back];
		pitch = -Math.sin(u * 0.7) * Math.exp(-u / 6) * 0.12;
		crush = Math.min(1, u / 3);
	}
	const front = 1.8;
	const hub = u >= 0 ? rollCoin([front * 0.65, 0.33, 0.85], [1.8, 0, 2.6], frame, at + 1, 0.3) : null;
	return (
		<group position={p} rotation={[0, hd, 0]}>
			<group rotation={[0, 0, pitch]} position={[-crush * 0.25, 0, 0]} scale={[1 - crush * 0.14, 1 + crush * 0.03, 1]}>
				{car ?? <BoxCar color={color} />}
				{u >= 1 ? (
					<mesh position={[0.4, 1.0, 0.35]} scale={0.3 * smooth(u / 3)} geometry={dropGeo} material={WHITE} />
				) : null}
			</group>
			{hub ? (
				<Rolling s={hub}>
					<mesh material={pm('#D7DBE0', 0.3, 0.9)} castShadow>
						<cylinderGeometry args={[0.3, 0.3, 0.04, 16]} />
					</mesh>
				</Rolling>
			) : null}
			<Puff center={[front, 0.8, 0]} frame={frame} at={at} size={0.7} color="#DCDCDC" />
		</group>
	);
};
/** A plain chunky car, front = +X, 3.6 m long. */
export const BoxCar: React.FC<{color?: string}> = ({color = '#D9B23A'}) => (
	<group>
		<mesh position={[0, 0.55, 0]} scale={[3.6, 0.6, 1.7]} geometry={cubeGeo} material={pm(color, 0.45)} castShadow receiveShadow />
		<mesh position={[-0.15, 1.05, 0]} scale={[1.9, 0.5, 1.5]} geometry={cubeGeo} material={pm(color, 0.45)} castShadow />
		<mesh position={[-0.15, 1.05, 0]} scale={[1.75, 0.38, 1.52]} geometry={cubeGeo} material={pm('#1E2630', 0.1)} />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
			<mesh key={`${sx}${sz}`} position={[sx * 1.15, 0.33, sz * 0.82]} rotation={[HALF_PI, 0, 0]} material={pm('#151515', 0.8)} castShadow>
				<cylinderGeometry args={[0.33, 0.33, 0.24, 12]} />
			</mesh>
		)))}
		{[-1, 1].map((sz) => <mesh key={sz} position={[1.81, 0.62, sz * 0.6]} scale={[0.03, 0.14, 0.3]} geometry={cubeGeo} material={pm('#FFF4C2', 0.3, 0, {emissive: '#FFE9A0', emissiveIntensity: 0.6})} />)}
	</group>
);

/* ───────── 17. rolling coins ───────── */
/** A disc rolling on its edge from p0 with ground velocity v0 (m/s), slowing, wobbling more, then falling flat. */
export type Roll = {p: Vec3; yaw: number; lean: number; roll: number; flat: boolean};
export const rollCoin = (p0: Vec3, v0: Vec3, frame: number, at: number, radius = 0.06, decel = 1.2): Roll => {
	const t = Math.max(0, frame - at) / FPS;
	const v = Math.hypot(v0[0], v0[2]);
	const dir = Math.atan2(v0[0], v0[2]);
	const T = v / decel;
	const tt = Math.min(t, T);
	const s = v * tt - 0.5 * decel * tt * tt;
	const slow = tt / Math.max(0.001, T);
	let lean = (0.03 + 0.3 * slow * slow) * Math.sin(t * (5 + 12 * slow));
	let yaw = dir + lean * 0.6;
	let flat = false;
	if (t > T) {
		const f = smooth((t - T) / 0.6);
		const spinUp = (t - T) * (10 + 30 * f);
		lean = 0.33 + (HALF_PI - 0.33) * f;
		yaw = dir + spinUp;
		flat = f >= 1;
	}
	const y = radius * Math.cos(Math.abs(lean)) + 0.006;
	return {p: [p0[0] + Math.sin(dir) * s, p0[1] - radius + y, p0[2] + Math.cos(dir) * s], yaw, lean, roll: s / radius, flat};
};
/** Draws a disc (axis = local Y) following a Roll. */
export const Rolling: React.FC<{s: Roll; children: React.ReactNode}> = ({s, children}) => (
	<group position={s.p} rotation={[0, s.yaw, 0]}>
		<group rotation={[0, 0, s.lean]}>
			<group rotation={[s.flat ? 0 : s.roll, 0, HALF_PI]}>{children}</group>
		</group>
	</group>
);
export const RollingCoin: React.FC<{p0: Vec3; v0: Vec3; frame: number; at: number; radius?: number}> = ({p0, v0, frame, at, radius = 0.06}) => (
	<Rolling s={rollCoin(p0, v0, frame, at, radius)}>
		<mesh material={GOLD} castShadow>
			<cylinderGeometry args={[radius, radius, radius * 0.25, 20]} />
		</mesh>
	</Rolling>
);

/* ───────── 16. paper and confetti ───────── */
/** Sheets falling like real paper: sway side to side, tip and glide, settle flat. Starts at `at` from an area above `center`. */
export const PaperFall: React.FC<{center: Vec3; frame: number; at: number; n?: number; spread?: number; height?: number; colors?: string[]; size?: [number, number]; ground?: number}> = ({center, frame, at, n = 24, spread = 2.5, height = 3, colors = ['#7FC46A'], size = [0.32, 0.15], ground = 0}) => {
	const u = frame - at;
	if (u < 0) return null;
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const delay = random(`pf${i}d`) * 20;
				const t = Math.max(0, u - delay) / FPS;
				const fall = 0.7 + random(`pf${i}f`) * 0.4; // m/s terminal speed
				const y0 = center[1] + height * (0.6 + random(`pf${i}y`) * 0.4);
				const y = Math.max(ground + 0.005, y0 - fall * t);
				const landed = y <= ground + 0.006;
				const ph = random(`pf${i}p`) * 6;
				const sway = Math.sin(t * 3.2 + ph);
				const x = center[0] + (random(`pf${i}x`) - 0.5) * spread + sway * 0.35;
				const z = center[2] + (random(`pf${i}z`) - 0.5) * spread + Math.cos(t * 2.1 + ph) * 0.2;
				const rot: Vec3 = landed ? [-HALF_PI, 0, ph] : [-HALF_PI + Math.cos(t * 3.2 + ph) * 0.7, ph + t * 0.6, sway * 0.5];
				return (
					<mesh key={i} position={[x, y, z]} rotation={rot} material={pm(colors[i % colors.length]!, 0.8, 0, {side: THREE.DoubleSide})} castShadow>
						<planeGeometry args={size} />
					</mesh>
				);
			})}
		</group>
	);
};
/** A confetti cannon: bright bits burst up from `center` at `at` and flutter down. */
export const Confetti: React.FC<{center: Vec3; frame: number; at: number; n?: number; power?: number; ground?: number}> = ({center, frame, at, n = 80, power = 1, ground = 0}) => {
	if (frame < at) return null;
	const cs = ['#F2C84B', '#E05A47', '#2F80ED', '#3DAA6B', '#B967DB', '#FFFFFF'];
	const bits = burst(center, n, frame, at, {speed: 2.5 * power, up: 7 * power, drag: 2.2, gravity: 0.3, bounce: 0, friction: 0.2, ground, seed: 'conf'} as BurstOpts);
	return (
		<group>
			{bits.map((s, i) => (
				<mesh key={i} position={[s.p[0] + (s.landed ? 0 : Math.sin(frame * 0.3 + i) * 0.1), s.p[1], s.p[2]]} rotation={s.landed ? [-HALF_PI, 0, i] : s.r} material={pm(cs[i % cs.length]!, 0.7, 0, {side: THREE.DoubleSide})}>
					<planeGeometry args={[0.05, 0.035]} />
				</mesh>
			))}
		</group>
	);
};
