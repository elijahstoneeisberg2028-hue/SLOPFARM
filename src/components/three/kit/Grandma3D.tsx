/**
 * 3D kit: props for Money Mistakes #7 "You Skipped 50 Million Birthdays": a high-backed rocking chair, a floor
 * lamp, a dark parlour with a stormy window, knitting, birthday cards (single and in a pastel mountain), a mail
 * truck, a planet with rings of mail trucks, stars, a satellite, a giant pink cheek (it becomes a moon), and a
 * zip-code sign. Generic objects only (no real brands, postal services or places).
 * Metres, origin on the floor, front = +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {labelTexture} from './materials';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1.2) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

export const PASTELS = ['#FF7FA8', '#5DBBFF', '#FFC933', '#6FD86A', '#B489FF', '#FF9F55'];
const GM = {
	wood: mat('#6B4329', 0.7),
	woodDark: mat('#4A2C1A', 0.75),
	cushion: mat('#8E2F3C', 0.9),
	brass: mat('#C9A14A', 0.35, 0.8),
	shade: mat('#F3D9A6', 0.9, 0, '#FFC871', 0.9),
	wall: mat('#5B4B5E', 0.95),
	wallpaper: mat('#6E5A6A', 0.95),
	floor: mat('#4A3426', 0.8),
	rug: mat('#7C2D37', 0.95),
	frame: mat('#B08A3E', 0.4, 0.6),
	yarn: mat('#E05A7A', 0.95),
	needle: mat('#D8DCE0', 0.25, 0.8),
	pastels: PASTELS.map((c) => mat(c, 0.75)),
	white: mat('#F7F7F4', 0.5),
	red: mat('#D93A3A', 0.5),
	blue: mat('#2F6BFF', 0.5),
	dark: mat('#23272E', 0.6),
	tyre: mat('#1A1A1A', 0.8),
	glass: mat('#8FB8D8', 0.1, 0.2),
	cheek: mat('#F59BA6', 0.55),
	gold: mat('#E3B341', 0.3, 0.85),
	panel: mat('#24408F', 0.25, 0.5, '#1B2F78', 0.25),
	steel: mat('#9AA3AD', 0.4, 0.6),
	grass: mat('#7FBF6A', 0.9),
};

const rounded = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	if (!rounded.has(k)) rounded.set(k, new RoundedBoxGeometry(w, h, d, 3, r));
	return rounded.get(k)!;
};

/* ------------------------------------------------------------------ rocking chair */
/** A high-backed wooden rocking chair (back ~1.3 m), seat facing +Z. `rock` = tilt in radians. */
export const RockingChair: React.FC<{rock?: number}> = ({rock = 0}) => (
	<group rotation={[rock, 0, 0]}>
		{/* rockers: arcs under the legs */}
		{[-0.27, 0.27].map((x) => (
			<mesh key={x} position={[x, 0.62, 0.02]} rotation={[0, Math.PI / 2, -Math.PI / 2 - 0.6]} material={GM.woodDark} castShadow>
				<torusGeometry args={[0.6, 0.025, 8, 28, 1.2]} />
			</mesh>
		))}
		{/* legs */}
		{[-0.25, 0.25].map((x) => [-0.22, 0.24].map((z) => <mesh key={`${x}${z}`} position={[x, 0.24, z]} material={GM.wood} castShadow><cylinderGeometry args={[0.025, 0.025, 0.42, 8]} /></mesh>))}
		{/* seat */}
		<mesh position={[0, 0.47, 0.02]} geometry={rbox(0.62, 0.06, 0.56, 0.02)} material={GM.wood} castShadow receiveShadow />
		<mesh position={[0, 0.515, 0.04]} geometry={rbox(0.54, 0.05, 0.48, 0.02)} material={GM.cushion} castShadow />
		{/* tall back */}
		<group position={[0, 0.5, -0.25]} rotation={[-0.16, 0, 0]}>
			{[-0.28, 0.28].map((x) => (
				<mesh key={x} position={[x, 0.45, 0]} material={GM.wood} castShadow>
					<cylinderGeometry args={[0.03, 0.03, 0.95, 8]} />
				</mesh>
			))}
			<mesh position={[0, 0.5, 0]} geometry={rbox(0.56, 0.86, 0.05, 0.02)} material={GM.woodDark} castShadow receiveShadow />
			<mesh position={[0, 0.98, 0]} geometry={rbox(0.7, 0.14, 0.07, 0.04)} material={GM.wood} castShadow />
		</group>
		{/* arms */}
		{[-0.31, 0.31].map((x) => (
			<mesh key={x} position={[x, 0.72, 0.02]} geometry={rbox(0.07, 0.05, 0.56, 0.02)} material={GM.wood} castShadow />
		))}
	</group>
);

