/**
 * 3D kit: props for Money Mistakes #11 "Santa Under Oath". Head props for the Character rig (Santa hat + beard,
 * bunny ears, elf hat), a candlelit date set (table, candle, napkin with a sleigh sketch, a carrot), stone island
 * heads, sleighs (classic red or egg-painted), a North Pole workshop that can burn, flames, fireballs, a flaming candy
 * cane, a reindeer, the naughty list scroll and a hearing room (witness desk, mic, dais, camera flashes).
 * Generic only (no real people, brands or places beyond folklore). Metres, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {labelTexture} from './materials';
import {font} from '../../../design/tokens';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const SM = {
	red: mat('#D71F26', 0.55),
	white: mat('#FFFFFF', 0.9),
	fur: mat('#F6F4EE', 0.95),
	pink: mat('#F7A6C4', 0.7),
	bunny: mat('#F2EEE8', 0.85),
	elfGreen: mat('#1E9E4A', 0.6),
	bell: mat('#F5C542', 0.3, 0.8),
	cloth: mat('#FBF7EE', 0.9),
	wood: mat('#6B3F22', 0.7),
	woodDark: mat('#3C2414', 0.7),
	wall: mat('#5A1E22', 0.8),
	wallPanel: mat('#4A3020', 0.75),
	gold: mat('#D9A93A', 0.35, 0.8),
	glass: mat('#D8EEF7', 0.1, 0.2),
	wine: mat('#6B0E1E', 0.2),
	candle: mat('#F4ECD6', 0.6),
	flame: mat('#FFB43A', 0.4, 0, '#FF8A00', 2.4),
	flameCore: mat('#FFF3B0', 0.4, 0, '#FFE37A', 3),
	fire: mat('#FF6A1A', 0.5, 0, '#FF4A00', 2.2),
	carrot: mat('#F07D19', 0.6),
	leaf: mat('#3E9B3A', 0.7),
	plate: mat('#FFFFFF', 0.35),
	stone: mat('#8A8177', 0.95),
	stoneDark: mat('#6E665D', 0.95),
	grass: mat('#5FA548', 0.95),
	runner: mat('#C9A227', 0.35, 0.8),
	snowRoof: mat('#FFFFFF', 0.8),
	brickRed: mat('#A8282A', 0.8),
	charred: mat('#2A2523', 0.95),
	window: mat('#FFD27A', 0.4, 0, '#FFB84A', 1.2),
	windowDark: mat('#1B1D22', 0.4),
	deer: mat('#8A5A35', 0.8),
	deerDark: mat('#5C3A20', 0.8),
	antler: mat('#E8DCC0', 0.7),
	nose: mat('#FF2020', 0.3, 0, '#FF0000', 1.2),
	ink: mat('#111111', 0.4),
	mic: mat('#2A2A2E', 0.4, 0.6),
	camera: mat('#1A1A1D', 0.5, 0.3),
	smoke: mat('#3A3634', 1),
	paper: mat('#FFF8E6', 0.9),
};

/* ───────────────────────── head props (head group: origin at head centre, face +Z, radius ≈ 0.145) ───────────────────────── */

/** Santa: red hat with fur brim + pompom, big white beard and moustache. */
export const SantaHead: React.FC<{hat?: boolean}> = ({hat = true}) => (
	<group>
		{hat ? (
			<group position={[0, 0.1, -0.01]} rotation={[-0.15, 0, 0.12]}>
				<mesh position={[0, 0.13, 0]} rotation={[-0.25, 0, -0.35]} material={SM.red} castShadow>
					<coneGeometry args={[0.15, 0.32, 20]} />
				</mesh>
				<mesh position={[0.055, 0.28, -0.04]} material={SM.fur} castShadow>
					<sphereGeometry args={[0.045, 14, 10]} />
				</mesh>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={SM.fur} castShadow>
					<torusGeometry args={[0.15, 0.035, 10, 24]} />
				</mesh>
			</group>
		) : null}
		{/* beard */}
		<mesh position={[0, -0.1, 0.075]} scale={[1.05, 1.15, 0.75]} material={SM.fur} castShadow>
			<sphereGeometry args={[0.12, 20, 16]} />
		</mesh>
		<mesh position={[0, -0.2, 0.08]} scale={[0.8, 0.9, 0.6]} material={SM.fur} castShadow>
			<sphereGeometry args={[0.1, 16, 12]} />
		</mesh>
		{/* moustache */}
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.045, -0.035, 0.138]} rotation={[0, 0, s * 0.35]} scale={[1.4, 0.6, 0.7]} material={SM.fur}>
				<sphereGeometry args={[0.035, 12, 10]} />
			</mesh>
		))}
		{/* eyebrows */}
		{[-1, 1].map((s) => (
			<mesh key={`b${s}`} position={[s * 0.05, 0.075, 0.13]} scale={[1.6, 0.5, 0.6]} material={SM.fur}>
				<sphereGeometry args={[0.018, 10, 8]} />
			</mesh>
		))}
	</group>
);

