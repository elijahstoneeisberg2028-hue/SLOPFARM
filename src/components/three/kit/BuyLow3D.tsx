/**
 * 3D kit for Money Mistakes #13 "Buy Low, Sell High (Literally)". FICTIONAL props only: a sandwich, a goat,
 * a basement, a rooftop, a mountain summit, an airliner wing, space and the moon. No brands.
 * Conventions as the rest of the kit: metres, +Y up, front faces +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {labelTexture, type Vec3} from './materials';

const mat = (c: string, roughness = 0.75, metalness = 0, emissive?: string, ei = 0) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.3, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const BL = {
	bread: mat('#E9B56B', 0.85),
	crust: mat('#B87532', 0.8),
	lettuce: mat('#5DBB3A', 0.7),
	tomato: mat('#E2412E', 0.45),
	cheese: mat('#F7C531', 0.6),
	ham: mat('#F29BA5', 0.6),
	goat: mat('#F3EFE6', 0.9),
	goatShade: mat('#D9D2C4', 0.9),
	hoof: mat('#3A3330', 0.6),
	horn: mat('#BFA98A', 0.6),
	eyeY: mat('#E8C12A', 0.3),
	pupil: mat('#111111', 0.3),
	nose: mat('#E7A9A0', 0.7),
	concrete: mat('#8E8B86', 0.95),
	concreteDark: mat('#6D6A66', 0.95),
	pipe: mat('#7A6A58', 0.5, 0.5),
	table: mat('#C9C3B8', 0.6, 0.2),
	roof: mat('#9EA2A8', 0.9),
	parapet: mat('#C7C3BA', 0.85),
	ac: mat('#D7DADF', 0.5, 0.4),
	city: mat('#7F95AD', 0.6),
	cityB: mat('#9AA9BA', 0.6),
	cityC: mat('#6D7F95', 0.6),
	rock: mat('#7B7570', 0.95),
	snow: mat('#FAFCFF', 0.8),
	cloud: mat('#FFFFFF', 1),
	plane: mat('#F4F6F8', 0.35, 0.1),
	planeBlue: mat('#2E6FD8', 0.4),
	windowDark: mat('#1D2A3A', 0.2, 0.6),
	engine: mat('#B8BEC6', 0.35, 0.6),
	rust: mat('#9A6B4A', 0.9, 0.2),
	rustDark: mat('#5E4636', 0.9, 0.2),
	moon: mat('#B9B7B2', 0.95),
	moonDark: mat('#9A9893', 0.95),
	glass: new THREE.MeshPhysicalMaterial({color: '#DDEFFF', roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.22, envMapIntensity: 1.4}),
	bulb: mat('#FFF3C4', 0.3, 0, '#FFE7A0', 2.2),
	wood: mat('#8A6A48', 0.8),
	skin: mat('#E8C4A6', 0.7),
};

/* ───────────── the sandwich (≈ 0.16 m square, centred, sits on y = 0) ───────────── */
export const Sandwich: React.FC<{bitten?: boolean; scale?: number}> = ({bitten = false, scale = 1}) => (
	<group scale={scale}>
		{[0, 0.075].map((y, i) => (
			<group key={i} position={[0, y + 0.0125, 0]}>
				<mesh material={BL.crust} castShadow>
					<boxGeometry args={[0.165, 0.026, 0.165]} />
				</mesh>
				<mesh position={[0, i ? 0.005 : -0.005, 0]} material={BL.bread}>
					<boxGeometry args={[0.15, 0.022, 0.15]} />
				</mesh>
			</group>
		))}
		{/* fillings: lettuce frill sticks out, then tomato, cheese, ham */}
		<mesh position={[0, 0.032, 0]} rotation={[0, 0.2, 0]} material={BL.lettuce} castShadow>
			<cylinderGeometry args={[0.112, 0.118, 0.012, 9]} />
		</mesh>
		<mesh position={[0, 0.043, 0]} rotation={[0, Math.PI / 4, 0]} material={BL.cheese}>
			<boxGeometry args={[0.15, 0.008, 0.15]} />
		</mesh>
		{[-0.04, 0.04].map((x) => (
			<mesh key={x} position={[x, 0.051, 0.02]} material={BL.tomato}>
				<cylinderGeometry args={[0.035, 0.035, 0.01, 16]} />
			</mesh>
		))}
		<mesh position={[0, 0.06, 0]} material={BL.ham}>
			<boxGeometry args={[0.155, 0.01, 0.155]} />
		</mesh>
		{bitten ? (
			<mesh position={[0.07, 0.05, 0.07]} material={BL.bread}>
				<sphereGeometry args={[0.055, 12, 10]} />
			</mesh>
		) : null}
	</group>
);

