/**
 * FICTIONAL 3D comedy: Money Mistakes "You Get $10,000 Every Time You Yawn." Hand-built (owner, 11 Dec 2026: make it
 * "old school", close-ups like Breath, not the engine's wide shots).
 * Bedroom close-up -> Chewbert's deal -> street -> class -> bus -> stadium -> phone -> replays -> goat on the money with
 * the YOU 0 | GOAT N board -> Chewbert yawns into the lens -> (loop) you yawn.
 * Chewbert is in the back of every scene and always yawns FIRST: the payoff of the "first" line.
 * Keyed to samples/yawn/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose, person, type Expression, type Pose} from '../kit/Characters3D';
import {B, RoomSet} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, toStage} from '../kit/CameraFX';
import {Actor} from '../kit/Motion3D';
import {MoneyBurst} from '../kit/Physics3D';
import {POLISH} from '../kit/Style3D';
import {Stadium, STADIUM_HERO} from '../kit/Venues3D';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {CashPile} from '../kit/Money3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'deal', 'catch', 'class', 'bus', 'stadium', 'balance', 'first', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 52;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		hookYawn: cueOf(tl, 'hook', 'yawn'),
		tired: cueOf(tl, 'hook', 'tired'),
		someone: cueOf(tl, 'catch', 'someone'),
		kid: cueOf(tl, 'class', 'yawns'),
		ten: cueOf(tl, 'class', 'ten'),
		everyone: cueOf(tl, 'bus', 'everyone'),
		half: cueOf(tl, 'bus', 'half'),
		boring: cueOf(tl, 'stadium', 'boring'),
		eighty: cueOf(tl, 'stadium', 'eighty'),
		zero: cueOf(tl, 'balance', 'zero'),
		firstW: cueOf(tl, 'first', 'first'),
		goat: cueOf(tl, 'reveal', 'goat'),
		you: cueOf(tl, 'loop', 'you'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

/** a yawn: 0 -> 1 -> 0 over ~26 frames starting at `at` */
export const yawn = (f: number, at: number, len = 26) => {
	const u = (f - at) / len;
	if (u <= 0 || u >= 1) return 0;
	return u < 0.35 ? ease.out(u / 0.35) : u < 0.7 ? 1 : 1 - ease.inOut((u - 0.7) / 0.3);
};

/** yawning pose: arms up and out, head back */
const YAWN_POSE: Pose = {...POSES.cheer, spine: -0.12, head: {turn: 0, tilt: -0.35}};
const yawnPose = (base: Pose, k: number): Pose => mixPose(base, YAWN_POSE, k * 0.75);

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/** someone yawning (or not) */
const Yawner: React.FC<{seed: string; p: Vec3; facing?: number; k: number; base?: Pose; expression?: Expression; hero?: boolean}> = ({seed, p, facing = 0, k, base = POSES.stand, expression = 'deadpan', hero}) => {
	const look = hero ? HERO : person(seed);
	return <Actor {...look} m={{position: p, facing, pose: yawnPose(base, k)}} expression={expression} talk={k} blink={k > 0.45} />;
};

/** Chewbert yawning: mouth wide, head back */
const GoatYawn: React.FC<{f: number; k: number; p: Vec3; s?: number; ry?: number}> = ({f, k, p, s = 1, ry = 0}) => (
	<group position={p} scale={s} rotation={[0, ry, 0]}>
		<Chewbert frame={f + 36} face={k > 0.1 ? 'shocked' : 'deadpan'} chewing={false} headTilt={-0.18 * k} />
	</group>
);

const Text: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3; lit?: boolean}> = ({p, w, h, text, bg, fg = '#FFFFFF', r, lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} res={120} />
);

/** a box room: floor, back wall, two side walls */
const Room: React.FC<{wall: string; floor: string; w?: number; d?: number; h?: number}> = ({wall, floor, w = 7, d = 7, h = 3.2}) => (
	<group>
		<B p={[0, 0.01, -d / 2 + 1.5]} s={[w, 0.04, d]} c={floor} />
		<B p={[0, h / 2, -d + 1.5]} s={[w, h, 0.2]} c={wall} />
		<B p={[-w / 2, h / 2, -d / 2 + 1.5]} s={[0.2, h, d]} c={wall} />
		<B p={[w / 2, h / 2, -d / 2 + 1.5]} s={[0.2, h, d]} c={wall} />
		<B p={[0, h, -d / 2 + 1.5]} s={[w, 0.1, d]} c="#E8E2D4" />
		<B p={[0, 0.06, -d + 1.62]} s={[w, 0.12, 0.04]} c="#F4EEE2" />
	</group>
);

