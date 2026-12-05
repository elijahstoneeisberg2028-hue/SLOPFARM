/**
 * 3D kit: props for Money Mistakes #4 "The Penny" — a giant shiny penny, display pedestals with plaques,
 * a jet ski with a name sticker, a pond, and a mountain of coins that can grow absurdly tall.
 * Generic objects only (no real brands). Metres, origin on the floor, front = +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {labelTexture, type Vec3} from './materials';

const mat = (c: string, roughness = 0.5, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1.1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const PM = {
	copper: mat('#C8743E', 0.28, 0.85),
	copperDark: mat('#8E4A22', 0.35, 0.8),
	gold: mat('#F2C230', 0.25, 0.9),
	goldDark: mat('#C9971A', 0.3, 0.85),
	marble: mat('#F3F1EC', 0.35),
	marbleDark: mat('#D9D5CC', 0.4),
	velvet: mat('#B3122E', 0.9),
	jetRed: mat('#E63946', 0.3, 0.1),
	jetWhite: mat('#F7F7F2', 0.3),
	jetBlack: mat('#1D2026', 0.5),
	water: new THREE.MeshStandardMaterial({color: new THREE.Color('#3BA7E0'), roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.92}),
	waterLight: new THREE.MeshStandardMaterial({color: new THREE.Color('#9FDCFA'), roughness: 0.2, transparent: true, opacity: 0.7}),
	sand: mat('#E9D3A1', 0.95),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 4, r));
	return rounded.get(k)!;
};

/* ------------------------------------------------------------------ penny */
/** A big shiny copper coin standing on its edge, "1¢" on both faces. `radius` in metres. */
export const Penny: React.FC<{radius?: number; spin?: number; glow?: number}> = ({radius = 0.18, spin = 0, glow = 0}) => {
	const face = useMemo(() => labelTexture('1¢', {fg: '#6E3412', bg: '#D88A52', face: 'serif', weight: 900, w: 256, h: 256, size: 150}), []);
	const t = radius * 0.16;
	return (
		<group rotation={[0, spin, 0]} position={[0, radius, 0]}>
			<mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={PM.copper}>
				<cylinderGeometry args={[radius, radius, t, 48]} />
			</mesh>
			<mesh rotation={[Math.PI / 2, 0, 0]} material={PM.copperDark}>
				<torusGeometry args={[radius * 0.97, t * 0.35, 8, 48]} />
			</mesh>
			{[1, -1].map((s) => (
				<mesh key={s} position={[0, 0, (s * t) / 2 + s * 0.001]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
					<circleGeometry args={[radius * 0.86, 40]} />
					<meshStandardMaterial map={face} roughness={0.3} metalness={0.6} envMapIntensity={1} />
				</mesh>
			))}
			{glow > 0 ? <pointLight position={[0, 0, radius * 2]} intensity={1.5 * glow} distance={radius * 12} color="#FFC48A" /> : null}
		</group>
	);
};

/* ------------------------------------------------------------------ pedestal */
/** A museum display pedestal with a velvet top and a front plaque (~1.0 m tall). Put the prop on top at y = height. */
export const Pedestal: React.FC<{label?: string; height?: number; width?: number; children?: React.ReactNode}> = ({label, height = 1.0, width = 0.7, children}) => {
	const plaque = useMemo(() => (label ? labelTexture(label, {fg: '#3A2A08', bg: '#E8C25A', face: 'sans', weight: 900, w: 512, h: 128, size: 78}) : null), [label]);
	return (
		<group>
			<mesh position={[0, 0.06, 0]} receiveShadow castShadow geometry={rbox(width + 0.16, 0.12, width + 0.16, 0.02)} material={PM.marbleDark} />
			<mesh position={[0, height / 2, 0]} receiveShadow castShadow geometry={rbox(width, height - 0.1, width, 0.02)} material={PM.marble} />
			<mesh position={[0, height - 0.02, 0]} castShadow geometry={rbox(width + 0.08, 0.06, width + 0.08, 0.02)} material={PM.velvet} />
			{plaque ? (
				<mesh position={[0, height * 0.62, width / 2 + 0.003]}>
					<planeGeometry args={[width * 0.86, width * 0.215]} />
					<meshStandardMaterial map={plaque} roughness={0.3} metalness={0.5} />
				</mesh>
			) : null}
			<group position={[0, height + 0.01, 0]}>{children}</group>
		</group>
	);
};

/* ------------------------------------------------------------------ jet ski */
/** A cartoon jet ski (≈2.2 m long, front = +X) with an optional name sticker on its side. `rider` sits on the seat. */
export const JetSki: React.FC<{name?: string; body?: 'red' | 'gold'; bob?: number; rider?: React.ReactNode; spray?: number; frame?: number}> = ({name, body = 'red', bob = 0, rider, spray = 0, frame = 0}) => {
	const sticker = useMemo(() => (name ? labelTexture(name, {fg: '#111111', bg: '#FFFFFF', face: 'sans', weight: 900, w: 512, h: 128, size: 84, border: '#111111'}) : null), [name]);
	const hull = body === 'gold' ? PM.gold : PM.jetRed;
	return (
		<group position={[0, 0.05 * bob, 0]} rotation={[0.03 * bob, 0, 0.02 * bob]}>
			{/* hull */}
			<mesh position={[0, 0.25, 0]} castShadow geometry={rbox(2.0, 0.36, 0.82, 0.14)} material={PM.jetWhite} />
			<mesh position={[0.08, 0.47, 0]} castShadow geometry={rbox(1.75, 0.16, 0.76, 0.07)} material={hull} />
			<mesh position={[1.0, 0.34, 0]} rotation={[0, 0, 0.45]} castShadow geometry={rbox(0.5, 0.3, 0.7, 0.12)} material={hull} />
			{/* seat */}
			<mesh position={[-0.35, 0.62, 0]} castShadow geometry={rbox(0.9, 0.14, 0.4, 0.06)} material={PM.jetBlack} />
			{/* steering column + handlebar */}
			<mesh position={[0.42, 0.72, 0]} rotation={[0, 0, -0.5]} castShadow material={PM.jetBlack}>
				<boxGeometry args={[0.12, 0.42, 0.22]} />
			</mesh>
			<mesh position={[0.32, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={PM.jetBlack}>
				<cylinderGeometry args={[0.025, 0.025, 0.72, 10]} />
			</mesh>
			{sticker
				? [1, -1].map((s) => (
						<mesh key={s} position={[-0.1, 0.27, s * 0.415]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
							<planeGeometry args={[0.9, 0.225]} />
							<meshBasicMaterial map={sticker} toneMapped={false} />
						</mesh>
					))
				: null}
			{rider ? <group position={[-0.3, 0.62, 0]}>{rider}</group> : null}
			{spray > 0
				? Array.from({length: 8}, (_, i) => {
						const t = (frame * 0.06 + i / 8) % 1;
						return (
							<mesh key={i} position={[-1.05 - t * 1.4, 0.1 + Math.sin(t * Math.PI) * 0.6, (random(`sp${i}`) - 0.5) * 0.6]} scale={(0.1 + t * 0.18) * spray} material={PM.waterLight}>
								<sphereGeometry args={[1, 10, 8]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

/* ------------------------------------------------------------------ pond */
/** A flat pond with a sandy rim and lazy ripples. */
export const Pond: React.FC<{width?: number; depth?: number; frame?: number}> = ({width = 8, depth = 4, frame = 0}) => (
	<group>
		<mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={PM.sand} scale={[width / 2 + 0.4, depth / 2 + 0.4, 1]}>
			<circleGeometry args={[1, 48]} />
		</mesh>
		<mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={PM.water} scale={[width / 2, depth / 2, 1]}>
			<circleGeometry args={[1, 48]} />
		</mesh>
		{[0, 1, 2].map((i) => {
			const t = (frame * 0.012 + i / 3) % 1;
			return (
				<mesh key={i} position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[(width / 2) * (0.2 + 0.75 * t), (depth / 2) * (0.2 + 0.75 * t), 1]} material={PM.waterLight}>
					<ringGeometry args={[0.97, 1, 48]} />
				</mesh>
			);
		})}
	</group>
);

/* ------------------------------------------------------------------ coin mountain */
/** A heap of gold coins whose height grows with `level` (0..1 → 0..maxHeight); coins tumble down its sides. */
export const CoinMountain: React.FC<{level?: number; maxHeight?: number; frame?: number; seed?: string}> = ({level = 1, maxHeight = 6, frame = 0, seed = 'mtn'}) => {
	const h = Math.max(0.02, level * maxHeight);
	const r = Math.max(0.12, h * 0.5);
	const coins = useMemo(() => Array.from({length: 70}, (_, i) => ({a: random(`${seed}a${i}`) * Math.PI * 2, u: random(`${seed}u${i}`), tilt: random(`${seed}t${i}`) * 1.2})), [seed]);
	const coinGeo = useMemo(() => new THREE.CylinderGeometry(1, 1, 0.16, 20), []);
	return (
		<group>
			<mesh position={[0, h / 2, 0]} castShadow receiveShadow material={PM.goldDark}>
				<coneGeometry args={[r, h, 40, 1]} />
			</mesh>
			{coins.map((c, i) => {
				const y = c.u * h * 0.95;
				const rr = r * (1 - y / h) + 0.02;
				const sz = Math.max(0.03, r * 0.07);
				return (
					<mesh key={i} geometry={coinGeo} material={PM.gold} position={[Math.cos(c.a) * rr, y + sz * 0.1, Math.sin(c.a) * rr]} rotation={[c.tilt, c.a, 0.4]} scale={[sz, sz, sz]} castShadow />
				);
			})}
			{level > 0.05
				? Array.from({length: 6}, (_, i) => {
						const t = (frame * 0.03 + i / 6) % 1;
						const a = i * 1.1;
						const sz = Math.max(0.04, r * 0.06);
						return (
							<mesh key={`f${i}`} geometry={coinGeo} material={PM.gold} position={[Math.cos(a) * r * t, h * (1 - t), Math.sin(a) * r * t]} rotation={[frame * 0.3 + i, 0, 0]} scale={[sz, sz, sz]} />
						);
					})
				: null}
		</group>
	);
};

export type {Vec3};
