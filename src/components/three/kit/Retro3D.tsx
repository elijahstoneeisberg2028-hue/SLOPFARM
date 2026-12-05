/**
 * 3D kit: silly props for Money Mistakes #3 "Broke in 2010" — a washing-machine time machine (with a
 * steering wheel), lightning, a cardboard lemonade stand / "startup", a street price board and a laptop.
 * Generic objects only (no real brands). Metres, origin on the floor, front = +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {MAT, lerp, type Vec3} from './materials';

const mat = (c: string, roughness = 0.5, metalness = 0, emissive?: string, ei = 1.4) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const XM = {
	white: mat('#F4F4F0', 0.35),
	chrome: mat('#D5D8DC', 0.2, 0.9),
	dark: mat('#23272E', 0.6),
	glass: new THREE.MeshStandardMaterial({color: new THREE.Color('#5B8FB9'), roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55}),
	swirl: mat('#8FE9FF', 0.3, 0, '#5FD6FF', 2.2),
	bolt: mat('#FFF27A', 0.3, 0, '#FFE600', 3),
	smoke: new THREE.MeshStandardMaterial({color: new THREE.Color('#C9CCD1'), roughness: 1, transparent: true, opacity: 0.8}),
	cardboard: mat('#C9A26B', 0.95),
	cardboardDark: mat('#A98652', 0.95),
	lemon: mat('#FFE04A', 0.45),
	lemonade: new THREE.MeshStandardMaterial({color: new THREE.Color('#FFE97A'), roughness: 0.2, transparent: true, opacity: 0.85}),
	cup: mat('#FFFFFF', 0.5),
	stripeR: mat('#FF5A5F', 0.6),
	stripeW: mat('#FFF8EC', 0.6),
	led: mat('#FF3B30', 0.4, 0, '#FF2A1F', 2),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 4, r));
	return rounded.get(k)!;
};

/** Canvas text texture with several lines (marker-pen look on cardboard by default). */
const signTex = (lines: string[], opts: {bg?: string; fg?: string; w?: number; h?: number; font?: string; colors?: string[]} = {}) => {
	const {bg = '#E8C891', fg = '#1A1A1A', w = 768, h = 384, font = '900 {s}px "Comic Sans MS", "Chalkboard SE", sans-serif', colors} = opts;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d')!;
	if (bg !== 'transparent') {
		g.fillStyle = bg;
		g.fillRect(0, 0, w, h);
	}
	const n = lines.length;
	const size = Math.min(h / (n * 1.15), (w * 1.6) / Math.max(...lines.map((l) => l.length)) );
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	lines.forEach((l, i) => {
		g.fillStyle = colors?.[i] ?? fg;
		g.font = font.replace('{s}', String(Math.round(size)));
		g.fillText(l, w / 2, (h / n) * (i + 0.5) + size * 0.05);
	});
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
};

/* ------------------------------------------------------------------ lightning */
/** A jagged lightning bolt from `from` down to `to` (seeded wobble that changes every few frames). */
export const Lightning: React.FC<{from: Vec3; to: Vec3; frame?: number; seed?: string; width?: number}> = ({from, to, frame = 0, seed = 'bolt', width = 0.05}) => {
	const k = Math.floor(frame / 2);
	const pts: Vec3[] = [];
	const n = 7;
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const j = i === 0 || i === n ? 0 : 1;
		pts.push([lerp(from[0], to[0], t) + j * (random(`${seed}x${i}${k}`) - 0.5) * 0.6, lerp(from[1], to[1], t), lerp(from[2], to[2], t) + j * (random(`${seed}z${i}${k}`) - 0.5) * 0.3]);
	}
	return (
		<group>
			{pts.slice(1).map((b, i) => {
				const a = pts[i]!;
				const A = new THREE.Vector3(...a);
				const B = new THREE.Vector3(...b);
				const d = B.clone().sub(A);
				const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
				return (
					<mesh key={i} position={A.add(B).multiplyScalar(0.5)} quaternion={q} material={XM.bolt}>
						<boxGeometry args={[width, d.length(), width]} />
					</mesh>
				);
			})}
		</group>
	);
};

