/**
 * FICTIONAL 3D comedy: Money Mistakes "Backyard Bitcoin 2010." Made-up characters and places only.
 * You bury a USB stick in your 2010 backyard; in 2026 it is under a mall food court; mall-security Chewbert finds it
 * with a metal detector and eats it. Loop: a push into Chewbert's eye ends inside the reflection of the 2010 backyard,
 * and the last frame IS frame 0 (you mid-shovel, USB falling).
 * Background shock gags (never mentioned by the voice): a neighbour mows a lawn that is on fire and waves; a man rides
 * a giant hot dog like a horse; a cop arrests a pigeon. Keyed to samples/backyard/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose, person, type Expression} from '../kit/Characters3D';
import {B, tm, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Goat} from '../kit/BuyLow3D';
import {Sign} from '../kit/Buildings3D';
import {TimeMachine, Puff} from '../kit/Retro3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, fallDown, headingOf, type Motion} from '../kit/Motion3D';
import {Debris} from '../kit/Physics3D';
import {ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'stick', 'mall', 'map', 'dig', 'detector', 'eat', 'beg', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;
/** Shared timing for the 3D scene and the 2D overlays. */
export const phases = (tl: Timeline) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const last = tl.end - 1;
	return {
		at,
		last,
		mall: at('mall', '2026'),
		eats: at('eat', 'eats'),
		beeps: [0, 10, 21].map((o) => at('detector', 'detector') + o),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const G = 9.8;

/* ───────────── 2010 backyard (origin) ───────────── */
const HOLE: Vec3 = [0, 0, 1.15];
const FENCE_Z = 3.5;

const Flame: React.FC<{p: Vec3; s: number; fr: number; i: number}> = ({p, s, fr, i}) => {
	const f = 1 + 0.28 * Math.sin(fr * 0.75 + i * 2.1) + 0.12 * Math.sin(fr * 1.9 + i);
	return (
		<group position={p} scale={[s * 1.15, s * 1.15 * f, s * 1.15]}>
			<mesh position={[0, 0.5, 0]}><coneGeometry args={[0.38, 1.0, 6]} /><meshStandardMaterial color="#FF6A1A" emissive="#FF4A00" emissiveIntensity={2.2} flatShading /></mesh>
			<mesh position={[0, 0.34, 0]}><coneGeometry args={[0.22, 0.65, 6]} /><meshStandardMaterial color="#FFD23A" emissive="#FFB400" emissiveIntensity={2.4} flatShading /></mesh>
		</group>
	);
};
const FLAMES: Array<[number, number, number]> = [[-2.4, -6.2, 1], [-0.6, -9.2, 1.3], [1.8, -6.6, 0.9], [3.6, -9.0, 1.2], [0.6, -11.2, 1.4], [5.2, -6.4, 1.1], [-3.6, -10.4, 1.0], [2.6, -11.6, 1.2]];
const FireLawn: React.FC<{fr: number}> = ({fr}) => (
	<group>
		<B p={[1, 0.01, -8.5]} s={[13, 0.02, 7.2]} c="#A2D07A" shadow={false} />
		{FLAMES.map(([x, z, s], i) => (
			<group key={i}>
				<B p={[x, 0.025, z]} s={[1.5 * s, 0.02, 1.3 * s]} c="#2A2420" shadow={false} />
				<Flame p={[x, 0.02, z]} s={s} fr={fr} i={i} />
			</group>
		))}
		{[0, 1, 2, 3].map((i) => {
			const t = ((fr * 0.012 + i * 0.27) % 1 + 1) % 1;
			return <mesh key={i} position={[FLAMES[i]![0] + 0.2, 1.4 + t * 3.2, FLAMES[i]![1]]} scale={0.25 + t * 0.6}><icosahedronGeometry args={[0.5, 0]} /><meshStandardMaterial color="#4A4745" transparent opacity={0.5 * (1 - t)} flatShading /></mesh>;
		})}
	</group>
);
const Mower: React.FC = () => (
	<group>
		<B p={[0, 0.32, 0]} s={[0.62, 0.3, 0.8]} c="#D93A2B" />
		<B p={[0, 0.62, -0.5]} s={[0.05, 0.05, 0.9]} r={[-0.5, 0, 0]} c="#555555" />
		{[-0.34, 0.34].flatMap((x) => [-0.3, 0.3].map((z) => <mesh key={`${x}${z}`} position={[x, 0.14, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.14, 0.14, 0.08, 8]} /><meshStandardMaterial color="#1A1A1A" /></mesh>))}
	</group>
);
/** the neighbour: mows right, stops at ~1 s to wave at you, mows on. Pure function of fr. */
const NEIGH = person('mowerman');
const neighbour = (fr: number): {m: Motion; mowerX: number} => {
	const v = 0.022;
	const waveA = 26;
	const waveB = 56;
	const x = fr <= waveA ? -1.8 + v * fr : fr <= waveB ? -1.8 + v * waveA : -1.8 + v * waveA + v * (fr - waveB);
	const waving = fr > waveA && fr <= waveB;
	const pose = waving ? mixPose(POSES.stand, POSES.cheer, 0.55 + 0.45 * Math.sin(fr * 0.55)) : POSES.holdMoney;
	return {m: {position: [x, 0, -7.2], facing: waving ? 0.25 : Math.PI / 2, pose}, mowerX: x + 0.95};
};
const Tree: React.FC<{p: Vec3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<B p={[0, 1.1, 0]} s={[0.4, 2.2, 0.4]} c="#6B4A2E" />
		<mesh position={[0, 3.0, 0]}><icosahedronGeometry args={[1.6, 0]} /><meshStandardMaterial color="#4F9A4A" flatShading /></mesh>
	</group>
);
const Usb: React.FC<{label?: boolean; s?: number}> = ({label = false, s = 1}) => (
	<group scale={s}>
		<B p={[0, 0, 0]} s={[0.07, 0.025, 0.2]} c="#2B2F36" shadow={false} />
		<B p={[0, 0, 0.14]} s={[0.045, 0.014, 0.1]} c="#C8CDD3" shadow={false} />
		{label ? <Sign p={[0, 0.02, -0.02]} r={[-Math.PI / 2, 0, Math.PI / 2]} w={0.19} h={0.062} text="DO NOT EAT" opts={{fg: '#E6EDF5', bg: '#C0392B', face: 'sans', weight: 900}} res={120} /> : null}
	</group>
);
const YardSet: React.FC<{fr: number; camPos: Vec3; fence: boolean; flag: boolean; showMound: boolean}> = ({fr, camPos, fence, flag, showMound}) => {
	const t = Math.max(0, fr + 8) / 30;
	const mound = ease.out(clamp01((fr - 6) / 12));
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#86BE62" /></mesh>
			<FireLawn fr={fr} />
			{/* low fence between the yards, side fences, house, trees */}
			{Array.from({length: 22}, (_, i) => <B key={i} p={[-5 + i * 0.5, 0.45, -3.6]} s={[0.3, 0.9, 0.06]} c="#EDE7DA" />)}
			<B p={[0, 0.78, -3.62]} s={[10.8, 0.08, 0.05]} c="#EDE7DA" />
			{[-5.2, 5.2].map((x) => <B key={x} p={[x, 0.8, 0]} s={[0.12, 1.6, 8.4]} c="#B98A55" />)}
			<group position={[11, 0, -22]}>
				<B p={[0, 2.8, 0]} s={[11, 5.6, 7]} c="#F0DCA0" />
				<mesh position={[0, 6.3, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[5.4, 5.4, 7.4]} /><meshStandardMaterial color="#A5442F" flatShading /></mesh>
				{[-3.4, 0, 3.4].map((x) => <B key={x} p={[x, 3, 3.55]} s={[1.5, 1.5, 0.05]} c="#8FC4E8" />)}
			</group>
			<Tree p={[-7, 0, -9]} s={1.3} />
			<Tree p={[9, 0, -12]} s={1.5} />
			<Tree p={[-9, 0, 2]} />
			{/* the hole, the stick, the mound, the flag */}
			<B p={[HOLE[0], 0.012, HOLE[2]]} s={[0.62, 0.02, 0.62]} c="#2A1D12" shadow={false} />
			<group position={[HOLE[0], Math.max(0.12, 1.05 - 0.5 * G * t * t), HOLE[2]]} rotation={[0, 0.5, 0]}><Usb s={2.3} /></group>
			{showMound && mound > 0 ? <group position={[0.1, 0, HOLE[2] - 0.05]} scale={[0.7 * mound, 0.7 * mound, 0.7 * mound]}><mesh position={[0, 0.1, 0]}><icosahedronGeometry args={[0.42, 0]} /><meshStandardMaterial color="#6B4A2E" flatShading /></mesh></group> : null}
			{flag ? (() => {
				const s = ease.out(clamp01((fr - 30) / 6));
				return <group position={[0.22, 0, HOLE[2] + 0.18]} scale={s}><B p={[0, 0.3, 0]} s={[0.025, 0.6, 0.025]} c="#E8E2D4" /><B p={[0.1, 0.52, 0]} s={[0.2, 0.12, 0.012]} c="#E23B2E" /></group>;
			})() : null}
			{fence ? (
				<group>
					{[-1.5, -0.9, -0.36, 0.36, 0.9, 1.5].map((x, i) => <B key={i} p={[x, 0.8, FENCE_Z]} s={[0.18, 1.9, 0.05]} c="#B98A55" />)}
					{/* a baby goat behind the fence: just its ear pokes into the corner of the shot */}
					<group position={[camPos[0] - 0.14, camPos[1] - 0.26, camPos[2] - 0.72]} rotation={[0.1, 0, -0.5]}>
						<B p={[0, 0, 0]} s={[0.07, 0.15, 0.02]} c="#EFE2C8" shadow={false} />
						<B p={[0, 0, 0.018]} s={[0.04, 0.1, 0.01]} c="#E8A9A0" shadow={false} />
					</group>
				</group>
			) : null}
		</group>
	);
};

/* ───────────── 2026 mall food court (origin) ───────────── */
const X_SPOT: Vec3 = [-2, 0, -6.2];
const PRETZEL: Vec3 = [-2, 0, -8.6];
const DIR_AT: Vec3 = [5.2, 0, -5.4];
const TABLE_AT: Vec3 = [1.4, 0, -6.9];
const Table: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0.74, 0]} s={[1.1, 0.06, 1.1]} c="#F2EDE2" />
		<B p={[0, 0.37, 0]} s={[0.12, 0.74, 0.12]} c="#555555" />
		{[[-0.8, 0], [0.8, 0]].map(([x], i) => <B key={i} p={[x!, 0.25, 0]} s={[0.4, 0.5, 0.4]} c={i ? '#E8A33B' : '#3E7CB1'} />)}
	</group>
);
const Shopfront: React.FC<{p: Vec3; w: number; c: string; sign: string; sc: string}> = ({p, w, c, sign, sc}) => (
	<group position={p}>
		<B p={[0, 0.55, 0]} s={[w, 1.1, 1.1]} c="#E8E2D4" />
		<B p={[0, 3.0, -0.5]} s={[w, 4.0, 0.2]} c={c} />
		<B p={[0, 2.35, 0.25]} s={[w + 0.2, 0.12, 1.7]} c={sc} />
		<group position={[0, 2.9, -0.38]}><Sign w={w * 0.8} h={0.8} text={sign} lit opts={{fg: '#FFFFFF', bg: sc, face: 'sans', weight: 900}} res={130} /></group>
	</group>
);
const Pretzel: React.FC = () => (
	<mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.16, 0.06, 6, 10]} /><meshStandardMaterial color="#B8742E" flatShading /></mesh>
);
const PretzelStand: React.FC = () => (
	<group position={PRETZEL}>
		<B p={[0, 0.55, 0]} s={[2.8, 1.1, 1.2]} c="#F4E7CC" />
		<B p={[0, 1.12, 0]} s={[2.9, 0.06, 1.3]} c="#C0392B" />
		{[-1.3, 1.3].map((x) => <B key={x} p={[x, 1.7, 0.5]} s={[0.07, 1.4, 0.07]} c="#888888" />)}
		{Array.from({length: 7}, (_, i) => <B key={i} p={[-1.35 + i * 0.45, 2.42, 0.5]} s={[0.45, 0.07, 1.4]} c={i % 2 ? '#FFFFFF' : '#D7263D'} r={[0.18, 0, 0]} />)}
		<group position={[0, 2.85, 0.7]}><Sign w={2.2} h={0.55} text="PRETZELS" lit opts={{fg: '#FFFFFF', bg: '#8E3B2E', face: 'sans', weight: 900}} res={130} /></group>
		{[-0.8, 0, 0.8].map((x, i) => <group key={i} position={[x, 1.28, 0.1]}><Pretzel /></group>)}
	</group>
);
const Directory: React.FC = () => (
	<group position={DIR_AT} rotation={[0, -0.35, 0]}>
		<B p={[0, 0.9, 0]} s={[0.12, 1.8, 0.12]} c="#444444" />
		<B p={[0, 1.55, 0.06]} s={[1.9, 1.45, 0.1]} c="#2A3A52" />
		<group position={[0, 2.0, 0.125]}><Sign w={1.7} h={0.3} text="MALL MAP" opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={120} /></group>
		{/* the yard: lawn, fence, house, fire, YOU ARE HERE */}
		<B p={[0, 1.4, 0.13]} s={[1.5, 0.8, 0.02]} c="#6FB25A" shadow={false} />
		<B p={[0.35, 1.18, 0.145]} s={[0.55, 0.3, 0.02]} c="#D8B66A" shadow={false} />
		<B p={[-0.45, 1.62, 0.145]} s={[0.3, 0.22, 0.02]} c="#FF7A1A" shadow={false} />
		<B p={[-0.1, 1.4, 0.15]} s={[1.5, 0.02, 0.01]} c="#EDE7DA" shadow={false} />
		<B p={[-0.1, 1.2, 0.15]} s={[0.2, 0.2, 0.012]} c="#2A1D12" shadow={false} />
		<mesh position={[-0.1, 1.2, 0.17]}><sphereGeometry args={[0.065, 10, 8]} /><meshStandardMaterial color="#FF2A1A" emissive="#FF2A1A" emissiveIntensity={1.6} /></mesh>
		<group position={[0.28, 1.08, 0.16]}><Sign w={0.85} h={0.16} text="YOU ARE HERE" opts={{fg: '#FFFFFF', bg: '#B3122E', face: 'sans', weight: 900}} res={110} /></group>
	</group>
);
const XMark: React.FC<{fr: number; on: number}> = ({fr, on}) => {
	if (on <= 0) return null;
	const g = 1.2 + 0.9 * Math.sin(fr * 0.35);
	return (
		<group position={[X_SPOT[0], 0.03, X_SPOT[2]]} scale={on}>
			{[Math.PI / 4, -Math.PI / 4].map((r, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, r]}><planeGeometry args={[1.5, 0.22]} /><meshBasicMaterial color={g > 1.5 ? '#FF2A1A' : '#E01808'} toneMapped={false} /></mesh>)}
		</group>
	);
};
const Segway: React.FC<{fr: number; lean: number}> = ({fr, lean}) => (
	<group rotation={[lean, 0, 0]}>
		<B p={[0, 0.2, 0]} s={[0.8, 0.07, 0.55]} c="#222831" />
		{[-0.46, 0.46].map((x) => <mesh key={x} position={[x, 0.14, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.08, 10]} /><meshStandardMaterial color="#111" /></mesh>)}
		<B p={[0, 0.55, 0.28]} s={[0.05, 0.7, 0.05]} c="#8A949E" />
		<B p={[0, 0.9, 0.28]} s={[0.4, 0.04, 0.04]} c="#8A949E" />
		<B p={[0.3, 0.3, 0.25]} s={[0.06, 0.06, 0.06]} c="#FF3B30" shadow={false} />
	</group>
);
const SecurityChewbert: React.FC<{fr: number; segway?: boolean; lean?: number; mouth?: React.ReactNode; chewing?: boolean; face?: 'smug' | 'neutral' | 'chew' | 'shocked'}> = ({fr, segway = false, lean = 0, mouth, chewing = false, face = 'smug'}) => (
	<group>
		{segway ? <Segway fr={fr} lean={lean} /> : null}
		<group position={[0, segway ? 0.26 : 0, 0]}>
			<Chewbert frame={fr} chewing={chewing} face={face} mouth={mouth} />
			<B p={[0, 0.9, 0.36]} s={[0.3, 0.09, 0.34]} c="#1B2A4A" />
			<B p={[0, 0.86, 0.56]} s={[0.26, 0.03, 0.12]} c="#101A30" />
			<B p={[0, 0.92, 0.53]} s={[0.08, 0.05, 0.02]} c="#FFD400" shadow={false} />
		</group>
	</group>
);
const HotDogHorse: React.FC<{x: number; z: number; fr: number}> = ({x, z, fr}) => {
	const trot = Math.sin(fr * 0.55);
	return (
		<group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
			<group position={[0, 0.12 * Math.abs(trot), 0]}>
				<B p={[0, 1.0, 0]} s={[1.1, 0.5, 3.4]} c="#E0A458" />
				<mesh position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.36, 0.36, 3.5, 10]} /><meshStandardMaterial color="#B5442F" flatShading /></mesh>
				{Array.from({length: 7}, (_, i) => <B key={i} p={[i % 2 ? 0.07 : -0.07, 1.76, -1.4 + i * 0.46]} s={[0.12, 0.05, 0.3]} c="#F2C230" shadow={false} />)}
				<mesh position={[0, 1.4, 1.95]}><sphereGeometry args={[0.36, 8, 6]} /><meshStandardMaterial color="#B5442F" flatShading /></mesh>
				{[-0.4, 0.4].flatMap((sx) => [-1.2, 1.2].map((sz) => <B key={`${sx}${sz}`} p={[sx, 0.4, sz + 0.25 * trot * (sx * sz > 0 ? 1 : -1)]} s={[0.12, 0.8, 0.12]} c="#8A5A2B" />))}
				{/* reins */}
				<B p={[0, 2.0, 1.3]} s={[0.02, 0.02, 1.2]} c="#3A2A1A" shadow={false} />
				<Actor {...person('suitrider')} outfit="businessperson" m={{position: [0, 1.5, -0.2], facing: 0, pose: POSES.holdMoney}} expression="neutral" />
			</group>
		</group>
	);
};
const Pigeon: React.FC = () => (
	<group>
		<mesh position={[0, 0.16, 0]} scale={[1, 0.8, 1.4]}><icosahedronGeometry args={[0.18, 0]} /><meshStandardMaterial color="#8A929B" flatShading /></mesh>
		<mesh position={[0, 0.3, 0.2]}><icosahedronGeometry args={[0.1, 0]} /><meshStandardMaterial color="#5E6670" flatShading /></mesh>
		<B p={[0, 0.27, 0.3]} s={[0.03, 0.03, 0.09]} c="#E8A33B" shadow={false} />
		{[-0.05, 0.05].map((x) => <B key={x} p={[x, 0.04, 0.02]} s={[0.02, 0.1, 0.02]} c="#E8A33B" shadow={false} />)}
		<mesh position={[0, 0.02, 0.02]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.06, 0.012, 6, 10]} /><meshStandardMaterial color="#C8CDD3" metalness={0.8} roughness={0.3} /></mesh>
	</group>
);
const COP = {...person('copman'), hair: 'cap' as const, hatColor: '#1B2A4A', top: '#2B4A8A', legs: '#1B2A4A'};
const CROWD: Array<{p: Vec3; f: number; seed: string}> = [
	{p: [-6.2, 0, -4.2], f: 0.4, seed: 'c1'}, {p: [-4.8, 0, -3.0], f: -0.5, seed: 'c2'}, {p: [6.8, 0, -7.0], f: 0.2, seed: 'c3'},
	{p: [3.6, 0, -2.4], f: -0.3, seed: 'c4'}, {p: [-7.6, 0, -6.8], f: 1.0, seed: 'c5'}, {p: [8.2, 0, -3.2], f: -0.8, seed: 'c6'},
];
const MallSet: React.FC<{fr: number; arrested: boolean}> = ({fr, arrested}) => {
	const floorMat = React.useMemo(() => tm('mallfloor', tileTex('#D8C7A2', '#B9A47C', '#8E7C5A', 24, 24), 0.55), []);
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} material={floorMat} receiveShadow><planeGeometry args={[48, 48]} /></mesh>
			<B p={[0, 3, -11.2]} s={[40, 6.4, 0.3]} c="#E8B96E" />
			{[-17, 17].map((x) => <B key={x} p={[x, 3, -2]} s={[0.3, 6.4, 24]} c="#D9A863" />)}
			<B p={[0, 6.3, -4]} s={[40, 0.3, 30]} c="#C9B089" shadow={false} />
			<group position={[2.8, 4.1, -10.9]}>
				<B p={[0, 0, -0.03]} s={[4.6, 2.1, 0.05]} c="#1B2A4A" shadow={false} />
				<group position={[0, 0.45, 0]}><Sign w={4.3} h={0.9} text="CHEWBERT" lit opts={{fg: '#FFD400', bg: '#1B2A4A', face: 'sans', weight: 900}} res={150} /></group>
				<group position={[0, -0.55, 0]}><Sign w={2.8} h={0.9} text="PLAZA" lit opts={{fg: '#FFFFFF', bg: '#1B2A4A', face: 'sans', weight: 900}} res={150} /></group>
			</group>
			<PretzelStand />
			<Shopfront p={[3.4, 0, -9.7]} w={4.2} c="#D9C7A0" sign="BURGERS" sc="#B5442F" />
			<Shopfront p={[8.6, 0, -9.7]} w={4.2} c="#C9D9C0" sign="NOODLES" sc="#2F7D5B" />
			<Shopfront p={[-8.2, 0, -9.7]} w={4.2} c="#C9C9E0" sign="SMOOTHIES" sc="#7A4FB0" />
			<Directory />
			<Table p={[-6.4, 0, -6.4]} />
			<Table p={[6.6, 0, -7.6]} />
			<Table p={[-0.2, 0, -8.2]} />
			{/* the table with the arrest */}
			<Table p={TABLE_AT} />
			<group position={[TABLE_AT[0], 0.77, TABLE_AT[2]]} rotation={[0, 0.3, 0]}><Pigeon /></group>
			<Actor {...COP} m={{position: [TABLE_AT[0] + 0.95, 0, TABLE_AT[2] - 0.1], facing: -Math.PI / 2 - 0.2, pose: arrested ? mixPose(POSES.give, POSES.point, 0.5 + 0.5 * Math.sin(fr * 0.18)) : POSES.give}} expression="angry" />
			{CROWD.map((c, i) => <Actor key={i} {...person(c.seed)} m={{position: c.p, facing: c.f, pose: POSES.stand}} expression="neutral" />)}
			{[[-10, -3], [11, -5.5], [-12, -8]].map(([x, z], i) => (
				<group key={i} position={[x!, 0, z!]}><B p={[0, 0.3, 0]} s={[0.6, 0.6, 0.6]} c="#8B5A3A" /><mesh position={[0, 1.0, 0]}><icosahedronGeometry args={[0.55, 0]} /><meshStandardMaterial color="#3F8F4A" flatShading /></mesh></group>
			))}
		</group>
	);
};

