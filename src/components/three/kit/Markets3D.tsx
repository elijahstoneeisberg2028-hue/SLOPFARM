/**
 * 3D kit: Markets. Candlesticks, glowing line charts (generic, crash, pump-and-dump), a big market
 * arrow, an LED ticker board, a low-poly bull and bear, and a price/percentage tag.
 *
 * All data props are arbitrary illustrative series: scenes must label them "illustrative".
 * Colour rule: up = gold/cream, down = crimson, never green.
 *
 * Kit conventions (materials.ts): origin at floor level, centred; front faces +Z (the bull and bear
 * show their profile to +Z, heads toward +X); pure functions of props; progress props are 0..1.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {color} from '../../../design/tokens';
import type {GalleryItem} from './gallery';
import {MAT, clamp01, ease, lerp, type Vec3} from './materials';
import {Box, Cyl, DEFAULT_TICKER, Sign, cachedGeo, seg, tickerTexture, useScrollingTexture, type TickerItem} from './Buildings3D';

// ───────────────────────────── materials ─────────────────────────────

const M = {
	grid: new THREE.MeshStandardMaterial({color: '#3B3934', emissive: new THREE.Color('#6B5F45'), emissiveIntensity: 0.25, roughness: 0.8}),
	gridStrong: new THREE.MeshStandardMaterial({color: '#5A5240', emissive: new THREE.Color('#8A7650'), emissiveIntensity: 0.35, roughness: 0.8}),
	panel: new THREE.MeshStandardMaterial({color: '#15161A', metalness: 0.5, roughness: 0.25, envMapIntensity: 0.6}),
	crimsonMetal: new THREE.MeshStandardMaterial({color: color.crimson, metalness: 0.55, roughness: 0.3, envMapIntensity: 0.8}),
	crimsonDeep: new THREE.MeshStandardMaterial({color: color.crimsonDeep, roughness: 0.5}),
	candleUp: new THREE.MeshStandardMaterial({color: color.goldBright, metalness: 0.85, roughness: 0.25, emissive: new THREE.Color(color.gold), emissiveIntensity: 0.15}),
	candleDown: new THREE.MeshStandardMaterial({color: color.crimson, metalness: 0.3, roughness: 0.35, emissive: new THREE.Color(color.crimson), emissiveIntensity: 0.35}),
	bullGold: new THREE.MeshStandardMaterial({color: color.gold, metalness: 1, roughness: 0.3, flatShading: true}),
	bullHorn: new THREE.MeshStandardMaterial({color: color.goldBright, metalness: 1, roughness: 0.18, flatShading: true}),
	bullHoof: new THREE.MeshStandardMaterial({color: color.goldDeep, metalness: 0.9, roughness: 0.4, flatShading: true}),
	bearDark: new THREE.MeshStandardMaterial({color: '#2B2B31', metalness: 0.35, roughness: 0.5, flatShading: true}),
	bearDeep: new THREE.MeshStandardMaterial({color: '#1C1C21', metalness: 0.3, roughness: 0.55, flatShading: true}),
	bearClaw: new THREE.MeshStandardMaterial({color: color.crimsonBright, metalness: 0.4, roughness: 0.3, flatShading: true}),
	glassFront: new THREE.MeshStandardMaterial({color: '#1A1E24', metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.22, envMapIntensity: 1.2}),
	string: new THREE.MeshStandardMaterial({color: color.paperShade, roughness: 0.9}),
	crack: new THREE.MeshStandardMaterial({color: color.crimsonBright, emissive: new THREE.Color(color.crimson), emissiveIntensity: 1.1, roughness: 0.4}),
	lineUp: new THREE.MeshStandardMaterial({color: color.goldBright, emissive: new THREE.Color(color.gold), emissiveIntensity: 0.75, metalness: 0.4, roughness: 0.3}),
	lineDown: new THREE.MeshStandardMaterial({color: color.crimsonBright, emissive: new THREE.Color(color.crimson), emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.35}),
};
const haloMat = (c: string, opacity: number) => <meshBasicMaterial color={c} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />;

// ───────────────────────────── helpers ─────────────────────────────

/** A cylinder segment between two points (low-poly limbs, horns, wicks). */
const Seg: React.FC<{a: Vec3; b: Vec3; r1: number; r2?: number; m: THREE.Material; seg?: number}> = ({a, b, r1, r2, m, seg: n = 7}) => {
	const va = new THREE.Vector3(...a);
	const vb = new THREE.Vector3(...b);
	const dir = vb.clone().sub(va);
	const len = Math.max(1e-4, dir.length());
	const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
	const mid = va.add(vb).multiplyScalar(0.5);
	return (
		<mesh position={mid} quaternion={quat} castShadow receiveShadow material={m} scale={[1, len, 1]}>
			<cylinderGeometry args={[r2 ?? r1, r1, 1, n]} />
		</mesh>
	);
};

/** Low-poly blob: a scaled icosahedron (flat-shaded material gives the faceted look). */
const Blob: React.FC<{p: Vec3; s: Vec3; m: THREE.Material; r?: Vec3; detail?: number}> = ({p, s, m, r, detail = 1}) => (
	<mesh position={p} rotation={r} scale={s} castShadow receiveShadow material={m} geometry={cachedGeo(`ico:${detail}`, () => new THREE.IcosahedronGeometry(1, detail))} />
);

