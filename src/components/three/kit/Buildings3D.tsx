/**
 * 3D kit: Buildings. Stylised "diorama" architecture (≈2–4 m tall so it stands next to 1.8 m
 * characters): bank (with a full build-in and a dramatic collapse), central bank, ATM, factory,
 * office tower, house, government building, shop and stock exchange.
 *
 * Kit conventions (see materials.ts): origin at floor level, centred; front faces +Z; pure functions
 * of props (animation progress 0..1 and an optional `frame` for ambient life such as window flicker,
 * smoke and flags); seeded randomness only. All designs are generic: no real logos or buildings.
 *
 * Small shared primitives (Box, Cyl, Sign, windowMat, scrollingTexture…) are exported for reuse by
 * other kit files.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {color, font} from '../../../design/tokens';
import type {GalleryItem} from './gallery';
import {MAT, banknoteTexture, clamp01, ease, labelTexture, lerp, type Vec3} from './materials';

// ───────────────────────────── shared primitives ─────────────────────────────

const GEO = new Map<string, THREE.BufferGeometry>();
/** Module-level geometry cache (geometries are immutable once built). */
export const cachedGeo = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
	let g = GEO.get(key) as T | undefined;
	if (!g) {
		g = make();
		GEO.set(key, g);
	}
	return g;
};
const q = (n: number) => Math.round(n * 1000) / 1000;

