/**
 * LOOK OVERHAUL step 8: Chewbert's lair, THE GOAT VAULT (docs/LOOK_OVERHAUL.md section 5.7). Part 1 of 2:
 * shared lair materials and goats, the outside (goat-head mountain, petting-zoo entrance, peak silhouette), the
 * Grand Hall (zone 1), the Deal Room (zone 2), the Control Room (zone 3) and the small easter eggs (33-39).
 * Zones 4-6 (money factory, vault, hangar), the lair animations (40-46), the fixed camera spots and the
 * one-line <GoatVault zone=... /> are in LairZones3D.tsx.
 *
 * Built once as a set: each zone sits at its own origin (1 unit = 1 m), open to the camera at +Z, and every moving
 * part is a pure function of `frame` with a start frame where it is an event (`tickAt`, `turnAt`, `lightsAt`,
 * `trapAt`, `moneyAt`, `cheerAt`). Lights fade and flicker smoothly; nothing pops for a single frame.
 * On-screen words are 3D signs in the set (the scoreboard is a real board, not an overlay). No real currency
 * designs: the money is plain green notes, gold coins and "GOAT BUCKS". All opt-in.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, mc, shade} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, HERO, POSES} from './Characters3D';
import {Chewbert} from './Vending3D';
import {Goat, type GoatFace} from './BuyLow3D';
import {GoatStand} from './Moves3D';
import {Briefcase, Banknote, CashBundle, GoldBar} from './Money3D';
import {Instanced, type Inst} from './Areas3D';
import {CeilingHaze} from './Look3D';
import {clamp01, type Vec3} from './materials';

export const FPS = 30;
export const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
export const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
/** A light level that never jumps: quantised to tenths so cached materials stay few. */
export const glow = (c: string, k = 1) => mc(c, 0.5, c, Math.round(clamp01(k) * 30) / 10);
/** Smooth torch flicker: three slow sines, never a one-frame jump. */
export const flicker = (frame: number, seed = 0) => 0.85 + 0.08 * Math.sin(frame * 0.31 + seed) + 0.05 * Math.sin(frame * 0.73 + seed * 2.1) + 0.02 * Math.sin(frame * 1.37 + seed * 3.3);

export const Cyl: React.FC<{p: Vec3; r?: Vec3; rt: number; rb?: number; h: number; c?: string; seg?: number; m?: THREE.Material; open?: boolean}> = ({p, r, rt, rb, h, c = '#888', seg = 18, m, open = false}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg, 1, open]} />
	</mesh>
);
export const Ball: React.FC<{p: Vec3; r: number; c?: string; s?: Vec3 | number; m?: THREE.Material}> = ({p, r, c = '#888', s, m}) => (
	<mesh position={p} scale={s} castShadow receiveShadow material={m ?? mc(c)}>
		<sphereGeometry args={[r, 16, 12]} />
	</mesh>
);

/** Cached additive beam / flat material (light shafts, the moon), quantised so per-frame values reuse a few materials. */
const beamCache = new Map<string, THREE.MeshBasicMaterial>();
export const beamMat = (color: string, opacity: number, additive = true) => {
	const o = Math.round(clamp01(opacity) * 100) / 100;
	const key = `${color}|${o}|${additive}`;
	let m = beamCache.get(key);
	if (!m) {
		m = new THREE.MeshBasicMaterial({color, transparent: o < 1, opacity: o, depthWrite: !additive && o >= 1, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, fog: !additive ? false : true});
		beamCache.set(key, m);
	}
	return m;
};
/** A spotlight aimed at a point (local to its parent group). */
export const AimSpot: React.FC<{p: Vec3; at: Vec3; angle?: number; penumbra?: number; intensity?: number; color?: string; distance?: number; shadow?: boolean}> = ({p, at, angle = 0.4, penumbra = 0.5, intensity = 100, color = '#FFFFFF', distance = 60, shadow = false}) => {
	const light = useRef<THREE.SpotLight>(null);
	const tgt = useRef<THREE.Object3D>(null);
	useLayoutEffect(() => {
		if (light.current && tgt.current) light.current.target = tgt.current;
	});
	return (
		<group>
			<spotLight ref={light} position={p} angle={angle} penumbra={penumbra} intensity={intensity} color={color} distance={distance} decay={1.4} castShadow={shadow} />
			<object3D ref={tgt} position={at} />
		</group>
	);
};

/** Inside-facing material for a room box (we look at the box from inside), cached. */
const inCache = new Map<string, THREE.Material>();
export const inMat = (color: string, rough = 0.9, metal = 0) => {
	const key = `${color}|${rough}|${metal}`;
	let m = inCache.get(key);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, side: THREE.BackSide});
		inCache.set(key, m);
	}
	return m;
};
export const HIDDEN = new THREE.MeshBasicMaterial({visible: false});
/** Box face order is +X, -X, +Y, -Y, +Z, -Z: the front (+Z) face is hidden so the camera sees in. */
export const roomFaces = (side: THREE.Material, ceiling: THREE.Material, floor: THREE.Material, back: THREE.Material, left?: THREE.Material) => [side, left ?? side, ceiling, floor, HIDDEN, back];

