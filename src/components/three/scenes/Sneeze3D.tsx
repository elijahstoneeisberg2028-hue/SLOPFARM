/**
 * FICTIONAL 3D comedy: Money Mistakes #54 "You Get $50,000 Every Time You Sneeze." Hand-built close-ups (Hiccup style).
 * Living room close-up (sneeze + money) -> Chewbert's deal -> you look at the cash and sneeze -> sneeze, see it, sneeze
 * again -> money storm (orbit, the big beat) -> phone $0 -> outside: bills stream out of the window -> Chewbert on the
 * lawn eating them, YOU 0 | GOAT 54 board -> back inside, the goat says bless you -> (loop) you sneeze.
 * Keyed to samples/sneeze/timeline.json.
 */
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, RoomSet} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {type GoatFace} from '../kit/BuyLow3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, toStage} from '../kit/CameraFX';
import {Actor} from '../kit/Motion3D';
import {FlutterBills, Puffs} from '../kit/Moves3D';
import {POLISH} from '../kit/Style3D';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {CashPile} from '../kit/Money3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'deal', 'catch', 'chain', 'storm', 'balance', 'window', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 54;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		hookSn: cueOf(tl, 'hook', 'sneeze'),
		money: cueOf(tl, 'catch', 'money'),
		chainSn: cueOf(tl, 'chain', 'sneeze'),
		see: cueOf(tl, 'chain', 'see'),
		again: cueOf(tl, 'chain', 'again'),
		stop: cueOf(tl, 'storm', 'stop'),
		ten: cueOf(tl, 'storm', 'ten'),
		zero: cueOf(tl, 'balance', 'zero'),
		winSn: cueOf(tl, 'window', 'sneeze'),
		goat: cueOf(tl, 'reveal', 'goat'),
		bless: cueOf(tl, 'loop', 'bless'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

/** a sneeze: 12-frame wind-up (head back, "ah... ah..."), a 3-frame snap forward, a 9-frame settle. Never a one-frame pop. */
export const snz = (f: number, at: number) => {
	const u = f - at;
	if (u < -12 || u >= 12) return {w: 0, b: 0};
	if (u < 0) return {w: ease.inOut((u + 12) / 12), b: 0};
	if (u < 3) return {w: 1 - ease.out(u / 3), b: ease.out(u / 3)};
	return {w: 0, b: 1 - ease.inOut((u - 3) / 9)};
};
/** quick sneezes for the storm: no wind-up, snap + settle */
const quick = (f: number, at: number) => {
	const u = f - at;
	if (u <= 0 || u >= 10) return 0;
	return u < 3 ? ease.out(u / 3) : 1 - ease.inOut((u - 3) / 7);
};

const WIND: Pose = {...POSES.stand, spine: -0.14, head: {turn: 0, tilt: -0.4}, lArm: {fwd: 0.5, out: 0.2, bend: 1.2, twist: 0}, rArm: {fwd: 0.5, out: 0.2, bend: 1.2, twist: 0}};
const BURST: Pose = {...POSES.stand, spine: 0.42, head: {turn: 0, tilt: 0.38}, lArm: {fwd: 0.9, out: 0.15, bend: 1.6, twist: 0}, rArm: {fwd: 0.9, out: 0.15, bend: 1.6, twist: 0}};

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/** the hero: sneeze wind-up and burst mixed over a base pose */
const Hero: React.FC<{p: Vec3; facing?: number; base?: Pose; w: number; b: number; expression?: Expression}> = ({p, facing = 0, base = POSES.stand, w, b, expression = 'deadpan'}) => {
	const pose = mixPose(mixPose(base, WIND, w * 0.85), BURST, b * 0.8);
	return (
		<Actor
			{...HERO}
			m={{position: [p[0], p[1], p[2]], facing, pose}}
			expression={w > 0.3 || b > 0.3 ? 'shocked' : expression}
			talk={w * 0.8}
			blink={b > 0.4}
			kit={{face: true, paint: true, detail: true}}
		/>
	);
};

const Goat: React.FC<{f: number; p: Vec3; s?: number; ry?: number; face?: GoatFace; tilt?: number}> = ({f, p, s = 1, ry = 0, face = 'smug', tilt = 0}) => (
	<group position={p} scale={s} rotation={[0, ry, 0]}>
		<Chewbert frame={f + 36} face={face} chewing={face === 'chew'} headTilt={tilt} hd />
	</group>
);

const Text: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3; lit?: boolean}> = ({p, w, h, text, bg, fg = '#FFFFFF', r, lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} res={120} />
);

