/**
 * CITY DETAILS (Dec 2026): a batch of new city props plus small details on every building.
 *
 * Every asset here is a list of PARTS (box / cyl / cone / ball, size, position, rotation, colour, optional glow).
 * The same part list can be drawn two ways:
 *   - as a React asset: <Parts parts={…} p r /> (one merged, vertex-coloured mesh + one glow mesh; cached), or
 *   - merged into the big procedural <City> (kit/City3D.tsx) through `stamp(sink, parts, x, y, z, ry)`, so hundreds
 *     of copies still cost no extra draw calls.
 *
 * New city props (all exported as part lists in CITY_PROPS and as ready components below):
 *   cafe table + parasol, vending machine, dumpster, utility cabinet, news kiosk, flower stall, fruit stand,
 *   fountain, statue on a plinth, street clock, EV charger, bike-share dock, parking sign, planter box,
 *   bin pair, sandwich board, ATM pod, phone charging post, tree pit with grate, recycling bank, mail drop,
 *   construction fence, tower crane, portable toilet, skip bin, shipping-container café.
 * Building details (applied to every building of <City> by `buildingDetails`, and to every <StreetBuilding> /
 *   StoreRow shop through <FacadeDetails> / <RoofDetails>): floor bands, entrance canopies and doors, wall lamps,
 *   house numbers, drainpipes, window AC units, fire escapes, balconies, flower boxes, blade signs, shutters,
 *   security cameras, satellite dishes, antennas with blinking red beacons, solar panels, roof stair huts,
 *   skylights, vent fans, chimneys, roof gardens, roof railings, glass-tower fins, crown lights and window-washer
 *   gondolas.
 * Everything is seeded (pure function of position / seed), so a shot always looks the same.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Vec3} from './materials';

/* ───────── parts ───────── */
export type Glow = 'lamp' | 'beacon';
export type Part = {k: 'box' | 'cyl' | 'cone' | 'ball'; s: number[]; p: Vec3; r?: Vec3; c: string; glow?: Glow};
export const box = (s: Vec3, p: Vec3, c: string, r?: Vec3, glow?: Glow): Part => ({k: 'box', s, p, c, r, glow});
/** s = [radiusTop, radiusBottom, height, segments] */
export const cyl = (rt: number, rb: number, h: number, p: Vec3, c: string, r?: Vec3, seg = 8, glow?: Glow): Part => ({k: 'cyl', s: [rt, rb, h, seg], p, c, r, glow});
export const cone = (rad: number, h: number, p: Vec3, c: string, r?: Vec3, seg = 8): Part => ({k: 'cone', s: [rad, h, seg], p, c, r});
export const ball = (rad: number, p: Vec3, c: string, sc?: Vec3, glow?: Glow): Part => ({k: 'ball', s: [rad, ...(sc ?? [1, 1, 1])], p, c, glow});

const R = (s: string) => random(`cdet-${s}`);
const pickR = <T,>(arr: readonly T[], s: string): T => arr[Math.floor(R(s) * arr.length) % arr.length]!;

const baseGeo = (pt: Part): THREE.BufferGeometry => {
	switch (pt.k) {
		case 'box':
			return new THREE.BoxGeometry(pt.s[0], pt.s[1], pt.s[2]);
		case 'cyl':
			return new THREE.CylinderGeometry(pt.s[0], pt.s[1], pt.s[2], pt.s[3] ?? 8);
		case 'cone':
			return new THREE.ConeGeometry(pt.s[0], pt.s[1], pt.s[2] ?? 8);
		case 'ball': {
			const g = new THREE.IcosahedronGeometry(pt.s[0], 1);
			g.scale(pt.s[1] ?? 1, pt.s[2] ?? 1, pt.s[3] ?? 1);
			return g;
		}
	}
};
const tmpC = new THREE.Color();
/** One part as a non-indexed geometry with position, normal, uv (pinned) and colour, placed in the asset's frame
 *  and then in the world frame (x, y, z, ry). */
const partGeo = (pt: Part, x = 0, y = 0, z = 0, ry = 0): THREE.BufferGeometry => {
	let g = baseGeo(pt);
	if (pt.r) g.rotateX(pt.r[0]).rotateY(pt.r[1]).rotateZ(pt.r[2]);
	g.translate(pt.p[0], pt.p[1], pt.p[2]);
	if (ry) g.rotateY(ry);
	g.translate(x, y, z);
	if (g.index) g = g.toNonIndexed();
	const n = g.attributes.position!.count;
	tmpC.set(pt.c);
	const col = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) col.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.01), 2));
	return g;
};

/** Where merged city geometry goes: plain parts, warm lamp glow, red blinking beacons. */
export type Sink = {props: THREE.BufferGeometry[]; heads: THREE.BufferGeometry[]; beacons: THREE.BufferGeometry[]};
export const newSink = (): Sink => ({props: [], heads: [], beacons: []});
/** Merge a part list into the city sink at (x, y, z), turned by ry. */
export const stamp = (sink: Sink, parts: Part[], x: number, y: number, z: number, ry = 0) => {
	for (const pt of parts) (pt.glow === 'lamp' ? sink.heads : pt.glow === 'beacon' ? sink.beacons : sink.props).push(partGeo(pt, x, y, z, ry));
};
const mergeAll = (gs: THREE.BufferGeometry[]) => (gs.length ? mergeGeometries(gs) : null);

const partsCache = new Map<string, {solid: THREE.BufferGeometry | null; lamp: THREE.BufferGeometry | null; beacon: THREE.BufferGeometry | null}>();
const PART_MAT = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.82, envMapIntensity: 0.25});
const glowMats = new Map<string, THREE.MeshStandardMaterial>();
const glowMat = (kind: Glow, on: number) => {
	const k = `${kind}${Math.round(on * 10)}`;
	let m = glowMats.get(k);
	if (!m) {
		m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.5, emissive: new THREE.Color(kind === 'lamp' ? '#FFD58A' : '#FF2A1F'), emissiveIntensity: (kind === 'lamp' ? 0.15 : 0.3) + on * 1.9});
		glowMats.set(k, m);
	}
	return m;
};
/**
 * Draw a part list as one asset. `id` caches the merged geometry (give every distinct part list its own id).
 * `on` 0..1 lights the lamp parts (use 1 at night); beacons blink with `frame`.
 */
export const Parts: React.FC<{id: string; parts: Part[]; p?: Vec3; r?: number; s?: number; on?: number; frame?: number; shadow?: boolean}> = ({id, parts, p = [0, 0, 0], r = 0, s = 1, on = 0, frame = 0, shadow = true}) => {
	const g = useMemo(() => {
		const hit = partsCache.get(id);
		if (hit) return hit;
		const sk = newSink();
		stamp(sk, parts, 0, 0, 0, 0);
		const v = {solid: mergeAll(sk.props), lamp: mergeAll(sk.heads), beacon: mergeAll(sk.beacons)};
		partsCache.set(id, v);
		return v;
	}, [id, parts]);
	const blink = Math.sin(frame * 0.21) > 0.2 ? 1 : 0.15;
	return (
		<group position={p} rotation={[0, r, 0]} scale={s}>
			{g.solid ? <mesh geometry={g.solid} material={PART_MAT} castShadow={shadow} receiveShadow /> : null}
			{g.lamp ? <mesh geometry={g.lamp} material={glowMat('lamp', on)} /> : null}
			{g.beacon ? <mesh geometry={g.beacon} material={glowMat('beacon', blink)} /> : null}
		</group>
	);
};

/* ═════════════════ NEW CITY PROPS (front = +Z, origin on the ground) ═════════════════ */
const STEEL = '#2B3038';
const GREY = '#9AA0A8';
const WOOD = '#8A5A36';

