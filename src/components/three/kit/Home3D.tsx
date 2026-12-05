/**
 * 3D kit: home + store props for Money Mistakes "The $5,000 TV" — a big flat TV that can be on, cracked or dead
 * (with sparks), a TV console, a hanging price tag, a couch, a living room (floor, walls, window, rug), a remote,
 * and a store wall of TVs. Generic objects only (no real brands). Metres, origin on the floor, front = +Z.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {labelTexture} from './materials';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.3, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const HM = {
	bezel: mat('#16181D', 0.35, 0.3),
	dead: mat('#0B0C0F', 0.15, 0.2),
	wood: mat('#9B6B43', 0.75),
	woodDark: mat('#6E4A2E', 0.8),
	couch: mat('#4F7CAC', 0.9),
	couchDark: mat('#3D6390', 0.9),
	wallA: mat('#F4E6D2', 0.95),
	wallB: mat('#EBD8BF', 0.95),
	floor: mat('#C89F73', 0.85),
	rug: mat('#E07A5F', 0.95),
	rugEdge: mat('#F2CC8F', 0.95),
	sky: mat('#9ED8FF', 0.4, 0, '#9ED8FF', 0.6),
	frame: mat('#FFFFFF', 0.6),
	remote: mat('#2B2E35', 0.5),
	button: mat('#FF4D4D', 0.4, 0, '#FF4D4D', 0.4),
	spark: mat('#FFF27A', 0.3, 0, '#FFE600', 3),
	smoke: new THREE.MeshStandardMaterial({color: new THREE.Color('#5E6168'), roughness: 1, transparent: true, opacity: 0.75}),
	tag: mat('#FFFFFF', 0.6),
	string: mat('#333333', 0.8),
	store: mat('#E8EEF5', 0.9),
	storeTrim: mat('#2F80ED', 0.6),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 4, r));
	return rounded.get(k)!;
};

/** Colourful "nature documentary" picture for a TV screen (canvas): sky, sun, hills. */
const pictureTex = (seed: number) => {
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 288;
	const g = c.getContext('2d')!;
	const sky = g.createLinearGradient(0, 0, 0, 288);
	sky.addColorStop(0, ['#4FC3F7', '#FF8A65', '#9575CD'][seed % 3]!);
	sky.addColorStop(1, ['#B3E5FC', '#FFE0B2', '#F8BBD0'][seed % 3]!);
	g.fillStyle = sky;
	g.fillRect(0, 0, 512, 288);
	g.fillStyle = '#FFE066';
	g.beginPath();
	g.arc(380, 80, 42, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = '#43A047';
	g.beginPath();
	g.moveTo(0, 230);
	g.quadraticCurveTo(140, 140, 280, 220);
	g.quadraticCurveTo(400, 170, 512, 210);
	g.lineTo(512, 288);
	g.lineTo(0, 288);
	g.fill();
	g.fillStyle = '#2E7D32';
	g.beginPath();
	g.moveTo(0, 260);
	g.quadraticCurveTo(220, 200, 512, 265);
	g.lineTo(512, 288);
	g.lineTo(0, 288);
	g.fill();
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

/** Crack lines (transparent canvas) for a broken screen. */
const crackTex = () => {
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 288;
	const g = c.getContext('2d')!;
	g.strokeStyle = 'rgba(255,255,255,0.9)';
	g.lineWidth = 3;
	const cx = 300;
	const cy = 120;
	for (let i = 0; i < 11; i++) {
		const a = (i / 11) * Math.PI * 2 + random(`ca${i}`) * 0.4;
		let x = cx;
		let y = cy;
		g.beginPath();
		g.moveTo(x, y);
		for (let j = 0; j < 5; j++) {
			x += Math.cos(a + (random(`cj${i}${j}`) - 0.5) * 0.8) * 60;
			y += Math.sin(a + (random(`ck${i}${j}`) - 0.5) * 0.8) * 60;
			g.lineTo(x, y);
		}
		g.stroke();
	}
	g.beginPath();
	g.arc(cx, cy, 26, 0, Math.PI * 2);
	g.stroke();
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

export type TVState = 'on' | 'cracked' | 'dead';

/** A big flat TV (screen centre at y = 0, 1.6 × 0.9 m by default). Put it on a console or a wall. */
export const FlatTV: React.FC<{state?: TVState; width?: number; frame?: number; sparks?: number; smoke?: number; seed?: number}> = ({state = 'on', width = 1.6, frame = 0, sparks = 0, smoke = 0, seed = 0}) => {
	const pic = useMemo(() => pictureTex(seed), [seed]);
	const crack = useMemo(() => crackTex(), []);
	const h = width * 0.5625;
	const flicker = state === 'cracked' ? 0.55 + 0.45 * (Math.floor(frame / 3) % 4 === 0 ? 0 : 1) : 1;
	return (
		<group>
			<mesh castShadow geometry={rbox(width + 0.06, h + 0.06, 0.06, 0.015)} material={HM.bezel} />
			{state === 'dead' ? (
				<mesh position={[0, 0, 0.032]} material={HM.dead}>
					<planeGeometry args={[width, h]} />
				</mesh>
			) : (
				<mesh position={[0, 0, 0.032]}>
					<planeGeometry args={[width, h]} />
					<meshBasicMaterial map={pic} toneMapped={false} color={new THREE.Color(flicker, flicker, flicker)} />
				</mesh>
			)}
			{state !== 'on' ? (
				<mesh position={[0, 0, 0.034]}>
					<planeGeometry args={[width, h]} />
					<meshBasicMaterial map={crack} transparent toneMapped={false} />
				</mesh>
			) : null}
			{sparks > 0
				? Array.from({length: 10}, (_, i) => {
						const t = (frame * 0.09 + i / 10) % 1;
						const a = random(`sp${i}`) * Math.PI * 2;
						return (
							<mesh key={i} position={[0.15 + Math.cos(a) * t * 0.7, 0.05 + Math.sin(a) * t * 0.5 - t * t * 0.4, 0.06 + t * 0.3]} scale={0.022 * sparks * (1 - t)} material={HM.spark}>
								<sphereGeometry args={[1, 6, 6]} />
							</mesh>
						);
					})
				: null}
			{smoke > 0
				? Array.from({length: 5}, (_, i) => {
						const t = (frame * 0.025 + i / 5) % 1;
						return (
							<mesh key={`s${i}`} position={[0.2 + Math.sin(i * 2.1) * 0.15 * t, h / 2 + t * 1.2, -0.05]} scale={(0.08 + t * 0.25) * smoke} material={HM.smoke}>
								<sphereGeometry args={[1, 10, 8]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

/** Low wooden TV console (0.5 m tall); TVs sit at y ≈ 0.5 + their half height. */
export const TVConsole: React.FC<{width?: number}> = ({width = 1.9}) => (
	<group>
		<mesh position={[0, 0.27, 0]} castShadow receiveShadow geometry={rbox(width, 0.42, 0.45, 0.03)} material={HM.wood} />
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * (width / 2 - 0.12), 0.03, 0]} material={HM.woodDark}>
				<boxGeometry args={[0.06, 0.06, 0.4]} />
			</mesh>
		))}
		<mesh position={[0, 0.27, 0.226]} material={HM.woodDark}>
			<boxGeometry args={[width * 0.9, 0.012, 0.005]} />
		</mesh>
	</group>
);

/** A big swinging price tag on a string (tag face +Z). */
export const PriceTag: React.FC<{text: string; frame?: number; size?: number; color?: string}> = ({text, frame = 0, size = 1, color = '#D62020'}) => {
	const tex = useMemo(() => labelTexture(text, {fg: color, bg: '#FFFFFF', face: 'sans', weight: 900, w: 512, h: 256, size: 150, border: '#111111'}), [text, color]);
	return (
		<group rotation={[0, 0, Math.sin(frame * 0.12) * 0.12]} scale={size}>
			<mesh position={[0, -0.12, 0]} material={HM.string}>
				<cylinderGeometry args={[0.004, 0.004, 0.24, 4]} />
			</mesh>
			<mesh position={[0, -0.36, 0]} castShadow geometry={rbox(0.5, 0.25, 0.012, 0.03)} material={HM.tag} />
			<mesh position={[0, -0.36, 0.007]}>
				<planeGeometry args={[0.48, 0.24]} />
				<meshBasicMaterial map={tex} toneMapped={false} />
			</mesh>
		</group>
	);
};

/** A three-seat couch (seat height ≈ 0.45 m), front = +Z. */
export const Couch: React.FC<{width?: number}> = ({width = 2.2}) => (
	<group>
		<mesh position={[0, 0.25, 0]} castShadow receiveShadow geometry={rbox(width, 0.4, 0.9, 0.08)} material={HM.couchDark} />
		{[-1, 0, 1].map((i) => (
			<mesh key={i} position={[(i * width) / 3.3, 0.5, 0.06]} castShadow geometry={rbox(width / 3.4, 0.14, 0.72, 0.06)} material={HM.couch} />
		))}
		<mesh position={[0, 0.72, -0.36]} castShadow geometry={rbox(width, 0.62, 0.2, 0.08)} material={HM.couch} />
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * (width / 2 + 0.08), 0.48, 0]} castShadow geometry={rbox(0.2, 0.55, 0.9, 0.08)} material={HM.couchDark} />
		))}
	</group>
);