/** a box room: floor, back wall, two side walls, ceiling */
const Room: React.FC<{wall: string; floor: string; w?: number; d?: number; h?: number}> = ({wall, floor, w = 7, d = 7, h = 3.2}) => (
	<group>
		<B p={[0, 0.01, -d / 2 + 1.5]} s={[w, 0.04, d]} c={floor} />
		<B p={[0, h / 2, -d + 1.5]} s={[w, h, 0.2]} c={wall} />
		<B p={[-w / 2, h / 2, -d / 2 + 1.5]} s={[0.2, h, d]} c={wall} />
		<B p={[w / 2, h / 2, -d / 2 + 1.5]} s={[0.2, h, d]} c={wall} />
		<B p={[0, h, -d / 2 + 1.5]} s={[w, 0.1, d]} c="#2A2430" />
	</group>
);

/** the phone in your hand, filling the frame: the banking app */
const Phone: React.FC<{f: number; p: P}> = ({f, p}) => {
	const zero = f >= p.zero;
	return (
		<group position={[0, 1.4, 0]}>
			<B p={[0, 0, 0]} s={[0.5, 0.95, 0.05]} c="#111111" />
			<Text p={[0, 0.3, 0.027]} w={0.44} h={0.12} text="GOAT BANK" bg="#0E3B2A" fg="#3DDC84" lit />
			<Text p={[0, 0.05, 0.027]} w={0.44} h={0.2} text={zero ? '$0' : '$10M'} bg={zero ? '#2A0A0E' : '#0E3B2A'} fg={zero ? '#FF3B3B' : '#FFFFFF'} lit />
			<Text p={[0, -0.25, 0.027]} w={0.44} h={0.12} text={zero ? 'TO: GOAT' : 'SNEEZES'} bg="#16161A" fg={zero ? '#FFD400' : '#BBBBBB'} lit />
			<B p={[0.05, -0.55, 0.05]} s={[0.4, 0.3, 0.12]} c="#E0A878" />
			<B p={[-0.3, -0.2, 0.03]} s={[0.08, 0.4, 0.1]} c="#E0A878" />
		</group>
	);
};

const rnd = (i: number, k: number) => {
	const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
	return x - Math.floor(x);
};
const BILL = new THREE.MeshStandardMaterial({color: '#7FA884', roughness: 0.85, side: THREE.DoubleSide});

/** the money storm: bills orbiting you, rising, slow enough to read (no fast spin) */
const Swirl: React.FC<{c: Vec3; f: number; at: number; n?: number}> = ({c, f, at, n = 46}) => {
	const t = f - at;
	if (t < 0) return null;
	const shown = Math.min(n, Math.floor(t * 1.4));
	return (
		<group position={c}>
			{Array.from({length: shown}, (_, i) => {
				const a = rnd(i, 1) * Math.PI * 2 + (t + i) * (0.028 + rnd(i, 2) * 0.016);
				const r = 0.55 + rnd(i, 3) * 0.45;
				const y = 0.25 + ((rnd(i, 4) + t * (0.006 + rnd(i, 5) * 0.004)) % 1) * 2.3;
				return (
					<mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[0.45 + 0.15 * Math.sin(t * 0.05 + i), -a, 0.2 * Math.cos(t * 0.04 + i)]} material={BILL}>
						<boxGeometry args={[0.17, 0.006, 0.075]} />
					</mesh>
				);
			})}
		</group>
	);
};

const WIN: Vec3 = [0, 1.6, -0.15]; // window centre (outside wall at z = 0)
const GOAT_SPOT: Vec3 = [0.35, 0, 2.7];
/** bills blown out of the window in an arc, straight into the goat's mouth */
const Stream: React.FC<{f: number; at: number; n?: number}> = ({f, at, n = 70}) => {
	const end: Vec3 = [GOAT_SPOT[0] + 0.05, 1.05, GOAT_SPOT[2] + 0.25];
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const t = (f - at - i * 2) / 22;
				if (t <= 0 || t >= 1) return null;
				const jx = (rnd(i, 7) - 0.5) * 0.9 * (1 - t);
				const jy = (rnd(i, 8) - 0.5) * 0.5 * (1 - t);
				const x = WIN[0] + jx + (end[0] - WIN[0]) * t;
				const y = WIN[1] + jy + (end[1] - WIN[1]) * t + 0.9 * Math.sin(Math.PI * t);
				const z = WIN[2] + (end[2] - WIN[2]) * t;
				return (
					<mesh key={i} position={[x, y, z]} rotation={[t * 3 + i, t * 2 + rnd(i, 9) * 6, 0.4 * Math.sin(t * 6 + i)]} material={BILL}>
						<boxGeometry args={[0.31, 0.003, 0.066]} />
					</mesh>
				);
			})}
		</group>
	);
};