/* ------------------------------------------------------------------ time machine */
export type TimeMachineProps = {
	/** 0..1 the drum swirl glowing + spinning. */
	active?: number;
	/** 0..1 exhaust smoke. */
	smoke?: number;
	/** Door swung open (0..1). */
	open?: number;
	frame?: number;
	year?: string;
	/** Extra wobble (radians) for a crash landing. */
	wobble?: number;
	/** A lone striped sock tumbling in the drum (it IS a washing machine). */
	sock?: boolean;
};

/** A front-loading washing machine with a steering wheel, a year display and an exhaust pipe (~1.1 m). */
export const TimeMachine: React.FC<TimeMachineProps> = ({active = 0, smoke = 0, open = 0, frame = 0, year = '2010', wobble = 0, sock = false}) => {
	const yearTex = useMemo(() => signTex([year], {bg: '#120808', fg: '#FF3B30', w: 256, h: 112, font: '900 {s}px "Courier New", monospace'}), [year]);
	const labelTex = useMemo(() => signTex(['TIME WASH 3000'], {bg: 'transparent', fg: '#5A6270', w: 512, h: 64, font: '800 {s}px sans-serif'}), []);
	const swirlSpin = frame * 0.5 * active;
	return (
		<group rotation={[wobble * 0.6, 0, wobble]}>
			<mesh position={[0, 0.55, 0]} castShadow receiveShadow geometry={rbox(0.9, 1.05, 0.82, 0.07)} material={XM.white} />
			{/* control strip */}
			<mesh position={[0, 0.99, 0.33]} rotation={[-0.25, 0, 0]} material={XM.dark}>
				<boxGeometry args={[0.86, 0.12, 0.12]} />
			</mesh>
			<mesh position={[0.22, 1.0, 0.405]} rotation={[-0.25, 0, 0]}>
				<planeGeometry args={[0.28, 0.12]} />
				<meshBasicMaterial map={yearTex} toneMapped={false} />
			</mesh>
			{[-0.3, -0.16].map((x) => (
				<mesh key={x} position={[x, 1.0, 0.4]} rotation={[Math.PI / 2 - 0.25, frame * 0.3 * active + x * 10, 0]} material={XM.chrome}>
					<cylinderGeometry args={[0.04, 0.04, 0.04, 14]} />
				</mesh>
			))}
			<mesh position={[0, 0.9, 0.416]}>
				<planeGeometry args={[0.6, 0.075]} />
				<meshBasicMaterial map={labelTex} transparent toneMapped={false} />
			</mesh>
			{/* porthole door */}
			<group position={[-0.31, 0.5, 0.42]} rotation={[0, -open * 1.6, 0]}>
				<group position={[0.31, 0, 0]}>
					<mesh rotation={[Math.PI / 2, 0, 0]} material={XM.chrome} castShadow>
						<torusGeometry args={[0.27, 0.045, 12, 36]} />
					</mesh>
					<mesh position={[0, 0, 0.005]} material={XM.glass}>
						<circleGeometry args={[0.25, 32]} />
					</mesh>
				</group>
			</group>
			{/* drum: dark window + glowing swirl */}
			<mesh position={[0, 0.5, 0.413]} material={XM.dark}>
				<circleGeometry args={[0.25, 32]} />
			</mesh>
			<group position={[0, 0.5, 0.42]} rotation={[0, 0, swirlSpin]}>
				{[0, 1, 2].map((i) => (
					<mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} scale={active} material={XM.swirl}>
						<torusGeometry args={[0.12 + i * 0.035, 0.016, 6, 24, Math.PI * 1.2]} />
					</mesh>
				))}
			</group>
			{sock ? (
				<group position={[0, 0.5, 0.45]} rotation={[0, 0, -frame * 0.35]}>
					<group position={[0.12, 0, 0]} rotation={[0.3, 0.4, frame * 0.2]}>
						<mesh material={XM.stripeW}>
							<boxGeometry args={[0.05, 0.14, 0.05]} />
						</mesh>
						<mesh position={[0, 0.04, 0]} material={XM.stripeR}>
							<boxGeometry args={[0.055, 0.03, 0.055]} />
						</mesh>
						<mesh position={[0.035, -0.075, 0]} material={XM.stripeW}>
							<boxGeometry args={[0.09, 0.045, 0.05]} />
						</mesh>
					</group>
				</group>
			) : null}
			{active > 0 ? <pointLight position={[0, 0.5, 0.8]} intensity={2 * active} distance={3} color="#7FE3FF" /> : null}
			{/* steering wheel on a column */}
			<mesh position={[0, 1.18, 0.2]} rotation={[0.5, 0, 0]} material={XM.dark}>
				<cylinderGeometry args={[0.025, 0.025, 0.32, 10]} />
			</mesh>
			<group position={[0, 1.33, 0.28]} rotation={[-0.9, 0, Math.sin(frame * 0.4) * 0.5 * active]}>
				<mesh material={XM.dark} castShadow>
					<torusGeometry args={[0.17, 0.025, 10, 28]} />
				</mesh>
				{[0, 2.1, 4.2].map((r) => (
					<mesh key={r} rotation={[0, 0, r]} position={[0, 0, 0]} material={XM.dark}>
						<boxGeometry args={[0.02, 0.17, 0.02]} />
					</mesh>
				))}
			</group>
			{/* exhaust */}
			<mesh position={[0.32, 0.35, -0.48]} rotation={[Math.PI / 2 + 0.4, 0, 0]} material={XM.chrome}>
				<cylinderGeometry args={[0.05, 0.06, 0.25, 12]} />
			</mesh>
			{smoke > 0
				? Array.from({length: 6}, (_, i) => {
						const t = ((frame * 0.04 + i / 6) % 1);
						return (
							<mesh key={i} position={[0.32 + Math.sin(i * 2.3) * 0.15 * t, 0.4 + t * 1.4, -0.55 - t * 0.5]} scale={(0.12 + t * 0.35) * smoke} material={XM.smoke}>
								<sphereGeometry args={[1, 12, 10]} />
							</mesh>
						);
					})
				: null}
			{/* feet */}
			{[-0.36, 0.36].map((x) => [-0.32, 0.32].map((z) => <mesh key={`${x}${z}`} position={[x, 0.02, z]} material={XM.dark}><cylinderGeometry args={[0.04, 0.04, 0.04, 10]} /></mesh>))}
		</group>
	);
};