/* ------------------------------------------------------------------ lamp */
/** A floor lamp (~1.6 m) with a warm shade and a real light. */
export const FloorLamp: React.FC<{on?: number}> = ({on = 1}) => (
	<group>
		<mesh position={[0, 0.02, 0]} material={GM.brass}>
			<cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
		</mesh>
		<mesh position={[0, 0.78, 0]} material={GM.brass}>
			<cylinderGeometry args={[0.015, 0.015, 1.52, 8]} />
		</mesh>
		<mesh position={[0, 1.55, 0]} material={GM.shade}>
			<cylinderGeometry args={[0.15, 0.26, 0.3, 20, 1, true]} />
		</mesh>
		{on > 0 ? <pointLight position={[0, 1.45, 0]} intensity={9 * on} distance={7} decay={1.6} color="#FFB45E" castShadow={false} /> : null}
	</group>
);

/* ------------------------------------------------------------------ parlour */
const stormTex = () => {
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 320;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 0, 320);
	grad.addColorStop(0, '#2A3352');
	grad.addColorStop(1, '#141826');
	g.fillStyle = grad;
	g.fillRect(0, 0, 256, 320);
	g.fillStyle = 'rgba(160,170,200,0.25)';
	for (let i = 0; i < 6; i++) {
		g.beginPath();
		g.ellipse(40 + i * 40, 60 + (i % 2) * 30, 70, 26, 0, 0, Math.PI * 2);
		g.fill();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};
let stormT: THREE.CanvasTexture | undefined;