/** Dark chart plinth with a gold front edge and an upright dark-glass back panel ruled with a faint grid. */
const ChartBase: React.FC<{w: number; d: number; panelH: number; rows?: number; cols?: number}> = ({w, d, panelH, rows = 5, cols = 8}) => {
	const pz = -d / 2 + 0.06;
	return (
		<group>
			<Box p={[0, 0.05, 0]} s={[w, 0.1, d]} m={MAT.graphite} b={0.025} />
			<Box p={[0, 0.07, d / 2 - 0.004]} s={[w - 0.05, 0.012, 0.012]} m={MAT.gold} shadow={false} />
			<Box p={[0, 0.1 + panelH / 2, pz]} s={[w, panelH, 0.05]} m={M.panel} b={0.015} />
			{new Array(rows + 1).fill(0).map((_, i) => (
				<Box key={`r${i}`} p={[0, 0.16 + (i * (panelH - 0.16)) / rows, pz + 0.027]} s={[w - 0.1, i === 0 ? 0.008 : 0.005, 0.004]} m={i === 0 ? M.gridStrong : M.grid} shadow={false} />
			))}
			{new Array(cols + 1).fill(0).map((_, i) => (
				<Box key={`c${i}`} p={[-w / 2 + 0.05 + (i * (w - 0.1)) / cols, 0.1 + panelH / 2 + 0.03, pz + 0.027]} s={[0.004, panelH - 0.1, 0.004]} m={M.grid} shadow={false} />
			))}
			{/* floor grid on the plinth top */}
			{new Array(cols + 1).fill(0).map((_, i) => (
				<Box key={`f${i}`} p={[-w / 2 + 0.05 + (i * (w - 0.1)) / cols, 0.101, 0.03]} s={[0.004, 0.002, d - 0.2]} m={M.grid} shadow={false} />
			))}
		</group>
	);
};

const norm = (vals: number[]) => {
	const lo = Math.min(...vals);
	const hi = Math.max(...vals);
	return (v: number) => (hi - lo < 1e-9 ? 0.5 : (v - lo) / (hi - lo));
};

/** A thin glowing crack polyline lying on a horizontal surface (local XZ), revealed by t. */
const FloorCrack: React.FC<{pts: Array<[number, number]>; t: number; y: number; width?: number}> = ({pts, t, y, width = 0.02}) => {
	const segs = pts.length - 1;
	return (
		<>
			{pts.slice(0, -1).map((a, i) => {
				const local = clamp01(t * segs - i);
				if (local <= 0) return null;
				const b = pts[i + 1];
				const dx = (b[0] - a[0]) * local;
				const dz = (b[1] - a[1]) * local;
				const len = Math.hypot(dx, dz);
				return (
					<mesh key={i} position={[a[0] + dx / 2, y, a[1] + dz / 2]} rotation={[0, -Math.atan2(dz, dx), 0]} material={M.crack}>
						<boxGeometry args={[len + width * 0.5, 0.006, width]} />
					</mesh>
				);
			})}
		</>
	);
};

// ───────────────────────────── 1. CANDLESTICKS ─────────────────────────────

export type Candle = {o: number; h: number; l: number; c: number};

/** Deterministic illustrative OHLC series. */
export const sampleCandles = (n = 14, seed = 'candles', drift = 0.15): Candle[] => {
	const out: Candle[] = [];
	let p = 100;
	for (let i = 0; i < n; i++) {
		const o = p;
		const c = o + (random(`${seed}-c-${i}`) - 0.5 + drift) * 8;
		const h = Math.max(o, c) + random(`${seed}-h-${i}`) * 3;
		const l = Math.min(o, c) - random(`${seed}-l-${i}`) * 3;
		out.push({o, h, l, c});
		p = c;
	}
	return out;
};

export type CandlesticksProps = {data?: Candle[]; reveal?: number; width?: number; height?: number};

export const Candlesticks: React.FC<CandlesticksProps> = ({data = DEFAULT_CANDLES, reveal = 1, width = 2.2, height = 1.25}) => {
	const n = data.length;
	const f = norm(data.flatMap((d) => [d.h, d.l]));
	const y0 = 0.22;
	const xs = (i: number) => -width / 2 + 0.18 + (i * (width - 0.36)) / Math.max(1, n - 1);
	const bw = Math.min(0.12, ((width - 0.36) / n) * 0.72);
	const Y = (v: number) => y0 + f(v) * height;
	return (
		<group>
			<ChartBase w={width + 0.1} d={0.75} panelH={height + 0.35} />
			{data.map((d, i) => {
				const t = clamp01(reveal * n - i);
				if (t <= 0) return null;
				const g = ease.out(t);
				const up = d.c >= d.o;
				const yo = Y(d.o);
				const yc = lerp(yo, Y(d.c), g);
				const bodyH = Math.max(0.012, Math.abs(yc - yo));
				const mid = (Y(d.h) + Y(d.l)) / 2;
				const hi = lerp(mid, Y(d.h), g);
				const lo = lerp(mid, Y(d.l), g);
				const m = up ? M.candleUp : M.candleDown;
				return (
					<group key={i} position={[xs(i), 0, 0.05]}>
						<Cyl p={[0, (hi + lo) / 2, 0]} rt={0.009} h={Math.max(0.001, hi - lo)} m={up ? MAT.goldDeep : M.crimsonDeep} seg={8} />
						<Box p={[0, (yo + yc) / 2, 0]} s={[bw, bodyH, bw]} m={m} b={0.008} />
					</group>
				);
			})}
		</group>
	);
};
const DEFAULT_CANDLES = sampleCandles(14, 'kit-candles', 0.08);