export const cafeTable = (umb = '#C0533A'): Part[] => [
	cyl(0.04, 0.04, 0.72, [0, 0.36, 0], STEEL),
	cyl(0.38, 0.38, 0.04, [0, 0.74, 0], '#ECE8DF', undefined, 12),
	cyl(0.22, 0.25, 0.04, [0, 0.02, 0], STEEL, undefined, 10),
	...[-1, 1].flatMap((sx) => [
		box([0.42, 0.04, 0.42], [sx * 0.62, 0.45, 0], WOOD),
		box([0.42, 0.42, 0.04], [sx * 0.62, 0.68, sx * 0 - 0.2], WOOD),
		...[-1, 1].flatMap((a) => [-1, 1].map((b) => box([0.03, 0.45, 0.03], [sx * 0.62 + a * 0.18, 0.22, b * 0.18], STEEL))),
	]),
	cyl(0.025, 0.025, 1.6, [0, 1.5, 0], '#DADADA'),
	cone(1.25, 0.45, [0, 2.35, 0], umb, undefined, 8),
	ball(0.06, [0, 2.6, 0], '#F4F1EA'),
];
export const vendingMachine = (c = '#D23A2A'): Part[] => [
	box([0.95, 1.85, 0.75], [0, 0.925, 0], c),
	box([0.62, 1.2, 0.02], [-0.1, 1.1, 0.38], '#BFE6FF', undefined, 'lamp'),
	...[0, 1, 2, 3].flatMap((row) => [0, 1, 2].map((k) => box([0.12, 0.2, 0.04], [-0.3 + k * 0.2, 0.7 + row * 0.28, 0.4], pickR(['#F2C230', '#3DDC84', '#3E7CB1', '#E07B39', '#F4F1EA'], `vm${row}${k}`)))),
	box([0.18, 0.5, 0.03], [0.34, 1.15, 0.39], '#22262C'),
	box([0.55, 0.16, 0.06], [-0.1, 0.25, 0.39], '#15181C'),
	box([0.97, 0.1, 0.77], [0, 1.88, 0], '#F4F1EA'),
];
export const dumpster = (c = '#2E7D5B', open = false): Part[] => [
	box([1.9, 1.1, 1.1], [0, 0.65, 0], c),
	box([2.0, 0.08, 1.2], [0, 1.2, 0], c),
	box([1.95, 0.06, 0.6], open ? [0, 1.5, -0.55] : [0, 1.26, -0.28], '#1E2228', open ? [-1.2, 0, 0] : undefined),
	box([1.95, 0.06, 0.6], [0, 1.26, 0.28], '#1E2228'),
	...[-0.75, 0.75].flatMap((x) => [-0.4, 0.4].map((z) => cyl(0.08, 0.08, 0.06, [x, 0.08, z], '#111', [Math.PI / 2, 0, 0], 8))),
	box([0.6, 0.12, 0.02], [0, 0.85, 0.56], '#F4F1EA'),
	...(open ? [box([0.4, 0.3, 0.3], [0.3, 1.3, 0.1], '#6B4A2E', [0.3, 0.4, 0]), ball(0.22, [-0.4, 1.32, 0], '#2A2A2E')] : []),
];
export const utilityCabinet = (): Part[] => [
	box([0.9, 1.3, 0.45], [0, 0.65, 0], '#6E8B6A'),
	box([0.94, 0.05, 0.5], [0, 1.32, 0], '#5A7357'),
	box([0.02, 1.1, 0.02], [0, 0.65, 0.23], '#4E644B'),
	box([0.2, 0.16, 0.01], [0.22, 1.0, 0.231], '#F2C230'),
	box([0.25, 0.2, 0.01], [-0.25, 0.5, 0.231], '#F4F1EA'),
];
export const newsKiosk = (c = '#2E5E8C'): Part[] => [
	box([2.2, 2.3, 1.6], [0, 1.15, 0], c),
	box([2.6, 0.12, 2.2], [0, 2.45, 0.2], '#F4F1EA'),
	box([2.4, 0.4, 0.05], [0, 2.1, 0.82], '#F2C230'),
	box([1.6, 0.9, 0.04], [0, 1.25, 0.81], '#26303A'),
	...[0, 1, 2].flatMap((row) => [0, 1, 2, 3, 4].map((k) => box([0.24, 0.32, 0.03], [-0.75 + k * 0.38, 0.55 + row * 0.38, 0.85], pickR(['#C0392B', '#F4F1EA', '#3E7CB1', '#F2C230', '#8E5BA8', '#2B2F36'], `nk${row}${k}`), [-0.15, 0, 0]))),
	box([2.2, 0.5, 0.4], [0, 0.25, 0.95], '#3A3F47'),
];
export const flowerStall = (): Part[] => [
	box([2.0, 0.8, 0.9], [0, 0.4, 0], '#7A5434'),
	box([0.06, 2.0, 0.06], [-0.95, 1.0, 0.4], STEEL),
	box([0.06, 2.0, 0.06], [0.95, 1.0, 0.4], STEEL),
	box([2.3, 0.06, 1.3], [0, 2.05, 0.2], '#E9C46A', [0.2, 0, 0]),
	...Array.from({length: 10}, (_, k) => [
		cyl(0.14, 0.12, 0.28, [-0.8 + (k % 5) * 0.4, 0.94, -0.15 + Math.floor(k / 5) * 0.32], '#5A6470'),
		ball(0.2, [-0.8 + (k % 5) * 0.4, 1.18, -0.15 + Math.floor(k / 5) * 0.32], pickR(['#E05A8A', '#F2C230', '#E04A3A', '#F4F1EA', '#9B6BD0', '#F08C3A'], `fs${k}`)),
	]).flat(),
];
export const fruitStand = (): Part[] => [
	box([2.2, 0.85, 1.0], [0, 0.42, 0], '#5E8A4A'),
	box([2.2, 0.1, 1.0], [0, 0.9, 0.1], WOOD, [0.25, 0, 0]),
	...Array.from({length: 4}, (_, k) => box([0.5, 0.12, 0.8], [-0.8 + k * 0.53, 1.0, 0.1], pickR(['#E04A3A', '#F2C230', '#F08C3A', '#7CC04A'], `fr${k}`), [0.25, 0, 0])),
	box([0.05, 1.4, 0.05], [-1.05, 1.5, -0.45], STEEL),
	box([0.05, 1.4, 0.05], [1.05, 1.5, -0.45], STEEL),
	box([2.4, 0.05, 1.4], [0, 2.2, 0.05], '#F4F1EA', [0.18, 0, 0]),
	box([2.4, 0.05, 1.4], [0, 2.23, 0.05], '#3E7CB1', [0.18, 0, 0]),
];
export const fountain = (): Part[] => [
	cyl(3.0, 3.1, 0.5, [0, 0.25, 0], '#C9C2B4', undefined, 16),
	cyl(2.7, 2.7, 0.06, [0, 0.46, 0], '#5FA8D3', undefined, 16),
	cyl(0.4, 0.55, 1.6, [0, 1.1, 0], '#BDB6A8', undefined, 10),
	cyl(1.3, 0.9, 0.3, [0, 1.95, 0], '#C9C2B4', undefined, 14),
	cyl(1.15, 1.15, 0.05, [0, 2.08, 0], '#7FC1E6', undefined, 14),
	cyl(0.15, 0.2, 0.9, [0, 2.5, 0], '#BDB6A8', undefined, 8),
	ball(0.25, [0, 3.0, 0], '#BDB6A8'),
];
/** Generic figure statue (no real person): a bronze walker with a briefcase on a stone plinth. */
export const statue = (): Part[] => [
	box([2.0, 0.4, 2.0], [0, 0.2, 0], '#B5AE9F'),
	box([1.4, 1.6, 1.4], [0, 1.2, 0], '#CFC8B8'),
	box([0.9, 0.18, 0.04], [0, 1.3, 0.71], '#7A5C2E'),
	box([0.5, 0.9, 0.3], [0, 2.95, 0], '#6E5530'),
	box([0.18, 0.9, 0.2], [-0.13, 2.05, 0.1], '#6E5530', [0.25, 0, 0]),
	box([0.18, 0.9, 0.2], [0.13, 2.05, -0.1], '#6E5530', [-0.25, 0, 0]),
	ball(0.2, [0, 3.62, 0], '#6E5530'),
	box([0.14, 0.75, 0.14], [0.35, 2.95, 0.05], '#6E5530', [0, 0, 0.15]),
	box([0.14, 0.75, 0.14], [-0.35, 3.1, 0.15], '#6E5530', [-0.9, 0, -0.1]),
	box([0.45, 0.32, 0.12], [0.42, 2.45, 0.05], '#5E4628'),
];
export const streetClock = (): Part[] => [
	cyl(0.12, 0.16, 3.2, [0, 1.6, 0], STEEL),
	cyl(0.3, 0.3, 0.3, [0, 0.15, 0], STEEL),
	box([0.9, 0.9, 0.35], [0, 3.55, 0], STEEL),
	cyl(0.36, 0.36, 0.38, [0, 3.55, 0], '#F4F1EA', [Math.PI / 2, 0, 0], 16, 'lamp'),
	box([0.04, 0.26, 0.02], [0, 3.64, 0.2], '#111'),
	box([0.2, 0.04, 0.02], [0.08, 3.55, 0.2], '#111'),
	ball(0.08, [0, 4.08, 0], '#D9B23A'),
];
export const evCharger = (): Part[] => [
	box([0.5, 1.5, 0.35], [0, 0.75, 0], '#F4F1EA'),
	box([0.36, 0.3, 0.02], [0, 1.15, 0.18], '#3DDC84', undefined, 'lamp'),
	box([0.52, 0.12, 0.37], [0, 1.5, 0], '#3DA06B'),
	cyl(0.05, 0.05, 0.3, [0.2, 0.75, 0.25], '#1E2228', [Math.PI / 2, 0, 0], 6),
	box([0.6, 0.1, 0.45], [0, 0.05, 0], '#8A8F96'),
];
export const bikeDock = (bikes = 3, c = '#2E7BC4'): Part[] => [
	box([0.3, 1.2, 0.4], [-1.6, 0.6, 0], c),
	box([0.25, 0.3, 0.02], [-1.6, 0.95, 0.21], '#BFE6FF', undefined, 'lamp'),
	box([3.6, 0.1, 0.25], [0.2, 0.05, 0], '#3A3F46'),
	...Array.from({length: bikes}, (_, k) => {
		const x = -0.9 + k * 0.75;
		return [
			cyl(0.32, 0.32, 0.05, [x, 0.34, 0.5], '#1A1A1A', [0, Math.PI / 2, Math.PI / 2], 10),
			cyl(0.32, 0.32, 0.05, [x, 0.34, -0.5], '#1A1A1A', [0, Math.PI / 2, Math.PI / 2], 10),
			box([0.05, 0.05, 1.0], [x, 0.55, 0], c, [0.15, 0, 0]),
			box([0.05, 0.5, 0.05], [x, 0.6, -0.25], c),
			box([0.18, 0.05, 0.25], [x, 0.88, -0.25], '#1A1A1A'),
			box([0.45, 0.04, 0.04], [x, 0.95, 0.42], '#1A1A1A'),
		];
	}).flat(),
];
export const parkingSign = (): Part[] => [cyl(0.04, 0.04, 2.6, [0, 1.3, 0], GREY, undefined, 6), box([0.55, 0.55, 0.04], [0, 2.4, 0], '#2E62B5'), box([0.25, 0.35, 0.01], [0, 2.4, 0.025], '#F4F1EA'), box([0.5, 0.3, 0.03], [0, 1.95, 0], '#F4F1EA')];
export const planterBox = (green = '#4E8F45'): Part[] => [box([1.6, 0.6, 0.7], [0, 0.3, 0], '#8C8579'), box([1.5, 0.08, 0.6], [0, 0.6, 0], '#5A4030'), ball(0.38, [-0.45, 0.85, 0], green, [1, 0.8, 1]), ball(0.42, [0.1, 0.9, 0], green, [1, 0.85, 1]), ball(0.32, [0.55, 0.8, 0], '#5DA352', [1, 0.8, 1]), ball(0.1, [0.25, 1.15, 0.2], '#E05A8A')];
export const binPair = (): Part[] => [cyl(0.28, 0.24, 0.95, [-0.32, 0.475, 0], '#3A6E4A', undefined, 10), cyl(0.3, 0.3, 0.06, [-0.32, 0.97, 0], '#2C5538', undefined, 10), cyl(0.28, 0.24, 0.95, [0.32, 0.475, 0], '#2E62B5', undefined, 10), cyl(0.3, 0.3, 0.06, [0.32, 0.97, 0], '#234C8C', undefined, 10)];
export const sandwichBoard = (c = '#2B2F36'): Part[] => [box([0.6, 0.9, 0.04], [0, 0.48, 0.16], c, [-0.32, 0, 0]), box([0.6, 0.9, 0.04], [0, 0.48, -0.16], c, [0.32, 0, 0]), box([0.46, 0.08, 0.01], [0, 0.66, 0.2], '#F4F1EA', [-0.32, 0, 0]), box([0.38, 0.06, 0.01], [0, 0.48, 0.26], '#F2C230', [-0.32, 0, 0]), box([0.42, 0.06, 0.01], [0, 0.32, 0.31], '#F4F1EA', [-0.32, 0, 0])];
export const atmPod = (): Part[] => [box([1.0, 2.3, 0.9], [0, 1.15, 0], '#3E4A5A'), box([0.6, 0.45, 0.02], [0, 1.4, 0.46], '#7FD3FF', undefined, 'lamp'), box([0.5, 0.18, 0.15], [0, 1.0, 0.5], '#22262C'), box([1.05, 0.35, 0.95], [0, 2.3, 0], '#3DDC84'), box([0.8, 0.2, 0.01], [0, 2.3, 0.48], '#F4F1EA')];
export const chargePost = (): Part[] => [cyl(0.12, 0.14, 1.2, [0, 0.6, 0], '#2E3440', undefined, 8), box([0.2, 0.3, 0.04], [0, 1.0, 0.12], '#3DDC84', undefined, 'lamp'), cyl(0.18, 0.18, 0.05, [0, 1.22, 0], '#F2C230', undefined, 8)];
export const treePit = (): Part[] => [box([1.4, 0.04, 1.4], [0, 0.02, 0], '#3A3F46'), box([1.0, 0.05, 1.0], [0, 0.03, 0], '#5A4030'), ...[-0.55, 0.55].map((x) => box([0.06, 1.2, 0.06], [x, 0.6, 0], '#3A3F46')), box([1.16, 0.06, 0.06], [0, 1.1, 0], '#3A3F46')];
export const recycleBank = (): Part[] => [0, 1, 2].flatMap((k) => [box([1.0, 1.6, 1.0], [(k - 1) * 1.1, 0.8, 0], ['#2E7D5B', '#2E62B5', '#C9A227'][k]!), cyl(0.15, 0.15, 0.04, [(k - 1) * 1.1, 1.3, 0.51], '#1A1A1A', [Math.PI / 2, 0, 0], 10), box([1.02, 0.08, 1.02], [(k - 1) * 1.1, 1.62, 0], '#3A3F46')]);
export const mailDrop = (): Part[] => [box([0.55, 1.1, 0.5], [0, 0.55, 0], '#2E5BA8'), cyl(0.28, 0.28, 0.5, [0, 1.1, 0], '#2E5BA8', [Math.PI / 2, 0, 0], 12), box([0.35, 0.04, 0.02], [0, 0.95, 0.26], '#111'), box([0.3, 0.12, 0.01], [0, 0.65, 0.26], '#F4F1EA')];
export const constructionFence = (len = 8): Part[] => {
	const ps: Part[] = [];
	const n = Math.max(1, Math.round(len / 2.2));
	for (let k = 0; k < n; k++) {
		const x = (k - (n - 1) / 2) * 2.2;
		ps.push(box([2.15, 1.9, 0.04], [x, 1.1, 0], k % 3 === 1 ? '#F2C230' : '#E9E6DD'));
		ps.push(box([0.4, 0.15, 0.25], [x - 1.08, 0.08, 0], '#3A3F46'));
		if (k % 3 === 1) ps.push(box([1.2, 0.3, 0.01], [x, 1.3, 0.03], '#2B2F36'));
	}
	return ps;
};
export const portableToilet = (c = '#2E62B5'): Part[] => [box([1.1, 2.2, 1.1], [0, 1.1, 0], c), box([1.15, 0.15, 1.15], [0, 2.28, 0], '#F4F1EA'), box([0.8, 1.8, 0.02], [0, 1.0, 0.56], shadeHex(c, 0.8)), box([0.2, 0.06, 0.01], [0.25, 1.3, 0.575], '#C0392B')];
export const skipBin = (): Part[] => [box([3.6, 0.3, 1.8], [0, 0.2, 0], '#E0A93B'), box([4.2, 1.2, 0.08], [0, 0.9, 0.9], '#E0A93B', [-0.25, 0, 0]), box([4.2, 1.2, 0.08], [0, 0.9, -0.9], '#E0A93B', [0.25, 0, 0]), box([0.08, 1.2, 1.8], [-1.95, 0.9, 0], '#E0A93B'), box([0.08, 1.2, 1.8], [1.95, 0.9, 0], '#E0A93B'), box([1.2, 0.5, 0.6], [-0.6, 1.3, 0], '#8B5A35', [0.2, 0.3, 0.1]), box([0.8, 0.4, 0.8], [0.8, 1.25, 0.1], '#9AA0A8', [0, 0.6, 0.2])];
export const containerCafe = (): Part[] => [
	box([6.0, 2.6, 2.4], [0, 1.3, 0], '#2E7D5B'),
	...Array.from({length: 12}, (_, k) => box([0.05, 2.5, 0.06], [-2.75 + k * 0.5, 1.3, 1.21], '#24644A')),
	box([3.0, 1.2, 0.05], [0.6, 1.45, 1.24], '#FFE2A8', undefined, 'lamp'),
	box([3.4, 0.08, 1.4], [0.6, 2.2, 1.9], '#F4F1EA', [0.15, 0, 0]),
	box([3.2, 0.1, 0.5], [0.6, 1.0, 1.5], WOOD),
	box([1.6, 0.45, 0.06], [-1.9, 2.25, 1.24], '#F2C230'),
	...cafeTable('#3E7CB1').map((pt) => ({...pt, p: [pt.p[0] - 1.6, pt.p[1], pt.p[2] + 3.2] as Vec3})),
];
/** Tower crane: mast, cab, jib (turned by `slew` radians), counterweight and a hook. */
export const towerCrane = (h = 40, slew = 0.6): Part[] => {
	const ps: Part[] = [box([4, 1, 4], [0, 0.5, 0], '#8A8F96')];
	for (let y = 1; y < h; y += 3) {
		for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]] as const) ps.push(box([0.14, 3, 0.14], [x, y + 1.5, z], '#F2C230'));
		ps.push(box([1.9, 0.12, 0.12], [0, y + 3, -0.9], '#F2C230'));
		ps.push(box([1.9, 0.12, 0.12], [0, y + 3, 0.9], '#F2C230'));
		ps.push(box([0.12, 0.12, 1.9], [-0.9, y + 3, 0], '#F2C230'));
		ps.push(box([0.12, 0.12, 1.9], [0.9, y + 3, 0], '#F2C230'));
		ps.push(box([0.1, 3.4, 0.1], [0, y + 1.5, -0.9], '#E0B020', [0, 0, 0.56]));
	}
	const c = Math.cos(slew);
	const s = Math.sin(slew);
	const at = (u: number, y: number): Vec3 => [c * u, y, -s * u];
	ps.push(box([2.2, 2.0, 2.2], at(0, h + 1), '#F2C230'));
	ps.push(box([1.4, 1.2, 1.2], [...at(1.6, h + 1.2)] as Vec3, '#BFE6FF', [0, slew, 0]));
	ps.push(box([30, 0.9, 0.9], at(12, h + 2.4), '#F2C230', [0, slew, 0]));
	ps.push(box([9, 0.8, 0.8], at(-5.5, h + 2.4), '#F2C230', [0, slew, 0]));
	ps.push(box([2.4, 2.0, 1.6], at(-8.5, h + 1.4), '#8A8F96', [0, slew, 0]));
	ps.push(box([0.3, 5, 0.3], at(0, h + 5), '#F2C230'));
	ps.push(box([0.05, 14, 0.05], at(18, h - 5), '#2B2F36'));
	ps.push(box([0.4, 0.5, 0.25], at(18, h - 12.2), '#C0392B'));
	ps.push(ball(0.25, at(0, h + 7.6), '#FF3B30', undefined, 'beacon'));
	ps.push(ball(0.25, at(26.5, h + 3), '#FF3B30', undefined, 'beacon'));
	return ps;
};
const shadeHex = (hex: string, f: number) => `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;

/** Every new prop by name, for galleries and for scattering. */
export const CITY_PROPS: Record<string, () => Part[]> = {
	cafeTable: () => cafeTable(),
	vendingMachine: () => vendingMachine(),
	dumpster: () => dumpster(),
	dumpsterOpen: () => dumpster('#3E7CB1', true),
	utilityCabinet,
	newsKiosk: () => newsKiosk(),
	flowerStall,
	fruitStand,
	fountain,
	statue,
	streetClock,
	evCharger,
	bikeDock: () => bikeDock(),
	parkingSign,
	planterBox: () => planterBox(),
	binPair,
	sandwichBoard: () => sandwichBoard(),
	atmPod,
	chargePost,
	treePit,
	recycleBank,
	mailDrop,
	constructionFence: () => constructionFence(),
	portableToilet: () => portableToilet(),
	skipBin,
	containerCafe,
	towerCrane: () => towerCrane(),
};
export type CityPropName = keyof typeof CITY_PROPS;
/** One new prop as a ready component: <CityProp name="fountain" p={[0, 0.14, -4]} />. */
export const CityProp: React.FC<{name: CityPropName; p?: Vec3; r?: number; s?: number; on?: number; frame?: number}> = ({name, ...rest}) => {
	const parts = useMemo(() => CITY_PROPS[name]!(), [name]);
	return <Parts id={`prop-${name}`} parts={parts} {...rest} />;
};

/* ═════════════════ BUILDING DETAILS ═════════════════ */
export type BuildingSpec = {
	/** centre of the footprint, ground level */
	x: number;
	z: number;
	w: number;
	d: number;
	/** height of the main body top (roof level) */
	top: number;
	/** ground floor is a shop (dark glass + awnings) */
	shop: boolean;
	glass: boolean;
	/** which sides face streets: sx = -1|1 (x side), sz = -1|1 (z side) */
	sx: 1 | -1;
	sz: 1 | -1;
	tint: string;
	key: string;
};
const AC_C = '#C9CDD2';
const DOOR = ['#3A2A1C', '#2B2F36', '#6B2E2A', '#2E4A6B', '#2E5B3E'];
const BOX_C = ['#E05A8A', '#F2C230', '#E04A3A', '#9B6BD0', '#F4F1EA'];
const BLADE = ['#C0392B', '#2E62B5', '#2E7D5B', '#8E5BA8', '#E0A93B', '#1E2228'];

/** A face helper: place local (u along the face, v up, n out of the face) on a street side of the building. */
const faceOf = (b: BuildingSpec, side: 'x' | 'z') => {
	const half = side === 'z' ? b.d / 2 : b.w / 2;
	const span = side === 'z' ? b.w : b.d;
	const s = side === 'z' ? b.sz : b.sx;
	const at = (u: number, v: number, n: number): Vec3 => (side === 'z' ? [b.x + u, v, b.z + s * (half + n)] : [b.x + s * (half + n), v, b.z + u]);
	/** yaw that turns a +Z-facing asset to face out of this side */
	const yaw = side === 'z' ? (s > 0 ? 0 : Math.PI) : s > 0 ? Math.PI / 2 : -Math.PI / 2;
	return {at, yaw, span};
};

/**
 * All the small details for one building of the procedural <City>, merged into the sink. Every building gets
 * floor bands (or glass fins), a door with a canopy and wall lamp, a house number, a drainpipe and roof details;
 * most get a few more (AC units, fire escape, balconies, flower boxes, blade sign, camera, dish, antenna with a
 * blinking beacon, solar panels, stair hut, skylights, vent fans, chimney, roof garden, railing, crown light,
 * window-washer gondola). `near` adds the facade-level pieces (cheap far away to skip).
 */
export const buildingDetails = (sink: Sink, b: BuildingSpec, near: boolean) => {
	const k = (s: string) => R(`${b.key}${s}`);
	const P = (parts: Part[], x: number, y: number, z: number, ry = 0) => stamp(sink, parts, x, y, z, ry);
	const H = b.top;
	const body = new THREE.Color(b.tint);
	const darker = `#${body.clone().multiplyScalar(0.82).getHexString()}`;
	const lighter = `#${body.clone().multiplyScalar(1.12).getHexString()}`;
	const fz = faceOf(b, 'z');
	const fx = faceOf(b, 'x');
	const groundTop = b.shop ? 4.4 : 0.18;

	/* 1. floor bands (stone) or vertical fins (glass): one wrap-around box per band so it shows on every side */
	if (!b.glass) {
		const every = 3 + Math.floor(k('be') * 3);
		for (let n = 1, y = groundTop + every * 3.5; y < H - 3 && n <= 6; y += every * 3.5, n++) P([box([b.w + 0.36, 0.28, b.d + 0.36], [0, 0, 0], lighter)], b.x, y, b.z);
		P([box([b.w + 0.3, 0.5, b.d + 0.3], [0, 0, 0], darker)], b.x, groundTop + 0.25, b.z);
	} else {
		const fins = Math.max(2, Math.floor(b.w / 3));
		for (let n = 0; n <= fins; n++) {
			const u = -b.w / 2 + (n * b.w) / fins;
			const ff = box([0.22, H - groundTop, 0.35], [0, (H - groundTop) / 2, 0], '#D8DEE6');
			P([ff], ...(fz.at(u, groundTop, 0.12) as [number, number, number]));
		}
		/* crown light ring at the top: glows at night */
		P([box([b.w + 0.6, 0.35, b.d + 0.6], [0, 0, 0], '#EAF6FF', undefined, 'lamp')], b.x, H - 1.2, b.z);
	}

	/* 2. ground floor: entrance on the z street face (door + canopy + wall lamps + number) */
	if (near) {
		const du = (k('du') - 0.5) * (b.w - 5);
		const dc = pickR(DOOR, `${b.key}dc`);
		const ent: Part[] = b.shop
			? [box([1.3, 2.4, 0.08], [0, 1.38, 0.05], dc), box([1.6, 0.12, 0.12], [0, 2.62, 0.08], '#C9A227')]
			: [
					box([1.8, 2.6, 0.12], [0, 1.48, 0.06], dc),
					box([2.0, 0.2, 0.3], [0, 2.86, 0.15], darker),
					box([2.6, 0.12, 1.4], [0, 3.1, 0.7], '#3A3F47'),
					cyl(0.04, 0.04, 0.9, [-1.1, 2.75, 1.2], STEEL, [0.9, 0, 0], 4),
					cyl(0.04, 0.04, 0.9, [1.1, 2.75, 1.2], STEEL, [0.9, 0, 0], 4),
					box([2.4, 0.15, 1.0], [0, 0.25, 0.5], '#B5B0A4'),
				];
		P(ent, ...(fz.at(du, 0.18, 0) as [number, number, number]), fz.yaw);
		/* wall lamps either side of the door */
		for (const s of [-1, 1]) P([box([0.18, 0.3, 0.18], [0, 0, 0.1], '#22262C'), box([0.14, 0.2, 0.12], [0, -0.05, 0.22], '#FFF4D6', undefined, 'lamp')], ...(fz.at(du + s * 1.5, 2.6, 0) as [number, number, number]), fz.yaw);
		/* house number plaque */
		P([box([0.5, 0.32, 0.04], [0, 0, 0.02], '#F4F1EA'), box([0.3, 0.14, 0.01], [0, 0, 0.045], '#1E2228')], ...(fz.at(du + 1.3, 2.2, 0) as [number, number, number]), fz.yaw);
		/* drainpipe down a corner */
		P([cyl(0.09, 0.09, H - 0.2, [0, (H - 0.2) / 2, 0], '#5A6068', undefined, 6), box([0.3, 0.1, 0.3], [0, 0.08, 0.1], '#5A6068')], ...(fz.at(b.w / 2 - 0.3, 0.18, 0.1) as [number, number, number]), fz.yaw);
		/* blade sign on shops (lit at night) */
		if (b.shop && k('bl') < 0.7) {
			const bc = pickR(BLADE, `${b.key}blc`);
			P([box([0.08, 0.08, 0.6], [0, 0, 0.3], STEEL), box([0.12, 1.6, 0.9], [0, -0.2, 0.95], bc), box([0.14, 1.3, 0.7], [0, -0.2, 0.95], '#FFE7B0', undefined, 'lamp')], ...(fz.at(-b.w / 2 + 1.0, 5.6, 0) as [number, number, number]), fz.yaw);
		}
		/* security camera on a corner + utility meter box */
		if (k('cam') < 0.6) P([box([0.1, 0.1, 0.35], [0, 0, 0.18], '#E8E8E8'), box([0.18, 0.16, 0.4], [0, -0.1, 0.45], '#F4F4F4', [0.35, 0, 0]), box([0.05, 0.05, 0.02], [0, -0.13, 0.66], '#FF3B30', undefined, 'beacon')], ...(fz.at(-b.w / 2 + 0.5, 3.6, 0) as [number, number, number]), fz.yaw);
		P([box([0.6, 0.8, 0.22], [0, 0, 0.11], '#8A8F96'), box([0.2, 0.2, 0.02], [0, 0.15, 0.23], '#F4F1EA')], ...(fx.at((k('mb') - 0.5) * (b.d - 4), 1.2, 0) as [number, number, number]), fx.yaw);

		/* 3. facade pieces on the upper floors (not on glass towers) */
		if (!b.glass) {
			const floors = Math.min(12, Math.floor((H - groundTop) / 3.5));
			const cols = Math.max(2, Math.round(b.w / 3.6));
			/* window AC units and flower boxes */
			for (let f = 0; f < floors; f++)
				for (let c = 0; c < cols; c++) {
					const u = -b.w / 2 + (c + 0.5) * (b.w / cols);
					const v = groundTop + f * 3.5 + 0.9;
					const q = k(`w${f}-${c}`);
					if (q < 0.12) P([box([0.75, 0.5, 0.5], [0, 0, 0.25], AC_C), box([0.6, 0.06, 0.02], [0, 0.05, 0.51], '#7D828A'), box([0.6, 0.06, 0.02], [0, -0.1, 0.51], '#7D828A')], ...(fz.at(u, v, 0) as [number, number, number]), fz.yaw);
					else if (q < 0.24 && H < 60) P([box([1.6, 0.3, 0.35], [0, 0, 0.18], '#7A5434'), ball(0.22, [-0.45, 0.25, 0.2], '#4E8F45', [1.4, 0.7, 0.8]), ball(0.22, [0.4, 0.25, 0.2], '#5DA352', [1.4, 0.7, 0.8]), ball(0.09, [0, 0.35, 0.3], pickR(BOX_C, `${b.key}fl${f}${c}`))], ...(fz.at(u, v - 0.3, 0) as [number, number, number]), fz.yaw);
					else if (q > 0.9) P([box([0.75, 0.5, 0.5], [0, 0, 0.25], AC_C)], ...(fx.at(u * (b.d / b.w), v, 0) as [number, number, number]), fx.yaw);
				}
			/* fire escape on the x side of mid-rises */
			if (H > 14 && H < 70 && k('fe') < 0.55) {
				const fe: Part[] = [];
				for (let f = 1; f < floors; f++) {
					const y = groundTop - 4.2 + f * 3.5;
					fe.push(box([3.4, 0.08, 1.1], [0, y, 0.55], '#2B2F36'));
					fe.push(box([3.4, 0.9, 0.04], [0, y + 0.45, 1.1], '#2B2F36'));
					fe.push(box([0.08, 3.9, 0.5], [f % 2 ? -0.8 : 0.8, y + 1.75, 0.6], '#3A3F46', [0, 0, f % 2 ? -0.75 : 0.75]));
				}
				P(fe, ...(fx.at((k('fu') - 0.5) * (b.d - 6), 4.4, 0) as [number, number, number]), fx.yaw);
			}
			/* balconies on residential plaster-ish buildings */
			if (!b.shop && k('bc') < 0.5)
				for (let f = 1; f < Math.min(floors, 8); f += 2) {
					const u = (k(`bu${f}`) - 0.5) * (b.w - 4);
					P([box([2.4, 0.15, 1.1], [0, 0, 0.55], '#D6D0C4'), box([2.4, 0.9, 0.05], [0, 0.5, 1.08], '#2B2F36'), box([0.05, 0.9, 1.1], [-1.18, 0.5, 0.55], '#2B2F36'), box([0.05, 0.9, 1.1], [1.18, 0.5, 0.55], '#2B2F36'), ball(0.25, [0.8, 0.35, 0.6], '#4E8F45')], ...(fz.at(u, groundTop + f * 3.5, 0) as [number, number, number]), fz.yaw);
				}
			/* shutters beside a few windows on low buildings */
			if (H < 25 && k('sh') < 0.5) {
				const sc = pickR(['#2E5B3E', '#2E4A6B', '#6B2E2A', '#3A3F47'], `${b.key}shc`);
				for (let f = 0; f < floors; f++)
					for (let c = 0; c < cols; c++) {
						const u = -b.w / 2 + (c + 0.5) * (b.w / cols);
						for (const s of [-1, 1]) P([box([0.45, 1.6, 0.06], [0, 0, 0.03], sc)], ...(fz.at(u + s * 1.25, groundTop + f * 3.5 + 1.8, 0) as [number, number, number]), fz.yaw);
					}
			}
		} else if (k('gd') < 0.45) {
			/* window-washer gondola hanging on a glass tower */
			const y = groundTop + 12 + k('gy') * (H - groundTop - 20);
			P([box([3.2, 0.9, 0.8], [0, 0, 0.5], '#E8E8E8'), box([3.2, 0.1, 0.8], [0, -0.45, 0.5], '#C0392B'), cyl(0.02, 0.02, H - y, [-1.4, (H - y) / 2, 0.5], '#2B2F36', undefined, 4), cyl(0.02, 0.02, H - y, [1.4, (H - y) / 2, 0.5], '#2B2F36', undefined, 4), box([0.3, 0.6, 0.3], [-0.6, 0.75, 0.5], '#F2C230'), ball(0.14, [-0.6, 1.2, 0.5], '#E8B48A')], ...(fz.at((k('gu') - 0.5) * (b.w - 4), y, 0.1) as [number, number, number]), fz.yaw);
		}
	}

	/* 4. roof details: every building gets a stair hut + vents; most get more */
	const RX = (u: number) => b.x + u * (b.w / 2 - 1.6);
	const RZ = (u: number) => b.z + u * (b.d / 2 - 1.6);
	const roof = H + 0.7;
	P([box([2.6, 2.6, 2.4], [0, 1.3, 0], darker), box([1.0, 2.0, 0.06], [0, 1.0, 1.23], pickR(DOOR, `${b.key}rd`)), box([2.9, 0.2, 2.7], [0, 2.7, 0], '#5A5E66')], RX(-0.55), roof, RZ(0.5));
	for (let v = 0; v < 2; v++) P([cyl(0.15, 0.15, 1.1, [0, 0.55, 0], '#8A8F96', undefined, 6), cyl(0.25, 0.25, 0.12, [0, 1.15, 0], '#5A5E66', undefined, 6)], RX(k(`vx${v}`) * 1.6 - 0.8), roof, RZ(k(`vz${v}`) * 1.6 - 0.8));
	const roll = k('roof');
	if (roll < 0.3) {
		/* solar panels in rows */
		for (let row = 0; row < 3; row++) for (let c = 0; c < 2; c++) P([box([2.4, 0.08, 1.3], [0, 0.6, 0], '#1E3A66', [-0.45, 0, 0]), box([2.42, 0.02, 1.32], [0, 0.65, 0], '#8FB4D6', [-0.45, 0, 0]), box([0.1, 0.5, 0.1], [0, 0.25, 0], '#8A8F96')], RX(0.15 + c * 0.6), roof, RZ(-0.75 + row * 0.5));
	} else if (roll < 0.5 && H < 50) {
		/* roof garden: planter beds, little trees, a bench */
		for (let n = 0; n < 4; n++) P([box([2.2, 0.5, 1.0], [0, 0.25, 0], '#8C8579'), ball(0.5, [-0.5, 0.75, 0], '#4E8F45', [1, 0.7, 1]), ball(0.45, [0.5, 0.75, 0], '#5DA352', [1, 0.7, 1])], RX(0.2 + (n % 2) * 0.6), roof, RZ(-0.7 + Math.floor(n / 2) * 0.7));
		P([cyl(0.08, 0.1, 1.4, [0, 0.7, 0], '#6B4A2E', undefined, 5), ball(0.9, [0, 1.9, 0], '#4E8F45')], RX(-0.2), roof, RZ(-0.6));
		P([box([1.6, 0.08, 0.5], [0, 0.45, 0], WOOD), box([1.6, 0.4, 0.08], [0, 0.7, -0.22], WOOD), box([0.08, 0.45, 0.45], [-0.7, 0.22, 0], STEEL), box([0.08, 0.45, 0.45], [0.7, 0.22, 0], STEEL)], RX(0.5), roof, RZ(0.75));
	} else if (roll < 0.7) {
		/* skylights + spinning-vent fan housings */
		for (let n = 0; n < 3; n++) P([box([1.6, 0.4, 1.2], [0, 0.2, 0], '#D6D0C4'), box([1.4, 0.06, 1.0], [0, 0.55, 0], '#9FC6E6', [0.3, 0, 0])], RX(0.6), roof, RZ(-0.7 + n * 0.55));
		P([cyl(0.7, 0.7, 0.8, [0, 0.4, 0], '#B9BEC6', undefined, 10), cyl(0.6, 0.6, 0.06, [0, 0.82, 0], '#4A4F57', undefined, 10), box([1.1, 0.05, 0.12], [0, 0.86, 0], '#2B2F36', [0, k('fan') * 3, 0])], RX(-0.1), roof, RZ(-0.6));
	}
	/* chimneys on low stone buildings */
	if (!b.glass && H < 30 && k('ch') < 0.55) for (let n = 0; n < 2; n++) P([box([0.9, 2.2, 0.9], [0, 1.1, 0], '#8B4A3A'), box([1.05, 0.2, 1.05], [0, 2.25, 0], '#5E3B30'), cyl(0.18, 0.18, 0.5, [0, 2.6, 0], '#3A3F46', undefined, 6)], RX(0.9 - n * 0.35), roof, RZ(-0.9));
	/* satellite dishes */
	if (k('sd') < 0.6) for (let n = 0; n < 1 + Math.floor(k('sn') * 3); n++) P([cyl(0.05, 0.05, 0.9, [0, 0.45, 0], '#8A8F96', undefined, 5), cyl(0.55, 0.05, 0.2, [0, 1.05, 0.1], '#ECECEC', [-0.9, 0, 0], 12), cyl(0.02, 0.02, 0.5, [0, 1.15, 0.35], '#5A5E66', [-0.9, 0, 0], 4)], RX(0.9 - n * 0.4), roof, RZ(0.9), k(`sy${n}`) * 6.28);
	/* antenna mast with a blinking red beacon on taller buildings */
	if (H > 35 || k('an') < 0.25) {
		const ah = 3 + k('ah') * (H > 80 ? 12 : 5);
		P([cyl(0.08, 0.14, ah, [0, ah / 2, 0], '#C9CDD2', undefined, 6), box([1.2, 0.06, 0.06], [0, ah * 0.6, 0], '#C9CDD2'), box([0.9, 0.06, 0.06], [0, ah * 0.8, 0], '#C9CDD2'), ball(0.2, [0, ah + 0.15, 0], '#FF3B30', undefined, 'beacon')], RX(0.75), roof, RZ(0.75));
	}
	/* roof railing on residential roofs */
	if (!b.glass && k('rr') < 0.45) {
		const rail: Part[] = [];
		const W = b.w - 0.4;
		const D = b.d - 0.4;
		rail.push(box([W, 0.06, 0.06], [0, 1.0, D / 2], '#3A3F46'), box([W, 0.06, 0.06], [0, 1.0, -D / 2], '#3A3F46'), box([0.06, 0.06, D], [W / 2, 1.0, 0], '#3A3F46'), box([0.06, 0.06, D], [-W / 2, 1.0, 0], '#3A3F46'));
		for (let n = -2; n <= 2; n++) rail.push(box([0.06, 1.0, 0.06], [(n * W) / 4, 0.5, D / 2], '#3A3F46'), box([0.06, 1.0, 0.06], [(n * W) / 4, 0.5, -D / 2], '#3A3F46'));
		P(rail, b.x, roof, b.z);
	}
	/* a flag pole on some fronts */
	if (near && k('fp') < 0.18 && H > 10) P([cyl(0.04, 0.04, 3, [0, 0, 1.4], '#D6D6D6', [Math.PI / 2 - 0.5, 0, 0], 5), box([1.4, 0.8, 0.02], [0.72, 0.85, 2.3], pickR(BLADE, `${b.key}fg`))], ...(fz.at(b.w / 2 - 1.2, 8, 0) as [number, number, number]), fz.yaw);
};