/** Bunny ears that spring up (up 0 = folded flat behind the head, 1 = upright, with a wobble). */
export const BunnyEars: React.FC<{up: number; frame?: number}> = ({up, frame = 0}) => {
	if (up <= 0.01) return null;
	const wob = up >= 1 ? Math.sin(frame * 0.35) * 0.06 : 0;
	return (
		<group position={[0, 0.11, -0.02]}>
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.06, 0, 0]} rotation={[lerpA(-1.45, -0.08, up) + wob * s, 0, s * -0.18]}>
					<mesh position={[0, 0.17, 0]} scale={[0.42, 1, 0.22]} material={SM.bunny} castShadow>
						<sphereGeometry args={[0.17, 16, 12]} />
					</mesh>
					<mesh position={[0, 0.17, 0.028]} scale={[0.24, 0.8, 0.1]} material={SM.pink}>
						<sphereGeometry args={[0.17, 14, 10]} />
					</mesh>
				</group>
			))}
		</group>
	);
};
const lerpA = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1.25, t));

/** Elf: green pointed hat with a bell, pointy ears. */
export const ElfHead: React.FC = () => (
	<group>
		<group position={[0, 0.1, -0.01]} rotation={[-0.2, 0, 0]}>
			<mesh position={[0, 0.15, -0.04]} rotation={[-0.5, 0, 0]} material={SM.elfGreen} castShadow>
				<coneGeometry args={[0.15, 0.36, 18]} />
			</mesh>
			<mesh position={[0, 0.27, -0.16]} material={SM.bell}>
				<sphereGeometry args={[0.035, 12, 10]} />
			</mesh>
			<mesh rotation={[Math.PI / 2, 0, 0]} material={SM.red}>
				<torusGeometry args={[0.148, 0.025, 8, 24]} />
			</mesh>
		</group>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.15, 0.02, 0]} rotation={[0, 0, s * -1.1]} material={SM.pink}>
				<coneGeometry args={[0.035, 0.12, 10]} />
			</mesh>
		))}
	</group>
);

/* ───────────────────────── the date ───────────────────────── */

const sketchTexture = (): THREE.CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 512;
	const g = c.getContext('2d')!;
	g.fillStyle = '#FFFFFF';
	g.fillRect(0, 0, 512, 512);
	g.strokeStyle = '#1B3FB0';
	g.lineWidth = 9;
	g.lineCap = 'round';
	// sleigh body
	g.beginPath();
	g.moveTo(90, 300);
	g.lineTo(330, 300);
	g.quadraticCurveTo(380, 300, 390, 230);
	g.lineTo(330, 230);
	g.lineTo(300, 260);
	g.lineTo(140, 260);
	g.quadraticCurveTo(100, 250, 90, 300);
	g.stroke();
	// runners
	g.beginPath();
	g.moveTo(70, 350);
	g.lineTo(380, 350);
	g.quadraticCurveTo(430, 350, 430, 310);
	g.stroke();
	g.beginPath();
	g.moveTo(140, 300);
	g.lineTo(140, 350);
	g.moveTo(300, 300);
	g.lineTo(300, 350);
	g.stroke();
	// arrows + "SECRET" notes
	g.strokeStyle = '#D11';
	g.beginPath();
	g.moveTo(240, 200);
	g.lineTo(240, 120);
	g.moveTo(220, 140);
	g.lineTo(240, 120);
	g.lineTo(260, 140);
	g.stroke();
	g.fillStyle = '#D11';
	g.font = `900 52px ${font.sans}`;
	g.textAlign = 'center';
	g.fillText('MAGIC ✨', 256, 90);
	g.fillStyle = '#1B3FB0';
	g.font = `800 40px ${font.sans}`;
	g.fillText('= 9 reindeer', 256, 440);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

/** A paper napkin with the sleigh secret sketched on it. Lies flat (XZ), ~0.32 m square. */
export const Napkin: React.FC = () => {
	const tex = useMemo(sketchTexture, []);
	return (
		<mesh rotation={[-Math.PI / 2, 0, 0]}>
			<planeGeometry args={[0.32, 0.32]} />
			<meshStandardMaterial map={tex} roughness={0.9} />
		</mesh>
	);
};

export const Carrot: React.FC<{scale?: number}> = ({scale = 1}) => (
	<group scale={scale} rotation={[0, 0, Math.PI / 2]}>
		<mesh material={SM.carrot} castShadow>
			<coneGeometry args={[0.035, 0.2, 14]} />
		</mesh>
		{[-0.4, 0, 0.4].map((a) => (
			<mesh key={a} position={[Math.sin(a) * 0.02, 0.13, 0]} rotation={[0, 0, a]} material={SM.leaf}>
				<coneGeometry args={[0.012, 0.09, 6]} />
			</mesh>
		))}
	</group>
);

