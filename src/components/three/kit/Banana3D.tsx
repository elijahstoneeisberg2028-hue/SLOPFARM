/**
 * 3D kit: props for Money Mistakes #8 "Your Bitcoin Password Was on a Banana": a cartoon monkey (outfits: none,
 * translator in a tiny suit with headphones, lawyer in grey with glasses), a banana (optionally with a password
 * written on it, or bitten), a banana heap, a banana truck and a banana throne.
 * Generic only (no real brands or exchanges). Metres, origin on the floor, front = +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {labelTexture} from './materials';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const BM = {
	fur: mat('#6B4226', 0.9),
	furDark: mat('#4E2F1A', 0.9),
	face: mat('#E8C39E', 0.75),
	ink: mat('#111111', 0.4),
	white: mat('#FFFFFF', 0.3),
	banana: mat('#FFD43B', 0.5),
	bananaDark: mat('#E0B020', 0.55),
	tip: mat('#4A3A20', 0.8),
	suit: mat('#23262E', 0.6),
	grey: mat('#7A7F88', 0.65),
	red: mat('#D62828', 0.5),
	phone: mat('#202227', 0.4, 0.3),
	cushion: mat('#C9353F', 0.85),
	gold: mat('#E3B341', 0.3, 0.85),
	truck: mat('#F7F7F4', 0.5),
	tyre: mat('#1A1A1A', 0.8),
	glass: mat('#8FB8D8', 0.1, 0.2),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 3, r));
	return rounded.get(k)!;
};

/* ------------------------------------------------------------------ banana */
/**
 * A banana (~0.2 m long) curving upwards, lying along X. `bitten` 0..1 removes it from the right-hand end.
 * `text` is written along it in marker (the password).
 */
export const Banana: React.FC<{bitten?: number; text?: string}> = ({bitten = 0, text}) => {
	const arc = 1.35 * (1 - 0.85 * bitten);
	const tex = useMemo(() => (text ? labelTexture(text, {fg: '#111', bg: 'transparent', face: 'sans', weight: 900, w: 512, h: 96, size: 70, italic: true}) : null), [text]);
	const R = 0.1;
	const a0 = -Math.PI / 2 - 0.675;
	return (
		<group position={[0, R, 0]}>
			<mesh rotation={[0, 0, a0]} material={BM.banana} castShadow>
				<torusGeometry args={[R, 0.022, 10, 24, arc]} />
			</mesh>
			{/* stem tip (left) */}
			<mesh position={[Math.cos(a0) * R, Math.sin(a0) * R, 0]} rotation={[0, 0, a0 + Math.PI]} material={BM.tip}>
				<cylinderGeometry args={[0.008, 0.012, 0.03, 8]} />
			</mesh>
			{bitten < 0.02 ? (
				<mesh position={[Math.cos(a0 + arc) * R, Math.sin(a0 + arc) * R, 0]} material={BM.tip}>
					<sphereGeometry args={[0.01, 8, 6]} />
				</mesh>
			) : (
				<mesh position={[Math.cos(a0 + arc) * R, Math.sin(a0 + arc) * R, 0]} rotation={[0, 0, a0 + arc]} material={mat('#FFF4C8', 0.8)}>
					<cylinderGeometry args={[0.02, 0.02, 0.004, 12]} />
				</mesh>
			)}
			{tex && bitten < 0.3 ? (
				<mesh position={[0, -R - 0.002, 0.021]} rotation={[0, 0, 0]}>
					<planeGeometry args={[0.16, 0.03]} />
					<meshBasicMaterial map={tex} transparent toneMapped={false} />
				</mesh>
			) : null}
		</group>
	);
};

/* ------------------------------------------------------------------ monkey */
export type MonkeyArm = {fwd: number; out: number};
export type MonkeyOutfit = 'none' | 'translator' | 'lawyer';
export type MonkeyFace = 'neutral' | 'happy' | 'shocked' | 'smug' | 'chewing';