const Bedroom: React.FC = () => (
	<group>
		<Room wall="#4B3B78" floor="#6B4A2E" />
		{/* bed + nightstand + lamp */}
		<B p={[-1.25, 0.3, -1.4]} s={[1.6, 0.45, 2.0]} c="#2E5FB8" />
		<B p={[-1.25, 0.55, -2.25]} s={[1.6, 0.5, 0.25]} c="#5A3A22" />
		<B p={[-1.0, 0.6, -2.0]} s={[0.6, 0.14, 0.35]} c="#F4F1EA" />
		<B p={[0.2, 0.3, -2.2]} s={[0.5, 0.6, 0.45]} c="#6A4428" />
		<B p={[0.2, 0.85, -2.2]} s={[0.18, 0.5, 0.18]} c="#F2D98A" />
		<pointLight position={[0.2, 1.15, -2.0]} color="#FFB35C" intensity={6} distance={6} decay={1.6} />
		{/* window with a night sky */}
		<B p={[1.3, 1.8, -5.38]} s={[1.5, 1.2, 0.04]} c="#18224A" />
		<B p={[1.3, 1.8, -5.36]} s={[0.06, 1.2, 0.04]} c="#E8E2D4" />
		<Text p={[-1.3, 1.9, -5.37]} w={0.8} h={0.55} text="SLEEP IS FOR BROKE" bg="#D6402B" />
		<Text p={[2.5, 1.6, -5.37]} w={0.5} h={0.7} text="6 7" bg="#1C1C1C" fg="#FFD400" />
		<B p={[3.0, 0.45, -3.0]} s={[0.7, 0.9, 1.0]} c="#3A6E4E" />
	</group>
);

const Classroom: React.FC<{f: number; p: P}> = ({f, p}) => {
	const desks: Vec3[] = [];
	for (const z of [-0.6, -1.9, -3.2]) for (const x of [-1.6, 0, 1.6]) desks.push([x, 0, z]);
	const kid = yawn(f, p.kid - 4);
	const all = (i: number) => (i === 4 ? kid : 0);
	return (
		<group>
			<Room wall="#7FB7A4" floor="#C9A27A" d={8} />
			{/* chalkboard on the back wall */}
			<B p={[0, 1.7, -6.38]} s={[3.6, 1.3, 0.06]} c="#1F4A33" />
			<Text p={[0, 1.75, -6.34]} w={3.2} h={0.8} text="BORING 101" bg="#1F4A33" fg="#F4F1EA" />
			<B p={[2.6, 2.4, -6.38]} s={[0.5, 0.5, 0.06]} c="#F4F1EA" />
			<Text p={[-2.6, 1.6, -6.36]} w={0.7} h={0.9} text="NO YAWNING" bg="#C0392B" />
			{desks.map((d, i) => (
				<group key={i}>
					{i !== 7 && <B p={[d[0], 0.72, d[2] + 0.35]} s={[1.0, 0.06, 0.6]} c="#D9B27C" />}
					{i !== 7 && <B p={[d[0], 0.36, d[2] + 0.35]} s={[0.06, 0.72, 0.5]} c="#6A6A6A" />}
					{i !== 1 && i !== 7 && <Yawner seed={'cls' + i} p={[d[0], 0, d[2] - 0.05]} k={all(i)} base={POSES.sit} />}
				</group>
			))}
			{/* Chewbert in the back row, yawning before anyone */}
			<GoatYawn f={f} k={yawn(f, p.c.class + 2, 30)} p={[0, 0, -3.35]} s={0.85} />
		</group>
	);
};