export const boxGeo = (w: number, h: number, d: number, bevel = 0): THREE.BufferGeometry => {
	const r = Math.min(bevel, Math.min(w, h, d) / 2 - 0.0005);
	return r > 0.002
		? cachedGeo(`rbox:${q(w)}:${q(h)}:${q(d)}:${q(r)}`, () => new RoundedBoxGeometry(w, h, d, 2, r))
		: cachedGeo(`box:${q(w)}:${q(h)}:${q(d)}`, () => new THREE.BoxGeometry(w, h, d));
};
export const cylGeo = (rt: number, rb: number, h: number, seg = 24): THREE.BufferGeometry =>
	cachedGeo(`cyl:${q(rt)}:${q(rb)}:${q(h)}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));

type MeshBase = {p?: Vec3; r?: Vec3; m: THREE.Material; shadow?: boolean; visible?: boolean};

export const Box: React.FC<MeshBase & {s: Vec3; b?: number}> = ({p, r, s, m, b = 0, shadow = true, visible = true}) => (
	<mesh position={p} rotation={r} geometry={boxGeo(s[0], s[1], s[2], b)} material={m} castShadow={shadow} receiveShadow visible={visible} />
);

export const Cyl: React.FC<MeshBase & {rt: number; rb?: number; h: number; seg?: number}> = ({p, r, m, rt, rb, h, seg = 24, shadow = true, visible = true}) => (
	<mesh position={p} rotation={r} geometry={cylGeo(rt, rb ?? rt, h, seg)} material={m} castShadow={shadow} receiveShadow visible={visible} />
);

type LabelOpts = Parameters<typeof labelTexture>[1];
/** A flat sign: a plane of size w×h with text drawn at the same aspect ratio (so letters never stretch). */
export const Sign: React.FC<{p?: Vec3; r?: Vec3; w: number; h: number; text: string; opts?: LabelOpts; lit?: boolean; res?: number}> = ({p, r, w, h, text, opts = {}, lit = false, res = 128}) => {
	const th = res;
	const tw = Math.min(2048, Math.round((res * w) / h));
	const tex = labelTexture(text, {w: tw, h: th, ...opts});
	return (
		<mesh position={p} rotation={r}>
			<planeGeometry args={[w, h]} />
			{lit ? <meshBasicMaterial map={tex} transparent toneMapped={false} /> : <meshStandardMaterial map={tex} transparent roughness={0.6} envMapIntensity={0.3} />}
		</mesh>
	);
};

/** Letter-spaced capitals for engraved signs. */
export const spaced = (s: string) => s.split('').join(' ');

/** Six brightness steps of lit window glass, so windows can flicker deterministically. */
const LIT_LADDER = [0.3, 0.45, 0.6, 0.72, 0.86, 1].map(
	(k) =>
		new THREE.MeshStandardMaterial({
			color: new THREE.Color('#E8C77E').multiplyScalar(0.55 + 0.45 * k),
			emissive: new THREE.Color('#E0B866'),
			emissiveIntensity: 0.95 * k,
			roughness: 0.3,
			envMapIntensity: 0.3,
		}),
);
/**
 * Material for a window: dark unless its seeded threshold is under `on` (0..1); lit windows breathe
 * with a gentle deterministic flicker driven by `frame`. ~10% of windows are always dark.
 */
export const windowMat = (seed: string, frame: number, on = 1): THREE.Material => {
	const r = random(seed);
	if (random(`${seed}:off`) < 0.1 || r >= on) return MAT.windowDark;
	const v = 0.78 + 0.13 * Math.sin(frame * 0.045 + r * 40) + 0.09 * Math.sin(frame * 0.13 + r * 91);
	const blink = random(`${seed}:blink`) < 0.12 && Math.sin(frame * 0.07 + r * 17) > 0.93 ? 0.35 : 0;
	const i = Math.max(0, Math.min(5, Math.round((v - blink) * 5)));
	return LIT_LADDER[i];
};

/** 0..1 progress of `t` through [a, b]. */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / Math.max(1e-6, b - a));
/** Gravity-like drop from y0 to y1 with a small settling bounce (t 0..1). */
export const fallY = (t: number, y0: number, y1: number, bounce = 0.08) => {
	const x = clamp01(t);
	if (x < 0.78) {
		const u = x / 0.78;
		return lerp(y0, y1, u * u);
	}
	const u = (x - 0.78) / 0.22;
	return y1 + Math.min(0.14, Math.abs(y0 - y1) * bounce) * Math.sin(Math.PI * u);
};

// ── extra on-palette materials
const M = {
	stoneShade: new THREE.MeshStandardMaterial({color: '#BCB098', roughness: 0.92, envMapIntensity: 0.3}),
	stoneWarm: new THREE.MeshStandardMaterial({color: '#E2D8C1', roughness: 0.88, envMapIntensity: 0.3}),
	brick: new THREE.MeshStandardMaterial({color: '#6A5141', roughness: 0.92, envMapIntensity: 0.25}),
	brickDark: new THREE.MeshStandardMaterial({color: '#4A392F', roughness: 0.92, envMapIntensity: 0.25}),
	roof: new THREE.MeshStandardMaterial({color: '#2E2F35', roughness: 0.7, envMapIntensity: 0.4}),
	domeDark: new THREE.MeshStandardMaterial({color: '#3A3B40', roughness: 0.45, metalness: 0.55, envMapIntensity: 0.8}),
	clothCream: new THREE.MeshStandardMaterial({color: color.cream, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3}),
	clothGold: new THREE.MeshStandardMaterial({color: '#B8954F', roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.3}),
	awningGold: new THREE.MeshStandardMaterial({color: '#C09A52', roughness: 0.8, envMapIntensity: 0.3}),
	bronzeDoor: new THREE.MeshStandardMaterial({color: '#5C4626', metalness: 0.85, roughness: 0.38}),
	interior: new THREE.MeshStandardMaterial({color: '#E8C77E', emissive: new THREE.Color('#E0B866'), emissiveIntensity: 1.3, roughness: 0.4}),
	glassTint: new THREE.MeshStandardMaterial({color: '#2A3038', metalness: 0.6, roughness: 0.08, transparent: true, opacity: 0.28, envMapIntensity: 1}),
	lot: new THREE.MeshStandardMaterial({color: '#232227', roughness: 0.9, envMapIntensity: 0.2}),
	towerGlass: new THREE.MeshStandardMaterial({color: '#252B33', metalness: 0.85, roughness: 0.1, envMapIntensity: 1}),
};

const coinFaceTex = () => labelTexture('$', {fg: color.goldDeep, face: 'serif', weight: 700, w: 128, h: 128, size: 92});

// ───────────────────────────── architectural parts ─────────────────────────────

/** Window with stone surround, sill and glazing bars. Sits on a wall face; its pane faces +Z locally. */
const Win: React.FC<{p: Vec3; w: number; h: number; mat: THREE.Material; ry?: number; surround?: THREE.Material; bars?: boolean}> = ({p, w, h, mat, ry = 0, surround = MAT.stoneDark, bars = true}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Box s={[w + 0.05, h + 0.05, 0.02]} m={surround} />
		<Box p={[0, 0, 0.011]} s={[w, h, 0.01]} m={mat} shadow={false} />
		<Box p={[0, -h / 2 - 0.035, 0.02]} s={[w + 0.09, 0.03, 0.05]} m={MAT.stone} />
		{bars ? (
			<>
				<Box p={[0, 0, 0.018]} s={[0.012, h, 0.006]} m={MAT.graphite} shadow={false} />
				<Box p={[0, h * 0.12, 0.018]} s={[w, 0.012, 0.006]} m={MAT.graphite} shadow={false} />
			</>
		) : null}
	</group>
);

/** A classical column standing on y=0, `h` tall overall (plinth + base + shaft + capital). */
const Column: React.FC<{p: Vec3; h: number; r?: number; m?: THREE.Material}> = ({p, h, r = 0.085, m = MAT.stone}) => {
	const shaftH = h - 0.2;
	return (
		<group position={p}>
			<Box p={[0, 0.025, 0]} s={[r * 2.8, 0.05, r * 2.8]} m={m} b={0.008} />
			<Cyl p={[0, 0.07, 0]} rt={r * 1.2} rb={r * 1.3} h={0.04} m={m} />
			<Cyl p={[0, 0.09 + shaftH / 2, 0]} rt={r * 0.86} rb={r} h={shaftH} m={m} seg={20} />
			<Cyl p={[0, h - 0.08, 0]} rt={r * 1.32} rb={r * 0.88} h={0.06} m={m} />
			<Box p={[0, h - 0.025, 0]} s={[r * 2.9, 0.05, r * 2.9]} m={m} b={0.008} />
		</group>
	);
};

const pedimentGeo = (w: number, h: number, d: number) =>
	cachedGeo(`ped:${q(w)}:${q(h)}:${q(d)}`, () => {
		const s = new THREE.Shape();
		s.moveTo(-w / 2, 0);
		s.lineTo(w / 2, 0);
		s.lineTo(0, h);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2});
		g.translate(0, 0, -d / 2);
		return g;
	});
const tympanumGeo = (w: number, h: number) =>
	cachedGeo(`tymp:${q(w)}:${q(h)}`, () => {
		const s = new THREE.Shape();
		const inset = 0.12;
		s.moveTo(-w / 2 + inset * 1.9, 0.05);
		s.lineTo(w / 2 - inset * 1.9, 0.05);
		s.lineTo(0, h - inset * 0.9);
		s.closePath();
		return new THREE.ShapeGeometry(s);
	});

/** A gold coin emblem facing +Z (radius r). */
const CoinEmblem: React.FC<{p: Vec3; r: number; rot?: Vec3}> = ({p, r, rot = [0, 0, 0]}) => (
	<group position={p} rotation={rot}>
		<Cyl r={[Math.PI / 2, 0, 0]} rt={r} h={0.045} m={MAT.gold} seg={36} />
		<mesh position={[0, 0, 0.024]} material={MAT.goldBright} castShadow>
			<torusGeometry args={[r * 0.86, r * 0.07, 8, 36]} />
		</mesh>
		<mesh position={[0, 0, 0.0235]}>
			<planeGeometry args={[r * 1.5, r * 1.5]} />
			<meshStandardMaterial map={coinFaceTex()} transparent roughness={0.4} metalness={0.6} />
		</mesh>
	</group>
);

/**
 * Temple front: column row on y=0 (columns at local z=0), entablature, pediment with optional coin
 * emblem and a frieze sign. Extends back by `depth` to meet the building body behind it.
 */
const Portico: React.FC<{
	width: number;
	colXs: number[];
	colH: number;
	depth: number;
	sign?: string;
	emblem?: boolean;
	pedH?: number;
	colR?: number;
}> = ({width, colXs, colH, depth, sign, emblem = true, pedH, colR = 0.085}) => {
	const W = width;
	const zc = 0.16 - depth / 2;
	const ph = pedH ?? W * 0.17;
	return (
		<group>
			{colXs.map((x, i) => (
				<Column key={i} p={[x, 0, 0]} h={colH} r={colR} />
			))}
			<Box p={[0, colH + 0.06, zc]} s={[W - 0.06, 0.12, depth - 0.04]} m={MAT.stone} />
			<Box p={[0, colH + 0.21, zc]} s={[W - 0.1, 0.18, depth - 0.08]} m={M.stoneWarm} />
			<Box p={[0, colH + 0.335, zc]} s={[W + 0.06, 0.07, depth + 0.04]} m={MAT.stone} b={0.012} />
			{/* dentils */}
			{new Array(Math.round(W / 0.09)).fill(0).map((_, i, a) => (
				<Box key={i} p={[(i - (a.length - 1) / 2) * 0.09, colH + 0.29, zc + depth / 2 - 0.02]} s={[0.04, 0.03, 0.03]} m={MAT.stone} shadow={false} />
			))}
			{sign ? <Sign p={[0, colH + 0.21, zc + (depth - 0.08) / 2 + 0.003]} w={Math.min(W - 0.3, sign.length * 0.15 + 0.2)} h={0.15} text={spaced(sign)} opts={{fg: color.goldDeep, face: 'serif', weight: 700}} /> : null}
			<group position={[0, colH + 0.37, zc]}>
				<mesh geometry={pedimentGeo(W + 0.02, ph, depth)} material={MAT.stone} castShadow receiveShadow />
				<mesh geometry={tympanumGeo(W + 0.02, ph)} material={M.stoneShade} position={[0, 0, depth / 2 + 0.02]} receiveShadow />
				{emblem ? <CoinEmblem p={[0, ph * 0.4, depth / 2 + 0.04]} r={ph * 0.26} /> : null}
			</group>
		</group>
	);
};

/** Steps: `n` slabs rising to `top`, front edge at `front`, back edge at `back`. */
const Steps: React.FC<{n: number; top: number; width: number; front: number; back: number; inset?: number; m?: THREE.Material}> = ({n, top, width, front, back, inset = 0.08, m = MAT.stone}) => {
	const h = top / n;
	return (
		<>
			{new Array(n).fill(0).map((_, i) => {
				const zf = front - i * inset;
				const w = width - i * inset * 2;
				return <Box key={i} p={[0, h * i + h / 2, (zf + back) / 2]} s={[w, h, zf - back]} m={i === 0 ? MAT.stoneDark : m} b={0.006} />;
			})}
		</>
	);
};

/** Flag on a pole; the cloth is cut into strips that ripple with `frame`. Base of pole at local origin. */
export const Flag: React.FC<{h?: number; frame?: number; w?: number; fh?: number}> = ({h = 1.1, frame = 0, w = 0.48, fh = 0.3}) => {
	const N = 10;
	const sw = w / N;
	return (
		<group>
			<Cyl p={[0, h / 2, 0]} rt={0.011} rb={0.016} h={h} m={MAT.silver} seg={10} />
			<mesh position={[0, h + 0.02, 0]} geometry={cachedGeo('flagball', () => new THREE.SphereGeometry(0.025, 12, 8))} material={MAT.goldBright} castShadow />
			{new Array(N).fill(0).map((_, i) => {
				const u = (i + 0.5) / N;
				const ph = frame * 0.17 - i * 0.75;
				const z = Math.sin(ph) * 0.045 * u;
				const ry = -Math.cos(ph) * 0.45 * u;
				const droop = -u * 0.02;
				return (
					<group key={i} position={[0.012 + u * w, h - fh / 2 - 0.02 + droop, z]} rotation={[0, ry, 0]}>
						<Box p={[0, fh / 3, 0]} s={[sw * 1.06, fh / 3, 0.006]} m={M.clothCream} />
						<Box p={[0, 0, 0]} s={[sw * 1.06, fh / 3, 0.006]} m={M.clothGold} />
						<Box p={[0, -fh / 3, 0]} s={[sw * 1.06, fh / 3, 0.006]} m={M.clothCream} />
					</group>
				);
			})}
		</group>
	);
};

const domeGeo = (r: number) => cachedGeo(`dome:${q(r)}`, () => new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2));
const ribGeo = (r: number) => cachedGeo(`rib:${q(r)}`, () => new THREE.TorusGeometry(r, 0.012, 6, 28, Math.PI / 2));

/** Dome on its own origin (base of the hemisphere), with ribs and a lantern topped by a finial. */
const Dome: React.FC<{r: number; m: THREE.Material; rib?: THREE.Material; lantern?: THREE.Material; ribs?: number}> = ({r, m, rib = MAT.gold, lantern = MAT.gold, ribs = 12}) => (
	<group>
		<mesh geometry={domeGeo(r)} material={m} castShadow receiveShadow />
		{new Array(ribs).fill(0).map((_, i) => (
			<mesh key={i} geometry={ribGeo(r + 0.004)} material={rib} rotation={[0, (i / ribs) * Math.PI * 2, 0]} castShadow />
		))}
		<group position={[0, r * 0.97, 0]}>
			<Cyl p={[0, 0.03, 0]} rt={r * 0.24} rb={r * 0.26} h={0.06} m={MAT.stone} />
			{new Array(8).fill(0).map((_, i) => {
				const a = (i / 8) * Math.PI * 2;
				return <Cyl key={i} p={[Math.cos(a) * r * 0.17, 0.15, Math.sin(a) * r * 0.17]} rt={0.012} h={0.18} m={lantern} seg={8} />;
			})}
			<Cyl p={[0, 0.15, 0]} rt={r * 0.12} h={0.17} m={M.interior} seg={16} shadow={false} />
			<mesh position={[0, 0.24, 0]} geometry={domeGeo(r * 0.22)} material={lantern} castShadow />
			<Cyl p={[0, 0.36, 0]} rt={0.004} rb={0.016} h={0.14} m={MAT.goldBright} seg={8} />
			<mesh position={[0, 0.44, 0]} geometry={cachedGeo('finial', () => new THREE.SphereGeometry(0.022, 12, 8))} material={MAT.goldBright} />
		</group>
	</group>
);

// ───────────────────────────── 1. BANK ─────────────────────────────

export type BankProps = {
	/** 0..1 assemble-in: steps, walls, columns rise; entablature and pediment drop into place. */
	build?: number;
	/** 0..1 collapse: tremor and crimson cracks, lights fail, columns break and topple, walls sink, roof splits and drops, debris settles. */
	collapse?: number;
	/** 0..1 share of windows lit (default 0.85). */
	lightsOn?: number;
	/** 0..1 doors swing open and warm light spills onto the steps (a crowd at the doors / bank run). */
	crowdGlow?: number;
	sign?: string;
	/** Frame number for ambient window flicker. */
	frame?: number;
};

const BK = {
	platform: 0.24,
	colZ: 0.55,
	colH: 1.5,
	colXs: [-1.24, -0.78, -0.3, 0.3, 0.78, 1.24],
	cellaW: 2.3,
	cellaZ0: -0.9,
	cellaZ1: 0.2,
	entY: 1.74,
	entZ: -0.05,
	entD: 1.8,
	W: 2.9,
	pedH: 0.5,
};

/** Height of the bank's steps/platform under (x, z). */
const bankGround = (x: number, z: number) => {
	for (let i = 2; i >= 0; i--) {
		const W = 3.1 - 0.16 * i;
		const zf = 1.1 - 0.16 * i;
		if (Math.abs(x) <= W / 2 && z <= zf && z >= -1.0) return (i + 1) * 0.08;
	}
	return 0;
};

const bankPedHalfGeo = (side: 1 | -1) =>
	cachedGeo(`bankPedHalf:${side}`, () => {
		const w = BK.W / 2 + 0.01;
		const h = BK.pedH;
		const cx = (side * w) / 3;
		const cy = h / 3;
		const s = new THREE.Shape();
		// jagged split edge along x≈0
		s.moveTo(0 - cx, 0 - cy);
		s.lineTo(side * w - cx, 0 - cy);
		s.lineTo(0 - cx, h - cy);
		s.lineTo(side * 0.03 - cx, h * 0.72 - cy);
		s.lineTo(-side * 0.02 - cx, h * 0.45 - cy);
		s.lineTo(side * 0.035 - cx, h * 0.22 - cy);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: BK.entD, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2});
		g.translate(0, 0, -BK.entD / 2);
		return g;
	});
const bankTympHalfGeo = (side: 1 | -1) =>
	cachedGeo(`bankTympHalf:${side}`, () => {
		const w = BK.W / 2;
		const h = BK.pedH;
		const cx = (side * (w + 0.01)) / 3;
		const cy = h / 3;
		const s = new THREE.Shape();
		s.moveTo(side * 0.035 - cx, 0.05 - cy);
		s.lineTo(side * (w - 0.23) - cx, 0.05 - cy);
		s.lineTo(side * 0.035 - cx, h - 0.11 - cy);
		s.closePath();
		return new THREE.ShapeGeometry(s);
	});
const rockGeo = (r: number, k: number) => cachedGeo(`rock:${q(r)}:${k}`, () => (k % 2 ? new THREE.DodecahedronGeometry(r, 0) : new THREE.IcosahedronGeometry(r, 0)));

/** A thin glowing crack polyline in the XY plane (local), revealed by `t`. */
const Crack: React.FC<{pts: Array<[number, number]>; t: number; z?: number; width?: number}> = ({pts, t, z = 0, width = 0.022}) => {
	const segs = pts.length - 1;
	return (
		<>
			{pts.slice(0, -1).map((a, i) => {
				const local = clamp01(t * segs - i);
				if (local <= 0) return null;
				const b = pts[i + 1];
				const dx = (b[0] - a[0]) * local;
				const dy = (b[1] - a[1]) * local;
				const len = Math.hypot(dx, dy);
				return (
					<mesh key={i} position={[a[0] + dx / 2, a[1] + dy / 2, z]} rotation={[0, 0, Math.atan2(dy, dx)]} material={MAT.crimsonGlow}>
						<boxGeometry args={[len + width * 0.6, width, 0.012]} />
					</mesh>
				);
			})}
		</>
	);
};

type Chunk = {
	key: string;
	node: React.ReactNode;
	/** assembled position/rotation (before falling) */
	p0: Vec3;
	r0: Vec3;
	/** settled position/rotation */
	p1: Vec3;
	r1: Vec3;
	t0: number;
	dur: number;
};
const placeChunk = (c: Chunk, t: number, jitter: Vec3): {p: Vec3; r: Vec3} => {
	const f = seg(t, c.t0, c.t0 + c.dur);
	const hold = 1 - f;
	const xz = ease.out(f);
	const rr = ease.inOut(Math.min(1, f * 1.15));
	return {
		p: [lerp(c.p0[0], c.p1[0], xz) + jitter[0] * hold, fallY(f, c.p0[1], c.p1[1]), lerp(c.p0[2], c.p1[2], xz) + jitter[2] * hold],
		r: [lerp(c.r0[0], c.r1[0], rr), lerp(c.r0[1], c.r1[1], rr), lerp(c.r0[2], c.r1[2], rr)],
	};
};

export const Bank: React.FC<BankProps> = ({build = 1, collapse = 0, lightsOn = 0.85, crowdGlow = 0, sign = 'BANK', frame = 0}) => {
	const c = clamp01(collapse);
	const b = clamp01(build);
	// tremor
	const shakeAmt = seg(c, 0, 0.06) * (1 - seg(c, 0.55, 0.8));
	const jitter: Vec3 = [Math.sin(c * 420) * 0.022 * shakeAmt, 0, Math.sin(c * 290 + 1.3) * 0.016 * shakeAmt];
	const crackT = seg(c, 0.03, 0.2);
	const on = lightsOn * seg(b, 0.78, 1) * (1 - seg(c, 0.05, 0.22));
	// build phases
	const bSteps = ease.out(seg(b, 0, 0.22));
	const bCella = ease.out(seg(b, 0.12, 0.45));
	const bEnt = seg(b, 0.55, 0.78);
	const bPed = seg(b, 0.7, 0.92);
	const bSign = ease.back(seg(b, 0.86, 1));
	// collapse phases
	const cellaSquash = 1 - 0.78 * ease.in(seg(c, 0.32, 0.64));
	const doorOpen = crowdGlow * 1.25 * (1 - seg(c, 0.1, 0.3));

	const P = BK.platform;
	const cellaH = BK.entY - P;
	const cellaD = BK.cellaZ1 - BK.cellaZ0;
	const cellaZc = (BK.cellaZ0 + BK.cellaZ1) / 2;
	const front = BK.cellaZ1;

	// ── falling chunks
	const chunks: Chunk[] = [];
	const order = BK.colXs.map((_, i) => ({i, r: random(`bank-col-order-${i}`)})).sort((a, z) => a.r - z.r);
	BK.colXs.forEach((x, i) => {
		const rank = order.findIndex((o) => o.i === i);
		const t0 = 0.1 + rank * 0.045;
		const side = x < 0 ? -1 : 1;
		const shaftH = BK.colH - 0.2;
		const drumH = shaftH / 3;
		const r0 = 0.085;
		// tilt the column as a whole before it breaks
		const tilt = ease.in(seg(c, t0, t0 + 0.1));
		const tiltZ = -side * 0.32 * tilt;
		const tiltX = 0.22 * tilt;
		const eul = new THREE.Euler(tiltX, 0, tiltZ);
		const tiltPos = (y: number): Vec3 => {
			const v = new THREE.Vector3(0, y, 0).applyEuler(eul);
			return [x + v.x, P + v.y, BK.colZ + v.z];
		};
		const tBreak = t0 + 0.1;
		for (let k = 0; k < 4; k++) {
			const isCap = k === 3;
			const yLocal = isCap ? BK.colH - 0.055 : 0.09 + drumH * (k + 0.5);
			const rBot = r0 * (1 - (0.14 * (drumH * k)) / shaftH);
			const rTop = r0 * (1 - (0.14 * (drumH * (k + 1))) / shaftH);
			const jx = random(`bank-dx-${i}-${k}`) - 0.5;
			const jz = random(`bank-dz-${i}-${k}`);
			const ex = Math.max(-1.45, Math.min(1.45, x + side * (0.12 + (3 - k) * 0.09) + jx * 0.22));
			const ez = BK.colZ + 0.08 + jz * 0.42;
			const g = bankGround(ex, ez);
			const yaw = (random(`bank-yaw-${i}-${k}`) - 0.5) * 1.6;
			chunks.push({
				key: `col${i}-${k}`,
				node: isCap ? (
					<>
						<Cyl p={[0, -0.025, 0]} rt={r0 * 1.32} rb={r0 * 0.88} h={0.06} m={MAT.stone} />
						<Box p={[0, 0.03, 0]} s={[r0 * 2.9, 0.05, r0 * 2.9]} m={MAT.stone} b={0.008} />
					</>
				) : (
					<Cyl rt={rTop} rb={rBot} h={drumH - 0.004} m={MAT.stone} seg={20} />
				),
				p0: tiltPos(yLocal),
				r0: [tiltX, 0, tiltZ],
				p1: isCap ? [ex, g + 0.055, ez] : [ex, g + rBot, ez],
				r1: isCap ? [0.12 * jx, yaw, 0.1] : [0, yaw, side * Math.PI * 0.5],
				t0: tBreak + (3 - k) * 0.018,
				dur: 0.2 + k * 0.02,
			});
		}
	});
	// entablature thirds
	const third = BK.W / 3;
	[0, 1, 2].forEach((j) => {
		const xj = (j - 1) * third;
		const t0 = 0.34 + [0.05, 0, 0.08][j];
		const dropZ = (random(`bank-ent-${j}`) - 0.5) * 0.3;
		chunks.push({
			key: `ent${j}`,
			node: (
				<>
					<Box p={[0, -0.14, 0]} s={[third - 0.02, 0.12, BK.entD - 0.04]} m={MAT.stone} />
					<Box p={[0, 0.01, 0]} s={[third - 0.03, 0.18, BK.entD - 0.08]} m={M.stoneWarm} />
					<Box p={[0, 0.135, 0]} s={[third + 0.02, 0.07, BK.entD + 0.04]} m={MAT.stone} b={0.012} />
					{new Array(10).fill(0).map((_, i) => (
						<Box key={i} p={[(i - 4.5) * 0.095, 0.09, BK.entD / 2 - 0.02]} s={[0.04, 0.03, 0.03]} m={MAT.stone} shadow={false} />
					))}
					{j === 1 ? (
						<group scale={Math.max(0.001, bSign)}>
							<Sign p={[0, 0.01, (BK.entD - 0.08) / 2 + 0.003]} w={0.92} h={0.16} text={spaced(sign)} opts={{fg: color.goldDeep, face: 'serif', weight: 700}} />
						</group>
					) : null}
				</>
			),
			p0: [xj, BK.entY + 0.2, BK.entZ],
			r0: [0, 0, 0],
			p1: [xj * 1.12, P + cellaH * 0.22 + 0.24 + (j === 1 ? 0.06 : 0), BK.entZ + 0.12 + dropZ],
			r1: [0.2, (random(`bank-ent-yaw-${j}`) - 0.5) * 0.3, (j - 1) * -0.22 + (j === 1 ? 0.08 : 0)],
			t0,
			dur: 0.3,
		});
	});
	// pediment halves
	([-1, 1] as const).forEach((side) => {
		const cx = (side * (BK.W / 2 + 0.01)) / 3;
		chunks.push({
			key: `ped${side}`,
			node: (
				<>
					<mesh geometry={bankPedHalfGeo(side)} material={MAT.stone} castShadow receiveShadow />
					<mesh geometry={bankTympHalfGeo(side)} material={M.stoneShade} position={[0, 0, BK.entD / 2 + 0.02]} />
				</>
			),
			p0: [cx, BK.entY + 0.41 + BK.pedH / 3, BK.entZ],
			r0: [0, 0, 0],
			p1: [cx + side * 0.3, P + cellaH * 0.22 + 0.56, BK.entZ + 0.1],
			r1: [0.38, side * 0.08, side * 0.16],
			t0: 0.44 + (side > 0 ? 0.04 : 0),
			dur: 0.3,
		});
	});
	// coin emblem drops out and lands on the bottom step
	chunks.push({
		key: 'coin',
		node: <CoinEmblem p={[0, 0, 0]} r={0.13} />,
		p0: [0, BK.entY + 0.41 + BK.pedH * 0.4, BK.entZ + BK.entD / 2 + 0.04],
		r0: [0, 0, 0],
		p1: [0.42, 0.08 + 0.025, 1.0],
		r1: [-Math.PI / 2, 0, 2.2],
		t0: 0.36,
		dur: 0.32,
	});
	// rubble
	for (let k = 0; k < 18; k++) {
		const rx = (random(`rub-x-${k}`) - 0.5) * 2.5;
		const ry = 0.9 + random(`rub-y-${k}`) * 1.3;
		const rz = BK.cellaZ0 + 0.3 + random(`rub-z-${k}`) * 1.2;
		const ex = Math.max(-1.5, Math.min(1.5, rx * 1.15));
		const ez = 0.25 + random(`rub-ez-${k}`) * 0.95;
		const rad = 0.045 + random(`rub-r-${k}`) * 0.07;
		chunks.push({
			key: `rub${k}`,
			node: <mesh geometry={rockGeo(rad, k)} material={k % 3 === 0 ? MAT.stoneDark : MAT.stone} castShadow receiveShadow />,
			p0: [rx, ry, rz],
			r0: [k, k * 2, 0],
			p1: [ex, bankGround(ex, ez) + rad * 0.7, ez],
			r1: [k + 2, k * 2 + 1, 1],
			t0: 0.3 + random(`rub-t-${k}`) * 0.32,
			dur: 0.18 + random(`rub-d-${k}`) * 0.1,
		});
	}

	const columnStanding = c <= 0;

	return (
		<group>
			{/* steps + platform */}
			<group scale={[1, Math.max(0.001, bSteps), 1]} visible={bSteps > 0}>
				<Steps n={3} top={0.24} width={3.1} front={1.1} back={-1.0} inset={0.08} />
			</group>
			{/* cella (walls, windows, doors) */}
			<group position={[jitter[0], P, jitter[2]]} scale={[1, Math.max(0.001, bCella * cellaSquash), 1]} visible={bCella > 0}>
				<Box p={[0, cellaH / 2, cellaZc]} s={[BK.cellaW, cellaH, cellaD]} m={MAT.stone} />
				<Box p={[0, 0.06, cellaZc]} s={[BK.cellaW + 0.06, 0.12, cellaD + 0.06]} m={MAT.stoneDark} b={0.01} />
				{/* rustication bands */}
				{[0.42, 0.82, 1.22].map((y) => (
					<Box key={y} p={[0, y, front + 0.004]} s={[BK.cellaW - 0.02, 0.012, 0.01]} m={M.stoneShade} shadow={false} />
				))}
				{/* front windows */}
				{[-1.01, -0.54, 0.54, 1.01].flatMap((x) =>
					[0.62, 1.2].map((y) => <Win key={`${x}:${y}`} p={[x, y, front + 0.01]} w={0.2} h={0.36} mat={windowMat(`bank-w-${x}-${y}`, frame, on)} />),
				)}
				{/* side windows */}
				{([-1, 1] as const).flatMap((s) =>
					[-0.65, -0.2].flatMap((z) =>
						[0.62, 1.2].map((y) => <Win key={`s${s}${z}${y}`} p={[s * (BK.cellaW / 2 + 0.01), y, z]} ry={(s * Math.PI) / 2} w={0.2} h={0.36} mat={windowMat(`bank-sw-${s}-${z}-${y}`, frame, on)} />),
					),
				)}
				{/* doorway */}
				<Box p={[0, 0.55, front + 0.02]} s={[0.58, 1.1, 0.04]} m={MAT.stoneDark} b={0.01} />
				<Box p={[0, 0.48, front + 0.035]} s={[0.46, 0.94, 0.01]} m={doorOpen > 0 ? M.interior : MAT.ink} shadow={false} />
				{([-1, 1] as const).map((s) => (
					<group key={s} position={[s * 0.23, 0.48, front + 0.045]} rotation={[0, s * -doorOpen, 0]}>
						<Box p={[-s * 0.115, 0, 0.01]} s={[0.225, 0.92, 0.025]} m={MAT.wood} />
						<Box p={[-s * 0.115, 0.2, 0.025]} s={[0.15, 0.3, 0.008]} m={MAT.leather} shadow={false} />
						<Box p={[-s * 0.115, -0.22, 0.025]} s={[0.15, 0.3, 0.008]} m={MAT.leather} shadow={false} />
						<Cyl p={[-s * 0.205, 0, 0.03]} r={[Math.PI / 2, 0, 0]} rt={0.012} h={0.03} m={MAT.goldBright} seg={10} />
					</group>
				))}
				<Win p={[0, 1.14, front + 0.01]} w={0.42} h={0.14} mat={windowMat('bank-transom', frame, on)} />
				{crowdGlow > 0 ? <pointLight position={[0, 0.6, front + 0.5]} intensity={4 * crowdGlow * (1 - seg(c, 0.1, 0.3))} distance={3} decay={1.6} color={color.goldBright} /> : null}
				{/* cracks */}
				{c > 0 ? (
					<>
						<Crack z={front + 0.03} t={crackT} pts={[[-0.28, cellaH], [-0.2, 1.3], [-0.34, 1.0], [-0.24, 0.7], [-0.4, 0.3]]} />
						<Crack z={front + 0.03} t={seg(c, 0.08, 0.24)} pts={[[0.78, cellaH], [0.7, 1.35], [0.86, 1.05], [0.66, 0.66]]} />
					</>
				) : null}
			</group>
			{/* column plinths + bases stay put */}
			<group visible={bCella > 0}>
				{BK.colXs.map((x, i) => {
					const bi = ease.out(seg(b, 0.2 + i * 0.035, 0.52 + i * 0.035));
					return (
						<group key={i} position={[x, P, BK.colZ]} scale={[1, Math.max(0.001, bi), 1]}>
							<Box p={[0, 0.025, 0]} s={[0.24, 0.05, 0.24]} m={MAT.stone} b={0.008} />
							<Cyl p={[0, 0.07, 0]} rt={0.102} rb={0.11} h={0.04} m={MAT.stone} />
						</group>
					);
				})}
			</group>
			{/* standing columns during build (drums are chunks once collapse starts) */}
			{columnStanding
				? BK.colXs.map((x, i) => {
						const bi = ease.out(seg(b, 0.2 + i * 0.035, 0.52 + i * 0.035));
						if (bi <= 0) return null;
						return (
							<group key={i} position={[x, P, BK.colZ]} scale={[1, bi, 1]}>
								<Cyl p={[0, 0.09 + (BK.colH - 0.2) / 2, 0]} rt={0.073} rb={0.085} h={BK.colH - 0.2} m={MAT.stone} seg={20} />
								<Cyl p={[0, BK.colH - 0.08, 0]} rt={0.112} rb={0.075} h={0.06} m={MAT.stone} />
								<Box p={[0, BK.colH - 0.025, 0]} s={[0.246, 0.05, 0.246]} m={MAT.stone} b={0.008} />
							</group>
						);
					})
				: null}
			{/* entablature, pediment, coin: during build they drop in as whole pieces */}
			{columnStanding ? (
				<>
					<group position={[0, (1 - ease.out(bEnt)) * 1.4, 0]} visible={bEnt > 0}>
						{chunks
							.filter((k) => k.key.startsWith('ent'))
							.map((k) => (
								<group key={k.key} position={k.p0}>
									{k.node}
								</group>
							))}
					</group>
					<group position={[0, (1 - ease.back(bPed)) * 1.2, 0]} visible={bPed > 0}>
						{chunks
							.filter((k) => k.key.startsWith('ped'))
							.map((k) => (
								<group key={k.key} position={k.p0}>
									{k.node}
								</group>
							))}
						{chunks
							.filter((k) => k.key === 'coin')
							.map((k) => (
								<group key={k.key} position={k.p0} scale={Math.max(0.001, bSign)}>
									{k.node}
								</group>
							))}
					</group>
				</>
			) : (
				<>
					{chunks.map((k) => {
						if (k.key.startsWith('rub') && c < k.t0) return null;
						const {p, r} = placeChunk(k, c, jitter);
						return (
							<group key={k.key} position={p} rotation={r}>
								{k.node}
							</group>
						);
					})}
					{/* pediment split crack */}
					<group position={[jitter[0], BK.entY + 0.41, BK.entZ + BK.entD / 2 + 0.04]} visible={c < 0.44}>
						<Crack t={seg(c, 0.12, 0.3)} pts={[[0, BK.pedH], [0.03, BK.pedH * 0.72], [-0.02, BK.pedH * 0.45], [0.035, BK.pedH * 0.22], [0, -0.02]]} width={0.026} />
					</group>
					{/* dust */}
					{new Array(14).fill(0).map((_, i) => {
						const u = seg(c, 0.3 + i * 0.022, 0.98);
						if (u <= 0 || u >= 1) return null;
						const dx = (random(`dust-x-${i}`) - 0.5) * 2.8;
						const dz = random(`dust-z-${i}`) * 1.1 - 0.2;
						const s = 0.18 + u * 0.55;
						return (
							<mesh key={i} position={[dx * (1 + u * 0.25), 0.35 + u * (0.7 + random(`dust-y-${i}`) * 0.6), dz + u * 0.3]} scale={s}>
								<icosahedronGeometry args={[1, 1]} />
								<meshStandardMaterial color="#8F897D" roughness={1} transparent opacity={Math.sin(Math.PI * u) * 0.32} depthWrite={false} envMapIntensity={0.2} />
							</mesh>
						);
					})}
				</>
			)}
		</group>
	);
};

// ───────────────────────────── 2. CENTRAL BANK ─────────────────────────────

export type CentralBankProps = {sign?: string; lightsOn?: number; frame?: number; flag?: boolean};

const WingBlock: React.FC<{x: number; w: number; d: number; h: number; zFront: number; frame: number; on: number; seed: string}> = ({x, w, d, h, zFront, frame, on, seed}) => {
	const cols = Math.max(2, Math.round(w / 0.32));
	const rows = Math.max(1, Math.round((h - 0.2) / 0.5));
	return (
		<group position={[x, 0, zFront - d / 2]}>
			<Box p={[0, h / 2, 0]} s={[w, h, d]} m={MAT.stone} />
			<Box p={[0, 0.08, 0]} s={[w + 0.04, 0.16, d + 0.04]} m={MAT.stoneDark} b={0.01} />
			<Box p={[0, h + 0.035, 0]} s={[w + 0.08, 0.07, d + 0.08]} m={MAT.stone} b={0.012} />
			<Box p={[0, h + 0.1, 0]} s={[w, 0.07, d]} m={M.stoneWarm} />
			{new Array(cols).fill(0).map((_, ci) =>
				new Array(rows).fill(0).map((__, ri) => {
					const wx = (ci - (cols - 1) / 2) * (w / cols);
					const wy = 0.42 + ri * ((h - 0.45) / rows);
					return <Win key={`${ci}-${ri}`} p={[wx, wy, d / 2 + 0.01]} w={0.15} h={0.28} mat={windowMat(`${seed}-${ci}-${ri}`, frame, on)} />;
				}),
			)}
			{/* pilasters */}
			{new Array(cols + 1).fill(0).map((_, ci) => (
				<Box key={ci} p={[(ci - cols / 2) * (w / cols), h / 2, d / 2 + 0.012]} s={[0.05, h - 0.1, 0.025]} m={M.stoneWarm} />
			))}
		</group>
	);
};

export const CentralBank: React.FC<CentralBankProps> = ({sign = 'CENTRAL BANK', lightsOn = 0.85, frame = 0, flag = true}) => {
	const base = 0.2;
	return (
		<group>
			{/* podium */}
			<Box p={[0, base / 2, -0.15]} s={[4.3, base, 1.9]} m={MAT.stoneDark} b={0.015} />
			<Steps n={4} top={base} width={2.1} front={1.35} back={0.6} inset={0.07} />
			<group position={[0, base, 0]}>
				{/* wings */}
				<WingBlock x={-1.55} w={1.2} d={1.5} h={1.45} zFront={0.6} frame={frame} on={lightsOn} seed="cb-l" />
				<WingBlock x={1.55} w={1.2} d={1.5} h={1.45} zFront={0.6} frame={frame} on={lightsOn} seed="cb-r" />
				{/* central block */}
				<Box p={[0, 1.0, -0.15]} s={[1.95, 2.0, 1.6]} m={MAT.stone} />
				<Box p={[0, 2.03, -0.15]} s={[2.05, 0.07, 1.7]} m={MAT.stone} b={0.012} />
				{/* door + windows behind portico */}
				<Box p={[0, 0.5, 0.66]} s={[0.5, 1.0, 0.04]} m={MAT.stoneDark} />
				<Box p={[0, 0.46, 0.68]} s={[0.4, 0.9, 0.02]} m={M.bronzeDoor} />
				{[-0.62, 0.62].map((x) => (
					<Win key={x} p={[x, 0.75, 0.66]} w={0.18} h={0.42} mat={windowMat(`cb-c-${x}`, frame, lightsOn)} />
				))}
				{/* portico */}
				<group position={[0, 0, 1.08]}>
					<Portico width={2.05} colXs={[-0.84, -0.3, 0.3, 0.84]} colH={1.55} depth={0.5} sign={sign} emblem pedH={0.36} colR={0.08} />
				</group>
				{/* drum + dome */}
				<group position={[0, 2.07, -0.25]}>
					<Cyl p={[0, 0.06, 0]} rt={0.72} rb={0.74} h={0.12} m={MAT.stone} seg={40} />
					<Cyl p={[0, 0.3, 0]} rt={0.64} rb={0.64} h={0.36} m={M.stoneWarm} seg={40} />
					{new Array(14).fill(0).map((_, i) => {
						const a = (i / 14) * Math.PI * 2;
						return (
							<group key={i} position={[Math.sin(a) * 0.645, 0.3, Math.cos(a) * 0.645]} rotation={[0, a, 0]}>
								<Box s={[0.07, 0.17, 0.012]} m={windowMat(`cb-d-${i}`, frame, lightsOn)} shadow={false} />
							</group>
						);
					})}
					<Cyl p={[0, 0.5, 0]} rt={0.68} rb={0.68} h={0.05} m={MAT.stone} seg={40} />
					<group position={[0, 0.52, 0]}>
						<Dome r={0.62} m={M.domeDark} rib={MAT.gold} lantern={MAT.gold} />
					</group>
				</group>
				{flag ? (
					<group position={[1.85, 1.62, 0.3]}>
						<Flag h={0.9} frame={frame} w={0.42} fh={0.26} />
					</group>
				) : null}
			</group>
		</group>
	);
};

// ───────────────────────────── 3. ATM ─────────────────────────────

export type AtmProps = {
	/** 0..1 pushes a banknote out of the cash slot. */
	dispense?: number;
	/** Crimson "OUT OF ORDER" screen. */
	outOfOrder?: boolean;
	/** Override the screen text (two lines, "|" separated). */
	screen?: string;
	frame?: number;
};

const screenCache = new Map<string, THREE.CanvasTexture>();
/** A lit terminal screen texture: big title, small subtitle, scanlines. */
export const screenTexture = (title: string, sub: string, fg: string, bg = '#0E1216', w = 512, h = 352): THREE.CanvasTexture => {
	const key = [title, sub, fg, bg, w, h].join('|');
	const hit = screenCache.get(key);
	if (hit) return hit;
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const g = cv.getContext('2d')!;
	const grad = g.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.7);
	grad.addColorStop(0, '#1C222A');
	grad.addColorStop(1, bg);
	g.fillStyle = grad;
	g.fillRect(0, 0, w, h);
	g.strokeStyle = fg;
	g.globalAlpha = 0.35;
	g.lineWidth = 3;
	g.strokeRect(18, 18, w - 36, h - 36);
	g.globalAlpha = 1;
	g.fillStyle = fg;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	const lines = title.split('\n');
	const size = lines.length > 1 ? 64 : 72;
	g.font = `600 ${size}px ${font.mono}`;
	lines.forEach((ln, i) => g.fillText(ln, w / 2, h * 0.44 + (i - (lines.length - 1) / 2) * size * 1.05));
	g.globalAlpha = 0.7;
	g.font = `500 30px ${font.mono}`;
	g.fillText(sub, w / 2, h * 0.8);
	g.globalAlpha = 0.18;
	g.fillStyle = '#000';
	for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
	g.globalAlpha = 1;
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	screenCache.set(key, t);
	return t;
};

export const Atm: React.FC<AtmProps> = ({dispense = 0, outOfOrder = false, screen, frame = 0}) => {
	const d = clamp01(dispense);
	const W = 0.78;
	const H = 1.62;
	const D = 0.62;
	const front = D / 2;
	const [t1, t2] = screen ? [screen.split('|')[0], screen.split('|')[1] ?? ''] : outOfOrder ? ['OUT OF\nORDER', 'SORRY · NO CASH'] : d > 0.02 ? ['TAKE CASH', 'PLEASE WAIT'] : ['WELCOME', 'INSERT CARD'];
	const fg = outOfOrder ? color.crimsonBright : color.goldBright;
	const blinkOn = outOfOrder ? Math.sin(frame * 0.2) > -0.3 : true;
	const slotLight = outOfOrder ? MAT.crimsonGlow : Math.sin(frame * 0.25) > 0 ? MAT.goldGlow : MAT.goldDeep;
	const noteOut = ease.out(d) * 0.15;
	return (
		<group>
			<Box p={[0, 0.04, 0]} s={[W + 0.14, 0.08, D + 0.14]} m={MAT.graphite} b={0.02} />
			<group position={[0, 0.08, 0]}>
				{/* body */}
				<Box p={[0, H / 2, 0]} s={[W, H, D]} m={MAT.slate} b={0.04} />
				{([-1, 1] as const).map((sx) => (
					<Box key={sx} p={[sx * (W / 2 + 0.003), H / 2, D / 2 - 0.08]} s={[0.012, H - 0.14, 0.03]} m={MAT.gold} />
				))}
				{/* header sign */}
				<Box p={[0, H + 0.12, 0]} s={[W + 0.06, 0.24, D + 0.04]} m={MAT.ink} b={0.03} />
				<Sign p={[0, H + 0.12, D / 2 + 0.024]} w={W - 0.04} h={0.18} text="ATM" opts={{fg: color.goldBright, face: 'sans', weight: 800, size: 96}} lit />
				<Box p={[0, H + 0.01, D / 2 + 0.02]} s={[W + 0.04, 0.012, 0.012]} m={MAT.gold} />
				{/* fascia */}
				<Box p={[0, 1.05, front + 0.01]} s={[W - 0.1, 0.9, 0.02]} m={MAT.steel} b={0.008} />
				{/* screen hood + screen */}
				<group position={[0, 1.27, front + 0.03]} rotation={[-0.12, 0, 0]}>
					<Box p={[0, 0, 0]} s={[0.52, 0.38, 0.04]} m={MAT.ink} b={0.01} />
					<mesh position={[0, 0, 0.021]}>
						<planeGeometry args={[0.46, 0.316]} />
						<meshBasicMaterial map={screenTexture(blinkOn ? t1 : '', t2, fg)} toneMapped={false} />
					</mesh>
					<Box p={[0, 0.2, 0.03]} s={[0.56, 0.025, 0.08]} m={MAT.graphite} />
				</group>
				{/* card slot */}
				<Box p={[0.25, 1.02, front + 0.03]} s={[0.12, 0.05, 0.04]} m={MAT.ink} b={0.008} />
				<Box p={[0.25, 1.02, front + 0.052]} s={[0.08, 0.008, 0.004]} m={slotLight} shadow={false} />
				{/* cash slot */}
				<Box p={[-0.06, 1.02, front + 0.03]} s={[0.36, 0.06, 0.04]} m={MAT.graphite} b={0.01} />
				<Box p={[-0.06, 1.02, front + 0.051]} s={[0.3, 0.014, 0.004]} m={MAT.ink} shadow={false} />
				{d > 0 ? (
					<group position={[-0.06, 1.02, front + 0.05 - 0.075 + noteOut]} rotation={[-0.05 - ease.out(d) * 0.12, 0, 0]}>
						{[0, 1].map((k) => (
							<mesh key={k} position={[k * 0.004, k * 0.004, -k * 0.012]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
								<planeGeometry args={[0.27, 0.15]} />
								<meshStandardMaterial map={banknoteTexture('$')} side={THREE.DoubleSide} roughness={0.85} envMapIntensity={0.3} />
							</mesh>
						))}
					</group>
				) : null}
				{/* keypad shelf */}
				<group position={[0, 0.86, front + 0.08]} rotation={[0.38, 0, 0]}>
					<Box s={[0.5, 0.035, 0.2]} m={MAT.graphite} b={0.012} />
					{new Array(12).fill(0).map((_, i) => {
						const cx = (i % 3) - 1;
						const cz = Math.floor(i / 3) - 1.5;
						return <Box key={i} p={[-0.06 + cx * 0.06, 0.022, cz * 0.042]} s={[0.046, 0.014, 0.032]} m={MAT.silver} b={0.005} />;
					})}
					{[0, 1, 2].map((i) => (
						<Box key={i} p={[0.16, 0.022, (i - 1) * 0.05]} s={[0.07, 0.014, 0.036]} m={i === 0 ? MAT.gold : MAT.steel} b={0.005} />
					))}
				</group>
				{/* receipt slot + lower panel */}
				<Box p={[0.2, 0.62, front + 0.012]} s={[0.12, 0.02, 0.02]} m={MAT.ink} />
				<Box p={[0, 0.35, front + 0.006]} s={[W - 0.14, 0.36, 0.012]} m={MAT.graphite} b={0.006} />
				<Sign p={[0, 0.35, front + 0.014]} w={0.4} h={0.07} text={spaced('24 HOUR')} opts={{fg: color.muted, face: 'sans', weight: 650}} />
			</group>
		</group>
	);
};

// ───────────────────────────── 4. FACTORY ─────────────────────────────

export type FactoryProps = {
	/** 0..1 how hard the works are running: window glow and smoke. */
	running?: number;
	frame?: number;
	sign?: string;
};

const sawRoofGeo = (w: number, d: number, teeth: number, h: number) =>
	cachedGeo(`saw:${q(w)}:${q(d)}:${teeth}:${q(h)}`, () => {
		const s = new THREE.Shape();
		const tw = w / teeth;
		s.moveTo(-w / 2, 0);
		for (let i = 0; i < teeth; i++) {
			const x0 = -w / 2 + i * tw;
			s.lineTo(x0 + tw * 0.86, h);
			s.lineTo(x0 + tw, h);
			s.lineTo(x0 + tw, 0.0);
		}
		s.lineTo(-w / 2, 0);
		const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false});
		g.translate(0, 0, -d / 2);
		return g;
	});

export const Factory: React.FC<FactoryProps> = ({running = 1, frame = 0, sign}) => {
	const run = clamp01(running);
	const W = 2.5;
	const D = 1.5;
	const H = 0.95;
	const teeth = 4;
	const roofH = 0.38;
	const chim: Vec3 = [0.88, 0, -0.45];
	const chimH = 2.35;
	const puffs = 8;
	const life = 96;
	return (
		<group>
			<Box p={[0, 0.04, 0]} s={[W + 0.2, 0.08, D + 0.2]} m={MAT.graphite} b={0.015} />
			<group position={[0, 0.08, 0]}>
				<Box p={[0, H / 2, 0]} s={[W, H, D]} m={M.brick} />
				<Box p={[0, 0.07, 0]} s={[W + 0.03, 0.14, D + 0.03]} m={M.brickDark} />
				<Box p={[0, H - 0.03, 0]} s={[W + 0.06, 0.06, D + 0.06]} m={MAT.stone} b={0.01} />
				{/* pilasters + tall windows on front and sides */}
				{new Array(6).fill(0).map((_, i) => (
					<Box key={i} p={[-W / 2 + (i * W) / 5, H / 2, D / 2 + 0.02]} s={[0.07, H - 0.06, 0.04]} m={M.brickDark} />
				))}
				{new Array(5).fill(0).map((_, i) => {
					const x = -W / 2 + ((i + 0.5) * W) / 5;
					if (i === 2) return null;
					return <Win key={i} p={[x, 0.52, D / 2 + 0.01]} w={0.3} h={0.48} mat={windowMat(`fac-${i}`, frame, run)} surround={MAT.stone} />;
				})}
				{([-1, 1] as const).flatMap((s) =>
					[-0.4, 0.3].map((z) => <Win key={`${s}${z}`} p={[s * (W / 2 + 0.01), 0.52, z]} ry={(s * Math.PI) / 2} w={0.3} h={0.48} mat={windowMat(`fac-s${s}${z}`, frame, run)} surround={MAT.stone} />),
				)}
				{/* loading door */}
				<Box p={[0, 0.34, D / 2 + 0.02]} s={[0.46, 0.68, 0.03]} m={MAT.stone} />
				<Box p={[0, 0.32, D / 2 + 0.035]} s={[0.38, 0.62, 0.01]} m={MAT.steel} />
				{new Array(8).fill(0).map((_, i) => (
					<Box key={i} p={[0, 0.06 + i * 0.075, D / 2 + 0.042]} s={[0.38, 0.008, 0.006]} m={MAT.graphite} shadow={false} />
				))}
				{sign ? (
					<>
						<Box p={[0, 0.8, D / 2 + 0.03]} s={[0.9, 0.14, 0.02]} m={MAT.ink} />
						<Sign p={[0, 0.8, D / 2 + 0.042]} w={0.86} h={0.12} text={spaced(sign)} opts={{fg: color.gold, face: 'sans', weight: 700}} />
					</>
				) : null}
				{/* sawtooth roof */}
				<group position={[0, H, 0]}>
					<mesh geometry={sawRoofGeo(W, D, teeth, roofH)} material={M.roof} castShadow receiveShadow />
					{new Array(teeth).fill(0).map((_, i) => {
						const x = -W / 2 + (i + 1) * (W / teeth);
						return <Box key={i} p={[x + 0.004, roofH / 2, 0]} s={[0.008, roofH * 0.8, D * 0.92]} m={run > 0.05 ? windowMat(`fac-roof-${i}`, frame, run) : MAT.windowDark} shadow={false} />;
					})}
				</group>
				{/* chimney */}
				<group position={chim}>
					<Box p={[0, 0.2, 0]} s={[0.42, 0.4, 0.42]} m={M.brickDark} b={0.01} />
					<Cyl p={[0, chimH / 2, 0]} rt={0.11} rb={0.17} h={chimH} m={M.brick} seg={20} />
					{[0.6, 1.3].map((y) => (
						<Cyl key={y} p={[0, y, 0]} rt={0.17 - (0.06 * y) / chimH + 0.012} h={0.04} m={M.brickDark} seg={20} />
					))}
					<Cyl p={[0, chimH - 0.06, 0]} rt={0.14} rb={0.125} h={0.12} m={MAT.stone} seg={20} />
					<Cyl p={[0, chimH + 0.001, 0]} rt={0.09} h={0.01} m={MAT.ink} seg={20} shadow={false} />
				</group>
				{/* smoke */}
				{run > 0.01
					? new Array(puffs).fill(0).map((_, i) => {
							const u = (((frame + (i * life) / puffs) % life) + life) % life / life;
							const op = (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88) * 0.6 * run;
							const s = 0.1 + u * 0.34 + random(`puff-s-${i}`) * 0.05;
							return (
								<mesh key={i} position={[chim[0] + u * 0.55 + Math.sin(u * 5 + i) * 0.05, chimH + 0.05 + u * 1.0, chim[2] + u * 0.15]} scale={s}>
									<icosahedronGeometry args={[1, 2]} />
									<meshStandardMaterial color="#77726A" roughness={1} transparent opacity={op} depthWrite={false} envMapIntensity={0.2} />
								</mesh>
							);
						})
					: null}
			</group>
		</group>
	);
};

// ───────────────────────────── 5. OFFICE TOWER ─────────────────────────────

export type SkyscraperProps = {
	/** Total height to the roof (antenna adds ~0.5). Default 3.4. */
	height?: number;
	/** 0..1 share of lit windows. */
	lights?: number;
	frame?: number;
	seed?: string;
	/** Optional name band over the entrance. */
	sign?: string;
};

const TowerTier: React.FC<{y: number; w: number; d: number; h: number; lights: number; frame: number; seed: string}> = ({y, w, d, h, lights, frame, seed}) => {
	const fh = 0.15;
	const rows = Math.max(1, Math.floor((h - 0.04) / fh));
	const faces: Array<{ry: number; len: number; off: number}> = [
		{ry: 0, len: w, off: d / 2},
		{ry: Math.PI, len: w, off: d / 2},
		{ry: Math.PI / 2, len: d, off: w / 2},
		{ry: -Math.PI / 2, len: d, off: w / 2},
	];
	return (
		<group position={[0, y, 0]}>
			<Box p={[0, h / 2, 0]} s={[w, h, d]} m={M.towerGlass} />
			{faces.map((f, fi) => {
				const cols = Math.max(2, Math.round(f.len / 0.15));
				const cw = f.len / cols;
				return (
					<group key={fi} rotation={[0, f.ry, 0]}>
						{new Array(cols + 1).fill(0).map((_, ci) => (
							<Box key={`m${ci}`} p={[-f.len / 2 + ci * cw, h / 2, f.off + 0.008]} s={[0.014, h, 0.016]} m={MAT.steel} shadow={false} />
						))}
						{new Array(rows).fill(0).map((_, ri) => (
							<Box key={`r${ri}`} p={[0, 0.02 + ri * fh, f.off + 0.006]} s={[f.len, 0.02, 0.012]} m={MAT.graphite} shadow={false} />
						))}
						{new Array(rows).fill(0).flatMap((_, ri) =>
							new Array(cols).fill(0).map((__, ci) => {
								const mat = windowMat(`${seed}-${fi}-${ri}-${ci}`, frame, lights);
								if (mat === MAT.windowDark) return null;
								return <Box key={`${ri}-${ci}`} p={[-f.len / 2 + (ci + 0.5) * cw, 0.02 + (ri + 0.55) * fh, f.off + 0.003]} s={[cw - 0.025, fh - 0.04, 0.006]} m={mat} shadow={false} />;
							}),
						)}
					</group>
				);
			})}
			<Box p={[0, h + 0.015, 0]} s={[w + 0.04, 0.03, d + 0.04]} m={MAT.goldDeep} />
		</group>
	);
};

export const Skyscraper: React.FC<SkyscraperProps> = ({height = 3.4, lights = 0.6, frame = 0, seed = 'tower', sign}) => {
	const pod = 0.32;
	const Hs = height - pod;
	const t1 = Hs * 0.58;
	const t2 = Hs * 0.27;
	const t3 = Hs * 0.15;
	return (
		<group>
			{/* podium */}
			<Box p={[0, pod / 2, 0]} s={[1.5, pod, 1.3]} m={MAT.stone} b={0.012} />
			<Box p={[0, 0.13, 0.651]} s={[0.7, 0.22, 0.01]} m={M.interior} shadow={false} />
			{[-0.35, -0.175, 0, 0.175, 0.35].map((x) => (
				<Box key={x} p={[x, 0.13, 0.66]} s={[0.018, 0.24, 0.02]} m={MAT.goldDeep} shadow={false} />
			))}
			<Box p={[0, 0.27, 0.68]} s={[0.84, 0.03, 0.12]} m={MAT.gold} />
			{sign ? <Sign p={[0, pod - 0.02, 0.652]} w={1.0} h={0.07} text={spaced(sign)} opts={{fg: color.goldDeep, face: 'sans', weight: 700}} /> : null}
			<TowerTier y={pod} w={1.15} d={1.0} h={t1} lights={lights} frame={frame} seed={`${seed}-a`} />
			<TowerTier y={pod + t1 + 0.03} w={0.9} d={0.78} h={t2} lights={lights} frame={frame} seed={`${seed}-b`} />
			<TowerTier y={pod + t1 + t2 + 0.06} w={0.62} d={0.54} h={t3} lights={lights} frame={frame} seed={`${seed}-c`} />
			{/* crown + antenna */}
			<group position={[0, height + 0.09, 0]}>
				<Box p={[0, 0.04, 0]} s={[0.4, 0.08, 0.34]} m={MAT.steel} b={0.01} />
				<Cyl p={[0, 0.26, 0]} rt={0.01} rb={0.025} h={0.38} m={MAT.silver} seg={8} />
				<Cyl p={[0, 0.5, 0]} rt={0.004} rb={0.008} h={0.14} m={MAT.silver} seg={6} />
				<mesh position={[0, 0.58, 0]} material={Math.sin(frame * 0.12) > 0.2 ? MAT.goldGlow : MAT.goldDeep}>
					<sphereGeometry args={[0.022, 10, 8]} />
				</mesh>
			</group>
		</group>
	);
};
/** Alias: same component. */
export const OfficeTower = Skyscraper;

// ───────────────────────────── 6. HOUSE ─────────────────────────────

export type HouseProps = {
	/** Show a "FOR SALE" sign (or custom text). */
	forSale?: boolean | string;
	/** Optional price board, e.g. "$350,000". */
	price?: string;
	/** Price board turns crimson (falling prices, foreclosure). */
	priceFalling?: boolean;
	lightsOn?: number;
	frame?: number;
};

const gableGeo = (w: number, h: number, d: number) =>
	cachedGeo(`gable:${q(w)}:${q(h)}:${q(d)}`, () => {
		const s = new THREE.Shape();
		s.moveTo(-w / 2, 0);
		s.lineTo(w / 2, 0);
		s.lineTo(0, h);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false});
		g.translate(0, 0, -d / 2);
		return g;
	});

export const House: React.FC<HouseProps> = ({forSale = false, price, priceFalling = false, lightsOn = 0.8, frame = 0}) => {
	const W = 1.3;
	const D = 1.0;
	const H = 0.8;
	const gh = 0.5;
	const front = D / 2;
	const slope = Math.atan2(gh, W / 2);
	const roofLen = Math.hypot(W / 2, gh) + 0.14;
	const saleText = typeof forSale === 'string' ? forSale : 'FOR SALE';
	const on = lightsOn;
	return (
		<group>
			{/* lot */}
			<Box p={[0, 0.025, 0.1]} s={[1.95, 0.05, 1.5]} m={M.lot} b={0.015} />
			{[0, 1, 2].map((i) => (
				<Box key={i} p={[-0.2, 0.055, front + 0.12 + i * 0.16]} s={[0.22, 0.012, 0.11]} m={MAT.stone} b={0.004} />
			))}
			<group position={[0, 0.05, 0]}>
				<Box p={[0, 0.05, 0]} s={[W + 0.04, 0.1, D + 0.04]} m={MAT.stoneDark} />
				<Box p={[0, H / 2 + 0.05, 0]} s={[W, H - 0.1, D]} m={MAT.paper} />
				{/* gable walls */}
				<mesh position={[0, H, 0]} geometry={gableGeo(W, gh, D)} material={MAT.paper} castShadow receiveShadow />
				{/* roof planes */}
				{([-1, 1] as const).map((s) => (
					<group key={s} position={[(s * W) / 4, H + gh / 2, 0]} rotation={[0, 0, -s * slope]}>
						<Box p={[s * 0.0, 0.035, 0]} s={[roofLen, 0.05, D + 0.18]} m={M.roof} b={0.01} />
						{new Array(6).fill(0).map((_, i) => (
							<Box key={i} p={[(i - 2.5) * (roofLen / 6), 0.062, 0]} s={[0.008, 0.006, D + 0.16]} m={MAT.graphite} shadow={false} />
						))}
					</group>
				))}
				<Cyl p={[0, H + gh + 0.03, 0]} r={[Math.PI / 2, 0, 0]} rt={0.03} h={D + 0.2} m={M.roof} seg={10} />
				{/* chimney */}
				<Box p={[0.34, H + gh * 0.75, -0.2]} s={[0.16, 0.62, 0.16]} m={M.brick} />
				<Box p={[0.34, H + gh * 0.75 + 0.32, -0.2]} s={[0.2, 0.04, 0.2]} m={MAT.stoneDark} />
				{/* door */}
				<Box p={[-0.2, 0.31, front + 0.01]} s={[0.28, 0.5, 0.02]} m={MAT.stone} />
				<Box p={[-0.2, 0.3, front + 0.022]} s={[0.22, 0.45, 0.012]} m={MAT.wood} />
				<mesh position={[-0.13, 0.3, front + 0.035]} material={MAT.goldBright}>
					<sphereGeometry args={[0.014, 10, 8]} />
				</mesh>
				<Box p={[-0.2, 0.58, front + 0.08]} s={[0.36, 0.03, 0.16]} m={M.roof} />
				<Box p={[-0.2, 0.055, front + 0.06]} s={[0.36, 0.05, 0.12]} m={MAT.stone} />
				{/* windows */}
				<Win p={[0.32, 0.45, front + 0.01]} w={0.34} h={0.3} mat={windowMat('house-f', frame, on)} />
				<Win p={[0, H + 0.17, front + 0.01]} w={0.18} h={0.16} mat={windowMat('house-g', frame, on)} />
				{([-1, 1] as const).map((s) => (
					<Win key={s} p={[s * (W / 2 + 0.01), 0.45, 0]} ry={(s * Math.PI) / 2} w={0.3} h={0.28} mat={windowMat(`house-s${s}`, frame, on)} />
				))}
			</group>
			{/* sale sign */}
			{forSale ? (
				<group position={[0.62, 0.05, 0.7]}>
					<Box p={[-0.2, 0.32, 0]} s={[0.03, 0.64, 0.03]} m={MAT.wood} />
					<Box p={[-0.06, 0.62, 0]} s={[0.32, 0.025, 0.025]} m={MAT.wood} />
					{[-0.14, 0.06].map((x) => (
						<Box key={x} p={[x, 0.585, 0]} s={[0.004, 0.05, 0.004]} m={MAT.steel} shadow={false} />
					))}
					<group position={[-0.04, 0.47, 0]} rotation={[0, 0, Math.sin(frame * 0.06) * 0.03]}>
						<Box s={[0.32, 0.18, 0.012]} m={MAT.paper} />
						<Sign p={[0, 0, 0.007]} w={0.3} h={0.16} text={saleText} opts={{fg: color.paperInk, face: 'sans', weight: 800, size: 38, border: color.paperInk}} />
					</group>
					{price ? (
						<group position={[-0.04, 0.3, 0]}>
							<Box s={[0.3, 0.1, 0.012]} m={priceFalling ? MAT.crimson : MAT.ink} />
							<Sign p={[0, 0, 0.007]} w={0.28} h={0.09} text={price} opts={{fg: priceFalling ? color.cream : color.goldBright, face: 'mono', weight: 600, size: 68}} />
						</group>
					) : null}
				</group>
			) : price ? (
				<group position={[0.62, 0.05, 0.7]}>
					<Box p={[-0.2, 0.2, 0]} s={[0.03, 0.4, 0.03]} m={MAT.wood} />
					<group position={[-0.06, 0.34, 0.02]}>
						<Box s={[0.3, 0.1, 0.012]} m={priceFalling ? MAT.crimson : MAT.ink} />
						<Sign p={[0, 0, 0.007]} w={0.28} h={0.09} text={price} opts={{fg: priceFalling ? color.cream : color.goldBright, face: 'mono', weight: 600, size: 68}} />
					</group>
				</group>
			) : null}
		</group>
	);
};

// ───────────────────────────── 7. GOVERNMENT BUILDING ─────────────────────────────

export type GovernmentBuildingProps = {sign?: string; lightsOn?: number; frame?: number; flag?: boolean};

export const GovernmentBuilding: React.FC<GovernmentBuildingProps> = ({sign, lightsOn = 0.75, frame = 0, flag = true}) => {
	const base = 0.36;
	return (
		<group>
			{/* podium + wide steps across the front */}
			<Box p={[0, base / 2, -0.3]} s={[4.2, base, 1.7]} m={MAT.stoneDark} b={0.015} />
			<Box p={[0, base - 0.02, -0.3]} s={[4.24, 0.04, 1.74]} m={MAT.stone} />
			<Steps n={6} top={base} width={2.6} front={1.35} back={0.4} inset={0.06} />
			{[-1, 1].map((s) => (
				<Box key={s} p={[s * 1.36, base / 2 + 0.03, 0.9]} s={[0.14, base + 0.06, 0.9]} m={MAT.stone} b={0.01} />
			))}
			<group position={[0, base, 0]}>
				<WingBlock x={-1.5} w={1.15} d={1.4} h={1.2} zFront={0.4} frame={frame} on={lightsOn} seed="gov-l" />
				<WingBlock x={1.5} w={1.15} d={1.4} h={1.2} zFront={0.4} frame={frame} on={lightsOn} seed="gov-r" />
				{/* central block */}
				<Box p={[0, 0.85, -0.3]} s={[1.9, 1.7, 1.4]} m={MAT.stone} />
				<Box p={[0, 1.72, -0.3]} s={[2.0, 0.06, 1.5]} m={MAT.stone} b={0.012} />
				<Box p={[0, 0.48, 0.41]} s={[0.46, 0.96, 0.03]} m={MAT.stoneDark} />
				<Box p={[0, 0.45, 0.425]} s={[0.36, 0.88, 0.01]} m={M.bronzeDoor} />
				{[-0.6, 0.6].map((x) => (
					<Win key={x} p={[x, 0.7, 0.41]} w={0.17} h={0.4} mat={windowMat(`gov-c-${x}`, frame, lightsOn)} />
				))}
				<group position={[0, 0, 0.95]}>
					<Portico width={2.1} colXs={[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9]} colH={1.3} depth={0.7} sign={sign} emblem={false} pedH={0.34} colR={0.07} />
				</group>
				{/* tall drum with peristyle, cream dome */}
				<group position={[0, 1.75, -0.35]}>
					<Cyl p={[0, 0.08, 0]} rt={0.72} rb={0.74} h={0.16} m={MAT.stone} seg={40} />
					<Cyl p={[0, 0.45, 0]} rt={0.56} h={0.6} m={M.stoneWarm} seg={40} />
					{new Array(16).fill(0).map((_, i) => {
						const a = (i / 16) * Math.PI * 2;
						return (
							<React.Fragment key={i}>
								<Cyl p={[Math.sin(a) * 0.66, 0.45, Math.cos(a) * 0.66]} rt={0.025} rb={0.03} h={0.58} m={MAT.stone} seg={10} />
								<group position={[Math.sin(a + Math.PI / 16) * 0.565, 0.45, Math.cos(a + Math.PI / 16) * 0.565]} rotation={[0, a + Math.PI / 16, 0]}>
									<Box s={[0.08, 0.3, 0.01]} m={windowMat(`gov-d-${i}`, frame, lightsOn)} shadow={false} />
								</group>
							</React.Fragment>
						);
					})}
					<Cyl p={[0, 0.77, 0]} rt={0.71} rb={0.71} h={0.06} m={MAT.stone} seg={40} />
					<Cyl p={[0, 0.86, 0]} rt={0.54} rb={0.58} h={0.12} m={M.stoneWarm} seg={40} />
					<group position={[0, 0.92, 0]}>
						<Dome r={0.53} m={MAT.stone} rib={M.stoneShade} lantern={MAT.stone} ribs={16} />
					</group>
				</group>
				{flag ? (
					<group position={[-1.75, 1.33, 0.2]}>
						<Flag h={0.95} frame={frame} w={0.42} fh={0.26} />
					</group>
				) : null}
			</group>
		</group>
	);
};

// ───────────────────────────── 8. SHOP ─────────────────────────────

export type ShopProps = {sign?: string; closed?: boolean; frame?: number};

export const Shop: React.FC<ShopProps> = ({sign = 'SHOP', closed = false, frame = 0}) => {
	const W = 1.6;
	const D = 1.1;
	const H = 1.5;
	const front = D / 2;
	const disp = closed ? MAT.windowDark : M.interior;
	const stripes = 9;
	const sw = (W + 0.06) / stripes;
	const awnDepth = 0.4;
	const awnDrop = 0.2;
	const awnAng = Math.atan2(awnDrop, awnDepth);
	const awnLen = Math.hypot(awnDepth, awnDrop);
	return (
		<group>
			<Box p={[0, 0.02, 0.1]} s={[W + 0.3, 0.04, D + 0.4]} m={MAT.stoneDark} b={0.01} />
			<group position={[0, 0.04, 0]}>
				<Box p={[0, H / 2, 0]} s={[W, H, D]} m={MAT.paper} />
				<Box p={[0, H + 0.04, 0]} s={[W + 0.08, 0.08, D + 0.08]} m={MAT.stone} b={0.012} />
				<Box p={[0, 0.87, front + 0.01]} s={[W + 0.02, 0.035, 0.03]} m={MAT.stone} />
				{/* upper windows */}
				{[-0.4, 0.4].map((x) => (
					<Win key={x} p={[x, 1.18, front + 0.01]} w={0.3} h={0.34} mat={windowMat(`shop-u-${x}`, frame, closed ? 0.2 : 0.8)} />
				))}
				{/* shopfront: fascia + sign */}
				<Box p={[0, 0.78, front + 0.04]} s={[W - 0.02, 0.16, 0.06]} m={MAT.ink} b={0.01} />
				<Sign p={[0, 0.78, front + 0.072]} w={W - 0.16} h={0.12} text={spaced(sign)} opts={{fg: closed ? color.muted : color.goldBright, face: 'serif', weight: 700}} lit={!closed} />
				{/* display bay */}
				<group position={[-0.24, 0, front]}>
					<Box p={[0, 0.1, 0.1]} s={[0.96, 0.2, 0.2]} m={MAT.graphite} b={0.01} />
					<Box p={[0, 0.42, 0.005]} s={[0.92, 0.44, 0.01]} m={disp} shadow={false} />
					{/* goods: gold coin stacks and boxed goods */}
					{[-0.3, -0.12, 0.06, 0.26].map((x, i) => (
						<React.Fragment key={x}>
							{i % 2 === 0 ? (
								new Array(2 + i).fill(0).map((_, k) => <Cyl key={k} p={[x, 0.215 + k * 0.022, 0.1]} rt={0.045} h={0.02} m={MAT.gold} seg={18} />)
							) : (
								<Box p={[x, 0.27, 0.09]} s={[0.1, 0.14, 0.08]} m={i === 1 ? MAT.paperShade : MAT.leather} b={0.008} />
							)}
						</React.Fragment>
					))}
					<mesh position={[0, 0.42, 0.2]} material={M.glassTint}>
						<boxGeometry args={[0.92, 0.44, 0.006]} />
					</mesh>
					{[-0.47, 0.47].map((x) => (
						<Box key={x} p={[x, 0.42, 0.1]} s={[0.03, 0.46, 0.21]} m={MAT.ink} />
					))}
					<Box p={[0, 0.65, 0.1]} s={[0.97, 0.03, 0.21]} m={MAT.ink} />
				</group>
				{/* door */}
				<Box p={[0.5, 0.34, front + 0.012]} s={[0.36, 0.68, 0.024]} m={MAT.ink} />
				<Box p={[0.5, 0.33, front + 0.026]} s={[0.28, 0.62, 0.008]} m={MAT.wood} />
				<Box p={[0.5, 0.44, front + 0.032]} s={[0.2, 0.28, 0.006]} m={closed ? MAT.windowDark : windowMat('shop-door', frame, 1)} shadow={false} />
				<Cyl p={[0.6, 0.3, front + 0.04]} r={[Math.PI / 2, 0, 0]} rt={0.01} h={0.02} m={MAT.goldBright} seg={8} />
				{closed ? (
					<group position={[0.5, 0.44, front + 0.045]} rotation={[0, 0, Math.sin(frame * 0.08) * 0.04]}>
						<Box p={[0, 0.17, -0.002]} s={[0.003, 0.08, 0.003]} m={MAT.steel} shadow={false} />
						<Box s={[0.22, 0.085, 0.008]} m={MAT.crimson} b={0.004} />
						<Sign p={[0, 0, 0.005]} w={0.2} h={0.07} text="CLOSED" opts={{fg: color.cream, face: 'sans', weight: 800, size: 82}} />
					</group>
				) : null}
				{/* striped awning */}
				<group position={[0, 0.98, front + 0.06]}>
					{new Array(stripes).fill(0).map((_, i) => {
						const x = -(W + 0.06) / 2 + (i + 0.5) * sw;
						const m = i % 2 ? M.awningGold : MAT.paper;
						return (
							<React.Fragment key={i}>
								<group position={[x, -awnDrop / 2, awnDepth / 2]} rotation={[awnAng, 0, 0]}>
									<Box s={[sw + 0.002, 0.018, awnLen]} m={m} />
								</group>
								<Box p={[x, -awnDrop - 0.045, awnDepth + 0.005]} s={[sw + 0.002, 0.09, 0.012]} m={m} />
								<mesh position={[x, -awnDrop - 0.09, awnDepth + 0.005]} rotation={[Math.PI / 2, 0, 0]} material={m} castShadow>
									<cylinderGeometry args={[sw / 2, sw / 2, 0.012, 14, 1, false, Math.PI / 2, Math.PI]} />
								</mesh>
							</React.Fragment>
						);
					})}
					<Cyl p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.015} h={W + 0.06} m={MAT.goldDeep} seg={10} />
				</group>
			</group>
		</group>
	);
};

// ───────────────────────────── 9. STOCK EXCHANGE ─────────────────────────────

export type TickerItem = {symbol: string; value: string; direction: 'up' | 'down' | 'flat'};

const tickerCache = new Map<string, THREE.CanvasTexture>();
/**
 * LED-style ticker strip texture (repeat-wrapped horizontally). Up = gold ▲, down = crimson ▼.
 * Draws a dot-matrix mask over the text so it reads as an LED board.
 */
export const tickerTexture = (items: TickerItem[], opts: {h?: number; bg?: string; led?: boolean} = {}): THREE.CanvasTexture => {
	const {h = 96, bg = '#0B0C0E', led = true} = opts;
	const key = JSON.stringify([items, h, bg, led]);
	const hit = tickerCache.get(key);
	if (hit) return hit;
	const size = Math.round(h * 0.56);
	const meas = document.createElement('canvas').getContext('2d')!;
	meas.font = `600 ${size}px ${font.mono}`;
	const gap = size * 1.4;
	const widths = items.map((it) => meas.measureText(`${it.symbol} ${it.value}`).width + size * 1.2 + gap);
	const total = Math.max(256, Math.ceil(widths.reduce((a, b) => a + b, 0)));
	const w = Math.min(4096, total);
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const g = cv.getContext('2d')!;
	g.fillStyle = bg;
	g.fillRect(0, 0, w, h);
	g.font = `600 ${size}px ${font.mono}`;
	g.textBaseline = 'middle';
	let x = gap / 2;
	items.forEach((it, i) => {
		const c = it.direction === 'up' ? color.goldBright : it.direction === 'down' ? color.crimsonBright : color.cream;
		g.fillStyle = color.cream;
		g.fillText(it.symbol, x, h / 2);
		const sw = meas.measureText(`${it.symbol} `).width;
		g.fillStyle = c;
		g.fillText(it.value, x + sw, h / 2);
		const vx = x + meas.measureText(`${it.symbol} ${it.value}`).width + size * 0.35;
		const tri = size * 0.32;
		g.beginPath();
		if (it.direction === 'up') {
			g.moveTo(vx, h / 2 + tri * 0.6);
			g.lineTo(vx + tri * 1.6, h / 2 + tri * 0.6);
			g.lineTo(vx + tri * 0.8, h / 2 - tri * 0.8);
		} else if (it.direction === 'down') {
			g.moveTo(vx, h / 2 - tri * 0.6);
			g.lineTo(vx + tri * 1.6, h / 2 - tri * 0.6);
			g.lineTo(vx + tri * 0.8, h / 2 + tri * 0.8);
		} else {
			g.rect(vx, h / 2 - tri * 0.2, tri * 1.6, tri * 0.4);
		}
		g.fill();
		x += widths[i];
	});
	if (led) {
		g.fillStyle = bg;
		const p = Math.max(3, Math.round(h / 24));
		for (let yy = 0; yy < h; yy += p) g.fillRect(0, yy, w, 1);
		for (let xx = 0; xx < w; xx += p) g.fillRect(xx, 0, 1, h);
	}
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = THREE.RepeatWrapping;
	t.anisotropy = 4;
	tickerCache.set(key, t);
	return t;
};

/**
 * Per-instance clone of a repeat-wrapped texture whose horizontal offset is set every render
 * (deterministic scrolling from `scroll`, in texture widths). `repeat` = how many texture widths
 * fit across the plane.
 */
export const useScrollingTexture = (base: THREE.Texture, scroll: number, repeat: number): THREE.Texture => {
	const tex = useMemo(() => {
		const t = base.clone();
		t.needsUpdate = true;
		return t;
	}, [base]);
	tex.repeat.set(repeat, 1);
	tex.offset.x = ((scroll % 1) + 1) % 1;
	return tex;
};

export const DEFAULT_TICKER: TickerItem[] = [
	{symbol: 'IDX', value: '4,812.6', direction: 'up'},
	{symbol: 'BNK', value: '-12.4%', direction: 'down'},
	{symbol: 'GLD', value: '+1.8%', direction: 'up'},
	{symbol: 'OIL', value: '-3.1%', direction: 'down'},
	{symbol: 'BND', value: '0.0%', direction: 'flat'},
	{symbol: 'TEC', value: '+0.7%', direction: 'up'},
];

export type StockExchangeProps = {sign?: string; items?: TickerItem[]; frame?: number; lightsOn?: number};

export const StockExchange: React.FC<StockExchangeProps> = ({sign = 'EXCHANGE', items = DEFAULT_TICKER, frame = 0, lightsOn = 0.8}) => {
	const W = 2.9;
	const base = 0.2;
	const colH = 1.7;
	const boardW = 1.08;
	const boardH = 0.4;
	const base1 = tickerTexture(items, {h: 96});
	const base2 = tickerTexture([...items].reverse(), {h: 96});
	const aspect1 = base1.image.width / base1.image.height;
	const aspect2 = base2.image.width / base2.image.height;
	const rowH = boardH * 0.38;
	const t1 = useScrollingTexture(base1, frame * 0.004, boardW / rowH / aspect1);
	const t2 = useScrollingTexture(base2, -frame * 0.003, boardW / rowH / aspect2);
	return (
		<group>
			<Box p={[0, base / 2, -0.25]} s={[3.1, base, 1.8]} m={MAT.stoneDark} b={0.015} />
			<Steps n={4} top={base} width={3.1} front={1.05} back={0.6} inset={0.06} />
			<group position={[0, base, 0]}>
				{/* body */}
				<Box p={[0, 1.0, -0.35]} s={[W - 0.2, 2.0, 1.4]} m={MAT.stone} />
				{/* door bay */}
				<Box p={[0, 0.48, 0.37]} s={[0.62, 0.96, 0.04]} m={MAT.stoneDark} b={0.01} />
				<Box p={[0, 0.44, 0.39]} s={[0.5, 0.86, 0.01]} m={M.bronzeDoor} />
				<Box p={[0, 0.44, 0.396]} s={[0.006, 0.86, 0.006]} m={MAT.gold} shadow={false} />
				{/* the big board above the door */}
				<group position={[0, 1.34, 0.42]}>
					<Box s={[boardW + 0.1, boardH + 0.1, 0.06]} m={MAT.ink} b={0.015} />
					<Box p={[0, 0, 0.02]} s={[boardW + 0.12, boardH + 0.12, 0.03]} m={MAT.goldDeep} b={0.01} visible />
					<Box p={[0, 0, 0.035]} s={[boardW + 0.02, boardH + 0.02, 0.02]} m={MAT.ink} />
					<mesh position={[0, boardH * 0.22, 0.047]}>
						<planeGeometry args={[boardW, rowH]} />
						<meshBasicMaterial map={t1} toneMapped={false} />
					</mesh>
					<mesh position={[0, -boardH * 0.22, 0.047]}>
						<planeGeometry args={[boardW, rowH]} />
						<meshBasicMaterial map={t2} toneMapped={false} />
					</mesh>
					<Box p={[0, 0, 0.048]} s={[boardW, 0.008, 0.002]} m={MAT.goldDeep} shadow={false} />
				</group>
				{/* windows in the outer bays */}
				{[-1, 1].flatMap((s) => [0.55, 1.25].map((y) => <Win key={`${s}${y}`} p={[s * 1.0, y, 0.36]} w={0.2} h={0.42} mat={windowMat(`ex-${s}-${y}`, frame, lightsOn)} />))}
				{/* columns grouped either side of the board */}
				<group position={[0, 0, 0.72]}>
					<Portico width={W} colXs={[-1.3, -0.98, -0.66, 0.66, 0.98, 1.3]} colH={colH} depth={0.85} sign={sign} emblem={false} pedH={0.42} colR={0.075} />
				</group>
			</group>
		</group>
	);
};

// ───────────────────────────── gallery ─────────────────────────────

const cyc = (frame: number, len = 240) => ((frame % len) + len) % len;

export const GALLERY_BUILDINGS: GalleryItem[] = [
	{
		name: 'bank',
		label: 'Bank · build + collapse',
		fit: 0.86,
		render: (frame) => {
			const f = cyc(frame);
			return <Bank build={seg(f, 0, 70)} collapse={seg(f, 110, 200)} frame={frame} crowdGlow={f > 70 && f < 110 ? Math.sin(((f - 70) / 40) * Math.PI) : 0} />;
		},
	},
	{
		name: 'centralBank',
		label: 'Central bank',
		fit: 0.68,
		render: (frame) => <CentralBank frame={frame} />,
	},
	{
		name: 'atm',
		label: 'ATM · dispense / out of order',
		fit: 1.25,
		render: (frame) => {
			const f = cyc(frame);
			return <Atm frame={frame} dispense={f < 120 ? seg(f, 20, 70) * (1 - seg(f, 95, 115)) : 0} outOfOrder={f >= 130} />;
		},
	},
	{
		name: 'factory',
		label: 'Factory',
		fit: 0.9,
		render: (frame) => <Factory frame={frame} running={0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frame / 30))} />,
	},
	{
		name: 'skyscraper',
		label: 'Office tower',
		fit: 0.85,
		render: (frame) => <Skyscraper frame={frame} height={3.3} lights={0.25 + 0.55 * seg(cyc(frame), 0, 120)} />,
	},
	{
		name: 'house',
		label: 'House · for sale',
		fit: 1.2,
		render: (frame) => <House frame={frame} forSale price={cyc(frame) < 120 ? '$450,000' : '$180,000'} priceFalling={cyc(frame) >= 120} />,
	},
	{
		name: 'government',
		label: 'Government building',
		fit: 0.68,
		render: (frame) => <GovernmentBuilding frame={frame} />,
	},
	{
		name: 'shop',
		label: 'Shop · open / closed',
		fit: 1.2,
		render: (frame) => <Shop frame={frame} closed={cyc(frame) >= 120} />,
	},
	{
		name: 'stockExchange',
		label: 'Stock exchange',
		fit: 0.8,
		render: (frame) => <StockExchange frame={frame} />,
	},
];