/** Grandma's parlour: back wall with a stormy window (flash 0..1 lights it up), side wall, floor, rug and a portrait. */
export const Parlour: React.FC<{width?: number; depth?: number; height?: number; flash?: number; portrait?: string}> = ({width = 6, depth = 5, height = 3, flash = 0, portrait = 'GRANDSON ♥'}) => {
	const winMat = useMemo(() => new THREE.MeshBasicMaterial({map: (stormT ??= stormTex()), toneMapped: false}), []);
	winMat.color = new THREE.Color(1 + flash * 4, 1 + flash * 4, 1 + flash * 4.5);
	const tag = useMemo(() => labelTexture(portrait, {fg: '#3A2A12', bg: '#F3E6C4', face: 'serif', weight: 700, w: 256, h: 64, size: 34}), [portrait]);
	return (
		<group>
			<mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GM.floor} receiveShadow>
				<planeGeometry args={[width, depth]} />
			</mesh>
			<mesh position={[0, 0.012, 0.3]} rotation={[-Math.PI / 2, 0, 0]} material={GM.rug} receiveShadow>
				<circleGeometry args={[1.3, 40]} />
			</mesh>
			{/* back wall with window hole made from 4 panels */}
			<mesh position={[-width / 4 - 0.4, height / 2, -depth / 2]} material={GM.wallpaper} receiveShadow>
				<boxGeometry args={[width / 2 - 0.8, height, 0.1]} />
			</mesh>
			<mesh position={[width / 4 + 0.4, height / 2, -depth / 2]} material={GM.wallpaper} receiveShadow>
				<boxGeometry args={[width / 2 - 0.8, height, 0.1]} />
			</mesh>
			<mesh position={[0, 0.5, -depth / 2]} material={GM.wallpaper}>
				<boxGeometry args={[1.6, 1.0, 0.1]} />
			</mesh>
			<mesh position={[0, height - 0.35, -depth / 2]} material={GM.wallpaper}>
				<boxGeometry args={[1.6, 0.7, 0.1]} />
			</mesh>
			<mesh position={[0, 1.475, -depth / 2 - 0.02]} material={winMat}>
				<planeGeometry args={[1.6, 1.95]} />
			</mesh>
			{/* window cross bars + frame */}
			<mesh position={[0, 1.475, -depth / 2 + 0.04]} material={GM.woodDark}>
				<boxGeometry args={[0.06, 1.95, 0.05]} />
			</mesh>
			<mesh position={[0, 1.475, -depth / 2 + 0.04]} material={GM.woodDark}>
				<boxGeometry args={[1.6, 0.06, 0.05]} />
			</mesh>
			{flash > 0 ? <pointLight position={[0, 1.6, -depth / 2 + 0.6]} intensity={40 * flash} distance={9} decay={1.4} color="#C9D6FF" /> : null}
			{/* side wall with a portrait */}
			<mesh position={[-width / 2, height / 2, 0]} material={GM.wall} receiveShadow>
				<boxGeometry args={[0.1, height, depth]} />
			</mesh>
			<group position={[-width / 2 + 0.07, 1.75, -0.6]} rotation={[0, Math.PI / 2, 0]}>
				<mesh material={GM.frame}>
					<boxGeometry args={[0.7, 0.85, 0.04]} />
				</mesh>
				<mesh position={[0, 0.06, 0.025]} material={GM.pastels[1]}>
					<planeGeometry args={[0.56, 0.58]} />
				</mesh>
				<mesh position={[0, -0.32, 0.025]}>
					<planeGeometry args={[0.6, 0.15]} />
					<meshBasicMaterial map={tag} toneMapped={false} />
				</mesh>
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------ knitting */
/** A yarn ball and two needles (put it in a hand). `knit` 0..1 wiggles the needles. */
export const Knitting: React.FC<{frame?: number; knit?: number}> = ({frame = 0, knit = 1}) => (
	<group>
		<mesh position={[0, 0, 0.05]} material={GM.yarn}>
			<sphereGeometry args={[0.06, 14, 10]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.03, 0.06, 0.05]} rotation={[0.2, 0, s * (0.5 + 0.25 * knit * Math.sin(frame * 0.9 + s))]} material={GM.needle}>
				<cylinderGeometry args={[0.005, 0.005, 0.3, 6]} />
			</mesh>
		))}
	</group>
);

