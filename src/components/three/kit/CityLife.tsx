/**
 * CityLife: the city upgrade pack. Everything sits on the Street set's layout (road along X at z = 0, sidewalks
 * at y = 0.14 around z = ±5, shop row at z = -6.5) but works anywhere. Low-poly friendly, built in code.
 *
 *   timeOfDay(k)                          29. one number 0..1 sweeps day → golden → dusk → night (spread into Stage3D)
 *   <NeonSign/> <LitWindows/>             30. buzzing neon, windows that switch on one by one
 *   <TrashCan/> <Cone/> <Mailbox/> <FoodCart/> <ParkedScooter/> <BenchSitter/>   31. street clutter (knockable)
 *   <Pigeons/> <Dog/> <Cat/>              32. animals: pigeons scatter, dog barks/chases, cat on a ledge
 *   <Rain/> <Snow/> lightningFlash()      33. weather (puddles + fog: PhysicsPlus / Stage3D)
 *   <PawnShop/> <CryptoATM/> <LotteryKiosk/>   34. money shops
 *   <Billboard/>                          35. billboards that react (swap text, flicker, glitch, count)
 *   <WindowRoom/>                         36. a lit room behind a window the camera can push into
 *   TILT_SHIFT, tiltCam()                 37. toy-city tilt-shift look
 *   <Suburb/> <Beach/> <Industrial/>      38. three new neighbourhoods
 *   <CarAlarm/> reactAt()                  7. the city reacts (alarms, lights, barks)
 *   hitFramesAlong()                       5. Chewbert's path of damage: when he reaches each breakable
 *   <Lod/> <FarShadows/>                  52. level of detail and far-shadow culling
 */
import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';
import {B, mc, Car, Bench, StreetTree} from './Rooms3D';
import {House, Factory} from './Buildings3D';
import {Character, POSES, type Pose} from './Characters3D';
import {walkPath, headingOf} from './Motion3D';
import {pm, TextPlane, flyFixed, hitPop} from './PhysicsPlus';
import {idle} from './MotionPlus';