// ───────────────────────────── line charts (shared) ─────────────────────────────

type LineBuild = {
	curve: THREE.CatmullRomCurve3;
	geo: THREE.TubeGeometry;
	tubular: number;
	radial: number;
	/** per tubular segment: true if falling */
	falling: boolean[];
};

const buildLine = (pts: Vec3[], radius: number, fallThreshold: number): LineBuild => {
	const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15);
	const tubular = Math.max(32, pts.length * 14);
	const radial = 8;
	const geo = new THREE.TubeGeometry(curve, tubular, radius, radial, false);
	const falling: boolean[] = [];
	for (let j = 0; j < tubular; j++) {
		const tan = curve.getTangentAt((j + 0.5) / tubular);
		falling.push(tan.y < -fallThreshold);
	}
	// group consecutive runs: material 0 = rising (gold), 1 = falling (crimson)
	geo.clearGroups();
	let start = 0;
	for (let j = 1; j <= tubular; j++) {
		if (j === tubular || falling[j] !== falling[start]) {
			geo.addGroup(start * radial * 6, (j - start) * radial * 6, falling[start] ? 1 : 0);
			start = j;
		}
	}
	return {curve, geo, tubular, radial, falling};
};

/** Glowing tube line revealed left→right by `reveal`, with a glowing head, drop line and passed-point markers. */
const ChartLine: React.FC<{pts: Vec3[]; reveal: number; radius?: number; fallThreshold?: number; markers?: boolean; baseY: number}> = ({pts, reveal, radius = 0.022, fallThreshold = 0.05, markers = true, baseY}) => {
	const key = JSON.stringify(pts.map((p) => p.map((v) => Math.round(v * 1000))));
	const line = useMemo(() => buildLine(pts, radius, fallThreshold), [key, radius, fallThreshold]); // eslint-disable-line react-hooks/exhaustive-deps
	const r = clamp01(reveal);
	const segs = Math.floor(r * line.tubular);
	line.geo.setDrawRange(0, segs * line.radial * 6);
	const head = line.curve.getPointAt(Math.max(0.0001, r));
	const headFalling = line.falling[Math.min(line.tubular - 1, Math.max(0, segs - 1))];
	const headColor = headFalling ? color.crimsonBright : color.goldBright;
	return (
		<group>
			<mesh geometry={line.geo} material={[M.lineUp, M.lineDown]} castShadow />
			{r > 0.001 ? (
				<>
					<mesh position={head} material={headFalling ? M.lineDown : MAT.goldGlow}>
						<sphereGeometry args={[radius * 2.2, 18, 12]} />
					</mesh>
					<mesh position={head}>
						<sphereGeometry args={[radius * 5, 18, 12]} />
						{haloMat(headColor, 0.22)}
					</mesh>
					<mesh position={head}>
						<sphereGeometry args={[radius * 9, 18, 12]} />
						{haloMat(headColor, 0.08)}
					</mesh>
					<mesh position={[head.x, (head.y + baseY) / 2, head.z]} material={headFalling ? MAT.crimsonGlow : M.gridStrong}>
						<boxGeometry args={[0.006, Math.max(0.001, head.y - baseY), 0.006]} />
					</mesh>
				</>
			) : null}
			{markers
				? pts.map((p, i) => {
						if (p[0] > head.x + 1e-4 || r <= 0.001) return null;
						const prev = pts[Math.max(0, i - 1)];
						const down = p[1] < prev[1] - 1e-6;
						return (
							<mesh key={i} position={p} material={down ? MAT.crimson : MAT.goldBright}>
								<sphereGeometry args={[radius * 1.35, 12, 8]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

const mapPoints = (vals: number[], width: number, height: number, y0: number, z = 0.02, lo?: number, hi?: number): Vec3[] => {
	const a = lo ?? Math.min(...vals);
	const b = hi ?? Math.max(...vals);
	const n = vals.length;
	return vals.map((v, i) => [-width / 2 + (i * width) / Math.max(1, n - 1), y0 + ((v - a) / Math.max(1e-9, b - a)) * height, z]);
};

// ───────────────────────────── 2. LINE CHART ─────────────────────────────

export type LineChart3DProps = {points?: number[]; reveal?: number; width?: number; height?: number};

const DEFAULT_LINE = [20, 26, 23, 31, 36, 33, 42, 47, 44, 52, 49, 41, 35, 38, 30];

export const LineChart3D: React.FC<LineChart3DProps> = ({points = DEFAULT_LINE, reveal = 1, width = 2.2, height = 1.2}) => {
	const pts = mapPoints(points, width - 0.3, height, 0.24);
	return (
		<group>
			<ChartBase w={width + 0.1} d={0.7} panelH={height + 0.3} />
			<ChartLine pts={pts} reveal={reveal} baseY={0.1} />
		</group>
	);
};

// ───────────────────────────── 3. CRASH CHART ─────────────────────────────

export type CrashChartProps = {points?: number[]; progress?: number; width?: number; height?: number};

const DEFAULT_CRASH = [18, 22, 21, 27, 31, 30, 36, 41, 39, 46, 52, 50, 57, 8, -14];

export const CrashChart: React.FC<CrashChartProps> = ({points = DEFAULT_CRASH, progress = 1, width = 2.2, height = 1.3}) => {
	const lo = Math.min(...points.filter((v) => v >= 0), 0);
	const hi = Math.max(...points);
	const pts = mapPoints(points, width - 0.3, height, 0.24, 0.02, lo, hi);
	const peakI = points.indexOf(hi);
	const peakX = pts[peakI][0];
	const endX = pts[pts.length - 1][0];
	// approximate head x from arc length progress
	const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), [JSON.stringify(pts)]); // eslint-disable-line react-hooks/exhaustive-deps
	const headX = curve.getPointAt(Math.max(0.0001, clamp01(progress))).x;
	const crash = clamp01((headX - peakX) / Math.max(1e-6, endX - peakX));
	const impact = seg(crash, 0.75, 1);
	const flare = impact > 0 ? Math.sin(Math.min(1, impact * 1.4) * Math.PI * 0.5) * (1 - 0.4 * seg(progress, 0.97, 1)) : 0;
	const ix = endX - 0.05;
	const tilt = ease.out(impact) * 0.07;
	const bw = width + 0.1;
	const splitX = ix - 0.2;
	return (
		<group>
			{/* base in two pieces: the right block drops and tilts on impact */}
			<group>
				<ChartBase w={bw} d={0.7} panelH={height + 0.3} />
			</group>
			{impact > 0 ? (
				<>
					<FloorCrack y={0.104} t={impact} pts={[[ix, 0.0], [ix - 0.12, 0.12], [ix - 0.08, 0.22], [ix - 0.25, 0.3]]} width={0.024} />
					<FloorCrack y={0.104} t={seg(impact, 0.2, 1)} pts={[[ix, 0.0], [ix - 0.3, -0.06], [ix - 0.42, 0.08], [ix - 0.62, 0.04]]} />
					<FloorCrack y={0.104} t={seg(impact, 0.35, 1)} pts={[[ix, 0.0], [ix + 0.05, 0.15], [ix - 0.02, 0.32]]} />
					<group position={[splitX + 0.3, 0.1, 0]} rotation={[0, 0, -tilt]}>
						{/* a broken shard lifts out of the plinth */}
						<mesh position={[-0.12, 0.01, 0.12]} rotation={[0.2 * impact, 0.4, -0.3 * impact]} material={MAT.graphite} castShadow>
							<boxGeometry args={[0.14, 0.03, 0.1]} />
						</mesh>
						<mesh position={[-0.28, 0.008, -0.05]} rotation={[-0.15 * impact, 1.1, 0.25 * impact]} material={MAT.graphite} castShadow>
							<boxGeometry args={[0.1, 0.025, 0.08]} />
						</mesh>
					</group>
					<pointLight position={[ix - 0.1, 0.16, 0.32]} intensity={3.5 * flare} distance={1.6} decay={1.5} color={color.crimsonBright} />
					<mesh position={[ix, 0.11, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
						<circleGeometry args={[0.1 + 0.35 * flare, 32]} />
						{haloMat(color.crimsonBright, 0.35 * flare)}
					</mesh>
				</>
			) : null}
			<ChartLine pts={pts} reveal={progress} baseY={0.1} fallThreshold={0.15} />
		</group>
	);
};

// ───────────────────────────── 4. PUMP CHART ─────────────────────────────

export type PumpChartProps = {points?: number[]; progress?: number; width?: number; height?: number};

const DEFAULT_PUMP = [10, 11, 9, 10, 12, 11, 18, 34, 62, 95, 88, 30, 14, 9, 7];

export const PumpChart: React.FC<PumpChartProps> = ({points = DEFAULT_PUMP, progress = 1, width = 2.2, height = 1.35}) => {
	const pts = mapPoints(points, width - 0.3, height, 0.24, 0.02, 0, Math.max(...points));
	const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), [JSON.stringify(pts)]); // eslint-disable-line react-hooks/exhaustive-deps
	const head = curve.getPointAt(Math.max(0.0001, clamp01(progress)));
	const peakI = points.indexOf(Math.max(...points));
	const peak = pts[peakI];
	const nearPeak = Math.max(0, 1 - Math.abs(head.x - peak[0]) / 0.25);
	const vols = points.map((v, i) => Math.abs(v - (points[i - 1] ?? v)));
	const vmax = Math.max(1e-6, ...vols);
	return (
		<group>
			<ChartBase w={width + 0.1} d={0.7} panelH={height + 0.3} />
			{/* volume bars on the plinth, revealed with the head */}
			{pts.map((p, i) => {
				if (p[0] > head.x + 1e-4) return null;
				const h = 0.02 + (vols[i] / vmax) * 0.16;
				const down = points[i] < (points[i - 1] ?? points[i]);
				return <Box key={i} p={[p[0], 0.1 + h / 2, 0.22]} s={[0.07, h, 0.07]} m={down ? M.candleDown : M.candleUp} b={0.006} />;
			})}
			{nearPeak > 0 ? (
				<mesh position={peak}>
					<sphereGeometry args={[0.06 + 0.16 * nearPeak, 20, 14]} />
					{haloMat(color.goldBright, 0.25 * nearPeak)}
				</mesh>
			) : null}
			<ChartLine pts={pts} reveal={progress} baseY={0.1} fallThreshold={0.1} />
		</group>
	);
};

// ───────────────────────────── 5. MARKET ARROW ─────────────────────────────

export type MarketArrowProps = {
	direction?: 'up' | 'down';
	/** 0..1: up grows out of its plinth; down drives in from above and cracks the plinth on impact. */
	grow?: number;
	length?: number;
};

const arrowHeadGeo = cachedGeo('arrowHead', () => {
	const s = new THREE.Shape();
	s.moveTo(-0.3, 0);
	s.lineTo(0.3, 0);
	s.lineTo(0, 0.42);
	s.closePath();
	const g = new THREE.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3});
	g.translate(0, 0, -0.08);
	return g;
});
const arrowShaftGeo = (len: number) =>
	cachedGeo(`arrowShaft:${Math.round(len * 100)}`, () => {
		const L = Math.max(0.02, Math.round(len * 100) / 100);
		const s = new THREE.Shape();
		s.moveTo(-0.11, 0);
		s.lineTo(0.11, 0);
		s.lineTo(0.11, L);
		s.lineTo(-0.11, L);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3});
		g.translate(0, 0, -0.08);
		return g;
	});

export const MarketArrow: React.FC<MarketArrowProps> = ({direction = 'up', grow = 1, length = 1.5}) => {
	const g = clamp01(grow);
	const up = direction === 'up';
	const mat = up ? MAT.gold : M.crimsonMetal;
	const ang = 0.62;
	const plinthTop = 0.1;
	if (up) {
		const L = Math.max(0.02, length * ease.back(g));
		return (
			<group>
				<Box p={[0, 0.05, 0]} s={[1.9, 0.1, 0.7]} m={MAT.graphite} b={0.025} />
				<Box p={[0, 0.07, 0.346]} s={[1.85, 0.012, 0.012]} m={MAT.gold} shadow={false} />
				<group position={[-0.62, plinthTop - 0.08, 0]} rotation={[0, 0, -ang]} visible={g > 0}>
					<mesh geometry={arrowShaftGeo(L)} material={mat} castShadow receiveShadow />
					<mesh geometry={arrowHeadGeo} material={mat} position={[0, L - 0.02, 0]} castShadow receiveShadow />
				</group>
			</group>
		);
	}
	// down: full-length arrow slides in along its direction; tip lands on the plinth
	const L = length;
	const travel = (1 - ease.in(seg(g, 0, 0.8))) * 0.75;
	const impact = seg(g, 0.8, 1);
	const dir = new THREE.Vector2(Math.sin(ang), -Math.cos(ang));
	const tip: [number, number] = [0.6, plinthTop + 0.02];
	const tail: [number, number] = [tip[0] - dir.x * (L + 0.42) - dir.x * travel, tip[1] - dir.y * (L + 0.42) - dir.y * travel];
	return (
		<group>
			<Box p={[0, 0.05, 0]} s={[1.9, 0.1, 0.7]} m={MAT.graphite} b={0.025} />
			<Box p={[0, 0.07, 0.346]} s={[1.85, 0.012, 0.012]} m={MAT.gold} shadow={false} />
			<group position={[tail[0], tail[1], 0]} rotation={[0, 0, Math.PI + ang]} visible={g > 0}>
				<mesh geometry={arrowShaftGeo(L)} material={mat} castShadow receiveShadow />
				<mesh geometry={arrowHeadGeo} material={mat} position={[0, L - 0.02, 0]} castShadow receiveShadow />
			</group>
			{impact > 0 ? (
				<>
					<FloorCrack y={0.103} t={impact} pts={[[tip[0], 0], [tip[0] - 0.2, 0.1], [tip[0] - 0.28, 0.25]]} width={0.024} />
					<FloorCrack y={0.103} t={seg(impact, 0.15, 1)} pts={[[tip[0], 0], [tip[0] + 0.18, -0.08], [tip[0] + 0.3, 0.05]]} />
					<FloorCrack y={0.103} t={seg(impact, 0.3, 1)} pts={[[tip[0], 0], [tip[0] - 0.35, -0.12], [tip[0] - 0.55, -0.05]]} />
					<mesh position={[tip[0], 0.108, 0]} rotation={[-Math.PI / 2, 0, 0]}>
						<circleGeometry args={[0.08 + 0.3 * impact, 32]} />
						{haloMat(color.crimsonBright, 0.4 * (1 - impact * 0.6))}
					</mesh>
				</>
			) : null}
		</group>
	);
};

// ───────────────────────────── 6. TICKER ─────────────────────────────

export type TickerProps = {items?: TickerItem[]; frame?: number; width?: number; speed?: number};

export const Ticker: React.FC<TickerProps> = ({items = DEFAULT_TICKER, frame = 0, width = 2.2, speed = 1}) => {
	const h = 0.36;
	const base = tickerTexture(items, {h: 112});
	const aspect = base.image.width / base.image.height;
	const tex = useScrollingTexture(base, (frame * 0.0035 * speed * 2.2) / width, width / (h * 0.82) / aspect);
	const top = 1.05;
	return (
		<group>
			<Box p={[0, 0.03, 0]} s={[width * 0.6, 0.06, 0.4]} m={MAT.graphite} b={0.02} />
			{[-1, 1].map((s) => (
				<Box key={s} p={[s * width * 0.28, top / 2, 0]} s={[0.05, top, 0.05]} m={MAT.steel} b={0.01} />
			))}
			<group position={[0, top + h / 2, 0]}>
				<Box s={[width + 0.1, h + 0.1, 0.1]} m={MAT.ink} b={0.03} />
				<Box p={[0, 0, 0.03]} s={[width + 0.06, h + 0.06, 0.06]} m={MAT.goldDeep} b={0.02} />
				<Box p={[0, 0, 0.05]} s={[width + 0.01, h + 0.01, 0.04]} m={MAT.ink} b={0.008} />
				<mesh position={[0, 0, 0.071]}>
					<planeGeometry args={[width, h * 0.82]} />
					<meshBasicMaterial map={tex} toneMapped={false} />
				</mesh>
				<mesh position={[0, 0, 0.074]} material={M.glassFront}>
					<planeGeometry args={[width, h * 0.92]} />
				</mesh>
				<Sign p={[-width / 2 + 0.2, h / 2 + 0.028, 0.072]} w={0.3} h={0.04} text="LIVE" opts={{fg: color.gold, face: 'sans', weight: 700}} />
			</group>
		</group>
	);
};

// ───────────────────────────── 7. BULL & BEAR ─────────────────────────────

export type BullProps = {/** 0..1 head-down charge pose. */ charge?: number};

const Leg: React.FC<{hip: Vec3; foot: Vec3; r: number; m: THREE.Material; hoof: THREE.Material; knee?: number}> = ({hip, foot, r, m, hoof, knee = 0}) => {
	const kneeP: Vec3 = [lerp(hip[0], foot[0], 0.5) + knee, lerp(hip[1], foot[1], 0.5), lerp(hip[2], foot[2], 0.5)];
	return (
		<>
			<Seg a={hip} b={kneeP} r1={r} r2={r * 0.78} m={m} />
			<Seg a={kneeP} b={[foot[0], foot[1] + 0.05, foot[2]]} r1={r * 0.78} r2={r * 0.62} m={m} />
			<mesh position={[foot[0], foot[1] + 0.03, foot[2]]} material={hoof} castShadow>
				<cylinderGeometry args={[r * 0.68, r * 0.78, 0.06, 7]} />
			</mesh>
		</>
	);
};

export const Bull: React.FC<BullProps> = ({charge = 0}) => {
	const c = ease.inOut(charge);
	const lean = -0.16 * c;
	const lunge = 0.12 * c;
	const headDrop = 0.24 * c;
	const m = M.bullGold;
	const hornBase = (s: number): Vec3 => [0.66 + lunge + 0.02, 0.78 - headDrop + 0.03, s * 0.12];
	return (
		<group position={[-0.05, 0, 0]}>
			{/* legs (planted hooves, body leans) */}
			{([-1, 1] as const).map((s) => (
				<React.Fragment key={s}>
					<Leg hip={[0.34 + lunge, 0.56 - 0.04 * c, s * 0.13]} foot={[0.38 + 0.28 * c + (s > 0 ? 0.05 : -0.04) * c, 0, s * 0.14]} r={0.07} m={m} hoof={M.bullHoof} knee={0.03 + 0.04 * c} />
					<Leg hip={[-0.36 + lunge, 0.58, s * 0.13]} foot={[-0.4 - 0.22 * c + (s > 0 ? -0.05 : 0.04) * c, 0, s * 0.14]} r={0.075} m={m} hoof={M.bullHoof} knee={-0.04 - 0.03 * c} />
				</React.Fragment>
			))}
			<group position={[lunge, 0, 0]} rotation={[0, 0, lean]}>
				<Blob p={[-0.02, 0.66, 0]} s={[0.5, 0.25, 0.25]} m={m} />
				<Blob p={[0.28, 0.72, 0]} s={[0.3, 0.32, 0.27]} m={m} />
				<Blob p={[0.22, 0.88, 0]} s={[0.2, 0.12, 0.17]} m={m} />
				<Blob p={[-0.34, 0.66, 0]} s={[0.27, 0.25, 0.23]} m={m} />
				{/* tail */}
				<Seg a={[-0.58, 0.78, 0]} b={[-0.68 - 0.06 * c, 0.48 + 0.2 * c, 0]} r1={0.018} r2={0.012} m={m} seg={5} />
				<Blob p={[-0.69 - 0.06 * c, 0.45 + 0.2 * c, 0]} s={[0.035, 0.06, 0.035]} m={M.bullHoof} detail={0} />
			</group>
			{/* neck + head */}
			<Seg a={[0.38 + lunge, 0.78 - 0.04 * c, 0]} b={[0.62 + lunge, 0.72 - headDrop, 0]} r1={0.16} r2={0.12} m={m} />
			<group position={[0.68 + lunge, 0.68 - headDrop, 0]} rotation={[0, 0, -0.35 - 0.5 * c]}>
				<Blob p={[0, 0, 0]} s={[0.2, 0.18, 0.16]} m={m} />
				<Blob p={[0.15, -0.07, 0]} s={[0.13, 0.11, 0.12]} m={m} />
				<Blob p={[0.25, -0.09, 0]} s={[0.05, 0.08, 0.1]} m={M.bullHoof} detail={0} />
				{([-1, 1] as const).map((s) => (
					<mesh key={`e${s}`} position={[0.08, 0.05, s * 0.13]} material={MAT.ink}>
						<sphereGeometry args={[0.018, 8, 6]} />
					</mesh>
				))}
				{([-1, 1] as const).map((s) => (
					<Blob key={s} p={[-0.07, 0.08, s * 0.16]} s={[0.06, 0.03, 0.07]} m={m} detail={0} r={[s * 0.5, 0, 0]} />
				))}
			</group>
			{/* horns: sweep out, then up and forward */}
			{([-1, 1] as const).map((s) => {
				const a = hornBase(s);
				const b: Vec3 = [a[0] + 0.02, a[1] + 0.06, a[2] + s * 0.16];
				const tip: Vec3 = [b[0] + 0.12 + 0.06 * c, b[1] + 0.14 - 0.04 * c, b[2] + s * 0.03];
				return (
					<React.Fragment key={s}>
						<Seg a={a} b={b} r1={0.04} r2={0.03} m={M.bullHorn} seg={6} />
						<Seg a={b} b={tip} r1={0.03} r2={0.004} m={M.bullHorn} seg={6} />
					</React.Fragment>
				);
			})}
		</group>
	);
};

export type BearProps = {/** 0..1 rears up on its hind legs, claws raised. */ rear?: number};

export const Bear: React.FC<BearProps> = ({rear = 0}) => {
	const r = ease.inOut(rear);
	const a = 0.95 * r;
	const pivot: Vec3 = [-0.3, 0.42, 0];
	const m = M.bearDark;
	return (
		<group position={[0.02, 0, 0]}>
			{/* hind legs stay planted */}
			{([-1, 1] as const).map((s) => (
				<Leg key={s} hip={[-0.32, 0.5, s * 0.15]} foot={[-0.3 + 0.05 * r, 0, s * 0.17]} r={0.1} m={m} hoof={M.bearDeep} knee={0.05 + 0.06 * r} />
			))}
			{/* upper body pivots about the hips */}
			<group position={pivot} rotation={[0, 0, a]}>
				<group position={[-pivot[0], -pivot[1], 0]}>
					<Blob p={[-0.02, 0.6, 0]} s={[0.46, 0.3, 0.29]} m={m} />
					<Blob p={[0.22, 0.7, 0]} s={[0.3, 0.32, 0.3]} m={m} />
					<Blob p={[-0.3, 0.58, 0]} s={[0.28, 0.27, 0.27]} m={m} />
					<Blob p={[-0.55, 0.62, 0]} s={[0.05, 0.05, 0.05]} m={M.bearDeep} detail={0} />
					{/* front legs: planted, or raised and clawing when rearing */}
					{([-1, 1] as const).map((s) => {
						const hip: Vec3 = [0.3, 0.55, s * 0.15];
						const footDown: Vec3 = [0.34, 0, s * 0.17];
						// when reared, reach forward (local +x and up)
						const footUp: Vec3 = [0.72, 0.62 + (s > 0 ? 0.06 : -0.02), s * 0.2];
						const foot: Vec3 = [lerp(footDown[0], footUp[0], r), lerp(footDown[1], footUp[1], r), lerp(footDown[2], footUp[2], r)];
						return (
							<React.Fragment key={s}>
								<Leg hip={hip} foot={foot} r={0.095} m={m} hoof={M.bearDeep} knee={-0.04 * (1 - r) + 0.08 * r} />
								{[-1, 0, 1].map((k) => (
									<mesh key={k} position={[foot[0] + 0.07 + 0.03 * r, foot[1] + 0.02 + 0.03 * r, foot[2] + k * 0.035]} rotation={[0, 0, -Math.PI / 2 + 0.3 - 0.9 * r]} material={M.bearClaw} castShadow>
										<coneGeometry args={[0.012, 0.07, 5]} />
									</mesh>
								))}
							</React.Fragment>
						);
					})}
					{/* head */}
					<group position={[0.56, 0.74, 0]} rotation={[0, 0, -0.15 - 0.6 * r]}>
						<Blob p={[0, 0, 0]} s={[0.21, 0.19, 0.19]} m={m} />
						<Blob p={[0.18, -0.05, 0]} s={[0.12, 0.085, 0.1]} m={m} />
						<Blob p={[0.29, -0.04, 0]} s={[0.035, 0.03, 0.042]} m={MAT.ink} detail={0} />
						{([-1, 1] as const).map((s) => (
							<React.Fragment key={s}>
								<Blob p={[-0.05, 0.17, s * 0.11]} s={[0.06, 0.06, 0.035]} m={m} detail={0} />
								<mesh position={[0.14, 0.05, s * 0.09]} material={MAT.crimsonGlow}>
									<sphereGeometry args={[0.016, 8, 6]} />
								</mesh>
							</React.Fragment>
						))}
						{/* open jaw when rearing */}
						<Blob p={[0.16, -0.12 - 0.03 * r, 0]} s={[0.1, 0.03, 0.07]} m={M.bearDeep} detail={0} r={[0, 0, -0.3 * r]} />
					</group>
				</group>
			</group>
		</group>
	);
};

// ───────────────────────────── 8. PRICE TAG / BADGE ─────────────────────────────

export type PriceTagProps = {
	text?: string;
	/** loss = crimson tag, cream text; gain = gold tag, ink text. */
	tone?: 'loss' | 'gain';
	/** 0..1 pop-in. */
	pop?: number;
	frame?: number;
};

const tagGeo = cachedGeo('priceTag', () => {
	const w = 1.0;
	const h = 0.5;
	const r = 0.06;
	const s = new THREE.Shape();
	// pointed left end, rounded right corners
	s.moveTo(-w / 2, 0);
	s.lineTo(-w / 2 + 0.2, h / 2);
	s.lineTo(w / 2 - r, h / 2);
	s.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - r);
	s.lineTo(w / 2, -h / 2 + r);
	s.quadraticCurveTo(w / 2, -h / 2, w / 2 - r, -h / 2);
	s.lineTo(-w / 2 + 0.2, -h / 2);
	s.closePath();
	const hole = new THREE.Path();
	hole.absarc(-w / 2 + 0.17, 0, 0.04, 0, Math.PI * 2, true);
	s.holes.push(hole);
	const g = new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16});
	g.translate(0, 0, -0.025);
	return g;
});

