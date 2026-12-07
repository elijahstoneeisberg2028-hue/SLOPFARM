/**
 * 3D kit: props for Money Mistakes #9 "Your Friend Charged You $100 for Being Broke": a paper invoice, an envelope,
 * a stopwatch, a chalkboard (lines can be revealed one by one), a giant gift box with a bow, and a heap of invoices.
 * Generic only (no real brands). Metres, origin on the floor (or at the prop's centre for hand props), front = +Z,
 * pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const FM = {
	paper: mat('#FFFFFF', 0.8),
	paperB: mat('#F2F0E8', 0.85),
	envelope: mat('#F1DDB0', 0.8),
	flap: mat('#E3C98F', 0.8),
	wood: mat('#7A4E2D', 0.7),
	chalkTray: mat('#5E3B20', 0.7),
	steel: mat('#C9CED6', 0.3, 0.8),
	red: mat('#E03131', 0.5),
	face: mat('#FFFFFF', 0.4),
	box: mat('#E64980', 0.55),
	ribbon: mat('#FFD43B', 0.4, 0.2),
	ink: mat('#111111', 0.5),
};

type Line = {t: string; size: number; color?: string; weight?: number; align?: 'left' | 'center' | 'right'; font?: string};
const texCache = new Map<string, THREE.CanvasTexture>();
/** A canvas texture with several lines of text (cached). */
const linesTex = (lines: Line[], o: {w: number; h: number; bg: string; pad?: number; border?: string}): THREE.CanvasTexture => {
	const key = JSON.stringify([lines, o]);
	const hit = texCache.get(key);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = o.w;
	c.height = o.h;
	const g = c.getContext('2d')!;
	if (o.bg !== 'transparent') {
		g.fillStyle = o.bg;
		g.fillRect(0, 0, o.w, o.h);
	}
	if (o.border) {
		g.strokeStyle = o.border;
		g.lineWidth = 10;
		g.strokeRect(5, 5, o.w - 10, o.h - 10);
	}
	const pad = o.pad ?? 30;
	const total = lines.reduce((s, l) => s + l.size * 1.25, 0);
	let y = (o.h - total) / 2;
	for (const l of lines) {
		y += l.size * 1.25;
		g.font = `${l.weight ?? 900} ${l.size}px ${l.font ?? 'Arial, sans-serif'}`;
		g.fillStyle = l.color ?? '#111';
		const align = l.align ?? 'center';
		g.textAlign = align;
		g.fillText(l.t, align === 'left' ? pad : align === 'right' ? o.w - pad : o.w / 2, y - l.size * 0.22);
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	texCache.set(key, t);
	return t;
};

/** A paper invoice (A5-ish, 0.21 × 0.28 m), centred at the origin, facing +Z. */
export const Invoice: React.FC<{item?: string; amount?: string; title?: string; stamp?: string; scale?: number}> = ({item = 'BEING BROKE', amount = '$100', title = 'INVOICE', stamp, scale = 1}) => {
	const tex = useMemo(
		() =>
			linesTex(
				[
					{t: title, size: 64, color: '#111'},
					{t: '────────────', size: 26, color: '#999'},
					{t: item, size: item.length > 12 ? 40 : 50, color: '#333'},
					{t: amount, size: 104, color: '#E03131'},
					...(stamp ? [{t: stamp, size: 44, color: '#E03131'}] : [{t: 'DUE NOW', size: 36, color: '#666'}]),
				],
				{w: 420, h: 560, bg: '#FFFFFF', border: '#111111'},
			),
		[item, amount, title, stamp],
	);
	const m = useMemo(() => new THREE.MeshStandardMaterial({map: tex, roughness: 0.8, side: THREE.DoubleSide}), [tex]);
	return (
		<group scale={scale}>
			<mesh material={m} castShadow>
				<planeGeometry args={[0.21, 0.28]} />
			</mesh>
		</group>
	);
};

/** A letter envelope (0.24 × 0.14 m), centred, facing +Z. */
export const Envelope: React.FC<{scale?: number}> = ({scale = 1}) => (
	<group scale={scale}>
		<mesh material={FM.envelope} castShadow>
			<boxGeometry args={[0.24, 0.14, 0.008]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.06, 0.03, 0.0045]} rotation={[0, 0, s * -0.53]} material={FM.flap}>
				<planeGeometry args={[0.14, 0.006]} />
			</mesh>
		))}
	</group>
);

/** A stopwatch (≈7 cm), centred, facing +Z; `t` turns the hand. */
export const Stopwatch: React.FC<{t?: number; scale?: number}> = ({t = 0, scale = 1}) => (
	<group scale={scale}>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={FM.steel} castShadow>
			<cylinderGeometry args={[0.04, 0.04, 0.018, 28]} />
		</mesh>
		<mesh position={[0, 0, 0.0095]} material={FM.face}>
			<circleGeometry args={[0.034, 28]} />
		</mesh>
		<mesh position={[0, 0, 0.011]} rotation={[0, 0, -t * Math.PI * 2]} material={FM.red}>
			<boxGeometry args={[0.003, 0.05, 0.002]} />
		</mesh>
		<mesh position={[0, 0.048, 0]} material={FM.steel}>
			<cylinderGeometry args={[0.008, 0.008, 0.016, 12]} />
		</mesh>
		<mesh position={[0, 0.06, 0]} material={FM.red}>
			<cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
		</mesh>
	</group>
);

/**
 * A wall chalkboard (2.0 × 1.2 m) on a stand, origin on the floor. `lines` are written in chalk; `reveal` (0..n) shows
 * that many lines. `glow` lights the board (for the 3 a.m. scene).
 */