const Flame: React.FC<{frame: number; seed?: string; size?: number}> = ({frame, seed = 'f', size = 1}) => {
	const f = 1 + Math.sin(frame * 0.9 + random(seed) * 6) * 0.12 + Math.sin(frame * 2.3 + random(seed + 'b') * 6) * 0.06;
	return (
		<group scale={[size, size * f, size]}>
			<mesh position={[0, 0.03, 0]} scale={[0.6, 1, 0.6]} material={SM.flame}>
				<sphereGeometry args={[0.025, 10, 8]} />
			</mesh>
			<mesh position={[0, 0.06, 0]} material={SM.flame}>
				<coneGeometry args={[0.014, 0.05, 10]} />
			</mesh>
			<mesh position={[0, 0.028, 0.004]} scale={[0.5, 0.8, 0.5]} material={SM.flameCore}>
				<sphereGeometry args={[0.016, 8, 6]} />
			</mesh>
		</group>
	);
};

/**
 * The candlelit date: a round table (centre at origin, top at y = 0.76) with cloth, candle (lit, flickering light),
 * two plates, wine glasses, Santa's napkin on his side (+Z) and a carrot on her plate (−Z). A warm restaurant wall behind.
 */
export const DateSet: React.FC<{frame: number; napkin?: boolean; carrot?: boolean}> = ({frame, napkin = true, carrot = true}) => {
	const flick = 1 + Math.sin(frame * 0.8) * 0.12 + Math.sin(frame * 2.1) * 0.06;
	return (
		<group>
			{/* back wall + window */}
			<mesh position={[0, 2, -2.6]} material={SM.wall} receiveShadow>
				<boxGeometry args={[9, 4, 0.1]} />
			</mesh>
			<mesh position={[0, 0.5, -2.53]} material={SM.wallPanel}>
				<boxGeometry args={[9, 1, 0.06]} />
			</mesh>
			<mesh position={[-1.6, 2.2, -2.53]} material={new THREE.MeshStandardMaterial({color: '#0E1A3A', emissive: '#14244F', emissiveIntensity: 0.5})}>
				<planeGeometry args={[1.4, 1.6]} />
			</mesh>
			{[...Array(14)].map((_, i) => (
				<mesh key={i} position={[-2.25 + random(`st${i}`) * 1.3, 1.5 + random(`sy${i}`) * 1.4, -2.52]} material={SM.flameCore}>
					<sphereGeometry args={[0.012, 6, 4]} />
				</mesh>
			))}
			{/* hanging lights */}
			{[-2.6, -0.8, 1.0, 2.8].map((x) => (
				<group key={x} position={[x, 3.0, -2.2]}>
					<mesh material={SM.window}>
						<sphereGeometry args={[0.08, 12, 10]} />
					</mesh>
				</group>
			))}
			{/* table */}
			<mesh position={[0, 0.38, 0]} material={SM.woodDark} castShadow>
				<cylinderGeometry args={[0.06, 0.12, 0.76, 12]} />
			</mesh>
			<mesh position={[0, 0.745, 0]} material={SM.cloth} castShadow receiveShadow>
				<cylinderGeometry args={[0.62, 0.66, 0.05, 36]} />
			</mesh>
			<mesh position={[0, 0.6, 0]} material={SM.cloth} castShadow>
				<cylinderGeometry args={[0.66, 0.7, 0.26, 36, 1, true]} />
			</mesh>
			{/* candle */}
			<group position={[0.02, 0.77, 0]}>
				<mesh position={[0, 0.03, 0]} material={SM.gold}>
					<cylinderGeometry args={[0.05, 0.06, 0.04, 16]} />
				</mesh>
				<mesh position={[0, 0.13, 0]} material={SM.candle}>
					<cylinderGeometry args={[0.022, 0.022, 0.18, 12]} />
				</mesh>
				<group position={[0, 0.22, 0]}>
					<Flame frame={frame} seed="candle" size={1.2} />
				</group>
				<pointLight position={[0, 0.3, 0]} intensity={2.2 * flick} distance={3.5} decay={1.6} color="#FFB060" />
			</group>
			{/* plates + glasses */}
			{[1, -1].map((s) => (
				<group key={s} position={[0, 0.775, s * 0.36]}>
					<mesh material={SM.plate}>
						<cylinderGeometry args={[0.13, 0.1, 0.015, 24]} />
					</mesh>
					<group position={[0.26, 0, -s * 0.05]}>
						<mesh position={[0, 0.05, 0]} material={SM.glass}>
							<cylinderGeometry args={[0.006, 0.006, 0.1, 8]} />
						</mesh>
						<mesh position={[0, 0.13, 0]} material={SM.glass}>
							<cylinderGeometry args={[0.04, 0.025, 0.08, 14]} />
						</mesh>
						<mesh position={[0, 0.12, 0]} material={SM.wine}>
							<cylinderGeometry args={[0.034, 0.024, 0.05, 14]} />
						</mesh>
					</group>
				</group>
			))}
			{napkin ? (
				<group position={[-0.22, 0.775, 0.28]} rotation={[0, 0.3, 0]}>
					<Napkin />
				</group>
			) : null}
			{carrot ? (
				<group position={[0, 0.8, -0.36]} rotation={[0, 0.5, 0]}>
					<Carrot />
				</group>
			) : null}
			{/* chairs */}
			{[1, -1].map((s) => (
				<group key={`c${s}`} position={[0, 0, s * 0.95]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
					<mesh position={[0, 0.45, 0]} material={SM.wood} castShadow>
						<boxGeometry args={[0.5, 0.05, 0.5]} />
					</mesh>
					<mesh position={[0, 0.85, -0.23]} material={SM.wood} castShadow>
						<boxGeometry args={[0.5, 0.8, 0.05]} />
					</mesh>
					{[-0.21, 0.21].map((x) =>
						[-0.21, 0.21].map((z) => (
							<mesh key={`${x}${z}`} position={[x, 0.22, z]} material={SM.wood}>
								<boxGeometry args={[0.04, 0.45, 0.04]} />
							</mesh>
						)),
					)}
				</group>
			))}
		</group>
	);
};

/* ───────────────────────── Easter Island ───────────────────────── */

/** A stone island head (origin at ground, faces +Z, ~3.4 m tall) — optionally wearing a Santa hat, optional smile. */
export const StoneHead: React.FC<{hat?: boolean; smile?: number}> = ({hat = true, smile = 0}) => (
	<group>
		{/* body block */}
		<mesh position={[0, 0.7, 0]} scale={[1, 1, 0.75]} material={SM.stone} castShadow receiveShadow>
			<boxGeometry args={[1.3, 1.4, 1.1]} />
		</mesh>
		{/* head */}
		<mesh position={[0, 2.25, 0.05]} material={SM.stone} castShadow receiveShadow>
			<boxGeometry args={[1.05, 1.9, 0.95]} />
		</mesh>
		{/* brow */}
		<mesh position={[0, 2.75, 0.5]} material={SM.stoneDark} castShadow>
			<boxGeometry args={[1.0, 0.22, 0.25]} />
		</mesh>
		{/* nose */}
		<mesh position={[0, 2.35, 0.58]} rotation={[0.12, 0, 0]} material={SM.stone} castShadow>
			<boxGeometry args={[0.28, 0.75, 0.3]} />
		</mesh>
		{/* chin */}
		<mesh position={[0, 1.42, 0.38]} material={SM.stone} castShadow>
			<boxGeometry args={[0.8, 0.35, 0.35]} />
		</mesh>
		{/* mouth */}
		<mesh position={[0, 1.78, 0.53]} rotation={[0, 0, 0]} scale={[1, 1 + smile * 0.6, 1]} material={SM.stoneDark}>
			<boxGeometry args={[0.5, 0.06, 0.06]} />
		</mesh>
		{smile > 0 ? (
			<mesh position={[0, 1.82, 0.535]} rotation={[0, 0, Math.PI]} material={SM.ink} scale={smile}>
				<torusGeometry args={[0.2, 0.03, 6, 16, Math.PI]} />
			</mesh>
		) : null}
		{/* ears */}
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.56, 2.3, 0]} material={SM.stoneDark}>
				<boxGeometry args={[0.1, 0.7, 0.3]} />
			</mesh>
		))}
		{hat ? (
			<group position={[0, 3.2, 0]} rotation={[-0.1, 0, 0.12]}>
				<mesh position={[0, 0.45, 0]} rotation={[-0.2, 0, -0.4]} material={SM.red} castShadow>
					<coneGeometry args={[0.62, 1.2, 22]} />
				</mesh>
				<mesh position={[-0.32, 0.92, -0.12]} material={SM.fur}>
					<sphereGeometry args={[0.16, 14, 10]} />
				</mesh>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={SM.fur} castShadow>
					<torusGeometry args={[0.6, 0.13, 10, 28]} />
				</mesh>
			</group>
		) : null}
	</group>
);