export const PriceTag: React.FC<PriceTagProps> = ({text = '-90%', tone = 'loss', pop = 1, frame = 0}) => {
	const p = ease.back(clamp01(pop));
	const loss = tone === 'loss';
	const sway = Math.sin(frame * 0.06) * 0.08 * clamp01(pop);
	const postH = 0.62;
	return (
		<group>
			<Cyl p={[0, 0.025, 0]} rt={0.24} rb={0.26} h={0.05} m={MAT.graphite} seg={32} />
			<Cyl p={[0, 0.055, 0]} rt={0.2} h={0.012} m={MAT.goldDeep} seg={32} />
			<Cyl p={[0, postH / 2 + 0.05, -0.02]} rt={0.016} rb={0.022} h={postH} m={MAT.steel} seg={10} />
			<group position={[0, postH + 0.3, 0]} rotation={[0, sway, -0.1]} scale={Math.max(0.001, p)}>
				<mesh geometry={tagGeo} material={loss ? M.crimsonMetal : MAT.gold} castShadow receiveShadow />
				{/* grommet + loose string */}
				<mesh position={[-0.33, 0, 0.038]} material={MAT.goldBright}>
					<torusGeometry args={[0.048, 0.012, 6, 20]} />
				</mesh>
				<Seg a={[-0.33, 0.04, 0.04]} b={[-0.45, 0.16, 0.05]} r1={0.005} m={M.string} seg={5} />
				<Seg a={[-0.45, 0.16, 0.05]} b={[-0.58, 0.12, 0.04]} r1={0.005} m={M.string} seg={5} />
				<Box p={[0.08, -0.17, 0.04]} s={[0.56, 0.012, 0.004]} m={loss ? MAT.crimsonGlow : MAT.goldDeep} shadow={false} />
				<Sign p={[0.1, 0.02, 0.039]} w={0.62} h={0.32} text={text} opts={{fg: loss ? color.cream : color.paperInk, face: 'sans', weight: 800, size: 80}} />
			</group>
		</group>
	);
};