const Bus: React.FC<{f: number; p: P}> = ({f, p}) => {
	const seats: Vec3[] = [];
	for (let i = 0; i < 6; i++) for (const x of [-0.75, 0.75]) seats.push([x, 0, -0.4 - i * 1.0]);
	const k = (i: number) => yawn(f, p.everyone - 2 + (i % 3));
	return (
		<group>
			<B p={[0, 0.01, -3]} s={[2.6, 0.04, 8]} c="#3A3D44" />
			<B p={[0, 2.3, -3]} s={[2.6, 0.08, 8]} c="#D8D4C8" />
			{[-1.3, 1.3].map((x) => (
				<group key={x}>
					<B p={[x, 0.55, -3]} s={[0.08, 1.1, 8]} c="#E0B021" />
					<B p={[x, 1.55, -3]} s={[0.05, 0.85, 8]} c="#7FC4F0" />
					<B p={[x, 2.15, -3]} s={[0.08, 0.35, 8]} c="#E0B021" />
				</group>
			))}
			<B p={[0, 1.15, -7]} s={[2.6, 2.3, 0.08]} c="#E0B021" />
			<B p={[0, 1.55, -6.95]} s={[1.8, 0.8, 0.04]} c="#7FC4F0" />
			{[0.5, -1.5, -3.5, -5.5].map((z) => (
				<B key={z} p={[0, 2.05, z]} s={[0.04, 0.04, 1.2]} c="#B9BCC2" />
			))}
			{seats.map((s, i) => (
				<group key={i}>
					<B p={[s[0], 0.45, s[2] - 0.05]} s={[0.9, 0.12, 0.5]} c="#2C5DA8" />
					<B p={[s[0], 0.8, s[2] - 0.3]} s={[0.9, 0.7, 0.1]} c="#2C5DA8" />
					{i > 1 && i !== 11 && <Yawner seed={'bus' + i} p={[s[0], 0.0, s[2]]} k={k(i)} base={POSES.sit} />}
				</group>
			))}
			<Text p={[0, 2.12, 0.6]} w={1.6} h={0.2} text="NEXT STOP: NAP TOWN" bg="#111111" fg="#FF8A00" lit />
			{/* Chewbert on the back seat, yawning first */}
			<GoatYawn f={f} k={yawn(f, p.c.bus + 2, 30)} p={[0.75, 0.15, -5.55]} s={0.8} />
		</group>
	);
};

/** the phone in your hand, filling the frame: the banking app */
const Phone: React.FC<{f: number; p: P}> = ({f, p}) => {
	const zero = f >= p.zero;
	return (
		<group position={[0, 1.4, 0]}>
			<B p={[0, 0, 0]} s={[0.5, 0.95, 0.05]} c="#111111" />
			<Text p={[0, 0.3, 0.027]} w={0.44} h={0.12} text="GOAT BANK" bg="#0E3B2A" fg="#3DDC84" lit />
			<Text p={[0, 0.05, 0.027]} w={0.44} h={0.3} text={zero ? '$0' : '$800M'} bg={zero ? '#2A0A0E' : '#0E3B2A'} fg={zero ? '#FF3B3B' : '#FFFFFF'} lit />
			<Text p={[0, -0.25, 0.027]} w={0.44} h={0.2} text={zero ? 'TO: GOAT' : 'YAWNS'} bg="#16161A" fg={zero ? '#FFD400' : '#BBBBBB'} lit />
			{/* hand */}
			<B p={[0.05, -0.42, 0.05]} s={[0.4, 0.3, 0.12]} c="#E0A878" />
			<B p={[-0.25, -0.05, 0.03]} s={[0.08, 0.5, 0.1]} c="#E0A878" />
		</group>
	);
};