const EGG = ['#FFB3D1', '#B8E6FF', '#FFF0A6', '#C6F2C1', '#E2C6FF'];

/** A sleigh (origin at ground, points +X, ~2.4 m long). egg = pastel Easter colours with stripes and dots. */
export const Sleigh: React.FC<{egg?: number}> = ({egg}) => {
	const body = useMemo(() => (egg === undefined ? SM.red : mat(EGG[egg % EGG.length]!, 0.55)), [egg]);
	const stripe = useMemo(() => (egg === undefined ? SM.gold : mat(EGG[(egg + 2) % EGG.length]!, 0.55)), [egg]);
	return (
		<group>
			{/* runners */}
			{[-0.45, 0.45].map((z) => (
				<group key={z} position={[0, 0, z]}>
					<mesh position={[0, 0.06, 0]} material={SM.runner}>
						<boxGeometry args={[2.3, 0.06, 0.06]} />
					</mesh>
					<mesh position={[1.2, 0.25, 0]} rotation={[0, 0, Math.PI / 2]} material={SM.runner}>
						<torusGeometry args={[0.2, 0.03, 8, 14, Math.PI]} />
					</mesh>
					{[-0.6, 0.5].map((x) => (
						<mesh key={x} position={[x, 0.22, 0]} material={SM.runner}>
							<boxGeometry args={[0.05, 0.3, 0.05]} />
						</mesh>
					))}
				</group>
			))}
			{/* body */}
			<mesh position={[-0.1, 0.6, 0]} material={body} castShadow>
				<boxGeometry args={[1.7, 0.5, 1.1]} />
			</mesh>
			<mesh position={[-0.85, 0.95, 0]} material={body} castShadow>
				<boxGeometry args={[0.25, 0.75, 1.1]} />
			</mesh>
			<mesh position={[0.82, 0.78, 0]} rotation={[0, 0, -0.5]} material={body} castShadow>
				<boxGeometry args={[0.35, 0.5, 1.1]} />
			</mesh>
			<mesh position={[-0.1, 0.62, 0.56]} material={stripe}>
				<boxGeometry args={[1.6, 0.1, 0.02]} />
			</mesh>
			<mesh position={[-0.1, 0.62, -0.56]} material={stripe}>
				<boxGeometry args={[1.6, 0.1, 0.02]} />
			</mesh>
			{egg !== undefined
				? [...Array(6)].map((_, i) => (
						<mesh key={i} position={[-0.75 + i * 0.28, 0.74, 0.56]} material={SM.white}>
							<sphereGeometry args={[0.045, 8, 6]} />
						</mesh>
					))
				: null}
			{/* seat */}
			<mesh position={[-0.35, 0.9, 0]} material={SM.woodDark}>
				<boxGeometry args={[0.5, 0.1, 1.0]} />
			</mesh>
		</group>
	);
};

