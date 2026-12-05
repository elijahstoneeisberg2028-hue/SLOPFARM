/**
 * 3D kit: a generic cartoon AI robot (no real company's assistant or logo), a trading desk with six
 * screens, and a giant "INVEST EVERYTHING" push button. Made for Money Mistakes #2 but reusable.
 * Kit conventions: metres, origin on the floor, front = +Z, pure functions of props (+ `frame`).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {MAT, labelTexture, lerp} from './materials';

const mat = (c: string, roughness = 0.45, metalness = 0, emissive?: string, ei = 1.2) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const RM = {
	shell: mat('#F3F5F7', 0.32),
	trim: mat('#9AA3AD', 0.3, 0.8),
	visor: mat('#0D1620', 0.15, 0.4),
	cyan: mat('#5FE6FF', 0.3, 0, '#3FD8FF', 1.6),
	red: mat('#FF4B4B', 0.3, 0, '#FF2A2A', 1.8),
	green: mat('#3BE07A', 0.3, 0, '#22C45E', 1.4),
	dark: mat('#20262E', 0.6),
	button: mat('#E8262B', 0.25, 0.05),
	spark: mat('#FFE36E', 0.3, 0, '#FFD21F', 2.4),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 4, r));
	return rounded.get(k)!;
};

export type RobotMood = 'neutral' | 'happy' | 'smug' | 'panic' | 'fried';

const Eye: React.FC<{x: number; mood: RobotMood; frame: number}> = ({x, mood, frame}) => {
	const m = mood === 'panic' || mood === 'fried' ? RM.red : RM.cyan;
	if (mood === 'happy' || mood === 'smug')
		return (
			<mesh position={[x, -0.005, 0]} rotation={[0, 0, 0]} material={m}>
				<torusGeometry args={[0.045, 0.014, 8, 20, Math.PI]} />
			</mesh>
		);
	if (mood === 'fried')
		return (
			<group position={[x, 0, 0]}>
				{[0.78, -0.78].map((r) => (
					<mesh key={r} rotation={[0, 0, r]} material={m}>
						<boxGeometry args={[0.11, 0.022, 0.01]} />
					</mesh>
				))}
			</group>
		);
	const s = mood === 'panic' ? 1.25 + 0.2 * Math.sin(frame * 1.7 + x * 20) : 1;
	return (
		<mesh position={[x, 0, 0]} scale={[s, s, 1]} material={m}>
			<circleGeometry args={[0.042, 20]} />
		</mesh>
	);
};

export type RobotProps = {
	mood?: RobotMood;
	frame?: number;
	/** 0..1 how far each arm is raised (0 = at the side, 1 = straight up). */
	leftArm?: number;
	rightArm?: number;
	/** Arm swing forward (radians), e.g. typing. */
	reach?: number;
	/** Extra spin around Y (radians). */
	spin?: number;
	/** 0..1 sparks flying off the head. */
	sparks?: number;
	/** Worn on the head (head space: front face at z≈0.19), e.g. <Sunglasses/> scaled ×2. */
	headProp?: React.ReactNode;
	/** Bob up and down on its hover base. */
	bob?: number;
	scale?: number;
};