/* ------------------------------------------------------------------ lemonade stand */
export type LemonadeStandProps = {
	/** Front sign lines (marker on cardboard). */
	sign?: string[];
	/** Colours per sign line (optional). */
	signColors?: string[];
	/** 0..1 pop-in scale. */
	build?: number;
	frame?: number;
	/** Number of full cups on the counter. */
	cups?: number;
	/** Optional header board on top of the canopy (lines + colours). */
	topSign?: string[];
	topSignColors?: string[];
};

/** A wobbly cardboard lemonade stand with a striped canopy, a pitcher, cups and lemons (~2 m tall). */
export const LemonadeStand: React.FC<LemonadeStandProps> = ({sign = ['LEMONADE', '$2'], signColors, build = 1, frame = 0, cups = 3, topSign, topSignColors}) => {
	const tex = useMemo(() => signTex(sign, {colors: signColors}), [sign.join('|'), (signColors ?? []).join('|')]);
	const topTex = useMemo(() => (topSign ? signTex(topSign, {colors: topSignColors, bg: '#FFF3C4', w: 1024, h: 330}) : null), [(topSign ?? []).join('|'), (topSignColors ?? []).join('|')]);
	const wob = Math.sin(frame * 0.17) * 0.015;
	const s = Math.max(0.001, build);
	return (
		<group scale={[s, s, s]} rotation={[0, 0, wob]}>
			{/* counter box */}
			<mesh position={[0, 0.5, 0]} castShadow receiveShadow material={XM.cardboard}>
				<boxGeometry args={[1.7, 1.0, 0.6]} />
			</mesh>
			<mesh position={[0, 1.02, 0.02]} castShadow material={XM.cardboardDark}>
				<boxGeometry args={[1.85, 0.05, 0.72]} />
			</mesh>
			<mesh position={[0, 0.52, 0.302]} rotation={[0, 0, -0.02]}>
				<planeGeometry args={[1.5, 0.75]} />
				<meshBasicMaterial map={tex} toneMapped={false} />
			</mesh>
			{/* posts + striped canopy */}
			{[-0.82, 0.82].map((x) => (
				<mesh key={x} position={[x, 1.45, -0.22]} castShadow material={MAT.wood}>
					<boxGeometry args={[0.06, 0.9, 0.06]} />
				</mesh>
			))}
			{Array.from({length: 7}, (_, i) => (
				<mesh key={i} position={[-0.81 + i * 0.27, 1.93, 0.0]} rotation={[0.35, 0, 0]} castShadow material={i % 2 ? XM.stripeW : XM.stripeR}>
					<boxGeometry args={[0.27, 0.03, 0.75]} />
				</mesh>
			))}
			{topTex ? (
				<group position={[0, 2.42, 0.12]} rotation={[0, 0, -wob * 2]}>
					{[-0.6, 0.6].map((x) => (
						<mesh key={x} position={[x, -0.3, -0.03]} material={MAT.wood}>
							<boxGeometry args={[0.05, 0.3, 0.04]} />
						</mesh>
					))}
					<mesh position={[0, 0, -0.03]} castShadow material={MAT.wood}>
						<boxGeometry args={[1.82, 0.62, 0.05]} />
					</mesh>
					<mesh position={[0, 0, 0.0]}>
						<planeGeometry args={[1.72, 0.54]} />
						<meshBasicMaterial map={topTex} toneMapped={false} />
					</mesh>
				</group>
			) : null}
			{/* pitcher */}
			<group position={[-0.45, 1.05, 0.05]}>
				<mesh position={[0, 0.16, 0]} material={XM.lemonade}>
					<cylinderGeometry args={[0.1, 0.12, 0.3, 18]} />
				</mesh>
				<mesh position={[0.13, 0.18, 0]} rotation={[0, 0, Math.PI / 2]} material={XM.cup}>
					<torusGeometry args={[0.06, 0.015, 8, 16, Math.PI]} />
				</mesh>
			</group>
			{/* cups */}
			{Array.from({length: cups}, (_, i) => (
				<group key={i} position={[-0.1 + i * 0.16, 1.05, 0.12]}>
					<mesh position={[0, 0.07, 0]} material={XM.cup} castShadow>
						<cylinderGeometry args={[0.05, 0.04, 0.14, 14]} />
					</mesh>
					<mesh position={[0, 0.12, 0]} material={XM.lemon}>
						<cylinderGeometry args={[0.046, 0.046, 0.01, 14]} />
					</mesh>
				</group>
			))}
			{/* lemons */}
			{[
				[0.55, 0.05],
				[0.66, 0.12],
				[0.6, -0.05],
				[0.72, 0.0],
			].map(([x, z], i) => (
				<mesh key={i} position={[x!, 1.1, z!]} scale={[1.25, 1, 1]} rotation={[0, i, 0]} castShadow material={XM.lemon}>
					<sphereGeometry args={[0.06, 14, 10]} />
				</mesh>
			))}
		</group>
	);
};