/** Grassy island ground with a gentle hill, ~60 m wide disc. */
export const Island: React.FC = () => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={SM.grass} receiveShadow>
			<circleGeometry args={[30, 48]} />
		</mesh>
		<mesh position={[-6, -5.5, -14]} material={SM.grass} receiveShadow>
			<sphereGeometry args={[9, 32, 20]} />
		</mesh>
	</group>
);

/* ───────────────────────── North Pole ───────────────────────── */

/** Santa's workshop (origin at ground centre, front faces +Z, ~7 m wide). burn 0..1 → charred walls, dark windows. */
export const Workshop: React.FC<{burn?: number}> = ({burn = 0}) => {
	const wall = burn > 0.5 ? SM.charred : SM.brickRed;
	const win = burn > 0.5 ? SM.windowDark : SM.window;
	const sign = useMemo(() => labelTexture('WORKSHOP', {fg: '#FFFFFF', bg: '#1E7A3C', face: 'sans', weight: 900, w: 1024, h: 192, size: 120}), []);
	return (
		<group>
			<mesh position={[0, 1.8, 0]} material={wall} castShadow receiveShadow>
				<boxGeometry args={[7, 3.6, 4]} />
			</mesh>
			{/* roof */}
			<mesh position={[0, 4.4, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]} material={burn > 0.5 ? SM.charred : SM.snowRoof} castShadow>
				<cylinderGeometry args={[0.01, 4.6, 1.8, 4, 1]} />
			</mesh>
			{/* windows */}
			{[-2.4, -0.9, 0.9, 2.4].map((x) => (
				<mesh key={x} position={[x, 2.2, 2.01]} material={win}>
					<planeGeometry args={[0.9, 1.0]} />
				</mesh>
			))}
			{/* door */}
			<mesh position={[0, 0.9, 2.01]} material={SM.woodDark}>
				<planeGeometry args={[1.2, 1.8]} />
			</mesh>
			<mesh position={[0, 3.25, 2.02]}>
				<planeGeometry args={[3.6, 0.68]} />
				<meshStandardMaterial map={sign} roughness={0.6} />
			</mesh>
		</group>
	);
};

/** A fire: several flickering flame tongues (origin at the base). */
export const Fire: React.FC<{frame: number; size?: number; seed?: string}> = ({frame, size = 1, seed = 'fire'}) => (
	<group scale={size}>
		{[...Array(6)].map((_, i) => {
			const a = random(`${seed}a${i}`) * Math.PI * 2;
			const r = random(`${seed}r${i}`) * 0.35;
			const h = 0.6 + random(`${seed}h${i}`) * 0.7;
			const f = 1 + Math.sin(frame * (0.7 + i * 0.13) + i) * 0.2;
			return (
				<mesh key={i} position={[Math.cos(a) * r, (h * f) / 2, Math.sin(a) * r]} scale={[1, f, 1]} material={i % 3 === 0 ? SM.flameCore : i % 2 ? SM.fire : SM.flame}>
					<coneGeometry args={[0.22 - i * 0.015, h, 10]} />
				</mesh>
			);
		})}
		<pointLight position={[0, 0.8, 0]} intensity={4} distance={6} decay={1.5} color="#FF7A22" />
	</group>
);