/** A loose lettuce leaf (falls out on "mostly lettuce"). */
export const Leaf: React.FC = () => (
	<mesh material={BL.lettuce} scale={[1, 0.18, 0.75]} castShadow>
		<sphereGeometry args={[0.06, 10, 8]} />
	</mesh>
);

/* ───────────── the goat (≈ 0.85 m to the top of the horns, faces +Z) ───────────── */
export type GoatFace = 'neutral' | 'smug' | 'shocked' | 'chew' | 'deadpan' | 'yawn' | 'shout';
/** LOOK OVERHAUL (item 10, opt-in): Chewbert in HD. Off-white fur with chunky fur clumps, a darker muzzle, eyes 15%
 *  bigger with real lids and catchlights (the sideways pupil stays), a beard tuft, and open yawn/shout mouths.
 *  `look` points the pupils (-1..1). Same goat, same silhouette: identity kept. */
export type GoatHD = {look?: [number, number]; lid?: number};
const HD = {
	fur: new THREE.MeshStandardMaterial({color: new THREE.Color('#E8E0D2'), roughness: 0.92, flatShading: true}),
	furShade: new THREE.MeshStandardMaterial({color: new THREE.Color('#CFC5B3'), roughness: 0.95, flatShading: true}),
	muzzle: new THREE.MeshStandardMaterial({color: new THREE.Color('#D3C6B4'), roughness: 0.8}),
	inside: new THREE.MeshStandardMaterial({color: new THREE.Color('#3A1218'), roughness: 0.8}),
	tongue: new THREE.MeshStandardMaterial({color: new THREE.Color('#C8505A'), roughness: 0.6}),
	teeth: new THREE.MeshStandardMaterial({color: new THREE.Color('#E3D9C2'), roughness: 0.4}),
	shine: new THREE.MeshBasicMaterial({color: new THREE.Color('#FFFFFF')}),
};
const FurClump: React.FC<{p: Vec3; s: number; r?: Vec3; shade?: boolean}> = ({p, s, r = [0, 0, 0], shade}) => (
	<mesh position={p} rotation={r} scale={[s, s * 0.7, s * 1.2]} material={shade ? HD.furShade : HD.fur} castShadow>
		<icosahedronGeometry args={[1, 0]} />
	</mesh>
);
export const Goat: React.FC<{frame?: number; face?: GoatFace; headTurn?: number; headTilt?: number; mouth?: React.ReactNode; helmet?: boolean; walk?: number; blink?: boolean; hd?: boolean | GoatHD}> = ({frame = 0, face = 'neutral', headTurn = 0, headTilt = 0, mouth, helmet = false, walk = 0, blink = false, hd}) => {
	const H: GoatHD | undefined = hd === true ? {} : hd || undefined;
	const bodyM = H ? HD.fur : BL.goat;
	const open = face === 'yawn' ? 1 : face === 'shout' ? 0.8 : 0;
	const legs: Array<[number, number, number]> = [
		[-0.11, 0.22, 0],
		[0.11, 0.22, Math.PI],
		[-0.11, -0.2, Math.PI],
		[0.11, -0.2, 0],
	];
	const chew = face === 'chew' ? Math.sin(frame * 0.9) * 0.012 : 0;
	const eyeS: Vec3 = blink ? [1, 0.12, 1] : face === 'shocked' ? [1.35, 1.35, 1] : face === 'smug' ? [1.05, 0.5, 1] : face === 'deadpan' ? [1.05, 0.62, 1] : [1, 1, 1];
	return (
		<group>
			{legs.map(([x, z, ph], i) => (
				<group key={i} position={[x, 0.42, z]} rotation={[Math.sin(walk + ph) * 0.45, 0, 0]}>
					<mesh position={[0, -0.19, 0]} material={BL.goatShade} castShadow>
						<cylinderGeometry args={[0.035, 0.028, 0.38, 8]} />
					</mesh>
					<mesh position={[0, -0.39, 0]} material={BL.hoof}>
						<cylinderGeometry args={[0.03, 0.034, 0.05, 8]} />
					</mesh>
				</group>
			))}
			{/* body */}
			<mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]} material={bodyM} castShadow receiveShadow>
				<capsuleGeometry args={[0.16, 0.36, 8, 16]} />
			</mesh>
			{/* tail */}
			{H ? (
				<group>
					{Array.from({length: 9}, (_, i) => (
						<FurClump key={i} p={[((i % 3) - 1) * 0.09, 0.66 - (i % 2) * 0.03, -0.26 + Math.floor(i / 3) * 0.2]} s={0.06} r={[i * 0.7, i, 0]} />
					))}
					{[-1, 0, 1].map((k) => (
						<FurClump key={`c${k}`} p={[k * 0.05, 0.47, 0.33]} s={0.05} r={[k, 0.5, 0]} shade />
					))}
				</group>
			) : null}
			<mesh position={[0, 0.62, -0.36]} rotation={[-0.9, 0, 0]} material={bodyM}>
				<coneGeometry args={[0.04, 0.12, 8]} />
			</mesh>
			{/* neck + head */}
			<mesh position={[0, 0.7, 0.3]} rotation={[0.55, 0, 0]} material={bodyM} castShadow>
				<cylinderGeometry args={[0.07, 0.09, 0.24, 10]} />
			</mesh>
			<group position={[0, 0.84, 0.36]} rotation={[headTilt, headTurn, 0]}>
				<mesh position={[0, 0, 0.04]} rotation={[0.35, 0, 0]} scale={[0.85, 0.9, 1.35]} material={bodyM} castShadow>
					<sphereGeometry args={[0.1, 16, 12]} />
				</mesh>
				{/* muzzle */}
				<mesh position={[0, -0.05 + chew - open * 0.03, 0.15]} scale={[0.8, 0.7, 1]} material={H ? HD.muzzle : BL.goat}>
					<sphereGeometry args={[0.065, 14, 10]} />
				</mesh>
				{H && open > 0 ? (
					<group position={[0, -0.075, 0.19]} rotation={[0.3, 0, 0]}>
						<mesh scale={[0.034, 0.02 + 0.03 * open, 0.02]} material={HD.inside}>
							<sphereGeometry args={[1, 14, 10]} />
						</mesh>
						<mesh position={[0, 0.016 + 0.01 * open, 0.006]} scale={[0.026, 0.006, 0.01]} material={HD.teeth}>
							<boxGeometry args={[2, 2, 1]} />
						</mesh>
						<mesh position={[0, -0.012 - 0.01 * open, 0.008]} scale={[0.022, 0.012, 0.012]} material={HD.tongue}>
							<sphereGeometry args={[1, 10, 8]} />
						</mesh>
					</group>
				) : null}
				<mesh position={[0, -0.03, 0.205]} material={BL.nose}>
					<sphereGeometry args={[0.018, 8, 6]} />
				</mesh>
				{/* beard */}
				<mesh position={[0, -0.14 + chew - open * 0.03, 0.13]} rotation={[Math.PI - 0.2, 0, 0]} material={H ? HD.furShade : BL.goatShade}>
					<coneGeometry args={[0.03, 0.12, 8]} />
				</mesh>
				{H ? (
					<group position={[0, -0.18 + chew - open * 0.03, 0.12]}>
						<FurClump p={[0, 0, 0]} s={0.022} shade />
						<FurClump p={[0.012, -0.025, 0.004]} s={0.016} r={[0.5, 0.3, 0]} shade />
						<FurClump p={[-0.01, -0.04, 0]} s={0.013} r={[0.2, 1, 0]} shade />
					</group>
				) : null}
				{H ? (
					<group>
						<FurClump p={[0, 0.085, 0.03]} s={0.045} r={[0.3, 0.4, 0]} />
						<FurClump p={[0.035, 0.07, 0.07]} s={0.03} r={[0.8, 0.1, 0]} />
						<FurClump p={[-0.035, 0.07, 0.07]} s={0.03} r={[0.1, 0.9, 0]} />
					</group>
				) : null}
				{/* eyes: yellow with the famous sideways pupil */}
				{[-1, 1].map((s) => (
					<group key={s} position={[s * 0.068, 0.035, 0.085]} rotation={[0, s * 0.5, 0]} scale={H ? [eyeS[0] * 1.15, eyeS[1] * 1.15, eyeS[2] * 1.15] : eyeS}>
						<mesh material={BL.eyeY}>
							<sphereGeometry args={[0.026, H ? 16 : 12, H ? 12 : 10]} />
						</mesh>
						<mesh position={H ? [(H.look?.[0] ?? 0) * 0.008, (H.look?.[1] ?? 0) * 0.006, 0.021] : [0, 0, 0.02]} material={BL.pupil}>
							<boxGeometry args={[0.032, H && face === 'shocked' ? 0.005 : 0.008, 0.012]} />
						</mesh>
						{H ? (
							<mesh position={[0.008, 0.009, 0.025]} material={HD.shine}>
								<sphereGeometry args={[0.0045, 6, 5]} />
							</mesh>
						) : null}
						{H && (H.lid ?? 0) > 0.02 && !blink ? (
							<mesh rotation={[-0.2, 0, 0]} material={HD.furShade}>
								<sphereGeometry args={[0.0275, 12, 8, 0, Math.PI * 2, 0, Math.PI * Math.min(0.95, H.lid ?? 0)]} />
							</mesh>
						) : null}
					</group>
				))}
				{/* ears stick out sideways */}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.12, 0.04, -0.01]} rotation={[0, 0, s * -0.35]} scale={[1, 0.35, 0.6]} material={BL.goatShade}>
						<sphereGeometry args={[0.06, 10, 8]} />
					</mesh>
				))}
				{/* horns curve back */}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.045, 0.09, -0.02]} rotation={[-0.75, 0, s * -0.15]} material={BL.horn} castShadow>
						<coneGeometry args={[0.022, 0.16, 8]} />
					</mesh>
				))}
				{mouth ? <group position={[0, -0.07, 0.22]}>{mouth}</group> : null}
				{helmet ? (
					<mesh position={[0, 0, 0.05]} material={BL.glass}>
						<sphereGeometry args={[0.24, 24, 18]} />
					</mesh>
				) : null}
			</group>
		</group>
	);
};

