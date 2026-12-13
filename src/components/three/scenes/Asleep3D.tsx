/**
 * FICTIONAL 3D comedy: Money Mistakes #55 "You Get $1,000,000 Every Time You Fall Asleep." Hand-built close-ups.
 * Bedroom at 3 AM, wide awake on a pile of cash -> Chewbert's deal -> the goat yells, you pass out (Z's, money) ->
 * class: the goat in the next desk yells, face on the desk -> dinner: face in the soup -> your own birthday: face in the
 * cake (the goat wears the party hat) -> phone $0 -> a hoof taps YOUR card: APPROVED, bags everywhere -> Chewbert in a
 * sports car, shades on, your card in his mouth, YOU 0 | GOAT 55 -> back in bed, guarding it, the goat peeks -> (loop)
 * "which is why" -> "you get a million dollars every time you fall asleep. But you can't sleep."
 * Keyed to samples/asleep/timeline.json. New kit: kit/Doze3D.tsx. New sounds: goatyell, snore (tools/sfx/make_sleep_sounds.py).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose, person, type Expression, type Pose} from '../kit/Characters3D';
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
import {SportsCar} from '../kit/Comedy3D';
import {AlarmClock} from '../kit/RoomProps3D';
import {Balloons, BirthdayCake, Classroom, CreditCard, GoatShades, Hoof, PartyHat, Register, SchoolDesk, ShoppingBags, SleepZs, SoupBowl, doze, dozePose} from '../kit/Doze3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'deal', 'catch', 'class', 'dinner', 'party', 'balance', 'shop', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 55;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		million: cueOf(tl, 'hook', 'million'),
		cant: cueOf(tl, 'hook', "can't"),
		goatW: cueOf(tl, 'catch', 'goat'),
		yells: cueOf(tl, 'catch', 'yells'),
		he: cueOf(tl, 'class', 'he'),
		one: cueOf(tl, 'class', 'one'),
		faceD: cueOf(tl, 'dinner', 'face'),
		five: cueOf(tl, 'dinner', 'five'),
		faceP: cueOf(tl, 'party', 'face'),
		twenty: cueOf(tl, 'party', 'twenty'),
		zero: cueOf(tl, 'balance', 'zero'),
		sleepS: cueOf(tl, 'shop', 'sleep'),
		shopping: cueOf(tl, 'shop', 'shopping'),
		goat: cueOf(tl, 'reveal', 'goat'),
		why: cueOf(tl, 'loop', 'why'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));
/** a goat yell: head snaps up and mouth opens for `len` frames */
const yellAt = (f: number, at: number, len = 16) => f >= at && f < at + len;

/** sitting up in bed, legs straight under the duvet */
const BEDSIT: Pose = {...POSES.sit, lLeg: {fwd: 1.5, bend: 0.05}, rLeg: {fwd: 1.5, bend: 0.05}, spine: 0.05};
/** clutching the cash: arms wrapped forward */
const HUG: Pose = {...BEDSIT, lArm: {fwd: 0.9, out: -0.25, bend: 1.5, twist: 0}, rArm: {fwd: 0.9, out: -0.25, bend: 1.5, twist: 0}};

const Hero: React.FC<{p: Vec3; facing?: number; base?: Pose; k?: number; plant?: number; expression?: Expression; wide?: boolean}> = ({p, facing = 0, base = POSES.stand, k = 0, plant = 1, expression = 'deadpan', wide}) => (
	<Actor
		{...HERO}
		m={{position: p, facing, pose: dozePose(base, k, plant)}}
		expression={k > 0.2 ? 'deadpan' : wide ? 'shocked' : expression}
		blink={k > 0.2}
		kit={{face: true, paint: true, detail: true}}
	/>
);

