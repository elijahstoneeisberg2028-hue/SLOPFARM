/**
 * 3D kit: credit-card chaos for Money Mistakes #6 "You Bought a Mansion on a Credit Card" — giant numbered cards
 * (optionally with googly eyes, so they can glare or go on holiday), heaps of small cards, a filing cabinet bursting
 * with cards, a stuffed room, a garage whose door bulges, a warehouse, and a card reader.
 * Generic only: cards say "CARD #n" with an obviously fake number — no real card brands or banks.
 * Metres, origin on the floor, front = +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {labelTexture} from './materials';

const mat = (c: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35});

export const CARD_COLORS = ['#2F6BFF', '#E63946', '#14B37D', '#7B3FE4', '#F2A007', '#111827', '#FF5FA2', '#0EA5C6'];
const KM = {
	cards: CARD_COLORS.map((c) => mat(c, 0.35, 0.15)),
	white: mat('#FFFFFF', 0.4),
	black: mat('#111111', 0.4),
	steel: mat('#9AA3AD', 0.45, 0.6),
	steelDark: mat('#6B7480', 0.5, 0.6),
	wall: mat('#F1E7D6', 0.9),
	floor: mat('#C9B79C', 0.8),
	brick: mat('#B5523B', 0.85),
	roof: mat('#56616E', 0.7),
	door: mat('#E7E9EC', 0.6, 0.2),
	shed: mat('#9FB4C6', 0.7, 0.3),
	shedDark: mat('#6E8397', 0.7, 0.3),
	gold: mat('#E8B923', 0.3, 0.85),
	screen: new THREE.MeshBasicMaterial({color: new THREE.Color('#7CF29A'), toneMapped: false}),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 3, r));
	return rounded.get(k)!;
};

const faceCache = new Map<string, THREE.CanvasTexture>();
const cardFace = (n: number, color: string) => {
	const key = `${n}|${color}`;
	if (faceCache.has(key)) return faceCache.get(key)!;
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 320;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 512, 320);
	grad.addColorStop(0, color);
	grad.addColorStop(1, new THREE.Color(color).multiplyScalar(0.6).getStyle());
	g.fillStyle = grad;
	g.beginPath();
	g.roundRect(0, 0, 512, 320, 34);
	g.fill();
	// chip
	g.fillStyle = '#E8C25A';
	g.beginPath();
	g.roundRect(46, 112, 82, 62, 12);
	g.fill();
	g.strokeStyle = '#B8902A';
	g.lineWidth = 4;
	g.strokeRect(62, 124, 50, 38);
	// label
	g.fillStyle = '#FFFFFF';
	g.font = '900 64px Arial, sans-serif';
	g.textAlign = 'right';
	g.textBaseline = 'top';
	g.fillText(`CARD #${n}`, 478, 34);
	g.font = '700 34px "Courier New", monospace';
	g.textAlign = 'left';
	g.fillText('0000 0000 0000 0000', 46, 214);
	g.font = '700 24px Arial, sans-serif';
	g.fillText('YOU', 46, 266);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	faceCache.set(key, t);
	return t;
};

/* ------------------------------------------------------------------ giant card */
/**
 * A giant numbered card (0.43 × 0.27 m — about five times real size) standing on its long edge, face +Z, origin at
 * its bottom centre. `eyes` adds googly eyes (`look` = pupil offset −1..1, `glare` = angry brows); `children` sit in
 * "face space" (origin at the card centre, front = +Z) — e.g. sunglasses.
 */