/* ───────────── Chewbert's eye (far above the origin; the loop shot) ───────────── */
const EYE: Vec3 = [0, 60, 0];
const GLINT: Vec3 = [-0.8, 0.75, 2.45];
const EyeRig: React.FC<{fr: number}> = ({fr}) => {
	const blink = Math.max(0, 1 - Math.abs(((fr % 140) - 70) / 5));
	return (
		<group position={EYE}>
			<B p={[0, 0, -0.5]} s={[16, 12, 1]} c="#EAE0CC" shadow={false} />
			<mesh><sphereGeometry args={[2.5, 24, 16]} /><meshStandardMaterial color="#F6F1E4" roughness={0.35} /></mesh>
			<mesh position={[0, 0, 2.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.45, 1.45, 0.14, 24]} /><meshStandardMaterial color="#D9A421" roughness={0.4} /></mesh>
			<B p={[0, 0, 2.32]} s={[1.7, 0.4, 0.06]} c="#0B0B0B" shadow={false} />
			<B p={[0, 2.35 - blink * 1.1, 1.0]} s={[6.2, 1.1, 2.4]} c="#E2D6BC" />
			<B p={[0, -2.5, 0.9]} s={[6, 0.9, 2.2]} c="#E2D6BC" />
			<B p={[0, 1.78 - blink * 1.1, 2.1]} s={[5.6, 0.12, 0.3]} c="#3A2A1E" shadow={false} />
			{/* the reflection: a tiny 2010 backyard on the cornea */}
			<group position={GLINT}>
				<B p={[0, 0, -0.01]} s={[0.98, 0.76, 0.04]} c="#FFFFFF" shadow={false} />
				<mesh position={[0, 0.1, 0.02]}><planeGeometry args={[0.88, 0.5]} /><meshBasicMaterial color="#9FD8F2" toneMapped={false} /></mesh>
				<mesh position={[0, -0.2, 0.02]}><planeGeometry args={[0.88, 0.2]} /><meshBasicMaterial color="#86BE62" toneMapped={false} /></mesh>
				{[-0.28, -0.08, 0.3].map((x, i) => <mesh key={i} position={[x, -0.04, 0.03]} scale={[1, 1 + 0.25 * Math.sin(fr * 0.8 + i), 1]}><coneGeometry args={[0.05, 0.12, 5]} /><meshBasicMaterial color="#FF6A1A" toneMapped={false} /></mesh>)}
				<mesh position={[0, -0.12, 0.04]}><planeGeometry args={[0.07, 0.16]} /><meshBasicMaterial color="#FFD400" toneMapped={false} /></mesh>
				<mesh position={[0, -0.01, 0.04]}><circleGeometry args={[0.035, 8]} /><meshBasicMaterial color="#E8B890" toneMapped={false} /></mesh>
				<mesh position={[0.05, -0.14, 0.045]} rotation={[0, 0, -0.9]}><planeGeometry args={[0.012, 0.14]} /><meshBasicMaterial color="#6B4A2E" toneMapped={false} /></mesh>
			</group>
		</group>
	);
};