// ───────────────────────────── gallery ─────────────────────────────

const cyc = (frame: number, len = 240) => ((frame % len) + len) % len;
/** 0 → 1 over [a, b], hold, then fade back to 0 near the end of the loop. */
const loopRamp = (frame: number, a: number, b: number) => seg(cyc(frame), a, b) * (1 - seg(cyc(frame), 215, 238));

export const GALLERY_MARKETS: GalleryItem[] = [
	{name: 'candlesticks', label: 'Candlesticks', fit: 1, render: (frame) => <Candlesticks reveal={loopRamp(frame, 0, 150)} />},
	{name: 'lineChart', label: 'Line chart', fit: 1, render: (frame) => <LineChart3D reveal={loopRamp(frame, 0, 170)} />},
	{name: 'arrowUp', label: 'Market arrow · up', fit: 1, render: (frame) => <MarketArrow direction="up" grow={loopRamp(frame, 10, 60)} />},
	{name: 'arrowDown', label: 'Market arrow · down', fit: 1, render: (frame) => <MarketArrow direction="down" grow={loopRamp(frame, 10, 70)} />},
	{name: 'ticker', label: 'LED ticker', fit: 1, render: (frame) => <Ticker frame={frame} />},
	{name: 'priceTag', label: 'Price tag · -90%', fit: 1.3, render: (frame) => <PriceTag text={cyc(frame) < 120 ? '-90%' : '+340%'} tone={cyc(frame) < 120 ? 'loss' : 'gain'} pop={seg(cyc(frame) % 120, 5, 30)} frame={frame} />},
	{name: 'bull', label: 'Bull · charge', fit: 1.3, render: (frame) => <Bull charge={0.5 + 0.5 * Math.sin(frame / 18)} />},
	{name: 'bear', label: 'Bear · rear', fit: 1.3, render: (frame) => <Bear rear={0.5 + 0.5 * Math.sin(frame / 22)} />},
	{name: 'crashChart', label: 'Crash chart', fit: 1, render: (frame) => <CrashChart progress={loopRamp(frame, 0, 190)} />},
	{name: 'pumpChart', label: 'Pump and dump', fit: 1, render: (frame) => <PumpChart progress={loopRamp(frame, 0, 190)} />},
];
