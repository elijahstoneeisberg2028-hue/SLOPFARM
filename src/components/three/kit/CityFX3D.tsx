/**
 * LOOK OVERHAUL step 9, part 1: the city that whole-city animations play on, and the four shared tools from
 * docs/LOOK_OVERHAUL.md section 7 ("Building these makes about 20 of the 30 almost free"):
 *   - City wave:   `wave(dist, frame, at, speed, soft)`: an effect that ripples out from a point (or in towards one).
 *   - City crowd:  `crowd` in the city's `fx`: one action for every person (look up, turn to, freeze, run, cheer,
 *                  yawn, sneeze, goat).
 *   - Traffic control: `traffic` in `fx`: one speed rule for every lane (flow, all stop, jam wave, evacuate), with
 *                  positions integrated so a car never jumps when its speed changes.
 *   - Sky effects: MoneyRain, CoinFlood, Fireworks, Weather (rain or snow) as layers.
 *
 * <FxCity fx={...} frame={...} /> draws a grid of blocks in a handful of draw calls: instanced building bodies, a
 * window shell per height class whose light is per building, rooftop billboards, ground-floor shop signs,
 * streetlights, sidewalk people (body + head + optional goat), cars, birds, trees, and the hero's house. Every
 * per-building, per-person and per-car value comes from a function of frame, so any animation is a few lines.
 * Opt-in; nothing existing uses it.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, mc} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, HERO} from './Characters3D';
import {Instanced, type Inst} from './Areas3D';
import {JOKE_SHOPS} from './Streets3D';
import {clamp01, type Vec3} from './materials';

export const FPS = 30;
export const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
export const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
/** A bump that eases in over `inn` frames at `a` and out over `out` frames at `b`. */
export const window01 = (frame: number, a: number, b: number, inn = 12, out = 12) => smooth((frame - a) / inn) * (1 - smooth((frame - b) / out));

/* ═════════════════ tool 1: the city wave ═════════════════ */
/**
 * 0 before the wave reaches a thing `dist` metres from the origin, easing to 1 as it passes. The wave leaves the
 * origin at `at` and travels at `speed` m/s; `soft` is how many frames each thing takes to change.
 * For a wave that arrives at the origin LAST (blackout ending on the hero), pass `maxDist - dist`.
 */
export const wave = (dist: number, frame: number, at: number, speed = 60, soft = 10) => smooth((frame - at - (dist / speed) * FPS) / soft);
export const dist2 = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/* ═════════════════ the city layout ═════════════════ */
export const PITCH = 40; // block centre to block centre
export const ROAD = 10;
export const BLOCK = PITCH - ROAD; // 30 m of block incl. sidewalk
export type BuildingInfo = {i: number; p: Vec3; w: number; d: number; h: number; cls: 0 | 1 | 2; color: string; bank: boolean; shop: string; dHero: number; dCenter: number; seed: number};
export type PersonInfo = {i: number; block: [number, number]; u0: number; speed: number; dir: 1 | -1; shirt: string; skin: string; scale: number};
export type LaneInfo = {i: number; axis: 'x' | 'z'; at: number; dir: 1 | -1; len: number; cars: number; offset: number; dCenter: number};
export type CityLayout = {n: number; half: number; buildings: BuildingInfo[]; people: PersonInfo[]; lanes: LaneInfo[]; hero: Vec3; heroBlock: [number, number]; trees: Vec3[]; lamps: Vec3[]; billboards: {p: Vec3; r: number; b: number}[]};

const SHIRTS = ['#C0533A', '#3E7CB1', '#5B8C5A', '#E0B03A', '#8E5BA8', '#F2EEE6', '#2E3440', '#D97A9A', '#4AA6A0'];
const SKINS = ['#F1C9A5', '#D9A066', '#A86F44', '#7A4A2C', '#E8B890'];
const FACADES = ['#C9B8A0', '#B8A48C', '#9FA8B2', '#D8CCB8', '#A88A74', '#8A9AA8', '#C4B49C', '#B0B8C0', '#7E8C9A'];