/** outside the house: a wall with an open window, the lit room behind it, a lawn */
const Outside: React.FC = () => (
	<group>
		<B p={[0, -0.02, 3]} s={[16, 0.04, 12]} c="#5FA84A" />
		<B p={[0, 0.02, 1.5]} s={[1.0, 0.02, 3.0]} c="#C8B89A" />
		{/* wall with a hole: left, right, below, above */}
		<B p={[-2.6, 2.2, 0]} s={[4.0, 4.4, 0.25]} c="#E8C9A0" />
		<B p={[2.6, 2.2, 0]} s={[4.0, 4.4, 0.25]} c="#E8C9A0" />
		<B p={[0, 0.5, 0]} s={[1.2, 1.0, 0.25]} c="#E8C9A0" />
		<B p={[0, 3.3, 0]} s={[1.2, 2.2, 0.25]} c="#E8C9A0" />
		{/* frame + sill */}
		<B p={[0, 1.02, 0.14]} s={[1.4, 0.08, 0.2]} c="#F4F1EA" />
		<B p={[0, 2.18, 0.14]} s={[1.4, 0.08, 0.1]} c="#F4F1EA" />
		<B p={[-0.64, 1.6, 0.14]} s={[0.08, 1.2, 0.1]} c="#F4F1EA" />
		<B p={[0.64, 1.6, 0.14]} s={[0.08, 1.2, 0.1]} c="#F4F1EA" />
		{/* roof edge */}
		<B p={[0, 4.5, 0.25]} s={[9.2, 0.25, 0.8]} c="#8A3A2A" />
		{/* the room inside */}
		<B p={[0, 1.6, -2.6]} s={[3, 3.2, 0.1]} c="#7A5A8A" />
		<B p={[0, 0.0, -1.3]} s={[3, 0.04, 2.6]} c="#5A3E28" />
		<pointLight position={[0, 2.4, -1.2]} color="#FFD8A0" intensity={3} distance={5} decay={1.4} />
		{/* bushes */}
		{[-1.6, 1.7, 3.0].map((x) => (
			<mesh key={x} position={[x, 0.35, 0.6]}>
				<icosahedronGeometry args={[0.5, 0]} />
				<meshStandardMaterial color="#3E8A3A" roughness={0.9} flatShading />
			</mesh>
		))}
	</group>
);