/* ═════════════════ lair materials ═════════════════ */
export const LM = {
	gold: new THREE.MeshStandardMaterial({color: '#E8B830', roughness: 0.22, metalness: 1, emissive: '#3A2400', emissiveIntensity: 0.25}),
	goldDark: new THREE.MeshStandardMaterial({color: '#B8861E', roughness: 0.35, metalness: 1}),
	marble: new THREE.MeshStandardMaterial({color: '#0C0B10', roughness: 0.07, metalness: 0.55}),
	velvet: new THREE.MeshStandardMaterial({color: '#7A1220', roughness: 0.95}),
	hay: new THREE.MeshStandardMaterial({color: '#E2C060', roughness: 1}),
	steel: new THREE.MeshStandardMaterial({color: '#7E848C', roughness: 0.35, metalness: 0.9}),
	darkSteel: new THREE.MeshStandardMaterial({color: '#3A3E46', roughness: 0.5, metalness: 0.7}),
	glass: new THREE.MeshPhysicalMaterial({color: '#BFDDEA', roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false}),
	mirror: new THREE.MeshStandardMaterial({color: '#9AA2AA', roughness: 0.05, metalness: 1, transparent: true, opacity: 0.55}),
	note: new THREE.MeshStandardMaterial({color: '#7DB07A', roughness: 0.85}),
	noteDark: new THREE.MeshStandardMaterial({color: '#4E7E4C', roughness: 0.85}),
};
let rockCache: THREE.MeshStandardMaterial | null = null;
/** Carved rock with gold veins (zone 1, item 1). The veins glow faintly so they read in the dark. */
export const rockMat = () => {
	if (rockCache) return rockCache;
	const c = document.createElement('canvas');
	c.width = c.height = 512;
	const g = c.getContext('2d')!;
	g.fillStyle = '#3A3230';
	g.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 1400; i++) {
		const v = 40 + Math.floor(rnd('rock', i) * 40);
		g.fillStyle = `rgba(${v + 10},${v},${v - 4},0.5)`;
		g.fillRect(rnd('rock', i + 1) * 512, rnd('rock', i + 2) * 512, 4 + rnd('rock', i + 3) * 30, 3 + rnd('rock', i + 4) * 14);
	}
	const e = document.createElement('canvas');
	e.width = e.height = 512;
	const ge = e.getContext('2d')!;
	ge.fillStyle = '#000';
	ge.fillRect(0, 0, 512, 512);
	for (const [ctx, col, w] of [
		[g, '#D9A93A', 3],
		[ge, '#FFC040', 2],
	] as const) {
		ctx.strokeStyle = col;
		ctx.lineWidth = w;
		for (let k = 0; k < 9; k++) {
			ctx.beginPath();
			let x = rnd('vein', k) * 512;
			let y = 0;
			ctx.moveTo(x, y);
			while (y < 512) {
				x += (rnd('vein', k * 50 + y) - 0.5) * 60;
				y += 20 + rnd('vein', k * 70 + y) * 30;
				ctx.lineTo(x, y);
			}
			ctx.stroke();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(4, 2);
	const te = new THREE.CanvasTexture(e);
	te.wrapS = te.wrapT = THREE.RepeatWrapping;
	te.repeat.set(4, 2);
	rockCache = new THREE.MeshStandardMaterial({map: t, roughness: 0.9, emissive: '#FFFFFF', emissiveMap: te, emissiveIntensity: 0.35, side: THREE.BackSide});
	return rockCache;
};

/** Turns everything inside it to polished gold (statues, trophies). The child should be still (fixed frame). */
export const Gilded: React.FC<{children: React.ReactNode; m?: THREE.Material}> = ({children, m = LM.gold}) => {
	const ref = useRef<THREE.Group>(null);
	useLayoutEffect(() => {
		ref.current?.traverse((o) => {
			if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = m;
		});
	});
	return <group ref={ref}>{children}</group>;
};

/* ═════════════════ goats on the payroll ═════════════════ */
/** Head centre of the kit goat (BuyLow3D Goat), for hats and headsets. */
export const GOAT_HEAD: Vec3 = [0, 0.84, 0.36];
const HardHat: React.FC = () => (
	<group position={[GOAT_HEAD[0], GOAT_HEAD[1] + 0.09, GOAT_HEAD[2] + 0.02]}>
		<mesh castShadow material={mc('#F2C14E', 0.5)} scale={[1, 0.7, 1.1]}>
			<sphereGeometry args={[0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
		</mesh>
		<Cyl p={[0, 0, 0.02]} rt={0.14} h={0.015} c="#F2C14E" />
	</group>
);
const GoatHeadset: React.FC = () => (
	<group position={GOAT_HEAD}>
		<mesh rotation={[0, Math.PI / 2, 0]}>
			<torusGeometry args={[0.1, 0.01, 6, 16, Math.PI]} />
			<meshStandardMaterial color="#1A1A1A" />
		</mesh>
		<B p={[0.09, -0.02, 0.06]} s={[0.01, 0.01, 0.12]} r={[0, 0.4, 0]} c="#1A1A1A" />
		<Ball p={[0.06, -0.06, 0.13]} r={0.015} c="#1A1A1A" />
	</group>
);
const LabCoat: React.FC = () => (
	<group>
		<B p={[0, 0.55, 0]} s={[0.3, 0.26, 0.66]} c="#F4F4F0" />
		<B p={[0, 0.42, 0.25]} s={[0.24, 0.16, 0.02]} c="#E8E8E4" />
	</group>
);
/**
 * One of Chewbert's staff: a kit goat with an optional hard hat, headset or lab coat, typing (head bobbing), walking,
 * or cheering (rears up on its hind legs at `cheerAt`, item 43).
 */
export const Henchgoat: React.FC<{p: Vec3; f?: number; frame: number; i?: number; hat?: 'hard' | 'headset' | 'none'; coat?: boolean; typing?: boolean; cheerAt?: number; face?: GoatFace; mouth?: React.ReactNode; scale?: number}> = ({p, f = 0, frame, i = 0, hat = 'none', coat = false, typing = false, cheerAt, face, mouth, scale = 1}) => {
	const t = cheerAt === undefined ? -1 : frame - cheerAt;
	const rise = t < 0 ? 0 : smooth(t / 10) * (1 - smooth((t - 50) / 12));
	const tilt = typing ? 0.25 + Math.max(0, Math.sin(frame * 0.5 + i * 1.7)) * 0.12 : 0;
	const body = (
		<group>
			<Goat frame={frame + i * 7} face={face ?? (rise > 0.3 ? 'shout' : 'chew')} headTilt={tilt - rise * 0.3} blink={(frame + i * 17) % 80 < 3} mouth={mouth} />
			{hat === 'hard' ? <HardHat /> : hat === 'headset' ? <GoatHeadset /> : null}
			{coat ? <LabCoat /> : null}
		</group>
	);
	return (
		<group position={p} rotation={[0, f, 0]} scale={scale}>
			{rise > 0.001 ? <GoatStand rise={rise} wobble={rise * Math.sin(frame * 0.4 + i) * 0.05}>{body}</GoatStand> : body}
		</group>
	);
};
/** A tiny crown, tilted, for one of Chewbert's horns. */
export const Crown: React.FC<{p?: Vec3; tilt?: number; s?: number}> = ({p = [0.06, 0.98, 0.32], tilt = 0.5, s = 1}) => (
	<group position={p} rotation={[0, 0, tilt]} scale={s}>
		<Cyl p={[0, 0, 0]} rt={0.05} h={0.035} m={LM.gold} seg={12} open />
		{Array.from({length: 5}, (_, k) => (
			<mesh key={k} position={[Math.cos((k / 5) * Math.PI * 2) * 0.05, 0.03, Math.sin((k / 5) * Math.PI * 2) * 0.05]} material={LM.gold}>
				<coneGeometry args={[0.012, 0.035, 4]} />
			</mesh>
		))}
		<Ball p={[0, 0.0, 0.052]} r={0.008} c="#C0392B" />
	</group>
);

/* ═════════════════ outside ═════════════════ */
/**
 * The mountain on the edge of the skyline (outside view): a grassy peak with a giant goat head carved in the rock
 * face, eyes that glow yellow at night and a mouth that is the hangar door (`door` 0 shut -> 1 open). Faces +Z.
 * Base radius 160 m, 140 m tall; the mouth is at about y 55, z +95.
 */
export const GoatMountain: React.FC<{p?: Vec3; frame: number; night?: boolean; door?: number; moon?: boolean; silhouette?: boolean}> = ({p = [0, 0, 0], frame, night = false, door = 0, moon = false, silhouette = false}) => {
	const R = 160;
	const Hm = 140;
	const faceZ = (y: number) => R * (1 - y / Hm);
	const eye = night ? 0.6 + 0.4 * flicker(frame) : 0.1;
	const d = smooth(door);
	return (
		<group position={p}>
			<mesh position={[0, Hm / 2, 0]} castShadow receiveShadow material={mc('#5E7A46', 0.95)}>
				<coneGeometry args={[R, Hm, 48, 6]} />
			</mesh>
			{/* bare rock where the head is carved, as a set of slabs on the slope */}
			<group position={[0, 0, 0]}>
				<mesh position={[0, 62, faceZ(62) - 6]} rotation={[-0.85, 0, 0]} material={mc('#8A7A6A', 0.95)} castShadow>
					<boxGeometry args={[70, 70, 10]} />
				</mesh>
				{/* horns curving back over the head */}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 18, 92, faceZ(92) + 4]} rotation={[0.3, 0, s * 0.6]} castShadow material={mc('#9A8A76', 0.9)}>
						<torusGeometry args={[14, 3.2, 10, 20, Math.PI * 0.9]} />
					</mesh>
				))}
				{/* ears */}
				{[-1, 1].map((s) => (
					<mesh key={`e${s}`} position={[s * 26, 76, faceZ(76) + 4]} rotation={[0, 0, s * 1.2]} scale={[1, 2.2, 0.6]} castShadow material={mc('#8A7A6A')}>
						<sphereGeometry args={[5, 12, 8]} />
					</mesh>
				))}
				{/* eyes */}
				{[-1, 1].map((s) => (
					<group key={`y${s}`} position={[s * 11, 72, faceZ(72) + 6]}>
						<mesh scale={[1.6, 0.8, 0.4]} material={glow('#FFD23A', eye)}>
							<sphereGeometry args={[4, 16, 10]} />
						</mesh>
						<B p={[0, 0, 1.4]} s={[4.4, 1.2, 0.4]} c="#1A1410" shadow={false} />
					</group>
				))}
				{night ? <pointLight position={[0, 72, faceZ(72) + 20]} color="#FFD23A" intensity={60 * eye} distance={120} decay={1.5} /> : null}
				{/* muzzle and the mouth door */}
				<mesh position={[0, 52, faceZ(52) + 6]} scale={[1.4, 1, 0.8]} castShadow material={mc('#7A6A5A')}>
					<sphereGeometry args={[14, 18, 12]} />
				</mesh>
				<group position={[0, 46, faceZ(46) + 14]}>
					<B p={[0, 0, -0.6]} s={[26, 10, 1]} c="#0C0A0A" shadow={false} />
					<B p={[0, 2.6 + d * 7, 0]} s={[25, 5, 0.8]} m={LM.darkSteel} />
					<B p={[0, -2.6 - d * 7, 0]} s={[25, 5, 0.8]} m={LM.darkSteel} />
					{Array.from({length: 7}, (_, k) => (
						<mesh key={k} position={[-10.5 + k * 3.5, 0.2 + d * 7, 0.6]} rotation={[0, 0, Math.PI]} material={mc('#EDE7DA')}>
							<coneGeometry args={[1.0, 2.4, 4]} />
						</mesh>
					))}
					{d > 0.05 ? <B p={[0, 0, -0.4]} s={[24, 9 * d, 0.2]} m={glow('#FFC24A', 0.8 * d)} shadow={false} /> : null}
					{night ? <B p={[0, 0, 0.5]} s={[24, 0.5 + 0.3 * d, 0.2]} m={glow('#FFC24A', 0.9)} shadow={false} /> : null}
				</group>
				{/* beard of rock */}
				<mesh position={[0, 34, faceZ(34) + 4]} rotation={[0, 0, Math.PI]} castShadow material={mc('#8A7A6A')}>
					<coneGeometry args={[7, 16, 6]} />
				</mesh>
			</group>
			{/* a few pines on the lower slopes */}
			<Instanced
				shape="cone"
				color="#3E5A34"
				items={useMemo<Inst[]>(
					() =>
						Array.from({length: 60}, (_, k) => {
							const a = rnd('mtn', k) * Math.PI * 2;
							const y = 4 + rnd('mtn', k + 99) * 40;
							const r = R * (1 - y / Hm) + 2;
							return {p: [Math.cos(a) * r, y + 4, Math.sin(a) * r] as Vec3, s: [5, 10, 5] as Vec3};
						}).filter((it) => !(Math.abs(it.p[0]) < 45 && it.p[2] > 0)),
					[],
				)}
			/>
			{/* the lone goat on the peak, and the moon behind it */}
			<group position={[0, Hm - 2, 0]} scale={silhouette ? 9 : 6}>
				<Goat frame={frame} face="chew" />
			</group>
			{moon ? (
				<mesh position={[18, Hm + 30, -260]} material={beamMat('#FFF6DA', 1, false)}>
					<circleGeometry args={[42, 48]} />
				</mesh>
			) : null}
			{night ? (
				<>
					{/* fix 5.5: a cold moonlit rim from behind and a soft blue fill on the face, so the mountain reads as a shape */}
					<directionalLight position={[80, Hm + 160, -320]} color="#B4C8FF" intensity={2.2} />
					<directionalLight position={[-60, Hm + 60, 260]} color="#7F93D8" intensity={0.45} />
					{/* lit lair windows on the slopes either side of the head */}
					{MTN_WINDOWS.map((w, k) => (
						<group key={k} position={[Math.sin(w.a) * (faceZ(w.y) + 0.6), w.y, Math.cos(w.a) * (faceZ(w.y) + 0.6)]} rotation={[0, w.a, 0]}>
							<B p={[0, 0, 0]} s={[w.w, w.w * 0.7, 0.4]} m={glow('#FFC86A', 0.75 + 0.25 * flicker(frame + k * 13))} shadow={false} />
						</group>
					))}
					<pointLight position={[0, 46, faceZ(46) + 26]} color="#FFC24A" intensity={30 + 60 * d} distance={90} decay={1.4} />
				</>
			) : null}
		</group>
	);
};
/** Window spots on the mountain (angle round the cone, height, size), kept off the carved head. */
const MTN_WINDOWS: Array<{a: number; y: number; w: number}> = Array.from({length: 18}, (_, k) => {
	const side = k % 2 ? 1 : -1;
	return {a: side * (0.6 + rnd('mtnw', k) * 0.5), y: 14 + rnd('mtnw', k + 40) * 46, w: 2.2 + rnd('mtnw', k + 80) * 1.6};
});
/** The hidden entrance: an ordinary petting zoo with a FREE HUGS sign; at `liftAt` the feeding trough lifts to show a slide down. */
export const PettingZoo: React.FC<{p?: Vec3; frame: number; liftAt?: number}> = ({p = [0, 0, 0], frame, liftAt}) => {
	const lift = liftAt === undefined ? 0 : smooth((frame - liftAt) / 24);
	return (
		<group position={p}>
			<B p={[0, 0.01, 0]} s={[10, 0.02, 8]} c="#8A6A44" shadow={false} />
			{Array.from({length: 18}, (_, k) => {
				const side = Math.floor(k / 6);
				const u = (k % 6) / 5;
				const pos: Vec3 = side === 0 ? [-5 + u * 10, 0.5, -4] : side === 1 ? [-5, 0.5, -4 + u * 8] : [5, 0.5, -4 + u * 8];
				return <B key={k} p={pos} s={[0.12, 1.0, 0.12]} c="#C9A877" />;
			})}
			{[-4, 0, 4].map((z) => [-5, 5].map((x) => <B key={`${x}${z}`} p={[x, 0.85, z * 0.5]} s={[0.08, 0.1, 8]} c="#C9A877" />))}
			<B p={[0, 0.85, -4]} s={[10, 0.1, 0.08]} c="#C9A877" />
			<B p={[0, 0.55, -4]} s={[10, 0.1, 0.08]} c="#C9A877" />
			<group position={[0, 0, -4.4]}>
				<B p={[-1.8, 1.2, 0]} s={[0.12, 2.4, 0.12]} c="#8A6A44" />
				<B p={[1.8, 1.2, 0]} s={[0.12, 2.4, 0.12]} c="#8A6A44" />
				<Sign p={[0, 2.2, 0.08]} w={3.4} h={0.8} text="FREE HUGS" opts={{fg: '#C0392B', bg: '#FFF6E2', face: 'sans', weight: 900}} />
			</group>
			{[
				[-2.6, 1.6, 0.6],
				[2.2, -1.0, -2.2],
				[-1.0, -2.0, 2.4],
			].map(([x, z, f], k) => (
				<group key={k} position={[x!, 0, z!]} rotation={[0, f!, 0]}>
					<Goat frame={frame + k * 11} face="chew" headTilt={0.3 + 0.1 * Math.sin(frame * 0.05 + k)} blink={(frame + k * 13) % 70 < 3} />
				</group>
			))}
			{/* the trough and the slide under it */}
			<group position={[1.6, 0, 1.6]}>
				<B p={[0, -0.6, 0]} s={[1.4, 1.2, 0.8]} c="#0A0806" shadow={false} />
				<mesh position={[0, -0.5, 0.0]} rotation={[0.7, 0, 0]} material={mc('#E0B43A', 0.3)}>
					<cylinderGeometry args={[0.45, 0.45, 1.6, 16, 1, true, Math.PI / 2, Math.PI]} />
				</mesh>
				<group position={[0, 0.3 + lift * 1.6, 0]} rotation={[lift * 0.3, 0, 0]}>
					<B p={[0, 0, 0]} s={[1.5, 0.5, 0.9]} c="#7A5A3A" />
					<B p={[0, 0.26, 0]} s={[1.3, 0.04, 0.7]} m={LM.hay} />
				</group>
				{lift > 0.02 ? <pointLight position={[0, -0.3, 0]} color="#FFC24A" intensity={4 * lift} distance={4} /> : null}
			</group>
		</group>
	);
};