/* ------------------------------------------------------------------ birthday cards */
const bdayCache = new Map<number, THREE.CanvasTexture>();
const bdayFace = (k: number) => {
	if (bdayCache.has(k)) return bdayCache.get(k)!;
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 352;
	const g = c.getContext('2d')!;
	g.fillStyle = PASTELS[k % PASTELS.length]!;
	g.fillRect(0, 0, 256, 352);
	g.fillStyle = '#FFFFFF';
	g.fillRect(14, 14, 228, 324);
	g.fillStyle = PASTELS[(k + 2) % PASTELS.length]!;
	g.beginPath();
	g.ellipse(128, 130, 52, 64, 0, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = '#555';
	g.lineWidth = 3;
	g.beginPath();
	g.moveTo(128, 194);
	g.quadraticCurveTo(110, 230, 132, 262);
	g.stroke();
	g.fillStyle = '#D9415B';
	g.font = '900 40px sans-serif';
	g.textAlign = 'center';
	g.fillText('HAPPY', 128, 296);
	g.fillText('BIRTHDAY', 128, 330);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	bdayCache.set(k, t);
	return t;
};

/** One folded birthday card (0.2 × 0.28 m), half open. */
export const BirthdayCard: React.FC<{k?: number; open?: number}> = ({k = 0, open = 0.5}) => {
	const front = useMemo(() => new THREE.MeshStandardMaterial({map: bdayFace(k), roughness: 0.7}), [k]);
	return (
		<group>
			<mesh position={[0, 0.14, 0]} material={GM.white} castShadow>
				<boxGeometry args={[0.2, 0.28, 0.004]} />
			</mesh>
			<group rotation={[0, -open * 2.2, 0]} position={[-0.1, 0, 0.004]}>
				<mesh position={[0.1, 0.14, 0]} material={front} castShadow>
					<boxGeometry args={[0.2, 0.28, 0.004]} />
				</mesh>
			</group>
		</group>
	);
};

const smallCardGeo = new THREE.BoxGeometry(0.2, 0.004, 0.28);
const pileCore = () => {
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = '#F7C6D6';
	g.fillRect(0, 0, 512, 256);
	for (let i = 0; i < 420; i++) {
		const r = (s: string) => random(`core-${i}-${s}`);
		g.save();
		g.translate(r('x') * 512, r('y') * 256);
		g.rotate(r('a') * 6.28);
		g.fillStyle = PASTELS[i % PASTELS.length]!;
		g.fillRect(-14, -10, 28, 20);
		g.restore();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(3, 2);
	return t;
};
let coreM: THREE.Material | undefined;

/** A pastel mountain of birthday cards. `level` 0..1 grows it. */
export const BirthdayPile: React.FC<{width?: number; depth?: number; maxHeight?: number; level?: number; count?: number; seed?: string}> = ({width = 3, depth = 2.4, maxHeight = 1.6, level = 1, count = 220, seed = 'bday'}) => {
	const pts = useMemo(
		() =>
			Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}-${i}-${k}`);
				const a = r('a') * Math.PI * 2;
				const d = Math.sqrt(r('d'));
				return {x: Math.cos(a) * d * width * 0.5, z: Math.sin(a) * d * depth * 0.5, d, rot: [(r('b') - 0.5) * 1.4, r('y') * 6.28, (r('c') - 0.5) * 1.4] as [number, number, number], m: i % PASTELS.length};
			}),
		[count, seed, width, depth],
	);
	const h = Math.max(0.01, level * maxHeight);
	return (
		<group>
			<mesh position={[0, 0, 0]} scale={[width * 0.5, h, depth * 0.5]} material={(coreM ??= new THREE.MeshStandardMaterial({map: pileCore(), roughness: 0.85}))} receiveShadow castShadow>
				<sphereGeometry args={[0.98, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
			</mesh>
			{pts.map((p, i) => (
				<mesh key={i} geometry={smallCardGeo} material={GM.pastels[p.m]} position={[p.x, h * Math.sqrt(Math.max(0, 1 - p.d * p.d)) + 0.01, p.z]} rotation={p.rot} castShadow={i % 4 === 0} />
			))}
		</group>
	);
};

/* ------------------------------------------------------------------ mail truck */
let mailTex: THREE.CanvasTexture | undefined;
/** A small boxy mail van (~1.6 m long, facing +X). */
export const MailTruck: React.FC = () => {
	const side = useMemo(() => new THREE.MeshStandardMaterial({map: (mailTex ??= labelTexture('MAIL', {fg: '#D93A3A', bg: '#F7F7F4', face: 'sans', weight: 900, w: 256, h: 128, size: 76})), roughness: 0.5}), []);
	return (
		<group>
			<mesh position={[-0.15, 0.6, 0]} geometry={rbox(1.1, 0.8, 0.8, 0.05)} material={GM.white} castShadow />
			<mesh position={[-0.15, 0.62, 0.405]} material={side}>
				<planeGeometry args={[0.8, 0.4]} />
			</mesh>
			<mesh position={[0.55, 0.48, 0]} geometry={rbox(0.4, 0.56, 0.78, 0.05)} material={GM.white} castShadow />
			<mesh position={[0.72, 0.58, 0]} material={GM.glass}>
				<boxGeometry args={[0.08, 0.24, 0.66]} />
			</mesh>
			<mesh position={[-0.05, 0.3, 0]} material={GM.blue}>
				<boxGeometry args={[1.5, 0.06, 0.82]} />
			</mesh>
			{[-0.45, 0.5].map((x) => [-0.38, 0.38].map((z) => (
				<mesh key={`${x}${z}`} position={[x, 0.16, z]} rotation={[Math.PI / 2, 0, 0]} material={GM.tyre}>
					<cylinderGeometry args={[0.15, 0.15, 0.1, 14]} />
				</mesh>
			)))}
		</group>
	);
};

/* ------------------------------------------------------------------ space */
const planetTex = () => {
	const c = document.createElement('canvas');
	c.width = 1024;
	c.height = 512;
	const g = c.getContext('2d')!;
	g.fillStyle = '#2E7BD6';
	g.fillRect(0, 0, 1024, 512);
	g.fillStyle = '#5DBB63';
	for (let i = 0; i < 26; i++) {
		const r = (s: string) => random(`land-${i}-${s}`);
		g.beginPath();
		g.ellipse(r('x') * 1024, 110 + r('y') * 290, 30 + r('w') * 90, 20 + r('h') * 60, r('a') * 3, 0, Math.PI * 2);
		g.fill();
	}
	g.fillStyle = '#FFFFFF';
	g.fillRect(0, 0, 1024, 34);
	g.fillRect(0, 478, 1024, 34);
	g.fillStyle = 'rgba(255,255,255,0.55)';
	for (let i = 0; i < 30; i++) {
		const r = (s: string) => random(`cloud-${i}-${s}`);
		g.beginPath();
		g.ellipse(r('x') * 1024, 60 + r('y') * 390, 40 + r('w') * 70, 8 + r('h') * 10, 0, 0, Math.PI * 2);
		g.fill();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};
let planetM: THREE.Material | undefined;
const atmoM = new THREE.MeshBasicMaterial({color: new THREE.Color('#7CC8FF'), transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false});

/** A cartoon planet of radius 1 (scale it), with a soft atmosphere. `spin` = rotation in radians. */
export const Planet: React.FC<{spin?: number}> = ({spin = 0}) => (
	<group>
		<mesh rotation={[0.2, spin, 0]} material={(planetM ??= new THREE.MeshStandardMaterial({map: planetTex(), roughness: 0.8}))}>
			<sphereGeometry args={[1, 48, 32]} />
		</mesh>
		<mesh scale={1.06} material={atmoM}>
			<sphereGeometry args={[1, 32, 20]} />
		</mesh>
	</group>
);

/** A ring of mail trucks circling a planet of radius `radius` (bumper to bumper). `grow` 0..1 = how much of the ring exists. */
export const TruckRing: React.FC<{radius: number; count?: number; tilt?: [number, number]; frame?: number; speed?: number; grow?: number; truckScale?: number}> = ({radius, count = 48, tilt = [0, 0], frame = 0, speed = 0.004, grow = 1, truckScale = 0.12}) => (
	<group rotation={[tilt[0], 0, tilt[1]]}>
		<group rotation={[0, frame * speed, 0]}>
			{Array.from({length: Math.floor(count * grow)}, (_, i) => {
				const a = (i / count) * Math.PI * 2;
				return (
					<group key={i} position={[Math.cos(a) * radius, 0, -Math.sin(a) * radius]} rotation={[0, a + Math.PI / 2, 0]}>
						<group rotation={[Math.PI / 2, 0, 0]} scale={truckScale}>
							<MailTruck />
						</group>
					</group>
				);
			})}
		</group>
	</group>
);

/** A sphere of background stars. */
export const Stars: React.FC<{count?: number; radius?: number; seed?: string}> = ({count = 600, radius = 120, seed = 'stars'}) => {
	const geo = useMemo(() => {
		const g = new THREE.BufferGeometry();
		const p = new Float32Array(count * 3);
		for (let i = 0; i < count; i++) {
			const u = random(`${seed}u${i}`) * 2 - 1;
			const t = random(`${seed}t${i}`) * Math.PI * 2;
			const s = Math.sqrt(1 - u * u);
			p.set([Math.cos(t) * s * radius, u * radius, Math.sin(t) * s * radius], i * 3);
		}
		g.setAttribute('position', new THREE.BufferAttribute(p, 3));
		return g;
	}, [count, radius, seed]);
	return (
		<points geometry={geo}>
			<pointsMaterial color="#FFFFFF" size={2.2} sizeAttenuation={false} fog={false} toneMapped={false} />
		</points>
	);
};

/** A little gold satellite with two solar panels and a dish (~1 m wide). */
export const Satellite: React.FC<{frame?: number}> = ({frame = 0}) => (
	<group rotation={[0.2, frame * 0.02, 0.15]}>
		<mesh geometry={rbox(0.3, 0.3, 0.3, 0.03)} material={GM.gold} />
		{[-1, 1].map((s) => (
			<group key={s}>
				<mesh position={[s * 0.22, 0, 0]} material={GM.steel}>
					<boxGeometry args={[0.14, 0.02, 0.02]} />
				</mesh>
				<mesh position={[s * 0.5, 0, 0]} material={GM.panel}>
					<boxGeometry args={[0.42, 0.01, 0.26]} />
				</mesh>
			</group>
		))}
		<mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]} material={GM.steel}>
			<coneGeometry args={[0.12, 0.08, 18, 1, true]} />
		</mesh>
		{frame % 30 < 15 ? (
			<mesh position={[0, -0.18, 0]}>
				<sphereGeometry args={[0.025, 8, 6]} />
				<meshBasicMaterial color="#FF3B30" toneMapped={false} />
			</mesh>
		) : null}
	</group>
);

/* ------------------------------------------------------------------ the cheek */
const blushTex = () => {
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 128;
	const g = c.getContext('2d')!;
	g.fillStyle = '#F7A9B2';
	g.fillRect(0, 0, 256, 128);
	const grd = g.createRadialGradient(64, 64, 4, 64, 64, 50);
	grd.addColorStop(0, 'rgba(230,70,100,0.75)');
	grd.addColorStop(1, 'rgba(230,70,100,0)');
	g.fillStyle = grd;
	g.fillRect(0, 0, 256, 128);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};
let cheekM: THREE.Material | undefined;
/** A pinched cheek: a pink sphere of radius 1 (scale it) with a rosy blush on its front (+Z). */
export const Cheek: React.FC<{squish?: number}> = ({squish = 0}) => (
	<mesh scale={[1 + 0.08 * squish, 1 - 0.1 * squish, 1]} rotation={[0, -Math.PI / 2, 0]} material={(cheekM ??= new THREE.MeshStandardMaterial({map: blushTex(), roughness: 0.55}))} castShadow receiveShadow>
		<sphereGeometry args={[1, 40, 28]} />
	</mesh>
);

/** A street sign on a post (~2 m) and a mailbox, for the cheek's own zip code. */
export const ZipSign: React.FC<{text?: string}> = ({text = 'ZIP CODE 00001'}) => {
	const tex = useMemo(() => labelTexture(text, {fg: '#FFFFFF', bg: '#1E7A3C', face: 'sans', weight: 900, w: 512, h: 112, size: 64, border: '#FFFFFF'}), [text]);
	return (
		<group>
			<mesh position={[0, 1, 0]} material={GM.steel} castShadow>
				<cylinderGeometry args={[0.035, 0.035, 2, 8]} />
			</mesh>
			<mesh position={[0, 1.85, 0.04]}>
				<planeGeometry args={[1.3, 0.28]} />
				<meshBasicMaterial map={tex} toneMapped={false} />
			</mesh>
			<group position={[0.6, 0, 0.2]}>
				<mesh position={[0, 0.5, 0]} material={GM.woodDark}>
					<boxGeometry args={[0.06, 1, 0.06]} />
				</mesh>
				<mesh position={[0, 1.08, 0]} material={GM.blue} castShadow>
					<boxGeometry args={[0.22, 0.22, 0.4]} />
				</mesh>
				<mesh position={[0.12, 1.2, -0.08]} material={GM.red}>
					<boxGeometry args={[0.02, 0.18, 0.05]} />
				</mesh>
			</group>
		</group>
	);
};

/** A small round patch of lawn (radius 1; scale it). */
export const Lawn: React.FC = () => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} material={GM.grass} receiveShadow>
		<circleGeometry args={[1, 32]} />
	</mesh>
);
