/**
 * 3D kit: Money. Banknotes, bundles, the "fund" cash pile, coins, bags, bullion, wallets,
 * briefcases, safes, chests, cards, plus frame-driven money flow and money rain.
 *
 * Kit conventions (see materials.ts): metres, origin at floor level and centred, front faces +Z,
 * pure functions of props (animation comes in as 0..1 props or a `frame`), seeded randomness only.
 * Every currency mark takes a `symbol` prop ('$' default; '£', '€', '¥' work). Generic designs only:
 * no real banknote designs, logos, brands or portraits.
 */
import React from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {ConvexGeometry} from 'three/examples/jsm/geometries/ConvexGeometry.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {color, font} from '../../../design/tokens';
import type {GalleryItem} from './gallery';
import {MAT, arc, banknoteTexture, clamp01, ease, labelTexture, lerp, type Vec3} from './materials';

// ---------------------------------------------------------------------------------------------
// Shared helpers, geometry and materials (all memoised once per module)
// ---------------------------------------------------------------------------------------------

const TAU = Math.PI * 2;
/** Real-ish banknote size (metres). */
export const NOTE_W = 0.156;
export const NOTE_D = 0.066;

type Seed = string | number;

const once = <T,>(make: () => T) => {
	let v: T | undefined;
	return (): T => {
		if (v === undefined) v = make();
		return v;
	};
};
const memo = <T,>(make: (key: string) => T) => {
	const m = new Map<string, T>();
	return (key: string): T => {
		let v = m.get(key);
		if (v === undefined) {
			v = make(key);
			m.set(key, v);
		}
		return v;
	};
};
const makeCanvas = (w: number, h: number) => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d')!] as const;
};
const colorTex = (c: HTMLCanvasElement) => {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};
const dataTex = (c: HTMLCanvasElement) => {
	const t = new THREE.CanvasTexture(c);
	t.anisotropy = 8;
	return t;
};
const smoothstep = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const rnd = (seed: Seed, ...k: Array<string | number>) => random(`${seed}|${k.join('|')}`);
const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
	g.beginPath();
	g.moveTo(x + r, y);
	g.arcTo(x + w, y, x + w, y + h, r);
	g.arcTo(x + w, y + h, x, y + h, r);
	g.arcTo(x, y + h, x, y, r);
	g.arcTo(x, y, x + w, y, r);
	g.closePath();
};
/** Draws text with a light/dark offset so it reads as embossed (on grey maps that tint metal). */
const embossText = (g: CanvasRenderingContext2D, text: string, x: number, y: number, d = 2, mid = '#C4C4C4') => {
	g.fillStyle = '#5E5E5E';
	g.fillText(text, x + d, y + d);
	g.fillStyle = '#FFFFFF';
	g.fillText(text, x - d * 0.8, y - d * 0.8);
	g.fillStyle = mid;
	g.fillText(text, x, y);
};

const rbox = memo((key: string) => {
	const [w, h, d, r] = key.split(',').map(Number);
	return new RoundedBoxGeometry(w, h, d, 3, r);
});
/** Rounded box geometry, cached by size. */
const RB = (w: number, h: number, d: number, r = 0.004) => rbox(`${w},${h},${d},${Math.min(r, w / 2.01, h / 2.01, d / 2.01)}`);

const metalColor = {gold: color.gold, silver: '#C9C6BF'} as const;
export type Metal = keyof typeof metalColor;
const metalMat = memo((m: string) => (m === 'silver' ? MAT.silver : MAT.gold));

// --- banknote materials ------------------------------------------------------------------------
const noteFront = memo(
	(symbol) => new THREE.MeshStandardMaterial({map: banknoteTexture(symbol), color: '#E6E0D2', roughness: 0.82, envMapIntensity: 0.3}),
);
const noteBack = memo((symbol) => {
	const t = banknoteTexture(symbol).clone();
	t.wrapS = THREE.RepeatWrapping;
	t.repeat.x = -1;
	t.offset.x = 1;
	t.needsUpdate = true;
	return new THREE.MeshStandardMaterial({map: t, color: '#ECE6D8', roughness: 0.85, envMapIntensity: 0.3, side: THREE.BackSide});
});
/** Stack-of-sheets edge texture. */
const paperEdgeMat = once(() => {
	const [c, g] = makeCanvas(64, 256);
	g.fillStyle = color.paper;
	g.fillRect(0, 0, 64, 256);
	for (let y = 0; y < 256; y += 3) {
		const r = random(`edge${y}`);
		g.fillStyle = r < 0.3 ? '#B8A882' : r < 0.6 ? color.paperShade : '#D9CBAA';
		g.fillRect(0, y, 64, 1);
	}
	return new THREE.MeshStandardMaterial({map: colorTex(c), color: '#E6E0D2', roughness: 0.9, envMapIntensity: 0.3});
});
const symbolInkMat = memo(
	(symbol) =>
		new THREE.MeshStandardMaterial({
			map: labelTexture(symbol, {fg: color.paperInk, w: 128, h: 128, size: 104}),
			transparent: true,
			roughness: 0.6,
			envMapIntensity: 0.3,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
		}),
);

/** Unit box whose sides (±x, ±z) are material 0 and top/bottom (±y) material 1: 2 draw calls, not 6. */
const sheetBoxGeo = once(() => {
	const g = new THREE.BoxGeometry(1, 1, 1);
	const idx = Array.from(g.index!.array);
	const face = (f: number) => idx.slice(f * 6, f * 6 + 6);
	g.setIndex([...face(0), ...face(1), ...face(4), ...face(5), ...face(2), ...face(3)]);
	g.clearGroups();
	g.addGroup(0, 24, 0);
	g.addGroup(24, 12, 1);
	return g;
});

// --- bent banknote geometry (quantised so flutter never allocates per frame) ---------------------
const BEND_STEPS = 24;
const BEND_ANGLE = 2.3; // radians of curl at bend = 1
const bentNoteGeo = memo((key) => {
	const b = Number(key) / BEND_STEPS;
	const g = new THREE.PlaneGeometry(NOTE_W, NOTE_D, 20, 2);
	g.rotateX(-Math.PI / 2);
	if (b !== 0) {
		const R = NOTE_W / (b * BEND_ANGLE);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const th = p.getX(i) / R;
			p.setX(i, R * Math.sin(th));
			p.setY(i, R * (1 - Math.cos(th)) + Math.sin((p.getZ(i) / NOTE_D) * Math.PI) * 0.002 * b);
		}
		g.computeVertexNormals();
	}
	return g;
});
const bendKey = (bend: number) => String(Math.round(Math.max(-1, Math.min(1, bend)) * BEND_STEPS));
/** Height the note ends rise (negative when curled down). */
const curlRise = (bend: number) => {
	const b = Math.round(Math.max(-1, Math.min(1, bend)) * BEND_STEPS) / BEND_STEPS;
	if (b === 0) return 0;
	const R = NOTE_W / (b * BEND_ANGLE);
	return R * (1 - Math.cos(NOTE_W / 2 / R));
};

// ---------------------------------------------------------------------------------------------
// 1. Banknote
// ---------------------------------------------------------------------------------------------

export type BanknoteProps = {
	symbol?: string;
	/** -1..1 curl: positive lifts the short ends (U shape), negative droops them. */
	bend?: number;
	scale?: number;
};