const Goat: React.FC<{f: number; p: Vec3; s?: number; ry?: number; face?: GoatFace; tilt?: number; hat?: boolean; shades?: boolean; card?: boolean}> = ({f, p, s = 1, ry = 0, face = 'smug', tilt = 0, hat, shades, card}) => (
	<group position={p} scale={s} rotation={[0, ry, 0]}>
		<Chewbert frame={f + 36} face={face} chewing={face === 'chew'} headTilt={tilt} hd mouth={card ? <CreditCard /> : undefined} />
		{hat ? <PartyHat p={[0, 0.94, 0.32]} c="#9B5DE5" s={0.9} /> : null}
		{shades ? <GoatShades /> : null}
	</group>
);

const Text: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3; lit?: boolean}> = ({p, w, h, text, bg, fg = '#FFFFFF', r, lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} res={120} />
);

const Room: React.FC<{wall: string; floor: string; w?: number; d?: number; h?: number}> = ({wall, floor, w = 7, d = 7, h = 3.2}) => (
	<group>
		<B p={[0, 0.01, -d / 2 + 1.5]} s={[w, 0.04, d]} c={floor} />
		<B p={[0, h / 2, -d + 1.5]} s={[w, h, 0.2]} c={wall} />
		<B p={[-w / 2, h / 2, -d / 2 + 1.5]} s={[0.2, h, d]} c={wall} />
		<B p={[w / 2, h / 2, -d / 2 + 1.5]} s={[0.2, h, d]} c={wall} />
		<B p={[0, h, -d / 2 + 1.5]} s={[w, 0.1, d]} c="#2A2430" />
	</group>
);

const Phone: React.FC<{f: number; p: P}> = ({f, p}) => {
	const zero = f >= p.zero;
	return (
		<group position={[0, 1.62, 0]}>
			<B p={[0, 0, 0]} s={[0.5, 0.95, 0.05]} c="#111111" />
			<Text p={[0, 0.3, 0.027]} w={0.44} h={0.12} text="GOAT BANK" bg="#0E3B2A" fg="#3DDC84" lit />
			<Text p={[0, 0.05, 0.027]} w={0.44} h={0.2} text={zero ? '$0' : '$26M'} bg={zero ? '#2A0A0E' : '#0E3B2A'} fg={zero ? '#FF3B3B' : '#FFFFFF'} lit />
			<Text p={[0, -0.25, 0.027]} w={0.44} h={0.12} text={zero ? 'TO: GOAT' : 'NAPS'} bg="#16161A" fg={zero ? '#FFD400' : '#BBBBBB'} lit />
			<B p={[0.05, -0.55, 0.05]} s={[0.4, 0.3, 0.12]} c="#E0A878" />
			<B p={[-0.3, -0.2, 0.03]} s={[0.08, 0.4, 0.1]} c="#E0A878" />
		</group>
	);
};

/** a plain chair (seat 0.45) for the dinner table */
const Chair: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0.45, 0]} s={[0.44, 0.05, 0.42]} c="#7A4C2C" />
		<B p={[0, 0.78, -0.2]} s={[0.44, 0.62, 0.05]} c="#7A4C2C" />
		{[-0.19, 0.19].flatMap((x) => [-0.18, 0.18].map((z) => <B key={`${x}${z}`} p={[x, 0.22, z]} s={[0.04, 0.44, 0.04]} c="#5A3820" />))}
	</group>
);

/** a shop behind the register: shelves of coloured boxes */
const Shop: React.FC = () => (
	<group>
		<Room wall="#F2E6D0" floor="#C9C2B4" />
		{[-1.6, 0, 1.6].map((x) =>
			[0.5, 1.1, 1.7, 2.3].map((y, j) => (
				<group key={`${x}${y}`}>
					<B p={[x, y - 0.05, -2.2]} s={[1.4, 0.04, 0.5]} c="#8A6A4A" />
					{[0, 1, 2, 3, 4].map((i) => (
						<B key={i} p={[x - 0.55 + i * 0.27, y + 0.12, -2.2]} s={[0.2, 0.28, 0.3]} c={['#B9A38C', '#C9B79C', '#9FA9A3', '#A89BB0', '#C4A88E', '#A3B4C2'][(i + j * 2 + Math.round(x)) % 6]!} />
					))}
				</group>
			)),
		)}
		<Text p={[0, 2.85, -2.38]} w={2.2} h={0.4} text="SALE  SALE  SALE" bg="#E63946" />
		<pointLight position={[0, 2.8, 0.5]} intensity={2.5} distance={8} decay={1.3} color="#FFF4DE" />
	</group>
);