export const Sneeze3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - p.c[shot]);
	const len = Math.max(1, (SHOTS[SHOTS.indexOf(shot) + 1] ? p.c[SHOTS[SHOTS.indexOf(shot) + 1]!] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'living' | 'deal' | 'phone' | 'outside' = 'living';
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]} = {sky: '#100C1E', dim: 0.6};
	const kids: React.ReactNode[] = [];

	/* every sneeze (the burst frame), in one place */
	const S = [-8, p.hookSn + 10, p.money + 10, p.chainSn + 8, p.again + 8, p.c.loop + 8, p.last - 8];
	let w = 0;
	let b = 0;
	for (const at of S) {
		const s = snz(f, at);
		w = Math.max(w, s.w);
		b = Math.max(b, s.b);
	}
	const burst = (center: Vec3, at: number, key: string, n = 12) => f >= at && kids.push(<FlutterBills key={key} center={[center[0], 0, center[2]]} frame={f} at={at} n={n} height={2.3} spread={1.4} seed={'sn' + key} />);
	const puff = (hp: Vec3, at: number, key: string) => false && f >= at && kids.push(<Puffs key={key} center={[hp[0], 1.55, hp[2] + 0.35]} frame={f} at={at} n={5} size={0.12} spread={0.2} seed={'pf' + key} />);

	const HS: Vec3 = [0.5, 0, -0.2]; // hero spot in the living room

	if (shot === 'hook' || shot === 'loop') {
		set = 'living';
		const hookCam = (ff: number) => mixCam(cam([0.62, 1.64, 0.95], [0.5, 1.58, -0.2], 32), cam([0.85, 1.55, 1.7], [0.45, 1.4, -0.2], 42), sm((ff + 6) / 110));
		if (shot === 'hook') camera = hookCam(f);
		else camera = mixCam(cam([0.95, 1.55, 2.0], [0.65, 1.55, -0.4], 42), hookCam(-PRE), sm((f - (p.last - PRE - 12)) / 12));
		stage = {sky: '#141022', dim: 0.66, hemi: ['#B8A8E8', '#3A2A18', 0.8]};
		kids.push(<Hero key="hero" p={HS} w={w} b={b} />);
		kids.push(
			<group key="cash" position={[-0.35, 0, -1.0]}>
				<CashPile level={1} width={0.8} depth={0.5} height={0.55} seed={54} />
			</group>,
		);
		if (shot === 'hook') for (const at of [-8, p.hookSn + 10]) burst([0.4, 1.9, -1.0], at, 'h' + at, 10);
		if (shot === 'hook') puff(HS, p.hookSn + 10, 'ph');
		if (shot === 'loop') {
			burst([0.4, 1.9, -1.0], p.c.loop + 8, 'l', 10);
			puff(HS, p.c.loop + 8, 'pl');
			// Chewbert rises behind your shoulder: "bless you", then ducks away before the cut
			const up = sm((f - p.c.loop - 2) / 8) * (1 - sm((f - (p.last - PRE - 7)) / 6));
			kids.push(<Goat key="g" f={f} p={[0.88, -1.0 + up * 1.55, -1.1]} s={1.0} ry={-0.3} face={f > p.bless && f < p.bless + 18 ? 'shout' : 'smug'} />);
		}
	} else if (shot === 'deal') {
		set = 'deal';
		camera = mixCam(cam([0, 1.0, 2.1], [0, 0.78, 0], 38), cam([0, 0.98, 1.75], [0, 0.8, 0], 34), sm(u));
		stage = {sky: '#120A18', dim: 0.3, hemi: ['#5A3A7A', '#1A1008', 0.5]};
		kids.push(
			<group key="g" scale={1.1}>
				<Chewbert frame={f + 36} face="smug" chewing headTurn={0.08 * Math.sin(f * 0.15)} hd />
			</group>,
			<spotLight key="spot" position={[1.2, 2.2, 3]} angle={0.5} penumbra={0.7} intensity={7} distance={10} decay={1.4} color="#FFC890" />,
			<Text key="deal" p={[0.62, 0.55, 0.45]} r={[0, -0.25, 0]} w={0.42} h={0.55} text="DEAL. SIGN HERE" bg="#F4F1EA" fg="#111111" />,
		);
	} else if (shot === 'catch') {
		set = 'living';
		// you look down at a stack of cash on the table in front of you; the nose twitches; sneeze
		camera = mixCam(cam([1.5, 1.45, 2.5], [0.5, 0.95, 0.1], 44), cam([1.35, 1.45, 2.2], [0.5, 1.0, 0.1], 42), sm(u));
		stage = {sky: '#141022', dim: 0.66, hemi: ['#B8A8E8', '#3A2A18', 0.8]};
		const look: Pose = {...POSES.stand, head: {turn: 0, tilt: 0.3}};
		kids.push(
			<Hero key="hero" p={HS} base={look} w={w} b={b} />,
			<B key="tbl" p={[0.5, 0.4, 0.55]} s={[0.9, 0.08, 0.6]} c="#6A4A2E" />,
			<B key="tleg" p={[0.5, 0.2, 0.55]} s={[0.12, 0.4, 0.12]} c="#4A2E1A" />,
			<group key="stack" position={[0.5, 0.44, 0.55]}>
				<CashPile level={1} width={0.4} depth={0.3} height={0.18} seed={5} />
			</group>,
		);
		burst([0.5, 1.9, -0.4], p.money + 10, 'c', 10);
		puff(HS, p.money + 10, 'pc');
	} else if (shot === 'chain') {
		set = 'living';
		camera = mixCam(cam([-0.4, 1.5, 2.7], [0.4, 1.15, -0.3], 44), cam([-0.2, 1.5, 2.2], [0.45, 1.2, -0.3], 40), sm(u));
		stage = {sky: '#141022', dim: 0.66, hemi: ['#B8A8E8', '#3A2A18', 0.8]};
		const lookK = sm((f - p.see) / 6) * (1 - sm((f - p.again) / 6));
		const look: Pose = {...POSES.stand, head: {turn: 0.35 * lookK, tilt: 0.25 * lookK}};
		kids.push(<Hero key="hero" p={HS} base={look} w={w} b={b} expression={lookK > 0.5 ? 'shocked' : 'deadpan'} />);
		burst([0.5, 1.9, -0.4], p.chainSn + 8, 'k1', 12);
		burst([0.3, 1.9, -0.2], p.again + 8, 'k2', 16);
		puff(HS, p.chainSn + 8, 'pk1');
		puff(HS, p.again + 8, 'pk2');
	} else if (shot === 'storm') {
		set = 'living';
		// the big beat: you can't stop; the camera circles you inside a storm of money
		const a = -0.5 + 1.3 * sm(u);
		const r = 2.8 - 0.4 * sm(u);
		camera = cam([HS[0] + Math.sin(a) * r, 1.5, HS[2] + Math.cos(a) * r], [HS[0], 1.2, HS[2]], 44);
		stage = {sky: '#141022', dim: 0.7, hemi: ['#C8B8F0', '#3A2A18', 0.85]};
		let q = 0;
		for (let at = p.c.storm + 2; at < p.c.balance; at += 9) q = Math.max(q, quick(f, at));
		kids.push(
			<Hero key="hero" p={HS} w={0} b={q} />,
			<Swirl key="sw" c={HS} f={f} at={p.c.storm} n={60} />,
		);
		burst([0.5, 1.9, -0.2], p.ten, 's', 18);
	} else if (shot === 'balance') {
		set = 'phone';
		camera = mixCam(cam([0, 1.45, 2.4], [0, 1.45, 0], 40), cam([0, 1.47, 2.1], [0, 1.47, 0], 38), sm(u));
		stage = {sky: '#0A0A10', dim: 0.35, hemi: ['#5A5A80', '#101010', 0.6]};
		kids.push(<Phone key="ph" f={f} p={p} />);
	} else if (shot === 'window') {
		set = 'outside';
		// outside the house: you sneeze in the window and the money shoots out
		camera = mixCam(cam([1.2, 1.3, 7.6], [0, 2.0, 0], 46), cam([0.8, 1.45, 5.6], [0, 1.75, 0], 42), sm(u));
		stage = {sky: '#8EC8F0', dim: 0.85, sun: {color: '#FFF1D6', position: [5, 9, 7], intensity: 2.2}, hemi: ['#CDE8FF', '#5A7A3A', 0.9]};
		const s = snz(f, p.winSn + 8);
		kids.push(<Hero key="hero" p={[0, 0, -0.9]} w={s.w} b={s.b} />, <Stream key="st" f={f} at={p.winSn + 8} />);
	} else {
		// reveal: Chewbert on the lawn, catching every bill in his mouth, the board beside him
		set = 'outside';
		camera = mixCam(cam([0.4, 1.35, 5.7], [-0.1, 1.0, 2.3], 44), cam([0.35, 1.3, 5.2], [-0.1, 1.0, 2.3], 42), sm((f - p.c.reveal) / 40));
		stage = {sky: '#8EC8F0', dim: 0.85, sun: {color: '#FFF1D6', position: [5, 9, 7], intensity: 2.2}, hemi: ['#CDE8FF', '#5A7A3A', 0.9]};
		kids.push(
			<group key="pile" position={[GOAT_SPOT[0], 0, GOAT_SPOT[2]]}>
				<CashPile level={1} width={1.3} depth={0.9} height={0.3} seed={9} />
			</group>,
			<group key="board" position={[-0.3, 0, 1.75]} scale={0.5} rotation={[0, 0.3, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 4) / 10)} />
			</group>,
			<Goat key="g" f={f} p={[GOAT_SPOT[0], 0.28, GOAT_SPOT[2]]} s={0.9} face="chew" />,
			<Stream key="st" f={f} at={p.winSn + 8} />,
		);
	}

	camera = handheld(camera, f, 0.35, 54);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={300} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.14, vignette: 0.45, grade: 0.5}} avoid={false}>
			{set === 'living' && <RoomSet kind="living" mood="evening" frame={f} dressed />}
			{set === 'outside' && <Outside />}
			{set === 'deal' && <Room wall="#24163A" floor="#1A1210" />}
			{kids}
		</Stage3D>
	);
};
