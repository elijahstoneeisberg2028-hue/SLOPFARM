/**
 * 3D kit: bank-interior props for Money Mistakes #5 "You Bought a Bank With Its Own Loan" — a marble bank lobby
 * (back wall with sign, columns, teller counter with glass), a giant loan application form, a phone ringing in a
 * pocket (with ring waves) and a framed "employee of the month" portrait. Generic only (no real banks or brands).
 * Metres, origin on the floor, front = +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {labelTexture} from './materials';
import {Phone} from './Comedy3D';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.3, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const BM = {
	marble: mat('#EFEBE3', 0.3),
	marbleDark: mat('#D8D1C4', 0.35),
	floorA: mat('#E9E4DA', 0.25),
	wall: mat('#F6EFE2', 0.9),
	wood: mat('#7A4E2D', 0.6),
	woodLight: mat('#A0693E', 0.6),
	brass: mat('#D6A93A', 0.3, 0.85),
	glass: new THREE.MeshStandardMaterial({color: new THREE.Color('#BFE3FF'), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.25}),
	paper: mat('#FFFFFF', 0.8),
	ring: new THREE.MeshStandardMaterial({color: new THREE.Color('#FFD400'), emissive: new THREE.Color('#FFD400'), emissiveIntensity: 1.2, transparent: true, opacity: 0.85}),
	frame: mat('#C9971A', 0.35, 0.8),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 4, r));
	return rounded.get(k)!;
};

/** Multi-line canvas texture (form, portrait captions). */
const docTex = (lines: Array<{t: string; size: number; color?: string; weight?: number; align?: 'left' | 'center'}>, w = 600, h = 800, bg = '#FFFFFF') => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d')!;
	g.fillStyle = bg;
	g.fillRect(0, 0, w, h);
	let y = 30;
	for (const l of lines) {
		g.fillStyle = l.color ?? '#111';
		g.font = `${l.weight ?? 800} ${l.size}px Arial, sans-serif`;
		g.textAlign = l.align === 'left' ? 'left' : 'center';
		g.textBaseline = 'top';
		g.fillText(l.t, l.align === 'left' ? 40 : w / 2, y);
		y += l.size * 1.35;
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
};