/* ═════════════════ SIDEWALK + LOT SCATTER for the procedural <City> ═════════════════ */
/** Street furniture round one city block (block centre cx, cz; block size bs). */
export const blockProps = (sink: Sink, cx: number, cz: number, bs: number, key: string) => {
	const k = (s: string) => R(`${key}${s}`);
	const e = bs / 2 - 1.1; // just inside the kerb
	/* each side: a run of street furniture spaced along the kerb, turned to face the road */
	const sides: Array<{at: (u: number) => Vec3; yaw: number}> = [
		{at: (u) => [cx + u, 0.18, cz + e], yaw: 0},
		{at: (u) => [cx + u, 0.18, cz - e], yaw: Math.PI},
		{at: (u) => [cx + e, 0.18, cz + u], yaw: Math.PI / 2},
		{at: (u) => [cx - e, 0.18, cz + u], yaw: -Math.PI / 2},
	];
	const pool: Array<() => Part[]> = [
		() => binPair(),
		() => parkingSign(),
		() => planterBox(),
		() => mailDrop(),
		() => utilityCabinet(),
		() => evCharger(),
		() => chargePost(),
		() => treePit(),
		() => sandwichBoard(pickR(['#2B2F36', '#2E5B3E', '#6B2E2A'], `${key}sb`)),
		() => vendingMachine(pickR(['#D23A2A', '#2E62B5', '#2E7D5B'], `${key}vmc`)),
		() => newsKiosk(pickR(['#2E5E8C', '#2E7D5B', '#8E5BA8'], `${key}nkc`)),
		() => bikeDock(2 + Math.floor(k('bd') * 3)),
		() => atmPod(),
		() => streetClock(),
		() => recycleBank(),
		() => cafeTable(pickR(['#C0533A', '#3E7CB1', '#E0A93B', '#5B8C5A'], `${key}ct`)),
		() => flowerStall(),
		() => fruitStand(),
	];
	sides.forEach((sd, si) => {
		for (let n = 0; n < 5; n++) {
			const u = -bs / 2 + 4 + n * ((bs - 8) / 4) + (k(`j${si}${n}`) - 0.5) * 2;
			if (Math.abs(u) < 2.5) continue; // keep block-middle crossings clear
			const pick = pool[Math.floor(k(`p${si}${n}`) * pool.length)]!;
			const [x, y, z] = sd.at(u);
			stamp(sink, pick(), x, y, z, sd.yaw);
		}
	});
	/* back-alley dumpster on a random side */
	const ds = sides[Math.floor(k('dside') * 4)]!;
	const [dx, dy, dz] = ds.at((k('dpos') - 0.5) * (bs - 10));
	stamp(sink, dumpster(pickR(['#2E7D5B', '#3E7CB1', '#6B4A2E'], `${key}dc`), k('dopen') < 0.3), dx, dy, dz, ds.yaw + Math.PI);
};
/** Fill an empty lot (centre x, z, size w x d) with a parking lot, a construction site or a pocket plaza. */
export const lotFill = (sink: Sink, x: number, z: number, w: number, d: number, key: string): Vec3[] => {
	const k = (s: string) => R(`${key}${s}`);
	const kind = k('kind');
	const cars: Vec3[] = [];
	if (kind < 0.4) {
		/* parking lot: asphalt pad, white bay lines, a ticket booth; cars returned for the caller to draw */
		stamp(sink, [box([w, 0.05, d], [0, 0.205, 0], '#4A4D52')], x, 0, z);
		for (let n = 0; n < 6; n++) {
			stamp(sink, [box([0.14, 0.02, 5], [0, 0.24, 0], '#ECECE6')], x - w / 2 + 1.5 + n * 2.8, 0, z - d / 2 + 3.2);
			stamp(sink, [box([0.14, 0.02, 5], [0, 0.24, 0], '#ECECE6')], x - w / 2 + 1.5 + n * 2.8, 0, z + d / 2 - 3.2);
			if (n < 5 && k(`c${n}a`) < 0.65) cars.push([x - w / 2 + 2.9 + n * 2.8, 0.23, z - d / 2 + 3.2]);
			if (n < 5 && k(`c${n}b`) < 0.65) cars.push([x - w / 2 + 2.9 + n * 2.8, 0.23, z + d / 2 - 3.2]);
		}
		stamp(sink, [box([1.6, 2.4, 1.6], [0, 1.4, 0], '#F2C230'), box([1.7, 0.15, 1.7], [0, 2.65, 0], '#2B2F36'), box([1.2, 0.8, 0.02], [0, 1.7, 0.81], '#BFE6FF', undefined, 'lamp')], x + w / 2 - 1.5, 0, z);
		stamp(sink, parkingSign(), x + w / 2 - 0.6, 0.18, z + 2.5);
	} else if (kind < 0.75) {
		/* construction site: dirt, fence round it, a tower crane, scaffold block, skip bin, portable toilet */
		stamp(sink, [box([w, 0.06, d], [0, 0.21, 0], '#9C7A55')], x, 0, z);
		stamp(sink, constructionFence(w), x, 0.18, z + d / 2 - 0.2);
		stamp(sink, constructionFence(w), x, 0.18, z - d / 2 + 0.2, Math.PI);
		stamp(sink, constructionFence(d), x + w / 2 - 0.2, 0.18, z, Math.PI / 2);
		stamp(sink, constructionFence(d), x - w / 2 + 0.2, 0.18, z, -Math.PI / 2);
		stamp(sink, towerCrane(30 + k('ch') * 25, k('slew') * 6.28), x - w / 4, 0.18, z - d / 4);
		const fl = 2 + Math.floor(k('fl') * 4);
		stamp(sink, [box([w * 0.5, fl * 3.2, d * 0.45], [0, (fl * 3.2) / 2, 0], '#B9B2A4')], x + w / 6, 0.2, z + d / 8);
		const sc: Part[] = [];
		for (let f = 0; f <= fl; f++) sc.push(box([w * 0.5 + 0.8, 0.08, 0.9], [0, f * 3.2, d * 0.225 + 0.5], '#E0A93B'));
		for (let n = 0; n <= 4; n++) sc.push(box([0.07, fl * 3.2 + 1, 0.07], [-(w * 0.25 + 0.4) + (n * (w * 0.5 + 0.8)) / 4, (fl * 3.2 + 1) / 2, d * 0.225 + 0.9], '#8A8F96'));
		stamp(sink, sc, x + w / 6, 0.2, z + d / 8);
		stamp(sink, skipBin(), x - w / 4, 0.2, z + d / 4);
		stamp(sink, portableToilet(pickR(['#2E62B5', '#2E7D5B', '#E07B39'], `${key}pt`)), x + w / 2 - 2, 0.2, z - d / 2 + 2);
	} else {
		/* pocket plaza: paving, fountain or statue, benches, planters, a container café */
		stamp(sink, [box([w, 0.05, d], [0, 0.205, 0], '#D9D2C2')], x, 0, z);
		stamp(sink, k('ft') < 0.5 ? fountain() : statue(), x, 0.23, z);
		for (const [ox, oz, ry] of [[-4.5, 0, Math.PI / 2], [4.5, 0, -Math.PI / 2], [0, -4.5, 0], [0, 4.5, Math.PI]] as const) stamp(sink, [box([1.8, 0.08, 0.5], [0, 0.45, 0], WOOD), box([1.8, 0.45, 0.08], [0, 0.7, -0.22], WOOD), box([0.1, 0.45, 0.45], [-0.8, 0.22, 0], STEEL), box([0.1, 0.45, 0.45], [0.8, 0.22, 0], STEEL)], x + ox, 0.23, z + oz, ry);
		for (const [ox, oz] of [[-w / 2 + 1.5, -d / 2 + 1.5], [w / 2 - 1.5, -d / 2 + 1.5], [-w / 2 + 1.5, d / 2 - 1.5], [w / 2 - 1.5, d / 2 - 1.5]] as const) stamp(sink, planterBox(), x + ox, 0.23, z + oz, Math.PI / 4);
		if (w > 13) stamp(sink, containerCafe(), x + w / 2 - 4, 0.23, z - d / 2 + 2.2, Math.PI);
	}
	return cars;
};
/** A park gets a fountain, paths, benches, a kiosk and a statue (centre cx, cz, size bs). */
export const parkDetails = (sink: Sink, cx: number, cz: number, bs: number) => {
	stamp(sink, [box([bs - 2, 0.03, 3], [0, 0.2, 0], '#D9CDB2'), box([3, 0.03, bs - 2], [0, 0.2, 0], '#D9CDB2')], cx, 0, cz);
	stamp(sink, fountain(), cx, 0.2, cz);
	for (const [ox, oz, ry] of [[-6, 2.2, Math.PI], [6, 2.2, Math.PI], [-6, -2.2, 0], [6, -2.2, 0], [2.2, 8, -Math.PI / 2], [-2.2, -8, Math.PI / 2]] as const) stamp(sink, [box([1.8, 0.08, 0.5], [0, 0.45, 0], WOOD), box([1.8, 0.45, 0.08], [0, 0.7, -0.22], WOOD), box([0.1, 0.45, 0.45], [-0.8, 0.22, 0], STEEL), box([0.1, 0.45, 0.45], [0.8, 0.22, 0], STEEL)], cx + ox, 0.2, cz + oz, ry);
	stamp(sink, statue(), cx + bs / 2 - 5, 0.2, cz - bs / 2 + 5);
	stamp(sink, newsKiosk('#2E7D5B'), cx - bs / 2 + 4, 0.2, cz + bs / 2 - 4, Math.PI);
	stamp(sink, binPair(), cx + 3, 0.2, cz + 2.4);
};