/** Builds (and caches) a city of n x n blocks around the origin. The hero's house is in the block south of centre. */
export const cityLayout = (n = 7, seed = 'fx'): CityLayout => {
	const key = `${n}|${seed}`;
	const hit = layoutCache.get(key);
	if (hit) return hit;
	const half = (n * PITCH) / 2;
	const c = (k: number) => (k - (n - 1) / 2) * PITCH;
	const heroBlock: [number, number] = [Math.floor(n / 2), Math.floor(n / 2) + 1];
	const hero: Vec3 = [c(heroBlock[0]), 0, c(heroBlock[1])];
	const buildings: BuildingInfo[] = [];
	const trees: Vec3[] = [];
	const lamps: Vec3[] = [];
	const billboards: CityLayout['billboards'] = [];
	let bi = 0;
	for (let bx = 0; bx < n; bx++)
		for (let bz = 0; bz < n; bz++) {
			const cx = c(bx);
			const cz = c(bz);
			const isHero = bx === heroBlock[0] && bz === heroBlock[1];
			const isPark = !isHero && (bx + bz * 3) % 11 === 5;
			for (const [sx, sz] of [
				[-1, -1],
				[1, -1],
				[-1, 1],
				[1, 1],
			] as const) {
				lamps.push([cx + sx * 14.6, 0, cz + sz * 14.6]);
				if (isHero || isPark) {
					trees.push([cx + sx * 8, 0, cz + sz * 8]);
					continue;
				}
				const dC = Math.hypot(cx, cz);
				const r = rnd(seed, bi);
				const down = 1 - clamp01(dC / (half * 0.9));
				const floors = Math.round(4 + down * down * 26 + r * 6);
				const cls: 0 | 1 | 2 = floors < 10 ? 0 : floors < 18 ? 1 : 2;
				const w = 10 + rnd(seed, bi + 500) * 2.5;
				const d = 10 + rnd(seed, bi + 900) * 2.5;
				const p: Vec3 = [cx + sx * 6.6, 0, cz + sz * 6.6];
				const h = floors * 3.2;
				buildings.push({
					i: buildings.length,
					p,
					w,
					d,
					h,
					cls,
					color: FACADES[Math.floor(rnd(seed, bi + 77) * FACADES.length)]!,
					bank: rnd(seed, bi + 1234) < 0.07,
					shop: JOKE_SHOPS[Math.floor(rnd(seed, bi + 55) * JOKE_SHOPS.length) % JOKE_SHOPS.length] ?? 'SHOP',
					dHero: Math.hypot(p[0] - hero[0], p[2] - hero[2]),
					dCenter: Math.hypot(p[0], p[2]),
					seed: r,
				});
				if (cls >= 1 && rnd(seed, bi + 4321) < 0.3) billboards.push({p: [p[0], h, p[2]], r: rnd(seed, bi + 8) < 0.5 ? 0 : Math.PI / 2, b: buildings.length - 1});
				bi++;
			}
		}
	// people: walking round each block's sidewalk (a 28 x 28 m loop)
	const people: PersonInfo[] = [];
	for (let bx = 0; bx < n; bx++)
		for (let bz = 0; bz < n; bz++) {
			const count = 10;
			for (let k = 0; k < count; k++) {
				const i = people.length;
				people.push({
					i,
					block: [bx, bz],
					u0: rnd(`${seed}pp`, i),
					speed: 1.1 + rnd(`${seed}ps`, i) * 0.5,
					dir: rnd(`${seed}pd`, i) < 0.5 ? 1 : -1,
					shirt: SHIRTS[Math.floor(rnd(`${seed}sh`, i) * SHIRTS.length)]!,
					skin: SKINS[Math.floor(rnd(`${seed}sk`, i) * SKINS.length)]!,
					scale: 0.9 + rnd(`${seed}sc`, i) * 0.2,
				});
			}
		}
	// lanes: two per road, both ways, on every road line between and around blocks
	const lanes: LaneInfo[] = [];
	for (let k = 0; k <= n; k++) {
		const at = -half + k * PITCH;
		for (const axis of ['x', 'z'] as const)
			for (const dir of [1, -1] as const) {
				const i = lanes.length;
				lanes.push({i, axis, at: at + dir * 2.4, dir, len: n * PITCH + PITCH, cars: 5, offset: rnd(`${seed}ln`, i), dCenter: Math.abs(at)});
			}
	}
	const L: CityLayout = {n, half, buildings, people, lanes, hero, heroBlock, trees, lamps, billboards};
	layoutCache.set(key, L);
	return L;
};
const layoutCache = new Map<string, CityLayout>();

/** Where a sidewalk person is when they have walked `s` metres from their start. */
export const sidewalkPos = (L: CityLayout, p: PersonInfo, s: number): {pos: Vec3; yaw: number} => {
	const c = (k: number) => (k - (L.n - 1) / 2) * PITCH;
	const cx = c(p.block[0]);
	const cz = c(p.block[1]);
	const R = 14;
	const per = R * 8;
	let u = (((p.u0 * per + p.dir * s) % per) + per) % per;
	const side = Math.floor(u / (2 * R));
	const f = u - side * 2 * R - R;
	const pts: [Vec3, number][] = [
		[[cx + f, 0, cz - R], Math.PI / 2],
		[[cx + R, 0, cz + f], 0],
		[[cx - f, 0, cz + R], -Math.PI / 2],
		[[cx - R, 0, cz - f], Math.PI],
	];
	const [pos, yaw] = pts[side]!;
	return {pos, yaw: p.dir > 0 ? yaw : yaw + Math.PI};
};

/* ═════════════════ tool 3: traffic, integrated so nothing jumps ═════════════════ */
const cumCache = new Map<string, Float64Array>();
/**
 * The running total of `m(f)` for f = 0..frame-1 (cached per key, so a speed rule that depends only on frame costs one
 * pass). Positions = speed x cumul, so when a lane slows, stops or speeds up, its cars move on smoothly.
 */
export const cumul = (key: string, m: (f: number) => number, frame: number) => {
	const n = Math.max(0, Math.ceil(frame)) + 2;
	let arr = cumCache.get(key);
	if (!arr || arr.length < n) {
		const old = arr;
		const len = Math.max(n, (old?.length ?? 0) * 2, 64);
		const a = new Float64Array(len);
		let start = 1;
		if (old) {
			a.set(old);
			start = old.length;
		}
		for (let f = start; f < len; f++) a[f] = a[f - 1]! + m(f - 1);
		arr = a;
		cumCache.set(key, arr);
	}
	const f0 = Math.floor(frame);
	const fr = frame - f0;
	return arr[f0]! + (arr[f0 + 1]! - arr[f0]!) * fr;
};

