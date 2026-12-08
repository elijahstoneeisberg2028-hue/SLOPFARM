/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Piggy Bank Went Into Labor". Made-up characters only (you, Chewbert,
 * two nurses). Keyed to samples/piggy/timeline.json. A delivery room: a giant screaming piggy bank on the bed, babies
 * popping out of its coin slot in bursts of coins, the babies having babies until the room is full and pops, then the
 * ruins with Chewbert's bill. Frame 0 is PRE frames into the first birth (baby mid-flight, coins spraying); the ending
 * restarts that birth PRE frames before the last frame, so the last frame is frame 0.
 */
import React from 'react';
import * as THREE from 'three';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, person, runPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, tm, speckTex, tileTex, Window} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Puff} from '../kit/Retro3D';
import {Sign} from '../kit/Buildings3D';
import {CoinPile} from '../kit/Money3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'twins', 'faint', 'doctor', 'sign', 'compound', 'fact', 'flood', 'boom', 'bill', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 5;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 50): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const smooth = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
/** one full spin (or `n` spins) starting at kf: back to the same heading afterwards */
const spin = (f: number, kf: number, dur = 13, n = 1) => (f < kf ? 0 : 2 * Math.PI * n * ease.out(Math.min(1, (f - kf) / dur)));

const PINK = new THREE.MeshStandardMaterial({color: '#F7A3C2', roughness: 0.55, flatShading: true});
const PINK2 = new THREE.MeshStandardMaterial({color: '#EE7FA8', roughness: 0.55, flatShading: true});
const DARK = new THREE.MeshStandardMaterial({color: '#2A1A22', roughness: 0.6});
const WHITE = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.4});
const GOLD = new THREE.MeshStandardMaterial({color: '#F2C230', metalness: 0.7, roughness: 0.3, emissive: '#5A3A00', emissiveIntensity: 0.4});
const SPH = new THREE.SphereGeometry(1, 14, 10);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
const COIN = new THREE.CylinderGeometry(0.06, 0.06, 0.014, 12);

/** A piggy bank (body radius 0.5, facing +z, feet at y 0). `scream` opens the mouth, `eyes` 'x' for fainted. */
const Piggy: React.FC<{scream?: number; wide?: boolean}> = ({scream = 0, wide = false}) => (
	<group>
		<mesh position={[0, 0.5, 0]} scale={[0.5, 0.43, 0.58]} geometry={SPH} material={PINK} />
		<mesh position={[0, 0.52, 0.6]} rotation={[Math.PI / 2, 0, 0]} scale={[0.17, 0.12, 0.17]} geometry={CYL} material={PINK2} />
		{[-0.06, 0.06].map((x) => <mesh key={x} position={[x, 0.53, 0.665]} scale={[0.03, 0.04, 0.01]} geometry={SPH} material={DARK} />)}
		{[-0.18, 0.18].map((x) => (
			<group key={x}>
				<mesh position={[x, 0.72, 0.43]} scale={wide ? 0.075 : 0.055} geometry={SPH} material={WHITE} />
				<mesh position={[x, 0.72, 0.49]} scale={wide ? 0.04 : 0.032} geometry={SPH} material={DARK} />
				<mesh position={[x * 1.35, 0.9, 0.12]} rotation={[0.3, 0, x > 0 ? -0.5 : 0.5]} scale={[0.1, 0.16, 0.05]} geometry={SPH} material={PINK2} />
			</group>
		))}
		{scream > 0 ? <mesh position={[0, 0.34, 0.53]} scale={[0.12, 0.08 * scream + 0.01, 0.04]} geometry={SPH} material={DARK} /> : null}
		{[-0.25, 0.25].flatMap((x) => [-0.3, 0.3].map((z) => <mesh key={`${x}${z}`} position={[x, 0.1, z]} scale={[0.09, 0.2, 0.09]} geometry={CYL} material={PINK2} />))}
		<mesh position={[0, 0.93, -0.05]} scale={[0.2, 0.02, 0.04]} geometry={SPH} material={DARK} />
		<mesh position={[0, 0.55, -0.6]} rotation={[0, Math.PI / 2, 0]}>
			<torusGeometry args={[0.06, 0.018, 6, 12, Math.PI * 1.5]} />
			<primitive object={PINK2} attach="material" />
		</mesh>
	</group>
);
/** cheap crowd pig (body + snout) */
const MiniPig: React.FC = () => (
	<group>
		<mesh position={[0, 0.5, 0]} scale={[0.5, 0.43, 0.58]} geometry={SPH} material={PINK} />
		<mesh position={[0, 0.52, 0.6]} rotation={[Math.PI / 2, 0, 0]} scale={[0.17, 0.12, 0.17]} geometry={CYL} material={PINK2} />
		{[-0.18, 0.18].map((x) => <mesh key={x} position={[x, 0.72, 0.47]} scale={0.045} geometry={SPH} material={DARK} />)}
	</group>
);