/** Astronaut fishbowl for a character's head (head prop: origin at head centre). */
export const SpaceHelmet: React.FC = () => (
	<group>
		<mesh material={BL.glass}>
			<sphereGeometry args={[0.23, 28, 20]} />
		</mesh>
		<mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={BL.engine}>
			<torusGeometry args={[0.15, 0.03, 10, 24]} />
		</mesh>
	</group>
);

/* ───────────── sets: each sits at the origin, standing surface at y = 0 ───────────── */
const signTex = (text: string, fg = '#111111', bg = '#FFF6D8') => labelTexture(text, {fg, bg, face: 'sans', weight: 900, w: 768, h: 256, size: 96, border: '#111111'});

/** The basement: concrete walls, a bare bulb, pipes, a folding table and a cardboard sign. */
export const Basement: React.FC<{frame: number; sign?: string}> = ({frame, sign = 'SANDWICH $1'}) => {
	const swing = Math.sin(frame * 0.08) * 0.12;
	const tex = useMemo(() => signTex(sign), [sign]);
	return (
		<group>
			<mesh position={[0, 1.6, -1.6]} material={BL.concrete} receiveShadow>
				<boxGeometry args={[6, 3.2, 0.2]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * 2.9, 1.6, 0.4]} material={BL.concreteDark} receiveShadow>
					<boxGeometry args={[0.2, 3.2, 4.2]} />
				</mesh>
			))}
			<mesh position={[0, 3.2, 0.4]} material={BL.concreteDark}>
				<boxGeometry args={[6, 0.1, 4.2]} />
			</mesh>
			{/* pipes */}
			{[2.75, 2.95].map((y, i) => (
				<mesh key={y} position={[0, y, -1.4 + i * 0.12]} rotation={[0, 0, Math.PI / 2]} material={BL.pipe}>
					<cylinderGeometry args={[0.05, 0.05, 6, 10]} />
				</mesh>
			))}
			{/* stairs up, back left */}
			{Array.from({length: 7}, (_, i) => (
				<mesh key={i} position={[-2.2, 0.15 * (i + 1), 0.3 - i * 0.3]} material={BL.wood} castShadow receiveShadow>
					<boxGeometry args={[1, 0.3 * (i + 1), 0.3]} />
				</mesh>
			))}
			{/* bare bulb on a cord */}
			<group position={[0.3, 3.15, 0.2]} rotation={[swing, 0, swing * 0.5]}>
				<mesh position={[0, -0.35, 0]} material={BL.pupil}>
					<cylinderGeometry args={[0.008, 0.008, 0.7, 6]} />
				</mesh>
				<mesh position={[0, -0.74, 0]} material={BL.bulb}>
					<sphereGeometry args={[0.07, 14, 10]} />
				</mesh>
				<pointLight position={[0, -0.8, 0]} intensity={9} distance={7} decay={1.4} color="#FFE2A8" castShadow={false} />
			</group>
			{/* folding table + sign */}
			<group position={[0.75, 0, -0.35]}>
				<mesh position={[0, 0.74, 0]} material={BL.table} castShadow receiveShadow>
					<boxGeometry args={[1.1, 0.04, 0.6]} />
				</mesh>
				{[-0.5, 0.5].map((x) => (
					<mesh key={x} position={[x, 0.37, 0]} rotation={[0, 0, x > 0 ? 0.12 : -0.12]} material={BL.pipe}>
						<cylinderGeometry args={[0.015, 0.015, 0.75, 6]} />
					</mesh>
				))}
				<mesh position={[0, 1.02, -0.22]} rotation={[-0.15, 0, 0.04]}>
					<planeGeometry args={[0.84, 0.28]} />
					<meshStandardMaterial map={tex} roughness={0.9} />
				</mesh>
				{[-0.3, -0.1, 0.12].map((x, i) => (
					<group key={x} position={[x, 0.76, 0.08 - (i % 2) * 0.1]} rotation={[0, i * 0.5, 0]}>
						<Sandwich />
					</group>
				))}
			</group>
		</group>
	);
};