const YOU_Y: Vec3 = [0, 0, 0];
const hookCam0 = 0;
const hookCam = (fr: number): Cam => {
	const k = clamp01((fr + 8) / 50);
	return cam([0.12 - 0.08 * k, 1.55 - 0.3 * k, 4.0 - 0.1 * k], [0, 0.95, 0.55], 44);
};

export const Backyard3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const P = phases(tl);
	const cues = shotCues(tl);
	const fr = P.mapFrame(frame);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const at = P.at;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9)) * 0.6;

	let camera: Cam;
	let you: Motion = {position: YOU_Y, facing: 0, pose: POSES.holdMoney};
	let yourExpr: Expression = 'smug';
	let showYou = true;
	const extra: React.ReactNode[] = [];
	let place: 'yard' | 'mall' | 'eye' = 'mall';

	if (shot === 'hook' || shot === 'stick') {
		place = 'yard';
		const bob = 0.03 * Math.abs(Math.sin(fr * 0.35));
		you = {position: [0, bob, 0], facing: 0, pose: mixPose(POSES.holdMoney, POSES.give, 0.5 + 0.5 * Math.sin(fr * 0.35))};
		const n = neighbour(fr);
		extra.push(
			<group key="neigh">
				<Actor {...NEIGH} m={n.m} expression="happy" />
				{!(fr > 26 && fr <= 56) ? <group position={[n.mowerX, 0, -7.2]} rotation={[0, Math.PI / 2, 0]}><Mower /></group> : <group position={[n.mowerX - 0.4, 0, -7.2]} rotation={[0, Math.PI / 2, 0]}><Mower /></group>}
			</group>,
		);
		// shovel: handle from your hands down to the blade over the hole
		const a = 0.85 + 0.22 * Math.sin(fr * 0.35);
		if (shot === 'hook') extra.push(
			<group key="shovel" position={[0.05, 1.0, 0.3]} rotation={[-a, 0, 0]}>
				<B p={[0, -0.65, 0]} s={[0.05, 1.3, 0.05]} c="#8A5A2B" />
				<B p={[0, -1.34, 0]} s={[0.26, 0.28, 0.03]} c="#8A949E" />
				<B p={[0, 0.02, 0]} s={[0.22, 0.05, 0.05]} c="#8A5A2B" />
			</group>,
		);
		if (shot === 'hook') camera = hookCam(fr);
		else {
			const k = clamp01((fr - cues.stick) / (cues.mall - cues.stick));
			camera = mixCam(cam([0.7, 0.8, 3.1], [0.02, 0.05, 1.15], 38), cam([0.5, 0.65, 2.8], [0.02, 0.05, 1.15], 35), sm(k));
			showYou = false;
			const base = cues.stick + 6;
			for (let i = 0; i < 6; i++) {
				const t0 = base + 10 + i * 9;
				const u = Math.max(0, fr - t0) / 30;
				if (fr >= t0 && 1.2 - 0.5 * G * u * u > 0.05) extra.push(<B key={`d${i}`} p={[0.04 * (i - 3), 1.2 - 0.5 * G * u * u, HOLE[2] + 0.03 * (i % 3)]} s={[0.07, 0.06, 0.07]} c="#6B4A2E" />);
			}
			extra.push(<group key="tag" position={[0.1, 0, HOLE[2] - 0.7]} rotation={[0, 0.35, 0]} scale={0.6}><B p={[0, 0.16, 0]} s={[0.02, 0.32, 0.02]} c="#E8E2D4" /><B p={[0, 0.36, 0]} s={[0.56, 0.2, 0.015]} c="#C0392B" /><Sign p={[0, 0.36, 0.012]} w={0.52} h={0.17} text="DO NOT EAT" opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={120} /></group>);
			extra.push(<group key="usbplate" position={[HOLE[0], 0.07, HOLE[2]]} rotation={[0, 0.6, 0]}><Usb label s={2.2} /></group>);
		}
	} else if (shot === 'loop') {
		place = 'eye';
		showYou = false;
		const k = clamp01((fr - cues.loop) / (tl.end - 1 - PRE - cues.loop));
		const e = EYE;
		const g: Vec3 = [e[0] + GLINT[0], e[1] + GLINT[1], e[2] + GLINT[2]];
		camera = mixCam(cam([e[0] + 0.2, e[1] + 0.2, e[2] + 10], [e[0], e[1], e[2] + 1.5], 34), cam([g[0], g[1] - 0.02, g[2] + 0.95], [g[0], g[1] - 0.02, g[2]], 32), sm(Math.min(1, Math.pow(k, 1.2) * 1.2)));
	} else {
		/* mall shots */
		const mallCue = cues.mall;
		const landAt = Math.max(mallCue + 14, P.mall);
		const dropT = landAt - 10;
		const wide = cam([0.8, 2.3, 7.8], [1.0, 0.4, -3.5], 56);
		if (shot === 'mall') {
			const TM: Vec3 = [0.2, 0, -1.4];
			const dy = fr < dropT ? 9 : fr < landAt ? 9 * Math.pow(1 - (fr - dropT) / 10, 2) : 0;
			const sinceLand = fr - landAt;
			const bounce = sinceLand > 0 ? Math.max(0, 0.18 * Math.exp(-sinceLand / 4) * Math.abs(Math.sin(sinceLand * 0.7))) : 0;
			extra.push(<group key="tm" position={[TM[0], TM[1] + dy + bounce, TM[2]]} scale={1.7}><TimeMachine active={fr < landAt ? 1 : Math.max(0, 1 - sinceLand / 20)} smoke={sinceLand > 0 ? Math.min(1, sinceLand / 12) * 0.8 : 0} open={sinceLand > 14 ? 1 : 0} frame={fr} year="2026" wobble={sinceLand > 0 ? 0.12 * Math.exp(-sinceLand / 5) * Math.sin(sinceLand) : 0} /></group>);
			if (sinceLand > 0) extra.push(<Puff key="dust" t={Math.min(0.99, sinceLand / 22)} size={1.3} seed="land" />);
			showYou = fr >= landAt + 8;
			you = {position: [1.9, 0, -0.6], facing: 0.3, pose: POSES.shocked};
			yourExpr = 'shocked';
			// the hot-dog horse crosses behind everything
			const t = clamp01((fr - mallCue) / Math.max(1, cues.map - mallCue));
			extra.push(<HotDogHorse key="hdh" x={-11 + 22 * t} z={-4.4} fr={fr} />);
			camera = snapZoom(wide, fr, landAt, 0.9, 6);
			camera = impact(camera, fr, landAt, 1.4, 12);
		} else if (shot === 'map') {
			const cut = at('map', 'right') - 2;
			if (fr < cut) {
				const k = clamp01((fr - cues.map) / Math.max(1, cut - cues.map));
				camera = mixCam(cam([DIR_AT[0] - 0.9, 1.5, DIR_AT[2] + 8.2], [DIR_AT[0] - 0.3, 0.95, DIR_AT[2]], 42), cam([DIR_AT[0] - 0.8, 1.5, DIR_AT[2] + 7.0], [DIR_AT[0] - 0.3, 1.0, DIR_AT[2]], 38), sm(k));
			} else {
				const k = clamp01((fr - cut) / 40);
				camera = mixCam(cam([0.8, 3.2, 0.6], [X_SPOT[0] - 0.1, -0.55, X_SPOT[2] - 1.2], 52), cam([-0.2, 2.8, -0.6], [X_SPOT[0] - 0.1, -0.5, X_SPOT[2] - 1.5], 48), sm(k));
			}
			showYou = false;
		} else if (shot === 'dig') {
			const dig = at('dig', 'dig');
			const mallW = at('dig', 'mall');
			const chew = at('dig', 'chewbert');
			you = {position: [X_SPOT[0] + 1.0, Math.abs(Math.sin(fr * 0.45)) * 0.03, X_SPOT[2] + 1.0], facing: headingOf(-1.0, -1.0), pose: mixPose(POSES.holdMoney, POSES.give, 0.5 + 0.5 * Math.sin(fr * 0.5))};
			yourExpr = 'worried';
			if (fr >= dig) extra.push(<Debris key="tiles" center={[X_SPOT[0], 0.1, X_SPOT[2]]} n={18} frame={fr} at={dig} opts={{speed: 4, up: 4, radius: 0.5, seed: 'tiles'}} piece={() => <B p={[0, 0, 0]} s={[0.3, 0.05, 0.3]} c="#E9E1D1" />} />);
			if (fr >= mallW) {
				const u = clamp01((fr - mallW) / (chew + 4 - mallW));
				const x = 9 + (0.3 - 9) * ease.out(u);
				const z = -3.2 + (-5.4 + 3.2) * ease.out(u);
				extra.push(<group key="sec" position={[x, 0, z]} rotation={[0, headingOf(-1, -0.15) + (u >= 1 ? 0.45 : 0), 0]}><SecurityChewbert fr={fr} segway lean={u < 1 ? -0.12 : 0} /></group>);
			}
			const wideD = cam([0.2, 1.7, 2.4], [-0.3, 0.55, -6.4], 60);
			const closeC = cam([2.4, 0.95, -2.4], [0.2, 0.55, -5.4], 38);
			camera = fr < chew ? wideD : mixCam(wideD, closeC, sm((fr - chew) / 5));
			if (fr >= chew) camera = snapZoom(camera, fr, chew, 0.9, 4);
			camera = impact(camera, fr, dig, 1.0, 10);
		} else {
			// detector / eat / beg: Chewbert beside the pit
			const C: Vec3 = [0.0, 0, -5.3];
			const hopStart = at('detector', 'finds');
			const popAt = Math.max(hopStart + 14, at('detector', 'first') - 2);
			const eats = P.eats;
			const toward = headingOf(X_SPOT[0] - C[0], X_SPOT[2] - C[2]);
			const pitY = -1.4;
			let pos: Vec3 = C;
			let hasUsb = false;
			let facing = toward;
			if (shot === 'detector') {
				if (fr >= hopStart && fr < hopStart + 10) {
					const u = (fr - hopStart) / 10;
					pos = [C[0] + (X_SPOT[0] - C[0]) * u, 1.1 * Math.sin(Math.PI * u) + pitY * Math.pow(u, 3), C[2] + (X_SPOT[2] - C[2]) * u];
				} else if (fr >= hopStart + 10 && fr < popAt) {
					pos = [X_SPOT[0], pitY, X_SPOT[2]];
				} else if (fr >= popAt) {
					const u = clamp01((fr - popAt) / 12);
					pos = [X_SPOT[0] + (C[0] - X_SPOT[0]) * u, 1.1 * Math.sin(Math.PI * u) + pitY * (1 - u) * (1 - u) * (1 - u), X_SPOT[2] + (C[2] - X_SPOT[2]) * u];
					hasUsb = true;
					facing = headingOf(0.2, 1);
				}
			} else {
				hasUsb = fr < eats;
				facing = headingOf(0.35, 1);
			}
			const sweep = Math.sin(fr * 0.28);
			const usbMouth = hasUsb ? <group rotation={[0, 0.2, 0]}><Usb s={2.2} /></group> : undefined;
			extra.push(
				<group key="chew" position={pos} rotation={[0, facing, 0]}>
					<SecurityChewbert fr={fr} mouth={usbMouth} chewing={shot !== 'detector' && fr >= at('eat', 'eats') - 3 ? true : false} face={shot === 'beg' ? 'smug' : hasUsb ? 'chew' : 'neutral'} />
					{shot === 'detector' && fr < hopStart ? (
						<group position={[0.15, 0.75, 0.35]} rotation={[0.9 + 0.12 * sweep, 0.25 * sweep, 0]}>
							<B p={[0, 0, 0.5]} s={[0.04, 0.04, 1.1]} c="#2B2F36" />
							<mesh position={[0, 0, 1.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.04, 14]} /><meshStandardMaterial color="#3A4048" /></mesh>
						</group>
					) : null}
				</group>,
			);
			extra.push(<group key="pit" />);
			if (shot === 'detector') {
				camera = mixCam(cam([2.4, 1.6, -1.2], [-1.4, 0.7, -5.8], 52), cam([1.6, 1.4, -2.4], [-1.3, 0.55, -5.8], 46), sm((fr - cues.detector) / 60));
				if (fr >= hopStart) camera = impact(camera, fr, hopStart, 0.6, 10);
			} else if (shot === 'eat') {
				extra.push(<group key="pr" />);
				const fell = fallDown([PRETZEL[0] + 0.1, 0, PRETZEL[2] - 0.8], 0, fr, at('eat', 'nine'), {back: true});
				extra.push(<Actor key="pretzelguy" {...person('pretzelguy')} outfit="worker" m={fell} expression={fell.down ? 'shocked' : 'happy'} />);
				const k = sm((fr - cues.eat) / (cues.beg - cues.eat));
				camera = mixCam(cam([C[0] + 2.0, 1.1, C[2] + 2.9], [C[0], 0.85, C[2]], 44), cam([C[0] + 1.1, 0.95, C[2] + 2.1], [C[0] + 0.05, 0.85, C[2]], 36), k);
				camera = impact(camera, fr, eats, 1.2, 12);
			} else {
				// beg: you kneel in front of a smiling Chewbert; the board behind him
				you = {position: [C[0] - 0.55, -0.38, C[2] + 1.05], facing: headingOf(0.55, -1.05), pose: POSES.give};
				yourExpr = 'worried';
				extra.push(
					<group key="board" position={[C[0] - 1.5, 0, C[2] - 2.4]} scale={0.75}>
						<B p={[-1.0, 1.0, 0]} s={[0.08, 2.0, 0.08]} c="#6B4A2E" />
						<B p={[1.0, 1.0, 0]} s={[0.08, 2.0, 0.08]} c="#6B4A2E" />
						<B p={[0, 1.7, 0.02]} s={[2.3, 1.5, 0.08]} c="#2A3A52" />
						<group position={[0, 2.25, 0.08]}><Sign w={2.2} h={0.36} text="EMPLOYEE OF THE MONTH" opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={130} /></group>
						<B p={[-0.5, 1.55, 0.07]} s={[0.78, 0.78, 0.04]} c="#9FD8F2" />
						<B p={[0.5, 1.55, 0.07]} s={[0.78, 0.78, 0.04]} c="#86BE62" />
						<group position={[-0.5, 1.2, 0.2]} scale={0.5}><Chewbert frame={fr} chewing={false} face="smug" /></group>
						<group position={[0.5, 1.2, 0.2]} scale={0.28}><Goat frame={fr} face="neutral" /></group>
						<group position={[-0.5, 1.12, 0.1]}><Sign w={0.7} h={0.14} text="NOW" opts={{fg: '#FFFFFF', bg: '#222222', face: 'sans', weight: 900}} res={100} /></group>
						<group position={[0.5, 1.12, 0.1]}><Sign w={0.7} h={0.14} text="2010" opts={{fg: '#FFFFFF', bg: '#222222', face: 'sans', weight: 900}} res={100} /></group>
					</group>,
				);
				const k = sm((fr - cues.beg) / (cues.loop - cues.beg));
				camera = mixCam(cam([C[0] + 3.4, 1.3, C[2] + 4.0], [C[0] - 0.4, 0.5, C[2] + 0.2], 52), cam([C[0] + 2.6, 1.2, C[2] + 3.2], [C[0] - 0.4, 0.5, C[2] + 0.1], 48), k);
			}
		}
	}
	camera = handheld(camera!, fr, place === 'eye' ? 0.2 : 0.6, 3);
	const arrested = place === 'mall';
	const xOn = place === 'mall' && shot === 'map' ? ease.out(clamp01((fr - at('map', 'pretzel') + 12) / 8)) : shot === 'dig' && fr < at('dig', 'dig') ? 1 : 0;
	const holeOn = place === 'mall' && (shot === 'detector' || shot === 'eat' || shot === 'beg' || (shot === 'dig' && fr >= at('dig', 'dig')));

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} look="day" lowPoly dim={place === 'mall' ? 0.8 : 1} floor={0} sky={place === 'eye' ? '#CFE7F5' : place === 'mall' ? '#E9E1D1' : '#9FD8F2'} ground="#86BE62" fogNear={place === 'yard' ? 40 : 60} fogFar={place === 'yard' ? 120 : 200} far={400} avoid={false}>
			{place === 'yard' ? <YardSet fr={fr} camPos={camera.p} fence={shot === 'hook'} flag={shot === 'hook'} showMound={shot === 'hook'} /> : null}
			{place === 'mall' ? (
				<group>
					<MallSet fr={fr} arrested={arrested} />
					<XMark fr={fr} on={xOn} />
					{holeOn ? (
						<group>
							<mesh position={[X_SPOT[0], 0.02, X_SPOT[2]]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.5, 1.5]} /><meshBasicMaterial color="#0A0705" /></mesh>
							<B p={[X_SPOT[0], 0.05, X_SPOT[2] - 0.8]} s={[1.9, 0.1, 0.2]} c="#6B4A2E" shadow={false} />
							<B p={[X_SPOT[0], 0.05, X_SPOT[2] + 0.8]} s={[1.9, 0.1, 0.2]} c="#6B4A2E" shadow={false} />
							<B p={[X_SPOT[0] - 0.8, 0.05, X_SPOT[2]]} s={[0.2, 0.1, 1.5]} c="#6B4A2E" shadow={false} />
							<B p={[X_SPOT[0] + 0.8, 0.05, X_SPOT[2]]} s={[0.2, 0.1, 1.5]} c="#6B4A2E" shadow={false} />
						</group>
					) : null}
				</group>
			) : null}
			{place === 'eye' ? <EyeRig fr={fr} /> : null}
			{showYou ? <Actor {...HERO} m={you} expression={yourExpr} blink={blink} talk={mouth} /> : null}
			{extra}
		</Stage3D>
	);
};