/** A cartoon monkey (~0.8 m standing). Arms are {fwd, out} angles; `sit` folds the legs forward. Hand props go in `rightHand`/`leftHand`. */
export const Monkey: React.FC<{
	lArm?: MonkeyArm;
	rArm?: MonkeyArm;
	sit?: boolean;
	face?: MonkeyFace;
	outfit?: MonkeyOutfit;
	headphones?: boolean;
	shades?: React.ReactNode;
	crown?: boolean;
	headTurn?: number;
	headTilt?: number;
	frame?: number;
	blink?: boolean;
	rightHand?: React.ReactNode;
	leftHand?: React.ReactNode;
}> = ({lArm = {fwd: 0.1, out: 0.25}, rArm = {fwd: 0.1, out: 0.25}, sit = false, face = 'neutral', outfit = 'none', headphones = false, shades, crown = false, headTurn = 0, headTilt = 0, frame = 0, blink = false, rightHand, leftHand}) => {
	const lift = sit ? -0.17 : 0;
	const jacket = outfit === 'translator' ? BM.suit : outfit === 'lawyer' ? BM.grey : null;
	const eyeS: [number, number, number] = blink ? [1, 0.15, 1] : face === 'shocked' ? [1.3, 1.4, 1] : face === 'smug' ? [1.1, 0.45, 1] : [1, 1, 1];
	const chew = face === 'chewing' ? 0.6 + 0.4 * Math.abs(Math.sin(frame * 0.8)) : 0;
	const Arm: React.FC<{side: 1 | -1; a: MonkeyArm; children?: React.ReactNode}> = ({side, a, children}) => (
		<group position={[side * 0.15, 0.5, 0]} rotation={[0, 0, side * a.out]}>
			<group rotation={[-a.fwd, 0, 0]}>
				<mesh position={[0, -0.15, 0]} material={jacket ?? BM.fur} castShadow>
					<capsuleGeometry args={[0.035, 0.24, 6, 10]} />
				</mesh>
				<group position={[0, -0.31, 0]}>
					<mesh material={BM.face} castShadow>
						<sphereGeometry args={[0.042, 12, 10]} />
					</mesh>
					{children ? <group position={[0, -0.04, 0.02]}>{children}</group> : null}
				</group>
			</group>
		</group>
	);
	return (
		<group position={[0, lift, 0]}>
			{/* legs */}
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.08, 0.24, 0]} rotation={[sit ? -1.45 : 0, 0, 0]}>
					<mesh position={[0, -0.1, 0]} material={jacket && outfit === 'lawyer' ? BM.grey : jacket ?? BM.fur} castShadow>
						<capsuleGeometry args={[0.042, 0.13, 6, 10]} />
					</mesh>
					<mesh position={[0, -0.21, 0.03]} material={BM.face} scale={[1, 0.6, 1.5]}>
						<sphereGeometry args={[0.045, 10, 8]} />
					</mesh>
				</group>
			))}
			{/* tail */}
			<mesh position={[0, 0.22, -0.16]} rotation={[0.3, Math.PI / 2, 0]} material={BM.furDark}>
				<torusGeometry args={[0.13, 0.018, 6, 20, Math.PI * 1.3]} />
			</mesh>
			{/* body */}
			<mesh position={[0, 0.37, 0]} scale={[1, 1.2, 0.85]} material={jacket ?? BM.fur} castShadow receiveShadow>
				<sphereGeometry args={[0.16, 20, 16]} />
			</mesh>
			{jacket ? (
				<group position={[0, 0.44, 0.13]}>
					<mesh rotation={[0.25, 0, Math.PI]} material={BM.white}>
						<coneGeometry args={[0.05, 0.13, 3]} />
					</mesh>
					<mesh position={[0, -0.04, 0.012]} rotation={[0.2, 0, 0]} material={outfit === 'lawyer' ? BM.gold : BM.red}>
						<boxGeometry args={[0.028, 0.14, 0.01]} />
					</mesh>
				</group>
			) : (
				<mesh position={[0, 0.35, 0.08]} scale={[0.8, 1, 0.55]} material={BM.face}>
					<sphereGeometry args={[0.13, 16, 12]} />
				</mesh>
			)}
			<Arm side={-1} a={lArm}>
				{leftHand}
			</Arm>
			<Arm side={1} a={rArm}>
				{rightHand}
			</Arm>
			{/* head */}
			<group position={[0, 0.66, 0]} rotation={[headTilt, headTurn, 0]}>
				<mesh material={BM.fur} castShadow>
					<sphereGeometry args={[0.135, 22, 18]} />
				</mesh>
				{/* face mask: heart-shaped from two ovals + a muzzle */}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.042, 0.02, 0.085]} scale={[1, 1.1, 0.55]} material={BM.face}>
						<sphereGeometry args={[0.065, 14, 12]} />
					</mesh>
				))}
				<mesh position={[0, -0.045, 0.1]} scale={[1.25, 0.85 + chew * 0.15, 0.75]} material={BM.face}>
					<sphereGeometry args={[0.065, 14, 12]} />
				</mesh>
				{/* ears */}
				{[-1, 1].map((s) => (
					<group key={s} position={[s * 0.14, 0.01, 0]}>
						<mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 0.35, 1]} material={BM.fur}>
							<sphereGeometry args={[0.05, 12, 10]} />
						</mesh>
						<mesh position={[s * 0.012, 0, 0.012]} rotation={[0, 0, Math.PI / 2]} scale={[0.75, 0.3, 0.75]} material={BM.face}>
							<sphereGeometry args={[0.05, 12, 10]} />
						</mesh>
					</group>
				))}
				{/* eyes */}
				{[-1, 1].map((s) => (
					<group key={s}>
						<mesh position={[s * 0.042, 0.03, 0.12]} scale={eyeS} material={BM.ink}>
							<sphereGeometry args={[0.018, 10, 8]} />
						</mesh>
						{!blink && face !== 'smug' ? (
							<mesh position={[s * 0.042 + 0.006, 0.037, 0.135]} material={BM.white}>
								<sphereGeometry args={[0.005, 6, 5]} />
							</mesh>
						) : null}
					</group>
				))}
				{/* nostrils + mouth */}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.012, -0.02, 0.152]} material={BM.ink}>
						<sphereGeometry args={[0.005, 6, 5]} />
					</mesh>
				))}
				{face === 'shocked' ? (
					<mesh position={[0, -0.07, 0.145]} scale={[1, 1.3, 0.5]} material={BM.ink}>
						<sphereGeometry args={[0.02, 10, 8]} />
					</mesh>
				) : face === 'chewing' ? (
					<mesh position={[0, -0.07, 0.148]} scale={[1.2, 0.4 + chew * 0.6, 0.4]} material={BM.ink}>
						<sphereGeometry args={[0.02, 10, 8]} />
					</mesh>
				) : (
					<mesh position={[face === 'smug' ? 0.01 : 0, -0.065, 0.142]} rotation={[0, 0, Math.PI + (face === 'smug' ? 0.35 : 0)]} material={BM.ink}>
						<torusGeometry args={[0.03, 0.005, 6, 14, face === 'neutral' ? Math.PI * 0.4 : Math.PI * 0.85]} />
					</mesh>
				)}
				{outfit === 'lawyer' ? (
					<group position={[0, 0.03, 0.15]}>
						{[-1, 1].map((s) => (
							<mesh key={s} position={[s * 0.042, 0, 0]} material={BM.gold}>
								<torusGeometry args={[0.027, 0.004, 6, 18]} />
							</mesh>
						))}
						<mesh material={BM.gold}>
							<boxGeometry args={[0.03, 0.005, 0.005]} />
						</mesh>
					</group>
				) : null}
				{headphones ? (
					<group>
						<mesh position={[0, 0.03, 0]} rotation={[0, 0, 0]} material={BM.phone}>
							<torusGeometry args={[0.15, 0.012, 6, 24, Math.PI]} />
						</mesh>
						{[-1, 1].map((s) => (
							<mesh key={s} position={[s * 0.15, 0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={BM.phone}>
								<cylinderGeometry args={[0.045, 0.045, 0.04, 14]} />
							</mesh>
						))}
					</group>
				) : null}
				{crown ? (
					<group position={[0, 0.13, 0]} rotation={[-0.1, 0, 0.12]}>
						<mesh material={BM.gold}>
							<cylinderGeometry args={[0.07, 0.07, 0.06, 12, 1, true]} />
						</mesh>
						{Array.from({length: 6}, (_, i) => (
							<mesh key={i} position={[Math.cos((i / 6) * 6.28) * 0.07, 0.045, Math.sin((i / 6) * 6.28) * 0.07]} material={BM.gold}>
								<coneGeometry args={[0.014, 0.04, 6]} />
							</mesh>
						))}
					</group>
				) : null}
				{shades}
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------ heaps, truck, throne */
const pileCore = mat('#F2C230', 0.6);
/** A heap of bananas (`level` 0..1 grows it). */
export const BananaHeap: React.FC<{width?: number; depth?: number; maxHeight?: number; level?: number; count?: number; seed?: string; scale?: number}> = ({width = 2, depth = 1.6, maxHeight = 0.9, level = 1, count = 120, seed = 'bh', scale = 1.6}) => {
	const pts = useMemo(
		() =>
			Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}-${i}-${k}`);
				const a = r('a') * Math.PI * 2;
				const d = Math.sqrt(r('d'));
				return {x: Math.cos(a) * d * width * 0.5, z: Math.sin(a) * d * depth * 0.5, d, rot: [(r('b') - 0.5) * 1.6, r('y') * 6.28, (r('c') - 0.5) * 1.6] as [number, number, number]};
			}),
		[count, seed, width, depth],
	);
	const h = Math.max(0.01, level * maxHeight);
	return (
		<group>
			<mesh scale={[width * 0.48, h * 0.95, depth * 0.48]} material={pileCore} castShadow receiveShadow>
				<sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
			</mesh>
			{pts.map((p, i) => (
				<group key={i} position={[p.x, h * Math.sqrt(Math.max(0, 1 - p.d * p.d)) - 0.06, p.z]} rotation={p.rot} scale={scale}>
					<mesh rotation={[0, 0, -Math.PI / 2 - 0.675]} position={[0, 0.1, 0]} material={i % 5 === 0 ? BM.bananaDark : BM.banana} castShadow={i % 4 === 0}>
						<torusGeometry args={[0.1, 0.022, 6, 12, 1.35]} />
					</mesh>
				</group>
			))}
		</group>
	);
};

let truckTex: THREE.CanvasTexture | undefined;
/** A box truck full of bananas (~3 m long, facing +X); `tip` 0..1 raises the tipper bed. */
export const BananaTruck: React.FC<{tip?: number}> = ({tip = 0}) => {
	const side = useMemo(() => new THREE.MeshStandardMaterial({map: (truckTex ??= labelTexture('BANANAS 🍌', {fg: '#111', bg: '#FFD43B', face: 'sans', weight: 900, w: 512, h: 128, size: 72})), roughness: 0.5}), []);
	return (
		<group>
			<mesh position={[1.1, 0.75, 0]} geometry={rbox(0.8, 1.0, 1.4, 0.08)} material={BM.truck} castShadow />
			<mesh position={[1.45, 0.95, 0]} material={BM.glass}>
				<boxGeometry args={[0.12, 0.4, 1.2]} />
			</mesh>
			<group position={[0.65, 0.5, 0]} rotation={[0, 0, tip * 0.6]}>
				<group position={[-0.95, 0.35, 0]}>
					<mesh geometry={rbox(1.9, 0.7, 1.45, 0.05)} material={BM.truck} castShadow />
					<mesh position={[0, 0, 0.73]} material={side}>
						<planeGeometry args={[1.6, 0.4]} />
					</mesh>
					<group position={[0, 0.3, 0]}>
						<BananaHeap width={1.7} depth={1.3} maxHeight={0.45} count={30} seed="truck" scale={1.4} />
					</group>
				</group>
			</group>
			{[-0.9, 1.1].map((x) => [-0.62, 0.62].map((z) => (
				<mesh key={`${x}${z}`} position={[x, 0.22, z]} rotation={[Math.PI / 2, 0, 0]} material={BM.tyre}>
					<cylinderGeometry args={[0.22, 0.22, 0.16, 16]} />
				</mesh>
			)))}
		</group>
	);
};

/** A throne built out of bananas (seat ~0.6 m, back ~1.6 m). */
export const BananaThrone: React.FC = () => (
	<group>
		<BananaHeap width={2.4} depth={1.8} maxHeight={0.6} count={90} seed="throne" />
		<group position={[0, 0.55, -0.45]}>
			<mesh position={[0, 0.5, 0]} geometry={rbox(1.0, 1.2, 0.25, 0.1)} material={BM.cushion} castShadow />
			<mesh position={[0, 1.15, 0]} material={BM.gold}>
				<boxGeometry args={[1.1, 0.1, 0.3]} />
			</mesh>
		</group>
		<mesh position={[0, 0.62, 0.05]} geometry={rbox(0.8, 0.12, 0.6, 0.05)} material={BM.cushion} castShadow />
	</group>
);