/** A rooftop with a parapet, AC units and a water tower; city towers drop away below. */
export const Rooftop: React.FC = () => {
	const towers = useMemo(
		() =>
			Array.from({length: 22}, (_, i) => {
				const a = (i / 22) * Math.PI * 2 + random(`rt${i}`) * 0.2;
				const r = 9 + random(`rr${i}`) * 14;
				return {x: Math.cos(a) * r, z: Math.sin(a) * r - 4, w: 2 + random(`rw${i}`) * 3, top: -6 + random(`rh${i}`) * 8, m: i % 3};
			}).filter((t) => t.z < 4),
		[],
	);
	return (
		<group>
			<mesh position={[0, -0.1, 0]} material={BL.roof} receiveShadow>
				<boxGeometry args={[8, 0.2, 8]} />
			</mesh>
			<mesh position={[0, -20.2, 0]} material={BL.cityB}>
				<boxGeometry args={[7.8, 40, 7.8]} />
			</mesh>
			{[
				[0, -4, 8, 0.25],
				[-4, 0, 0.25, 8],
				[4, 0, 0.25, 8],
			].map(([x, z, w, d], i) => (
				<mesh key={i} position={[x!, 0.35, z!]} material={BL.parapet} castShadow receiveShadow>
					<boxGeometry args={[w!, 0.7, d!]} />
				</mesh>
			))}
			{[
				[-2.6, -2.8],
				[-1.2, -3.0],
			].map(([x, z], i) => (
				<mesh key={i} position={[x!, 0.45, z!]} material={BL.ac} castShadow>
					<boxGeometry args={[1.0, 0.9, 0.8]} />
				</mesh>
			))}
			<group position={[2.6, 0, -2.7]}>
				<mesh position={[0, 2.2, 0]} material={BL.wood} castShadow>
					<cylinderGeometry args={[0.8, 0.8, 1.6, 14]} />
				</mesh>
				<mesh position={[0, 3.25, 0]} material={BL.wood}>
					<coneGeometry args={[0.88, 0.5, 14]} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.55, 0.7, 0]} material={BL.pipe}>
						<cylinderGeometry args={[0.04, 0.04, 1.4, 6]} />
					</mesh>
				))}
			</group>
			{towers.map((t, i) => (
				<mesh key={i} position={[t.x, t.top - 30, t.z]} material={[BL.city, BL.cityB, BL.cityC][t.m]}>
					<boxGeometry args={[t.w, 60, t.w]} />
				</mesh>
			))}
		</group>
	);
};

