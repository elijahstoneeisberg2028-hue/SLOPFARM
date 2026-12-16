/**
 * FICTIONAL 3D comedy: Money Mistakes #58 "You Get 1 Bitcoin Every Time Someone Rings Your Doorbell. Only in 2010."
 * A lavender house, sign over the door "YEAR: 2010 / 1 RING = 1 BTC", a pizza guy pressing the bell, gold coins pop
 * (Chewbert peeks from behind the open door) -> a line of pizza guys, a tower of pizza boxes, coins pile up -> the pizza
 * guy quits -> Chewbert's deal -> the goat rings the bell with his head, a mountain of coins -> the deal: YOU PAY: YOUR
 * HOUSE -> Chewbert in your doorway on the coins, shades on, YOU 0 | GOAT 58, you on the lawn -> "so you buy the house
 * next door" (an identical house) -> (loop) "and again" -> "you get one Bitcoin...". Keyed to samples/doorbell/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, person, walkPose, type Expression, type Pose} from '../kit/Characters3D';
import {B} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {type GoatFace} from '../kit/BuyLow3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, toStage} from '../kit/CameraFX';
import {Actor} from '../kit/Motion3D';
import {POLISH} from '../kit/Style3D';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {CoinPile} from '../kit/Money3D';
import {GoatShades} from '../kit/Doze3D';
import {PizzaBox} from '../kit/Card3D';
import {Bush} from '../kit/Streets3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'pizza', 'quit', 'deal', 'head', 'rule', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 58;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		rings: cueOf(tl, 'hook', 'rings'),
		three: cueOf(tl, 'pizza', 'three'),
		quit: cueOf(tl, 'quit', 'quit'),
		head: cueOf(tl, 'head', 'head'),
		one: cueOf(tl, 'head', 'one'),
		house: cueOf(tl, 'rule', 'house'),
		goat: cueOf(tl, 'reveal', 'goat'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/** a press: 0 -> 1 -> 0 over 14 frames, peaking at `at` (held 4 frames), repeating every `period` */
const pressK = (f: number, at: number, period = 9999) => {
	if (f < at - 6) return 0;
	const u = (((f - at + 6) % period) + period) % period;
	return u < 6 ? sm(u / 6) : u < 10 ? 1 : 1 - sm((u - 10) / 6);
};
/** right arm reaching for the bell; k 0..1 */
const pressPose = (k: number): Pose => ({...POSES.stand, rArm: {fwd: 0.5 + 0.85 * k, out: 0.1, bend: 0.5 - 0.4 * k, twist: 0}, spine: 0.04 * k});
const cheerPose = (k: number): Pose => ({...POSES.stand, lArm: {fwd: 0.25, out: 0.15 + 2.3 * k, bend: 0.15, twist: 0}, rArm: {fwd: 0.25, out: 0.15 + 2.3 * k, bend: 0.15, twist: 0}, lift: 0.03 * k});

const Text: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3; lit?: boolean}> = ({p, w, h, text, bg, fg = '#FFFFFF', r, lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} res={140} />
);

const Goat: React.FC<{f: number; p: Vec3; s?: number; ry?: number; face?: GoatFace; shades?: boolean; tilt?: number}> = ({f, p, s = 1, ry = 0, face = 'smug', shades, tilt = 0}) => (
	<group position={p} scale={s} rotation={[0, ry, 0]}>
		<Chewbert frame={f + 36} face={face} chewing={face === 'chew'} headTilt={tilt} hd />
		{shades ? <GoatShades /> : null}
	</group>
);

const PIZZA_GUY = {...person('db58-pizza'), hair: 'beanie' as const, hatColor: '#D62828'};

const Hero: React.FC<{p: Vec3; facing?: number; pose?: Pose; expression?: Expression}> = ({p, facing = 0, pose = POSES.stand, expression = 'happy'}) => (
	<Actor {...HERO} m={{position: p, facing, pose}} expression={expression} kit={{face: true, paint: true, detail: true}} />
);