const MAMA: Vec3 = [0, 0.6, -1.7];
const MAMA_S = 1.9;
const SLOT: Vec3 = [0, MAMA[1] + 0.93 * MAMA_S, MAMA[2] - 0.05 * MAMA_S];
const YOU: Vec3 = [-1.4, 0, -0.5];
const CHEW: Vec3 = [1.3, 0.55, -0.75];
const PILE: Vec3 = [-1.5, 0, 0.35];

/** baby launched at frame f0 (relative clock) toward landing spot `to`; returns null before launch */
const babyAt = (age: number, to: Vec3, s: number): {p: Vec3; rot: number; s: number} | null => {
	if (age < 0) return null;
	const T = 22;
	const u = Math.min(1, age / T);
	const p: Vec3 = [lerp(SLOT[0], to[0], u), lerp(SLOT[1], to[1], u) + 1.1 * Math.sin(Math.PI * u), lerp(SLOT[2], to[2], u)];
	const settle = age > T ? Math.max(0, 0.25 * Math.sin((age - T) * 0.5) * Math.exp(-(age - T) * 0.15)) : 0;
	return {p: [p[0], p[1] + settle, p[2]], rot: u < 1 ? u * 9 : 0, s};
};

const BLAST0 = cam([0.7, 1.65, 3.4], [0.0, 1.45, -1.4], 54);
const CAMS: Record<Exclude<Shot, 'hook'>, [Cam, Cam]> = {
	twins: [cam([-1.4, 1.7, 2.9], [0.2, 1.4, -1.5], 52), cam([-0.6, 1.9, 2.3], [0.2, 1.5, -1.5], 50)],
	faint: [cam([0.6, 1.5, 2.2], [-1.4, 0.9, -0.3], 50), cam([0.3, 1.2, 1.6], [-1.5, 0.6, -0.1], 50)],
	doctor: [cam([-0.3, 1.5, 1.8], [1.2, 1.3, -0.9], 48), cam([0.1, 1.45, 1.3], [1.25, 1.3, -0.9], 46)],
	sign: [cam([0.3, 1.4, 1.2], [1.25, 1.35, -0.9], 46), cam([0.5, 1.38, 0.95], [1.25, 1.35, -0.9], 44)],
	compound: [cam([2.2, 2.0, 3.2], [-0.2, 1.0, -1.2], 54), cam([-1.8, 2.4, 3.0], [0.0, 1.0, -1.2], 56)],
	fact: [cam([0, 3.6, 3.6], [0, 0.8, -0.8], 56), cam([1.5, 4.2, 3.2], [0, 0.9, -0.8], 58)],
	flood: [cam([0, 2.4, 4.2], [0, 1.6, -1.0], 56), cam([0, 3.0, 5.2], [0, 1.8, -1.0], 58)],
	boom: [cam([0, 3.0, 6.0], [0, 2.0, -1.0], 58), cam([0, 6.0, 11], [0, 3.0, -1.0], 60)],
	bill: [cam([0.2, 1.6, 2.9], [0.3, 1.3, -1.0], 48), cam([0.2, 1.55, 2.5], [0.3, 1.32, -1.0], 46)],
	loop: [cam([-0.8, 1.6, 2.2], [-0.4, 1.3, -1.4], 50), BLAST0],
};