/** A low-poly mountain whose flat summit is the stage (y = 0, radius ≈ 2.2). Clouds below, more peaks behind. */
export const Mountain: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<mesh position={[0, -9, 0]} material={BL.rock} castShadow receiveShadow>
			<cylinderGeometry args={[2.3, 19, 18, 9, 1]} />
		</mesh>
		<mesh position={[0, -2.2, 0]} material={BL.snow} receiveShadow>
			<cylinderGeometry args={[2.36, 6.5, 4.4, 9, 1]} />
		</mesh>
		{[
			[-16, -14, -26, 12],
			[14, -12, -30, 14],
			[26, -16, -14, 10],
			[-28, -16, -10, 9],
		].map(([x, y, z, h], i) => (
			<group key={i} position={[x!, y!, z!]}>
				<mesh material={BL.rock}>
					<coneGeometry args={[h! * 0.9, h! * 2, 7]} />
				</mesh>
				<mesh position={[0, h! * 0.72, 0]} material={BL.snow}>
					<coneGeometry args={[h! * 0.25, h! * 0.56, 7]} />
				</mesh>
			</group>
		))}
		<Clouds frame={frame} y={-7} spread={26} />
	</group>
);

/** A field of puffy low-poly clouds at height `y`, drifting along -X at `speed`. */
export const Clouds: React.FC<{frame: number; y: number; spread?: number; speed?: number; count?: number; seed?: string}> = ({frame, y, spread = 20, speed = 0.01, count = 16, seed = 'cl'}) => (
	<group>
		{Array.from({length: count}, (_, i) => {
			const x0 = (random(`${seed}x${i}`) * 2 - 1) * spread;
			const x = ((((x0 - frame * speed + spread) % (2 * spread)) + 2 * spread) % (2 * spread)) - spread;
			const z = (random(`${seed}z${i}`) * 2 - 1) * spread - 2;
			const s = 1.2 + random(`${seed}s${i}`) * 2;
			return (
				<group key={i} position={[x, y + random(`${seed}y${i}`) * 1.5, z]} scale={s}>
					{[
						[0, 0, 0, 1],
						[0.9, -0.15, 0.1, 0.75],
						[-0.85, -0.2, -0.1, 0.7],
						[0.3, 0.35, -0.2, 0.7],
					].map(([a, b, c, r], k) => (
						<mesh key={k} position={[a!, b!, c!]} material={BL.cloud}>
							<icosahedronGeometry args={[r!, 1]} />
						</mesh>
					))}
				</group>
			);
		})}
	</group>
);