export const NumCard: React.FC<{n: number; scale?: number; eyes?: boolean; look?: [number, number]; glare?: boolean; children?: React.ReactNode}> = ({n, scale = 1, eyes = false, look = [0, 0], glare = false, children}) => {
	const color = CARD_COLORS[(n - 1) % CARD_COLORS.length]!;
	const tex = cardFace(n, color);
	const W = 0.43;
	const H = 0.27;
	return (
		<group scale={scale}>
			<group position={[0, H / 2, 0]}>
				<mesh castShadow geometry={rbox(W, H, 0.012, 0.005)} material={KM.cards[(n - 1) % CARD_COLORS.length]} />
				<mesh position={[0, 0, 0.0065]}>
					<planeGeometry args={[W - 0.004, H - 0.004]} />
					<meshStandardMaterial map={tex} roughness={0.35} metalness={0.15} envMapIntensity={0.5} />
				</mesh>
				{eyes
					? [-1, 1].map((s) => (
							<group key={s} position={[s * 0.07 + 0.06, 0.035, 0.01]}>
								<mesh material={KM.white} scale={[1, 1, 0.5]}>
									<sphereGeometry args={[0.04, 16, 12]} />
								</mesh>
								<mesh position={[look[0] * 0.016, look[1] * 0.016, 0.018]} material={KM.black}>
									<sphereGeometry args={[0.018, 12, 10]} />
								</mesh>
								{glare ? (
									<mesh position={[0, 0.048, 0.02]} rotation={[0, 0, s * -0.45]} material={KM.black}>
										<boxGeometry args={[0.07, 0.012, 0.01]} />
									</mesh>
								) : null}
							</group>
						))
					: null}
				<group position={[0.06, 0.035, 0.01]}>{children}</group>
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------ heaps */
/** A tiling texture of jumbled cards, for the solid core of a heap (so it reads as packed cards, not a blob). */
let jumbleTex: THREE.CanvasTexture | null = null;
const jumble = () => {
	if (jumbleTex) return jumbleTex;
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 512;
	const g = c.getContext('2d')!;
	g.fillStyle = '#2A2F3A';
	g.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 260; i++) {
		const r = (k: string) => random(`jumble-${i}-${k}`);
		g.save();
		g.translate(r('x') * 512, r('y') * 512);
		g.rotate(r('a') * Math.PI);
		g.fillStyle = CARD_COLORS[Math.floor(r('m') * CARD_COLORS.length)]!;
		g.fillRect(-34, -21, 68, 42);
		g.fillStyle = '#E8C25A';
		g.fillRect(-24, -6, 12, 9);
		g.restore();
	}
	jumbleTex = new THREE.CanvasTexture(c);
	jumbleTex.colorSpace = THREE.SRGBColorSpace;
	jumbleTex.wrapS = jumbleTex.wrapT = THREE.RepeatWrapping;
	jumbleTex.repeat.set(3, 3);
	return jumbleTex;
};
const coreMat = () => new THREE.MeshStandardMaterial({map: jumble(), roughness: 0.6});
let coreM: THREE.MeshStandardMaterial | null = null;

const smallCardGeo = new THREE.BoxGeometry(0.17, 0.006, 0.107);
/**
 * A heap of small cards filling a box footprint (width × depth) up to `level × maxHeight`; a few tumble down the front.
 * Shape is a soft mound; `flat` > 0 squares it off (for filling rooms to the ceiling).
 */
export const CardHeap: React.FC<{width?: number; depth?: number; maxHeight?: number; level?: number; count?: number; seed?: string; frame?: number; flat?: number; tumble?: boolean}> = ({width = 2, depth = 1.5, maxHeight = 1, level = 1, count = 220, seed = 'heap', frame = 0, flat = 0, tumble = true}) => {
	const pts = useMemo(
		() =>
			Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}-${i}-${k}`);
				return {x: (r('x') - 0.5) * width, z: (r('z') - 0.5) * depth, u: r('u'), a: r('a') * 6.28, b: (r('b') - 0.5) * 1.6, c: (r('c') - 0.5) * 1.2, m: Math.floor(r('m') * CARD_COLORS.length)};
			}),
		[count, seed, width, depth],
	);
	const h = Math.max(0.01, level * maxHeight);
	const mound = (x: number, z: number) => {
		const d = Math.max(Math.abs(x) / (width / 2), Math.abs(z) / (depth / 2));
		const dome = Math.max(0, 1 - d * d);
		return h * (flat + (1 - flat) * dome);
	};
	return (
		<group>
			{/* solid core so the heap never looks hollow */}
			<mesh position={[0, h * 0.45 * (flat ? 1 : 0.6), 0]} scale={[width * (flat ? 0.98 : 0.62), h * 0.9 * (flat ? 1 : 0.6), depth * (flat ? 0.98 : 0.62)]} material={(coreM ??= coreMat())}>
				{flat ? <boxGeometry args={[1, 1, 1]} /> : <sphereGeometry args={[0.5, 16, 12]} />}
			</mesh>
			{pts.map((p, i) => {
				const top = mound(p.x, p.z);
				const y = top * (0.55 + 0.45 * p.u);
				return <mesh key={i} geometry={smallCardGeo} material={KM.cards[p.m]} position={[p.x, y, p.z]} rotation={[p.b, p.a, p.c]} castShadow={i % 3 === 0} />;
			})}
			{tumble && level > 0.05
				? Array.from({length: 8}, (_, i) => {
						const t = (frame * 0.035 + i / 8) % 1;
						const x = (random(`${seed}t${i}`) - 0.5) * width * 0.8;
						return <mesh key={`t${i}`} geometry={smallCardGeo} material={KM.cards[i % CARD_COLORS.length]} position={[x, h * (1 - t) + 0.02, depth / 2 * (0.3 + 0.9 * t)]} rotation={[frame * 0.25 + i, i, frame * 0.1]} />;
					})
				: null}
		</group>
	);
};

/* ------------------------------------------------------------------ filing cabinet */
/** A four-drawer steel filing cabinet (0.55 × 1.35 × 0.6). `burst` 0..1 pops the drawers open and cards spill out. */
export const FilingCabinet: React.FC<{burst?: number; frame?: number; label?: string}> = ({burst = 0, frame = 0, label = 'CARDS'}) => {
	const tag = useMemo(() => labelTexture(label, {fg: '#111', bg: '#FFFFFF', face: 'sans', weight: 900, w: 256, h: 80, size: 54}), [label]);
	return (
		<group>
			<mesh position={[0, 0.675, 0]} castShadow receiveShadow geometry={rbox(0.55, 1.35, 0.6, 0.02)} material={KM.steel} />
			{[0, 1, 2, 3].map((i) => {
				const out = burst * (0.12 + 0.1 * random(`fc${i}`)) + burst * Math.sin(frame * 0.9 + i) * 0.015;
				const y = 0.2 + i * 0.32;
				return (
					<group key={i} position={[0, y, 0.3 + out]}>
						<mesh castShadow geometry={rbox(0.5, 0.29, 0.04, 0.01)} material={KM.steelDark} />
						<mesh position={[0, 0.06, 0.03]} material={KM.gold}>
							<boxGeometry args={[0.16, 0.025, 0.02]} />
						</mesh>
						{i === 3 ? (
							<mesh position={[0, -0.04, 0.022]}>
								<planeGeometry args={[0.2, 0.0625]} />
								<meshStandardMaterial map={tag} />
							</mesh>
						) : null}
						{burst > 0.05 ? (
							<group position={[0, 0.12, -0.12]}>
								<CardHeap width={0.44} depth={0.22} maxHeight={0.16 * burst} count={18} seed={`fcd${i}`} frame={frame} tumble={i === 0} />
							</group>
						) : null}
					</group>
				);
			})}
		</group>
	);
};

/* ------------------------------------------------------------------ room + garage + warehouse */
/** An open-front room (back + side walls, floor, no ceiling) packed with cards up to `fill` of its height. */
export const CardRoom: React.FC<{width?: number; depth?: number; height?: number; fill?: number; frame?: number; sign?: string}> = ({width = 4, depth = 3, height = 2.6, fill = 0.5, frame = 0, sign}) => {
	const st = useMemo(() => (sign ? labelTexture(sign, {fg: '#111', bg: '#FFD400', face: 'sans', weight: 900, w: 512, h: 112, size: 76, border: '#111'}) : null), [sign]);
	return (
		<group>
			<mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={KM.floor}>
				<planeGeometry args={[width, depth]} />
			</mesh>
			<mesh position={[0, height / 2, -depth / 2]} receiveShadow material={KM.wall}>
				<boxGeometry args={[width, height, 0.1]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[(s * width) / 2, height / 2, 0]} receiveShadow material={KM.wall}>
					<boxGeometry args={[0.1, height, depth]} />
				</mesh>
			))}
			{st ? (
				<mesh position={[0, height - 0.35, -depth / 2 + 0.06]}>
					<planeGeometry args={[1.6, 0.35]} />
					<meshStandardMaterial map={st} />
				</mesh>
			) : null}
			<CardHeap width={width - 0.2} depth={depth - 0.2} maxHeight={height} level={fill} flat={0.55} count={260} seed="room" frame={frame} />
		</group>
	);
};

/** A brick garage (3.4 wide). The roll-up door bulges outward with `bulge` 0..1 and cards squeeze out under it. */
export const CardGarage: React.FC<{bulge?: number; frame?: number}> = ({bulge = 0, frame = 0}) => {
	const W = 3.4;
	const H = 2.6;
	const D = 4;
	const wob = bulge * (1 + 0.06 * Math.sin(frame * 0.8));
	return (
		<group>
			<mesh position={[0, H / 2, -D / 2]} castShadow receiveShadow material={KM.brick}>
				<boxGeometry args={[W, H, D]} />
			</mesh>
			<mesh position={[0, H + 0.25, -D / 2]} rotation={[0, 0, 0]} castShadow material={KM.roof}>
				<boxGeometry args={[W + 0.3, 0.5, D + 0.3]} />
			</mesh>
			{/* door: a stack of slats that bow outward in the middle */}
			{Array.from({length: 8}, (_, i) => {
				const y = 0.18 + i * 0.27;
				const mid = Math.sin(((i + 0.5) / 8) * Math.PI);
				return (
					<mesh key={i} position={[0, y, 0.02 + wob * 0.45 * mid]} scale={[1, 1, 1 + wob * 2 * mid]} castShadow material={KM.door}>
						<boxGeometry args={[W - 0.5, 0.25, 0.05]} />
					</mesh>
				);
			})}
			{bulge > 0.1 ? (
				<group position={[0, 0, 0.7]}>
					<CardHeap width={W - 0.4} depth={1.2} maxHeight={0.45 * bulge} count={90} seed="garage" frame={frame} />
				</group>
			) : null}
		</group>
	);
};

/** A big open-front warehouse shed (10 × 6 × 8) filling with cards to `fill`; a sign over the opening. */
export const CardWarehouse: React.FC<{fill?: number; frame?: number}> = ({fill = 0.3, frame = 0}) => {
	const W = 10;
	const H = 6;
	const D = 8;
	const sign = useMemo(() => labelTexture('WAREHOUSE', {fg: '#111', bg: '#FFFFFF', face: 'sans', weight: 900, w: 1024, h: 160, size: 120, border: '#111'}), []);
	return (
		<group>
			<mesh position={[0, 0.01, -D / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={KM.floor}>
				<planeGeometry args={[W, D]} />
			</mesh>
			<mesh position={[0, H / 2, -D]} receiveShadow material={KM.shed}>
				<boxGeometry args={[W, H, 0.2]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[(s * W) / 2, H / 2, -D / 2]} castShadow receiveShadow material={KM.shed}>
					<boxGeometry args={[0.2, H, D]} />
				</mesh>
			))}
			<mesh position={[0, H + 0.15, -D / 2]} castShadow material={KM.shedDark}>
				<boxGeometry args={[W + 0.4, 0.3, D + 0.4]} />
			</mesh>
			<mesh position={[0, H - 0.5, 0.05]} material={KM.shedDark}>
				<boxGeometry args={[W, 1.0, 0.2]} />
			</mesh>
			<mesh position={[0, H - 0.5, 0.16]}>
				<planeGeometry args={[4.4, 0.69]} />
				<meshStandardMaterial map={sign} />
			</mesh>
			<group position={[0, 0, -D / 2 + 0.1]}>
				<CardHeap width={W - 0.5} depth={D - 0.4} maxHeight={H - 1.0} level={fill} flat={0.6} count={420} seed="wh" frame={frame} />
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------ card reader */
/** A countertop card reader on a little stand (1.05 m tall) with a green "APPROVED" screen when `approved`. */
export const CardReader: React.FC<{approved?: boolean}> = ({approved = false}) => {
	const ok = useMemo(() => labelTexture('APPROVED', {fg: '#0B3D1A', bg: '#7CF29A', face: 'sans', weight: 900, w: 256, h: 96, size: 56}), []);
	return (
		<group>
			<mesh position={[0, 0.5, 0]} castShadow material={KM.steelDark}>
				<cylinderGeometry args={[0.04, 0.05, 1.0, 12]} />
			</mesh>
			<mesh position={[0, 0.02, 0]} material={KM.steelDark}>
				<cylinderGeometry args={[0.2, 0.22, 0.04, 20]} />
			</mesh>
			<group position={[0, 1.06, 0]} rotation={[-0.5, 0, 0]}>
				<mesh castShadow geometry={rbox(0.22, 0.32, 0.07, 0.02)} material={KM.black} />
				<mesh position={[0, 0.07, 0.036]}>
					<planeGeometry args={[0.17, 0.1]} />
					{approved ? <meshBasicMaterial map={ok} toneMapped={false} /> : <meshBasicMaterial color="#2A3340" />}
				</mesh>
				{[0, 1, 2].map((r) =>
					[0, 1, 2].map((cc) => (
						<mesh key={`${r}${cc}`} position={[-0.05 + cc * 0.05, -0.03 - r * 0.035, 0.037]} material={KM.steel}>
							<boxGeometry args={[0.035, 0.022, 0.006]} />
						</mesh>
					)),
				)}
			</group>
		</group>
	);
};