/* ═════════════════ zone 1: the Grand Hall ═════════════════ */
export const HALL = {w: 60, d: 76, h: 30, throneZ: -22};
/** Rock walls and the black marble floor (1). An inside-out box: the front (+Z) side is left open for the camera. */
const Cavern: React.FC<{w: number; d: number; h: number}> = ({w, d, h}) => (
	<group>
		<mesh position={[0, h / 2, 0]} material={roomFaces(rockMat(), rockMat(), HIDDEN, rockMat())} receiveShadow>
			<boxGeometry args={[w, h, d]} />
		</mesh>
		<mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={LM.marble}>
			<planeGeometry args={[w, d]} />
		</mesh>
	</group>
);
/**
 * The Hay Throne (2): stacked gold bars, a hay-bale seat, steps made of giant gold coins, a goat-head crest, and
 * Chewbert on top chewing with a tiny crown tilted on one horn. `turnAt` spins the seat round to face the camera (41).
 * About 8 m tall; the seat top is at y 5.2.
 */
export const HayThrone: React.FC<{frame: number; turnAt?: number; chewbert?: boolean; face?: GoatFace}> = ({frame, turnAt, chewbert = true, face}) => {
	const turnT = turnAt === undefined ? 1 : smooth((frame - turnAt) / 45);
	const spin = Math.PI * (1 - turnT);
	const bars = useMemo<Inst[]>(() => {
		const out: Inst[] = [];
		for (let y = 0; y < 8; y++)
			for (let x = 0; x < 9 - Math.floor(y / 2); x++) {
				const n = 9 - Math.floor(y / 2);
				out.push({p: [(x - (n - 1) / 2) * 0.62, 0.13 + y * 0.26, -0.6 + (y % 2 ? 0.1 : 0)], s: [0.58, 0.24, 1.6], c: y % 2 ? '#E0B030' : '#EFC444'});
			}
		return out;
	}, []);
	return (
		<group>
			{/* coin steps */}
			{Array.from({length: 7}, (_, k) => (
				<Cyl key={k} p={[0, 0.15 + k * 0.3, 3.4 - k * 0.42]} rt={2.6 - k * 0.18} h={0.3} m={k % 2 ? LM.gold : LM.goldDark} seg={36} />
			))}
			<group position={[0, 2.1, 0]}>
				<Instanced items={bars} color="#FFFFFF" />
				<group position={[0, 2.1, 0]} rotation={[0, spin, 0]}>
					{/* hay seat */}
					<B p={[0, 0.5, 0.2]} s={[2.2, 1.0, 1.6]} m={LM.hay} />
					{[-0.4, 0.4].map((y) => (
						<B key={y} p={[0, 0.5 + y * 0.6, 1.01]} s={[2.24, 0.05, 0.02]} c="#9A7A30" shadow={false} />
					))}
					{/* backrest: tall gold bars and a goat-head crest */}
					{Array.from({length: 7}, (_, k) => (
						<B key={k} p={[-1.2 + k * 0.4, 2.4 + Math.sin((k / 6) * Math.PI) * 0.9, -0.7]} s={[0.36, 3 + Math.sin((k / 6) * Math.PI) * 1.8, 0.3]} m={LM.gold} />
					))}
					<group position={[0, 5.6, -0.5]} scale={2.6}>
						<Gilded>
							<Goat frame={0} face="smug" />
						</Gilded>
					</group>
					{[-1.4, 1.4].map((x) => (
						<group key={x} position={[x, 1.2, 0.2]}>
							<B p={[0, 0, 0]} s={[0.4, 0.4, 1.8]} m={LM.gold} />
							<Ball p={[0, 0.1, 0.9]} r={0.28} m={LM.gold} />
						</group>
					))}
					{chewbert ? (
						<group position={[0, 1.0, 0.25]}>
							<Chewbert frame={frame} face={face} hd />
							<Crown />
						</group>
					) : null}
				</group>
			</group>
		</group>
	);
};
/**
 * The Money Mountain (3): a hill of cash bundles and coins behind the throne, taller than a house, with a few notes
 * sliding down its sides now and then (each note fades in at the top and out at the foot). `moneyAt` sends a new
 * bundle down the chute onto the top (44).
 */
export const MoneyMountain: React.FC<{p?: Vec3; frame: number; moneyAt?: number; seed?: string}> = ({p = [0, 0, 0], frame, moneyAt, seed = 'mm'}) => {
	const R = 11;
	const Hh = 9;
	const items = useMemo(() => {
		const notes: Inst[] = [];
		const coins: Inst[] = [];
		for (let k = 0; k < 900; k++) {
			const a = rnd(seed, k) * Math.PI * 2;
			const r = Math.sqrt(rnd(seed, k + 1000)) * R;
			const y = Hh * (1 - r / R) * (0.92 + rnd(seed, k + 2000) * 0.1);
			const slope = Math.atan(Hh / R);
			if (k % 3)
				notes.push({p: [Math.cos(a) * r, y, Math.sin(a) * r], s: [0.8, 0.2, 0.36], r: [rnd(seed, k + 3000) * 0.4 - 0.2 + slope * Math.sin(a), rnd(seed, k + 4000) * Math.PI, -slope * Math.cos(a)], c: k % 2 ? '#7DB07A' : '#6A9E68'});
			else coins.push({p: [Math.cos(a) * r, y + 0.05, Math.sin(a) * r], s: [0.28, 0.06, 0.28], r: [rnd(seed, k + 5000), 0, rnd(seed, k + 6000)], c: '#E8B830'});
		}
		return {notes, coins};
	}, [seed]);
	const slides = Array.from({length: 6}, (_, k) => {
		const cyc = 120;
		const t = ((frame + k * 37) % cyc) / cyc;
		const a = rnd(`${seed}sl`, k) * Math.PI * 1.2 - Math.PI * 0.1;
		const r = 1 + t * (R - 1);
		const y = Hh * (1 - r / R) + 0.25;
		const fade = smooth(t / 0.1) * smooth((1 - t) / 0.1);
		return (
			<group key={k} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[0, -a + Math.PI / 2, -Math.atan(Hh / R) + Math.sin(frame * 0.2 + k) * 0.1]} scale={fade}>
				<B p={[0, 0, 0]} s={[0.8, 0.02, 0.36]} m={LM.note} shadow={false} />
			</group>
		);
	});
	const drop = moneyAt === undefined ? -1 : frame - moneyAt;
	return (
		<group position={p}>
			<mesh position={[0, Hh / 2 - 0.2, 0]} material={LM.noteDark}>
				<coneGeometry args={[R - 0.3, Hh - 0.4, 32]} />
			</mesh>
			<Instanced items={items.notes} color="#FFFFFF" />
			<Instanced items={items.coins} shape="cyl" color="#FFFFFF" />
			{slides}
			{/* the chute from the ceiling, and a bundle arriving (44) */}
			<group position={[3, Hh + 7, 0]}>
				<mesh rotation={[0, 0, 0.5]} material={LM.steel}>
					<cylinderGeometry args={[0.9, 0.9, 14, 16, 1, true, 0, Math.PI]} />
				</mesh>
				{drop >= 0 && drop < 60 ? (
					<group position={[-Math.min(1, drop / 30) * 3.4, -Math.min(1, drop / 30) * 6.6 + (drop > 30 ? -smooth((drop - 30) / 10) * 0.6 : 0), 0]} rotation={[0, Math.min(drop, 30) * 0.05, 0.5 * (1 - smooth((drop - 30) / 8))]} scale={smooth(drop / 4)}>
						<group scale={8}>
							<CashBundle seed={3} />
						</group>
					</group>
				) : drop >= 60 ? (
					<group position={[-3.4, -7.2, 0]} rotation={[0, 1.5, 0]} scale={8}>
						<CashBundle seed={3} />
					</group>
				) : null}
			</group>
		</group>
	);
};
/** One flip digit: shows `from` until `at`, then the top half folds down over 8 frames to show `to` (a clack). */
const FlipDigit: React.FC<{p: Vec3; from: number; to: number; at: number; frame: number; w?: number; h?: number; color?: string}> = ({p, from, to, at, frame, w = 2.6, h = 3.6, color = '#FFFFFF'}) => {
	const t = clamp01((frame - at) / 8);
	const half = h / 2;
	const opts = {fg: color, bg: '#14161C', face: 'sans' as const, weight: 900};
	const showTo = t >= 1;
	// the folding flap: first half shows the old top folding down, second half shows the new bottom landing
	const a = t * Math.PI;
	return (
		<group position={p}>
			<B p={[0, 0, -0.08]} s={[w + 0.2, h + 0.2, 0.12]} c="#22252C" />
			<Sign p={[0, 0, 0]} w={w} h={h} text={String(showTo ? to : t > 0 ? to : from)} opts={opts} lit />
			{t > 0 && t < 1 ? (
				<group position={[0, 0, 0.04]}>
					<group rotation={[a, 0, 0]}>
						<group position={[0, a < Math.PI / 2 ? half / 2 : -half / 2, 0]} rotation={[a < Math.PI / 2 ? 0 : Math.PI, 0, 0]}>
							<mesh material={mc('#1C1F26', 0.6)}>
								<planeGeometry args={[w, half]} />
							</mesh>
							<Sign p={[0, 0, 0.005]} w={w * 0.98} h={half * 0.98} text={a < Math.PI / 2 ? String(from) : String(to)} opts={{...opts, size: 1.6}} lit />
						</group>
					</group>
				</group>
			) : null}
			<B p={[0, 0, 0.02]} s={[w, 0.05, 0.02]} c="#0A0A0A" shadow={false} />
		</group>
	);
};
/**
 * The stadium-size scoreboard (4): YOU 0 | GOAT N hanging from the ceiling on chains. At `tickAt` the GOAT number
 * flips from N-1 to N with a clack and the whole board gives one small swing on its chains (42). Two spotlights
 * sweep across it slowly.
 */