/**
 * An airliner cruising along -X with you standing on the near wing (wing top at y = 0, near side +Z).
 * Fuselage centre at y = 1.3 so a passenger window sits at head height. `face` draws a passenger at one window.
 */
export const Airliner: React.FC<{frame: number; faceAt?: number | null; rusty?: boolean; still?: boolean}> = ({frame, faceAt = 0.2, rusty = false, still = false}) => {
	const L = 16;
	const body = rusty ? BL.rust : BL.plane;
	const stripe = rusty ? BL.rustDark : BL.planeBlue;
	const R = 1.25;
	const win = useMemo(() => Array.from({length: 18}, (_, i) => -6.5 + i * 0.75), []);
	return (
		<group position={[0, still ? 0 : Math.sin(frame * 0.05) * 0.03, 0]}>
			{/* fuselage along X, centre at z = -1.5 so the wing reaches the camera side */}
			<group position={[0, 1.3, -1.6]}>
				<mesh rotation={[0, 0, Math.PI / 2]} material={body} castShadow receiveShadow>
					<capsuleGeometry args={[R, L, 12, 28]} />
				</mesh>
				<mesh position={[0, -0.55, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1.002, 1.002]} material={stripe}>
					<cylinderGeometry args={[R * 1.002, R * 1.002, L, 28, 1, true, Math.PI * 0.55, Math.PI * 0.12]} />
				</mesh>
				{win.map((x) => (
					<mesh key={x} position={[x, 0.25, R * 0.985]} scale={[0.75, 1, 1]} material={BL.windowDark}>
						<circleGeometry args={[0.16, 18]} />
					</mesh>
				))}
				{/* the passenger pressed to the window next to you */}
				{faceAt === null ? null : <group position={[faceAt, 0.25, R * 0.99]}>
					<mesh scale={[0.75, 1, 1]} material={BL.skin}>
						<circleGeometry args={[0.15, 18]} />
					</mesh>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.04, 0.03, 0.002]} material={BL.pupil}>
							<circleGeometry args={[0.018, 10]} />
						</mesh>
					))}
					<mesh position={[0, -0.05, 0.002]} material={BL.pupil}>
						<circleGeometry args={[0.03, 12, 0, Math.PI]} />
					</mesh>
				</group>}
				{/* tail fin */}
				<mesh position={[L / 2 + 0.2, 2.0, 0]} rotation={[0, 0, 0.5]} material={stripe} castShadow>
					<boxGeometry args={[2.6, 3.2, 0.2]} />
				</mesh>
			</group>
			{/* near wing: top surface at y = 0, swept back */}
			<mesh position={[0.6, -0.12, 2.6]} rotation={[0, -0.35, 0]} material={body} castShadow receiveShadow>
				<boxGeometry args={[3.2, 0.24, 8.5]} />
			</mesh>
			<group position={[-0.4, -0.85, 3.0]}>
				<mesh rotation={[0, 0, Math.PI / 2]} material={BL.engine} castShadow>
					<cylinderGeometry args={[0.55, 0.6, 2.4, 20]} />
				</mesh>
				<mesh position={[-1.21, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={BL.windowDark}>
					<circleGeometry args={[0.5, 20]} />
				</mesh>
			</group>
		</group>
	);
};