export const Asleep3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - p.c[shot]);
	const len = Math.max(1, (SHOTS[SHOTS.indexOf(shot) + 1] ? p.c[SHOTS[SHOTS.indexOf(shot) + 1]!] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'bedroom' | 'deal' | 'class' | 'kitchen' | 'living' | 'phone' | 'shop' | 'street' = 'bedroom';
	let mood: 'day' | 'evening' | 'night' = 'night';
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]} = {sky: '#100C1E', dim: 0.6};
	const kids: React.ReactNode[] = [];
	const burst = (center: Vec3, at: number, key: string, n = 12) => f >= at && kids.push(<FlutterBills key={key} center={[center[0], 0, center[2]]} frame={f} at={at} n={n} height={2.3} spread={1.3} seed={'as' + key} />);

	const BED: Vec3 = [-1.0, 0.2, -2.0]; // hero sitting up in bed
	const night = {sky: '#070918', dim: 0.36, hemi: ['#7080D0', '#1A140E', 0.55] as [string, string, number]};

	if (shot === 'hook' || shot === 'loop') {
		set = 'bedroom';
		mood = 'night';
		stage = night;
		// 3 AM, wide awake, the cash on the duvet. The loop pushes back into exactly this frame.
		const hookCam = (ff: number) => mixCam(cam([-0.72, 1.36, -0.5], [-0.95, 1.0, -1.9], 44), cam([-0.6, 1.45, -0.05], [-0.92, 0.98, -1.95], 48), sm((ff + 6) / 90));
		if (shot === 'hook') camera = hookCam(f);
		else camera = mixCam(cam([-0.4, 1.5, 0.1], [-0.7, 1.0, -1.95], 48), hookCam(-PRE), sm((f - (p.last - PRE - 14)) / 14));
		const droop = shot === 'hook' ? Math.max(0, Math.sin(clamp01((f - 40) / 18) * Math.PI)) * 0.35 * (f < p.cant ? 1 : 0) : 0;
		kids.push(
			<Hero key="hero" p={BED} base={shot === 'loop' ? HUG : BEDSIT} k={droop} plant={0} wide />,
			<group key="cash" position={[-0.9, 0.64, -1.35]}>
				<CashPile level={1} width={0.6} depth={0.4} height={0.3} seed={55} />
			</group>,
			<AlarmClock key="clk" p={[-0.45, 1.33, -2.42]} r={[0, 0, 0]} time="03:00" />,
			<pointLight key="moon" position={[0.2, 2.2, -0.6]} color="#9FB4FF" intensity={1.6} distance={5} decay={1.5} />,
		);
		if (shot === 'hook') for (const at of [-10, p.million]) kids.push(<FlutterBills key={'h' + at} center={[-0.75, 0, -2.05]} frame={f} at={at} n={9} height={2.3} spread={0.7} seed={'ash' + at} />);
		if (shot === 'loop') {
			// the goat peeks over the side of the bed, then ducks before the push-in
			const up = sm((f - p.c.loop - 8) / 10) * (1 - sm((f - (p.last - PRE - 16)) / 8));
			kids.push(<Goat key="g" f={f} p={[-0.12, -0.75 + up * 0.85, -1.7]} s={0.95} ry={-0.85} face="smug" />);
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
		set = 'bedroom';
		stage = night;
		// the goat pops up at the bedside and yells; you are out before the yell ends
		const up = sm((f - p.goatW + 4) / 6);
		const k = doze(f, p.yells + 3);
		camera = mixCam(cam([-0.65, 1.5, 0.65], [-0.62, 1.0, -1.6], 46), cam([-0.65, 1.47, 0.45], [-0.62, 1.0, -1.6], 44), sm(u));
		kids.push(
			<Hero key="hero" p={BED} base={BEDSIT} k={k} plant={0.25} wide />,
			<Goat key="g" f={f} p={[-0.4, -0.4 + up * 1.0, -0.95]} s={0.8} ry={-0.25} face={yellAt(f, p.yells) ? 'shout' : 'smug'} tilt={yellAt(f, p.yells) ? -0.25 : 0} />,
			<SleepZs key="z" p={[-1.0, 1.25, -1.85]} frame={f} at={p.yells + 9} />,
			<group key="cash" position={[-1.3, 0.64, -1.4]}>
				<CashPile level={1} width={0.55} depth={0.4} height={0.3} seed={55} />
			</group>,
			<AlarmClock key="clk" p={[-0.45, 1.33, -2.42]} time="03:00" />,
		);
		burst([-0.8, 1.9, -1.6], p.yells + 8, 'c', 12);
	} else if (shot === 'class') {
		set = 'class';
		// front row: you; the next desk: Chewbert on the chair. He yells, you face-plant on the desk.
		camera = mixCam(cam([0.55, 1.5, 2.5], [0.5, 0.92, -0.4], 46), cam([0.5, 1.45, 2.15], [0.5, 0.92, -0.4], 42), sm(u));
		stage = {sky: '#BFE3F2', dim: 0.8, sun: {color: '#FFF4DE', position: [6, 8, 4], intensity: 1.6}, hemi: ['#E0F0FF', '#8A6A4A', 0.85]};
		const k = doze(f, p.he + 4);
		kids.push(
			<SchoolDesk key="d0" p={[0, 0, 0]} />,
			<SchoolDesk key="d1" p={[1.0, 0, 0]} />,
			<Hero key="hero" p={[0, 0, -0.45]} base={POSES.sit} k={k} plant={0.55} />,
			<Goat key="g" f={f} p={[1.0, 0.47, -0.42]} s={0.82} ry={-0.35} face={yellAt(f, p.he) ? 'shout' : 'deadpan'} tilt={yellAt(f, p.he) ? -0.25 : 0} />,
			<SleepZs key="z" p={[0.0, 0.95, 0.0]} frame={f} at={p.he + 12} />,
		);
		[[-1.0, -1.4], [0, -1.4], [1.0, -1.4], [-1.0, -2.8], [0.6, -2.8]].forEach(([x, z], i) => {
			kids.push(<SchoolDesk key={`dd${i}`} p={[x!, 0, z!]} />);
			kids.push(<Actor key={`kid${i}`} {...person(`class55-${i}`)} m={{position: [x!, 0, z! - 0.45], facing: 0, pose: POSES.sit}} expression={f > p.he + 4 ? 'shocked' : 'deadpan'} />);
		});
		burst([0.3, 1.9, -0.2], p.one, 'k', 14);
	} else if (shot === 'dinner') {
		set = 'kitchen';
		mood = 'evening';
		// the goat at the head of the table yells; face first into the soup
		const yellBeat = f < p.faceD - 4;
		camera = yellBeat
			? mixCam(cam([0.75, 1.2, 2.0], [-0.1, 1.1, 0.45], 42), cam([0.65, 1.18, 1.75], [-0.1, 1.1, 0.45], 40), sm((f - p.c.dinner) / Math.max(1, p.faceD - 4 - p.c.dinner)))
			: mixCam(cam([1.75, 1.5, 1.75], [0.45, 0.95, 0.15], 44), cam([1.6, 1.45, 1.5], [0.45, 0.95, 0.15], 40), sm((f - p.faceD + 4) / Math.max(1, p.c.party - p.faceD + 4)));
		stage = {sky: '#2B2F45', dim: 0.62, hemi: ['#FFD8B0', '#3A2A18', 0.8]};
		const k = doze(f, p.faceD - 5);
		kids.push(
			<Chair key="ch" p={[0.6, 0, -0.08]} />,
			<Hero key="hero" p={[0.6, 0, -0.05]} base={POSES.sit} k={k} plant={0.55} />,
			<SoupBowl key="soup" p={[0.6, 0.79, 0.43]} face={f >= p.faceD ? clamp01((f - p.faceD) / 8) * (1 - clamp01((f - p.faceD - 8) / 10)) : 0} />,
			<Chair key="gch" p={[-0.35, 0, 0.6]} />,
			<Goat key="g" f={f} p={[-0.35, 0.47, 0.6]} s={0.85} ry={0.9} face={yellAt(f, p.c.dinner + 2, 14) ? 'shout' : 'smug'} tilt={yellAt(f, p.c.dinner + 2, 14) ? -0.25 : 0} />,
			<SleepZs key="z" p={[0.6, 1.0, 0.35]} frame={f} at={p.faceD + 6} />,
		);
		burst([0.6, 1.9, 0.3], p.five, 'd', 14);
	} else if (shot === 'party') {
		set = 'living';
		mood = 'evening';
		// your own birthday: friends behind you, the goat in a party hat yells, face first into the cake
		camera = mixCam(cam([1.2, 1.65, 3.1], [0.6, 1.15, -0.3], 48), cam([1.1, 1.6, 2.75], [0.6, 1.15, -0.3], 45), sm(u));
		stage = {sky: '#2B2F45', dim: 0.66, hemi: ['#FFD8B0', '#3A2A18', 0.8]};
		const k = doze(f, p.faceP - 5);
		kids.push(
			<B key="tb" p={[0.5, 0.74, 0.45]} s={[1.0, 0.05, 0.62]} c="#F4F1EA" />,
			<B key="tl" p={[0.5, 0.36, 0.45]} s={[0.12, 0.72, 0.12]} c="#8B5A35" />,
			<BirthdayCake key="cake" p={[0.5, 0.77, 0.4]} frame={f} squash={clamp01((f - p.faceP) / 5)} />,
			<Hero key="hero" p={[0.5, 0, -0.2]} k={k} plant={1} />,
			<Goat key="g" f={f} p={[1.25, 0, -0.15]} s={0.9} ry={-0.9} hat face={yellAt(f, p.faceP - 7, 14) ? 'shout' : 'smug'} tilt={yellAt(f, p.faceP - 7, 14) ? -0.25 : 0} />,
			<Actor key="f1" {...person('party55-a')} m={{position: [-0.45, 0, -1.0], facing: 0.25, pose: f > p.faceP ? POSES.shocked : POSES.cheer}} expression={f > p.faceP ? 'shocked' : 'happy'} />,
			<Actor key="f2" {...person('party55-b')} m={{position: [1.45, 0, -1.2], facing: -0.3, pose: f > p.faceP ? POSES.shocked : POSES.cheer}} expression={f > p.faceP ? 'shocked' : 'happy'} />,
			<Balloons key="b1" p={[-1.3, 0, -1.6]} frame={f} />,
			<Balloons key="b2" p={[2.0, 0, -1.4]} frame={f} seed={3} />,
			<Text key="ban" p={[0.15, 2.25, -2.42]} w={1.3} h={0.4} text="BIRTHDAY!" bg="#E63946" />,
			<SleepZs key="z" p={[0.5, 1.15, 0.3]} frame={f} at={p.faceP + 6} />,
		);
		burst([0.5, 1.9, 0.1], p.twenty, 'p', 18);
	} else if (shot === 'balance') {
		set = 'phone';
		camera = mixCam(cam([0, 1.45, 2.4], [0, 1.45, 0], 40), cam([0, 1.47, 2.1], [0, 1.47, 0], 38), sm(u));
		stage = {sky: '#0A0A10', dim: 0.35, hemi: ['#5A5A80', '#101010', 0.6]};
		kids.push(<Phone key="ph" f={f} p={p} />);
	} else if (shot === 'shop') {
		set = 'shop';
		// only a hoof in frame: it taps your card, APPROVED, bags pile up
		const reach = sm((f - p.c.shop) / 12);
		const tap = sm((f - p.sleepS) / 5) * (1 - sm((f - p.sleepS - 8) / 6));
		camera = mixCam(cam([0.0, 1.8, 1.75], [0.0, 1.1, 0.05], 46), cam([0.02, 1.75, 1.55], [0.0, 1.1, 0.05], 44), sm(u));
		stage = {sky: '#F2E6D0', dim: 0.85, hemi: ['#FFFFFF', '#8A7A6A', 0.9]};
		kids.push(
			<Register key="reg" p={[-0.12, 0, 0]} ok={f >= p.sleepS + 6 ? 1 : 0} />,
			<Hoof key="hoof" p={[0.6 - 0.42 * reach, 1.28 - 0.07 * tap, 0.45 - 0.22 * reach]} r={[0.25, -1.1, 0]} />,
			<ShoppingBags key="bags" p={[-0.32, 1.04, 0.08]} n={Math.min(6, 2 + Math.floor(Math.max(0, f - p.sleepS) / 6))} seed={2} />,
		);
	} else {
		// reveal: Chewbert in a sports car, shades on, your card in his mouth, bags everywhere, the board beside him
		set = 'street';
		mood = 'day';
		camera = mixCam(cam([0.55, 1.4, -1.45], [0.0, 1.05, -4.6], 48), cam([0.5, 1.37, -1.75], [0.0, 1.05, -4.6], 45), sm((f - p.c.reveal) / 36));
		stage = {sky: '#9ED3F0', dim: 0.9, sun: {color: '#FFF1D6', position: [5, 9, 7], intensity: 2.2}, hemi: ['#CDE8FF', '#7A7A6A', 0.9]};
		kids.push(
			<group key="car" position={[-1.5, 0.14, -6.8]} rotation={[0, 0.35, 0]}>
				<SportsCar scale={0.6} />
			</group>,
			<group key="pile" position={[0.4, 0.14, -4.3]}>
				<CashPile level={1} width={1.1} depth={0.8} height={0.3} seed={11} />
			</group>,
			<Goat key="g" f={f} p={[0.4, 0.42, -4.3]} s={1.0} ry={0.2} face="smug" shades card />,
			<ShoppingBags key="bg1" p={[-0.8, 0.14, -3.9]} n={5} seed={7} r={0.4} />,
			<ShoppingBags key="bg2" p={[1.2, 0.14, -3.9]} n={4} seed={9} r={-0.3} />,
			<group key="board" position={[-0.55, 0.14, -5.6]} scale={0.5} rotation={[0, 0.2, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 4) / 10)} />
			</group>,
		);
	}

	camera = handheld(camera, f, 0.3, 55);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={300} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.14, vignette: 0.45, grade: 0.5}} avoid={false}>
			{set === 'bedroom' && <RoomSet kind="bedroom" mood={mood} frame={f} />}
			{set === 'kitchen' && <RoomSet kind="kitchen" mood={mood} frame={f} />}
			{set === 'living' && <RoomSet kind="living" mood={mood} frame={f} dressed />}
			{set === 'street' && <RoomSet kind="street" mood={mood} frame={f} clear />}
			{set === 'class' && <Classroom />}
			{set === 'shop' && <Shop />}
			{set === 'deal' && <Room wall="#24163A" floor="#1A1210" />}
			{kids}
		</Stage3D>
	);
};