/** a pizza guy with his box held at his left side (world space, so it reads from any camera) */
const PizzaGuy: React.FC<{p: Vec3; facing: number; pose: Pose; seed?: string; expression?: Expression; box?: boolean}> = ({p, facing, pose, seed, expression = 'neutral', box = true}) => {
	const look = seed ? {...person(seed), hair: 'beanie' as const, hatColor: '#D62828'} : PIZZA_GUY;
	// his left = facing direction rotated +90deg
	const lx = Math.cos(facing);
	const lz = -Math.sin(facing);
	return (
		<group>
			<Actor {...look} m={{position: p, facing, pose}} expression={expression} />
			{box ? (
				<group position={[p[0] + lx * 0.3 + Math.sin(facing) * 0.08, p[1] + 0.82, p[2] + lz * 0.3 + Math.cos(facing) * 0.08]} rotation={[0, facing, Math.PI / 2.3]}>
					<PizzaBox s={0.75} />
				</group>
			) : null}
		</group>
	);
};

/** gold Bitcoin coins popping out from `src` at `at`, landing around `dst` */
const CoinBurst: React.FC<{f: number; at: number; src: Vec3; dst?: Vec3; n?: number; seed?: number; spread?: number}> = ({f, at, src, dst, n = 10, seed = 0, spread = 0.5}) => {
	const t = f - at;
	if (t < 0) return null;
	const to = dst ?? src;
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const a = ((i * 137.5 + seed * 31) % 360) * (Math.PI / 180);
				const r = spread * (0.4 + ((i * 53 + seed * 7) % 10) / 16);
				const up = 3.0 + ((i * 29 + seed) % 7) * 0.25;
				const tt = Math.min(t, 24) / 30;
				const k = Math.min(1, t / 24);
				const y = Math.max(to[1] + 0.02, src[1] + up * tt - 6.8 * tt * tt);
				const x = src[0] + (to[0] - src[0]) * k + Math.cos(a) * r * k;
				const z = src[2] + (to[2] - src[2]) * k + Math.sin(a) * r * k;
				return (
					<group key={i} position={[x, y, z]} rotation={[t * 0.4 + i, t * 0.3, 0]}>
						<mesh>
							<cylinderGeometry args={[0.07, 0.07, 0.018, 16]} />
							<meshStandardMaterial color="#F2B705" metalness={0.6} roughness={0.3} emissive="#7A5200" emissiveIntensity={0.35} />
						</mesh>
					</group>
				);
			})}
		</group>
	);
};

const DOOR_X = -0.2;
const SIGN_X = 0.15;
const WALL_Z = -1.25;
const PORCH_Y = 0.16;
const BELL: Vec3 = [0.55, 1.12, WALL_Z + 0.12];