/** The lunar surface (a big grey disc with craters) and a few boulders. */
export const MoonSurface: React.FC = () => {
	const craters = useMemo(
		() =>
			Array.from({length: 14}, (_, i) => ({
				x: (random(`cx${i}`) * 2 - 1) * 14,
				z: -random(`cz${i}`) * 20 + 3,
				r: 0.5 + random(`cr${i}`) * 1.6,
			})).filter((c) => Math.hypot(c.x, c.z) > 2.5),
		[],
	);
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} material={BL.moon} receiveShadow>
				<circleGeometry args={[60, 48]} />
			</mesh>
			{craters.map((c, i) => (
				<group key={i} position={[c.x, 0, c.z]}>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={BL.moonDark}>
						<circleGeometry args={[c.r, 24]} />
					</mesh>
					<mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]} material={BL.moon} castShadow receiveShadow>
						<torusGeometry args={[c.r, c.r * 0.12, 8, 28]} />
					</mesh>
				</group>
			))}
			{[
				[-2.6, -1.6, 0.45],
				[3.1, -2.4, 0.6],
				[1.6, -5, 0.8],
			].map(([x, z, s], i) => (
				<mesh key={i} position={[x!, s! * 0.5, z!]} scale={[1.2, 0.8, 1]} material={BL.moonDark} castShadow receiveShadow>
					<dodecahedronGeometry args={[s!, 0]} />
				</mesh>
			))}
		</group>
	);
};

/** A rock to sit on (seat height ≈ 0.45). */
export const SitRock: React.FC = () => (
	<mesh position={[0, 0.22, 0]} scale={[1.3, 0.7, 1]} material={BL.moonDark} castShadow receiveShadow>
		<dodecahedronGeometry args={[0.35, 0]} />
	</mesh>
);