export const GiantScoreboard: React.FC<{p?: Vec3; frame: number; goat: number; you?: number; tickAt?: number}> = ({p = [0, 22, -10], frame, goat, you = 0, tickAt}) => {
	const at = tickAt ?? -1e6;
	const t = frame - at;
	const swing = t > 0 ? Math.sin(t * 0.22) * 0.05 * Math.exp(-t / 40) : 0;
	const g0 = Math.max(0, goat - 1);
	const digits = (n: number) => String(n).padStart(2, '0').split('').map(Number);
	const from = digits(tickAt === undefined ? goat : g0);
	const to = digits(goat);
	return (
		<group position={p} rotation={[swing, 0, 0]}>
			{[-9, 9].map((x) => (
				<group key={x}>
					{Array.from({length: 10}, (_, k) => (
						<mesh key={k} position={[x, 3.2 + k * 0.7, 0]} rotation={[0, k % 2 ? Math.PI / 2 : 0, Math.PI / 2]} material={LM.darkSteel}>
							<torusGeometry args={[0.32, 0.08, 6, 12]} />
						</mesh>
					))}
				</group>
			))}
			<B p={[0, 0, -0.3]} s={[22, 7, 0.6]} c="#14161C" />
			<B p={[0, 3.6, -0.2]} s={[22.4, 0.3, 0.8]} m={LM.gold} />
			<B p={[0, -3.6, -0.2]} s={[22.4, 0.3, 0.8]} m={LM.gold} />
			<Sign p={[-5.5, 2.2, 0.01]} w={6} h={1.4} text="YOU" opts={{fg: '#F2C230', bg: '#14161C', face: 'sans', weight: 900}} lit />
			<Sign p={[5.5, 2.2, 0.01]} w={6} h={1.4} text="GOAT" opts={{fg: '#F2C230', bg: '#14161C', face: 'sans', weight: 900}} lit />
			<B p={[0, 0, 0.01]} s={[0.3, 6.4, 0.05]} m={LM.gold} />
			{digits(you).map((d, k) => (
				<FlipDigit key={`y${k}`} p={[-7 + k * 3, -1, 0.05]} from={d} to={d} at={-1e6} frame={frame} color="#FF4A3D" />
			))}
			{to.map((d, k) => (
				<FlipDigit key={`g${k}`} p={[4 + k * 3, -1, 0.05]} from={from[k]!} to={d} at={from[k] === d ? -1e6 : at + k * 3} frame={frame} />
			))}
			{/* sweeping spotlight beams */}
			{[-1, 1].map((s) => {
				const a = Math.sin(frame * 0.02 + s) * 0.5;
				return (
					<group key={s} position={[s * 18, 10, 6]} rotation={[0, 0, Math.PI / 2 + s * (0.9 + a)]}>
						<mesh position={[0, -12, 0]} material={beamMat('#FFF4D8', 0.08)}>
							<coneGeometry args={[3, 24, 20, 1, true]} />
						</mesh>
					</group>
				);
			})}
		</group>
	);
};
/** A tall red-and-gold banner with the goat-head crest and a motto (5), gently swaying. */
export const LairBanner: React.FC<{p: Vec3; r?: number; text: string; frame: number; h?: number; i?: number}> = ({p, r = 0, text, frame, h = 14, i = 0}) => (
	<group position={p} rotation={[0, r, Math.sin(frame * 0.02 + i) * 0.01]}>
		<Cyl p={[0, h / 2 + 0.3, 0]} r={[0, 0, Math.PI / 2]} rt={0.12} h={4.4} m={LM.gold} />
		<B p={[0, 0, 0]} s={[3.8, h, 0.06]} m={LM.velvet} />
		{[-1.85, 1.85].map((x) => (
			<B key={x} p={[x, 0, 0.04]} s={[0.12, h, 0.02]} m={LM.gold} shadow={false} />
		))}
		<group position={[0, h / 2 - 2.4, 0.06]} scale={2.2}>
			<mesh material={LM.gold}>
				<circleGeometry args={[0.6, 24]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * 0.32, 0.5, 0.01]} rotation={[0, 0, s * 0.5]} material={LM.goldDark}>
					<coneGeometry args={[0.1, 0.5, 6]} />
				</mesh>
			))}
		</group>
		<Sign p={[0, -1.4, 0.07]} w={3.4} h={5} text={text} opts={{fg: '#F2C230', face: 'serif', weight: 900}} />
		<mesh position={[0, -h / 2 - 0.5, 0]} rotation={[0, 0, Math.PI]} material={LM.velvet}>
			<coneGeometry args={[1.9, 1.0, 3]} />
		</mesh>
	</group>
);
/** Gold Chewbert statues on plinths (6): flexing, holding a briefcase, chewing a note. */
export const GoatStatue: React.FC<{p: Vec3; r?: number; kind: 'flex' | 'briefcase' | 'chew'; scale?: number}> = ({p, r = 0, kind, scale = 5}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 1.2, 0]} s={[3.6, 2.4, 3.6]} c="#2A2224" />
		<B p={[0, 2.45, 0]} s={[3.8, 0.1, 3.8]} m={LM.gold} />
		<Sign p={[0, 1.4, 1.81]} w={3} h={0.5} text={kind === 'flex' ? 'STRENGTH' : kind === 'briefcase' ? 'BUSINESS' : 'APPETITE'} opts={{fg: '#F2C230', face: 'serif', weight: 900}} />
		<group position={[0, 2.5, 0]} scale={scale}>
			<Gilded>
				{kind === 'flex' ? (
					<GoatStand rise={1}>
						<Goat frame={0} face="smug" />
					</GoatStand>
				) : (
					<Goat
						frame={0}
						face={kind === 'chew' ? 'chew' : 'smug'}
						mouth={
							kind === 'briefcase' ? (
								<group position={[0, -0.12, 0.02]}>
									<Briefcase scale={0.5} cash={false} />
								</group>
							) : (
								<group rotation={[0, Math.PI / 2, 0.3]}>
									<Banknote />
								</group>
							)
						}
					/>
				)}
			</Gilded>
		</group>
	</group>
);
/** A wall torch (8): an iron bracket, a flame that flickers smoothly, and (when `light`) a purple-red point light. `on` 0..1 lights it. */
export const Torch: React.FC<{p: Vec3; r?: number; frame: number; on?: number; light?: boolean; i?: number}> = ({p, r = 0, frame, on = 1, light = false, i = 0}) => {
	const k = flicker(frame, i * 1.7) * smooth(on);
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, -0.4, -0.3]} s={[0.12, 0.12, 0.6]} m={LM.darkSteel} />
			<Cyl p={[0, 0, 0]} rt={0.28} rb={0.14} h={0.4} m={LM.darkSteel} />
			{k > 0.01 ? (
				<group position={[0, 0.45, 0]} scale={[k, 0.7 + 0.5 * k, k]}>
					<mesh material={glow('#FF7A2A', 1)}>
						<coneGeometry args={[0.22, 0.8, 10]} />
					</mesh>
					<mesh position={[0, -0.1, 0]} material={glow('#FFD060', 1)}>
						<coneGeometry args={[0.12, 0.5, 10]} />
					</mesh>
				</group>
			) : null}
			{light ? <pointLight position={[0, 0.8, 0.6]} color="#D04A7A" intensity={30 * k} distance={22} decay={1.6} /> : null}
		</group>
	);
};
/** Dust floating in the light beams (9): a few hundred motes drifting slowly in one draw call. */
export const DustMotes: React.FC<{frame: number; n?: number; box?: Vec3; center?: Vec3; seed?: string}> = ({frame, n = 220, box = [30, 18, 30], center = [0, 9, 0], seed = 'dust'}) => {
	const items: Inst[] = Array.from({length: n}, (_, k) => {
		const ph = rnd(seed, k) * 100;
		return {
			p: [center[0] + (rnd(seed, k + 1) - 0.5) * box[0] + Math.sin(frame * 0.007 + ph) * 0.8, center[1] + (((rnd(seed, k + 2) + frame * 0.0006) % 1) - 0.5) * box[1], center[2] + (rnd(seed, k + 3) - 0.5) * box[2] + Math.cos(frame * 0.006 + ph) * 0.8],
			s: [0.05, 0.05, 0.05],
			c: '#FFE6B0',
		};
	});
	return <Instanced items={items} shape="sphere" color="#FFFFFF" shadow={false} />;
};
const BANNER_TEXT = ['NOT FINANCIAL ADVICE', 'GOAT ADVICE', "IT'S ALWAYS THE GOAT", 'HAY IS FOR WINNERS', 'NO REFUNDS', 'YOUR MONEY, OUR GOAT'];
/**
 * Zone 1, the Grand Hall: cavern, throne, money mountain, giant scoreboard, banners, statues, a moat of gold coins
 * with a drawbridge (`bridge` 0 up -> 1 down), the three lights (gold from below, purple-red torches, one cold white
 * spot on the throne), dust and ceiling haze. Events: `turnAt` (41), `tickAt` (42), `cheerAt` (43), `moneyAt` (44),
 * `lightsAt` (46, torches light one by one down the hall towards the throne).
 */