/* ═════════════════ React details for close-up buildings (StreetBuilding, StoreRow) ═════════════════ */
/**
 * Facade details for a close-up building whose front is the local +Z plane at z = 0, origin at the middle of the
 * front at pavement level: wall lamps by the door, house number, security camera, meter box, flower boxes,
 * shutters, a blade sign. `floors`, `floorH`, `base` (height where the upper floors start) place them.
 */
export const FacadeDetails: React.FC<{w: number; h: number; base?: number; floors?: number; floorH?: number; seed?: string; night?: boolean; frame?: number; shutters?: boolean; blade?: boolean; door?: number; lampGap?: number; meter?: boolean}> = ({w, h, base = 0, floors = 0, floorH = 3.2, seed = 'fd', night = false, frame = 0, shutters, blade, door = 0, lampGap = 0.75, meter = true}) => {
	const parts = useMemo(() => {
		const k = (s: string) => R(`${seed}${s}`);
		const ps: Part[] = [];
		const add = (list: Part[], x: number, y: number, z: number) => list.forEach((pt) => ps.push({...pt, p: [pt.p[0] + x, pt.p[1] + y, pt.p[2] + z]}));
		/* wall lamps + number by the door */
		for (const s of [-1, 1]) add([box([0.14, 0.24, 0.14], [0, 0, 0.07], '#22262C'), box([0.1, 0.16, 0.1], [0, -0.04, 0.16], '#FFF4D6', undefined, 'lamp')], door + s * lampGap, 2.45, 0);
		add([box([0.34, 0.22, 0.03], [0, 0, 0.015], '#F4F1EA'), box([0.2, 0.1, 0.01], [0, 0, 0.035], '#1E2228')], door + lampGap, 2.05, 0);
		if (k('cam') < 0.6) add([box([0.08, 0.08, 0.25], [0, 0, 0.12], '#E8E8E8'), box([0.13, 0.12, 0.3], [0, -0.07, 0.32], '#F4F4F4', [0.35, 0, 0]), box([0.04, 0.04, 0.02], [0, -0.1, 0.48], '#FF3B30', undefined, 'beacon')], -w / 2 + 0.35, Math.min(h - 0.5, 3.3), 0);
		if (meter) add([box([0.42, 0.56, 0.16], [0, 0, 0.08], '#8A8F96'), box([0.14, 0.14, 0.02], [0, 0.1, 0.17], '#F4F1EA')], w / 2 - 0.55, 0.9, 0);
		const cols = Math.max(2, Math.round(w / 2));
		const sh = shutters ?? k('sh') < 0.4;
		const shc = pickR(['#2E5B3E', '#2E4A6B', '#6B2E2A', '#3A3F47'], `${seed}shc`);
		for (let f = 0; f < floors; f++)
			for (let c = 0; c < cols; c++) {
				const u = -w / 2 + (w / cols) * (c + 0.5);
				const v = base + f * floorH;
				const q = k(`w${f}${c}`);
				if (q < 0.22) add([box([Math.max(0.6, Math.min(1.3, w / cols - 0.3)), 0.22, 0.28], [0, 0, 0.14], '#7A5434'), ball(0.16, [-0.3, 0.18, 0.15], '#4E8F45', [1.4, 0.7, 0.8]), ball(0.16, [0.3, 0.18, 0.15], '#5DA352', [1.4, 0.7, 0.8]), ball(0.07, [0, 0.26, 0.22], pickR(BOX_C, `${seed}fl${f}${c}`))], u, v + 0.6, 0);
				if (sh) for (const s of [-1, 1]) add([box([Math.min(0.4, (w / cols) * 0.22), 1.25, 0.05], [0, 0, 0.025], shc)], u + s * (w / cols) * 0.36, v + 1.5, 0);
			}
		if (blade ?? k('bl') < 0.5) {
			const bc = pickR(BLADE, `${seed}blc`);
			add([box([0.06, 0.06, 0.45], [0, 0, 0.22], STEEL), box([0.08, 1.1, 0.65], [0, -0.15, 0.72], bc), box([0.1, 0.9, 0.5], [0, -0.15, 0.72], '#FFE7B0', undefined, 'lamp')], -w / 2 + 0.6, Math.max(3.2, base + 0.6), 0);
		}
		return ps;
	}, [w, h, base, floors, floorH, seed, shutters, blade, door, lampGap, meter]);
	return <Parts id={`fd|${seed}|${w}|${h}|${base}|${floors}|${floorH}|${shutters}|${blade}|${door}|${lampGap}|${meter}`} parts={parts} on={night ? 1 : 0} frame={frame} />;
};
/** Roof details for a close-up building, origin at the middle of the roof (w x d): dish, antenna with a beacon,
 *  chimney, vent pipes, a small solar row or planter, depending on the seed. */