/* ═════════════════ the fx contract ═════════════════ */
export type BuildingFx = {dy?: number; sy?: number; tilt?: [number, number]; hide?: boolean};
export type PersonFx = {
	/** Walking time scale (0 = stopped where they are). Handled through `crowdTime`. */
	lookUp?: number;
	turnTo?: {to: Vec3; k: number};
	run?: {dir: Vec3; k: number; speed?: number};
	cheer?: number;
	yawn?: number;
	goat?: number;
	dy?: number;
	hide?: boolean;
};
export type CityFx = {
	/** A key that names this fx's rules (used to cache integrated motion). Change it when the rules change. */
	key: string;
	windows?: (b: BuildingInfo, frame: number) => number;
	windowColor?: string;
	building?: (b: BuildingInfo, frame: number) => BuildingFx;
	signs?: (b: BuildingInfo, frame: number) => number;
	lamps?: (p: Vec3, frame: number) => number;
	billboard?: (bb: CityLayout['billboards'][number], frame: number) => {flip: number; face: 'hero' | 'goat'};
	/** Global walking-time multiplier (freeze = 0). */
	crowdTime?: (frame: number) => number;
	crowd?: (p: PersonInfo, pos: Vec3, frame: number) => PersonFx;
	/** Speed multiplier per lane per frame (1 = normal). */
	traffic?: (lane: LaneInfo, frame: number) => number;
	carFx?: (lane: LaneInfo, k: number, pos: Vec3, frame: number) => {dy?: number; tilt?: number; hide?: boolean};
	birdTime?: (frame: number) => number;
	/** Whole city group offset (sinking). */
	cityDy?: number;
	heroHouse?: {rise?: number; lit?: number};
	prices?: (b: BuildingInfo, frame: number) => number | undefined;
};

/* ═════════════════ materials and window textures ═════════════════ */
const winTex = (cols: number, rows: number) => {
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 256;
	const g = c.getContext('2d')!;
	g.clearRect(0, 0, 256, 256);
	g.fillStyle = '#FFFFFF';
	const cw = 256 / cols;
	const rh = 256 / rows;
	for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) g.fillRect(x * cw + cw * 0.18, y * rh + rh * 0.22, cw * 0.64, rh * 0.5);
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
};
const winMats = new Map<number, THREE.MeshBasicMaterial>();
/** Window shell material for a height class: white windows, coloured per building through the instance colour. */
const winMat = (cls: 0 | 1 | 2) => {
	let m = winMats.get(cls);
	if (!m) {
		const t = winTex(4, 4);
		t.repeat.set(4 * 3, [2, 4, 7][cls]!);
		m = new THREE.MeshBasicMaterial({alphaMap: t, transparent: true, alphaTest: 0.5, toneMapped: false, color: '#FFFFFF'});
		winMats.set(cls, m);
	}
	return m;
};
// a square tube (4 sides, no caps) of unit size: CylinderGeometry with 4 sides rotated 45 degrees
const tubeGeo = (() => {
	const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true);
	g.rotateY(Math.PI / 4);
	return g;
})();
const bodyMat = new THREE.MeshStandardMaterial({roughness: 0.85});
const basicInst = new THREE.MeshBasicMaterial({toneMapped: false});
const standInst = new THREE.MeshStandardMaterial({roughness: 0.8});
const boxG = new THREE.BoxGeometry(1, 1, 1);
const sphG = new THREE.SphereGeometry(0.5, 10, 8);
const coneG = new THREE.ConeGeometry(0.5, 1, 6);

/** A raw instanced mesh driven every frame by a writer: `write(i, obj, color)` sets instance i; return false to hide. */
export const LiveInstances: React.FC<{count: number; geo: THREE.BufferGeometry; mat: THREE.Material; write: (i: number, o: THREE.Object3D, c: THREE.Color) => boolean | void; shadow?: boolean}> = ({count, geo, mat, write, shadow = false}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		const m = ref.current;
		if (!m) return;
		const o = new THREE.Object3D();
		const col = new THREE.Color('#FFFFFF');
		for (let i = 0; i < count; i++) {
			o.position.set(0, 0, 0);
			o.rotation.set(0, 0, 0);
			o.scale.set(1, 1, 1);
			col.set('#FFFFFF');
			const ok = write(i, o, col);
			if (ok === false) o.scale.set(0, 0, 0);
			o.updateMatrix();
			m.setMatrixAt(i, o.matrix);
			m.setColorAt(i, col);
		}
		m.instanceMatrix.needsUpdate = true;
		if (m.instanceColor) m.instanceColor.needsUpdate = true;
	});
	return <instancedMesh ref={ref} args={[geo, mat, Math.max(1, count)]} castShadow={shadow} receiveShadow frustumCulled={false} key={count} />;
};

