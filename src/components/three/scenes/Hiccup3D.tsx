/**
 * FICTIONAL 3D comedy: Money Mistakes #53 "You Get $50,000 Every Time You Hiccup." Hand-built close-ups (Yawn/Breath style).
 * Living room close-up (hiccup + money) -> Chewbert's deal -> lights go out -> horror movie (TV's point of view) ->
 * haunted hallway (sheet ghost) -> eyes under the bed -> phone $0 -> replays: the goat was the TV face, under the sheet
 * and under the bed -> goat on the money with the YOU 0 | GOAT 53 board -> goat rises behind you -> (loop) you hiccup.
 * First Short on the merged look overhaul: dressed living room, acting face on the hero, Chewbert HD.
 * Keyed to samples/hiccup/timeline.json.
 */
import React from 'react';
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
import {FlutterBills} from '../kit/Moves3D';
import {POLISH} from '../kit/Style3D';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {CashPile} from '../kit/Money3D';
import {TvGlow} from '../kit/Look3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'deal', 'catch', 'movie', 'house', 'bed', 'balance', 'first', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 53;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		hookHic: cueOf(tl, 'hook', 'hiccup'),
		never: cueOf(tl, 'hook', 'never'),
		scared: cueOf(tl, 'catch', 'scared'),
		jump: cueOf(tl, 'movie', 'jump'),
		fifty: cueOf(tl, 'movie', 'fifty'),
		haunted: cueOf(tl, 'house', 'haunted'),
		two: cueOf(tl, 'house', 'two'),
		something: cueOf(tl, 'bed', 'something'),
		ten: cueOf(tl, 'bed', 'ten'),
		zero: cueOf(tl, 'balance', 'zero'),
		scaredW: cueOf(tl, 'first', 'scared'),
		goat: cueOf(tl, 'reveal', 'goat'),
		behind: cueOf(tl, 'loop', 'behind'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

/** a hiccup: a quick jolt up (3 frames) and a settle (7 frames). Eased both ways, never a one-frame pop. */
export const hic = (f: number, at: number) => {
	const u = f - at;
	if (u <= 0 || u >= 10) return 0;
	return u < 3 ? ease.out(u / 3) : 1 - ease.inOut((u - 3) / 7);
};
/** a scare: snaps in over 4 frames, holds, eases out */
const scare = (f: number, at: number, hold = 24) => {
	const u = f - at;
	if (u <= 0) return 0;
	return u < 6 ? ease.inOut(u / 6) : u < 6 + hold ? 1 : 1 - ease.inOut(Math.min(1, (u - 6 - hold) / 12));
};

const HIC_POSE: Pose = {...POSES.shocked, spine: 0.14, head: {turn: 0, tilt: 0.12}};

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/** the hero: hiccup jolt on top of a base pose, scare mixed in */
const Hero: React.FC<{p: Vec3; facing?: number; base?: Pose; h: number; s?: number; expression?: Expression}> = ({p, facing = 0, base = POSES.stand, h, s = 0, expression = 'deadpan'}) => {
	const pose = mixPose(mixPose(base, POSES.panic, s * 0.85), HIC_POSE, h * 0.6);
	return (
		<Actor
			{...HERO}
			m={{position: [p[0], p[1] + 0.05 * h, p[2]], facing, pose}}
			expression={s > 0.3 ? 'shocked' : h > 0.3 ? 'shocked' : expression}
			talk={h * 0.6}
			blink={h > 0.5}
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

/** the sheet ghost: a white sheet with two eye holes. `lift` raises the sheet off whoever is under it. */
const Ghost: React.FC<{p: Vec3; lift?: number}> = ({p, lift = 0}) => (
	<group position={[p[0], p[1] + lift * 1.6, p[2]]}>
		<mesh position={[0, 0.62, 0]}>
			<cylinderGeometry args={[0.3, 0.55, 1.25, 9]} />
			<meshStandardMaterial color="#F2EFE8" roughness={0.9} flatShading />
		</mesh>
		<mesh position={[0, 1.3, 0]}>
			<sphereGeometry args={[0.34, 9, 7]} />
			<meshStandardMaterial color="#F2EFE8" roughness={0.9} flatShading />
		</mesh>
		{[-0.12, 0.12].map((x) => (
			<mesh key={x} position={[x, 1.34, 0.3]} scale={[1, 1.4, 0.5]}>
				<sphereGeometry args={[0.06, 8, 6]} />
				<meshBasicMaterial color="#111111" />
			</mesh>
		))}
	</group>
);

/** dark haunted hallway */
const Hallway: React.FC = () => (
	<group>
		<Room wall="#2E2638" floor="#3A2A22" w={3.2} d={10} />
		<B p={[0, 0.045, -3]} s={[1.2, 0.02, 8]} c="#6A1E24" />
		{[-1, -4, -7].map((z) => (
			<group key={z}>
				<B p={[-1.48, 1.7, z]} s={[0.04, 0.7, 0.55]} c="#4A3A2A" />
				<B p={[-1.46, 1.7, z]} s={[0.03, 0.55, 0.42]} c="#5A6A5A" />
				<B p={[1.48, 1.0, z - 1.5]} s={[0.06, 2.0, 0.9]} c="#1A1418" />
			</group>
		))}
		<Text p={[0, 1.9, -8.38]} w={1.2} h={0.4} text="GET OUT" bg="#1A1418" fg="#C0392B" />
		<pointLight position={[0, 2.6, -2]} color="#8FA8FF" intensity={3} distance={7} decay={1.6} />
	</group>
);

/** night bedroom with a bed you can see under */
const Bedroom: React.FC = () => (
	<group>
		<Room wall="#2B2A4A" floor="#5A3E28" />
		{/* bed on legs: a dark gap underneath */}
		<B p={[0, 0.52, -1.2]} s={[1.7, 0.18, 2.1]} c="#2E5FB8" />
		<B p={[0, 0.66, -1.2]} s={[1.6, 0.12, 2.0]} c="#F4F1EA" />
		<B p={[0, 0.9, -2.25]} s={[1.7, 0.9, 0.12]} c="#4A2E1A" />
		{[-0.78, 0.78].map((x) => [-0.22, -2.18].map((z) => <B key={x + ':' + z} p={[x, 0.22, z]} s={[0.08, 0.44, 0.08]} c="#4A2E1A" />))}
		<B p={[0, 0.045, -1.2]} s={[1.6, 0.02, 2.0]} c="#141018" />
		<B p={[1.3, 0.3, -2.1]} s={[0.5, 0.6, 0.45]} c="#5A3A22" />
		<B p={[1.3, 0.8, -2.1]} s={[0.16, 0.4, 0.16]} c="#E8D080" />
		<B p={[-1.6, 1.8, -5.38]} s={[1.3, 1.1, 0.04]} c="#141A3A" />
		<pointLight position={[1.3, 1.1, -1.9]} color="#FFB35C" intensity={2.2} distance={4} decay={1.8} />
	</group>
);

/** two glowing goat eyes in the dark (sideways pupils) */
const Eyes: React.FC<{p: Vec3; k: number}> = ({p, k}) => (
	<group position={p} scale={[1, Math.max(0.05, k), 1]}>
		{[-0.09, 0.09].map((x) => (
			<group key={x} position={[x, 0, 0]}>
				<mesh>
					<sphereGeometry args={[0.05, 10, 8]} />
					<meshBasicMaterial color="#FFD43A" />
				</mesh>
				<mesh position={[0, 0, 0.045]} scale={[1, 0.3, 0.3]}>
					<boxGeometry args={[0.07, 0.04, 0.02]} />
					<meshBasicMaterial color="#111111" />
				</mesh>
			</group>
		))}
		<pointLight position={[0, 0, 0.15]} color="#FFD43A" intensity={0.6 * k} distance={0.8} decay={2} />
	</group>
);

/** the phone in your hand, filling the frame: the banking app */
const Phone: React.FC<{f: number; p: P}> = ({f, p}) => {
	const zero = f >= p.zero;
	return (
		<group position={[0, 1.4, 0]}>
			<B p={[0, 0, 0]} s={[0.5, 0.95, 0.05]} c="#111111" />
			<Text p={[0, 0.3, 0.027]} w={0.44} h={0.12} text="GOAT BANK" bg="#0E3B2A" fg="#3DDC84" lit />
			<Text p={[0, 0.05, 0.027]} w={0.44} h={0.2} text={zero ? '$0' : '$12M'} bg={zero ? '#2A0A0E' : '#0E3B2A'} fg={zero ? '#FF3B3B' : '#FFFFFF'} lit />
			<Text p={[0, -0.25, 0.027]} w={0.44} h={0.12} text={zero ? 'TO: GOAT' : 'HICCUPS'} bg="#16161A" fg={zero ? '#FFD400' : '#BBBBBB'} lit />
			<B p={[0.05, -0.55, 0.05]} s={[0.4, 0.3, 0.12]} c="#E0A878" />
			<B p={[-0.3, -0.2, 0.03]} s={[0.08, 0.4, 0.1]} c="#E0A878" />
		</group>
	);
};

/** the TV seen from the sofa, Chewbert's face filling the screen */
const GoatTv: React.FC<{f: number}> = ({f}) => (
	<group>
		<Room wall="#1E2236" floor="#3A2A22" />
		<B p={[0, 0.25, -2.0]} s={[2.2, 0.5, 0.5]} c="#3A2A1E" />
		{/* TV frame: a hole the goat pokes through */}
		<B p={[0, 1.9, -2.05]} s={[2.0, 0.1, 0.12]} c="#0A0A0C" />
		<B p={[0, 0.6, -2.05]} s={[2.0, 0.1, 0.12]} c="#0A0A0C" />
		<B p={[-0.95, 1.25, -2.05]} s={[0.1, 1.4, 0.12]} c="#0A0A0C" />
		<B p={[0.95, 1.25, -2.05]} s={[0.1, 1.4, 0.12]} c="#0A0A0C" />
		<B p={[0, 1.25, -2.4]} s={[1.9, 1.3, 0.05]} c="#2A3A6A" />
		<Goat f={f} p={[0, 0.25, -2.25]} s={1.05} face="shout" />
		<TvGlow position={[0.6, 1.6, -1.0]} frame={f} intensity={1.6} />
	</group>
);

export const Hiccup3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - p.c[shot]);
	const len = Math.max(1, (SHOTS[SHOTS.indexOf(shot) + 1] ? p.c[SHOTS[SHOTS.indexOf(shot) + 1]!] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'living' | 'deal' | 'hall' | 'bed' | 'phone' | 'money' | 'tv' | 'none' = 'living';
	let mood: 'evening' | 'night' = 'evening';
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]} = {sky: '#100C1E', dim: 0.6};
	const kids: React.ReactNode[] = [];

	/* every hiccup, in one place */
	const H = [-8, p.hookHic, p.scared + 6, p.fifty - 4, p.two - 4, p.ten - 4];
	const h = Math.max(...H.map((at) => hic(f, at)));
	// money floats down on every hiccup (slow, rocking bills: no fast spin that reads as flicker)
	const burst = (center: Vec3, at: number, key: string, n = 14) => f >= at && kids.push(<FlutterBills key={key} center={[center[0], 0, center[2]]} frame={f} at={at} n={n} height={2.3} spread={1.4} seed={'hc' + key} />);

	const HS: Vec3 = [0.5, 0, -0.2]; // hero spot in the living room

	if (shot === 'hook' || shot === 'loop') {
		set = 'living';
		// frame 0: face close-up, mid-hiccup, money flying. The loop pushes back into exactly this.
		const hookCam = (ff: number) => mixCam(cam([0.62, 1.64, 0.95], [0.5, 1.58, -0.2], 32), cam([0.85, 1.55, 1.7], [0.45, 1.4, -0.2], 42), sm((ff + 6) / 110));
		if (shot === 'hook') camera = hookCam(f);
		else camera = mixCam(cam([0.85, 1.55, 1.75], [0.5, 1.5, -0.2], 40), hookCam(-PRE), sm((f - p.c.loop) / Math.max(1, p.last - PRE - p.c.loop)));
		stage = {sky: '#141022', dim: 0.62, hemi: ['#B8A8E8', '#3A2A18', 0.75]};
		kids.push(<Hero key="hero" p={HS} h={h} s={shot === 'loop' ? scare(f, p.behind + 4, 40) * 0.6 : 0} />);
		kids.push(
			<group key="cash" position={[-0.35, 0, -1.0]}>
				<CashPile level={1} width={0.8} depth={0.5} height={0.55} seed={53} />
			</group>,
		);
		if (shot === 'hook') for (const at of [-8, p.hookHic]) burst([0.4, 1.9, -1.0], at, 'h' + at, 10);
		if (shot === 'loop') {
			// Chewbert rises behind your shoulder, then ducks away before the cut
			const up = sm((f - p.c.loop) / 8) * (1 - sm((f - (p.last - PRE - 9)) / 8));
			kids.push(<Goat key="g" f={f} p={[-0.02, -1.3 + up * 2.35, -0.7]} s={1.0} ry={0.3} face={f > p.behind ? 'shout' : 'smug'} />);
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
		// the lights cut out; you jump; you hiccup
		const dark = sm((f - p.scared + 2) / 6);
		camera = mixCam(cam([0.9, 1.6, 1.9], [0.5, 1.45, -0.2], 40), cam([0.8, 1.6, 1.55], [0.5, 1.5, -0.2], 36), sm(u));
		stage = {sky: '#141022', dim: 0.62 - 0.34 * dark, hemi: ['#B8A8E8', '#3A2A18', 0.75 - 0.4 * dark]};
		kids.push(<Hero key="hero" p={HS} h={h} s={scare(f, p.scared, 20)} />);
		burst([0.4, 1.9, -1.0], p.scared + 6, 'c', 10);
	} else if (shot === 'movie') {
		set = 'living';
		mood = 'night';
		// the TV's point of view: you on the sofa, lit blue, the jump scare hits
		const s = scare(f, p.jump + 2, 26);
		camera = mixCam(cam([1.9, 1.2, -1.45], [-0.6, 1.0, -1.7], 42), cam([1.55, 1.18, -1.5], [-0.6, 1.02, -1.7], 38), sm(u));
		stage = {sky: '#0A0C18', dim: 0.3, hemi: ['#5A6AB8', '#140E0A', 0.45]};
		kids.push(
			<Hero key="hero" p={[-0.6, 0, -1.7]} facing={Math.PI / 2} base={POSES.sit} h={h} s={s} />,
			<TvGlow key="tv" position={[1.4, 1.0, -1.6]} frame={f} intensity={4 + 5 * s} />,
		);
		burst([-0.5, 1.5, -1.7], p.fifty - 4, 'm');
	} else if (shot === 'house') {
		set = 'hall';
		// creeping down the hall; the sheet ghost slides out of a doorway
		const out = sm((f - p.haunted) / 5);
		const s = scare(f, p.haunted + 2, 30);
		camera = mixCam(cam([0.35, 1.55, 1.4], [0.1, 1.35, -1.5], 42), cam([0.3, 1.5, 0.9], [0.2, 1.35, -1.5], 38), sm(u));
		stage = {sky: '#08060C', dim: 0.32, hemi: ['#5A5A9A', '#140E0A', 0.5]};
		kids.push(
			<Hero key="hero" p={[-0.15, 0, -0.6]} facing={0.35 * s} h={h} s={s} />,
			<Ghost key="gh" p={[1.6 - 1.0 * out, 0, -2.0]} />,
		);
		burst([0.1, 1.9, -1.6], p.two - 4, 'hs', 10);
	} else if (shot === 'bed') {
		set = 'bed';
		// floor level: your feet hang off the bed, two eyes open in the dark underneath
		const eyes = sm((f - p.something - 2) / 6);
		camera = mixCam(cam([0.15, 0.32, 1.3], [0, 0.22, -1.2], 46), cam([0.1, 0.3, 0.75], [0, 0.2, -1.2], 40), sm(u));
		stage = {sky: '#06060C', dim: 0.26, hemi: ['#4A4A8A', '#100A08', 0.45]};
		kids.push(
			<Eyes key="eyes" p={[0.05, 0.22, -1.15]} k={eyes} />,
		);
		burst([0, 1.0, -0.4], p.ten - 4, 'b');
	} else if (shot === 'balance') {
		set = 'phone';
		camera = mixCam(cam([0, 1.45, 2.4], [0, 1.45, 0], 40), cam([0, 1.47, 2.1], [0, 1.47, 0], 38), sm(u));
		stage = {sky: '#0A0A10', dim: 0.35, hemi: ['#5A5A80', '#101010', 0.6]};
		kids.push(<Phone key="ph" f={f} p={p} />);
	} else if (shot === 'first') {
		// replays, lights on: the TV face was the goat, the ghost was the goat, under the bed was the goat
		const third = Math.min(2, Math.floor((local / len) * 3));
		const r = ((local / len) * 3) % 1;
		if (third === 0) {
			set = 'tv';
			camera = mixCam(cam([0, 1.3, 0.9], [0, 1.2, -2.1], 40), cam([0, 1.28, 0.45], [0, 1.2, -2.1], 36), sm(r));
			stage = {sky: '#0A0C18', dim: 0.5, hemi: ['#8A9AE8', '#140E0A', 0.7]};
			kids.push(<GoatTv key="gt" f={f} />);
		} else if (third === 1) {
			set = 'hall';
			camera = mixCam(cam([0.45, 1.2, -0.3], [0.6, 0.95, -2.0], 40), cam([0.5, 1.15, -0.65], [0.6, 0.95, -2.0], 36), sm(r));
			stage = {sky: '#100C18', dim: 0.55, hemi: ['#9A9ADA', '#140E0A', 0.8]};
			kids.push(<Ghost key="gh" p={[0.6, 0, -2.0]} lift={sm(r * 1.6)} />, <Goat key="g" f={f} p={[0.6, 0, -2.1]} s={1.0} face="shout" />);
		} else {
			set = 'bed';
			camera = mixCam(cam([0.1, 0.3, 0.6], [0, 0.22, -1.2], 40), cam([0.05, 0.28, 0.25], [0, 0.2, -1.2], 36), sm(r));
			stage = {sky: '#0C0C16', dim: 0.5, hemi: ['#8A8ACA', '#100A08', 0.8]};
			kids.push(<Goat key="g" f={f} p={[0.0, 0.0, -1.25]} s={0.42} face="smug" />);
		}
	} else {
		// reveal: Chewbert lying on your money, the board behind him
		set = 'money';
		camera = mixCam(cam([0.45, 1.45, 3.0], [0.3, 1.1, 0], 42), cam([0.4, 1.4, 2.5], [0.3, 1.1, 0], 38), sm((f - p.c.reveal) / 40));
		stage = {sky: '#2A1440', dim: 0.55, sun: {color: '#FFC870', position: [4, 8, 6], intensity: 2.0}, hemi: ['#B07AD8', '#3A2A10', 0.8]};
		kids.push(
			<group key="pile">
				<CashPile level={1} width={1.8} depth={1.2} height={0.45} seed={7} />
			</group>,
			<group key="board" position={[0.7, 0, -1.5]} scale={0.5} rotation={[0, -0.15, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 4) / 10)} />
			</group>,
			<Goat key="g" f={f} p={[0, 0.42, 0]} s={1.15} face="smug" />,
			<pointLight key="gl" position={[0, 2.2, 1.5]} color="#FFE2A8" intensity={8} distance={6} decay={1.5} />,
			<Room key="rm" wall="#3A2458" floor="#2A1C14" />,
		);
	}

	camera = handheld(camera, f, 0.35, 53);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={300} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.14, vignette: 0.45, grade: 0.5}} avoid={false}>
			{set === 'living' && <RoomSet kind="living" mood={mood} frame={f} dressed />}
			{set === 'hall' && <Hallway />}
			{set === 'bed' && <Bedroom />}
			{set === 'deal' && <Room wall="#24163A" floor="#1A1210" />}
			{kids}
		</Stage3D>
	);
};