/** An explosion: a bright orange fireball that swells and turns to black smoke (t 0..1). */
export const Fireball: React.FC<{t: number; size?: number; seed?: string}> = ({t, size = 1, seed = 'boom'}) => {
	if (t <= 0 || t >= 1) return null;
	const grow = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
	const hot = Math.max(0, 1 - t * 1.35);
	return (
		<group scale={size * (0.3 + 0.9 * grow)}>
			{[...Array(8)].map((_, i) => {
				const a = (i / 8) * Math.PI * 2 + random(`${seed}${i}`);
				const r = 0.35 + random(`${seed}r${i}`) * 0.25;
				return (
					<mesh key={i} position={[Math.cos(a) * r, 0.5 + Math.sin(a) * r * 0.8 + t * 0.6, random(`${seed}z${i}`) * 0.3]} material={hot > 0.12 ? (i % 2 ? SM.fire : i % 3 ? SM.flame : SM.flameCore) : SM.smoke} scale={(0.32 + random(`${seed}s${i}`) * 0.2) * (1 - t * 0.3)}>
						<sphereGeometry args={[1, 12, 10]} />
					</mesh>
				);
			})}
			{hot > 0 ? <pointLight position={[0, 0.6, 0.5]} intensity={18 * hot} distance={14} decay={1.4} color="#FF8A30" /> : null}
		</group>
	);
};

/** A candy cane, ~0.9 m, optionally on fire at the top. */
export const CandyCane: React.FC<{frame?: number; fire?: boolean}> = ({frame = 0, fire = false}) => (
	<group>
		{[...Array(6)].map((_, i) => (
			<mesh key={i} position={[0, 0.07 + i * 0.12, 0]} material={i % 2 ? SM.red : SM.white}>
				<cylinderGeometry args={[0.035, 0.035, 0.12, 10]} />
			</mesh>
		))}
		<mesh position={[0.1, 0.72, 0]} rotation={[0, 0, 0]} material={SM.red}>
			<torusGeometry args={[0.1, 0.035, 8, 14, Math.PI]} />
		</mesh>
		{fire ? (
			<group position={[0.2, 0.72, 0]} scale={0.5}>
				<Fire frame={frame} seed="cane" />
			</group>
		) : null}
	</group>
);

/** A reindeer (origin at feet, front +X, ~1.5 m tall), optional red nose, running legs, tail on fire. */
export const Reindeer: React.FC<{frame?: number; run?: boolean; nose?: boolean; onFire?: boolean}> = ({frame = 0, run = false, nose = false, onFire = false}) => {
	const sw = run ? Math.sin(frame * 0.8) * 0.6 : 0;
	return (
		<group>
			<mesh position={[0, 0.95, 0]} scale={[1, 0.62, 0.55]} material={SM.deer} castShadow>
				<sphereGeometry args={[0.5, 18, 14]} />
			</mesh>
			{[
				[0.32, 0.2, 1],
				[0.32, -0.2, -1],
				[-0.32, 0.2, -1],
				[-0.32, -0.2, 1],
			].map(([x, z, d], i) => (
				<group key={i} position={[x!, 0.75, z!]} rotation={[0, 0, sw * d!]}>
					<mesh position={[0, -0.36, 0]} material={SM.deerDark} castShadow>
						<cylinderGeometry args={[0.05, 0.04, 0.72, 8]} />
					</mesh>
				</group>
			))}
			<group position={[0.45, 1.15, 0]} rotation={[0, 0, -0.6]}>
				<mesh position={[0, 0.22, 0]} material={SM.deer}>
					<cylinderGeometry args={[0.1, 0.14, 0.45, 10]} />
				</mesh>
			</group>
			<group position={[0.72, 1.48, 0]}>
				<mesh scale={[1.3, 0.85, 0.85]} material={SM.deer} castShadow>
					<sphereGeometry args={[0.17, 16, 12]} />
				</mesh>
				<mesh position={[0.21, -0.03, 0]} material={nose ? SM.nose : SM.ink}>
					<sphereGeometry args={nose ? [0.06, 12, 10] : [0.035, 10, 8]} />
				</mesh>
				{[-1, 1].map((s) => (
					<group key={s} position={[-0.05, 0.12, s * 0.09]}>
						<mesh position={[0, 0.18, s * 0.05]} rotation={[s * 0.4, 0, 0.2]} material={SM.antler}>
							<cylinderGeometry args={[0.02, 0.025, 0.38, 6]} />
						</mesh>
						<mesh position={[0.08, 0.26, s * 0.1]} rotation={[s * 0.3, 0, -0.9]} material={SM.antler}>
							<cylinderGeometry args={[0.015, 0.02, 0.18, 6]} />
						</mesh>
					</group>
				))}
				{[-1, 1].map((s) => (
					<mesh key={`e${s}`} position={[0.1, 0.05, s * 0.1]} material={SM.white}>
						<sphereGeometry args={[0.035, 8, 6]} />
					</mesh>
				))}
			</group>
			{onFire ? (
				<group position={[-0.55, 0.95, 0]} scale={0.55}>
					<Fire frame={frame} seed="deer" />
				</group>
			) : null}
		</group>
	);
};