/* ------------------------------------------------------------------ lobby */
/** Bank lobby: polished floor, back wall with a big sign, four columns, a teller counter with a glass screen. */
export const BankLobby: React.FC<{sign?: string; width?: number}> = ({sign = 'BANK', width = 9}) => {
	const signTex = useMemo(() => labelTexture(sign, {fg: '#3A2A08', bg: '#E8C25A', face: 'serif', weight: 900, w: 1024, h: 160, size: 110}), [sign]);
	return (
		<group>
			<mesh position={[0, 0.005, 1.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={BM.floorA}>
				<planeGeometry args={[width, 8]} />
			</mesh>
			<mesh position={[0, 2, -2.5]} receiveShadow material={BM.wall}>
				<boxGeometry args={[width, 4, 0.12]} />
			</mesh>
			<mesh position={[0, 3.35, -2.42]}>
				<planeGeometry args={[3.6, 0.56]} />
				<meshStandardMaterial map={signTex} roughness={0.35} metalness={0.4} />
			</mesh>
			{[-3.4, -1.9, 1.9, 3.4].map((x) => (
				<group key={x} position={[x, 0, -2.1]}>
					<mesh position={[0, 1.9, 0]} castShadow material={BM.marble}>
						<cylinderGeometry args={[0.2, 0.22, 3.6, 20]} />
					</mesh>
					<mesh position={[0, 0.08, 0]} material={BM.marbleDark}>
						<boxGeometry args={[0.55, 0.16, 0.55]} />
					</mesh>
					<mesh position={[0, 3.75, 0]} material={BM.marbleDark}>
						<boxGeometry args={[0.55, 0.16, 0.55]} />
					</mesh>
				</group>
			))}
		</group>
	);
};

/** Teller counter (1.1 m tall) with a glass screen and a brass trim; the clerk stands behind it (−Z). */
export const TellerCounter: React.FC<{width?: number}> = ({width = 2.4}) => (
	<group>
		<mesh position={[0, 0.55, 0]} castShadow receiveShadow geometry={rbox(width, 1.1, 0.6, 0.03)} material={BM.wood} />
		<mesh position={[0, 1.12, 0.02]} castShadow geometry={rbox(width + 0.1, 0.06, 0.72, 0.02)} material={BM.marble} />
		<mesh position={[0, 0.55, 0.305]} material={BM.woodLight}>
			<boxGeometry args={[width - 0.2, 0.7, 0.01]} />
		</mesh>
		<mesh position={[0, 1.5, -0.12]} material={BM.glass}>
			<boxGeometry args={[width, 0.7, 0.02]} />
		</mesh>
		<mesh position={[0, 1.86, -0.12]} material={BM.brass}>
			<boxGeometry args={[width + 0.04, 0.04, 0.05]} />
		</mesh>
	</group>
);

/* ------------------------------------------------------------------ loan form */
/** A giant loan application (0.6 × 0.8 m), face +Z, centred on its middle. */
export const LoanForm: React.FC<{purpose?: string; amount?: string; stamp?: boolean}> = ({purpose = 'BUY THIS BANK', amount = '$1,000,000,000', stamp = false}) => {
	const tex = useMemo(
		() =>
			docTex([
				{t: 'LOAN APPLICATION', size: 50, weight: 900},
				{t: ' ', size: 14},
				{t: 'AMOUNT:', size: 34, color: '#666', align: 'left'},
				{t: amount, size: 66, weight: 900, color: '#1B8E3E'},
				{t: ' ', size: 14},
				{t: 'PURPOSE:', size: 34, color: '#666', align: 'left'},
				...(purpose.length > 16 ? purpose.split(/(?<=^\S+\s\S+\s\S+)\s/).map((p) => ({t: p, size: 52, weight: 900, color: '#D62020'})) : [{t: purpose, size: 58, weight: 900, color: '#D62020'}]),
				{t: ' ', size: 20},
				{t: 'SIGNED: ✍️ me', size: 36, align: 'left'},
				...(stamp ? [{t: '✅ APPROVED', size: 64, weight: 900, color: '#1B8E3E'}] : []),
			]),
		[purpose, amount, stamp],
	);
	return (
		<group>
			<mesh castShadow geometry={rbox(0.6, 0.8, 0.01, 0.005)} material={BM.paper} />
			<mesh position={[0, 0, 0.006]}>
				<planeGeometry args={[0.58, 0.78]} />
				<meshBasicMaterial map={tex} toneMapped={false} />
			</mesh>
		</group>
	);
};

/* ------------------------------------------------------------------ ringing phone */
/** A phone buzzing in a pocket: jitters and throws yellow ring waves. Place at hip height. */
export const RingingPhone: React.FC<{frame?: number; ringing?: boolean; scale?: number}> = ({frame = 0, ringing = true, scale = 1.4}) => {
	const j = ringing ? Math.sin(frame * 3.1) * 0.012 : 0;
	return (
		<group position={[j, 0, 0]} rotation={[0, 0, ringing ? Math.sin(frame * 2.3) * 0.15 : 0]}>
			<group scale={scale}>
				<Phone />
			</group>
			{ringing
				? [0, 1, 2].map((i) => {
						const t = (frame * 0.06 + i / 3) % 1;
						return (
							<mesh key={i} position={[0, 0.05, 0.02]} scale={0.08 + t * 0.32} material={BM.ring}>
								<torusGeometry args={[1, 0.05 * (1 - t) + 0.01, 6, 28, Math.PI * 0.9]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

/* ------------------------------------------------------------------ portrait */
/** A painted cartoon bust of the hero (short dark hair, smug grin, coloured shirt) on a sky backdrop. */
const portraitTex = (shirt: string) => {
	const c = document.createElement('canvas');
	c.width = 400;
	c.height = 450;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 0, 450);
	grad.addColorStop(0, '#9FD3F0');
	grad.addColorStop(1, '#E6F4FB');
	g.fillStyle = grad;
	g.fillRect(0, 0, 400, 450);
	// shoulders
	g.fillStyle = shirt;
	g.beginPath();
	g.ellipse(200, 470, 170, 140, 0, Math.PI, 0);
	g.fill();
	// neck + head
	g.fillStyle = '#EFE6D2';
	g.fillRect(172, 280, 56, 60);
	g.beginPath();
	g.ellipse(200, 210, 98, 112, 0, 0, Math.PI * 2);
	g.fill();
	// hair
	g.fillStyle = '#3B2A1E';
	g.beginPath();
	g.ellipse(200, 140, 104, 58, 0, Math.PI, 0);
	g.fill();
	g.fillRect(96, 135, 208, 22);
	// eyes (smug half-lids)
	g.fillStyle = '#111';
	for (const x of [162, 238]) {
		g.beginPath();
		g.ellipse(x, 212, 13, 9, 0, 0, Math.PI * 2);
		g.fill();
	}
	g.strokeStyle = '#111';
	g.lineWidth = 7;
	g.lineCap = 'round';
	for (const x of [162, 238]) {
		g.beginPath();
		g.moveTo(x - 20, 198);
		g.lineTo(x + 20, 202);
		g.stroke();
	}
	// grin
	g.beginPath();
	g.arc(205, 250, 40, 0.15 * Math.PI, 0.8 * Math.PI);
	g.stroke();
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

/** Gold-framed wall portrait with a caption plate (0.95 × 1.15 m). With no `children` it shows a painted hero bust. */
export const WallPortrait: React.FC<{caption?: string; shirt?: string; children?: React.ReactNode}> = ({caption = 'EMPLOYEE OF THE MONTH', shirt = '#3FA7F5', children}) => {
	const cap = useMemo(() => labelTexture(caption, {fg: '#3A2A08', bg: '#E8C25A', face: 'sans', weight: 900, w: 1024, h: 128, size: 72}), [caption]);
	const paint = useMemo(() => portraitTex(shirt), [shirt]);
	return (
		<group>
			<mesh castShadow geometry={rbox(0.95, 1.15, 0.06, 0.02)} material={BM.frame} />
			<mesh position={[0, 0.03, 0.032]}>
				<planeGeometry args={[0.8, 0.9]} />
				{children ? <meshStandardMaterial color="#BFE3F2" roughness={0.9} /> : <meshBasicMaterial map={paint} toneMapped={false} />}
			</mesh>
			<group position={[0, 0.03, 0.04]}>{children}</group>
			<mesh position={[0, -0.72, 0.01]}>
				<planeGeometry args={[1.0, 0.125]} />
				<meshStandardMaterial map={cap} roughness={0.35} metalness={0.4} />
			</mesh>
		</group>
	);
};