/** the house front: lavender wall, white trim, open red door, sign over the door, the bell, bushes, a porch */
const House: React.FC<{f: number; lit: number}> = ({f, lit}) => (
	<group>
		{/* lawn + path */}
		<B p={[0, -0.01, 2]} s={[16, 0.02, 14]} c="#6CC04A" />
		<B p={[0.25, 0.006, 1.6]} s={[1.0, 0.02, 3.4]} c="#E3D7C4" />
		{/* porch + step */}
		<B p={[0, PORCH_Y / 2, -0.6]} s={[4.2, PORCH_Y, 1.3]} c="#B9805A" />
		<B p={[0.25, 0.05, 0.2]} s={[1.1, 0.1, 0.32]} c="#A87250" />
		{/* wall */}
		<B p={[-2.2, 1.85, WALL_Z]} s={[3.1, 3.7, 0.2]} c="#B8A4EC" />
		<B p={[2.45, 1.85, WALL_Z]} s={[3.6, 3.7, 0.2]} c="#B8A4EC" />
		<B p={[DOOR_X, 2.95, WALL_Z]} s={[1.3, 1.5, 0.2]} c="#B8A4EC" />
		{/* doorway: dark hall, white trim, the open red door */}
		<B p={[DOOR_X, 1.2, WALL_Z - 0.3]} s={[1.0, 2.4, 0.4]} c="#3A2A26" />
		<B p={[DOOR_X - 0.58, 1.2, WALL_Z + 0.06]} s={[0.1, 2.3, 0.1]} c="#FFFFFF" />
		<B p={[DOOR_X + 0.58, 1.2, WALL_Z + 0.06]} s={[0.1, 2.3, 0.1]} c="#FFFFFF" />
		<B p={[DOOR_X, 2.33, WALL_Z + 0.06]} s={[1.26, 0.12, 0.1]} c="#FFFFFF" />
		<B p={[DOOR_X - 0.5, 1.15, WALL_Z + 0.42]} s={[0.07, 2.05, 0.86]} c="#E0403A" />
		{/* windows */}
		{[-2.1, 2.0].map((x) => (
			<group key={x}>
				<B p={[x, 1.55, WALL_Z + 0.08]} s={[1.0, 1.0, 0.06]} c="#FFFFFF" />
				<B p={[x, 1.55, WALL_Z + 0.11]} s={[0.84, 0.84, 0.03]} c="#9FD8FF" />
				<B p={[x, 1.55, WALL_Z + 0.13]} s={[0.05, 0.84, 0.02]} c="#FFFFFF" />
			</group>
		))}
		{/* roof edge */}
		<B p={[0, 3.78, WALL_Z + 0.2]} s={[8.2, 0.22, 0.7]} c="#5B4B8A" />
		{/* the sign over the door */}
		<B p={[SIGN_X, 2.86, WALL_Z + 0.13]} s={[1.56, 0.72, 0.06]} c="#111111" />
		<Text p={[SIGN_X, 3.03, WALL_Z + 0.17]} w={1.46} h={0.3} text="YEAR: 2010" bg="#111111" fg="#FFD400" lit />
		<Text p={[SIGN_X, 2.7, WALL_Z + 0.17]} w={1.46} h={0.27} text="1 RING = 1 BTC" bg="#111111" fg="#3DDC84" lit />
		{/* the bell: white plate, gold button that lights up on a press */}
		<B p={[BELL[0], BELL[1], WALL_Z + 0.11]} s={[0.16, 0.24, 0.03]} c="#FFFFFF" />
		<mesh position={[BELL[0], BELL[1], WALL_Z + 0.14 - 0.012 * lit]} rotation={[Math.PI / 2, 0, 0]}>
			<cylinderGeometry args={[0.05, 0.05, 0.03, 20]} />
			<meshStandardMaterial color="#F2C230" metalness={0.4} roughness={0.3} emissive="#FFC400" emissiveIntensity={0.2 + 1.6 * lit} />
		</mesh>
		{/* house number */}
		<Text p={[0.92, 1.72, WALL_Z + 0.12]} w={0.4} h={0.18} text="2010" bg="#FFFFFF" fg="#2A2A2A" />
		<Bush p={[-1.4, PORCH_Y, -0.95]} s={0.75} />
		<Bush p={[1.55, PORCH_Y, -0.95]} s={0.75} green={1} />
		<Bush p={[-2.6, 0, 0.2]} s={0.9} />
		<Bush p={[2.9, 0, 0.3]} s={0.9} green={1} />
	</group>
);

const HERO_P: Vec3 = [DOOR_X + 0.05, PORCH_Y, -0.95];
const PG_P: Vec3 = [0.78, PORCH_Y, -0.62];
const PG_FACING = -2.75;
const COIN_DST: Vec3 = [-0.35, PORCH_Y, -0.35];