/** A TV remote (≈ 0.2 m long), lying along +Y when held up. */
export const Remote: React.FC<{scale?: number; glow?: number}> = ({scale = 1, glow = 0}) => (
	<group scale={scale}>
		<mesh castShadow geometry={rbox(0.055, 0.2, 0.025, 0.012)} material={HM.remote} />
		<mesh position={[0, 0.07, 0.014]} material={HM.button}>
			<cylinderGeometry args={[0.01, 0.01, 0.006, 12]} />
		</mesh>
		{glow > 0 ? <pointLight position={[0, 0, 0.2]} intensity={glow} distance={1.2} color="#FFE680" /> : null}
	</group>
);

/** Living room shell: floor, back wall with window + picture frame, side wall, rug. Interior faces +Z. */
export const LivingRoom: React.FC<{width?: number; depth?: number; height?: number}> = ({width = 7, depth = 6, height = 3}) => (
	<group>
		<mesh position={[0, 0.005, depth / 2 - 1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={HM.floor}>
			<planeGeometry args={[width, depth]} />
		</mesh>
		<mesh position={[0, height / 2, -1]} receiveShadow material={HM.wallA}>
			<boxGeometry args={[width, height, 0.1]} />
		</mesh>
		<mesh position={[-width / 2, height / 2, depth / 2 - 1]} receiveShadow material={HM.wallB}>
			<boxGeometry args={[0.1, height, depth]} />
		</mesh>
		{/* window */}
		<group position={[-2.2, 1.75, -0.94]}>
			<mesh material={HM.frame}>
				<boxGeometry args={[1.3, 1.0, 0.04]} />
			</mesh>
			<mesh position={[0, 0, 0.022]} material={HM.sky}>
				<planeGeometry args={[1.18, 0.88]} />
			</mesh>
			<mesh position={[0, 0, 0.03]} material={HM.frame}>
				<boxGeometry args={[0.04, 0.9, 0.02]} />
			</mesh>
		</group>
		{/* rug */}
		<mesh position={[0, 0.012, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={HM.rugEdge}>
			<planeGeometry args={[3.2, 2.2]} />
		</mesh>
		<mesh position={[0, 0.014, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={HM.rug}>
			<planeGeometry args={[2.9, 1.9]} />
		</mesh>
	</group>
);

/** Electronics store back wall: a pale wall with a blue trim and a grid of glowing TVs. */
export const StoreWall: React.FC<{frame?: number; width?: number}> = ({frame = 0, width = 8}) => (
	<group>
		<mesh position={[0, 1.7, -0.08]} receiveShadow material={HM.store}>
			<boxGeometry args={[width, 3.4, 0.1]} />
		</mesh>
		<mesh position={[0, 3.25, -0.02]} material={HM.storeTrim}>
			<boxGeometry args={[width, 0.22, 0.05]} />
		</mesh>
		{[-2.7, -1.35, 1.35, 2.7].map((x, i) =>
			[1.35, 2.35].map((y, j) => (
				<group key={`${i}${j}`} position={[x, y, 0]}>
					<FlatTV width={1.1} seed={i + j} frame={frame} />
				</group>
			)),
		)}
	</group>
);