/* ═════════════════ the hero's house ═════════════════ */
export const HeroHouse: React.FC<{p: Vec3; lit?: number; rise?: number; frame: number}> = ({p, lit = 1, rise = 0, frame}) => (
	<group position={p}>
		<B p={[0, 0.02, 0]} s={[26, 0.04, 26]} c="#6E9A54" shadow={false} />
		<group position={[0, rise, 0]}>
			{rise > 0.05 ? <B p={[0, -rise / 2, 0]} s={[12, rise, 12]} c="#7A6A58" /> : null}
			<B p={[0, 2.6, 0]} s={[10, 5.2, 8]} c="#E8DCC8" />
			<mesh position={[0, 6.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mc('#B0483A', 0.8)}>
				<coneGeometry args={[7.6, 3.4, 4]} />
			</mesh>
			<B p={[0, 1.2, 4.02]} s={[1.4, 2.4, 0.05]} c="#5A3A2A" />
			{[-3, 3].map((x) => (
				<B key={x} p={[x, 3.4, 4.03]} s={[1.8, 1.4, 0.05]} m={x > 0 ? mc('#FFD98A', 0.5, '#FFC860', 0.4 + 1.8 * clamp01(lit)) : mc('#2A3440', 0.3)} />
			))}
			{lit > 0.05 ? <pointLight position={[3, 3.4, 6]} color="#FFC860" intensity={20 * lit} distance={18} decay={1.6} /> : null}
			<Character {...HERO} position={[2.4, 0, 6.5]} facing={0} expression="neutral" blink={frame % 90 < 3} />
		</group>
	</group>
);

/* ═════════════════ the city ═════════════════ */
/**
 * The whole city, driven by `fx`. `night` turns the base lighting look (sky colour is the stage's); window light
 * defaults to on at night and off by day unless `fx.windows` says otherwise.
 */
export const FxCity: React.FC<{frame: number; fx?: CityFx; n?: number; seed?: string; night?: boolean; people?: boolean; cars?: boolean; birds?: boolean; ground?: string}> = ({frame, fx = {key: 'none'}, n = 7, seed = 'fx', night = false, people = true, cars = true, birds = true, ground = '#8A8C90'}) => {
	const L = cityLayout(n, seed);
	const B0 = L.buildings;
	const bfx = B0.map((b) => fx.building?.(b, frame) ?? {});
	const winOn = B0.map((b) => (fx.windows ? fx.windows(b, frame) : night ? (b.seed > 0.25 ? 1 : 0.2) : 0));
	const winCol = new THREE.Color(fx.windowColor ?? '#FFD98A');
	const dark = new THREE.Color('#1C2230');
	const byClass = [0, 1, 2].map((k) => B0.filter((b) => b.cls === k));
	const xform = (b: BuildingInfo, o: THREE.Object3D, grow = 1) => {
		const f = bfx[b.i]!;
		const sy = f.sy ?? 1;
		o.position.set(b.p[0], (f.dy ?? 0) + (b.h * sy) / 2, b.p[2]);
		o.rotation.set(f.tilt?.[0] ?? 0, 0, f.tilt?.[1] ?? 0);
		o.scale.set(b.w * grow, Math.max(0.001, b.h * sy), b.d * grow);
		if (f.tilt) {
			// tilt about the base, not the middle
			const hh = (b.h * sy) / 2;
			o.position.x += Math.sin(f.tilt[1]) * -hh;
			o.position.z += Math.sin(f.tilt[0]) * hh;
			o.position.y = (f.dy ?? 0) + hh * Math.cos(f.tilt[0]) * Math.cos(f.tilt[1]);
		}
		return !f.hide && sy > 0.002;
	};
	// people
	const tScale = fx.crowdTime;
	const walkT = tScale ? cumul(`${fx.key}|crowd`, tScale, frame) : frame;
	const P = L.people;
	const pState = P.map((p) => {
		const {pos, yaw} = sidewalkPos(L, p, (walkT / FPS) * p.speed);
		const e = fx.crowd?.(p, pos, frame) ?? {};
		let x = pos[0];
		let z = pos[2];
		let y = e.dy ?? 0;
		let face = yaw;
		let step = (walkT / FPS) * p.speed * 6;
		if (e.run && e.run.k > 0) {
			// k = seconds since this person started running: speeds up over half a second, then runs flat out
			const k = e.run.k;
			const sp = e.run.speed ?? 6;
			const d = sp * (k < 0.5 ? k * k : k - 0.25);
			x += e.run.dir[0] * d;
			z += e.run.dir[2] * d;
			const rf = Math.atan2(e.run.dir[0], e.run.dir[2]);
			face = face + angDiff(face, rf) * smooth(k * 3);
			step += d * 1.6;
		}
		if (e.turnTo && e.turnTo.k > 0) face = face + angDiff(face, Math.atan2(e.turnTo.to[0] - x, e.turnTo.to[2] - z)) * smooth(e.turnTo.k);
		const cheer = e.cheer ?? 0;
		y += cheer * Math.max(0, Math.sin(frame * 0.5 + p.i)) * 0.35;
		return {x, y, z, face, step, lookUp: e.lookUp ?? 0, yawn: e.yawn ?? 0, goat: e.goat ?? 0, hide: e.hide ?? false, cheer, s: p.scale};
	});
	// cars
	const lanes = L.lanes;
	const carPos = (ln: LaneInfo, k: number): {pos: Vec3; yaw: number; fade: number} => {
		const m = fx.traffic;
		const s = (m ? cumul(`${fx.key}|lane${ln.i}`, (f) => m(ln, f), frame) : frame) * (9 / FPS);
		const span = ln.len;
		const u = ((((ln.offset + k / ln.cars) * span + s) % span) + span) % span;
		const along = -span / 2 + u;
		const fade = smooth(u / 8) * smooth((span - u) / 8);
		const d = along * ln.dir;
		const pos: Vec3 = ln.axis === 'x' ? [d, 0, ln.at] : [ln.at, 0, d];
		const yaw = ln.axis === 'x' ? (ln.dir > 0 ? 0 : Math.PI) : ln.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
		return {pos, yaw, fade};
	};
	const carList = lanes.flatMap((ln) => Array.from({length: ln.cars}, (_, k) => ({ln, k, ...carPos(ln, k)})));
	const CAR_COLS = ['#C0392B', '#3E7CB1', '#F2EEE6', '#2E3440', '#5B8C5A', '#D9B23A', '#8E5BA8', '#9EA3A8'];
	const birdT = fx.birdTime ? cumul(`${fx.key}|birds`, fx.birdTime, frame) : frame;
	const cityDy = fx.cityDy ?? 0;
	const lampOn = (p: Vec3) => (fx.lamps ? fx.lamps(p, frame) : night ? 1 : 0);
	return (
		<group position={[0, cityDy, 0]}>
			{/* ground, roads and sidewalks */}
			<B p={[0, -0.05, 0]} s={[L.half * 2 + PITCH * 2, 0.1, L.half * 2 + PITCH * 2]} c={ground} shadow={false} />
			<Instanced
				items={useMemo<Inst[]>(
					() =>
						Array.from({length: n * n}, (_, k) => {
							const c = (q: number) => (q - (n - 1) / 2) * PITCH;
							return {p: [c(k % n), 0.06, c(Math.floor(k / n))], s: [BLOCK, 0.12, BLOCK], c: '#C8C2B6'};
						}),
					[n],
				)}
				shadow={false}
			/>
			{/* buildings: bodies, then a window shell per height class */}
			<LiveInstances
				count={B0.length}
				geo={boxG}
				mat={bodyMat}
				shadow
				write={(i, o, c) => {
					const b = B0[i]!;
					c.set(b.color);
					return xform(b, o);
				}}
			/>
			{byClass.map((list, k) => (
				<LiveInstances
					key={k}
					count={list.length}
					geo={tubeGeo}
					mat={winMat(k as 0 | 1 | 2)}
					write={(i, o, c) => {
						const b = list[i]!;
						const on = clamp01(winOn[b.i]!);
						c.copy(dark).lerp(winCol, on);
						const ok = xform(b, o, 1.004);
						o.scale.y *= 0.92;
						o.position.y += 0;
						return ok;
					}}
				/>
			))}
			{/* roof caps */}
			<LiveInstances
				count={B0.length}
				geo={boxG}
				mat={standInst}
				write={(i, o, c) => {
					const b = B0[i]!;
					const f = bfx[b.i]!;
					c.set('#5A5E66');
					const sy = f.sy ?? 1;
					o.position.set(b.p[0], (f.dy ?? 0) + b.h * sy + 0.25, b.p[2]);
					o.rotation.set(f.tilt?.[0] ?? 0, 0, f.tilt?.[1] ?? 0);
					if (f.tilt) {
						const hh = b.h * sy;
						o.position.x += -Math.sin(f.tilt[1]) * hh;
						o.position.z += Math.sin(f.tilt[0]) * hh;
					}
					o.scale.set(b.w * 0.7, 0.5, b.d * 0.7);
					return !f.hide && sy > 0.02;
				}}
			/>
			{/* ground-floor shop signs: lit boxes over the doors; banks get a gold sign */}
			<LiveInstances
				count={B0.length}
				geo={boxG}
				mat={basicInst}
				write={(i, o, c) => {
					const b = B0[i]!;
					const f = bfx[b.i]!;
					if (f.hide || (f.sy ?? 1) < 0.15 || f.tilt) return false;
					const lvl = fx.signs ? fx.signs(b, frame) : night ? 1 : 0.6;
					c.set(b.bank ? '#E8B830' : b.seed > 0.5 ? '#E0533A' : '#3EA0D0').multiplyScalar(0.15 + 0.85 * clamp01(lvl));
					o.position.set(b.p[0], (f.dy ?? 0) + 4.4, b.p[2] + b.d / 2 + 0.2);
					o.scale.set(b.w * 0.7, 0.9, 0.2);
				}}
			/>
			{/* streetlights: poles and heads */}
			<Instanced items={useMemo<Inst[]>(() => L.lamps.map((p) => ({p: [p[0], 3, p[2]], s: [0.16, 6, 0.16], c: '#3A3E44'})), [L])} shape="cyl" shadow={false} />
			<LiveInstances
				count={L.lamps.length}
				geo={sphG}
				mat={basicInst}
				write={(i, o, c) => {
					const p = L.lamps[i]!;
					const on = clamp01(lampOn(p));
					c.set('#2A2E34').lerp(new THREE.Color('#FFE2A0'), on);
					o.position.set(p[0], 6.1, p[2]);
					o.scale.set(0.7, 0.45, 0.7);
				}}
			/>
			{/* trees */}
			<Instanced items={useMemo<Inst[]>(() => L.trees.map((p) => ({p: [p[0], 1.5, p[2]], s: [0.4, 3, 0.4], c: '#6A4A30'})), [L])} shape="cyl" />
			<Instanced items={useMemo<Inst[]>(() => L.trees.map((p, k) => ({p: [p[0], 4.5, p[2]], s: [4.5, 4, 4.5], c: k % 2 ? '#4E8A3E' : '#5E9A48'})), [L])} shape="sphere" />
			{/* people: body (squashes on a yawn, leans back to look up), head, and a goat body that grows in their place */}
			{people ? (
				<>
					<LiveInstances
						count={P.length}
						geo={boxG}
						mat={standInst}
						write={(i, o, c) => {
							const s = pState[i]!;
							if (s.hide) return false;
							const g = 1 - s.goat;
							c.set(P[i]!.shirt);
							const bob = Math.abs(Math.sin(s.step)) * 0.06;
							const squash = 1 - 0.12 * s.yawn;
							o.position.set(s.x, s.y + 0.55 * s.s * squash * g + bob, s.z);
							o.rotation.set(-0.25 * s.lookUp, s.face, 0, 'YXZ');
							o.scale.set(0.5 * s.s * g, 1.1 * s.s * squash * g, 0.32 * s.s * g);
							return g > 0.01;
						}}
					/>
					<LiveInstances
						count={P.length}
						geo={sphG}
						mat={standInst}
						write={(i, o, c) => {
							const s = pState[i]!;
							if (s.hide) return false;
							const g = 1 - s.goat;
							c.set(P[i]!.skin);
							const bob = Math.abs(Math.sin(s.step)) * 0.06;
							const squash = 1 - 0.12 * s.yawn;
							const back = 0.18 * s.lookUp + 0.1 * s.yawn;
							o.position.set(s.x - Math.sin(s.face) * back, s.y + (1.1 * squash + 0.18) * s.s * g + bob, s.z - Math.cos(s.face) * back);
							o.scale.setScalar(0.36 * s.s * g * (1 + 0.15 * s.yawn));
							return g > 0.01;
						}}
					/>
					<LiveInstances
						count={P.length}
						geo={boxG}
						mat={standInst}
						write={(i, o, c) => {
							const s = pState[i]!;
							if (s.hide || s.goat < 0.01) return false;
							c.set('#F2EEE6');
							o.position.set(s.x, s.y + 0.5 * s.goat, s.z);
							o.rotation.set(0, s.face, 0);
							o.scale.set(0.38 * s.goat, 0.4 * s.goat, 0.75 * s.goat);
						}}
					/>
					<LiveInstances
						count={P.length}
						geo={boxG}
						mat={standInst}
						write={(i, o, c) => {
							const s = pState[i]!;
							if (s.hide || s.goat < 0.01) return false;
							c.set('#E8E2D4');
							o.position.set(s.x + Math.sin(s.face) * 0.45 * s.goat, s.y + 0.82 * s.goat, s.z + Math.cos(s.face) * 0.45 * s.goat);
							o.rotation.set(0.3, s.face, 0);
							o.scale.set(0.24 * s.goat, 0.26 * s.goat, 0.34 * s.goat);
						}}
					/>
					<LiveInstances
						count={P.length * 2}
						geo={coneG}
						mat={standInst}
						write={(i, o, c) => {
							const s = pState[i >> 1]!;
							if (s.hide || s.goat < 0.01) return false;
							const side = i & 1 ? 1 : -1;
							c.set('#B8A890');
							const fx2 = Math.sin(s.face);
							const fz = Math.cos(s.face);
							o.position.set(s.x + fx2 * 0.4 * s.goat + fz * side * 0.07, s.y + 1.02 * s.goat, s.z + fz * 0.4 * s.goat - fx2 * side * 0.07);
							o.rotation.set(-0.5, s.face, side * 0.2, 'YXZ');
							o.scale.set(0.06 * s.goat, 0.2 * s.goat, 0.06 * s.goat);
						}}
					/>
				</>
			) : null}
			{/* cars: body and cabin */}
			{cars ? (
				<>
					<LiveInstances
						count={carList.length}
						geo={boxG}
						mat={standInst}
						write={(i, o, c) => {
							const car = carList[i]!;
							const e = fx.carFx?.(car.ln, car.k, car.pos, frame) ?? {};
							if (e.hide) return false;
							c.set(CAR_COLS[(car.ln.i * 7 + car.k * 3) % CAR_COLS.length]!);
							o.position.set(car.pos[0], 0.55 + (e.dy ?? 0), car.pos[2]);
							o.rotation.set(0, car.yaw, e.tilt ?? 0);
							o.scale.set(3.8 * car.fade, 0.7 * car.fade, 1.8 * car.fade);
						}}
					/>
					<LiveInstances
						count={carList.length}
						geo={boxG}
						mat={standInst}
						write={(i, o, c) => {
							const car = carList[i]!;
							const e = fx.carFx?.(car.ln, car.k, car.pos, frame) ?? {};
							if (e.hide) return false;
							c.set('#22303E');
							o.position.set(car.pos[0], 1.1 + (e.dy ?? 0), car.pos[2]);
							o.rotation.set(0, car.yaw, e.tilt ?? 0);
							o.scale.set(2 * car.fade, 0.5 * car.fade, 1.6 * car.fade);
						}}
					/>
				</>
			) : null}
			{/* birds: two flocks circling over the middle */}
			{birds ? (
				<LiveInstances
					count={40}
					geo={boxG}
					mat={standInst}
					write={(i, o, c) => {
						const flock = i < 20 ? 0 : 1;
						const k = i % 20;
						const a = birdT * 0.01 * (flock ? -1 : 1) + (k / 20) * 0.8 + flock * 3;
						const r = 60 + flock * 40 + Math.sin(k * 1.7) * 6;
						c.set('#2A2A2A');
						o.position.set(Math.cos(a) * r, 70 + flock * 15 + Math.sin(k * 2.3) * 4, Math.sin(a) * r);
						o.rotation.set(0, -a, Math.sin(birdT * 0.4 + k) * 0.5);
						o.scale.set(1.4, 0.08, 0.35);
					}}
				/>
			) : null}
			{/* rooftop billboards (normal ads until fx flips them) */}
			{L.billboards.map((bb, k) => {
				const st = fx.billboard?.(bb, frame) ?? {flip: 0, face: 'goat' as const};
				const f = bfx[bb.b]!;
				if (f.hide) return null;
				const y = (f.dy ?? 0) + bb.p[1] * (f.sy ?? 1);
				return (
					<group key={k} position={[bb.p[0], y + 5, bb.p[2]]} rotation={[0, bb.r, 0]}>
						{[-3, 3].map((x) => (
							<B key={x} p={[x, -2.5, 0]} s={[0.3, 5, 0.3]} c="#3A3E44" />
						))}
						<group rotation={[0, Math.PI * smooth(st.flip), 0]}>
							<B p={[0, 1, 0]} s={[10.4, 5.4, 0.3]} c="#2A2E34" />
							<Sign p={[0, 1, 0.16]} w={10} h={5} text={L.buildings[bb.b]!.shop} opts={{fg: '#FFFFFF', bg: ['#C0392B', '#2E6EB0', '#E0A020', '#2E8B57'][k % 4], face: 'sans', weight: 900}} lit={night} />
							<group position={[0, 1, -0.16]} rotation={[0, Math.PI, 0]}>
								<FacePoster face={st.face} />
							</group>
						</group>
					</group>
				);
			})}
			{/* price tags on shop fronts near the hero (inflation gag) */}
			{fx.prices
				? B0.filter((b) => b.dHero < 70).map((b) => {
						const v = fx.prices!(b, frame);
						if (v === undefined) return null;
						return <Sign key={b.i} p={[b.p[0], 2.4, b.p[2] + b.d / 2 + 0.25]} w={3.4} h={1.2} text={`$${v.toFixed(2)}`} opts={{fg: '#B31B1B', bg: '#FFF6DA', face: 'sans', weight: 900}} lit />;
					})
				: null}
			<HeroHouse p={L.hero} lit={fx.heroHouse?.lit ?? (night ? 1 : 0.2)} rise={fx.heroHouse?.rise ?? 0} frame={frame} />
		</group>
	);
};
export const angDiff = (a: number, b: number) => {
	let d = b - a;
	while (d > Math.PI) d -= Math.PI * 2;
	while (d < -Math.PI) d += Math.PI * 2;
	return d;
};

/** A billboard poster: the hero's face or Chewbert's, drawn on a canvas once. */
const posterCache = new Map<string, THREE.CanvasTexture>();
const posterTex = (face: 'hero' | 'goat') => {
	let t = posterCache.get(face);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = face === 'hero' ? '#F5C518' : '#2A2A40';
	g.fillRect(0, 0, 512, 256);
	const cx = 256;
	const cy = 130;
	if (face === 'hero') {
		g.fillStyle = '#F1C9A5';
		g.beginPath();
		g.arc(cx, cy, 90, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#3A2A1E';
		g.beginPath();
		g.arc(cx, cy - 30, 92, Math.PI, Math.PI * 2);
		g.fill();
		g.fillStyle = '#1A1A1A';
		for (const s of [-1, 1]) {
			g.beginPath();
			g.arc(cx + s * 32, cy + 5, 10, 0, Math.PI * 2);
			g.fill();
		}
		g.strokeStyle = '#7A2A2A';
		g.lineWidth = 8;
		g.beginPath();
		g.arc(cx, cy + 35, 26, 0.15 * Math.PI, 0.85 * Math.PI);
		g.stroke();
	} else {
		g.fillStyle = '#F4F0E6';
		g.beginPath();
		g.ellipse(cx, cy, 80, 100, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#B8A890';
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(cx + s * 40, cy - 80);
			g.quadraticCurveTo(cx + s * 110, cy - 140, cx + s * 130, cy - 60);
			g.lineTo(cx + s * 60, cy - 70);
			g.fill();
		}
		g.fillStyle = '#E8B830';
		g.beginPath();
		g.arc(cx + 30, cy - 10, 16, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#1A1A1A';
		for (const s of [-1, 1]) {
			g.fillRect(cx + s * 30 - 14, cy - 14, 28, 8);
		}
		g.fillStyle = '#5A4A40';
		g.beginPath();
		g.ellipse(cx, cy + 55, 30, 18, 0, 0, Math.PI * 2);
		g.fill();
	}
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	posterCache.set(face, t);
	return t;
};
export const FacePoster: React.FC<{face: 'hero' | 'goat'; w?: number; h?: number}> = ({face, w = 10, h = 5}) => (
	<mesh>
		<planeGeometry args={[w, h]} />
		<meshBasicMaterial map={posterTex(face)} toneMapped={false} />
	</mesh>
);

/* ═════════════════ tool 4: sky effects ═════════════════ */
const noteMat = new THREE.MeshStandardMaterial({color: '#7DB07A', roughness: 0.85, side: THREE.DoubleSide});
const noteGeo = new THREE.PlaneGeometry(0.156 * 6, 0.066 * 6);
/** Money rain over the whole city (15): notes six times life size so they read from the sky; each loops with a fade. */
export const MoneyRain: React.FC<{frame: number; at: number; n?: number; area?: number; top?: number; center?: Vec3; end?: number}> = ({frame, at, n = 900, area = 260, top = 90, center = [0, 0, 0], end}) => {
	const k = smooth((frame - at) / 30) * (end === undefined ? 1 : 1 - smooth((frame - end) / 30));
	return (
		<LiveInstances
			count={n}
			geo={noteGeo}
			mat={noteMat}
			write={(i, o, c) => {
				if (k <= 0.001) return false;
				const v = 3 + rnd('mr', i) * 2;
				const u = ((((frame - at) / FPS) * v) / top + rnd('mr', i + 1)) % 1;
				if (frame < at && u > 0) return false;
				c.set(i % 3 ? '#8DC08A' : '#6A9E68');
				o.position.set(center[0] + (rnd('mr', i + 2) - 0.5) * area + Math.sin(frame * 0.05 + i) * 1.5, center[1] + top * (1 - u), center[2] + (rnd('mr', i + 3) - 0.5) * area);
				o.rotation.set(Math.sin(frame * 0.13 + i) * 1.2, i, Math.cos(frame * 0.11 + i) * 1.2);
				o.scale.setScalar(k * smooth(u / 0.05) * smooth((1 - u) / 0.05));
			}}
		/>
	);
};
const goldMat = new THREE.MeshStandardMaterial({color: '#E8B830', roughness: 0.3, metalness: 1, emissive: '#3A2400', emissiveIntensity: 0.3});
const coinGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12);
/** A sea of gold coins rising through the streets (16): `level` metres; coins jostle on the surface. */
export const CoinFlood: React.FC<{frame: number; level: number; size?: number; n?: number}> = ({frame, level, size = 340, n = 1600}) =>
	level <= 0.01 ? null : (
		<group>
			<mesh position={[0, level / 2 - 0.05, 0]} material={goldMat}>
				<boxGeometry args={[size, level, size]} />
			</mesh>
			<LiveInstances
				count={n}
				geo={coinGeo}
				mat={goldMat}
				write={(i, o) => {
					o.position.set((rnd('cf', i) - 0.5) * size, level + 0.05 + Math.sin(frame * 0.08 + i) * 0.08, (rnd('cf', i + 1) - 0.5) * size);
					o.rotation.set(rnd('cf', i + 2) + Math.sin(frame * 0.05 + i) * 0.2, 0, rnd('cf', i + 3));
					o.scale.setScalar(1.4);
				}}
			/>
		</group>
	);
const sparkMat = new THREE.MeshBasicMaterial({toneMapped: false});
/**
 * Fireworks over the skyline (25): each shell climbs on a trail, then bursts into a sphere of sparks that falls and
 * fades. Bursts never light the screen white: each adds a small coloured light that eases in and out.
 */
export const Fireworks: React.FC<{frame: number; at: number; shells?: number; every?: number; center?: Vec3; spread?: number; height?: number}> = ({frame, at, shells = 12, every = 14, center = [0, 0, -60], spread = 160, height = 110}) => {
	const COLS = ['#FF4A3A', '#FFD23A', '#4AD0FF', '#7AFF6A', '#FF7AE0', '#FFFFFF'];
	const per = 60;
	const specs = Array.from({length: shells}, (_, s) => ({s, t0: at + s * every, x: center[0] + (rnd('fw', s) - 0.5) * spread, z: center[2] + (rnd('fw', s + 1) - 0.5) * 60, h: height * (0.7 + rnd('fw', s + 2) * 0.4), col: COLS[s % COLS.length]!}));
	return (
		<group>
			<LiveInstances
				count={shells * per}
				geo={sphG}
				mat={sparkMat}
				write={(i, o, c) => {
					const sp = specs[Math.floor(i / per)]!;
					const k = i % per;
					const t = (frame - sp.t0) / FPS;
					if (t < 0) return false;
					const rise = 1.0;
					c.set(sp.col);
					if (t < rise) {
						if (k > 2) return false;
						o.position.set(sp.x, sp.h * (1 - (1 - t / rise) ** 2) - k * 2, sp.z);
						o.scale.setScalar(1.2 * (1 - k * 0.3));
						return;
					}
					const u = t - rise;
					if (u > 2.4) return false;
					const th = rnd('fwk', i) * Math.PI * 2;
					const ph = Math.acos(2 * rnd('fwp', i) - 1);
					const v = 22 * (1 - Math.exp(-u * 2.5));
					o.position.set(sp.x + Math.sin(ph) * Math.cos(th) * v, sp.h + Math.cos(ph) * v - 4 * u * u, sp.z + Math.sin(ph) * Math.sin(th) * v);
					o.scale.setScalar(1.3 * smooth(u / 0.1) * (1 - smooth((u - 1.4) / 1.0)));
				}}
			/>
			{specs.map((sp) => {
				const u = (frame - sp.t0) / FPS - 1;
				const k = u < 0 ? 0 : smooth(u / 0.15) * (1 - smooth((u - 0.2) / 0.8));
				return k > 0.01 ? <pointLight key={sp.s} position={[sp.x, sp.h, sp.z]} color={sp.col} intensity={k * 400} distance={260} decay={1.2} /> : null;
			})}
		</group>
	);
};
const streakMat = new THREE.MeshBasicMaterial({color: '#BFD8F0', transparent: true, opacity: 0.6, toneMapped: false});
const flakeMat = new THREE.MeshBasicMaterial({color: '#FFFFFF', toneMapped: false});
/** Instant weather (27): rain streaks or snowflakes over the camera's area, filling in over about a second. */
export const Weather: React.FC<{frame: number; at: number; kind: 'rain' | 'snow'; center: Vec3; n?: number; area?: number; top?: number}> = ({frame, at, kind, center, n = 1400, area = 120, top = 60}) => {
	const k = smooth((frame - at) / 30);
	const snow = kind === 'snow';
	return (
		<LiveInstances
			count={n}
			geo={snow ? sphG : boxG}
			mat={snow ? flakeMat : streakMat}
			write={(i, o) => {
				if (rnd('wx', i) > k) return false;
				const v = snow ? 1.4 + rnd('wx', i + 1) : 24 + rnd('wx', i + 1) * 6;
				const u = ((((frame - at) / FPS) * v) / top + rnd('wx', i + 2)) % 1;
				const x = center[0] + (rnd('wx', i + 3) - 0.5) * area + (snow ? Math.sin(frame * 0.04 + i) * 1.2 : 0);
				const z = center[2] + (rnd('wx', i + 4) - 0.5) * area;
				o.position.set(x, center[1] + top * (1 - u), z);
				if (snow) o.scale.setScalar(0.35 * smooth(u / 0.05) * smooth((1 - u) / 0.05));
				else o.scale.set(0.05, 2.2 * smooth(u / 0.03) * smooth((1 - u) / 0.03), 0.05);
			}}
		/>
	);
};