export const GrandHall: React.FC<{frame: number; goat?: number; you?: number; bridge?: number; turnAt?: number; tickAt?: number; cheerAt?: number; moneyAt?: number; lightsAt?: number; confettiAt?: number; face?: GoatFace}> = ({frame, goat = 7, you = 0, bridge = 1, turnAt, tickAt, cheerAt, moneyAt, lightsAt, face}) => {
	const {w, d, h, throneZ} = HALL;
	const torchOn = (k: number) => (lightsAt === undefined ? 1 : smooth((frame - lightsAt - k * 6) / 8));
	const moatR = 9;
	const coins = useMemo<Inst[]>(
		() =>
			Array.from({length: 500}, (_, k) => {
				const a = rnd('moat', k) * Math.PI * 2;
				const r = moatR - 1.2 + rnd('moat', k + 1) * 2.4;
				return {p: [Math.cos(a) * r, 0.1 + rnd('moat', k + 2) * 0.12, Math.sin(a) * r], s: [0.3, 0.05, 0.3], r: [rnd('moat', k + 3) * 0.6, 0, rnd('moat', k + 4) * 0.6], c: k % 3 ? '#E8B830' : '#F4CC50'};
			}),
		[],
	);
	const conf = cheerAt ?? tickAt;
	return (
		<group>
			<Cavern w={w} d={d} h={h} />
			{/* the moat of gold coins (7) with a shimmer, and the drawbridge */}
			<group position={[0, 0, throneZ]}>
				<mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={glow('#D9A020', 0.5 + 0.1 * Math.sin(frame * 0.05))}>
					<ringGeometry args={[moatR - 1.4, moatR + 1.4, 64]} />
				</mesh>
				<Instanced items={coins} shape="cyl" color="#FFFFFF" shadow={false} />
				<group position={[0, 0.3, moatR + 1.4]} rotation={[-(Math.PI / 2) * (1 - smooth(bridge)), 0, 0]}>
					<B p={[0, 0, -1.4]} s={[3.2, 0.25, 2.8]} c="#5A3A22" />
					{[-1.5, 1.5].map((x) => (
						<B key={x} p={[x, 0.2, -1.4]} s={[0.1, 0.2, 2.8]} m={LM.gold} />
					))}
				</group>
				{[-1.8, 1.8].map((x) => (
					<Cyl key={x} p={[x, 2.5, moatR + 1.6]} rt={0.25} h={5} m={LM.gold} />
				))}
				<HayThrone frame={frame} turnAt={turnAt} face={face} />
				{/* the cold white spot straight down on the throne (8) */}
				<AimSpot p={[0, h - 1, 2]} at={[0, 0, 0]} angle={0.28} intensity={900} color="#E8F0FF" shadow />
				<mesh position={[0, h / 2, 1]} material={beamMat('#E8F0FF', 0.06)}>
					<coneGeometry args={[6, h, 24, 1, true]} />
				</mesh>
			</group>
			<MoneyMountain p={[0, 0, throneZ - 14]} frame={frame} moneyAt={moneyAt} />
			<GiantScoreboard p={[0, 21, throneZ + 6]} frame={frame} goat={goat} you={you} tickAt={tickAt} />
			{/* banners down both walls */}
			{BANNER_TEXT.map((t, k) => (
				<LairBanner key={k} p={[(k % 2 ? 1 : -1) * (w / 2 - 0.3), h - 9, -d / 2 + 12 + Math.floor(k / 2) * 18]} r={(k % 2 ? -1 : 1) * (Math.PI / 2)} text={t} frame={frame} i={k} />
			))}
			{/* statues */}
			<GoatStatue p={[-16, 0, throneZ - 4]} r={0.5} kind="flex" />
			<GoatStatue p={[16, 0, throneZ - 4]} r={-0.5} kind="briefcase" />
			<GoatStatue p={[-20, 0, throneZ + 18]} r={0.9} kind="chew" />
			<GoatStatue p={[20, 0, throneZ + 18]} r={-0.9} kind="flex" />
			{/* torches down both walls; the ones nearest the throne carry real light */}
			{Array.from({length: 12}, (_, k) => {
				const side = k % 2 ? 1 : -1;
				const row = 5 - Math.floor(k / 2);
				return <Torch key={k} p={[side * (w / 2 - 0.6), 6, throneZ - 8 + row * 10]} r={-side * (Math.PI / 2)} frame={frame} on={torchOn(row)} light={row < 2} i={k} />;
			})}
			{/* gold light from below */}
			{[-1, 1].map((s) => (
				<pointLight key={s} position={[s * 6, 0.6, throneZ + 6]} color="#FFB040" intensity={60} distance={30} decay={1.6} />
			))}
			{/* henchgoats lining the carpet up to the drawbridge */}
			<B p={[0, 0.012, throneZ + 22]} s={[4, 0.02, 26]} m={LM.velvet} shadow={false} />
			{Array.from({length: 8}, (_, k) => (
				<Henchgoat key={k} p={[(k % 2 ? 1 : -1) * 3.2, 0, throneZ + 14 + Math.floor(k / 2) * 5]} f={(k % 2 ? -1 : 1) * (Math.PI / 2)} frame={frame} i={k} cheerAt={cheerAt === undefined ? undefined : cheerAt + (k % 3)} />
			))}
			{conf !== undefined ? <MoneyConfetti frame={frame} at={conf} center={[0, 0, throneZ + 8]} /> : null}
			<DustMotes frame={frame} center={[0, 10, throneZ]} />
			<CeilingHaze y={h - 2} size={70} color="#FFD8A0" opacity={0.1} />
			<RulesSign p={[w / 2 - 0.2, 4, throneZ + 30]} r={-Math.PI / 2} />
			<PortraitWall p={[-w / 2 + 0.2, 3.4, throneZ + 30]} r={Math.PI / 2} />
		</group>
	);
};
/** Confetti made of the hero's money (42): notes flutter down after `at`, each falling at its own speed and rocking. */
export const MoneyConfetti: React.FC<{frame: number; at: number; center?: Vec3; n?: number; area?: number; height?: number}> = ({frame, at, center = [0, 0, 0], n = 120, area = 24, height = 22}) => {
	const t = frame - at;
	if (t < 0) return null;
	return (
		<group position={center}>
			{Array.from({length: n}, (_, k) => {
				const v = 2.2 + rnd('conf', k) * 1.6;
				const y = height + rnd('conf', k + 1) * 4 - (t / FPS) * v;
				const ground = Math.max(0.02, y);
				const sway = Math.sin(t * 0.12 + k) * 0.6;
				const fadeIn = smooth(t / 10);
				return (
					<group key={k} position={[(rnd('conf', k + 2) - 0.5) * area + sway, ground, (rnd('conf', k + 3) - 0.5) * area]} rotation={[y > 0.02 ? Math.sin(t * 0.2 + k) * 0.8 : 0, k, y > 0.02 ? Math.cos(t * 0.17 + k) * 0.8 : 0]} scale={fadeIn * 2.2}>
						<B p={[0, 0, 0]} s={[0.156, 0.004, 0.066]} m={k % 2 ? LM.note : LM.noteDark} shadow={false} />
					</group>
				);
			})}
		</group>
	);
};