/** A single generic bill lying face-up (+Y), long side along X, text upright from the front. */
export const Banknote: React.FC<BanknoteProps> = ({symbol = '$', bend = 0, scale = 1}) => {
	const g = bentNoteGeo(bendKey(bend));
	const rise = curlRise(bend);
	return (
		<group scale={scale}>
			<group position={[0, (rise < 0 ? -rise : 0) + 0.0004, 0]}>
				<mesh geometry={g} material={noteFront(symbol)} castShadow receiveShadow />
				<mesh geometry={g} material={noteBack(symbol)} castShadow receiveShadow />
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 2. CashBundle
// ---------------------------------------------------------------------------------------------

export type CashBundleProps = {
	symbol?: string;
	/** Stack height in metres (100 real notes ≈ 0.011; stylised default 0.022). */
	thickness?: number;
	scale?: number;
	/** Show the gold strap. */
	band?: boolean;
	/** Draw the symbol decals on the strap (switch off for hidden bundles). */
	decals?: boolean;
	/** Loose top sheet, slightly skewed. */
	topSheet?: boolean;
	seed?: Seed;
};

/** A banded stack of notes. Origin at the bottom centre, long side along X. */
export const CashBundle: React.FC<CashBundleProps> = ({symbol = '$', thickness = 0.022, scale = 1, band = true, decals = true, topSheet = true, seed = 0}) => {
	const T = thickness;
	const core = topSheet ? T - 0.0009 : T;
	const mats = [paperEdgeMat(), noteFront(symbol)];
	const bw = 0.034;
	return (
		<group scale={scale}>
			<mesh geometry={sheetBoxGeo()} material={mats} scale={[NOTE_W, core, NOTE_D]} position={[0, core / 2, 0]} castShadow receiveShadow />
			{topSheet ? (
				<mesh
					geometry={sheetBoxGeo()}
					material={mats}
					scale={[NOTE_W, 0.0008, NOTE_D]}
					position={[(rnd(seed, 'tx') - 0.5) * 0.005, core + 0.0004, (rnd(seed, 'tz') - 0.5) * 0.004]}
					rotation={[0, (rnd(seed, 'tr') - 0.5) * 0.06, 0]}
					castShadow
					receiveShadow
				/>
			) : null}
			{band ? (
				<>
					<mesh geometry={RB(bw, T + 0.003, NOTE_D + 0.003, 0.0012)} material={MAT.gold} position={[0, T / 2, 0]} castShadow receiveShadow />
					{decals ? (
						<>
							<mesh position={[0, T + 0.0018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={symbolInkMat(symbol)}>
								<planeGeometry args={[bw * 0.85, bw * 0.85]} />
							</mesh>
							<mesh position={[0, T / 2, NOTE_D / 2 + 0.0018]} material={symbolInkMat(symbol)}>
								<planeGeometry args={[Math.min(bw * 0.9, T * 1.05), Math.min(bw * 0.9, T * 1.05)]} />
							</mesh>
						</>
					) : null}
				</>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 3. CashPile — "the fund": bundles appear one by one as `level` rises, vanish as it falls
// ---------------------------------------------------------------------------------------------

export type CashPileProps = {
	/** 0..1 how full the pile is. Bundles drop in one by one (and lift away when it falls). */
	level?: number;
	symbol?: string;
	/** Footprint and full height (metres). */
	width?: number;
	depth?: number;
	height?: number;
	/** Dashed crimson footprint when the pile is (nearly) empty. */
	showEmpty?: boolean;
	seed?: Seed;
};

type Brick = {c: number; r: number; layer: number; x: number; z: number; rot: number};
const pileLayout = memo((key) => {
	const [width, depth, height, seed] = key.split('|');
	const W = Number(width);
	const D = Number(depth);
	const H = Number(height);
	const cols = Math.max(1, Math.round(W / (NOTE_W * 1.25)));
	const s = W / (cols * NOTE_W * 1.03);
	const rows = Math.max(1, Math.round(D / (NOTE_D * s * 1.03)));
	const T = 0.032 * s;
	const maxLayers = Math.max(1, Math.round(H / T));
	const heights: number[] = [];
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			const dx = ((c + 0.5) / cols) * 2 - 1;
			const dz = ((r + 0.5) / rows) * 2 - 1;
			const m = Math.max(0.12, 1 - 0.72 * dx * dx - 0.62 * dz * dz);
			heights.push(Math.max(1, Math.round(maxLayers * m + (random(`pile${seed}-h-${c}-${r}`) - 0.5) * 4)));
		}
	// Every column grows in proportion to its final height, so the heap keeps its mound shape at any level.
	const all: Array<Brick & {key: number}> = [];
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			const h = heights[r * cols + c];
			for (let layer = 0; layer < h; layer++) {
				const j = (k: string) => random(`pile${seed}-${layer}-${c}-${r}-${k}`) - 0.5;
				all.push({
					c,
					r,
					layer,
					key: (layer + 0.5 + j('k') * 0.9) / h,
					x: (c - (cols - 1) / 2) * NOTE_W * s * 1.03 + j('x') * 0.018,
					z: (r - (rows - 1) / 2) * NOTE_D * s * 1.03 + j('z') * 0.006,
					rot: j('r') * 0.1,
				});
			}
		}
	all.sort((a, b) => a.key - b.key);
	const order: Brick[] = all;
	return {cols, rows, s, T, order};
});

const dashMat = once(() => new THREE.MeshStandardMaterial({color: color.crimson, emissive: new THREE.Color(color.crimson), emissiveIntensity: 0.7, roughness: 0.5}));
const Dashes: React.FC<{w: number; d: number; vis: number}> = ({w, d, vis}) => {
	const dash = 0.05;
	const gap = 0.032;
	const out: React.ReactNode[] = [];
	const side = (len: number, place: (t: number) => [number, number, number]) => {
		const n = Math.max(1, Math.floor((len + gap) / (dash + gap)));
		const used = n * dash + (n - 1) * gap;
		for (let i = 0; i < n; i++) {
			const t = -used / 2 + dash / 2 + i * (dash + gap);
			const [x, z, ry] = place(t);
			out.push(
				<mesh key={out.length} position={[x, 0.003, z]} rotation={[0, ry, 0]} scale={[1, 1, vis]} material={dashMat()}>
					<boxGeometry args={[dash, 0.004, 0.014]} />
				</mesh>,
			);
		}
	};
	side(w, (t) => [t, d / 2, 0]);
	side(w, (t) => [t, -d / 2, 0]);
	side(d, (t) => [w / 2, t, Math.PI / 2]);
	side(d, (t) => [-w / 2, t, Math.PI / 2]);
	return <>{out}</>;
};

export const CashPile: React.FC<CashPileProps> = ({level = 1, symbol = '$', width = 0.8, depth = 0.5, height = 0.9, showEmpty = true, seed = 0}) => {
	const L = pileLayout(`${width}|${depth}|${height}|${seed}`);
	const N = L.order.length;
	const POP = 2;
	// scaled so every brick has fully landed at level 1
	const V = clamp01(level) * (N + POP - 1);
	// current filled height per cell (bricks fill bottom-up per cell); the top brick of each column shows its strap symbol
	const cur = new Array(L.cols * L.rows).fill(0);
	const shown = Math.min(N, Math.ceil(V));
	for (let i = 0; i < shown; i++) cur[L.order[i].r * L.cols + L.order[i].c]++;
	const bricks: React.ReactNode[] = [];
	for (let i = 0; i < shown; i++) {
		const b = L.order[i];
		const own = cur[b.r * L.cols + b.c];
		const p = clamp01((V - i) / POP);
		const drop = (1 - ease.out(p)) * 0.22;
		const sc = 0.55 + 0.45 * ease.back(p);
		bricks.push(
			<group key={i} position={[b.x, b.layer * L.T + drop, b.z]} rotation={[0, b.rot, 0]} scale={sc}>
				<CashBundle symbol={symbol} thickness={0.032} scale={L.s} topSheet={false} decals={b.r === L.rows - 1 || own - 1 === b.layer} seed={i} />
			</group>,
		);
	}
	const empty = showEmpty ? clamp01(1 - V / 3) : 0;
	return (
		<group>
			{bricks}
			{empty > 0.001 ? (
				<group>
					<Dashes w={width} d={depth} vis={empty} />
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0015, 0]}>
						<planeGeometry args={[width, depth]} />
						<meshBasicMaterial color={color.crimsonDeep} transparent opacity={0.35 * empty} depthWrite={false} />
					</mesh>
				</group>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 4–6. Coins
// ---------------------------------------------------------------------------------------------

/** Coin thickness as a fraction of its radius. */
const COIN_T = 0.17;
const coinSideGeo = once(() => new THREE.CylinderGeometry(1, 1, COIN_T, 96, 1, true).translate(0, COIN_T / 2, 0));
const coinFaceGeo = once(() => new THREE.CircleGeometry(1, 64));
const coinRimGeo = once(() => new THREE.TorusGeometry(0.935, 0.06, 8, 72));
const coinLiteGeo = once(() => new THREE.CylinderGeometry(1, 1, COIN_T, 36, 1, false).translate(0, COIN_T / 2, 0));

const reedCanvas = once(() => {
	const [c, g] = makeCanvas(64, 8);
	for (let x = 0; x < 64; x++) {
		const v = 0.5 + 0.5 * Math.cos((x / 8) * TAU);
		const k = Math.round(150 + v * 105);
		g.fillStyle = `rgb(${k},${k},${k})`;
		g.fillRect(x, 0, 1, 8);
	}
	return c;
});
const coinEdgeMat = memo((metal) => {
	const map = colorTex(reedCanvas());
	const bump = dataTex(reedCanvas());
	for (const t of [map, bump]) {
		t.wrapS = THREE.RepeatWrapping;
		t.repeat.set(16, 1);
	}
	return new THREE.MeshStandardMaterial({color: metalColor[metal as Metal], metalness: 1, roughness: 0.32, map, bumpMap: bump, bumpScale: 1.2});
});
const coinFaceCanvas = memo((symbol) => {
	const [c, g] = makeCanvas(256, 256);
	const grd = g.createRadialGradient(118, 108, 8, 128, 128, 130);
	grd.addColorStop(0, '#FFFFFF');
	grd.addColorStop(1, '#D2D2D2');
	g.fillStyle = grd;
	g.fillRect(0, 0, 256, 256);
	g.fillStyle = '#8E8E8E';
	for (let i = 0; i < 72; i++) {
		const a = (i / 72) * TAU;
		g.beginPath();
		g.arc(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108, 2.4, 0, TAU);
		g.fill();
	}
	g.strokeStyle = '#8A8A8A';
	g.lineWidth = 3;
	g.beginPath();
	g.arc(128, 128, 96, 0, TAU);
	g.stroke();
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = `700 148px ${font.serif}`;
	embossText(g, symbol, 128, 136, 3);
	return c;
});
const coinFaceMat = memo((key) => {
	const [metal, symbol] = key.split('\u0001');
	const c = coinFaceCanvas(symbol);
	return new THREE.MeshStandardMaterial({color: metal === 'gold' ? color.goldBright : metalColor.silver, metalness: 1, roughness: 0.34, map: colorTex(c), bumpMap: dataTex(c), bumpScale: 1.5});
});
const faceMat = (metal: Metal, symbol: string) => coinFaceMat(`${metal}\u0001${symbol}`);

/** Heaped-coins surface for pile/chest cores: overlapping discs as colour + bump. */
const coinMassMat = memo((metal) => {
	const W = 512;
	const H = 256;
	const [c, g] = makeCanvas(W, H);
	g.fillStyle = '#6A6A6A';
	g.fillRect(0, 0, W, H);
	for (let i = 0; i < 170; i++) {
		const r = 16 + random(`cm-r${i}`) * 10;
		const x0 = random(`cm-x${i}`) * W;
		const y = random(`cm-y${i}`) * H;
		const sq = 0.55 + random(`cm-s${i}`) * 0.45;
		for (const x of [x0 - W, x0, x0 + W]) {
			g.save();
			g.translate(x, y);
			g.rotate(random(`cm-a${i}`) * TAU);
			g.scale(1, sq);
			const grd = g.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
			grd.addColorStop(0, '#FFFFFF');
			grd.addColorStop(1, '#B8B8B8');
			g.fillStyle = grd;
			g.beginPath();
			g.arc(0, 0, r, 0, TAU);
			g.fill();
			g.strokeStyle = '#555555';
			g.lineWidth = 2;
			g.stroke();
			g.strokeStyle = '#8C8C8C';
			g.lineWidth = 1.2;
			g.beginPath();
			g.arc(0, 0, r * 0.72, 0, TAU);
			g.stroke();
			g.restore();
		}
	}
	const map = colorTex(c);
	const bump = dataTex(c);
	for (const t of [map, bump]) {
		t.wrapS = THREE.RepeatWrapping;
		t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(5, 2);
	}
	return new THREE.MeshStandardMaterial({color: metalColor[metal as Metal], metalness: 1, roughness: 0.36, map, bumpMap: bump, bumpScale: 2});
});

/** Unit coin (radius 1) lying flat, bottom at y = 0. */
const CoinBody: React.FC<{metal: Metal; symbol: string; top?: boolean; bottom?: boolean; rims?: boolean}> = ({metal, symbol, top = true, bottom = true, rims = true}) => (
	<>
		<mesh geometry={coinSideGeo()} material={coinEdgeMat(metal)} castShadow receiveShadow />
		{rims ? (
			<>
				<mesh geometry={coinRimGeo()} material={metalMat(metal)} position={[0, COIN_T, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow />
				<mesh geometry={coinRimGeo()} material={metalMat(metal)} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow />
			</>
		) : null}
		{top ? <mesh geometry={coinFaceGeo()} material={faceMat(metal, symbol)} position={[0, COIN_T + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow /> : null}
		{bottom ? <mesh geometry={coinFaceGeo()} material={faceMat(metal, symbol)} position={[0, -0.003, 0]} rotation={[Math.PI / 2, 0, Math.PI]} castShadow receiveShadow /> : null}
	</>
);

export type CoinProps = {
	metal?: Metal;
	symbol?: string;
	/** Rotation (radians) about the vertical axis. */
	spin?: number;
	radius?: number;
	/** Standing on its edge, face to +Z (default) or lying flat face-up. */
	upright?: boolean;
};

export const Coin: React.FC<CoinProps> = ({metal = 'gold', symbol = '$', spin = 0, radius = 0.03, upright = true}) => (
	<group rotation={[0, spin, 0]}>
		<group position={[0, upright ? radius : 0, 0]} rotation={[upright ? Math.PI / 2 : 0, 0, 0]}>
			<group position={[0, upright ? (-COIN_T * radius) / 2 : 0, 0]} scale={radius}>
				<CoinBody metal={metal} symbol={symbol} />
			</group>
		</group>
	</group>
);

export type CoinStackProps = {count?: number; metal?: Metal; symbol?: string; radius?: number; seed?: Seed};

export const CoinStack: React.FC<CoinStackProps> = ({count = 10, metal = 'gold', symbol = '$', radius = 0.03, seed = 0}) => {
	const n = Math.max(0, Math.round(count));
	return (
		<group>
			{new Array(n).fill(0).map((_, i) => (
				<group
					key={i}
					position={[(rnd(seed, 'sx', i) - 0.5) * radius * 0.12, i * COIN_T * radius, (rnd(seed, 'sz', i) - 0.5) * radius * 0.12]}
					rotation={[0, rnd(seed, 'sr', i) * TAU, 0]}
					scale={radius}
				>
					<CoinBody metal={metal} symbol={symbol} top={i === n - 1} bottom={false} />
				</group>
			))}
		</group>
	);
};

export type CoinPileProps = {
	/** 0..1: the mound grows from nothing to full size. */
	level?: number;
	metal?: Metal;
	symbol?: string;
	/** Full mound radius and height (metres). */
	radius?: number;
	height?: number;
	count?: number;
	coinRadius?: number;
	seed?: Seed;
};

const moundGeo = once(() => {
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const u = 1 - i / 16;
		pts.push(new THREE.Vector2(u, 1 - u * u));
	}
	return new THREE.LatheGeometry(pts, 40);
});

export const CoinPile: React.FC<CoinPileProps> = ({level = 1, metal = 'gold', symbol = '$', radius = 0.3, height = 0.2, count = 220, coinRadius = 0.028, seed = 0}) => {
	const lv = clamp01(level);
	if (lv <= 0) return null;
	const Rc = radius * (0.3 + 0.7 * lv);
	const Hc = height * lv;
	const V = count * Math.pow(lv, 0.6);
	const liteMats = [metalMat(metal as string), faceMat(metal, symbol), faceMat(metal, symbol)];
	const coins: React.ReactNode[] = [];
	for (let i = 0; i < Math.ceil(V) && i < count; i++) {
		const p = clamp01(V - i);
		const spill = rnd(seed, 'spill', i) < 0.1;
		const phi = rnd(seed, 'phi', i) * TAU;
		let u: number;
		let y: number;
		let tilt: number;
		if (spill) {
			u = 1.02 + rnd(seed, 'su', i) * 0.35;
			y = 0;
			tilt = 0;
		} else {
			u = Math.sqrt(rnd(seed, 'u', i)) * 0.97;
			y = Hc * (1 - u * u) - coinRadius * COIN_T * 0.5;
			tilt = Math.atan((2 * Hc * u) / Rc);
		}
		const jt = (rnd(seed, 'jt', i) - 0.5) * 0.5;
		const jx = (rnd(seed, 'jx', i) - 0.5) * 0.5;
		coins.push(
			<group key={i} position={[Math.cos(phi) * u * Rc, Math.max(0, y), Math.sin(phi) * u * Rc]} rotation={[0, -phi, 0]}>
				<group rotation={[spill ? 0 : jx, 0, spill ? 0 : -tilt + jt]} scale={coinRadius * (0.4 + 0.6 * ease.back(p))}>
					<mesh geometry={coinLiteGeo()} material={liteMats} rotation={[0, rnd(seed, 'spin', i) * TAU, 0]} castShadow receiveShadow />
				</group>
			</group>,
		);
	}
	return (
		<group>
			<mesh geometry={moundGeo()} material={coinMassMat(metal)} scale={[Rc * 0.97, Math.max(0.001, Hc - coinRadius * 0.15), Rc * 0.97]} castShadow receiveShadow />
			{coins}
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 7. MoneyBag
// ---------------------------------------------------------------------------------------------

const BAG_PROFILE: Array<[number, number]> = [
	[0, 0],
	[0.13, 0.004],
	[0.195, 0.03],
	[0.228, 0.085],
	[0.236, 0.155],
	[0.226, 0.235],
	[0.19, 0.305],
	[0.128, 0.365],
	[0.074, 0.405],
	[0.058, 0.428],
	[0.064, 0.446],
	[0.092, 0.478],
	[0.118, 0.508],
	[0.112, 0.524],
	[0.07, 0.522],
	[0, 0.506],
];
const bagGeo = once(() => {
	const curve = new THREE.CatmullRomCurve3(BAG_PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
	const pts = curve.getPoints(70).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
	pts[0].set(0, 0);
	pts[pts.length - 1].set(0, BAG_PROFILE[BAG_PROFILE.length - 1][1]);
	let g: THREE.BufferGeometry = new THREE.LatheGeometry(pts, 72, Math.PI);
	g.deleteAttribute('normal');
	g.deleteAttribute('uv');
	g = mergeVertices(g, 1e-5);
	const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i);
		const y = p.getY(i);
		const z = p.getZ(i);
		const r = Math.hypot(x, z);
		if (r < 1e-6) continue;
		const phi = Math.atan2(x, z);
		const gather = smoothstep(0.34, 0.47, y);
		const folds = gather * 0.13 * Math.sin(phi * 11 + 0.4) * (0.7 + 0.3 * Math.sin(phi * 3));
		const lumps = (1 - gather) * 0.018 * Math.sin(phi * 3 + 1.2) * Math.sin(y * 14);
		const k = 1 + folds + lumps;
		p.setX(i, x * k);
		p.setZ(i, z * k);
	}
	g.computeVertexNormals();
	return g;
});
const bagStampMat = memo((symbol) => {
	const [c, g] = makeCanvas(256, 192);
	g.globalAlpha = 0.88;
	g.strokeStyle = color.paperInk;
	g.lineWidth = 7;
	g.beginPath();
	g.arc(128, 96, 74, 0, TAU);
	g.stroke();
	g.lineWidth = 2.5;
	g.beginPath();
	g.arc(128, 96, 63, 0, TAU);
	g.stroke();
	g.fillStyle = color.paperInk;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = `700 104px ${font.serif}`;
	g.fillText(symbol, 128, 102);
	return new THREE.MeshStandardMaterial({map: colorTex(c), transparent: true, roughness: 0.95, envMapIntensity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
});
const cordPathGeo = memo((side) => {
	const s = Number(side);
	const pts = [
		[0.02 * s + 0.02, 0.432, 0.064],
		[0.05 * s + 0.045, 0.405, 0.11],
		[0.06 * s + 0.06, 0.355, 0.168],
		[0.06 * s + 0.07, 0.3, 0.208],
	].map(([x, y, z]) => new THREE.Vector3(x, y, z));
	return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0065, 8, false);
});
const cordRingGeo = once(() => new THREE.TorusGeometry(0.068, 0.012, 12, 48));

export type MoneyBagProps = {
	symbol?: string;
	/** 0..1 phase of one hop: squash, stretch up, land, settle (0 and 1 = at rest). */
	bounce?: number;
	/** How high the hop lifts (metres). 0 = squash/stretch only. */
	hop?: number;
	scale?: number;
};

/** Gathered canvas sack, ~0.53 tall, tied with a gold cord, symbol stamped on the front. */
export const MoneyBag: React.FC<MoneyBagProps> = ({symbol = '$', bounce = 0, hop = 0.12, scale = 1}) => {
	const b = ((bounce % 1) + 1) % 1;
	const air = clamp01((b - 0.14) / 0.68);
	const lift = hop * Math.sin(Math.PI * air);
	const squash =
		-0.13 * Math.sin(Math.PI * clamp01(b / 0.14)) - 0.15 * Math.sin(Math.PI * clamp01((b - 0.82) / 0.18)) + 0.1 * Math.sin(Math.PI * air) * (1 - air * 0.6);
	const sy = 1 + squash;
	const sxz = 1 - squash * 0.55;
	return (
		<group scale={scale}>
			<group position={[0, lift, 0]} scale={[sxz, sy, sxz]}>
				<mesh geometry={bagGeo()} material={MAT.canvasBag} castShadow receiveShadow />
				<mesh position={[0, 0.158, 0]} material={bagStampMat(symbol)}>
					<cylinderGeometry args={[0.2405, 0.2405, 0.15, 24, 1, true, -0.52, 1.04]} />
				</mesh>
				<mesh geometry={cordRingGeo()} material={MAT.goldDeep} position={[0, 0.432, 0]} rotation={[Math.PI / 2 - 0.06, 0, 0]} castShadow receiveShadow />
				{[-1, 1].map((s) => (
					<group key={s}>
						<mesh geometry={cordPathGeo(String(s))} material={MAT.goldDeep} castShadow />
						<mesh position={[0.06 * s + 0.07, 0.296, 0.209]} material={MAT.gold} castShadow>
							<sphereGeometry args={[0.014, 16, 12]} />
						</mesh>
					</group>
				))}
				<mesh position={[0.04, 0.434, 0.064]} material={MAT.goldDeep} castShadow>
					<sphereGeometry args={[0.017, 16, 12]} />
				</mesh>
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 8. GoldBar, GoldBarStack
// ---------------------------------------------------------------------------------------------

const BAR = {bl: 0.26, bw: 0.09, tl: 0.222, tw: 0.062, h: 0.056, e: 0.0055};
const goldBarGeo = once(() => {
	const {bl, bw, tl, tw, h, e} = BAR;
	const pts: THREE.Vector3[] = [];
	const ring = (L: number, W: number, y: number) => {
		const rc = 0.007;
		const corners: Array<[number, number, number]> = [
			[L / 2 - rc, W / 2 - rc, 0],
			[-L / 2 + rc, W / 2 - rc, Math.PI / 2],
			[-L / 2 + rc, -W / 2 + rc, Math.PI],
			[L / 2 - rc, -W / 2 + rc, (3 * Math.PI) / 2],
		];
		for (const [cx, cz, a0] of corners) for (let k = 0; k <= 3; k++) {
			const a = a0 + (k / 3) * (Math.PI / 2);
			pts.push(new THREE.Vector3(cx + Math.cos(a) * rc, y, cz + Math.sin(a) * rc));
		}
	};
	const at = (y: number) => [lerp(bl, tl, y / h), lerp(bw, tw, y / h)] as const;
	ring(bl - 2 * e, bw - 2 * e, 0);
	ring(...at(e), e);
	ring(...at(h - e), h - e);
	ring(tl - 2.2 * e, tw - 2.2 * e, h);
	return new ConvexGeometry(pts);
});
const barStampMat = memo((label) => {
	const [c, g] = makeCanvas(560, 128);
	g.fillStyle = '#FFFFFF';
	g.fillRect(0, 0, 560, 128);
	g.strokeStyle = '#8C8C8C';
	g.lineWidth = 4;
	roundRect(g, 10, 10, 540, 108, 18);
	g.stroke();
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = `650 22px ${font.sans}`;
	embossText(g, 'F I N E   G O L D', 280, 34, 1, '#9A9A9A');
	g.font = `700 60px ${font.serif}`;
	embossText(g, label, 280, 82, 1.4, '#8E8E8E');
	g.font = `600 20px ${font.mono}`;
	embossText(g, 'No 0429', 70, 64, 1, '#B4B4B4');
	embossText(g, '1 KG', 490, 64, 1, '#B4B4B4');
	return new THREE.MeshStandardMaterial({color: color.gold, metalness: 1, roughness: 0.3, map: colorTex(c), bumpMap: dataTex(c), bumpScale: 1.2});
});

export type GoldBarProps = {
	/** Fineness stamped on top. */
	label?: string;
	scale?: number;
};

/** Trapezoid ingot (0.26 × 0.09 base, 0.056 tall) with a stamped top. Long side along X. */
export const GoldBar: React.FC<GoldBarProps> = ({label = '999.9', scale = 1}) => (
	<group scale={scale}>
		<mesh geometry={goldBarGeo()} material={MAT.gold} castShadow receiveShadow />
		<mesh position={[0, BAR.h + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={barStampMat(label)} receiveShadow>
			<planeGeometry args={[BAR.tl - 0.03, BAR.tw - 0.02]} />
		</mesh>
	</group>
);

export type GoldBarStackProps = {
	/** 0..1 bars drop into place bottom-up. */
	level?: number;
	/** Bars in the bottom row (pyramid: base, base-1, … 1). */
	base?: number;
	/** Rows deep. */
	rows?: number;
	label?: string;
};

export const GoldBarStack: React.FC<GoldBarStackProps> = ({level = 1, base = 4, rows = 2, label = '999.9'}) => {
	const pitch = BAR.bl + 0.004;
	const slots: Array<[number, number, number]> = [];
	for (let k = 0; k < base; k++) {
		const n = base - k;
		for (let r = 0; r < rows; r++) for (let j = 0; j < n; j++) slots.push([(j - (n - 1) / 2) * pitch, k * BAR.h, (r - (rows - 1) / 2) * (BAR.bw + 0.006)]);
	}
	const V = clamp01(level) * slots.length;
	return (
		<group>
			{slots.map(([x, y, z], i) => {
				const p = clamp01(V - i);
				if (p <= 0) return null;
				return (
					<group key={i} position={[x, y + (1 - ease.out(p)) * 0.25, z]} scale={0.7 + 0.3 * ease.back(p)}>
						<GoldBar label={label} />
					</group>
				);
			})}
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 9. Wallet
// ---------------------------------------------------------------------------------------------

const leatherOuterMat = once(() => {
	const [c, g] = makeCanvas(256, 200);
	g.fillStyle = '#4A3322';
	g.fillRect(0, 0, 256, 200);
	for (let i = 0; i < 1400; i++) {
		const x = random(`lg${i}x`) * 256;
		const y = random(`lg${i}y`) * 200;
		g.fillStyle = random(`lg${i}c`) < 0.5 ? 'rgba(20,12,6,0.25)' : 'rgba(120,90,60,0.18)';
		g.fillRect(x, y, 2, 2);
	}
	g.strokeStyle = '#C9B993';
	g.lineWidth = 2.5;
	g.setLineDash([9, 6]);
	roundRect(g, 12, 12, 232, 176, 10);
	g.stroke();
	return new THREE.MeshStandardMaterial({map: colorTex(c), roughness: 0.55, envMapIntensity: 0.4});
});
const leatherInnerMat = once(() => {
	const [c, g] = makeCanvas(256, 200);
	g.fillStyle = '#3A281A';
	g.fillRect(0, 0, 256, 200);
	// card slots
	for (let i = 0; i < 3; i++) {
		const y = 60 + i * 38;
		g.fillStyle = i === 0 ? '#1F1F23' : i === 1 ? '#7A6332' : '#5A5E66';
		roundRect(g, 30, y - 22, 196, 30, 6);
		g.fill();
		g.fillStyle = '#4A3424';
		g.fillRect(16, y, 224, 40);
		g.strokeStyle = '#2A1C12';
		g.lineWidth = 3;
		g.beginPath();
		g.moveTo(16, y);
		g.quadraticCurveTo(128, y + 10, 240, y);
		g.stroke();
	}
	g.strokeStyle = '#B8A27A';
	g.lineWidth = 2;
	g.setLineDash([7, 5]);
	roundRect(g, 10, 10, 236, 180, 8);
	g.stroke();
	return new THREE.MeshStandardMaterial({map: colorTex(c), roughness: 0.6, envMapIntensity: 0.3});
});
const leatherPlainMat = once(() => new THREE.MeshStandardMaterial({color: '#3E2B1D', roughness: 0.55, envMapIntensity: 0.4}));

export type WalletProps = {
	/** 0..1 cover opens about the spine (left edge). */
	open?: number;
	symbol?: string;
	/** Number of notes in the bill pocket (0..4). */
	notes?: number;
	scale?: number;
};

/** Bifold leather wallet lying flat (12.5 × 9.5 cm closed), notes peeking out of the open side. */
export const Wallet: React.FC<WalletProps> = ({open = 0, symbol = '$', notes = 3, scale = 1}) => {
	const L = 0.125;
	const D = 0.095;
	const t = 0.008;
	const gap = 0.0024;
	const side = leatherPlainMat();
	const baseMats = [side, side, side, leatherOuterMat(), side, side];
	const coverMats = [side, side, leatherOuterMat(), side, side, side];
	const a = clamp01(open) * Math.PI * 0.95;
	return (
		<group scale={scale}>
			<mesh geometry={RB(L, t, D, 0.003)} material={baseMats} position={[0, t / 2, 0]} castShadow receiveShadow />
			<mesh position={[0, t + 0.0002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={leatherInnerMat()} receiveShadow>
				<planeGeometry args={[L - 0.006, D - 0.006]} />
			</mesh>
			{new Array(Math.max(0, Math.min(4, Math.round(notes)))).fill(0).map((_, i) => (
				<group key={i} position={[-L / 2 + 0.006, t + 0.0005 + i * 0.0007, (i - 1) * 0.004]} rotation={[0, 0.05 - i * 0.045, 0]}>
					<mesh geometry={sheetBoxGeo()} material={[paperEdgeMat(), noteFront(symbol)]} scale={[NOTE_W, 0.0006, NOTE_D]} position={[NOTE_W / 2 + 0.008 - i * 0.006, 0, 0]} castShadow receiveShadow />
				</group>
			))}
			<group position={[-L / 2, t + gap, 0]} rotation={[0, 0, a]}>
				<mesh geometry={RB(L, t, D, 0.003)} material={coverMats} position={[L / 2, t / 2, 0]} castShadow receiveShadow />
				<mesh position={[L / 2, -0.0002, 0]} rotation={[Math.PI / 2, 0, Math.PI]} material={leatherInnerMat()} receiveShadow>
					<planeGeometry args={[L - 0.006, D - 0.006]} />
				</mesh>
				<group position={[L * 0.72, t + 0.0003, D * 0.22]} scale={0.009}>
					<mesh geometry={coinFaceGeo()} material={faceMat('gold', symbol)} rotation={[-Math.PI / 2, 0, 0]} />
				</group>
			</group>
			{/* spine */}
			<mesh position={[-L / 2, (t + gap / 2) * 1, 0]} rotation={[Math.PI / 2, 0, 0]} material={side} castShadow receiveShadow>
				<cylinderGeometry args={[t * 0.75 + gap / 2, t * 0.75 + gap / 2, D - 0.004, 16, 1, false, Math.PI, Math.PI]} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 10. Briefcase
// ---------------------------------------------------------------------------------------------

const liningMat = once(() => new THREE.MeshStandardMaterial({color: '#2A2622', roughness: 0.95, envMapIntensity: 0.2}));

export type BriefcaseProps = {
	/** 0..1 lid hinge (hinged at the back). */
	open?: number;
	symbol?: string;
	/** Show the cash inside. */
	cash?: boolean;
	scale?: number;
};

/** Hard leather attaché case lying flat (0.46 × 0.38), lid hinged at the back, full of cash. */
export const Briefcase: React.FC<BriefcaseProps> = ({open = 0, symbol = '$', cash = true, scale = 1}) => {
	const W = 0.46;
	const D = 0.38;
	const Hb = 0.075;
	const Hl = 0.036;
	const t = 0.012;
	const shell = MAT.leather;
	const tray = (h: number) => (
		<>
			<mesh geometry={RB(W, 0.014, D, 0.006)} material={shell} position={[0, 0.007, 0]} castShadow receiveShadow />
			<mesh geometry={RB(W, h, t, 0.005)} material={shell} position={[0, h / 2, D / 2 - t / 2]} castShadow receiveShadow />
			<mesh geometry={RB(W, h, t, 0.005)} material={shell} position={[0, h / 2, -D / 2 + t / 2]} castShadow receiveShadow />
			<mesh geometry={RB(t, h, D - 0.004, 0.005)} material={shell} position={[W / 2 - t / 2, h / 2, 0]} castShadow receiveShadow />
			<mesh geometry={RB(t, h, D - 0.004, 0.005)} material={shell} position={[-W / 2 + t / 2, h / 2, 0]} castShadow receiveShadow />
			{/* gold rim */}
			<mesh position={[0, h, D / 2 - t / 2]} material={MAT.gold} castShadow>
				<boxGeometry args={[W - 0.006, 0.003, t + 0.001]} />
			</mesh>
			<mesh position={[0, h, -D / 2 + t / 2]} material={MAT.gold} castShadow>
				<boxGeometry args={[W - 0.006, 0.003, t + 0.001]} />
			</mesh>
			<mesh position={[W / 2 - t / 2, h, 0]} material={MAT.gold} castShadow>
				<boxGeometry args={[t + 0.001, 0.003, D - 0.006]} />
			</mesh>
			<mesh position={[-W / 2 + t / 2, h, 0]} material={MAT.gold} castShadow>
				<boxGeometry args={[t + 0.001, 0.003, D - 0.006]} />
			</mesh>
		</>
	);
	const s = 1.34;
	return (
		<group scale={scale}>
			{tray(Hb)}
			<mesh position={[0, 0.0142, 0]} rotation={[-Math.PI / 2, 0, 0]} material={liningMat()}>
				<planeGeometry args={[W - 2 * t, D - 2 * t]} />
			</mesh>
			{cash ? (
				<group position={[0, 0.014, 0]}>
					<mesh geometry={sheetBoxGeo()} material={[paperEdgeMat(), noteFront(symbol)]} scale={[NOTE_W * s * 2 + 0.004, 0.026, NOTE_D * s * 4]} position={[0, 0.013, 0]} receiveShadow />
					{[0, 1].map((c) =>
						[0, 1, 2, 3].map((r) => (
							<group key={`${c}-${r}`} position={[(c - 0.5) * (NOTE_W * s + 0.003), 0.026, (r - 1.5) * NOTE_D * s * 1.005]}>
								<CashBundle symbol={symbol} thickness={0.02} scale={s} seed={`bc${c}${r}`} />
							</group>
						)),
					)}
				</group>
			) : null}
			{/* handle + latches on the front */}
			{[-1, 1].map((k) => (
				<group key={k}>
					<mesh geometry={RB(0.03, 0.022, 0.012, 0.003)} material={MAT.gold} position={[k * 0.06, Hb * 0.55, D / 2 + 0.004]} castShadow receiveShadow />
					<mesh geometry={RB(0.034, 0.03, 0.008, 0.003)} material={MAT.goldBright} position={[k * 0.155, Hb - 0.013, D / 2 + 0.002]} castShadow receiveShadow />
					<mesh geometry={RB(0.026, 0.026, 0.026, 0.006)} material={MAT.gold} position={[k * (W / 2 - 0.006), 0.012, D / 2 - 0.006]} castShadow receiveShadow />
				</group>
			))}
			<mesh position={[0, Hb * 0.55, D / 2 + 0.008]} rotation={[Math.PI / 2, 0, 0]} material={shell} castShadow receiveShadow>
				<torusGeometry args={[0.06, 0.009, 12, 28, Math.PI]} />
			</mesh>
			{/* lid */}
			<group position={[0, Hb, -D / 2]} rotation={[-clamp01(open) * 1.85, 0, 0]}>
				<group position={[0, Hl, D / 2]} rotation={[Math.PI, 0, 0]}>
					{tray(Hl)}
					<mesh position={[0, 0.0142, 0]} rotation={[-Math.PI / 2, 0, 0]} material={liningMat()}>
						<planeGeometry args={[W - 2 * t, D - 2 * t]} />
					</mesh>
					<mesh geometry={RB(W - 0.08, 0.006, D * 0.4, 0.002)} position={[0, 0.017, -D * 0.2]} material={MAT.leather} receiveShadow />
					<mesh position={[0, 0.0202, -D * 0.2 + D * 0.2 - 0.004]} material={MAT.gold}>
						<boxGeometry args={[W - 0.08, 0.0008, 0.004]} />
					</mesh>
				</group>
				<mesh geometry={RB(0.034, 0.016, 0.008, 0.003)} material={MAT.goldBright} position={[-0.155, Hl - 0.006, D + 0.002]} castShadow />
				<mesh geometry={RB(0.034, 0.016, 0.008, 0.003)} material={MAT.goldBright} position={[0.155, Hl - 0.006, D + 0.002]} castShadow />
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 11. Safe
// ---------------------------------------------------------------------------------------------

const safeBodyMat = once(() => new THREE.MeshPhysicalMaterial({color: '#3B3D43', metalness: 0.7, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25}));
const dialMat = once(() => {
	const [c, g] = makeCanvas(256, 256);
	g.fillStyle = '#FFFFFF';
	g.fillRect(0, 0, 256, 256);
	g.strokeStyle = '#4A4A4A';
	g.fillStyle = '#4A4A4A';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = `600 22px ${font.sans}`;
	for (let i = 0; i < 100; i++) {
		const a = (i / 100) * TAU - Math.PI / 2;
		const r0 = i % 10 === 0 ? 92 : i % 5 === 0 ? 100 : 106;
		g.lineWidth = i % 10 === 0 ? 4 : 2;
		g.beginPath();
		g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
		g.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120);
		g.stroke();
		if (i % 10 === 0) g.fillText(String(i), 128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74);
	}
	g.beginPath();
	g.arc(128, 128, 48, 0, TAU);
	g.lineWidth = 3;
	g.stroke();
	return new THREE.MeshStandardMaterial({color: color.goldBright, metalness: 1, roughness: 0.28, map: colorTex(c), bumpMap: dataTex(c), bumpScale: 1});
});
const plaqueMat = memo(
	(symbol) =>
		new THREE.MeshStandardMaterial({
			color: color.gold,
			metalness: 1,
			roughness: 0.3,
			map: labelTexture(`${symbol}  VAULT  ${symbol}`, {fg: '#4A4A4A', bg: '#FFFFFF', face: 'sans', weight: 700, w: 512, h: 96, size: 52, border: '#6A6A6A'}),
		}),
);

export type SafeProps = {
	/** 0..1 door swings open (hinged on the left). */
	open?: number;
	/** Rotation of the handle wheel (radians); the dial turns with it. */
	spin?: number;
	symbol?: string;
	/** Cash and bullion inside. */
	contents?: boolean;
	scale?: number;
};

/** Vault safe, 0.56 × 0.76 × 0.5, heavy door with dial and spoked wheel; contents visible when open. */
export const Safe: React.FC<SafeProps> = ({open = 0, spin = 0, symbol = '$', contents = true, scale = 1}) => {
	const W = 0.56;
	const H = 0.72;
	const D = 0.5;
	const t = 0.05;
	const foot = 0.035;
	const body = safeBodyMat();
	const Wd = W - 0.016;
	const Hd = H - 0.016;
	const Td = 0.07;
	const o = clamp01(open);
	return (
		<group scale={scale}>
			{/* feet */}
			{[-1, 1].map((x) =>
				[-1, 1].map((z) => (
					<mesh key={`${x}${z}`} position={[x * (W / 2 - 0.05), foot / 2, z * (D / 2 - 0.05)]} material={MAT.ink} castShadow receiveShadow>
						<cylinderGeometry args={[0.03, 0.036, foot, 20]} />
					</mesh>
				)),
			)}
			<group position={[0, foot, 0]}>
				{/* shell */}
				<mesh geometry={RB(W, t, D, 0.012)} material={body} position={[0, t / 2, 0]} castShadow receiveShadow />
				<mesh geometry={RB(W, t, D, 0.012)} material={body} position={[0, H - t / 2, 0]} castShadow receiveShadow />
				<mesh geometry={RB(t, H, D, 0.012)} material={body} position={[-W / 2 + t / 2, H / 2, 0]} castShadow receiveShadow />
				<mesh geometry={RB(t, H, D, 0.012)} material={body} position={[W / 2 - t / 2, H / 2, 0]} castShadow receiveShadow />
				<mesh geometry={RB(W, H, t, 0.012)} material={body} position={[0, H / 2, -D / 2 + t / 2]} castShadow receiveShadow />
				{/* interior */}
				<mesh position={[0, H / 2, -D / 2 + t + 0.001]} material={MAT.charcoal} receiveShadow>
					<planeGeometry args={[W - 2 * t, H - 2 * t]} />
				</mesh>
				<mesh position={[0, H * 0.52, 0.0]} material={body} castShadow receiveShadow>
					<boxGeometry args={[W - 2 * t, 0.012, D - t - 0.02]} />
				</mesh>
				{contents ? (
					<>
						{[-1, 1].map((k) =>
							[0, 1, 2, 3].map((j) => (
								<group key={`${k}${j}`} position={[k * 0.1, t + j * 0.024, 0.02 + (j % 2) * 0.004]} rotation={[0, (j % 2) * 0.05 - 0.02, 0]} scale={[1.2, 1, 1.2]}>
									<group rotation={[0, Math.PI / 2, 0]}>
										<CashBundle symbol={symbol} thickness={0.022} seed={`s${k}${j}`} decals={j === 3} />
									</group>
								</group>
							)),
						)}
						<group position={[0, H * 0.52 + 0.006, 0.02]}>
							<group position={[-0.06, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.75}>
								<GoldBar />
							</group>
							<group position={[0.03, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.75}>
								<GoldBar />
							</group>
							<group position={[-0.015, BAR.h * 0.75, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.75}>
								<GoldBar />
							</group>
							<group position={[0.13, 0, 0.04]}>
								<CoinStack count={7} radius={0.028} symbol={symbol} />
							</group>
						</group>
						<pointLight position={[0, H * 0.8, D / 2 - 0.05]} intensity={o * 0.6} distance={0.9} decay={2} color={color.goldBright} />
					</>
				) : null}
				{/* door */}
				<group position={[-W / 2 + 0.008, H / 2, D / 2]} rotation={[0, -o * 1.9, 0]}>
					<group position={[Wd / 2, 0, Td / 2]}>
						<mesh geometry={RB(Wd, Hd, Td, 0.014)} material={body} castShadow receiveShadow />
						{/* gold pinstripe frame */}
						{[
							[0, Hd / 2 - 0.045, Wd - 0.09, 0.005],
							[0, -Hd / 2 + 0.045, Wd - 0.09, 0.005],
							[Wd / 2 - 0.045, 0, 0.005, Hd - 0.09],
							[-Wd / 2 + 0.045, 0, 0.005, Hd - 0.09],
						].map(([x, y, w, h], i) => (
							<mesh key={i} position={[x, y, Td / 2 + 0.001]} material={MAT.gold}>
								<boxGeometry args={[w, h, 0.002]} />
							</mesh>
						))}
						{/* plaque */}
						<mesh position={[0, Hd / 2 - 0.085, Td / 2 + 0.002]} material={plaqueMat(symbol)} castShadow>
							<boxGeometry args={[0.22, 0.04, 0.004]} />
						</mesh>
						{/* dial */}
						<group position={[0, 0.1, Td / 2]} rotation={[0, 0, -spin * 0.6]}>
							<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.012]} material={MAT.goldDeep} castShadow>
								<cylinderGeometry args={[0.072, 0.078, 0.024, 48]} />
							</mesh>
							<mesh position={[0, 0, 0.0245]} material={dialMat()}>
								<circleGeometry args={[0.07, 48]} />
							</mesh>
							<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.036]} material={MAT.goldBright} castShadow>
								<cylinderGeometry args={[0.026, 0.03, 0.024, 32]} />
							</mesh>
						</group>
						<mesh position={[0, 0.1 + 0.083, Td / 2 + 0.004]} rotation={[0, 0, Math.PI]} material={MAT.clay}>
							<coneGeometry args={[0.008, 0.014, 3]} />
						</mesh>
						{/* wheel */}
						<group position={[0, -0.13, Td / 2]} rotation={[0, 0, spin]}>
							<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]} material={MAT.gold} castShadow>
								<cylinderGeometry args={[0.032, 0.036, 0.04, 32]} />
							</mesh>
							{[0, 1, 2, 3].map((k) => (
								<group key={k} rotation={[0, 0, (k / 4) * TAU]}>
									<mesh position={[0.06, 0, 0.035]} rotation={[0, 0, Math.PI / 2]} material={MAT.goldBright} castShadow>
										<cylinderGeometry args={[0.008, 0.008, 0.09, 12]} />
									</mesh>
									<mesh position={[0.108, 0, 0.035]} material={MAT.goldBright} castShadow>
										<sphereGeometry args={[0.016, 16, 12]} />
									</mesh>
								</group>
							))}
						</group>
						{/* hinges */}
						{[-1, 1].map((k) => (
							<mesh key={k} position={[-Wd / 2 - 0.004, k * (Hd / 2 - 0.12), -Td / 2 + 0.01]} material={MAT.steel} castShadow>
								<cylinderGeometry args={[0.018, 0.018, 0.11, 20]} />
							</mesh>
						))}
						{/* locking bolts (seen when open) */}
						{[-1, 0, 1].map((k) => (
							<mesh key={k} position={[Wd / 2 - 0.02, k * 0.2, -Td / 2 - 0.012]} rotation={[0, 0, Math.PI / 2]} material={MAT.silver} castShadow>
								<cylinderGeometry args={[0.014, 0.014, 0.06, 20]} />
							</mesh>
						))}
						<mesh position={[0, 0, -Td / 2 - 0.0015]} rotation={[0, Math.PI, 0]} material={MAT.slate}>
							<planeGeometry args={[Wd - 0.06, Hd - 0.06]} />
						</mesh>
					</group>
				</group>
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 12. TreasureChest
// ---------------------------------------------------------------------------------------------

const woodMat = memo((dir) => {
	const vertical = dir === 'v';
	const [c, g] = makeCanvas(512, 512);
	g.fillStyle = '#5A3E26';
	g.fillRect(0, 0, 512, 512);
	const planks = 4;
	const ph = 512 / planks;
	for (let p = 0; p < planks; p++) {
		g.fillStyle = `rgba(${random(`wp${p}`) < 0.5 ? '30,18,8' : '120,86,52'},${0.12 + random(`wpa${p}`) * 0.15})`;
		g.fillRect(0, p * ph, 512, ph);
		for (let k = 0; k < 18; k++) {
			const y = p * ph + random(`wg${p}-${k}`) * ph;
			g.strokeStyle = random(`wgc${p}-${k}`) < 0.5 ? 'rgba(25,14,6,0.35)' : 'rgba(140,100,60,0.25)';
			g.lineWidth = 1 + random(`wgw${p}-${k}`) * 1.5;
			g.beginPath();
			g.moveTo(0, y);
			for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + k) * 3);
			g.stroke();
		}
		g.fillStyle = '#1E130A';
		g.fillRect(0, p * ph, 512, 5);
	}
	const t = colorTex(c);
	if (vertical) {
		t.center.set(0.5, 0.5);
		t.rotation = Math.PI / 2;
	}
	return new THREE.MeshStandardMaterial({map: t, roughness: 0.78, envMapIntensity: 0.3});
});
const chestInsideMat = once(() => {
	const m = woodMat('v').clone();
	m.color.set('#7A6A5A');
	return m;
});
const chestLidGeo = memo((key) => {
	const [r, w, k] = key.split(',').map(Number);
	const g = new THREE.CylinderGeometry(r, r, w, 32, 1, false, 0, Math.PI);
	g.rotateZ(Math.PI / 2);
	g.scale(1, k, 1);
	return g;
});
const chestStrapGeo = memo((key) => {
	const [r, w, k] = key.split(',').map(Number);
	const g = new THREE.CylinderGeometry(r, r, w, 32, 1, true, 0, Math.PI);
	g.rotateZ(Math.PI / 2);
	g.scale(1, k, 1);
	return g;
});
const keyholeMat = once(() => {
	const [c, g] = makeCanvas(128, 128);
	g.fillStyle = '#FFFFFF';
	g.fillRect(0, 0, 128, 128);
	g.fillStyle = '#111111';
	g.beginPath();
	g.arc(64, 50, 16, 0, TAU);
	g.fill();
	g.beginPath();
	g.moveTo(56, 56);
	g.lineTo(72, 56);
	g.lineTo(78, 100);
	g.lineTo(50, 100);
	g.fill();
	return new THREE.MeshStandardMaterial({color: color.goldBright, metalness: 1, roughness: 0.25, map: colorTex(c)});
});

export type TreasureChestProps = {
	/** 0..1 lid opens backwards. */
	open?: number;
	symbol?: string;
	/** 0..1 golden glow from inside (scaled by `open`). */
	glow?: number;
	scale?: number;
};

/** Wooden chest with gold strapping (0.6 × 0.4, 0.39 tall closed), heaped coins inside. */
export const TreasureChest: React.FC<TreasureChestProps> = ({open = 0, symbol = '$', glow = 1, scale = 1}) => {
	const W = 0.6;
	const D = 0.4;
	const Hb = 0.27;
	const t = 0.03;
	const R = D / 2;
	const K = 0.6;
	const wood = woodMat('h');
	const o = clamp01(open);
	const lidKey = `${R},${W},${K}`;
	const strapKey = (dr: number, w: number) => `${R + dr},${w},${K}`;
	const coins: React.ReactNode[] = [];
	const ax = W / 2 - t - 0.01;
	const az = D / 2 - t - 0.01;
	const mh = 0.1;
	for (let i = 0; i < 70; i++) {
		const u = Math.sqrt(random(`ch-u${i}`)) * 0.92;
		const phi = random(`ch-p${i}`) * TAU;
		const x = Math.cos(phi) * u * ax;
		const z = Math.sin(phi) * u * az;
		const y = Hb - 0.05 + mh * Math.sqrt(Math.max(0, 1 - u * u));
		coins.push(
			<group key={i} position={[x, y - 0.002, z]} rotation={[(random(`ch-a${i}`) - 0.5) * 0.9 - Math.sin(phi) * u * 0.7, random(`ch-r${i}`) * TAU, (random(`ch-b${i}`) - 0.5) * 0.9 + Math.cos(phi) * u * 0.7]} scale={0.026}>
				<mesh geometry={coinLiteGeo()} material={[MAT.gold, faceMat('gold', symbol), faceMat('gold', symbol)]} castShadow receiveShadow />
			</group>,
		);
	}
	const goldTrim = MAT.gold;
	return (
		<group scale={scale}>
			{/* body */}
			<mesh position={[0, 0.015, 0]} material={wood} castShadow receiveShadow>
				<boxGeometry args={[W, 0.03, D]} />
			</mesh>
			<mesh position={[0, Hb / 2, D / 2 - t / 2]} material={wood} castShadow receiveShadow>
				<boxGeometry args={[W, Hb, t]} />
			</mesh>
			<mesh position={[0, Hb / 2, -D / 2 + t / 2]} material={wood} castShadow receiveShadow>
				<boxGeometry args={[W, Hb, t]} />
			</mesh>
			<mesh position={[W / 2 - t / 2, Hb / 2, 0]} material={wood} castShadow receiveShadow>
				<boxGeometry args={[t, Hb, D - 2 * t]} />
			</mesh>
			<mesh position={[-W / 2 + t / 2, Hb / 2, 0]} material={wood} castShadow receiveShadow>
				<boxGeometry args={[t, Hb, D - 2 * t]} />
			</mesh>
			{/* gold trim: corner posts, base band, rim band, straps */}
			{[-1, 1].map((x) =>
				[-1, 1].map((z) => <mesh key={`${x}${z}`} geometry={RB(0.04, Hb + 0.004, 0.04, 0.006)} material={goldTrim} position={[x * (W / 2 - 0.016), Hb / 2, z * (D / 2 - 0.016)]} castShadow receiveShadow />),
			)}
			{[0.012, Hb - 0.012].map((y) => (
				<group key={y}>
					<mesh geometry={RB(W + 0.006, 0.024, 0.008, 0.003)} material={goldTrim} position={[0, y, D / 2 + 0.002]} castShadow receiveShadow />
					<mesh geometry={RB(W + 0.006, 0.024, 0.008, 0.003)} material={goldTrim} position={[0, y, -D / 2 - 0.002]} castShadow receiveShadow />
					<mesh geometry={RB(0.008, 0.024, D + 0.006, 0.003)} material={goldTrim} position={[W / 2 + 0.002, y, 0]} castShadow receiveShadow />
					<mesh geometry={RB(0.008, 0.024, D + 0.006, 0.003)} material={goldTrim} position={[-W / 2 - 0.002, y, 0]} castShadow receiveShadow />
				</group>
			))}
			{[-0.17, 0.17].map((x) => (
				<mesh key={x} geometry={RB(0.036, Hb, 0.008, 0.003)} material={goldTrim} position={[x, Hb / 2, D / 2 + 0.003]} castShadow receiveShadow />
			))}
			{/* lock plate */}
			<mesh geometry={RB(0.075, 0.085, 0.012, 0.006)} material={goldTrim} position={[0, Hb - 0.055, D / 2 + 0.005]} castShadow receiveShadow />
			<mesh position={[0, Hb - 0.058, D / 2 + 0.0115]} material={keyholeMat()}>
				<planeGeometry args={[0.05, 0.05]} />
			</mesh>
			{/* contents */}
			<mesh position={[0, Hb - 0.05, 0]} scale={[ax, mh, az]} material={coinMassMat('gold')} receiveShadow>
				<sphereGeometry args={[1, 32, 12, 0, TAU, 0, Math.PI / 2]} />
			</mesh>
			{coins}
			<group position={[0.08, Hb + 0.035, 0.02]} rotation={[0.25, 0.5, -0.35]} scale={0.6}>
				<GoldBar />
			</group>
			<pointLight position={[0, Hb + 0.16, 0.05]} intensity={o * glow * 0.9} distance={1.4} decay={2} color={color.goldBright} />
			<mesh position={[0, Hb + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={o * glow}>
				<planeGeometry args={[W - 2 * t, D - 2 * t]} />
				<meshBasicMaterial color={color.goldBright} transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} />
			</mesh>
			{/* lid, hinged at the back top edge */}
			<group position={[0, Hb, -D / 2]} rotation={[-o * 1.9, 0, 0]}>
				<group position={[0, 0, R]}>
					<mesh geometry={chestLidGeo(lidKey)} material={woodMat('v')} castShadow receiveShadow />
					<mesh position={[0, 0.0005, 0]} rotation={[Math.PI / 2, 0, 0]} material={chestInsideMat()} receiveShadow>
						<planeGeometry args={[W, D]} />
					</mesh>
					{[-0.17, 0.17, -W / 2 + 0.02, W / 2 - 0.02].map((x) => (
						<mesh key={x} geometry={chestStrapGeo(strapKey(0.004, Math.abs(x) > 0.2 ? 0.04 : 0.036))} material={goldTrim} position={[x, 0, 0]} castShadow receiveShadow />
					))}
					<mesh geometry={RB(W + 0.006, 0.02, 0.008, 0.003)} material={goldTrim} position={[0, 0.01, R + 0.002]} castShadow receiveShadow />
					<mesh geometry={RB(W + 0.006, 0.02, 0.008, 0.003)} material={goldTrim} position={[0, 0.01, -R - 0.002]} castShadow receiveShadow />
					{/* hasp */}
					<mesh geometry={RB(0.04, 0.06, 0.008, 0.004)} material={MAT.goldBright} position={[0, -0.01, R + 0.008]} castShadow receiveShadow />
				</group>
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 13. CreditCard
// ---------------------------------------------------------------------------------------------

const CARD = {w: 0.0856, h: 0.054, r: 0.0032, t: 0.0008, bevel: 0.0003};
const cardShape = once(() => {
	const {w, h, r} = CARD;
	const s = new THREE.Shape();
	const x = -w / 2;
	const y = -h / 2;
	s.moveTo(x + r, y);
	s.lineTo(x + w - r, y);
	s.quadraticCurveTo(x + w, y, x + w, y + r);
	s.lineTo(x + w, y + h - r);
	s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	s.lineTo(x + r, y + h);
	s.quadraticCurveTo(x, y + h, x, y + h - r);
	s.lineTo(x, y + r);
	s.quadraticCurveTo(x, y, x + r, y);
	return s;
});
const cardBodyGeo = once(() => new THREE.ExtrudeGeometry(cardShape(), {depth: CARD.t, bevelEnabled: true, bevelThickness: CARD.bevel, bevelSize: CARD.bevel, bevelSegments: 2, curveSegments: 6}));
const cardFaceGeo = once(() => {
	const g = new THREE.ShapeGeometry(cardShape(), 6);
	const p = g.attributes.position;
	const uv = g.attributes.uv;
	for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CARD.w + 0.5, p.getY(i) / CARD.h + 0.5);
	return g;
});
const cardFaceMat = memo((key) => {
	const [symbol, digits] = key.split('\u0001');
	const W = 856;
	const H = 540;
	const [c, g] = makeCanvas(W, H);
	const grd = g.createLinearGradient(0, 0, W, H);
	grd.addColorStop(0, '#34343A');
	grd.addColorStop(0.55, '#1D1D21');
	grd.addColorStop(1, '#2A2A2F');
	g.fillStyle = grd;
	g.fillRect(0, 0, W, H);
	g.strokeStyle = 'rgba(196,162,92,0.16)';
	g.lineWidth = 1.5;
	for (let i = 0; i < 26; i++) {
		g.beginPath();
		g.ellipse(W * 0.78, H * 0.2, 120 + i * 14, 60 + i * 9, -0.4, 0, TAU);
		g.stroke();
	}
	// chip
	const cg = g.createLinearGradient(90, 190, 210, 290);
	cg.addColorStop(0, color.goldBright);
	cg.addColorStop(1, color.goldDeep);
	g.fillStyle = cg;
	roundRect(g, 90, 190, 120, 92, 14);
	g.fill();
	g.strokeStyle = 'rgba(60,45,20,0.8)';
	g.lineWidth = 2.5;
	for (const y of [221, 251]) {
		g.beginPath();
		g.moveTo(90, y);
		g.lineTo(210, y);
		g.stroke();
	}
	g.beginPath();
	g.moveTo(150, 190);
	g.lineTo(150, 221);
	g.moveTo(150, 251);
	g.lineTo(150, 282);
	g.stroke();
	// contactless arcs
	g.strokeStyle = color.cream;
	g.lineWidth = 5;
	for (let i = 0; i < 3; i++) {
		g.beginPath();
		g.arc(250, 236, 16 + i * 13, -0.7, 0.7);
		g.stroke();
	}
	g.fillStyle = color.goldBright;
	g.font = `italic 600 46px ${font.serif}`;
	g.textBaseline = 'alphabetic';
	g.fillText('Reserve', 84, 112);
	g.font = `650 24px ${font.sans}`;
	g.fillStyle = 'rgba(239,230,210,0.7)';
	g.fillText('P L A T I N U M', 86, 146);
	g.fillStyle = color.cream;
	g.font = `500 52px ${font.mono}`;
	g.fillText(digits, 86, 378);
	g.font = `500 24px ${font.mono}`;
	g.fillStyle = 'rgba(239,230,210,0.75)';
	g.fillText('VALID THRU 12/29', 86, 428);
	g.font = `600 30px ${font.sans}`;
	g.fillStyle = color.cream;
	g.fillText('A. N. INVESTOR', 86, 486);
	// generic currency roundel bottom-right
	g.strokeStyle = color.gold;
	g.lineWidth = 5;
	g.beginPath();
	g.arc(W - 120, H - 110, 52, 0, TAU);
	g.stroke();
	g.fillStyle = color.gold;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = `700 66px ${font.serif}`;
	g.fillText(symbol, W - 120, H - 106);
	return new THREE.MeshStandardMaterial({map: colorTex(c), roughness: 0.35, metalness: 0.2, envMapIntensity: 0.6});
});
const cardBackMat = once(() => new THREE.MeshStandardMaterial({color: '#1E1E22', roughness: 0.4, metalness: 0.2}));

export type CreditCardProps = {
	symbol?: string;
	/** Embossed number line (keep it obviously fake). */
	digits?: string;
	scale?: number;
};

/** Generic premium card (85.6 × 54 mm) standing on its long edge, face to +Z. */
export const CreditCard: React.FC<CreditCardProps> = ({symbol = '$', digits = '0000 1929 2008 0000', scale = 1}) => {
	const depth = CARD.t + CARD.bevel * 2;
	return (
		<group scale={scale}>
			<group position={[0, CARD.h / 2 + CARD.bevel, 0]}>
				<mesh geometry={cardBodyGeo()} material={[cardBackMat(), MAT.goldDeep]} position={[0, 0, -CARD.t / 2]} castShadow receiveShadow />
				<mesh geometry={cardFaceGeo()} material={cardFaceMat(`${symbol}\u0001${digits}`)} position={[0, 0, depth / 2 + 0.00005]} receiveShadow />
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------------------------
// 14. Animated helpers: MoneyFlow, MoneyRain
// ---------------------------------------------------------------------------------------------

export type MoneyFlowProps = {
	from: Vec3;
	to: Vec3;
	frame: number;
	/** Frame the first note leaves. */
	start?: number;
	/** Total notes sent. */
	count?: number;
	/** Frames between notes. */
	interval?: number;
	/** Frames each note takes to arrive. */
	flight?: number;
	/** Arc height above the straight line. */
	lift?: number;
	/** Sideways scatter mid-flight (metres). */
	spread?: number;
	symbol?: string;
	scale?: number;
	seed?: Seed;
};

/** Banknotes tumbling along arcs from `from` to `to`. Pure function of `frame`. */
export const MoneyFlow: React.FC<MoneyFlowProps> = ({from, to, frame, start = 0, count = 12, interval = 5, flight = 30, lift = 0.6, spread = 0.12, symbol = '$', scale = 1, seed = 0}) => {
	const iv = Math.max(0.25, interval);
	const kMin = Math.max(0, Math.ceil((frame - start - flight) / iv));
	const kMax = Math.min(count - 1, Math.floor((frame - start) / iv));
	const notes: React.ReactNode[] = [];
	for (let k = kMin; k <= kMax; k++) {
		const t = (frame - start - k * iv) / flight;
		if (t < 0 || t > 1) continue;
		const r = (n: string) => rnd(seed, 'flow', k, n);
		const te = lerp(t, ease.inOut(t), 0.35);
		const [x, y, z] = arc(from, to, lift * (0.8 + 0.4 * r('l')), te);
		const side = Math.sin(Math.PI * te) * spread;
		const grow = Math.min(1, ease.out(t / 0.12), ease.out((1 - t) / 0.12));
		notes.push(
			<group
				key={k}
				position={[x + (r('sx') - 0.5) * side, y, z + (r('sz') - 0.5) * 2 * side]}
				rotation={[t * TAU * (0.5 + r('rx')) * (r('dx') < 0.5 ? -1 : 1), r('ry') * TAU + t * 2.5, Math.sin(t * 7 + r('rz') * 6) * 0.6]}
				scale={scale * grow}
			>
				<group position={[0, -0.01, 0]}>
					<Banknote symbol={symbol} bend={0.45 * Math.sin(t * 9 + r('b') * 6)} />
				</group>
			</group>,
		);
	}
	return <group>{notes}</group>;
};

export type MoneyRainProps = {
	frame: number;
	/** Box the rain falls through: centred on the origin, from `top` down to the floor. */
	area?: {width: number; depth: number; top: number};
	/** Items spawned per frame. */
	density?: number;
	start?: number;
	/** Fraction of items that are coins (0..1). */
	coins?: number;
	/** Frames a note takes to fall from `top` (coins fall ~2.2× faster). */
	fall?: number;
	/** Frames a landed item lingers before shrinking away. */
	linger?: number;
	symbol?: string;
	metal?: Metal;
	scale?: number;
	seed?: Seed;
};

/** Banknotes (and optionally coins) fluttering down. Deterministic, pure function of `frame`. */
export const MoneyRain: React.FC<MoneyRainProps> = ({
	frame,
	area = {width: 1.6, depth: 0.8, top: 1.6},
	density = 0.5,
	start = 0,
	coins = 0,
	fall = 75,
	linger = 24,
	symbol = '$',
	metal = 'gold',
	scale = 1,
	seed = 0,
}) => {
	const items: React.ReactNode[] = [];
	if (density <= 0 || frame < start) return null;
	const life = fall + linger + 14;
	const kMin = Math.max(0, Math.ceil((frame - start - life) * density));
	const kMax = Math.floor((frame - start) * density);
	for (let k = kMin; k <= kMax; k++) {
		const r = (n: string) => rnd(seed, 'rain', k, n);
		const age = frame - start - k / density;
		if (age < 0) continue;
		const isCoin = r('coin') < coins;
		const x0 = (r('x') - 0.5) * area.width;
		const z0 = (r('z') - 0.5) * area.depth;
		const ph = r('ph') * TAU;
		const grow = ease.out(age / 8);
		if (isCoin) {
			const dur = fall / 2.2;
			const a = clamp01(age / dur);
			const y = area.top * (1 - (0.35 * a + 0.65 * a * a));
			const landed = age >= dur;
			const shrink = 1 - clamp01((age - dur - linger * 0.6) / 12);
			if (shrink <= 0) continue;
			const rad = 0.03 * scale;
			items.push(
				<group key={k} position={[x0, landed ? 0 : y, z0]} rotation={landed ? [0, ph, 0] : [age * 0.35 + ph, ph, age * 0.2]} scale={rad * grow * shrink}>
					<group position={[0, landed ? 0 : -COIN_T / 2, 0]}>
						<mesh geometry={coinLiteGeo()} material={[metalMat(metal), faceMat(metal, symbol), faceMat(metal, symbol)]} castShadow receiveShadow />
					</group>
				</group>,
			);
			continue;
		}
		const a = clamp01(age / fall);
		const w = 0.11 + r('w') * 0.05;
		const settle = smoothstep(0.82, 1, a);
		const amp = (0.06 + r('amp') * 0.06) * (1 - settle);
		const y = Math.max(0, area.top * (1 - a)) + (1 - settle) * 0.02;
		const shrink = 1 - clamp01((age - fall - linger) / 12);
		if (shrink <= 0) continue;
		const sw = Math.sin(age * w + ph);
		items.push(
			<group
				key={k}
				position={[x0 + amp * sw, y, z0 + amp * 0.5 * Math.cos(age * w * 0.7 + ph)]}
				rotation={[(0.35 * Math.sin(age * w * 1.3 + ph * 2) + (r('fx') - 0.5) * 0.6) * (1 - settle), ph + age * 0.015 * (r('dy') - 0.5), 0.6 * Math.cos(age * w + ph) * (1 - settle)]}
				scale={scale * grow * shrink}
			>
				<Banknote symbol={symbol} bend={lerp(0.35 * Math.sin(age * 0.17 + ph) + 0.1, 0.06, settle)} />
			</group>,
		);
	}
	return <group>{items}</group>;
};

// ---------------------------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------------------------

const wave = (frame: number, period: number, phase = 0) => 0.5 - 0.5 * Math.cos(((frame + phase) / period) * TAU);
/** Like `wave` but holds at 0 and 1 for a while. */
const holdWave = (frame: number, period: number, phase = 0) => clamp01((wave(frame, period, phase) - 0.5) * 1.35 + 0.5);

const NoteFan: React.FC<{frame: number}> = ({frame}) => {
	const syms = ['£', '$', '€'];
	return (
		<group>
			<mesh geometry={RB(0.2, 0.026, 0.045, 0.006)} material={MAT.graphite} position={[0, 0.013, 0]} castShadow receiveShadow />
			<mesh position={[0, 0.0262, 0.012]} material={MAT.goldDeep}>
				<boxGeometry args={[0.2, 0.0005, 0.004]} />
			</mesh>
			{syms.map((s, i) => (
				<group key={s} position={[0, 0.024, -Math.abs(i - 1) * 0.006 + (i - 1) * 0.001]} rotation={[0, 0, (1 - i) * 0.32]}>
					<group position={[0, NOTE_D / 2 + 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
						<group position={[0, 0, 0]}>
							<Banknote symbol={s} bend={i === 1 ? 0.35 * wave(frame, 90) : 0.08} />
						</group>
					</group>
				</group>
			))}
		</group>
	);
};

export const GALLERY_MONEY: GalleryItem[] = [
	{name: 'banknote', label: 'Banknote', fit: 6, render: (f) => <NoteFan frame={f} />},
	{
		name: 'cashBundle',
		label: 'Cash bundle',
		fit: 5,
		render: () => (
			<group>
				{['$', '£', '€', '¥'].map((s, i) => (
					<group key={s} position={[(random(`cb${i}`) - 0.5) * 0.01, i * 0.0225, (random(`cbz${i}`) - 0.5) * 0.006]} rotation={[0, (random(`cbr${i}`) - 0.5) * 0.12, 0]}>
						<CashBundle symbol={s} seed={i} />
					</group>
				))}
				<group position={[0.13, 0, 0.02]} rotation={[0, -0.5, 0]}>
					<group position={[0, NOTE_D / 2, 0]} rotation={[Math.PI / 2 - 0.12, 0, Math.PI / 2]}>
						<group position={[0, -0.011, 0]}>
							<CashBundle symbol="$" seed={9} />
						</group>
					</group>
				</group>
			</group>
		),
	},
	{name: 'cashPile', label: 'Cash pile · level', fit: 1.5, render: (f) => <CashPile level={holdWave(f, 240, 0)} />},
	{
		name: 'coin',
		label: 'Coin · gold / silver',
		fit: 10,
		render: (f) => (
			<group>
				<group position={[-0.036, 0, 0]}>
					<Coin metal="gold" symbol="$" spin={Math.sin(f / 30) * 1.1} />
				</group>
				<group position={[0.036, 0, 0]}>
					<Coin metal="silver" symbol="€" spin={f * 0.05} />
				</group>
			</group>
		),
	},
	{
		name: 'coinStack',
		label: 'Coin stack',
		fit: 7,
		render: (f) => (
			<group>
				<group position={[-0.07, 0, -0.01]}>
					<CoinStack count={6} seed="a" />
				</group>
				<group position={[0, 0, 0.01]}>
					<CoinStack count={4 + Math.round(10 * wave(f, 120))} seed="b" />
				</group>
				<group position={[0.07, 0, -0.01]}>
					<CoinStack count={9} metal="silver" symbol="£" seed="c" />
				</group>
			</group>
		),
	},
	{name: 'coinPile', label: 'Coin pile · level', fit: 2.2, render: (f) => <CoinPile level={holdWave(f, 200, 40)} />},
	{name: 'moneyBag', label: 'Money bag · bounce', fit: 2.2, render: (f) => <MoneyBag bounce={(f % 50) / 50} />},
	{
		name: 'goldBar',
		label: 'Gold bar',
		fit: 3.6,
		render: () => (
			<group>
				<GoldBar />
				<group position={[0.02, BAR.h, -0.005]} rotation={[0, 0.14, 0]}>
					<GoldBar />
				</group>
			</group>
		),
	},
	{name: 'goldBarStack', label: 'Gold bar stack · level', fit: 1.45, render: (f) => <GoldBarStack level={holdWave(f, 200, 20)} />},
	{
		name: 'wallet',
		label: 'Wallet · open',
		fit: 5.5,
		render: (f) => (
			<group position={[0.05, 0.002, 0]}>
				<mesh geometry={RB(0.17, 0.085, 0.012, 0.004)} position={[-0.02, 0.03, -0.035]} rotation={[-0.75, 0, 0]} material={MAT.graphite} castShadow receiveShadow />
				<group position={[0, 0.006, 0.012]} rotation={[0.82, 0, 0]}>
					<Wallet open={holdWave(f, 160)} />
				</group>
			</group>
		),
	},
	{
		name: 'briefcase',
		label: 'Briefcase · open',
		fit: 2.6,
		render: (f) => (
			<group position={[0, 0, 0.05]}>
				<Briefcase open={holdWave(f, 160, 30)} />
			</group>
		),
	},
	{
		name: 'safe',
		label: 'Safe · open / spin',
		fit: 1.55,
		render: (f) => {
			const cyc = f % 240;
			return (
				<group position={[0, 0, -0.18]}>
					<Safe spin={span01(cyc, 0, 50) * TAU * 1.25 + span01(cyc, 200, 30) * -TAU * 1.25} open={ease.inOut(span01(cyc, 55, 45)) - ease.inOut(span01(cyc, 160, 40))} />
				</group>
			);
		},
	},
	{name: 'treasureChest', label: 'Treasure chest · open', fit: 1.9, render: (f) => <TreasureChest open={holdWave(f, 180, 10)} />},
	{
		name: 'creditCard',
		label: 'Credit card',
		fit: 11,
		render: (f) => (
			<group rotation={[0, Math.sin(f / 40) * 0.25, 0]}>
				<CreditCard />
			</group>
		),
	},
	{
		name: 'moneyFlow',
		label: 'Money flow',
		fit: 1,
		render: (f) => (
			<group>
				<group position={[-0.62, 0, 0]}>
					<CashBundle scale={1.6} />
					<group position={[0, 0.036, 0]}>
						<CashBundle scale={1.6} seed={2} />
					</group>
				</group>
				<group position={[0.6, 0, 0]}>
					<MoneyBag scale={0.75} bounce={((f + 20) % 30) / 30} hop={0.03} />
				</group>
				<MoneyFlow from={[-0.62, 0.1, 0]} to={[0.6, 0.38, 0]} frame={f} count={1000} interval={6} flight={36} lift={0.55} scale={1.6} />
			</group>
		),
	},
	{
		name: 'moneyRain',
		label: 'Money rain',
		fit: 1,
		render: (f) => <MoneyRain frame={f + 120} area={{width: 1.5, depth: 0.9, top: 1.5}} density={0.45} coins={0.25} scale={1.7} />,
	},
];

function span01(frame: number, start: number, dur: number) {
	return clamp01((frame - start) / Math.max(1, dur));
}