const FPS = 30;
const HALF_PI = Math.PI / 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => {
	const t = clamp01(k);
	return t * t * (3 - 2 * t);
};
const Cyl: React.FC<{p: Vec3; rt: number; rb?: number; h: number; c?: string; m?: THREE.Material; seg?: number; r?: Vec3}> = ({p, rt, rb, h, c = '#CCCCCC', m, seg = 10, r}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);
const mixHex = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString()}`;

/* ───────── 29. day to night ───────── */
type Key = {sky: string; dim: number; env: number; sun: string; sunPos: Vec3; sunI: number; hemi: [string, string, number]};
const KEYS: Key[] = [
	{sky: '#9ED3F0', dim: 1, env: 0.6, sun: '#FFF4E0', sunPos: [6, 12, 8], sunI: 2.4, hemi: ['#DDEFFF', '#7DAF6A', 1.0]},
	{sky: '#F2C9A0', dim: 0.9, env: 0.5, sun: '#FFB46B', sunPos: [-9, 4.5, 6], sunI: 2.7, hemi: ['#FFE0C2', '#6E7A58', 0.85]},
	{sky: '#6B5A8E', dim: 0.55, env: 0.35, sun: '#FF8A65', sunPos: [-10, 1.5, 6], sunI: 1.2, hemi: ['#A890C8', '#3A3A4A', 0.6]},
	{sky: '#141B33', dim: 0.35, env: 0.25, sun: '#9DB4FF', sunPos: [4, 10, 6], sunI: 0.5, hemi: ['#2B3A66', '#141820', 0.45]},
];
/**
 * k = 0 day, 0.33 golden hour, 0.66 dusk, 1 night. Spread `stage` into <Stage3D>; feed `lamps` (0..1) to
 * StreetLamp `on`, NeonSign `on` and LitWindows `on`; `mood` picks the matching Rooms3D mood.
 */
export const timeOfDay = (k: number) => {
	const x = clamp01(k) * (KEYS.length - 1);
	const i = Math.min(KEYS.length - 2, Math.floor(x));
	const t = x - i;
	const a = KEYS[i]!;
	const b = KEYS[i + 1]!;
	const lamps = smooth((k - 0.45) / 0.3);
	return {
		stage: {
			look: 'day' as const,
			sky: mixHex(a.sky, b.sky, t),
			dim: lerp(a.dim, b.dim, t),
			envIntensity: lerp(a.env, b.env, t),
			sun: {color: mixHex(a.sun, b.sun, t), position: [lerp(a.sunPos[0], b.sunPos[0], t), lerp(a.sunPos[1], b.sunPos[1], t), lerp(a.sunPos[2], b.sunPos[2], t)] as Vec3, intensity: lerp(a.sunI, b.sunI, t)},
			hemi: [mixHex(a.hemi[0], b.hemi[0], t), mixHex(a.hemi[1], b.hemi[1], t), lerp(a.hemi[2], b.hemi[2], t)] as [string, string, number],
		},
		lamps,
		mood: (k < 0.4 ? 'day' : k < 0.8 ? 'evening' : 'night') as 'day' | 'evening' | 'night',
	};
};

/* ───────── 30. neon + lit windows ───────── */
/** Neon text with a tube border; buzzes on, flickers now and then (broken = flickers a lot). */
export const NeonSign: React.FC<{p: Vec3; r?: Vec3; text: string; color?: string; w?: number; h?: number; on?: number; frame: number; broken?: boolean; seed?: number}> = ({p, r, text, color = '#FF3DAA', w = 1.8, h = 0.55, on = 1, frame, broken = false, seed = 1}) => {
	const buzz = random(`neon${seed}${Math.floor(frame / 2)}`);
	const flick = broken ? (buzz < 0.35 ? 0.1 : 1) : buzz < 0.03 ? 0.25 : 1;
	const lit = on * flick;
	const tube = pm(color, 0.3, 0, {emissive: color, emissiveIntensity: 2.2 * lit});
	return (
		<group position={p} rotation={r}>
			<B p={[0, 0, -0.04]} s={[w + 0.1, h + 0.1, 0.04]} c="#15161A" />
			<TextPlane p={[0, 0, 0.001]} w={w} h={h} text={text} fg={lit > 0.3 ? color : '#3A2A33'} glow={1.6 * lit} />
			{[
				[0, h / 2, w, 0.025],
				[0, -h / 2, w, 0.025],
				[-w / 2, 0, 0.025, h],
				[w / 2, 0, 0.025, h],
			].map((b, i) => (
				<mesh key={i} position={[b[0]!, b[1]!, 0.01]} material={tube}>
					<boxGeometry args={[b[2]!, b[3]!, 0.025]} />
				</mesh>
			))}
			{lit > 0.3 ? <pointLight position={[0, 0, 0.6]} color={color} intensity={2.5 * lit} distance={5} decay={1.6} /> : null}
		</group>
	);
};
/** A grid of windows that switch on one by one as `on` goes 0 → 1 (random order), with a warm glow. */
export const LitWindows: React.FC<{p: Vec3; r?: Vec3; cols?: number; rows?: number; gap?: [number, number]; size?: [number, number]; on: number; seed?: string; frame?: number}> = ({p, r, cols = 5, rows = 2, gap = [1.1, 1.2], size = [0.6, 0.7], on, seed = 'lw', frame = 0}) => (
	<group position={p} rotation={r}>
		{Array.from({length: cols * rows}, (_, i) => {
			const c = i % cols;
			const rr = Math.floor(i / cols);
			const th = random(`${seed}${i}`);
			const lit = on > th ? 1 : 0;
			const tv = lit && random(`${seed}tv${i}`) > 0.8 ? 0.5 + 0.5 * Math.sin(frame * 0.9 + i) : 0;
			const col = tv ? '#7FB8FF' : random(`${seed}c${i}`) > 0.5 ? '#FFD98A' : '#FFC46B';
			return (
				<mesh key={i} position={[(c - (cols - 1) / 2) * gap[0], rr * gap[1], 0.01]} material={pm(lit ? col : '#2A3140', 0.4, 0, lit ? {emissive: col, emissiveIntensity: 1.1 + tv * 0.6} : {})}>
					<planeGeometry args={size} />
				</mesh>
			);
		})}
	</group>
);

/* ───────── 31. street clutter (front = +Z) ───────── */
/** Knock offsets for any prop: tips over and slides when hit at `at` (dir = heading of the hit). */
export const knock = (frame: number, at: number | undefined, dir = 0, power = 1): {p: Vec3; r: Vec3; sq: Vec3} => {
	if (at === undefined || frame < at) return {p: [0, 0, 0], r: [0, 0, 0], sq: [1, 1, 1]};
	const u = (frame - at) / FPS;
	const slide = power * 1.6 * (1 - Math.exp(-u * 3));
	const tip = Math.min(HALF_PI, u * 9 * power);
	return {p: [Math.sin(dir) * slide, 0, Math.cos(dir) * slide], r: [Math.cos(dir) * tip, 0, -Math.sin(dir) * tip], sq: hitPop(frame, at, 0.25)};
};
const Knockable: React.FC<{p: Vec3; frame?: number; hitAt?: number; dir?: number; children: React.ReactNode}> = ({p, frame = 0, hitAt, dir = 0, children}) => {
	const k = knock(frame, hitAt, dir);
	return (
		<group position={[p[0] + k.p[0], p[1], p[2] + k.p[2]]} rotation={k.r}>
			<group scale={k.sq}>{children}</group>
		</group>
	);
};
/** Trash can: lid pops off when hit and trash flies out. */
export const TrashCan: React.FC<{p: Vec3; frame?: number; hitAt?: number; dir?: number}> = ({p, frame = 0, hitAt, dir}) => {
	const lid = hitAt !== undefined ? flyFixed([0, 0.95, 0], [0.6, 3.4, 0.4], frame, hitAt, {ground: 0, bounce: 0.3}) : null;
	return (
		<group>
			<Knockable p={p} frame={frame} hitAt={hitAt} dir={dir}>
				<Cyl p={[0, 0.45, 0]} rt={0.3} rb={0.26} h={0.9} c="#5E6B73" />
				{[0.2, 0.5, 0.8].map((y) => <Cyl key={y} p={[0, y, 0]} rt={0.305 - y * 0.04} h={0.03} c="#4A555C" />)}
				{lid ? null : <Cyl p={[0, 0.93, 0]} rt={0.32} h={0.05} c="#4A555C" />}
			</Knockable>
			{lid ? (
				<group position={[p[0] + lid.p[0], p[1] + lid.p[1], p[2] + lid.p[2]]} rotation={lid.r}>
					<Cyl p={[0, 0, 0]} rt={0.32} h={0.05} c="#4A555C" />
				</group>
			) : null}
			{hitAt !== undefined && frame >= hitAt
				? Array.from({length: 7}, (_, i) => {
						const s = flyFixed([p[0], p[1] + 0.8, p[2]], [(random(`tr${i}`) - 0.5) * 3, 2.5 + random(`tu${i}`) * 2, (random(`tz${i}`) - 0.2) * 3], frame, hitAt, {ground: p[1], bounce: 0.2});
						return (
							<mesh key={i} position={s.p} rotation={s.r} material={pm(['#E8E2D0', '#8C6A44', '#C9473A', '#5C8A4F'][i % 4]!, 0.9)} castShadow>
								{i % 2 ? <boxGeometry args={[0.14, 0.1, 0.08]} /> : <icosahedronGeometry args={[0.07, 0]} />}
							</mesh>
						);
					})
				: null}
		</group>
	);
};
export const Cone: React.FC<{p: Vec3; frame?: number; hitAt?: number; dir?: number}> = ({p, frame, hitAt, dir}) => (
	<Knockable p={p} frame={frame} hitAt={hitAt} dir={dir}>
		<B p={[0, 0.02, 0]} s={[0.42, 0.04, 0.42]} c="#E8622C" />
		<Cyl p={[0, 0.35, 0]} rt={0.03} rb={0.17} h={0.66} c="#F26A2E" />
		<Cyl p={[0, 0.38, 0]} rt={0.1} rb={0.12} h={0.1} c="#F4F1EA" />
	</Knockable>
);
export const Mailbox: React.FC<{p: Vec3; frame?: number; hitAt?: number; dir?: number}> = ({p, frame, hitAt, dir}) => (
	<Knockable p={p} frame={frame} hitAt={hitAt} dir={dir}>
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.2, 0.15, sz * 0.15]} s={[0.05, 0.3, 0.05]} c="#1E3A6B" />))}
		<B p={[0, 0.65, 0]} s={[0.5, 0.7, 0.42]} c="#2456A6" />
		<Cyl p={[0, 1.0, 0]} rt={0.25} h={0.5} c="#2456A6" r={[0, 0, HALF_PI]} />
		<B p={[0, 0.85, 0.22]} s={[0.3, 0.05, 0.02]} c="#0F1E3A" />
	</Knockable>
);
/** Hot-dog style food cart with umbrella (umbrella spins a little in wind). */
export const FoodCart: React.FC<{p: Vec3; r?: Vec3; frame?: number; sign?: string; color?: string}> = ({p, r, frame = 0, sign = 'HOT DOGS', color = '#E05A47'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.75, 0]} s={[1.6, 0.7, 0.8]} c="#D8DDE2" />
		<B p={[0, 1.12, 0]} s={[1.65, 0.05, 0.85]} c="#B9C0C6" />
		<B p={[0, 0.75, 0.41]} s={[1.3, 0.3, 0.01]} c={color} />
		<TextPlane p={[0, 0.75, 0.42]} w={1.2} h={0.26} text={sign} fg="#FFFFFF" />
		{[-1, 1].map((s) => <Cyl key={s} p={[s * 0.6, 0.25, 0.42]} rt={0.25} h={0.08} c="#222" r={[HALF_PI, 0, 0]} />)}
		<Cyl p={[0, 1.7, 0]} rt={0.025} h={1.2} c="#888" />
		<group position={[0, 2.3, 0]} rotation={[0, frame * 0.01, 0]}>
			{Array.from({length: 6}, (_, i) => (
				<mesh key={i} rotation={[0, (i / 6) * Math.PI * 2, 0]} position={[0, 0, 0]} material={pm(i % 2 ? color : '#F4F1EA', 0.8, 0, {side: THREE.DoubleSide})}>
					<coneGeometry args={[1.1, 0.4, 3, 1, true, 0, Math.PI / 3]} />
				</mesh>
			))}
		</group>
	</group>
);
export const ParkedScooter: React.FC<{p: Vec3; r?: Vec3; color?: string; frame?: number; hitAt?: number; dir?: number}> = ({p, r, color = '#3DAA6B', frame, hitAt, dir}) => (
	<Knockable p={p} frame={frame} hitAt={hitAt} dir={dir}>
		<group rotation={r ?? [0, 0, 0.12]}>
			<B p={[0, 0.12, 0]} s={[0.14, 0.04, 0.8]} c={color} />
			<Cyl p={[0, 0.08, 0.38]} rt={0.08} h={0.04} c="#1D1D1F" r={[0, 0, HALF_PI]} />
			<Cyl p={[0, 0.08, -0.38]} rt={0.08} h={0.04} c="#1D1D1F" r={[0, 0, HALF_PI]} />
			<Cyl p={[0, 0.55, 0.38]} rt={0.02} h={0.9} c="#333" />
			<Cyl p={[0, 1.0, 0.38]} rt={0.018} h={0.45} c="#333" r={[0, 0, HALF_PI]} />
		</group>
	</Knockable>
);
/** A bench with a stranger sitting on it (idles, reads a paper, looks up when `lookAt` frame passes). */
export const BenchSitter: React.FC<{p: Vec3; r?: number; frame: number; lookAt?: number; top?: string; skin?: string; seed?: number}> = ({p, r = 0, frame, lookAt, top = '#8E5BA8', skin = '#C68B62', seed = 3}) => {
	const look = lookAt !== undefined && frame > lookAt;
	const id = idle(frame, seed);
	const pose: Pose = look ? {...POSES.sit, ...{head: {turn: 0.6, tilt: -0.1}}, lArm: POSES.shocked.lArm, rArm: POSES.shocked.rArm} : {...POSES.sit, lArm: {fwd: 1.3, out: 0.2, bend: 1.1}, rArm: {fwd: 1.3, out: 0.2, bend: 1.1}, head: {turn: id.pose.head.turn * 0.4, tilt: 0.35}};
	return (
		<group position={p} rotation={[0, r, 0]}>
			<Bench p={[0, 0, 0]} />
			<Character position={[0, 0.05, 0.05]} facing={0} pose={pose} expression={look ? 'shocked' : 'neutral'} top={top} skin={skin} hair="bob" blink={id.blink} />
			{look ? null : <B p={[0, 1.05, 0.45]} s={[0.5, 0.36, 0.01]} c="#EDE8DC" r={[-0.3, 0, 0]} />}
		</group>
	);
};

/* ───────── 32. animals ───────── */
const Bird: React.FC<{flap: number}> = ({flap}) => (
	<group>
		<mesh scale={[0.09, 0.08, 0.14]} material={pm('#8A8F99', 0.8)} castShadow>
			<sphereGeometry args={[1, 7, 5]} />
		</mesh>
		<mesh position={[0, 0.07, 0.1]} scale={0.05} material={pm('#6E7480', 0.8)}>
			<sphereGeometry args={[1, 6, 4]} />
		</mesh>
		<mesh position={[0, 0.06, 0.15]} rotation={[HALF_PI, 0, 0]} material={pm('#E0A43B', 0.6)}>
			<coneGeometry args={[0.012, 0.04, 4]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.06, 0.02, 0]} rotation={[0, 0, s * (0.2 + flap)]} material={pm('#7A808A', 0.8, 0, {side: THREE.DoubleSide})}>
				<boxGeometry args={[0.14, 0.01, 0.1]} />
			</mesh>
		))}
	</group>
);
/** Pigeons pecking around `center`; at `scatterAt` they burst up and away (from `from`, the scare point). */
export const Pigeons: React.FC<{center: Vec3; frame: number; n?: number; scatterAt?: number; from?: Vec3; radius?: number}> = ({center, frame, n = 8, scatterAt, from, radius = 1.2}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const r = (k: string) => random(`pg${i}${k}`);
			const home: Vec3 = [center[0] + (r('x') - 0.5) * radius * 2, center[1], center[2] + (r('z') - 0.5) * radius * 2];
			const wander = Math.sin(frame * 0.03 + i) * 0.15;
			const peck = Math.max(0, Math.sin(frame * 0.5 + i * 2)) ** 4;
			if (scatterAt === undefined || frame < scatterAt + r('d') * 4) {
				return (
					<group key={i} position={[home[0] + wander, home[1] + 0.08, home[2]]} rotation={[peck * 0.6, r('h') * 6 + Math.sin(frame * 0.05 + i) * 0.5, 0]}>
						<Bird flap={0} />
					</group>
				);
			}
			const u = (frame - scatterAt - r('d') * 4) / FPS;
			const away = from ? headingOf(home[0] - from[0], home[2] - from[2]) + (r('a') - 0.5) * 1.4 : r('a') * Math.PI * 2;
			const dist = u * (4 + r('v') * 2);
			const p: Vec3 = [home[0] + Math.sin(away) * dist, home[1] + 0.08 + u * (3 + r('u') * 2) + u * u * 1.5, home[2] + Math.cos(away) * dist];
			return (
				<group key={i} position={p} rotation={[-0.4, away, 0]}>
					<Bird flap={Math.sin(frame * 2.2 + i) * 0.9} />
				</group>
			);
		})}
	</group>
);
const Quad: React.FC<{color: string; len: number; h: number; walk: number; tail: number; head?: React.ReactNode; dark?: string}> = ({color, len, h, walk, tail, head, dark = color}) => (
	<group>
		<mesh position={[0, h, 0]} scale={[len * 0.32, h * 0.45, len * 0.55]} material={pm(color, 0.8)} castShadow>
			<sphereGeometry args={[1, 8, 6]} />
		</mesh>
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
			<group key={`${sx}${sz}`} position={[sx * len * 0.18, h * 0.8, sz * len * 0.36]} rotation={[Math.sin(walk + (sx * sz > 0 ? 0 : Math.PI)) * 0.5, 0, 0]}>
				<mesh position={[0, -h * 0.4, 0]} material={pm(dark, 0.8)} castShadow>
					<boxGeometry args={[len * 0.1, h * 0.8, len * 0.1]} />
				</mesh>
			</group>
		)))}
		<group position={[0, h * 1.15, -len * 0.5]} rotation={[0.7 + Math.sin(tail) * 0.2, Math.sin(tail * 1.3) * 0.5, 0]}>
			<mesh position={[0, len * 0.18, 0]} material={pm(dark, 0.8)}>
				<boxGeometry args={[len * 0.06, len * 0.36, len * 0.06]} />
			</mesh>
		</group>
		<group position={[0, h * 1.35, len * 0.55]}>{head}</group>
	</group>
);
/** A dog: trots along a path, wags, and barks (jaw snaps, little "WOOF" puff) on the frames in `barks`. */
export const Dog: React.FC<{pts: Vec3[]; frame: number; start?: number; speed?: number; color?: string; barks?: number[]}> = ({pts, frame, start = 0, speed = 2.8, color = '#C68A4A', barks = []}) => {
	const m = walkPath(pts, frame, start, {speed, ramp: 0.3});
	const bark = barks.some((b) => frame >= b && frame < b + 8);
	const head = (
		<group rotation={[bark ? -0.3 : 0, 0, 0]}>
			<mesh scale={[0.16, 0.15, 0.2]} material={pm(color, 0.8)} castShadow>
				<sphereGeometry args={[1, 8, 6]} />
			</mesh>
			<mesh position={[0, -0.04, 0.17]} scale={[0.09, 0.07, 0.12]} material={pm(color, 0.8)}>
				<sphereGeometry args={[1, 6, 5]} />
			</mesh>
			<mesh position={[0, -0.02, 0.28]} scale={0.03} material={pm('#1A1A1A', 0.4)}>
				<sphereGeometry args={[1, 6, 4]} />
			</mesh>
			{bark ? <mesh position={[0, -0.12, 0.2]} rotation={[0.5, 0, 0]} scale={[0.07, 0.02, 0.1]} material={pm('#B23A3A', 0.7)}><boxGeometry args={[1, 1, 1]} /></mesh> : null}
			{[-1, 1].map((s) => <mesh key={s} position={[s * 0.12, 0.1, -0.02]} rotation={[0, 0, s * 0.5]} scale={[0.05, 0.12, 0.08]} material={pm('#7A4E2A', 0.8)}><boxGeometry args={[1, 1, 1]} /></mesh>)}
			{[-1, 1].map((s) => <mesh key={`e${s}`} position={[s * 0.06, 0.05, 0.16]} scale={0.022} material={pm('#111', 0.3)}><sphereGeometry args={[1, 6, 4]} /></mesh>)}
		</group>
	);
	return (
		<group position={m.position} rotation={[0, m.facing, 0]}>
			<Quad color={color} dark="#8A5A30" len={0.9} h={0.35} walk={m.s * 7} tail={frame * 0.9} head={head} />
			{bark ? <TextPlane p={[0.2, 1.05, 0.5]} w={0.7} h={0.26} text="WOOF!" fg="#FFFFFF" bg="#E05A47" /> : null}
		</group>
	);
};
/** A cat lounging on a ledge / wall: tail swish, ear flicks, head follows `look` point. Jumps down at `jumpAt`. */
export const Cat: React.FC<{p: Vec3; frame: number; look?: Vec3; color?: string; jumpAt?: number; facing?: number}> = ({p, frame, look, color = '#3B3B3F', jumpAt, facing = 0}) => {
	let pos = p;
	if (jumpAt !== undefined && frame >= jumpAt) {
		const s = flyFixed(p, [Math.sin(facing) * 1.5, 2.2, Math.cos(facing) * 1.5], frame, jumpAt, {ground: 0.14, bounce: 0});
		pos = s.p;
	}
	const turn = look ? Math.max(-0.8, Math.min(0.8, headingOf(look[0] - p[0], look[2] - p[2]) - facing)) : Math.sin(frame * 0.04) * 0.4;
	const head = (
		<group rotation={[0, turn, 0]}>
			<mesh scale={[0.11, 0.1, 0.1]} material={pm(color, 0.8)} castShadow>
				<sphereGeometry args={[1, 8, 6]} />
			</mesh>
			{[-1, 1].map((s) => <mesh key={s} position={[s * 0.06, 0.1, 0]} rotation={[0, 0, s * -0.3 + (s > 0 && frame % 70 < 4 ? 0.4 : 0)]} material={pm(color, 0.8)}><coneGeometry args={[0.035, 0.08, 4]} /></mesh>)}
			{[-1, 1].map((s) => <mesh key={`e${s}`} position={[s * 0.04, 0.02, 0.09]} scale={[0.018, frame % 90 < 3 ? 0.003 : 0.022, 0.01]} material={pm('#C8E86A', 0.3, 0, {emissive: '#8FB82E', emissiveIntensity: 0.4})}><sphereGeometry args={[1, 6, 4]} /></mesh>)}
		</group>
	);
	return (
		<group position={pos} rotation={[0, facing, 0]}>
			<Quad color={color} len={0.55} h={0.18} walk={0} tail={frame * 0.12} head={head} />
		</group>
	);
};

/* ───────── 33. weather ───────── */
/** Rain: streaks falling through a box around `center` (instanced; cheap). */
export const Rain: React.FC<{center: Vec3; frame: number; area?: [number, number, number]; n?: number; speed?: number; wind?: number; amount?: number}> = ({center, frame, area = [24, 10, 16], n = 900, speed = 14, wind = 0.15, amount = 1}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		const m = ref.current;
		if (!m) return;
		const o = new THREE.Object3D();
		const count = Math.floor(n * clamp01(amount));
		for (let i = 0; i < n; i++) {
			const x = (random(`rx${i}`) - 0.5) * area[0];
			const z = (random(`rz${i}`) - 0.5) * area[2];
			const y = ((((random(`ry${i}`) * area[1] - (frame / FPS) * speed) % area[1]) + area[1]) % area[1]);
			o.position.set(center[0] + x + y * wind, center[1] + y, center[2] + z);
			o.rotation.set(0, 0, wind);
			o.scale.setScalar(i < count ? 1 : 0);
			o.updateMatrix();
			m.setMatrixAt(i, o.matrix);
		}
		m.instanceMatrix.needsUpdate = true;
	});
	return (
		<instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false} material={pm('#CFE3F5', 0.2, 0, {transparent: true, opacity: 0.45})}>
			<boxGeometry args={[0.012, 0.42, 0.012]} />
		</instancedMesh>
	);
};
/** Snow: flakes drifting down with sway. */
export const Snow: React.FC<{center: Vec3; frame: number; area?: [number, number, number]; n?: number; amount?: number}> = ({center, frame, area = [24, 10, 16], n = 600, amount = 1}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		const m = ref.current;
		if (!m) return;
		const o = new THREE.Object3D();
		const count = Math.floor(n * clamp01(amount));
		for (let i = 0; i < n; i++) {
			const sp = 0.8 + random(`ss${i}`) * 0.7;
			const y = ((((random(`sy${i}`) * area[1] - (frame / FPS) * sp) % area[1]) + area[1]) % area[1]);
			o.position.set(center[0] + (random(`sx${i}`) - 0.5) * area[0] + Math.sin(frame * 0.05 + i) * 0.3, center[1] + y, center[2] + (random(`sz${i}`) - 0.5) * area[2]);
			o.scale.setScalar(i < count ? 0.6 + random(`sk${i}`) * 0.8 : 0);
			o.updateMatrix();
			m.setMatrixAt(i, o.matrix);
		}
		m.instanceMatrix.needsUpdate = true;
	});
	return (
		<instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false} material={pm('#FFFFFF', 0.6, 0, {emissive: '#FFFFFF', emissiveIntensity: 0.3})}>
			<icosahedronGeometry args={[0.03, 0]} />
		</instancedMesh>
	);
};
/** Lightning flash brightness 0..1 for a strike at `at` (double flicker). Add to Stage3D dim / a white overlay. */
export const lightningFlash = (frame: number, at: number) => {
	const u = frame - at;
	if (u < 0 || u > 10) return 0;
	return u < 2 ? 1 : u < 4 ? 0.2 : u < 6 ? 0.8 : Math.max(0, 1 - (u - 6) / 4) * 0.4;
};

/* ───────── 34. money shops (front = +Z) ───────── */
const ShopBox: React.FC<{w?: number; color: string; trim: string; children?: React.ReactNode}> = ({w = 4, color, trim, children}) => (
	<group>
		<B p={[0, 2.1, -1.0]} s={[w, 4.2, 2]} c={color} />
		<B p={[0, 4.3, -1.0]} s={[w + 0.2, 0.2, 2.1]} c={trim} />
		<B p={[0, 1.2, 0.01]} s={[w * 0.7, 1.8, 0.04]} m={pm('#9FC7E0', 0.05, 0.1, {transparent: true, opacity: 0.55})} />
		<B p={[w * 0.4, 1.1, 0.02]} s={[0.8, 2.1, 0.05]} c={trim} />
		{children}
	</group>
);
export const PawnShop: React.FC<{p: Vec3; r?: Vec3; frame: number; on?: number}> = ({p, r, frame, on = 0.5}) => (
	<group position={p} rotation={r}>
		<ShopBox color="#6B4A3A" trim="#C9A24A">
			<NeonSign p={[-0.3, 3.3, 0.06]} text="PAWN" color="#FFD23F" w={1.6} h={0.5} frame={frame} on={Math.max(0.4, on)} seed={11} />
			{/* three gold balls */}
			{[-0.25, 0, 0.25].map((x, i) => <mesh key={i} position={[1.5 + x, 3.6 - (i === 1 ? 0.25 : 0), 0.3]} material={pm('#E7C14A', 0.25, 0.9)}><sphereGeometry args={[0.13, 10, 8]} /></mesh>)}
			<TextPlane p={[-0.4, 0.55, 0.05]} w={2.2} h={0.3} text="WE BUY GOLD" fg="#FFFFFF" bg="#1E1E22" />
			{[[-1.0, 1.2], [-0.4, 1.4], [0.2, 1.2]].map(([x, y], i) => <mesh key={i} position={[x!, y!, -0.2]} material={pm(['#E7C14A', '#C0C6CC', '#8E5BA8'][i]!, 0.3, 0.8)}><torusGeometry args={[0.12, 0.035, 6, 12]} /></mesh>)}
		</ShopBox>
	</group>
);
/** Crypto ATM: screen shows a price that ticks (and can crash at `crashAt`). */
export const CryptoATM: React.FC<{p: Vec3; r?: Vec3; frame: number; crashAt?: number; price?: number}> = ({p, r, frame, crashAt, price = 64000}) => {
	const crashed = crashAt !== undefined && frame >= crashAt;
	const v = crashed ? price * Math.max(0.08, 1 - (frame - crashAt!) / 20) : price + Math.sin(frame * 0.3) * price * 0.01;
	const txt = `₿ $${Math.round(v).toLocaleString('en-US')}`;
	return (
		<group position={p} rotation={r}>
			<B p={[0, 0.95, 0]} s={[0.8, 1.9, 0.55]} c="#F7931A" />
			<B p={[0, 1.45, 0.28]} s={[0.62, 0.42, 0.02]} c="#0E1216" />
			<TextPlane p={[0, 1.45, 0.3]} w={0.58} h={0.2} text={txt} fg={crashed ? '#FF4D4D' : '#3DFF8A'} glow={1.2} />
			<B p={[0, 1.0, 0.3]} s={[0.4, 0.04, 0.05]} c="#222" />
			<TextPlane p={[0, 1.78, 0.29]} w={0.7} h={0.16} text="BUY CRYPTO" fg="#FFFFFF" />
		</group>
	);
};
/** Lottery kiosk with a jackpot board that counts up (or spins numbers). */
export const LotteryKiosk: React.FC<{p: Vec3; r?: Vec3; frame: number; jackpot?: number}> = ({p, r, frame, jackpot = 480}) => (
	<group position={p} rotation={r}>
		<B p={[0, 1.0, 0]} s={[1.8, 2.0, 1.2]} c="#2F80ED" />
		<B p={[0, 2.15, 0]} s={[2.0, 0.3, 1.4]} c="#F2C94C" />
		<TextPlane p={[0, 2.15, 0.71]} w={1.8} h={0.26} text="LOTTO" fg="#1E2B5C" />
		<B p={[0, 1.4, 0.61]} s={[1.3, 0.5, 0.02]} c="#0E1216" />
		<TextPlane p={[0, 1.4, 0.63]} w={1.2} h={0.4} text={`$${Math.floor(jackpot + frame * 0.37)}M`} fg="#FFD23F" glow={1.3} />
		<B p={[0, 0.9, 0.61]} s={[1.4, 0.04, 0.3]} c="#DDD" />
	</group>
);

/* ───────── 35. billboards that react ───────── */
export type BillboardKey = {at: number; text: string; fg?: string; bg?: string};
/** A billboard whose text changes at key frames (glitches between), optional flicker; tracks the story. */
export const Billboard: React.FC<{p: Vec3; r?: Vec3; w?: number; h?: number; frame: number; keys: BillboardKey[]; pole?: number; lit?: number}> = ({p, r, w = 4, h = 2, frame, keys, pole = 3, lit = 1}) => {
	const sorted = [...keys].sort((a, b) => a.at - b.at);
	let cur = sorted[0]!;
	for (const k of sorted) if (frame >= k.at) cur = k;
	const since = frame - cur.at;
	const glitch = since >= 0 && since < 5 && cur !== sorted[0];
	const jitter = glitch ? (random(`bb${frame}`) - 0.5) * 0.15 : 0;
	return (
		<group position={p} rotation={r}>
			{[-1, 1].map((s) => <Cyl key={s} p={[s * w * 0.3, pole / 2, -0.1]} rt={0.08} h={pole} c="#5A5F66" />)}
			<B p={[0, pole + h / 2, -0.12]} s={[w + 0.2, h + 0.2, 0.15]} c="#2B3038" />
			<group position={[jitter, pole + h / 2, 0]}>
				<TextPlane w={w} h={h} text={glitch && since % 2 ? '▒▒▒▒' : cur.text} fg={cur.fg ?? '#FFFFFF'} bg={cur.bg ?? '#E05A47'} glow={0.6 * lit} />
			</group>
			<B p={[0, pole - 0.05, 0.15]} s={[w, 0.06, 0.3]} c="#3A3F46" />
		</group>
	);
};

/* ───────── 36. rooms behind windows ───────── */
/** A window on a facade with a small furnished room behind it; lights on with `on`; someone walks past inside. */
export const WindowRoom: React.FC<{p: Vec3; r?: Vec3; w?: number; h?: number; on?: number; frame: number; wall?: string; person?: boolean; tv?: boolean; facade?: {w: number; h: number; color: string; y?: number}}> = ({p, r, w = 1.6, h = 1.3, on = 1, frame, wall = '#E8D9C0', person = true, tv = true, facade}) => {
	const walkX = Math.sin(frame * 0.02) * w * 0.45;
	// optional building front with a hole for the window (facade.y = height of the window centre above the ground)
	const fy = facade?.y ?? 0;
	const fw = facade?.w ?? 0;
	const fh = facade?.h ?? 0;
	return (
		<group position={p} rotation={r}>
			{facade ? (
				<group>
					<B p={[0, (fh - fy + h / 2) / 2, -0.1]} s={[fw, fh - fy - h / 2, 0.2]} c={facade.color} />
					<B p={[0, (-fy - h / 2) / 2, -0.1]} s={[fw, fy - h / 2, 0.2]} c={facade.color} />
					<B p={[-(fw / 4 + w / 4), 0, -0.1]} s={[fw / 2 - w / 2, h, 0.2]} c={facade.color} />
					<B p={[fw / 4 + w / 4, 0, -0.1]} s={[fw / 2 - w / 2, h, 0.2]} c={facade.color} />
				</group>
			) : null}
			{/* frame */}
			{[[0, h / 2, w + 0.16, 0.08], [0, -h / 2, w + 0.16, 0.08], [-w / 2, 0, 0.08, h], [w / 2, 0, 0.08, h], [0, 0, 0.04, h]].map((b, i) => <B key={i} p={[b[0]!, b[1]!, 0.02]} s={[b[2]!, b[3]!, 0.06]} c="#F4F1EA" />)}
			<mesh position={[0, 0, 0]} material={pm('#BFD9EA', 0.05, 0.1, {transparent: true, opacity: 0.18})}>
				<planeGeometry args={[w, h]} />
			</mesh>
			{/* the room, 2.2 m deep */}
			<group position={[0, -h / 2 - 0.9, -1.2]}>
				<B p={[0, 0, 0]} s={[w + 1.4, 0.05, 2.4]} c="#A0683E" shadow={false} />
				<B p={[0, 1.4, -1.2]} s={[w + 1.4, 2.8, 0.05]} c={wall} shadow={false} />
				{[-1, 1].map((s) => <B key={s} p={[s * (w / 2 + 0.7), 1.4, 0]} s={[0.05, 2.8, 2.4]} c={wall} shadow={false} />)}
				<B p={[0, 2.8, 0]} s={[w + 1.4, 0.05, 2.4]} c="#F4F1EA" shadow={false} />
				<B p={[-0.5, 0.42, -0.7]} s={[1.3, 0.4, 0.7]} c="#3F7F6E" />
				<B p={[-0.5, 0.75, -1.0]} s={[1.3, 0.5, 0.15]} c="#3F7F6E" />
				{tv ? <B p={[0.7, 1.2, -1.12]} s={[0.9, 0.5, 0.04]} m={pm('#5FA8E8', 0.3, 0, {emissive: '#5FA8E8', emissiveIntensity: on * (0.6 + 0.4 * Math.sin(frame * 0.8))})} /> : null}
				<B p={[0.9, 1.9, -1.1]} s={[0.4, 0.3, 0.02]} c="#C0533A" />
				{person ? <Character position={[walkX, 0.02, -0.3]} facing={Math.cos(frame * 0.02) > 0 ? HALF_PI : -HALF_PI} pose={POSES.stand} top="#56CCF2" hair="curly" scale={0.95} /> : null}
				{on > 0 ? <pointLight position={[0, 2.4, 0]} intensity={4 * on} distance={5} decay={1.5} color="#FFD7A0" /> : null}
			</group>
		</group>
	);
};

/* ───────── 37. toy-city tilt-shift ───────── */
/** Stage3D extras for the miniature look: strong edge blur, punchy colour, warm grade. Spread after the base stage. */
export const TILT_SHIFT = {polish: {bloom: 0.25, vignette: 0.35, grain: 0.1, grade: 0.6, blur: 0.9}};
/** A high, steep, long-lens camera over `c` (that, plus TILT_SHIFT, reads as a toy model). */
export const tiltCam = (c: Vec3, frame: number, o: {dist?: number; yaw?: number; drift?: number} = {}) => {
	const {dist = 22, yaw = 0.6, drift = 0.002} = o;
	const a = yaw + frame * drift;
	return {position: [c[0] + Math.sin(a) * dist * 0.55, c[1] + dist * 0.8, c[2] + Math.cos(a) * dist * 0.55] as Vec3, target: c, fov: 22};
};

/* ───────── 38. neighbourhoods ───────── */
/** Suburb street: houses with lawns and fences either side of a quiet road (road along X at z = 0). */
export const Suburb: React.FC<{frame?: number; lights?: number; forSale?: number}> = ({frame = 0, lights = 0.2, forSale = -1}) => (
	<group>
		<mesh rotation={[-HALF_PI, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={mc('#86B86F', 0.95)}>
			<planeGeometry args={[200, 200]} />
		</mesh>
		<mesh rotation={[-HALF_PI, 0, 0]} position={[0, 0, 0]} receiveShadow material={mc('#55595F', 0.95)}>
			<planeGeometry args={[80, 6]} />
		</mesh>
		{[-1, 1].map((side) => (
			<group key={side}>
				<B p={[0, 0.06, side * 3.7]} s={[80, 0.12, 1.4]} c="#C9C4B8" />
				{Array.from({length: 6}, (_, i) => {
					const x = -15 + i * 6;
					return (
						<group key={i} position={[x, 0, side * 9]} rotation={[0, side > 0 ? Math.PI : 0, 0]}>
							<group scale={2.2}>
								<House lightsOn={lights} frame={frame} forSale={forSale === i + (side > 0 ? 6 : 0)} />
							</group>
							{Array.from({length: 9}, (_, k) => <B key={k} p={[-2.4 + k * 0.6, 0.35, 4.2]} s={[0.08, 0.7, 0.08]} c="#F4F1EA" />)}
							<B p={[0, 0.55, 4.2]} s={[5, 0.06, 0.05]} c="#F4F1EA" />
							<B p={[1.8, 0.02, 3]} s={[1.0, 0.04, 3]} c="#BDB8AC" />
							<StreetTree p={[-2.3, 0, 2.6]} s={0.9} />
						</group>
					);
				})}
			</group>
		))}
	</group>
);
/** Beach: sand, rolling sea, palms, umbrellas, a lifeguard tower. Shoreline along X at z = -4, sea beyond. */
export const Beach: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<mesh rotation={[-HALF_PI, 0, 0]} position={[0, 0, 6]} receiveShadow material={mc('#EBD9A6', 0.95)}>
			<planeGeometry args={[120, 24]} />
		</mesh>
		<mesh rotation={[-HALF_PI, 0, 0]} position={[0, -0.05 + Math.sin(frame * 0.06) * 0.03, -30]} receiveShadow material={pm('#2E8FB8', 0.15, 0.2, {transparent: true, opacity: 0.92})}>
			<planeGeometry args={[200, 52]} />
		</mesh>
		{Array.from({length: 3}, (_, i) => {
			const u = ((frame * 0.008 + i / 3) % 1);
			return (
				<mesh key={i} rotation={[-HALF_PI, 0, 0]} position={[0, 0.01, -4 - 6 * (1 - u)]} material={pm('#F4FBFF', 0.3, 0, {transparent: true, opacity: 0.6 * Math.sin(u * Math.PI)})}>
					<planeGeometry args={[120, 0.35]} />
				</mesh>
			);
		})}
		{[-12, -4, 7, 15].map((x, i) => (
			<group key={x} position={[x, 0, 9 + (i % 2) * 2]}>
				<Cyl p={[0, 2.2, 0]} rt={0.12} rb={0.2} h={4.4} c="#9A6B42" r={[0, 0, 0.12]} />
				{Array.from({length: 6}, (_, k) => (
					<mesh key={k} position={[0.25, 4.4, 0]} rotation={[0.5 + Math.sin(frame * 0.05 + k) * 0.05, (k / 6) * Math.PI * 2, 0]} material={pm('#3F8F4A', 0.8, 0, {side: THREE.DoubleSide})}>
						<planeGeometry args={[0.5, 2.2]} />
					</mesh>
				))}
			</group>
		))}
		{[[-7, 3, '#E05A47'], [-1, 4, '#2F80ED'], [4, 2.5, '#F2C94C']].map(([x, z, c]) => (
			<group key={String(x)} position={[x as number, 0, z as number]}>
				<Cyl p={[0, 1.1, 0]} rt={0.03} h={2.2} c="#EEE" />
				<mesh position={[0, 2.2, 0]} material={pm(c as string, 0.8, 0, {side: THREE.DoubleSide})}>
					<coneGeometry args={[1.2, 0.5, 8, 1, true]} />
				</mesh>
				<B p={[0.9, 0.05, 0.4]} s={[0.8, 0.02, 1.7]} c="#F4F1EA" />
			</group>
		))}
		<group position={[10, 0, 2]}>
			{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.7, 1.2, sz * 0.7]} s={[0.12, 2.4, 0.12]} c="#F4F1EA" />))}
			<B p={[0, 2.6, 0]} s={[2, 1.0, 2]} c="#E05A47" />
			<B p={[0, 3.2, 0]} s={[2.4, 0.12, 2.4]} c="#F4F1EA" />
		</group>
	</group>
);
/** Industrial: factory, shipping containers, chain-link fence, a crane, puddly concrete. */
export const Industrial: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<mesh rotation={[-HALF_PI, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={mc('#8D8E8A', 0.95)}>
			<planeGeometry args={[200, 200]} />
		</mesh>
		<group position={[-6, 0, -12]} scale={3}>
			<Factory running={1} frame={frame} sign="PLANT 9" />
		</group>
		{[[4, -8, '#C0533A'], [4, -8 + 2.6, '#2F80ED'], [10, -9, '#3DAA6B']].map(([x, z, c], i) => (
			<group key={i} position={[x as number, 0, z as number]}>
				<B p={[0, 1.3, 0]} s={[6, 2.6, 2.4]} c={c as string} />
				{Array.from({length: 12}, (_, k) => <B key={k} p={[-2.8 + k * 0.5, 1.3, 1.21]} s={[0.08, 2.4, 0.02]} c="#2A2A2A" shadow={false} />)}
			</group>
		))}
		<B p={[4, 3.9, -6.7]} s={[6, 2.6, 2.4]} c="#F2C94C" />
		{Array.from({length: 16}, (_, i) => <Cyl key={i} p={[-12 + i * 1.6, 1.1, 4]} rt={0.04} h={2.2} c="#9AA0A6" />)}
		<mesh position={[0, 1.1, 4]} material={pm('#B9BEC4', 0.5, 0.6, {transparent: true, opacity: 0.35, side: THREE.DoubleSide, wireframe: true})}>
			<planeGeometry args={[25, 2.2, 50, 5]} />
		</mesh>
		<group position={[14, 0, -14]}>
			<B p={[0, 7, 0]} s={[0.8, 14, 0.8]} c="#F2C94C" />
			<group position={[0, 14, 0]} rotation={[0, Math.sin(frame * 0.01) * 0.4, 0]}>
				<B p={[-4, 0, 0]} s={[12, 0.6, 0.6]} c="#F2C94C" />
				<B p={[-9, -3, 0]} s={[0.04, 6, 0.04]} c="#333" />
			</group>
		</group>
	</group>
);

/* ───────── 7. the city reacts ───────── */
/** 0..1 "has reacted" for a listener at `p` to an event at `src` on frame `at` (sound travels ~40 m/s, plus nerves). */
export const reactAt = (frame: number, at: number, p: Vec3, src: Vec3, delay = 3) => {
	const d = Math.hypot(p[0] - src[0], p[2] - src[2]);
	return smooth((frame - at - delay - (d / 40) * FPS) / 5);
};
/** A parked car whose alarm goes off at `at`: indicators flash, it rocks, beeps visually (WEE-OO tag). */
export const CarAlarm: React.FC<{p: Vec3; r?: Vec3; c?: string; frame: number; at?: number}> = ({p, r, c = '#3E7CB1', frame, at}) => {
	const on = at !== undefined && frame >= at && frame < at + 120;
	const blink = on && Math.floor((frame - at!) / 5) % 2 === 0;
	const rock = on ? Math.sin((frame - at!) * 1.2) * 0.02 * Math.exp(-(frame - at!) / 40) : 0;
	return (
		<group position={p} rotation={r}>
			<group rotation={[rock, 0, rock * 0.5]}>
				<Car p={[0, 0, 0]} c={c} />
				{blink
					? [-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
							<mesh key={`${sx}${sz}`} position={[sx * 1.82, 0.62, sz * 0.75]} material={pm('#FFB020', 0.3, 0, {emissive: '#FFB020', emissiveIntensity: 3})}>
								<boxGeometry args={[0.05, 0.12, 0.18]} />
							</mesh>
						)))
					: null}
			</group>
			{blink ? <TextPlane p={[0, 2.0, 0]} w={1.2} h={0.36} text="WEE-OO" fg="#FFFFFF" bg="#E05A47" /> : null}
		</group>
	);
};

/* ───────── 5. path of damage ───────── */
/**
 * Given a walk path, start frame and speed (same as walkPath / goatTrot), return the frame Chewbert (or anyone)
 * reaches each point in `items` (nearest point on the path). Feed those frames to the props' hitAt.
 */
export const hitFramesAlong = (pts: Vec3[], start: number, speed: number, items: Vec3[], reach = 0.6): number[] => {
	const segs: Array<{a: Vec3; b: Vec3; s0: number; len: number}> = [];
	let s = 0;
	for (let i = 0; i < pts.length - 1; i++) {
		const a = pts[i]!;
		const b = pts[i + 1]!;
		const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
		segs.push({a, b, s0: s, len});
		s += len;
	}
	return items.map((q) => {
		let best = {d: Infinity, s: 0};
		for (const g of segs) {
			const t = g.len > 0 ? clamp01(((q[0] - g.a[0]) * (g.b[0] - g.a[0]) + (q[2] - g.a[2]) * (g.b[2] - g.a[2])) / (g.len * g.len)) : 0;
			const x = g.a[0] + (g.b[0] - g.a[0]) * t;
			const z = g.a[2] + (g.b[2] - g.a[2]) * t;
			const d = Math.hypot(q[0] - x, q[2] - z);
			if (d < best.d) best = {d, s: g.s0 + g.len * t};
		}
		return Math.round(start + ((Math.max(0, best.s - reach) / speed) * FPS) + 0.25 * FPS);
	});
};

/* ───────── 52. level of detail + far-shadow culling ───────── */
/** Render `near` when the camera is within `dist` of `p`, else `far` (or nothing). Pass the shot's camera position. */
export const Lod: React.FC<{p: Vec3; cam: Vec3; dist?: number; near: React.ReactNode; far?: React.ReactNode}> = ({p, cam, dist = 25, near, far = null}) => {
	const d = Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]);
	return <>{d < dist ? near : far}</>;
};
/** Turns off castShadow on every mesh inside when the group is further than `dist` from `cam` (saves render time). */
export const FarShadows: React.FC<{p: Vec3; cam: Vec3; dist?: number; children: React.ReactNode}> = ({p, cam, dist = 30, children}) => {
	const ref = useRef<THREE.Group>(null);
	const far = Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]) > dist;
	useLayoutEffect(() => {
		ref.current?.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.isMesh) {
				if (m.userData.shadowWas === undefined) m.userData.shadowWas = m.castShadow;
				m.castShadow = far ? false : (m.userData.shadowWas as boolean);
			}
		});
	});
	return (
		<group ref={ref} position={p}>
			{children}
		</group>
	);
};