const NURSE = (seed: string) => ({...person(seed), top: '#7FD1C7', legs: '#7FD1C7'});

export const PiggyBirth3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = smooth((frame - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const endStart = last - PRE;
	/* birth clock of the first baby: frame 0 is PRE in; the ending restarts it */
	const bt = frame >= endStart ? frame - endStart : frame + PRE;
	const ending = frame >= endStart;

	/* camera: frame 0 / last frame = BLAST0 (the hook rushes in from it); loop eases back to it */
	let c: Cam;
	if (shot === 'hook') {
		const kk = smooth(frame / Math.max(1, cues.twins));
		c = {p: v3(BLAST0.p, [0.2, 1.75, 1.6], kk), t: v3(BLAST0.t, [0, 1.6, -1.6], kk), fov: BLAST0.fov};
	} else if (ending) c = BLAST0;
	else {
		const [ca, cb] = CAMS[shot];
		const kc = shot === 'loop' ? smooth((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const kicks = [at('hook', 'savings'), at('twins', 'twins'), at('twins', 'triplets'), at('faint', 'coins'), at('doctor', 'not'), at('sign', 'teeth'), at('compound', 'interest'), at('flood', 'thousand'), at('boom', 'pops'), at('bill', 'pig'), at('loop', 'labor')];
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? smooth((f - kf + 2) / 5) : 1 - smooth((f - kf - 3) / 13)) : 0);
	const punch = Math.max(pk(bt, 1), ...kicks.map((kf) => (ending ? 0 : pk(frame, kf))));
	const camera = {position: c.p, target: c.t, fov: c.fov - 6 * punch};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 80 < 3;

	/* births: baby 0 on the bt clock (hook + ending), then a second on "savings", twins, triplets */
	const births: Array<{age: number; to: Vec3; s: number}> = [];
	const hookish = shot === 'hook' || ending || shot === 'loop';
	births.push({age: hookish ? bt : 999, to: [0.9, 0, 0.6], s: 0.55});
	if (!ending && shot !== 'loop' && shot !== 'bill' && shot !== 'boom') {
		births.push({age: frame - at('hook', 'savings') + 4, to: [-0.6, 0, 0.9], s: 0.5});
		births.push({age: frame - at('twins', 'twins') + 2, to: [0.4, 0, 1.4], s: 0.45});
		births.push({age: frame - at('twins', 'twins') + 6, to: [-0.2, 0, 1.6], s: 0.45});
		[0, 3, 6].forEach((d, i) => births.push({age: frame - at('twins', 'triplets') + d, to: [[1.6, 0, 0.3], [-0.9, 0, 1.9], [0.9, 0, 1.9]][i] as Vec3, s: 0.42}));
	}
	/* nonstop deliveries: a baby every 5 frames from "savings" until the room pops */
	if (!ending && shot !== 'loop' && shot !== 'bill' && shot !== 'boom') {
		const s0 = at('hook', 'savings');
		for (let f0 = s0 + 10; f0 <= frame && f0 < cues.boom; f0 += 5) {
			const age = frame - f0;
			if (age > 34) continue;
			const j = Math.floor(f0 / 5);
			births.push({age, to: [lerp(-2.2, 2.2, random(`bx${j}`)), 0, lerp(-0.2, 2.2, random(`bz${j}`))], s: 0.3 + 0.2 * random(`bs${j}`)});
		}
	}
	const allAges = births.map((b) => b.age);
	const lastBirth = Math.min(...allAges.filter((a) => a >= 0 && a < 30), 99);
	const scream = 0.5 + 0.5 * Math.sin(frame * 0.35);

	/* coin bursts from the slot at every birth */
	const coins: React.ReactNode[] = [];
	births.forEach((b, bi) => {
		if (b.age < 0 || b.age > 40) return;
		for (let i = 0; i < (bi < 8 ? 18 : 6); i++) {
			const t = b.age / 30;
			const a = random(`ca${bi}${i}`) * Math.PI * 2;
			const sp = 1.5 + random(`cs${bi}${i}`) * 3;
			const vy = 2 + random(`cv${bi}${i}`) * 4;
			const y = SLOT[1] + vy * t - 4.9 * t * t;
			if (y < 0.02) continue;
			coins.push(<mesh key={`${bi}-${i}`} position={[SLOT[0] + Math.cos(a) * sp * t, y, SLOT[2] + Math.abs(Math.sin(a)) * sp * t * 1.4]} rotation={[b.age * 0.5 + i, i, 0]} geometry={COIN} material={GOLD} />);
		}
	});

	/* the crowd: babies having babies (compound -> flood), then flung out when the room pops */
	const growth = shot === 'compound' ? lerp(0, 90, smooth((frame - cues.compound) / (cues.fact - cues.compound))) : shot === 'fact' ? lerp(90, 200, smooth((frame - cues.fact) / (cues.flood - cues.fact))) : shot === 'flood' ? lerp(200, 320, smooth((frame - cues.flood) / (cues.boom - cues.flood))) : shot === 'boom' ? 320 : 0;
	const popT = shot === 'boom' ? (frame - at('boom', 'pops')) / 30 : -1;
	const crowd: React.ReactNode[] = [];
	for (let i = 0; i < Math.floor(growth); i++) {
		const layer = Math.floor(i / 50);
		const base: Vec3 = [lerp(-2.9, 2.9, random(`px${i}`)), layer * 0.55, lerp(-2.6, 2.2, random(`pz${i}`))];
		const pop = Math.min(1, (growth - i) / 3);
		const hop = Math.sin(Math.min(1, (growth - i) / 3) * Math.PI) * 0.6;
		let p: Vec3 = [base[0], base[1] + hop, base[2]];
		let rot = random(`pr${i}`) * 6;
		if (popT > 0) {
			const dir = new THREE.Vector3(base[0], 0.6 + random(`pu${i}`), base[2] + 0.5).normalize();
			const sp = 6 + random(`ps${i}`) * 8;
			p = [base[0] + dir.x * sp * popT, base[1] + (dir.y * sp + 4) * popT - 4.9 * popT * popT, base[2] + dir.z * sp * popT];
			rot += popT * 12;
		}
		crowd.push(
			<group key={i} position={p} rotation={[popT > 0 ? rot : 0, rot, 0]} scale={0.5 * pop}>
				<MiniPig />
			</group>,
		);
	}
	const roomGone = shot === 'bill' || (shot === 'boom' && popT > 0);

	/* you: shocked by the bed -> faint backwards into the coins -> lying there -> (loop) feeding the new piggy */
	let you: React.ReactNode = null;
	const youExpr: Expression = 'shocked';
	if (shot === 'hook' || shot === 'twins' || ending) {
		const pose = mixPose(POSES.shocked, POSES.panic, 0.5 + 0.5 * Math.sin(frame * 0.25));
		you = <Character {...HERO} position={YOU} facing={0.6 + spin(bt, 0, 14) + (ending ? 0 : spin(frame, at('hook', 'savings')) + spin(frame, at('twins', 'twins'), 12, 2) + spin(frame, at('twins', 'triplets'), 14, 3))} pose={pose} expression={youExpr} blink={blink} />;
	} else if (shot === 'faint' || shot === 'doctor' || shot === 'sign') {
		const f = shot === 'faint' ? smooth((frame - at('faint', 'faint') + 2) / 10) : 1;
		you = (
			<group position={[PILE[0], 0.15 * f, PILE[2] - 0.6]} rotation={[-1.45 * f, 0.6 + spin(frame, at('faint', 'faint'), 12, 2), 0]}>
				<Character {...HERO} position={[0, 0, 0]} facing={0} pose={POSES.shocked} expression={f > 0.5 ? 'worried' : 'shocked'} blink={false} />
			</group>
		);
	} else if (shot === 'bill') {
		you = <Character {...HERO} position={[-0.75, 0, -0.4]} facing={0.5 + spin(frame, at('bill', 'pig'), 16, 3)} pose={POSES.worried} expression="worried" blink={blink} />;
	} else if (shot === 'loop') {
		you = <Character {...HERO} position={[-0.75, 0, -0.85]} facing={0.9} pose={frame >= at('loop', 'coin') ? POSES.give : POSES.stand} expression="happy" blink={blink} />;
	}

	/* nurses sprinting back and forth across the front of the room */
	const nurses = roomGone || shot === 'hook' || shot === 'loop' || ending || shot === 'flood' || shot === 'fact' || shot === 'compound'
		? null
		: [0, 1].map((n) => {
				const ph = frame * 0.045 + n * 0.5;
				const x = Math.sin(ph * Math.PI * 2) * 2.4;
				const dir = Math.cos(ph * Math.PI * 2) > 0 ? 1 : -1;
				return <Character key={n} {...NURSE(`nurse${n}`)} position={[x, 0, 0.9 + n * 0.7]} facing={dir * Math.PI / 2 + kicks.reduce((a, kf) => a + spin(frame, kf + n * 3, 12), 0)} pose={mixPose(runPose(frame * 0.5 + n), POSES.panic, 0.35)} expression="shocked" blink={blink} />;
			});

	const billScale = shot === 'bill' ? ease.out(span(frame, at('bill', 'bill') - 2, 7)) : 0;
	const room = roomGone ? null : (
		<group>
			<RoomShell w={6.4} d={6} h={3.2} floor={tm('hospfloor', tileTex('#E9F1F2', '#D3E0E2', '#B9CACD', 8, 7))} wall={tm('hospwall', speckTex('#DCEFF0', 0.03))} lower={tm('hosplow', speckTex('#7FB8C2', 0.03))} trim="#F4F8F8" />
			<Window p={[-2.0, 1.8, -2.98]} w={1.2} h={1.0} mood="day" blinds />
			<B p={[1.9, 2.0, -2.98]} s={[0.9, 0.55, 0.04]} c="#10181C" />
			<Sign p={[1.9, 2.0, -2.95]} w={0.8} h={0.24} text="♥ $ $ $" lit opts={{fg: '#3DDC84', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
			<Sign p={[1.9, 2.55, -2.97]} w={1.0} h={0.22} text="DR. CHEWBERT" lit opts={{fg: '#FFFFFF', bg: '#2E6E8E', face: 'sans', weight: 900}} res={128} />
			{/* bed */}
			<B p={[0, 0.3, -1.7]} s={[2.3, 0.12, 2.0]} c="#BFC6CC" />
			<B p={[0, 0.45, -1.7]} s={[2.2, 0.2, 1.9]} c="#FFFFFF" />
			<B p={[0, 0.75, -2.7]} s={[2.3, 0.9, 0.08]} c="#9AA4AC" />
			{[-1.05, 1.05].flatMap((x) => [-2.6, -0.8].map((z) => <B key={`${x}${z}`} p={[x, 0.15, z]} s={[0.06, 0.3, 0.06]} c="#7D868D" />))}
			{/* stool */}
			<B p={[CHEW[0], 0.27, CHEW[2]]} s={[0.55, 0.54, 0.55]} c="#5A6A78" />
			<RoomLight mood="day" />
			<pointLight position={[0, 2.9, -0.5]} intensity={2.2} distance={7} decay={1.4} color="#F4FBFF" />
		</group>
	);

	/* the room pops: walls fly outward */
	const walls =
		shot === 'boom' && popT > 0 ? (
			<group>
				{[
					{p: [0, 1.6, -3.0] as Vec3, s: [6.4, 3.2, 0.12] as Vec3, v: [0, 2, -9] as Vec3},
					{p: [-3.2, 1.6, 0] as Vec3, s: [0.12, 3.2, 6] as Vec3, v: [-9, 3, 0] as Vec3},
					{p: [3.2, 1.6, 0] as Vec3, s: [0.12, 3.2, 6] as Vec3, v: [9, 3, 0] as Vec3},
				].map((w, i) => (
					<B key={i} p={[w.p[0] + w.v[0] * popT, w.p[1] + w.v[1] * popT - 2 * popT * popT, w.p[2] + w.v[2] * popT]} s={w.s} r={[popT * (i - 1) * 1.5, popT * 0.8, popT * (i - 1)]} c="#DCEFF0" />
				))}
				<group position={[0, 1.5, -1]}>
					<Puff t={popT / 1.2} size={4.5} seed="pop" />
				</group>
			</group>
		) : null;

	const mamaNode = shot === 'bill' || (shot === 'boom' && popT > 0) ? null : (
		<group position={MAMA} rotation={[0, ending ? 0 : spin(frame, at('compound', 'interest'), 16) + spin(frame, at('flood', 'thousand'), 14, 2), 0]} scale={MAMA_S * (1 + (lastBirth < 6 ? 0.08 * Math.sin((lastBirth / 6) * Math.PI) : 0)) * (shot === 'loop' && !ending ? 0.55 : 1)}>
			<Piggy scream={shot === 'loop' && !ending ? (frame >= at('loop', 'labor') ? scream : 0) : scream} wide />
		</group>
	);

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(roomGone ? 'street' : 'office', 'day')} sky="#9ED3F0" floor={roomGone ? 80 : 0}>
			{room}
			{walls}
			{mamaNode}
			{births.map((b, i) => {
				const s = babyAt(b.age, b.to, b.s);
				if (!s) return null;
				return (
					<group key={i} position={s.p} rotation={[s.rot, s.rot * 0.6, 0]} scale={s.s}>
						<Piggy scream={0.6} />
					</group>
				);
			})}
			{coins}
			{crowd}
			{!roomGone && shot !== 'boom' ? (
				<group position={PILE}>
					<CoinPile level={1} radius={0.75} height={0.35} count={160} seed={3} />
				</group>
			) : null}
			{/* Dr. Chewbert on his stool (or on the coin heap in the ruins, holding the bill) */}
			{shot === 'bill' ? (
				<group>
					<group position={[0.5, 0, -1.1]}>
						<CoinPile level={1} radius={0.8} height={0.6} count={200} seed={9} />
					</group>
					<group position={[0.5, 0.55, -1.1]} rotation={[0, -0.25 + spin(frame, at('bill', 'Chewbert'), 14, 2), 0]}>
						<Chewbert frame={frame + 36} chewing face="smug" />
					</group>
					<group position={[0.15, 1.8, -0.4]} rotation={[0, 0.1, -0.06]} scale={billScale}>
						<B p={[0, 0, -0.01]} s={[0.9, 0.5, 0.02]} c="#FFFFFF" />
						<Sign p={[0, 0.12, 0.005]} w={0.8} h={0.16} text="BILL: $9,000" lit opts={{fg: '#C8102E', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
						<Sign p={[0, -0.1, 0.005]} w={0.6} h={0.13} text="PER PIG" lit opts={{fg: '#111111', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
					</group>
					{Array.from({length: 24}, (_, i) => (
						<group key={i} position={[lerp(-5, 5, random(`rx${i}`)), 0, lerp(-7, -2, random(`rz${i}`))]} rotation={[0, random(`rr${i}`) * 6, random(`rt${i}`) > 0.6 ? Math.PI / 2 : 0]} scale={0.5}>
							<MiniPig />
						</group>
					))}
				</group>
			) : roomGone ? null : (
				<group position={CHEW} rotation={[0, -0.9 + spin(frame, at('doctor', 'Chewbert'), 14, 2) + spin(frame, at('sign', 'teeth'), 12), 0]}>
					<Chewbert
						frame={edge ? 36 : frame + 36}
						chewing
						face={shot === 'doctor' ? 'smug' : 'chew'}
						mouth={
							shot === 'sign' ? (
								<group position={[0, -0.05, 0.16]} rotation={[0.2, 0, 0]}>
									<B p={[0, 0, 0]} s={[0.42, 0.3, 0.01]} c="#FFFDF2" />
									<Sign p={[0, 0.06, 0.008]} w={0.38} h={0.07} text="BIRTH" lit opts={{fg: '#1E2430', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
									<Sign p={[0, -0.04, 0.008]} w={0.38} h={0.06} text="CERTIFICATE" lit opts={{fg: '#1E2430', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
								</group>
							) : undefined
						}
					/>
				</group>
			)}
			{you}
			{nurses}
		</Stage3D>
	);
};