/** A friendly white robot on a hover base, ~1.55 m tall. */
export const Robot: React.FC<RobotProps> = ({mood = 'neutral', frame = 0, leftArm = 0, rightArm = 0, reach = 0, spin = 0, sparks = 0, headProp, bob = 0, scale = 1}) => {
	const antenna = mood === 'panic' || mood === 'fried' ? (Math.floor(frame / 3) % 2 ? RM.red : RM.dark) : RM.cyan;
	const Arm: React.FC<{side: 1 | -1; raise: number}> = ({side, raise}) => (
		<group position={[side * 0.33, 0.97, 0]} rotation={[-reach, 0, side * lerp(0.12, 2.9, raise)]}>
			<mesh position={[0, -0.16, 0]} castShadow material={RM.shell}>
				<capsuleGeometry args={[0.055, 0.22, 6, 12]} />
			</mesh>
			<mesh position={[0, -0.33, 0]} castShadow material={RM.trim}>
				<sphereGeometry args={[0.065, 14, 10]} />
			</mesh>
			{[-1, 1].map((f) => (
				<mesh key={f} position={[f * 0.03, -0.4, 0]} rotation={[0, 0, f * 0.35]} castShadow material={RM.trim}>
					<boxGeometry args={[0.022, 0.08, 0.04]} />
				</mesh>
			))}
		</group>
	);
	const sparkBits = sparks > 0 ? Array.from({length: 10}, (_, i) => {
		const t = ((frame * 0.07 + i / 10) % 1);
		const a = random(`spk${i}`) * Math.PI * 2;
		const r = 0.25 + t * 0.55;
		return <mesh key={i} position={[Math.cos(a) * r, 1.45 + t * 0.5 - t * t * 0.6, Math.sin(a) * r * 0.6 + 0.1]} scale={(1 - t) * sparks} material={RM.spark}><sphereGeometry args={[0.03, 8, 6]} /></mesh>;
	}) : null;
	return (
		<group scale={scale} rotation={[0, spin, 0]}>
			<group position={[0, 0.04 + bob, 0]}>
				{/* hover base */}
				<mesh position={[0, 0.12, 0]} castShadow material={RM.dark}>
					<cylinderGeometry args={[0.2, 0.26, 0.14, 24]} />
				</mesh>
				<mesh position={[0, 0.045, 0]} material={RM.cyan}>
					<cylinderGeometry args={[0.18, 0.18, 0.015, 24]} />
				</mesh>
				{/* body */}
				<mesh position={[0, 0.66, 0]} castShadow receiveShadow geometry={rbox(0.6, 0.72, 0.44, 0.12)} material={RM.shell} />
				<mesh position={[0, 0.7, 0.222]} geometry={rbox(0.36, 0.26, 0.02, 0.05)} material={RM.visor} />
				{[-0.1, 0, 0.1].map((x, i) => (
					<mesh key={x} position={[x, 0.7, 0.236]} material={mood === 'panic' || mood === 'fried' ? RM.red : i === Math.floor(frame / 6) % 3 ? RM.green : RM.cyan}>
						<circleGeometry args={[0.03, 16]} />
					</mesh>
				))}
				<mesh position={[0, 0.3, 0]} material={RM.trim}>
					<cylinderGeometry args={[0.1, 0.16, 0.1, 18]} />
				</mesh>
				<Arm side={-1} raise={leftArm} />
				<Arm side={1} raise={rightArm} />
				{/* neck + head */}
				<mesh position={[0, 1.06, 0]} material={RM.trim}>
					<cylinderGeometry args={[0.06, 0.07, 0.1, 14]} />
				</mesh>
				<group position={[0, 1.3, 0]} rotation={[0, mood === 'panic' ? Math.sin(frame * 1.3) * 0.35 : 0, mood === 'fried' ? 0.25 : 0]}>
					<mesh castShadow receiveShadow geometry={rbox(0.54, 0.4, 0.38, 0.12)} material={RM.shell} />
					<mesh position={[0, 0, 0.181]} geometry={rbox(0.42, 0.26, 0.03, 0.08)} material={RM.visor} />
					<group position={[0, 0.02, 0.2]}>
						<Eye x={-0.1} mood={mood} frame={frame} />
						<Eye x={0.1} mood={mood} frame={frame} />
						{mood === 'panic' ? (
							<mesh position={[0, -0.075, 0]} material={RM.red}>
								<torusGeometry args={[0.025, 0.01, 8, 16]} />
							</mesh>
						) : mood === 'fried' ? (
							<mesh position={[0, -0.075, 0]} material={RM.red}>
								<boxGeometry args={[0.08, 0.012, 0.01]} />
							</mesh>
						) : (
							<mesh position={[0, -0.06, 0]} rotation={[0, 0, Math.PI]} material={RM.cyan}>
								<torusGeometry args={[0.04, 0.01, 8, 16, Math.PI]} />
							</mesh>
						)}
					</group>
					{/* ear discs */}
					{[-1, 1].map((sd) => (
						<mesh key={sd} position={[sd * 0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={RM.trim}>
							<cylinderGeometry args={[0.07, 0.07, 0.04, 18]} />
						</mesh>
					))}
					{/* antenna */}
					<mesh position={[0, 0.27, 0]} material={RM.trim}>
						<cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
					</mesh>
					<mesh position={[0, 0.36, 0]} material={antenna}>
						<sphereGeometry args={[0.04, 14, 10]} />
					</mesh>
					{headProp ? <group position={[0, 0.03, 0.075]} scale={2.05}>{headProp}</group> : null}
				</group>
			</group>
			{sparkBits}
		</group>
	);
};

/** One flat monitor on a stand (front = +Z). */
const Monitor: React.FC<{text: string; sub: string; up: boolean; w?: number}> = ({text, sub, up, w = 0.62}) => {
	const tex = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = 384;
		c.height = 240;
		const g = c.getContext('2d')!;
		g.fillStyle = up ? '#0B2A18' : '#3A0B0E';
		g.fillRect(0, 0, 384, 240);
		g.strokeStyle = up ? '#33E07A' : '#FF4B4B';
		g.lineWidth = 10;
		g.beginPath();
		const pts = up ? [200, 185, 195, 150, 160, 120, 95, 60] : [60, 70, 110, 95, 150, 175, 210, 225];
		pts.forEach((y, i) => (i ? g.lineTo(20 + i * 49, y) : g.moveTo(20, y)));
		g.stroke();
		g.fillStyle = up ? '#33E07A' : '#FF4B4B';
		g.font = '900 64px sans-serif';
		g.textAlign = 'center';
		g.fillText(text, 192, 120);
		g.font = '800 30px sans-serif';
		g.fillStyle = '#FFFFFF';
		g.fillText(sub, 192, 205);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, [text, sub, up]);
	const h = w * 0.62;
	return (
		<group>
			<mesh castShadow material={RM.dark}>
				<boxGeometry args={[w + 0.05, h + 0.05, 0.04]} />
			</mesh>
			<mesh position={[0, 0, 0.022]}>
				<planeGeometry args={[w, h]} />
				<meshBasicMaterial map={tex} toneMapped={false} />
			</mesh>
		</group>
	);
};

export type TradingDeskProps = {
	/** Screens green (up) or red (crash). */
	up?: boolean;
	frame?: number;
	/** Six screen headlines; defaults follow `up`. */
	texts?: string[];
};

/** A desk with a 3×2 wall of trading screens, ~2.4 m wide. The robot stands behind it at z≈-0.6. */
export const TradingDesk: React.FC<TradingDeskProps> = ({up = true, frame = 0, texts}) => {
	const T = texts ?? (up ? ['▲ +27%', 'BUY', '▲ +12%', '▲ +9%', 'BUY', '▲ +31%'] : ['SELL', '▼ -1%', 'SELL ALL', 'SELL', 'PANIC', '▼ SELL']);
	const flick = !up && Math.floor(frame / 4) % 2 === 0;
	return (
		<group>
			<mesh position={[0, 0.74, 0]} castShadow receiveShadow material={MAT.wood}>
				<boxGeometry args={[2.4, 0.08, 0.8]} />
			</mesh>
			{[-1.1, 1.1].map((x) => (
				<mesh key={x} position={[x, 0.36, 0]} castShadow material={RM.dark}>
					<boxGeometry args={[0.08, 0.72, 0.7]} />
				</mesh>
			))}
			<mesh position={[0, 0.79, 0.15]} material={RM.dark}>
				<boxGeometry args={[0.7, 0.025, 0.22]} />
			</mesh>
			{T.map((t, i) => {
				const col = i % 3;
				const row = Math.floor(i / 3);
				const lit = up || !flick || i % 2 === 0;
				return (
					<group key={i} position={[(col - 1) * 0.7, 1.22 + row * 0.46, -0.18]} rotation={[-0.08, (1 - col) * 0.22, 0]}>
						<Monitor text={lit ? t : ''} sub={up ? 'AI FUND' : 'ERROR'} up={up} />
					</group>
				);
			})}
		</group>
	);
};

export type BigButtonProps = {
	/** 0..1 pressed down. */
	press?: number;
	label?: string;
	frame?: number;
};

/** A giant red push button on a pedestal with a yellow label plate (~1.1 m tall). */
export const BigButton: React.FC<BigButtonProps> = ({press = 0, label = 'INVEST EVERYTHING', frame = 0}) => {
	const plate = useMemo(() => labelTexture(label, {fg: '#111111', bg: '#FFD400', face: 'sans', weight: 900, w: 1024, h: 192, size: 78}), [label]);
	const glow = 0.5 + 0.5 * Math.sin(frame * 0.35);
	return (
		<group>
			<mesh position={[0, 0.42, 0]} castShadow receiveShadow material={RM.dark}>
				<cylinderGeometry args={[0.32, 0.4, 0.84, 28]} />
			</mesh>
			<mesh position={[0, 0.86, 0]} castShadow material={RM.trim}>
				<cylinderGeometry args={[0.42, 0.42, 0.06, 28]} />
			</mesh>
			<mesh position={[0, 0.89, 0]} scale={[1, lerp(0.75, 0.18, press), 1]} castShadow material={RM.button}>
				<sphereGeometry args={[0.32, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
			</mesh>
			<mesh position={[0, 0.55, 0.405]} rotation={[-0.09, 0, 0]}>
				<planeGeometry args={[0.72, 0.135]} />
				<meshBasicMaterial map={plate} toneMapped={false} />
			</mesh>
			<pointLight position={[0, 1.2, 0.4]} intensity={0.6 * glow} distance={2.5} color="#FF4040" />
		</group>
	);
};