export const Yawn3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - p.c[shot]);
	const len = Math.max(1, (SHOTS[SHOTS.indexOf(shot) + 1] ? p.c[SHOTS[SHOTS.indexOf(shot) + 1]!] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'bed' | 'deal' | 'street' | 'class' | 'bus' | 'stadium' | 'phone' | 'money' = 'bed';
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]; fogNear?: number; fogFar?: number} = {sky: '#100C1E', dim: 0.5};
	const kids: React.ReactNode[] = [];

	/* ── hero yawns ── */
	const heroK = Math.max(yawn(f, -10, 30), yawn(f, p.hookYawn - 6, 28), yawn(f, p.someone + 4), yawn(f, p.ten - 4), yawn(f, p.half - 4), yawn(f, p.eighty - 6, 34));

	if (shot === 'hook' || shot === 'catch') {
		set = shot === 'hook' ? 'bed' : 'street';
		if (shot === 'hook') {
			// frame 0: face close-up, already mid-yawn, money flying
			camera = mixCam(cam([0.12, 1.66, 1.05], [0, 1.6, 0], 32), cam([0.35, 1.55, 1.75], [0, 1.4, 0], 42), sm((f + 6) / 110));
			stage = {sky: '#100C1E', dim: 0.42, hemi: ['#8E7BD8', '#3A2A18', 0.7]};
		} else {
			// a stranger yawns in your face on the street; you yawn back
			camera = mixCam(cam([0.15, 1.6, 2.3], [0.35, 1.45, -0.4], 40), cam([0.15, 1.6, 2.0], [0.35, 1.45, -0.4], 38), sm(u));
			stage = {sky: '#8FCBF2', dim: 0.95, sun: {color: '#FFE2B0', position: [8, 10, 6], intensity: 2.4}, hemi: ['#E6F4FF', '#C9A27A', 1.0]};
			kids.push(<Yawner key="str" seed="stranger7" p={[0.75, 0, -0.9]} facing={-0.6} k={yawn(f, p.someone - 8)} />);
		}
		kids.push(<Yawner key="hero" seed="hero" hero p={[0, 0, 0]} k={heroK} expression="deadpan" />);
		if (shot === 'hook') {
			kids.push(
				<group key="cash" position={[-0.55, 0.55, -0.9]}>
					<CashPile level={1} width={0.7} depth={0.45} height={0.5} seed={52} />
				</group>,
			);
			for (const at of [-8, p.hookYawn]) if (f >= at) kids.push(<MoneyBurst key={'mb' + at} center={[0, 1.9, -0.2]} frame={f} at={at} bills={10} coins={3} power={0.7} seed={'yw' + at} />);
		}
	} else if (shot === 'deal') {
		set = 'deal';
		// Chewbert pitches to camera under one warm spotlight
		camera = mixCam(cam([0, 1.0, 2.1], [0, 0.78, 0], 38), cam([0, 0.98, 1.75], [0, 0.8, 0], 34), sm(u));
		stage = {sky: '#120A18', dim: 0.3, hemi: ['#5A3A7A', '#1A1008', 0.5]};
		kids.push(
			<group key="g" scale={1.1}>
				<Chewbert frame={f + 36} face="smug" chewing headTurn={0.08 * Math.sin(f * 0.15)} />
			</group>,
			<spotLight key="spot" position={[1.2, 2.2, 3]} angle={0.5} penumbra={0.7} intensity={9} distance={10} decay={1.4} color="#FFC890" />,
			<Text key="deal" p={[0.62, 0.55, 0.45]} r={[0, -0.25, 0]} w={0.42} h={0.55} text="DEAL. SIGN HERE" bg="#F4F1EA" fg="#111111" />,
		);
	} else if (shot === 'class') {
		set = 'class';
		// you in the front row; the yawn travels from the back
		const toBack = sm((f - p.c.class - 2) / 14) * (1 - sm((f - p.kid + 2) / 10));
		camera = mixCam(cam([0.35, 1.25, 0.85], [0, 1.15, -0.6], 42), cam([0.3, 1.5, 0.3], [0, 1.0, -3.4], 30), toBack * 0.8);
		stage = {sky: '#DDEFE6', dim: 0.8, sun: {color: '#FFF1D6', position: [5, 9, 4], intensity: 2.2}, hemi: ['#F4FFF8', '#C9A27A', 1.0]};
		kids.push(<Yawner key="hero" seed="hero" hero p={[0, 0, -0.65]} k={heroK} base={POSES.sit} />);
	} else if (shot === 'bus') {
		set = 'bus';
		camera = mixCam(cam([-0.2, 1.35, 1.5], [-0.6, 0.95, -1.6], 46), cam([-0.25, 1.35, 1.2], [-0.65, 0.95, -1.6], 42), sm(u));
		stage = {sky: '#9BD3F5', dim: 0.85, sun: {color: '#FFE9C4', position: [9, 8, 2], intensity: 2.6}, hemi: ['#E6F4FF', '#3A3D44', 1.0]};
		kids.push(<Yawner key="hero" seed="hero" hero p={[-0.75, 0, -0.4]} facing={0} k={heroK} base={POSES.sit} />);
	} else if (shot === 'stadium') {
		set = 'stadium';
		const h = STADIUM_HERO;
		const wide = f < p.eighty;
		// over the shoulder at 80,000 people, then cut round to your face
		camera = wide
			? mixCam(cam([h[0] - 0.55, 1.9, h[2] + 2.0], [h[0] + 0.5, 1.5, -10], 50), cam([h[0] - 0.45, 1.85, h[2] + 1.6], [h[0] + 0.45, 1.5, -10], 46), sm(u * 1.6))
			: cam([h[0] - 0.25, 1.95, h[2] - 1.2], [h[0], 1.85, h[2]], 36);
		stage = {sky: '#0B1230', dim: 0.6, sun: {color: '#E8F0FF', position: [0, 40, 30], intensity: 2.2}, hemi: ['#6A80C8', '#2A4A2A', 0.8], fogNear: 140, fogFar: 700};
		kids.push(
			<Stadium key="st" frame={f} crowd="cheer" crowdAt={p.eighty - 4} focus={h} board="ZZZ" />,
			<B key="pod" p={[h[0], 0.55, h[2] - 0.45]} s={[0.8, 1.1, 0.5]} c="#3A2A6A" />,
			<Text key="podt" p={[h[0], 0.7, h[2] - 0.71]} r={[0, Math.PI, 0]} w={0.7} h={0.3} text="SPEECH" bg="#3A2A6A" fg="#FFD400" />,
			<Yawner key="hero" seed="hero" hero p={[h[0], 0.2, h[2]]} facing={Math.PI} k={heroK} />,
		);
	} else if (shot === 'balance') {
		set = 'phone';
		camera = mixCam(cam([0, 1.4, 2.9], [0, 1.4, 0], 40), cam([0, 1.42, 2.5], [0, 1.42, 0], 38), sm(u));
		stage = {sky: '#0A0A10', dim: 0.35, hemi: ['#5A5A80', '#101010', 0.6]};
		kids.push(<Phone key="ph" f={f} p={p} />);
	} else if (shot === 'first') {
		// replays: the back row of the class, then the back of the bus. Chewbert, yawning first both times.
		const half = local < len / 2;
		set = half ? 'class' : 'bus';
		const rf = half ? p.c.class + 2 + local * 0.9 : p.c.bus + 2 + (local - len / 2) * 0.9;
		const r = (half ? local : local - len / 2) / (len / 2);
		camera = half ? mixCam(cam([0.05, 0.66, -2.4], [0, 0.6, -3.35], 40), cam([0.03, 0.64, -2.65], [0, 0.6, -3.35], 36), sm(r)) : mixCam(cam([0.72, 0.85, -4.8], [0.75, 0.76, -5.55], 40), cam([0.73, 0.83, -4.95], [0.75, 0.76, -5.55], 36), sm(r));
		stage = half ? {sky: '#DDEFE6', dim: 0.7, hemi: ['#F4FFF8', '#C9A27A', 0.9]} : {sky: '#9BD3F5', dim: 0.75, hemi: ['#E6F4FF', '#3A3D44', 0.9]};
		kids.push(<React.Fragment key="rf">{half ? <Classroom f={rf} p={p} /> : <Bus f={rf} p={p} />}</React.Fragment>);
	} else {
		// reveal + loop: Chewbert lying on your money, the board behind him
		set = 'money';
		const loopK = shot === 'loop' ? sm((f - p.c.loop) / 12) : 0;
		const base = mixCam(cam([0.45, 1.45, 3.0], [0.3, 1.1, 0], 42), cam([0.4, 1.4, 2.5], [0.3, 1.1, 0], 38), sm((f - p.c.reveal) / 40));
		camera = mixCam(base, cam([0, 1.38, 1.25], [0, 1.25, 0], 34), loopK);
		stage = {sky: '#2A1440', dim: 0.55, sun: {color: '#FFC870', position: [4, 8, 6], intensity: 2.0}, hemi: ['#B07AD8', '#3A2A10', 0.8]};
		kids.push(
			<group key="pile" position={[0, 0, 0]}>
				<CashPile level={1} width={1.8} depth={1.2} height={0.45} seed={7} />
			</group>,
			<group key="board" position={[0.7, 0, -1.5]} scale={0.5} rotation={[0, -0.15, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 4) / 10)} />
			</group>,
			<GoatYawn key="g" f={f} k={shot === 'loop' ? yawn(f, p.you - 14, 40) : 0} p={[0, 0.42, 0]} s={1.15} />,
			<pointLight key="gl" position={[0, 2.2, 1.5]} color="#FFE2A8" intensity={8} distance={6} decay={1.5} />,
			<Room key="rm" wall="#3A2458" floor="#2A1C14" />,
		);
	}

	camera = handheld(camera, f, shot === 'stadium' ? 0.8 : 0.35, 52);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={900} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.14, vignette: 0.45, grade: 0.5}} avoid={false}>
			{set === 'bed' && <Bedroom />}
			{set === 'street' && <RoomSet kind="street" mood="day" frame={f} />}
			{(set === 'class' && shot === 'class') && <Classroom f={f} p={p} />}
			{(set === 'bus' && shot === 'bus') && <Bus f={f} p={p} />}
			{set === 'deal' && <Room wall="#24163A" floor="#1A1210" />}
			{kids}
		</Stage3D>
	);
};