export const RoofDetails: React.FC<{w: number; d: number; seed?: string; frame?: number; night?: boolean}> = ({w, d, seed = 'rd', frame = 0, night = false}) => {
	const parts = useMemo(() => {
		const k = (s: string) => R(`${seed}${s}`);
		const ps: Part[] = [];
		const add = (list: Part[], x: number, y: number, z: number, ry = 0) =>
			list.forEach((pt) => {
				const c = Math.cos(ry);
				const s = Math.sin(ry);
				const [px, py, pz] = pt.p;
				ps.push({...pt, p: [x + px * c + pz * s, y + py, z - px * s + pz * c], r: ry ? [pt.r?.[0] ?? 0, (pt.r?.[1] ?? 0) + ry, pt.r?.[2] ?? 0] : pt.r});
			});
		const X = (u: number) => u * (w / 2 - 0.8);
		const Z = (u: number) => u * (d / 2 - 0.8);
		if (k('sd') < 0.7) add([cyl(0.04, 0.04, 0.6, [0, 0.3, 0], '#8A8F96', undefined, 5), cyl(0.38, 0.04, 0.14, [0, 0.72, 0.07], '#ECECEC', [-0.9, 0, 0], 12), cyl(0.015, 0.015, 0.35, [0, 0.8, 0.24], '#5A5E66', [-0.9, 0, 0], 4)], X(0.7), 0, Z(0.6), (k('sy') - 0.5) * 1.5);
		const ah = 1.8 + k('ah') * 2.5;
		add([cyl(0.04, 0.06, ah, [0, ah / 2, 0], '#C9CDD2', undefined, 6), box([0.9, 0.04, 0.04], [0, ah * 0.7, 0], '#C9CDD2'), box([0.6, 0.04, 0.04], [0, ah * 0.85, 0], '#C9CDD2'), ball(0.1, [0, ah + 0.08, 0], '#FF3B30', undefined, 'beacon')], X(-0.6), 0, Z(-0.4));
		if (k('ch') < 0.6) add([box([0.6, 1.3, 0.6], [0, 0.65, 0], '#8B4A3A'), box([0.7, 0.12, 0.7], [0, 1.35, 0], '#5E3B30')], X(-0.2), 0, Z(-0.7));
		for (let v = 0; v < 2; v++) add([cyl(0.08, 0.08, 0.7, [0, 0.35, 0], '#8A8F96', undefined, 6), cyl(0.14, 0.14, 0.08, [0, 0.72, 0], '#5A5E66', undefined, 6)], X(k(`vx${v}`) - 0.5), 0, Z(k(`vz${v}`) - 0.5));
		if (k('pl') < 0.5) add([box([1.6, 0.4, 0.6], [0, 0.2, 0], '#8C8579'), ball(0.32, [-0.4, 0.5, 0], '#4E8F45', [1, 0.7, 1]), ball(0.3, [0.4, 0.5, 0], '#5DA352', [1, 0.7, 1])], X(0.2), 0, Z(0.1));
		return ps;
	}, [w, d, seed]);
	return <Parts id={`rd|${seed}|${w}|${d}`} parts={parts} on={night ? 1 : 0} frame={frame} />;
};