/* ═════════════════ easter eggs (33-39) ═════════════════ */
/** A simple painted hero face (yellow tee hero's head on a board) for darts and portraits. */
const HeroFace: React.FC<{r?: number}> = ({r = 0.25}) => (
	<group>
		<mesh material={mc('#F1C9A5')}>
			<circleGeometry args={[r, 24]} />
		</mesh>
		<mesh position={[0, r * 0.55, 0.002]} material={mc('#3A2A1E')} scale={[1, 0.45, 1]}>
			<circleGeometry args={[r * 0.95, 24, 0, Math.PI]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * r * 0.35, r * 0.05, 0.003]} material={mc('#1A1A1A')}>
				<circleGeometry args={[r * 0.08, 10]} />
			</mesh>
		))}
		<mesh position={[0, -r * 0.4, 0.003]} rotation={[0, 0, Math.PI]} material={mc('#7A2A2A')}>
			<circleGeometry args={[r * 0.25, 12, 0, Math.PI]} />
		</mesh>
		<mesh position={[0, -r * 1.15, -0.001]} material={mc(HERO.top)} scale={[1.6, 0.6, 1]}>
			<circleGeometry args={[r, 20, 0, Math.PI]} />
		</mesh>
	</group>
);
/** Dartboard with the hero's face and three darts in it (33). */
export const Dartboard: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<Cyl p={[0, 0, -0.03]} r={[Math.PI / 2, 0, 0]} rt={0.5} h={0.05} c="#1A1A1A" seg={32} />
		{[0.46, 0.34, 0.22].map((rr, k) => (
			<mesh key={rr} position={[0, 0, 0.002 + k * 0.001]} material={mc(k % 2 ? '#2E8B57' : '#C0392B')}>
				<ringGeometry args={[rr - 0.04, rr, 32]} />
			</mesh>
		))}
		<group position={[0, 0.03, 0.006]}>
			<HeroFace r={0.16} />
		</group>
		{[
			[0.05, 0.08],
			[-0.12, -0.02],
			[0.0, -0.15],
		].map(([x, y], k) => (
			<group key={k} position={[x!, y!, 0.08]} rotation={[0.1, 0.2 * k, 0]}>
				<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.008} h={0.16} c="#C9CDD2" />
				<B p={[0, 0, 0.09]} s={[0.04, 0.04, 0.04]} c="#F2C14E" />
			</group>
		))}
	</group>
);
/** A wall calendar where every day says PAYDAY (34). */
export const PaydayCalendar: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0, -0.01]} s={[0.9, 1.1, 0.02]} c="#F4F2EA" />
		<Sign p={[0, 0.42, 0.005]} w={0.8} h={0.16} text="EVERY MONTH" opts={{fg: '#FFFFFF', bg: '#C0392B', face: 'sans', weight: 900}} />
		{Array.from({length: 35}, (_, k) => (
			<Sign key={k} p={[-0.34 + (k % 7) * 0.113, 0.26 - Math.floor(k / 7) * 0.13, 0.006]} w={0.1} h={0.11} text="PAY DAY" opts={{fg: '#2E8B57', bg: '#FFFFFF', face: 'sans', weight: 900}} res={64} />
		))}
	</group>
);
/** A vending machine whose snacks are bundles of notes (35). */
export const CashVending: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.95, 0]} s={[1.0, 1.9, 0.8]} c="#2A2A40" />
		<mesh position={[-0.1, 1.15, 0.41]} material={LM.glass}>
			<planeGeometry args={[0.65, 1.3]} />
		</mesh>
		{Array.from({length: 16}, (_, k) => (
			<group key={k} position={[-0.34 + (k % 4) * 0.16, 0.65 + Math.floor(k / 4) * 0.32, 0.25]} scale={[0.8, 0.8, 0.8]}>
				<B p={[0, 0, 0]} s={[0.14, 0.06, 0.06]} m={LM.note} />
				<B p={[0, 0, 0]} s={[0.04, 0.065, 0.065]} c="#F2EEE6" />
			</group>
		))}
		<Sign p={[0, 1.78, 0.41]} w={0.8} h={0.16} text="SNACKS" opts={{fg: '#FFD34A', bg: '#2A2A40', face: 'sans', weight: 900}} lit />
		<B p={[0.38, 1.2, 0.41]} s={[0.12, 0.4, 0.02]} m={glow('#9FE0B0', 0.4)} />
	</group>
);
/** The rules sign (36). */
export const RulesSign: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0, -0.04]} s={[4.4, 2.0, 0.08]} m={LM.gold} />
		<Sign p={[0, 0.35, 0.01]} w={4} h={0.7} text="RULE 1" opts={{fg: '#7A1220', bg: '#F4E6C0', face: 'serif', weight: 900}} />
		<Sign p={[0, -0.45, 0.01]} w={4} h={0.8} text="IT'S ALWAYS THE GOAT" opts={{fg: '#1A1A1A', bg: '#F4E6C0', face: 'serif', weight: 900}} />
	</group>
);
/** Portrait wall (37): gold frames of Chewbert shaking hooves with the hero, one per past Short. */
export const PortraitWall: React.FC<{p: Vec3; r?: number; titles?: string[]}> = ({p, r = 0, titles = ['BACKYARD', 'PIZZA', 'BLINK', 'BREATH', 'YAWN', 'NEXT?']}) => (
	<group position={p} rotation={[0, r, 0]}>
		{titles.map((t, k) => (
			<group key={t} position={[(k % 3 - 1) * 2.4, k < 3 ? 1.2 : -0.8, 0]}>
				<B p={[0, 0, -0.04]} s={[2.0, 1.6, 0.08]} m={LM.gold} />
				<B p={[0, 0.05, 0]} s={[1.7, 1.2, 0.01]} c="#4A6A8A" />
				<group position={[-0.35, 0.05, 0.01]}>
					<HeroFace r={0.22} />
				</group>
				<group position={[0.4, -0.1, 0.01]}>
					<mesh material={mc('#F4F0E6')}>
						<circleGeometry args={[0.24, 20]} />
					</mesh>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[s * 0.15, 0.28, 0]} rotation={[0, 0, s * 0.4]} material={mc('#B8A890')}>
							<circleGeometry args={[0.06, 3]} />
						</mesh>
					))}
					<mesh position={[0.06, 0.04, 0.001]} material={mc('#1A1A1A')}>
						<circleGeometry args={[0.03, 8]} />
					</mesh>
				</group>
				<B p={[0.03, -0.35, 0.012]} s={[0.4, 0.06, 0.005]} c={HERO.top} shadow={false} />
				<Sign p={[0, -0.68, 0.01]} w={1.4} h={0.18} text={t} opts={{fg: '#3A2400', face: 'serif', weight: 900}} />
			</group>
		))}
	</group>
);
/** An oil painting of Chewbert in a monocle (38): a real little Chewbert bust in a deep gold frame. */
export const MonoclePortrait: React.FC<{p: Vec3; r?: number; frame: number}> = ({p, r = 0, frame}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0, -0.2]} s={[2.4, 3.0, 0.15]} m={LM.gold} />
		<B p={[0, 0, -0.12]} s={[2.0, 2.6, 0.02]} c="#3A2A20" />
		<group position={[0, -1.55, -0.6]} scale={1.8}>
			<Chewbert frame={frame} chewing={false} face="smug" />
			<group position={[GOAT_HEAD[0] + 0.045, GOAT_HEAD[1] + 0.02, GOAT_HEAD[2] + 0.12]}>
				<mesh material={LM.gold}>
					<torusGeometry args={[0.03, 0.005, 6, 16]} />
				</mesh>
				<B p={[0.02, -0.08, 0]} s={[0.003, 0.14, 0.003]} m={LM.gold} shadow={false} />
			</group>
		</group>
		<Sign p={[0, -1.6, 0.01]} w={1.4} h={0.2} text="THE FOUNDER" opts={{fg: '#F2C230', bg: '#3A2400', face: 'serif', weight: 900}} />
	</group>
);
/** The hamster in a gold wheel (39) that powers the lights: the bulb glows with the wheel's speed. Employee of the month. */
export const HamsterWheel: React.FC<{p: Vec3; r?: number; frame: number; speed?: number}> = ({p, r = 0, frame, speed = 1}) => {
	const sp = speed * (0.75 + 0.25 * Math.sin(frame * 0.03));
	const a = (frame * 0.15 * speed) + Math.sin(frame * 0.03) * 0.8;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0.05, 0]} s={[0.7, 0.1, 0.4]} c="#3A2A20" />
			{[-0.12, 0.12].map((z) => (
				<B key={z} p={[0, 0.3, z]} s={[0.04, 0.5, 0.04]} m={LM.gold} />
			))}
			<group position={[0, 0.5, 0]} rotation={[0, 0, -a]}>
				{[-0.1, 0.1].map((z) => (
					<mesh key={z} position={[0, 0, z]} material={LM.gold}>
						<torusGeometry args={[0.28, 0.012, 6, 28]} />
					</mesh>
				))}
				{Array.from({length: 14}, (_, k) => (
					<B key={k} p={[Math.cos((k / 14) * Math.PI * 2) * 0.28, Math.sin((k / 14) * Math.PI * 2) * 0.28, 0]} s={[0.012, 0.012, 0.2]} m={LM.gold} shadow={false} />
				))}
			</group>
			<group position={[0, 0.3, 0]} rotation={[0, 0, Math.sin(frame * 0.6) * 0.15]}>
				<Ball p={[0, 0, 0]} r={0.07} c="#D9A066" s={[1.3, 0.9, 0.9]} />
				<Ball p={[0.08, 0.02, 0]} r={0.04} c="#E8B880" />
				<Ball p={[0.11, 0.04, 0.02]} r={0.008} c="#1A1A1A" />
			</group>
			<Cyl p={[0.5, 0.4, 0]} rt={0.01} h={0.7} c="#1A1A1A" />
			<Ball p={[0.5, 0.82, 0]} r={0.07} m={glow('#FFE6A0', 0.3 + 0.6 * sp)} />
			<Sign p={[0, -0.05, 0.21]} w={0.6} h={0.1} text="EMPLOYEE OF THE MONTH" opts={{fg: '#F2C230', bg: '#3A2A20', face: 'sans', weight: 800}} res={128} />
		</group>
	);
};

/* ═════════════════ zone 2: the Deal Room ═════════════════ */
const smallPrintTex = (() => {
	let t: THREE.CanvasTexture | null = null;
	return () => {
		if (t) return t;
		const c = document.createElement('canvas');
		c.width = 256;
		c.height = 512;
		const g = c.getContext('2d')!;
		g.fillStyle = '#F4ECD8';
		g.fillRect(0, 0, 256, 512);
		g.fillStyle = '#5A4A3A';
		for (let y = 8; y < 512; y += 6) g.fillRect(10, y, 216 + rnd('sp', y) * 30, 2);
		t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		return t;
	};
})();
/**
 * Zone 2, the Deal Room (10-14): a dark office with a long glossy desk, a green banker's lamp, Chewbert on a tall
 * chair, a lower chair for the victim, a stack of contracts and a scroll that unrolls across the floor and out the
 * door (`unroll` 0..1), a pen chained to the desk, a two-way mirror with goats watching, the trophy case, and the
 * red button: at `trapAt` the trap door under the victim's chair drops open and the hero falls through (45).
 * `hero` seats the yellow-tee hero in the victim's chair. Room 12 x 9 x 4.2 m.
 */