/** Snow ground disc. */
export const Snow: React.FC = () => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={SM.white} receiveShadow>
		<circleGeometry args={[40, 48]} />
	</mesh>
);

/* ───────────────────────── the naughty list ───────────────────────── */

const NAMES = ['Timmy (bit his sister)', 'Greg (lied about homework)', 'Dana (re-gifted)', 'Mr. Pickles (dog)', 'Kevin (all of it)', 'Priya (peeked)', 'Ollie (fake sick day)', 'Uncle Rob', 'The Grinch', 'Steve (you know why)'];

const listTexture = (withSanta: boolean): THREE.CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 2048;
	const g = c.getContext('2d')!;
	g.fillStyle = '#FFF6DC';
	g.fillRect(0, 0, 512, 2048);
	g.fillStyle = '#B3171D';
	g.font = `900 64px ${font.sans}`;
	g.textAlign = 'center';
	g.fillText('NAUGHTY', 256, 110);
	g.fillText('LIST', 256, 180);
	g.strokeStyle = '#B3171D';
	g.lineWidth = 6;
	g.beginPath();
	g.moveTo(60, 215);
	g.lineTo(452, 215);
	g.stroke();
	g.textAlign = 'left';
	g.fillStyle = '#2A2A2A';
	g.font = `700 34px ${font.serif}`;
	for (let i = 0; i < 36; i++) g.fillText(`• ${NAMES[i % NAMES.length]}`, 50, 290 + i * 46);
	if (withSanta) {
		g.fillStyle = '#B3171D';
		g.font = `900 92px ${font.sans}`;
		g.textAlign = 'center';
		g.fillText('SANTA', 256, 1990);
		g.lineWidth = 8;
		g.strokeRect(70, 1905, 372, 115);
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
};

/**
 * The naughty list: a long scroll lying flat along +Z (unrolled length `len` metres, 0.9 m wide), with a paper roll
 * at the far end. The texture's bottom (with SANTA, if `santa`) sits at the unrolled end.
 */