/** the deal paper, close up */
const Deal: React.FC<{f: number; p: P}> = ({f, p}) => {
	const flip = f >= p.house - 2;
	return (
		<group position={[0, 1.75, 0]} rotation={[0, 0, -0.04]}>
			<B p={[0, 0, -0.02]} s={[1.0, 1.3, 0.02]} c="#F4F1EA" />
			<Text p={[0, 0.48, 0]} w={0.9} h={0.18} text="THE DEAL" bg="#F4F1EA" fg="#111111" />
			<Text p={[0, 0.2, 0]} w={0.9} h={0.15} text="GOAT RINGS BELL" bg="#F4F1EA" fg="#333333" />
			<Text p={[0, -0.04, 0]} w={0.9} h={0.18} text="YOU PAY:" bg="#F4F1EA" fg="#333333" />
			<Text p={[0, -0.3, 0]} w={0.94} h={0.17} text={flip ? 'YOUR HOUSE' : 'NOTHING*'} bg={flip ? '#FFE3E3' : '#F4F1EA'} fg={flip ? '#C1121F' : '#1B7A3E'} />
			<B p={[0.3, -0.52, 0.01]} s={[0.3, 0.012, 0.004]} c="#1A3A8A" />
		</group>
	);
};

export const Doorbell3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - (f < 0 ? 0 : p.c[shot]));
	const nxt = SHOTS[SHOTS.indexOf(shot) + 1];
	const len = Math.max(1, (nxt ? p.c[nxt] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'house' | 'deal' | 'rule' = 'house';
	let lit = 0;
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]} = {
		sky: '#8FD0F5',
		dim: 0.95,
		sun: {color: '#FFF1D6', position: [4, 9, 8], intensity: 2.3},
		hemi: ['#CDE8FF', '#7A7A6A', 0.95],
	};
	const kids: React.ReactNode[] = [];
	const hookCam = (ff: number) => mixCam(cam([0.75, 1.5, 3.2], [0.18, 1.45, -0.9], 46), cam([0.7, 1.48, 2.85], [0.18, 1.45, -0.9], 44), sm((ff + PRE) / 80));
	// Chewbert peeking from behind the open door (the easter egg in frame 0)
	const peek = <Goat key="peek" f={f} p={[0.14, PORCH_Y, -1.45]} s={0.45} ry={-0.35} face="smug" />;

	if (shot === 'hook') {
		// frame 0 is mid-press (the loop lands here too); then a press on "rings" and two more
		const presses = [0, p.rings, p.rings + 18, p.rings + 36];
		const k = Math.max(...presses.map((at) => pressK(f, at)));
		lit = k;
		camera = hookCam(f);
		kids.push(
			peek,
			<Hero key="hero" p={HERO_P} facing={0.35} pose={cheerPose(Math.max(...presses.map((at) => pressK(f, at + 5))))} expression="happy" />,
			<PizzaGuy key="pg" p={PG_P} facing={PG_FACING} pose={pressPose(k)} />,
			<group key="pile" position={COIN_DST}>
				<CoinPile level={1} radius={0.3 + 0.08 * sm((f - p.rings) / 40)} height={0.14 + 0.06 * sm((f - p.rings) / 40)} count={150} coinRadius={0.06} seed={58} />
			</group>,
		);
		kids.push(<CoinBurst key="c0" f={f} at={-4} src={BELL} dst={COIN_DST} n={9} seed={1} />);
		for (const at of presses.slice(1)) kids.push(<CoinBurst key={'c' + at} f={f} at={at} src={BELL} dst={COIN_DST} n={9} seed={at} />);
	} else if (shot === 'pizza') {
		// a line of pizza guys down the path, a tower of boxes by the door
		camera = mixCam(cam([-1.2, 1.7, 4.4], [0.2, 1.15, -0.5], 48), cam([-1.05, 1.65, 3.95], [0.2, 1.15, -0.5], 46), sm(u));
		const k = pressK(f, p.c.pizza + 4, 9);
		lit = k;
		const boxes = Math.round(3 + 17 * sm((f - p.c.pizza) / len));
		kids.push(
			<Hero key="hero" p={HERO_P} facing={0.3} pose={cheerPose(0.6 + 0.4 * k)} expression="happy" />,
			<PizzaGuy key="pg" p={PG_P} facing={PG_FACING} pose={pressPose(k)} />,
			<group key="tower" position={[-0.85, PORCH_Y, -0.75]}>
				{Array.from({length: boxes}, (_, i) => (
					<group key={i} position={[0.015 * Math.sin(i * 1.7), i * 0.045, 0]} rotation={[0, 0.12 * Math.sin(i * 2.3), 0]}>
						<PizzaBox s={0.75} />
					</group>
				))}
			</group>,
			<group key="pile" position={COIN_DST}>
				<CoinPile level={1} radius={0.38 + 0.25 * sm((f - p.three) / 20)} height={0.2 + 0.2 * sm((f - p.three) / 20)} count={240} coinRadius={0.06} seed={59} />
			</group>,
		);
		[0, 1, 2, 3].forEach((i) =>
			kids.push(<PizzaGuy key={`q${i}`} seed={`db58-q${i}`} p={[1.05 + 0.3 * i, 0, -0.05 + i * 0.6]} facing={Math.PI + 0.5} pose={POSES.stand} />),
		);
		for (const at of [p.c.pizza + 4, p.c.pizza + 13, p.c.pizza + 22, p.c.pizza + 31, p.c.pizza + 40, p.c.pizza + 49]) kids.push(<CoinBurst key={'p' + at} f={f} at={at} src={BELL} dst={COIN_DST} n={8} seed={at} />);
	} else if (shot === 'quit') {
		// he slams his box down and walks off; you stand in the doorway with the tower
		camera = mixCam(cam([0.7, 1.5, 3.3], [0.1, 1.2, -0.5], 44), cam([0.65, 1.48, 3.0], [0.1, 1.2, -0.5], 42), sm(u));
		const go = sm((f - p.quit) / 26);
		kids.push(
			<Hero key="hero" p={HERO_P} facing={0.2} pose={POSES.worried} expression="worried" />,
			<PizzaGuy key="pg" p={[0.78 - 0.1 * go, go > 0 ? 0.0 + PORCH_Y * (1 - go) : PORCH_Y, -0.62 + 1.6 * go]} facing={f < p.quit ? PG_FACING : 0.15} pose={f < p.quit ? pressPose(0.3) : walkPose((f - p.quit) / 14, 1)} expression="angry" box={false} />,
			<group key="dropped" position={[0.5, PORCH_Y, -0.35]} rotation={[0, 0.5, 0]}>
				<PizzaBox s={0.75} />
			</group>,
			<group key="tower" position={[-0.85, PORCH_Y, -0.75]}>
				{Array.from({length: 20}, (_, i) => (
					<group key={i} position={[0.015 * Math.sin(i * 1.7), i * 0.045, 0]} rotation={[0, 0.12 * Math.sin(i * 2.3), 0]}>
						<PizzaBox s={0.75} />
					</group>
				))}
			</group>,
			<group key="pile" position={COIN_DST}>
				<CoinPile level={1} radius={0.63} height={0.4} count={240} coinRadius={0.06} seed={59} />
			</group>,
		);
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
	} else if (shot === 'head') {
		// side view along the wall: the goat headbutts the bell, coins fly, you cheer in the doorway
		camera = mixCam(cam([2.7, 1.4, 1.9], [0.1, 1.05, -0.85], 46), cam([2.5, 1.38, 1.65], [0.1, 1.05, -0.85], 44), sm(u));
		const k = pressK(f, p.c.head + 6, 8);
		lit = k;
		kids.push(
			<Goat key="g" f={f} p={[BELL[0], PORCH_Y, -0.45 - 0.16 * k]} s={1.15} ry={Math.PI} face="smug" tilt={-0.25 * k} />,
			<Hero key="hero" p={HERO_P} facing={0.9} pose={cheerPose(0.7 + 0.3 * k)} expression="happy" />,
			<group key="pile" position={[-0.45, PORCH_Y, -0.3]}>
				<CoinPile level={1} radius={0.5 + 0.55 * sm((f - p.one) / 16)} height={0.3 + 0.55 * sm((f - p.one) / 16)} count={340} coinRadius={0.06} seed={60} />
			</group>,
		);
		for (let at = p.c.head + 6; at < p.c.head + len; at += 8) kids.push(<CoinBurst key={'h' + at} f={f} at={at} src={BELL} dst={[-0.45, PORCH_Y, -0.3]} n={9} seed={at} spread={0.6} />);
	} else if (shot === 'rule') {
		set = 'rule';
		camera = mixCam(cam([0, 1.3, 3.1], [0, 1.3, 0], 44), cam([0, 1.3, 2.8], [0, 1.3, 0], 42), sm(u));
		stage = {sky: '#141018', dim: 0.5, hemi: ['#FFE6C8', '#1A1008', 0.75]};
		kids.push(<Deal key="r" f={f} p={p} />, <pointLight key="l" position={[0.5, 2.0, 1.4]} intensity={2.5} distance={5} decay={1.3} color="#FFF1D6" />);
	} else if (shot === 'reveal') {
		// Chewbert in YOUR doorway on the coins, shades on; the board on the porch; you on the lawn
		camera = mixCam(cam([0.45, 1.35, 3.7], [0.15, 1.0, -0.6], 48), cam([0.42, 1.32, 3.3], [0.15, 1.0, -0.6], 46), sm((f - p.c.reveal) / 36));
		kids.push(
			<group key="pile" position={[DOOR_X, PORCH_Y, -0.75]}>
				<CoinPile level={1} radius={0.55} height={0.36} count={300} coinRadius={0.06} seed={11} />
			</group>,
			<Goat key="g" f={f} p={[DOOR_X, PORCH_Y + 0.3, -0.75]} s={0.95} ry={0.1} face="smug" shades />,
			<group key="board" position={[0.55, PORCH_Y, -0.25]} scale={0.36} rotation={[0, -0.3, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 6) / 8)} />
			</group>,
			<CoinBurst key="rv" f={f} at={p.goat} src={[DOOR_X, 1.0, -0.75]} dst={[DOOR_X, PORCH_Y + 0.3, -0.6]} n={12} seed={5} spread={0.6} />,
		);
	} else {
		// loop: the identical house next door; you walk to the door, a pizza guy walks to the bell, camera lands on frame 0
		const walkLen = Math.max(8, p.last - PRE - p.c.loop - 4);
		const w = sm((f - p.c.loop) / walkLen);
		camera = mixCam(cam([-1.6, 1.55, 3.4], [-0.6, 1.4, -0.9], 48), hookCam(-PRE), sm((f - p.c.loop) / (walkLen + 2)));
		const heroP: Vec3 = [HERO_P[0] - 1.6 * (1 - w), PORCH_Y * Math.min(1, w * 1.6), HERO_P[2] + 0.5 * (1 - w)];
		const pgP: Vec3 = [PG_P[0] + 0.3 * (1 - w), PORCH_Y * Math.min(1, w * 1.6), PG_P[2] + 1.5 * (1 - w)];
		kids.push(
			peek,
			<Hero key="hero" p={heroP} facing={w < 0.85 ? 1.2 * (1 - w) + 0.35 * w : 0.35} pose={w < 0.95 ? walkPose((f - p.c.loop) / 12, 1 - sm((w - 0.75) / 0.2)) : POSES.stand} expression="happy" />,
			<PizzaGuy key="pg" p={pgP} facing={w < 0.8 ? Math.PI + 0.2 : PG_FACING} pose={w < 0.95 ? walkPose((f - p.c.loop) / 12, 1 - sm((w - 0.75) / 0.2)) : POSES.stand} />,
			<group key="pile" position={COIN_DST}>
				<CoinPile level={1} radius={0.3} height={0.14} count={150} coinRadius={0.06} seed={58} />
			</group>,
		);
	}

	camera = handheld(camera, f, 0.25, 58);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={300} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.12, vignette: 0.35, grade: 0.5}} avoid={false}>
			{set === 'house' && <House f={f} lit={lit} />}
			{set === 'deal' && (
				<group>
					<B p={[0, 0.01, -2]} s={[7, 0.04, 7]} c="#1A1210" />
					<B p={[0, 1.6, -5.5]} s={[7, 3.2, 0.2]} c="#24163A" />
				</group>
			)}
			{set === 'rule' && <B p={[0, 1.4, -1.2]} s={[6, 4, 0.1]} c="#2A2030" />}
			{kids}
		</Stage3D>
	);
};