export const DealRoom: React.FC<{frame: number; unroll?: number; trapAt?: number; hero?: boolean; trophies?: string[]}> = ({frame, unroll = 0.6, trapAt, hero = true, trophies}) => {
	const W = 12;
	const D = 9;
	const Hh = 4.2;
	const trapT = trapAt === undefined ? -1 : frame - trapAt;
	const doors = trapT < 0 ? 0 : smooth(trapT / 6);
	const fall = trapT < 6 ? 0 : 0.5 * 9.8 * ((trapT - 6) / FPS) ** 2;
	const pressed = trapT >= -6 && trapT < 10 ? smooth((trapT + 6) / 4) * (1 - smooth((trapT - 4) / 6)) : 0;
	const unr = smooth(unroll);
	const scrollLen = 0.5 + unr * 10;
	const tex = smallPrintTex();
	return (
		<group>
			{/* room */}
			<mesh position={[0, Hh / 2, 0]} material={roomFaces(inMat('#2A1E1A'), inMat('#1A1412'), HIDDEN, inMat('#24191A'))} receiveShadow>
				<boxGeometry args={[W, Hh, D]} />
			</mesh>
			{/* floor in four pieces round the trap-door hole (0.8 m either side of x 0, z 0.4 to 2.0) */}
			{(
				[
					[-3.4, -0.05, 5.2, 9],
					[3.4, -0.05, 5.2, 9],
					[0, -2.05, 1.6, 4.9],
					[0, 3.25, 1.6, 2.5],
				] as const
			).map(([x, z, w, d], k) => (
				<B key={k} p={[x, -0.05, z]} s={[w, 0.1, d]} m={mc('#1E1614', 0.4)} />
			))}
			{[0, 1, 2, 3, 4].map((k) => (
				<B key={k} p={[-W / 2 + 0.04, 1.4, -3.6 + k * 1.8]} s={[0.04, 2.8, 0.06]} c="#3A2A22" shadow={false} />
			))}
			{/* desk */}
			<group position={[0, 0, -2.4]}>
				<B p={[0, 0.78, 0]} s={[4.6, 0.08, 1.4]} m={mc('#1A0E0A', 0.08, undefined, 0)} />
				<B p={[0, 0.38, 0.1]} s={[4.4, 0.76, 1.1]} c="#2A1610" />
				{/* banker's lamp */}
				<group position={[-1.6, 0.82, -0.2]}>
					<B p={[0, 0.02, 0]} s={[0.2, 0.04, 0.14]} m={LM.gold} />
					<B p={[0, 0.18, 0]} s={[0.02, 0.3, 0.02]} m={LM.gold} />
					<mesh position={[0, 0.36, 0.05]} rotation={[0, 0, Math.PI / 2]} material={mc('#1E6B3A', 0.3, '#1E6B3A', 0.3)}>
						<cylinderGeometry args={[0.09, 0.09, 0.42, 16, 1, false, 0, Math.PI]} />
					</mesh>
					<pointLight position={[0, 0.25, 0.1]} color="#FFE0A0" intensity={6} distance={5} decay={1.5} />
				</group>
				{/* contracts stack and the chained pen */}
				{Array.from({length: 14}, (_, k) => (
					<B key={k} p={[1.4 + Math.sin(k) * 0.02, 0.83 + k * 0.018, 0]} s={[0.34, 0.016, 0.44]} r={[0, k * 0.04, 0]} c="#F4ECD8" shadow={false} />
				))}
				<group position={[0.5, 0.84, 0.35]} rotation={[0, 0.6, 0]}>
					<Cyl p={[0, 0.01, 0]} r={[0, 0, Math.PI / 2]} rt={0.008} h={0.16} m={LM.gold} />
					{Array.from({length: 8}, (_, k) => (
						<mesh key={k} position={[0.1 + k * 0.022, 0.006, -k * 0.012]} rotation={[k % 2 ? Math.PI / 2 : 0, 0, 0]} material={LM.steel}>
							<torusGeometry args={[0.01, 0.003, 4, 8]} />
						</mesh>
					))}
				</group>
				{/* the red button under the desk lip */}
				<group position={[0.3, 0.68, 0.62]}>
					<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.05} h={0.04} c="#2A2A2A" />
					<Cyl p={[0, 0, 0.03 - pressed * 0.02]} r={[Math.PI / 2, 0, 0]} rt={0.035} h={0.03} m={glow('#E02020', 0.3 + 0.6 * pressed)} />
				</group>
				{/* Chewbert's tall chair and Chewbert */}
				<group position={[0, 0, -1.0]}>
					<B p={[0, 0.9, 0]} s={[0.9, 0.12, 0.8]} m={LM.velvet} />
					<B p={[0, 1.8, -0.4]} s={[0.9, 1.8, 0.12]} m={LM.velvet} />
					<Cyl p={[0, 0.45, 0]} rt={0.06} h={0.9} m={LM.gold} />
					<group position={[0, 0.96, 0.05]}>
						<Chewbert frame={frame} hd face={trapT >= 0 && trapT < 40 ? 'smug' : undefined} />
						<Crown />
					</group>
				</group>
			</group>
			{/* the trap door and the victim's low chair */}
			<group position={[0, 0, 1.2]}>
				<mesh position={[0, -4, 0]} material={[inMat('#050404'), inMat('#050404'), HIDDEN, inMat('#050404'), inMat('#050404'), inMat('#050404')]}>
					<boxGeometry args={[1.6, 8, 1.6]} />
				</mesh>
				{[-1, 1].map((s) => (
					<group key={s} position={[s * 0.8, 0.005, 0]} rotation={[0, 0, -s * (Math.PI / 2) * doors]}>
						<B p={[-s * 0.4, 0, 0]} s={[0.8, 0.03, 1.6]} c="#24191A" />
					</group>
				))}
				<group position={[0, -fall, 0]}>
					{fall < 9 ? (
						<group>
							<B p={[0, 0.25, 0]} s={[0.6, 0.06, 0.55]} c="#5A4A40" />
							<B p={[0, 0.48, 0.27]} s={[0.6, 0.5, 0.05]} c="#5A4A40" />
							{[-0.25, 0.25].map((x) => [-0.22, 0.22].map((z) => <B key={`${x}${z}`} p={[x, 0.11, z]} s={[0.04, 0.22, 0.04]} c="#3A2A20" />))}
							{hero ? <Character {...HERO} position={[0, 0.15, 0.05]} facing={Math.PI} pose={trapT > 6 ? POSES.cheer : POSES.sit} expression={trapT > 2 ? 'shocked' : 'worried'} blink={frame % 90 < 3} /> : null}
						</group>
					) : null}
				</group>
			</group>
			{/* the scroll unrolling across the floor and out the door */}
			<group position={[1.0, 0.86, -1.9]}>
				<Cyl p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.05 + 0.08 * (1 - unr)} h={0.36} c="#EADFC4" />
			</group>
			<mesh position={[1.0, 0.012, -1.9 + 0.4 + scrollLen / 2]} rotation={[-Math.PI / 2, 0, 0]}>
				<planeGeometry args={[0.36, scrollLen]} />
				<meshStandardMaterial map={tex} roughness={0.9} />
			</mesh>
			<B p={[1.0, 0.43, -1.65]} s={[0.36, 0.86, 0.005]} r={[0.25, 0, 0]} m={mc('#F4ECD8')} shadow={false} />
			{/* door out (right wall front) */}
			<B p={[W / 2 - 0.02, 1.1, 3.6]} s={[0.04, 2.2, 1.1]} c="#3A2A22" />
			{/* two-way mirror on the right wall with goats watching */}
			<group position={[W / 2 - 0.05, 1.6, -0.4]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 0, 0]} s={[4, 1.8, 0.05]} m={LM.mirror} shadow={false} />
				<B p={[0, 0, -0.03]} s={[4.2, 2, 0.04]} m={LM.gold} />
				{[-1.2, 0, 1.2].map((x, k) => (
					<group key={x} position={[x, -1.6, -0.9]}>
						<Henchgoat p={[0, 0, 0]} frame={frame} i={k + 20} />
					</group>
				))}
			</group>
			{/* trophy case on the left wall (13) */}
			<TrophyCase p={[-W / 2 + 0.45, 0, -0.6]} r={Math.PI / 2} items={trophies} />
			<MonoclePortrait p={[0, 2.6, -D / 2 + 0.25]} frame={frame} />
			<Dartboard p={[-3.6, 2.0, -D / 2 + 0.08]} />
			<PaydayCalendar p={[3.4, 2.1, -D / 2 + 0.03]} />
			<CashVending p={[W / 2 - 0.6, 0, -3.4]} r={-Math.PI / 2} />
		</group>
	);
};
/** The trophy case (13): one stolen item per past Short, and empty plinths waiting for the next ones. */
export const TrophyCase: React.FC<{p: Vec3; r?: number; items?: string[]}> = ({p, r = 0, items = ['USB', 'PIZZA', 'SHADES', 'MINT', 'PHOTO']}) => {
	const slot = (name: string): React.ReactNode => {
		switch (name) {
			case 'USB':
				return (
					<group>
						<B p={[0, 0.03, 0]} s={[0.1, 0.03, 0.04]} c="#2A2A2A" />
						<B p={[0.07, 0.03, 0]} s={[0.04, 0.02, 0.03]} m={LM.steel} />
					</group>
				);
			case 'PIZZA':
				return <B p={[0, 0.03, 0]} s={[0.36, 0.05, 0.36]} c="#E8DCC8" />;
			case 'SHADES':
				return (
					<group position={[0, 0.06, 0]}>
						{[-0.06, 0.06].map((x) => (
							<mesh key={x} position={[x, 0, 0]} material={mc('#111')}>
								<circleGeometry args={[0.045, 16]} />
							</mesh>
						))}
						<B p={[0, 0.01, 0]} s={[0.04, 0.01, 0.01]} c="#111" />
					</group>
				);
			case 'MINT':
				return <Cyl p={[0, 0.02, 0]} rt={0.04} h={0.02} c="#E8F6EE" />;
			case 'PHOTO':
				return (
					<group position={[0, 0.1, 0]} rotation={[-0.2, 0, 0]}>
						<B p={[0, 0, 0]} s={[0.2, 0.16, 0.01]} c="#F4F4F0" />
						<group position={[0, 0.0, 0.006]} scale={0.25}>
							<HeroFace r={0.24} />
						</group>
					</group>
				);
			default:
				return <Sign p={[0, 0.08, 0]} w={0.3} h={0.1} text={name} opts={{fg: '#F2C230', face: 'sans', weight: 900}} />;
		}
	};
	const shelves = 3;
	const per = 3;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 1.2, -0.25]} s={[1.8, 2.4, 0.06]} c="#3A2420" />
			<B p={[0, 0.25, 0]} s={[1.8, 0.5, 0.5]} c="#3A2420" />
			<mesh position={[0, 1.45, 0.25]} material={LM.glass}>
				<planeGeometry args={[1.8, 1.9]} />
			</mesh>
			{Array.from({length: shelves}, (_, s) => (
				<group key={s} position={[0, 0.6 + s * 0.6, 0]}>
					<B p={[0, 0, 0]} s={[1.76, 0.03, 0.46]} m={LM.glass} shadow={false} />
					{Array.from({length: per}, (_, k) => {
						const idx = s * per + k;
						const it = items[idx];
						return (
							<group key={k} position={[-0.55 + k * 0.55, 0.015, 0]}>
								<Cyl p={[0, 0.02, 0]} rt={0.12} h={0.04} m={LM.gold} />
								{it ? <group position={[0, 0.04, 0]}>{slot(it)}</group> : null}
							</group>
						);
					})}
				</group>
			))}
			<Sign p={[0, 2.5, 0.0]} w={1.6} h={0.22} text="TROPHIES" opts={{fg: '#F2C230', bg: '#3A2420', face: 'serif', weight: 900}} />
		</group>
	);
};

