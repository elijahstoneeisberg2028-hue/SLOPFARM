/**
 * FICTIONAL 3D comedy: Money Mistakes "You Went Back to 2010 to Buy Bitcoin. You Forgot 2010 Money." Made-up characters
 * only (you, a cashier, an officer, Chewbert); unbranded. Keyed to samples/tap-2010/timeline.json. Calm pacing, few
 * sound effects, voice 1.2x. Reuses kit props (RoomShell, ShopShelf, ShopCounter, Sign, Puff, Chewbert). Frame 0 = you
 * tapping your phone on a 2010 register; the last frame is the same tap with your watch.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, person, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, ShopShelf, tm, speckTex, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {ShopCounter, Stick} from '../kit/Tattoo3D';
import {Puff} from '../kit/Retro3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'stare', 'card', 'cash', 'fake', 'jail', 'genius', 'eats', 'today', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));

const YOU: Vec3 = [-0.45, 0, -1.6];
const YOUF = 0.75;
const HAND: Vec3 = [YOU[0] + Math.sin(YOUF) * 0.42, 1.12, YOU[2] + Math.cos(YOUF) * 0.42];
const FACE: Vec3 = [-0.42, 1.6, -1.55];
const COUNTER: Vec3 = [0.75, 0, -2.0];
const REG: Vec3 = [0.3, 0.96, -1.9];
const CASHIER: Vec3 = [0.62, 0, -2.6];
const CHEW: Vec3 = [0.65, 0.8, -2.1];
const CHEWF = -0.55;
const MOUTH: Vec3 = [CHEW[0] + Math.sin(CHEWF) * 0.5, CHEW[1] + 0.79, CHEW[2] + Math.cos(CHEWF) * 0.5];

const START = cam([-0.15, 1.5, 1.1], [-0.08, 1.25, -1.8], 50);
const WIDE = cam([-0.15, 1.5, 1.5], [-0.08, 1.2, -1.8], 50);
const ON_CASHIER = (d = 1.6): Cam => cam([0.2, 1.6, CASHIER[2] + d + 0.6], [0.5, 1.4, CASHIER[2]], 42);
const ON_CHEW = (d = 1.1): Cam => cam([CHEW[0] - 0.6, 1.75, CHEW[2] + d + 0.9], [CHEW[0] - 0.1, 1.5, CHEW[2]], 44);
const ON_FACE = (d = 0.8): Cam => cam([FACE[0] + 0.12, FACE[1] + 0.02, FACE[2] + d], [FACE[0], FACE[1] - 0.02, FACE[2]], 38);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.1, 1.5, 0.8], [-0.05, 1.25, -1.8], 48)],
	stare: [ON_CASHIER(2.0), ON_CASHIER(1.6)],
	card: [WIDE, START],
	cash: [START, WIDE],
	fake: [ON_CASHIER(1.5), cam([-0.3, 1.5, 1.9], [-0.25, 1.2, -1.8], 52)],
	jail: [cam([0.1, 1.5, 1.6], [0.15, 1.25, -1.9], 50), cam([0.1, 1.55, 1.2], [0.15, 1.3, -1.9], 50)],
	genius: [cam([0.1, 1.55, 1.2], [0.15, 1.3, -1.9], 50), ON_FACE(1.5)],
	eats: [ON_CHEW(1.4), ON_CHEW(1.1)],
	today: [ON_CHEW(1.2), ON_CHEW(0.85)],
	loop: [WIDE, START],
};

const Phone: React.FC = () => (
	<group>
		<B p={[0, 0, 0]} s={[0.085, 0.16, 0.012]} c="#15171C" />
		<B p={[0, 0, 0.0065]} s={[0.075, 0.145, 0.001]} c="#2A4A8E" />
		<Sign p={[0, 0, 0.0075]} w={0.07} h={0.06} text="PAY" lit opts={{fg: '#3DDC84', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
	</group>
);
const Watch: React.FC = () => (
	<group>
		<B p={[0, 0, 0]} s={[0.04, 0.2, 0.01]} c="#15171C" />
		<B p={[0, 0, 0.008]} s={[0.075, 0.08, 0.014]} c="#2A4A8E" />
		<Sign p={[0, 0, 0.016]} w={0.065} h={0.05} text="PAY" lit opts={{fg: '#3DDC84', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
	</group>
);
const Bill: React.FC<{text: string; s?: number}> = ({text, s = 1}) => (
	<group scale={s}>
		<B p={[0, 0, 0]} s={[0.24, 0.11, 0.006]} c="#7BC47F" />
		<Sign p={[0, 0, 0.004]} w={0.2} h={0.08} text={text} lit opts={{fg: '#0B3D1A', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
		<Sign p={[0, 0, -0.004]} r={[0, Math.PI, 0]} w={0.2} h={0.08} text={text} lit opts={{fg: '#0B3D1A', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
	</group>
);
const Card: React.FC = () => (
	<group>
		<B p={[0, 0, 0]} s={[0.15, 0.095, 0.006]} c="#C8102E" />
		<B p={[-0.035, 0.01, 0.004]} s={[0.03, 0.024, 0.002]} c="#FFD400" />
	</group>
);
/** A sign that pops in over the till. */
const Pop: React.FC<{t: number; lines: string[]; bg?: string; fg?: string; p: Vec3; w?: number}> = ({t, lines, bg = '#FF3B3B', fg = '#FFFFFF', p, w = 0.9}) =>
	t > 0 ? (
		<group position={p} scale={0.62 * ease.out(t)}>
			<B p={[0, 0, 0]} s={[w, 0.16 * lines.length + 0.1, 0.02]} c={bg} />
			{lines.map((l, i) => (
				<Sign key={i} p={[0, (lines.length - 1) * 0.08 - i * 0.16, 0.012]} w={w - 0.08} h={0.13} text={l} lit opts={{fg, bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			))}
		</group>
	) : null;

const CLERK = {...person('clerk2010'), outfit: 'worker' as const};
const COP = {...person('officer7'), outfit: 'generic' as const, top: '#1E3A8A', legs: '#15203A', hair: 'cap' as const};

export const Tap2010_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const endStart = last - PRE;
	const ending = frame >= endStart;
	/* tap clock: frame 0 is PRE in; the ending restarts it so the last frame is frame 0 */
	const bt = ending ? frame - endStart : shot === 'hook' ? frame + PRE : -1;
	const inJail = shot === 'jail' || shot === 'genius' || shot === 'eats' || shot === 'today';

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[shot];
		const kc = shot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : shot === 'hook' ? sm((frame - 12) / Math.max(1, cues.stare - 12)) : shot === 'genius' ? sm((frame - at('genius', 'Genius') + 4) / 12) : shot === 'fake' ? sm((frame - at('fake', 'arrested') + 6) / 10) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const kicks = [at('stare', '2010'), at('card', 'bank'), at('cash', 'future'), at('fake', 'arrested'), at('eats', 'dollar'), at('today', 'million')];
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const geniusPush = shot === 'genius' ? sm((frame - at('genius', 'Genius') + 2) / 10) : 0;
	const camera = {position: c.p, target: c.t, fov: c.fov - 5 * punch - 5 * geniusPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	/* trade + eating beats */
	const traded = (shot === 'genius' && frame >= at('genius', 'phone')) || shot === 'eats' || shot === 'today';
	const phoneEaten = (shot === 'eats' && frame >= at('eats', 'phone')) || shot === 'today';
	const dollarAt = at('eats', 'dollar');
	const dollarFly = shot === 'eats' ? span(frame, dollarAt - 4, 7) : shot === 'today' ? 1 : 0;

	/* you */
	const tapPose = mixPose(POSES.give, POSES.holdMoney, 0.25);
	let pose: Pose = tapPose;
	let expr: Expression = 'happy';
	let hand: React.ReactNode = <Phone />;
	if (shot === 'stare') {
		expr = frame >= at('stare', '2010') ? 'worried' : 'happy';
	}
	if (shot === 'card') {
		hand = <Card />;
		expr = frame >= at('card', 'bank') ? 'shocked' : 'happy';
	}
	if (shot === 'cash') {
		hand = <Bill text="2026" />;
		expr = frame >= at('cash', 'future') ? 'worried' : 'happy';
	}
	if (shot === 'fake') {
		hand = <Bill text="2026" />;
		const arrested = frame >= at('fake', 'arrested') - 3;
		pose = arrested ? POSES.panic : tapPose;
		expr = arrested ? 'shocked' : 'worried';
	}
	if (shot === 'jail') {
		pose = POSES.worried;
		expr = 'worried';
		hand = <Phone />;
	}
	if (shot === 'genius') {
		pose = frame >= at('genius', 'Genius') - 4 ? POSES.smug : tapPose;
		expr = frame >= at('genius', 'Genius') - 4 ? 'smug' : 'happy';
		hand = traded ? <Bill text="$1" /> : <Phone />;
	}
	if (shot === 'eats') {
		const gone = frame >= dollarAt - 4;
		pose = gone ? POSES.shocked : POSES.holdMoney;
		expr = phoneEaten ? 'shocked' : 'smug';
		hand = gone ? undefined : <Bill text="$1" />;
	}
	if (shot === 'today') {
		pose = POSES.worried;
		expr = 'worried';
		hand = undefined;
	}
	if (shot === 'loop') hand = <Watch />;
	const youF = inJail ? 0.55 : YOUF;

	/* Chewbert's mouth */
	let mouth: React.ReactNode;
	if (shot === 'jail' || (shot === 'genius' && !traded)) mouth = <group position={[0, -0.07, 0.09]} rotation={[0.2, 0, 0]}><Bill text="$1" /></group>;
	else if (traded && !phoneEaten) mouth = <group position={[0, -0.03, 0.13]} rotation={[0.4, 0, 0.3]}><Phone /></group>;
	else if (dollarFly >= 1 && shot === 'eats') mouth = <group position={[0, -0.07, 0.09]} rotation={[0.2, 0, 0]}><Bill text="$1" s={Math.max(0.3, 1 - (frame - dollarAt) / 14)} /></group>;

	const ring = bt >= 0 ? (bt % 18) / 18 : -1;

	const shop = (
		<group>
			<RoomShell w={5.6} d={5} h={3.0} floor={tm('t10floor', tileTex('#D9CDB8', '#C4B79F', '#AFA189', 8, 6))} wall={tm('t10wall', speckTex('#F3EAD6', 0.04))} lower={tm('t10low', speckTex('#C8642E', 0.04))} trim="#FFFFFF" />
			<ShopShelf p={[-1.5, 0, -2.35]} len={2.0} seed="t10" />
			{/* price board + calendar */}
			<B p={[0.0, 1.82, -2.46]} s={[0.95, 0.5, 0.04]} c="#15171C" />
			<Sign p={[0.0, 1.93, -2.43]} w={0.85} h={0.16} text="BITCOIN" lit opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			<Sign p={[0.0, 1.72, -2.43]} w={0.85} h={0.22} text="8¢" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			<B p={[1.75, 1.75, -2.46]} s={[0.6, 0.7, 0.04]} c="#FFFDF2" />
			<B p={[1.75, 2.02, -2.43]} s={[0.6, 0.16, 0.02]} c="#C8102E" />
			<Sign p={[1.75, 1.7, -2.43]} w={0.54} h={0.34} text="2010" lit opts={{fg: '#1E2430', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			<ShopCounter p={COUNTER} />
			{/* chunky old till */}
			<group position={REG} rotation={[0, -0.5, 0]}>
				<B p={[0, 0.1, 0]} s={[0.42, 0.2, 0.36]} c="#D8D2C4" />
				<B p={[0, 0.27, -0.08]} s={[0.36, 0.2, 0.16]} c="#C9C2B2" />
				<B p={[0, 0.28, 0.005]} s={[0.28, 0.12, 0.01]} c="#12301C" />
				<Sign p={[0, 0.28, 0.012]} w={0.26} h={0.09} text={shot === 'hook' || shot === 'loop' ? '$0.08' : 'ERROR'} lit opts={{fg: '#7CF29A', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
				{[0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => <B key={`${i}${j}`} p={[-0.12 + j * 0.08, 0.205, 0.05 + i * 0.045]} s={[0.05, 0.02, 0.03]} c="#F4F1EA" />))}
			</group>
			{ring >= 0 ? (
				<mesh position={[REG[0] - 0.22, 1.2, REG[2] + 0.22]} rotation={[0, YOUF, 0]} scale={0.4 + 1.4 * ring}>
					<torusGeometry args={[0.12, 0.012, 8, 24]} />
					<meshBasicMaterial color="#3DDC84" transparent opacity={0.9 * (1 - ring)} />
				</mesh>
			) : null}
			<Pop t={shot === 'card' ? span(frame, at('card', 'bank') - 2, 5) : 0} lines={['BANK', 'NOT FOUND']} p={[0.1, 1.62, -1.75]} />
			<Pop t={shot === 'cash' ? span(frame, at('cash', 'future') - 2, 5) : 0} lines={['PRINTED', '2026?']} bg="#FFD400" fg="#111111" p={[0.1, 1.62, -1.75]} />
			<Pop t={shot === 'fake' && frame < at('fake', 'arrested') - 4 ? span(frame, at('fake', 'fake') - 2, 5) : 0} lines={['FAKE!']} p={[0.1, 1.62, -1.75]} w={0.7} />
			<Character {...CLERK} position={CASHIER} facing={-0.5} pose={shot === 'fake' ? POSES.point : shot === 'stare' || shot === 'card' || shot === 'cash' ? POSES.stand : POSES.stand} expression={shot === 'fake' ? 'angry' : shot === 'hook' || shot === 'loop' ? 'neutral' : 'worried'} blink={blink} />
			{shot === 'fake' && frame >= at('fake', 'arrested') - 8 ? (
				<Character {...COP} position={[lerp(-2.4, -1.0, sm((frame - at('fake', 'arrested') + 8) / 9)), 0, -1.35]} facing={1.3} pose={POSES.point} expression="angry" blink={blink} />
			) : null}
			{shot === 'loop' && !ending ? (
				<group position={[YOU[0], 1.0, YOU[2] + 0.3]}>
					<Puff t={span(frame, cues.loop - 2, 18)} size={1.2} seed="back" />
				</group>
			) : null}
		</group>
	);

	const jail = (
		<group>
			<RoomShell w={5.0} d={5} h={3.0} floor={tm('jlfloor', tileTex('#8E9299', '#7E828A', '#6C7078', 6, 5))} wall={tm('jlwall', speckTex('#A9ADB3', 0.06))} lower={tm('jllow', speckTex('#7A7F87', 0.06))} trim="#6C7078" />
			{/* barred door on the back wall */}
			<B p={[-1.2, 1.2, -2.46]} s={[1.5, 2.4, 0.04]} c="#2A2D33" />
			{Array.from({length: 8}, (_, i) => <Stick key={i} a={[-1.85 + i * 0.185, 0, -2.38]} b={[-1.85 + i * 0.185, 2.4, -2.38]} r={0.025} c="#C9CED6" />)}
			<B p={[-1.2, 2.42, -2.38]} s={[1.6, 0.08, 0.08]} c="#C9CED6" />
			<B p={[-1.2, 1.1, -2.38]} s={[1.6, 0.06, 0.06]} c="#C9CED6" />
			{/* bunk */}
			<B p={[CHEW[0] + 0.15, CHEW[1] - 0.06, CHEW[2] - 0.05]} s={[1.7, 0.12, 0.8]} c="#5A5F68" />
			<B p={[CHEW[0] + 0.15, CHEW[1] - 0.005, CHEW[2] - 0.05]} s={[1.6, 0.05, 0.72]} c="#D8DCE2" />
			<B p={[CHEW[0] + 0.15, 0.3, CHEW[2] - 0.05]} s={[1.7, 0.1, 0.8]} c="#5A5F68" />
			<B p={[CHEW[0] + 0.15, 0.37, CHEW[2] - 0.05]} s={[1.6, 0.06, 0.72]} c="#D8DCE2" />
			{[-0.68, 0.98].map((x) => <B key={x} p={[CHEW[0] + x, 0.6, CHEW[2] + 0.32]} s={[0.07, 1.2, 0.07]} c="#5A5F68" />)}
			{/* wall sign */}
			<B p={[1.2, 2.2, -2.46]} s={[1.3, 0.36, 0.04]} c="#15171C" />
			<Sign p={[1.2, 2.2, -2.43]} w={1.2} h={0.22} text="JAIL · 2010" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			<group position={CHEW} rotation={[0, CHEWF, 0]}>
				<Chewbert frame={edge ? 36 : frame + 36} chewing={phoneEaten} face={shot === 'today' ? 'smug' : shot === 'jail' ? 'neutral' : 'chew'} mouth={mouth} />
			</group>
			{phoneEaten && shot === 'eats' && frame < at('eats', 'phone') + 18 ? (
				<group position={[MOUTH[0], MOUTH[1], MOUTH[2] + 0.1]}>
					<Puff t={span(frame, at('eats', 'phone'), 18)} size={0.5} seed="ph" />
				</group>
			) : null}
			{dollarFly > 0 && dollarFly < 1 ? (
				<group position={[lerp(HAND[0], MOUTH[0], dollarFly), lerp(HAND[1], MOUTH[1], dollarFly) + 0.25 * Math.sin(Math.PI * dollarFly), lerp(HAND[2], MOUTH[2], dollarFly)]} rotation={[0, 0.4, dollarFly * 5]}>
					<Bill text="$1" />
				</group>
			) : null}
		</group>
	);

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('shop', 'day')} sky="#BFE3F2" floor={0}>
			{inJail ? jail : shop}
			<Character {...HERO} position={YOU} facing={youF} pose={pose} expression={expr} blink={blink} rightHand={hand} />
			<RoomLight mood="day" />
			<pointLight position={[0, 2.6, 0.5]} intensity={inJail ? 1.4 : 2.0} distance={6} decay={1.4} color={inJail ? '#DCE6FF' : '#FFF4E0'} />
		</Stage3D>
	);
};