export const NaughtyList: React.FC<{len: number; santa?: boolean; upright?: boolean}> = ({len, santa = true, upright = false}) => {
	const tex = useMemo(() => listTexture(santa), [santa]);
	const L = Math.max(0.05, len);
	const map = useMemo(() => {
		const m = tex.clone();
		m.needsUpdate = true;
		return m;
	}, [tex]);
	map.repeat.set(1, Math.min(1, L / 4));
	map.offset.set(0, 0);
	return (
		<group rotation={upright ? [Math.PI / 2, 0, 0] : [0, 0, 0]}>
			<mesh position={[0, 0.006, L / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[0.9, L]} />
				<meshStandardMaterial map={map} roughness={0.9} side={THREE.DoubleSide} />
			</mesh>
			<mesh position={[0, 0.06, L]} rotation={[0, 0, Math.PI / 2]} material={SM.paper} castShadow>
				<cylinderGeometry args={[0.06, 0.06, 0.95, 14]} />
			</mesh>
		</group>
	);
};

/** A held scroll (vertical, ~0.5 × 0.8 m) showing the list's bottom with SANTA being written. */
export const HeldList: React.FC<{santa?: number}> = ({santa = 1}) => {
	const tex = useMemo(() => listTexture(true), []);
	const map = useMemo(() => {
		const m = tex.clone();
		m.needsUpdate = true;
		m.repeat.set(1, 0.32);
		m.offset.set(0, 0);
		return m;
	}, [tex]);
	const plain = useMemo(() => {
		const m = listTexture(false).clone();
		m.needsUpdate = true;
		m.repeat.set(1, 0.32);
		return m;
	}, []);
	return (
		<group>
			<mesh>
				<planeGeometry args={[0.5, 0.8]} />
				<meshStandardMaterial map={santa > 0.5 ? map : plain} roughness={0.9} side={THREE.DoubleSide} />
			</mesh>
			{[0.42, -0.42].map((y) => (
				<mesh key={y} position={[0, y, 0.02]} rotation={[0, 0, Math.PI / 2]} material={SM.paper}>
					<cylinderGeometry args={[0.035, 0.035, 0.56, 12]} />
				</mesh>
			))}
		</group>
	);
};

/* ───────────────────────── the hearing ───────────────────────── */

/**
 * Hearing room: Santa's witness desk at the origin (front faces −Z toward the dais; Santa sits behind it on +Z),
 * with a mic and a "MR. CLAUS" nameplate; the senators' dais 4 m away at −Z; dark wood walls; photographers' flashes
 * along the front (flash pulses deterministic from frame).
 */
export const HearingRoom: React.FC<{frame: number; flashes?: boolean}> = ({frame, flashes = true}) => {
	const plate = useMemo(() => labelTexture('MR. CLAUS', {fg: '#111111', bg: '#F2EBDD', face: 'serif', weight: 800, w: 512, h: 128, size: 72}), []);
	const seal = useMemo(() => labelTexture('★ COMMITTEE ★', {fg: '#D9B55A', bg: '#1B2A4A', face: 'serif', weight: 800, w: 1024, h: 160, size: 84}), []);
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} material={mat('#3A2A20', 0.8)} receiveShadow>
				<planeGeometry args={[20, 20]} />
			</mesh>
			{/* witness desk */}
			<mesh position={[0, 0.38, 0]} material={SM.wood} castShadow receiveShadow>
				<boxGeometry args={[1.6, 0.76, 0.7]} />
			</mesh>
			<mesh position={[0, 0.775, 0]} material={SM.woodDark}>
				<boxGeometry args={[1.66, 0.03, 0.76]} />
			</mesh>
			<mesh position={[0.35, 0.83, -0.2]} rotation={[-0.35, Math.PI, 0]}>
				<planeGeometry args={[0.5, 0.12]} />
				<meshStandardMaterial map={plate} roughness={0.6} />
			</mesh>
			<mesh position={[0.35, 0.83, -0.18]} rotation={[0.35, 0, 0]}>
				<planeGeometry args={[0.5, 0.12]} />
				<meshStandardMaterial map={plate} roughness={0.6} />
			</mesh>
			{/* mic */}
			<group position={[-0.15, 0.79, -0.1]}>
				<mesh position={[0, 0.02, 0]} material={SM.mic}>
					<cylinderGeometry args={[0.06, 0.07, 0.03, 14]} />
				</mesh>
				<mesh position={[0, 0.17, 0.05]} rotation={[0.5, 0, 0]} material={SM.mic}>
					<cylinderGeometry args={[0.008, 0.008, 0.3, 8]} />
				</mesh>
				<mesh position={[0, 0.3, 0.12]} material={SM.mic}>
					<sphereGeometry args={[0.03, 10, 8]} />
				</mesh>
			</group>
			{/* chair */}
			<group position={[0, 0, 0.62]}>
				<mesh position={[0, 0.45, 0]} material={mat('#2A1A12', 0.6)}>
					<boxGeometry args={[0.55, 0.08, 0.5]} />
				</mesh>
				<mesh position={[0, 0.95, 0.25]} material={mat('#2A1A12', 0.6)}>
					<boxGeometry args={[0.6, 1.0, 0.08]} />
				</mesh>
			</group>
			{/* dais */}
			<mesh position={[0, 0.7, -4]} material={SM.wallPanel} castShadow receiveShadow>
				<boxGeometry args={[9, 1.4, 1.2]} />
			</mesh>
			<mesh position={[0, 1.45, -3.38]}>
				<planeGeometry args={[3.2, 0.5]} />
				<meshStandardMaterial map={seal} roughness={0.6} />
			</mesh>
			{/* back walls */}
			<mesh position={[0, 3, -6]} material={SM.wallPanel} receiveShadow>
				<boxGeometry args={[20, 6, 0.2]} />
			</mesh>
			<mesh position={[0, 3, 6]} material={SM.wallPanel} receiveShadow>
				<boxGeometry args={[20, 6, 0.2]} />
			</mesh>
			{/* photographers + flashes, along the floor between desk and dais */}
			{[-2.2, -1.3, 1.3, 2.2].map((x, i) => {
				const on = flashes && (frame + i * 7) % 23 < 2;
				return (
					<group key={x} position={[x, 0, -1.6]} rotation={[0, x < 0 ? 2.6 : -2.6, 0]}>
						<mesh position={[0, 0.5, 0]} material={SM.camera}>
							<boxGeometry args={[0.35, 1.0, 0.3]} />
						</mesh>
						<mesh position={[0, 1.1, 0.12]} material={SM.camera}>
							<boxGeometry args={[0.18, 0.13, 0.16]} />
						</mesh>
						{on ? (
							<>
								<mesh position={[0, 1.18, 0.21]} material={mat('#FFFFFF', 0.2, 0, '#FFFFFF', 4)}>
									<sphereGeometry args={[0.05, 8, 6]} />
								</mesh>
								<pointLight position={[0, 1.2, 0.4]} intensity={14} distance={6} decay={1.4} color="#EAF2FF" />
							</>
						) : null}
					</group>
				);
			})}
		</group>
	);
};