/* ═════════════════ zone 3: the Control Room ═════════════════ */
/**
 * Zone 3, the Control Room (15-19): a wall of 30 CCTV screens of the hero in past Shorts with TARGET: YOU, a city
 * map table with goat markers on every bank and a tablet saying YOU: $0, goat henchmen in headsets typing, a goat in
 * a lab coat with a clipboard, two big levers (`pull` 0..1 pulls TAKE ALL THE MONEY), and the red alarm light that
 * spins while `alarm` is on, with CHA-CHING lighting up (19). The hamster wheel powers the lights. Room 16 x 12 x 6 m.
 */
export const ControlRoom: React.FC<{frame: number; pull?: number; alarmAt?: number; alarmFor?: number; cheerAt?: number}> = ({frame, pull = 0, alarmAt, alarmFor = 90, cheerAt}) => {
	const W = 16;
	const D = 12;
	const Hh = 6;
	const aT = alarmAt === undefined ? -1 : frame - alarmAt;
	const alarm = aT < 0 ? 0 : smooth(aT / 6) * (1 - smooth((aT - alarmFor) / 10));
	const spinA = aT < 0 ? 0 : (aT * 0.25);
	const pl = smooth(pull);
	return (
		<group>
			<mesh position={[0, Hh / 2, 0]} material={roomFaces(inMat('#1A1E26'), inMat('#101318'), inMat('#14171C', 0.5), inMat('#161A22'))} receiveShadow>
				<boxGeometry args={[W, Hh, D]} />
			</mesh>
			{/* the screen wall */}
			<group position={[0, 3.2, -D / 2 + 0.1]}>
				{Array.from({length: 30}, (_, k) => {
					const col = k % 6;
					const row = Math.floor(k / 6);
					const live = (Math.floor(frame / 45) + k) % 11 === 0;
					return (
						<group key={k} position={[-5.5 + col * 2.2, 2.0 - row * 1.0, 0]}>
							<B p={[0, 0, -0.03]} s={[2.1, 0.92, 0.05]} c="#0A0A0A" />
							<Sign p={[0, 0.12, 0]} w={2.0} h={0.55} text={`EP ${String(k + 1).padStart(2, '0')}  CAM ${(k % 4) + 1}`} opts={{fg: '#B8F0C0', bg: live ? '#1A3A22' : '#10241A', face: 'mono', weight: 700}} lit res={128} />
							<group position={[0.6, -0.12, 0.01]} scale={0.32}>
								<HeroFace r={0.4} />
							</group>
							<Sign p={[-0.45, -0.28, 0.01]} w={0.9} h={0.2} text="TARGET: YOU" opts={{fg: '#FF4A3A', bg: '#10241A', face: 'sans', weight: 900}} lit res={96} />
						</group>
					);
				})}
				<Sign p={[0, 3.0, 0]} w={6} h={0.8} text="TARGET: YOU" opts={{fg: '#FFFFFF', bg: '#B31B1B', face: 'sans', weight: 900}} lit />
			</group>
			{/* map table (16) */}
			<group position={[-3.2, 0, 1.0]}>
				<B p={[0, 0.45, 0]} s={[4.4, 0.9, 2.8]} c="#2A2E36" />
				<CityMapTop w={4.2} d={2.6} y={0.91} />
				{Array.from({length: 9}, (_, k) => (
					<group key={k} position={[-1.6 + (k % 3) * 1.6 + rnd('mk', k) * 0.3, 0.95, -0.9 + Math.floor(k / 3) * 0.9]}>
						<mesh position={[0, 0.08, 0]} material={LM.gold}>
							<coneGeometry args={[0.06, 0.16, 8]} />
						</mesh>
						{[-1, 1].map((s) => (
							<mesh key={s} position={[s * 0.04, 0.18, 0]} rotation={[0, 0, s * 0.5]} material={LM.goldDark}>
								<coneGeometry args={[0.012, 0.06, 4]} />
							</mesh>
						))}
					</group>
				))}
				<group position={[1.6, 0.94, 1.0]} rotation={[-Math.PI / 2 + 0.3, 0, -0.2]}>
					<B p={[0, 0, 0]} s={[0.5, 0.36, 0.02]} c="#1A1A1A" />
					<Sign p={[0, 0, 0.012]} w={0.45} h={0.3} text="YOU: $0" opts={{fg: '#FF4A3A', bg: '#101418', face: 'mono', weight: 900}} lit />
				</group>
			</group>
			{/* control desks with henchgoats in headsets typing (17) */}
			{[-1, 0, 1].map((x, k) => (
				<group key={x} position={[3.2 + x * 1.8, 0, -1.2]}>
					<B p={[0, 0.7, 0]} s={[1.6, 0.06, 0.8]} c="#3A3F46" />
					<B p={[0, 0.35, -0.3]} s={[1.6, 0.7, 0.1]} c="#2E3440" />
					<B p={[0, 1.05, -0.3]} s={[1.0, 0.6, 0.05]} r={[-0.15, 0, 0]} m={glow('#3A7AC4', 0.5)} />
					<B p={[0, 0.74, 0.1]} s={[0.6, 0.02, 0.2]} c="#1A1A1A" />
					<Henchgoat p={[0, 0, 0.8]} f={Math.PI} frame={frame} i={k} hat="headset" typing cheerAt={cheerAt} />
				</group>
			))}
			<group position={[5.8, 0, 2.6]}>
				<Henchgoat p={[0, 0, 0]} f={-0.6} frame={frame} i={9} coat cheerAt={cheerAt} />
				<group position={[0.12, 0.7, 0.42]} rotation={[-0.6, 0, 0]}>
					<B p={[0, 0, 0]} s={[0.16, 0.22, 0.01]} c="#B58A5A" />
					<B p={[0, -0.01, 0.006]} s={[0.13, 0.17, 0.002]} c="#FFFFFF" shadow={false} />
				</group>
			</group>
			{/* levers (18) */}
			<group position={[W / 2 - 0.4, 0, -2.4]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 0.7, 0]} s={[2.4, 1.4, 0.4]} c="#3A3F46" />
				<group position={[-0.5, 1.4, 0.1]} rotation={[0.9 - pl * 1.8, 0, 0]}>
					<Cyl p={[0, 0.6, 0]} rt={0.05} h={1.2} m={LM.steel} />
					<Ball p={[0, 1.22, 0]} r={0.12} c="#C62828" />
				</group>
				<Sign p={[-0.5, 0.95, 0.21]} w={1.1} h={0.3} text="TAKE ALL THE MONEY" opts={{fg: '#FFFFFF', bg: '#B31B1B', face: 'sans', weight: 900}} />
				<group position={[0.7, 1.4, 0.1]} rotation={[0.9, 0, 0]}>
					<Cyl p={[0, 0.25, 0]} rt={0.025} h={0.5} m={LM.steel} />
					<Ball p={[0, 0.52, 0]} r={0.06} c="#2E8B57" />
				</group>
				<Sign p={[0.7, 0.95, 0.21]} w={1.0} h={0.22} text="ALSO TAKE THE SNACKS" opts={{fg: '#FFFFFF', bg: '#2E5A3A', face: 'sans', weight: 900}} />
			</group>
			{/* alarm light and CHA-CHING (19) */}
			<group position={[0, Hh - 0.4, 1]}>
				<Cyl p={[0, 0.15, 0]} rt={0.3} h={0.1} c="#2A2A2A" />
				<mesh position={[0, -0.05, 0]} material={glow('#FF2020', 0.2 + 0.8 * alarm)}>
					<sphereGeometry args={[0.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
				</mesh>
				<group rotation={[0, spinA, 0]}>
					{alarm > 0.02 ? (
						<mesh position={[3, -0.1, 0]} rotation={[0, 0, Math.PI / 2]} material={beamMat('#FF2020', 0.12 * alarm)}>
							<coneGeometry args={[1.2, 6, 16, 1, true]} />
						</mesh>
					) : null}
					{alarm > 0.02 ? <pointLight position={[0.6, -0.1, 0]} color="#FF2020" intensity={30 * alarm} distance={14} decay={1.6} /> : null}
				</group>
			</group>
			<Sign p={[-4.6, Hh - 0.8, -D / 2 + 0.06]} w={2.6} h={0.6} text="CHA-CHING" opts={{fg: alarm > 0.5 ? '#FFFFFF' : '#5A4A20', bg: alarm > 0.5 ? '#E0A020' : '#2A2010', face: 'sans', weight: 900}} lit={alarm > 0.5} />
			<HamsterWheel p={[-W / 2 + 1.2, 0.9, 3.6]} r={Math.PI / 2} frame={frame} />
			<B p={[-W / 2 + 1.2, 0.45, 3.6]} s={[0.8, 0.9, 0.6]} c="#2E3440" />
		</group>
	);
};
/** The city map printed on the table top (16): a street grid, blocks, a river and small bank squares. */
const CityMapTop: React.FC<{w: number; d: number; y: number}> = ({w, d, y}) => {
	const tex = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = 512;
		c.height = 320;
		const g = c.getContext('2d')!;
		g.fillStyle = '#E8E0C8';
		g.fillRect(0, 0, 512, 320);
		g.fillStyle = '#7FB0D0';
		g.beginPath();
		g.moveTo(0, 230);
		g.bezierCurveTo(150, 190, 300, 290, 512, 240);
		g.lineTo(512, 270);
		g.bezierCurveTo(300, 320, 150, 220, 0, 260);
		g.fill();
		g.fillStyle = '#C8BCA0';
		for (let x = 10; x < 512; x += 44) for (let yy = 10; yy < 200; yy += 40) g.fillRect(x, yy, 34, 30);
		g.fillStyle = '#B31B1B';
		for (let k = 0; k < 9; k++) g.fillRect(40 + (k % 3) * 150 + rnd('mk', k) * 40, 30 + Math.floor(k / 3) * 70, 14, 14);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);
	return (
		<mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
			<planeGeometry args={[w, d]} />
			<meshStandardMaterial map={tex} roughness={0.8} />
		</mesh>
	);
};
export {shade, GoldBar};