export const Chalkboard: React.FC<{lines: string[]; reveal?: number; glow?: number; colors?: string[]}> = ({lines, reveal = lines.length, glow = 0, colors = []}) => {
	const shown = Math.floor(reveal);
	const tex = useMemo(
		() =>
			linesTex(
				lines.map((t, i) => ({t: i < shown ? t : ' ', size: 150, color: colors[i] ?? '#F4F4EC', weight: 700, font: '"Comic Sans MS", "Chalkboard SE", sans-serif'})),
				{w: 1024, h: 614, bg: '#1F4A36'},
			),
		[lines.join('|'), shown, colors.join('|')],
	);
	const m = useMemo(() => new THREE.MeshStandardMaterial({map: tex, roughness: 0.95, emissive: new THREE.Color('#FFFFFF'), emissiveMap: tex, emissiveIntensity: 0}), [tex]);
	m.emissiveIntensity = 0.05 + glow * 0.9;
	return (
		<group>
			<mesh position={[0, 1.55, 0]} material={FM.wood} castShadow>
				<boxGeometry args={[2.12, 1.32, 0.06]} />
			</mesh>
			<mesh position={[0, 1.55, 0.032]} material={m}>
				<planeGeometry args={[2.0, 1.2]} />
			</mesh>
			<mesh position={[0, 0.9, 0.07]} material={FM.chalkTray}>
				<boxGeometry args={[2.0, 0.04, 0.12]} />
			</mesh>
			{[-0.9, 0.9].map((x) => (
				<mesh key={x} position={[x, 0.45, 0]} material={FM.wood}>
					<boxGeometry args={[0.06, 0.9, 0.06]} />
				</mesh>
			))}
		</group>
	);
};

/** A giant gift box (open top) with a ribbon and a bow, origin on the floor; `lid` 0..1 lifts the lid off to the side. */
export const GiftBox: React.FC<{w?: number; h?: number; lid?: number; color?: string}> = ({w = 0.8, h = 0.95, lid = 1, color}) => {
	const boxM = useMemo(() => (color ? mat(color, 0.55) : FM.box), [color]);
	const t = 0.03;
	return (
		<group>
			{/* four walls + floor so a character can stand inside */}
			<mesh position={[0, h / 2, w / 2 - t / 2]} material={boxM} castShadow receiveShadow>
				<boxGeometry args={[w, h, t]} />
			</mesh>
			<mesh position={[0, h / 2, -w / 2 + t / 2]} material={boxM} castShadow>
				<boxGeometry args={[w, h, t]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * (w / 2 - t / 2), h / 2, 0]} material={boxM} castShadow>
					<boxGeometry args={[t, h, w]} />
				</mesh>
			))}
			{/* ribbon */}
			<mesh position={[0, h / 2, w / 2 + 0.002]} material={FM.ribbon}>
				<boxGeometry args={[0.1, h, 0.01]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * (w / 2 + 0.002), h / 2, 0]} material={FM.ribbon}>
					<boxGeometry args={[0.01, h, 0.1]} />
				</mesh>
			))}
			{/* lid with bow, lifted off and leaning against the side */}
			<group position={[lerpN(0, w * 0.95, lid), lerpN(h + 0.04, 0.45, lid), lerpN(0, 0.1, lid)]} rotation={[0, 0, lerpN(0, -1.25, lid)]}>
				<mesh material={boxM} castShadow>
					<boxGeometry args={[w + 0.06, 0.08, w + 0.06]} />
				</mesh>
				<mesh position={[0, 0.001, 0]} material={FM.ribbon}>
					<boxGeometry args={[0.1, 0.082, w + 0.065]} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.09, 0.1, 0]} rotation={[0, 0, s * 0.6]} material={FM.ribbon} castShadow>
						<torusGeometry args={[0.08, 0.025, 10, 20]} />
					</mesh>
				))}
			</group>
		</group>
	);
};
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

/** A heap of invoices: a white mound core plus scattered paper sheets; `level` 0..1 grows it. */
export const InvoiceHeap: React.FC<{width?: number; depth?: number; maxHeight?: number; level?: number; count?: number; seed?: string}> = ({width = 3, depth = 2, maxHeight = 1.5, level = 1, count = 140, seed = 'ih'}) => {
	const pts = useMemo(
		() =>
			Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}-${i}-${k}`);
				const a = r('a') * Math.PI * 2;
				const d = Math.sqrt(r('d'));
				return {x: Math.cos(a) * d * width * 0.5, z: Math.sin(a) * d * depth * 0.5, d, rot: [-Math.PI / 2 + (r('b') - 0.5) * 1.4, 0, r('y') * 6.28] as [number, number, number], red: r('r') < 0.3};
			}),
		[count, seed, width, depth],
	);
	const h = Math.max(0.01, level * maxHeight);
	return (
		<group>
			<mesh scale={[width * 0.48, h * 0.95, depth * 0.48]} material={FM.paperB} castShadow receiveShadow>
				<sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
			</mesh>
			{pts.map((p, i) => (
				<group key={i} position={[p.x, h * Math.sqrt(Math.max(0, 1 - p.d * p.d)) - 0.02, p.z]} rotation={p.rot}>
					<mesh material={FM.paper} castShadow={i % 5 === 0}>
						<planeGeometry args={[0.21, 0.28]} />
					</mesh>
					<mesh position={[0, 0.05, 0.002]} material={p.red ? FM.red : FM.ink}>
						<planeGeometry args={[0.12, 0.025]} />
					</mesh>
				</group>
			))}
		</group>
	);
};