/* ------------------------------------------------------------------ price board */
/** A street price board on a pole, e.g. "BITCOIN" / "8¢". */
export const PriceBoard: React.FC<{lines?: string[]; colors?: string[]; frame?: number}> = ({lines = ['BITCOIN', '8¢'], colors = ['#FFFFFF', '#FFD400']}) => {
	const tex = useMemo(() => signTex(lines, {bg: '#1E2430', colors, w: 768, h: 512, font: '900 {s}px sans-serif'}), [lines.join('|'), colors.join('|')]);
	return (
		<group>
			<mesh position={[0, 1.1, -0.05]} castShadow material={MAT.graphite}>
				<boxGeometry args={[0.1, 2.2, 0.1]} />
			</mesh>
			<mesh position={[0, 2.35, 0]} castShadow material={XM.dark}>
				<boxGeometry args={[1.7, 1.15, 0.1]} />
			</mesh>
			<mesh position={[0, 2.35, 0.052]}>
				<planeGeometry args={[1.6, 1.05]} />
				<meshBasicMaterial map={tex} toneMapped={false} />
			</mesh>
		</group>
	);
};

/* ------------------------------------------------------------------ laptop */
/** An open laptop held in the hands or set on a counter (base on the XZ plane, screen facing +Z). */
export const Laptop: React.FC<{screen?: string[]; open?: number}> = ({screen = ['₿'], open = 1}) => {
	const tex = useMemo(() => signTex(screen, {bg: '#0E1A2A', fg: '#FFB020', w: 384, h: 256, font: '900 {s}px sans-serif'}), [screen.join('|')]);
	return (
		<group>
			<mesh position={[0, 0.008, 0]} castShadow material={XM.chrome}>
				<boxGeometry args={[0.34, 0.016, 0.24]} />
			</mesh>
			<group position={[0, 0.016, -0.12]} rotation={[-lerp(0, 1.85, open) + Math.PI / 2 - 0.25, 0, 0]}>
				<mesh position={[0, 0.115, -0.006]} castShadow material={XM.chrome}>
					<boxGeometry args={[0.34, 0.23, 0.012]} />
				</mesh>
				<mesh position={[0, 0.115, 0.001]}>
					<planeGeometry args={[0.31, 0.2]} />
					<meshBasicMaterial map={tex} toneMapped={false} />
				</mesh>
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------ empty pockets */
const MOTH = {body: mat('#8A7A66', 0.9), wing: new THREE.MeshStandardMaterial({color: new THREE.Color('#CDBFA8'), roughness: 0.9, side: THREE.DoubleSide})};

/** A dusty little moth with flapping wings (the classic "empty wallet" gag). Faces +Z. */
export const Moth: React.FC<{frame?: number; scale?: number}> = ({frame = 0, scale = 1}) => {
	const flap = Math.sin(frame * 1.9) * 0.9;
	return (
		<group scale={scale}>
			<mesh material={MOTH.body} scale={[0.5, 0.5, 1.4]}>
				<sphereGeometry args={[0.03, 10, 8]} />
			</mesh>
			{[-1, 1].map((s) => (
				<group key={s} rotation={[0, 0, s * flap]}>
					<mesh position={[s * 0.06, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={MOTH.wing}>
						<circleGeometry args={[0.06, 12]} />
					</mesh>
				</group>
			))}
		</group>
	);
};

/** Trouser pockets pulled inside-out: two white flaps at hip height (place at the character's position). */
export const EmptyPockets: React.FC<{out?: number}> = ({out = 1}) => (
	<group>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.2, 0.86 - 0.07 * out, 0.06]} rotation={[0, 0, s * 0.25]} scale={[1, Math.max(0.01, out), 1]} castShadow material={XM.cup}>
				<boxGeometry args={[0.1, 0.14, 0.05]} />
			</mesh>
		))}
	</group>
);

/** A puff of cartoon smoke (outfit change, crash landing). `t` 0..1 grows then fades. */
export const Puff: React.FC<{t: number; size?: number; seed?: string}> = ({t, size = 1, seed = 'puff'}) => {
	if (t <= 0 || t >= 1) return null;
	const grow = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5);
	const fade = 1 - Math.max(0, (t - 0.55) / 0.45);
	return (
		<group scale={size * grow * fade}>
			{Array.from({length: 9}, (_, i) => {
				const a = (i / 9) * Math.PI * 2 + random(`${seed}${i}`) * 0.5;
				const r = 0.35 + random(`${seed}r${i}`) * 0.2;
				return (
					<mesh key={i} position={[Math.cos(a) * r, 0.4 + Math.sin(a) * r * 0.9, random(`${seed}z${i}`) * 0.2]} material={XM.smoke} scale={0.25 + random(`${seed}s${i}`) * 0.15}>
						<sphereGeometry args={[1, 12, 10]} />
					</mesh>
				);
			})}
		</group>
	);
};
