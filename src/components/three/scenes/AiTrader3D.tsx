/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #2 "You Trusted AI With Everything" (bright day look).
 * Three little sets along X; every shot is keyed to a word of the narration (samples/ai-trader/timeline.json).
 *   x = 0   the "reel": a robot in sunglasses, a yacht and a pile of cash
 *   x = 30  home: the hero, his savings and a giant INVEST EVERYTHING button
 *   x = 60  the AI's trading desk: six screens, a giant chart, the panic
 * Generic figures only (a made-up AI, no real app or company); charts and money are illustrative.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, type Pose} from '../kit/Characters3D';
import {House} from '../kit/Buildings3D';
import {CashPile, MoneyBag, MoneyFlow, MoneyRain} from '../kit/Money3D';
import {CryptoChart, Mansion, Phone, Sunglasses, ThoughtBubble, Yacht} from '../kit/Comedy3D';
import {BigButton, Robot, TradingDesk, type RobotMood} from '../kit/Robot3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['r1', 'r2', 'r3', 'r4', 'd1', 'd2', 'd3', 'd4', 'u1', 'u2', 'u3', 's1', 'p1', 'p2', 'p3', 'x1', 'x2', 'g1', 'g2', 'g3', 'y1', 'y2'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	r1: 0,
	r2: cueOf(tl, 'reel', 'an'),
	r3: cueOf(tl, 'reel', 'it'),
	r4: cueOf(tl, 'reel', 'must'),
	d1: cueOf(tl, 'decide'),
	d2: cueOf(tl, 'decide', 'every'),
	d3: cueOf(tl, 'decide', 'even'),
	d4: cueOf(tl, 'decide', 'genius'),
	u1: cueOf(tl, 'up'),
	u2: cueOf(tl, 'up', 'up'),
	u3: cueOf(tl, 'up', 'you'),
	s1: cueOf(tl, 'sure'),
	p1: cueOf(tl, 'dip'),
	p2: cueOf(tl, 'dip', 'one'),
	p3: cueOf(tl, 'dip', 'the', 1),
	x1: cueOf(tl, 'sell'),
	x2: cueOf(tl, 'sell', 'at'),
	g1: cueOf(tl, 'gone'),
	g2: cueOf(tl, 'gone', 'gone'),
	g3: cueOf(tl, 'gone', 'you'),
	y1: cueOf(tl, 'reply'),
	y2: cueOf(tl, 'reply', 'want'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'r1');

// ── sets ──
const REEL = 0;
const HOME = 30;
const DESK = 60;
const HERO_TOP = '#3FA7F5';
const ROBOT_REEL: Vec3 = [REEL + 0.5, 0, 0.3];
const HERO_REEL: Vec3 = [REEL - 0.5, 0, 0.45];
const HERO_HOME: Vec3 = [HOME - 0.2, 0, 0.6];
const BUTTON: Vec3 = [HOME + 0.75, 0, 0.55];
const PILE: Vec3 = [HOME - 1.25, 0, 0.2];
const ROBOT_DESK: Vec3 = [DESK - 1.6, 0, 0.45];
const HERO_DESK: Vec3 = [DESK + 1.85, 0, 1.0];
const BUBBLE: Vec3 = [DESK + 2.7, 3.2, 0.9];

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const HEAD_DESK: Vec3 = [HERO_DESK[0], 1.63, HERO_DESK[2]];
const CAMS: Record<Shot, Cam> = {
	r1: cam([REEL - 0.05, 1.7, 5.4], [REEL - 0.05, 1.55, 0.3], 40),
	r2: cam([REEL + 0.9, 1.6, 5.2], [REEL + 0.6, 1.25, 0], 40),
	r3: cam([REEL + 0.65, 1.5, 3.1], [ROBOT_REEL[0], 1.2, ROBOT_REEL[2]], 34),
	r4: cam([HERO_HOME[0] + 0.1, 1.68, HERO_HOME[2] + 1.6], [HERO_HOME[0], 1.62, HERO_HOME[2]], 28),
	d1: cam([HOME - 0.3, 1.9, 6.2], [HOME - 0.25, 0.95, 0.3], 40),
	d2: cam([HOME + 2.6, 1.3, 3.6], [BUTTON[0] - 0.3, 1.0, BUTTON[2]], 38),
	d3: cam([PILE[0] + 0.6, 1.4, 3.2], [PILE[0] + 0.4, 0.6, PILE[2]], 38),
	d4: cam([HERO_HOME[0] + 0.15, 1.68, HERO_HOME[2] + 1.55], [HERO_HOME[0], 1.63, HERO_HOME[2]], 28),
	u1: cam([DESK - 0.7, 2.2, 7.4], [DESK - 0.8, 1.5, -0.4], 44),
	u2: cam([HERO_DESK[0] + 0.4, 1.5, HERO_DESK[2] + 3.4], [HERO_DESK[0], 1.2, HERO_DESK[2]], 38),
	u3: cam([HERO_DESK[0] + 0.2, 2.6, HERO_DESK[2] + 6.2], [HERO_DESK[0] + 0.5, 2.3, HERO_DESK[2]], 40),
	s1: cam([ROBOT_DESK[0] + 0.15, 1.5, ROBOT_DESK[2] + 2.6], [ROBOT_DESK[0], 1.25, ROBOT_DESK[2]], 32),
	p1: cam([DESK + 0.2, 2.6, 8.6], [DESK, 1.9, -1.8], 46),
	p2: cam([HEAD_DESK[0] + 0.1, 1.7, HEAD_DESK[2] + 1.6], HEAD_DESK, 30),
	p3: cam([ROBOT_DESK[0] + 0.5, 1.7, ROBOT_DESK[2] + 3.0], [ROBOT_DESK[0] + 0.2, 1.15, ROBOT_DESK[2]], 40),
	x1: cam([DESK + 1.6, 2.0, 5.2], [DESK + 0.3, 1.3, -0.6], 42),
	x2: cam([DESK - 0.2, 2.9, 9.8], [DESK, 2.0, -2.2], 46),
	g1: cam([HEAD_DESK[0] - 0.1, 1.7, HEAD_DESK[2] + 1.7], HEAD_DESK, 30),
	g2: cam([ROBOT_DESK[0] - 0.3, 1.55, ROBOT_DESK[2] + 2.5], [ROBOT_DESK[0], 1.2, ROBOT_DESK[2]], 36),
	g3: cam([HERO_DESK[0] + 0.3, 1.5, HERO_DESK[2] + 2.3], [HERO_DESK[0], 1.3, HERO_DESK[2]], 34),
	y1: cam([ROBOT_DESK[0] + 0.1, 1.65, ROBOT_DESK[2] + 2.7], [ROBOT_DESK[0], 1.6, ROBOT_DESK[2]], 34),
	y2: cam([HEAD_DESK[0] + 0.1, 1.7, HEAD_DESK[2] + 1.6], HEAD_DESK, 30),
};

const dance = (frame: number): Pose => mixPose(POSES.cheer, {...POSES.stand, lift: 0.05}, 0.5 + 0.5 * Math.sin(frame * 0.6));
const phoneArm = {fwd: 0.85, out: 0.15, bend: 1.2};
const smash: Pose = {...POSES.stand, spine: 0.95, head: {turn: 0, tilt: 0.3}, lArm: {fwd: 0.4, out: 0.6, bend: 0.2}, rArm: {fwd: 0.4, out: 0.6, bend: 0.2}, lLeg: {fwd: -0.1, bend: 0.1}, rLeg: {fwd: 0.35, bend: 0.1}};
const typing: Pose = {...POSES.stand, rArm: phoneArm, lArm: {fwd: 0.85, out: 0.1, bend: 1.3}, head: {turn: 0, tilt: 0.3}};

export const AiTrader3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	let c = push(CAMS[shot], ease.out(k));
	const shake = shot === 'p3' || shot === 'x1' ? Math.max(0, 1 - local / 30) : shot === 'd2' && local > 4 ? Math.max(0, 1 - (local - 4) / 12) * 0.7 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};

	// ── state ──
	const pressed = frame >= cues.d2 + 4 ? 1 - 0.3 * Math.max(0, Math.sin((frame - cues.d2) * 0.2)) * (shot === 'd2' ? 1 : 0) : shot === 'd2' ? ease.in(span(local, 0, 4)) : 0;
	const pile = frame < cues.d2 + 4 ? 1 : 1 - ease.inOut(span(frame, cues.d2 + 4, Math.max(14, cues.d4 - cues.d2 - 6)));
	const chartUp = frame < cues.u1 ? 0 : ease.inOut(span(frame, cues.u1, Math.max(12, cues.s1 - cues.u1)));
	const crash = frame >= cues.p1 ? (frame < cues.x1 ? 0.18 * span(frame, cues.p1, 10) : 0.18 + 0.82 * span(frame, cues.x1, 18)) : 0;
	const sink = frame >= cues.x2 ? 0.25 * ease.in(span(frame, cues.x2, 20)) : 0;
	const screensUp = frame < cues.p3;
	const alarm = shot === 'p3' ? 0.7 * Math.max(0, 1 - local / 40) : shot === 'x1' ? 0.45 : 0;
	const bubblePop = shot === 'u3' ? ease.back(span(local, 2, 10)) : 0;

	// robot
	let robotPos: Vec3 = ROBOT_DESK;
	let mood: RobotMood = 'happy';
	let shades = false;
	let lArm = 0;
	let rArm = 0;
	let reach = 0;
	let spin = 0;
	let sparks = 0;
	if (shot === 'r1' || shot === 'r2' || shot === 'r3') {
		robotPos = ROBOT_REEL;
		shades = shot !== 'r1';
		mood = shot === 'r1' ? 'happy' : 'smug';
		lArm = shot === 'r3' ? 0.55 + 0.1 * Math.sin(frame * 0.5) : 0.15;
		rArm = shot === 'r1' ? 0.3 + 0.08 * Math.sin(frame * 0.4) : 0.7 + 0.1 * Math.sin(frame * 0.5 + 1);
	} else if (shot.startsWith('u') || shot === 's1') {
		mood = shot === 's1' ? 'smug' : 'happy';
		shades = true;
		reach = shot === 's1' ? 0 : 0.9 + 0.25 * Math.sin(frame * 1.6);
		lArm = shot === 's1' ? 0.2 : 0.1;
		rArm = shot === 's1' ? 0.65 : 0.1;
	} else if (shot === 'p1' || shot === 'p2') {
		mood = 'neutral';
		reach = 0.6;
	} else if (shot === 'p3' || shot === 'x1') {
		mood = 'panic';
		spin = shot === 'p3' ? local * 0.45 : 0;
		lArm = 0.85 + 0.15 * Math.sin(frame * 1.9);
		rArm = shot === 'x1' ? 0.1 : 0.85 + 0.15 * Math.cos(frame * 1.7);
		reach = shot === 'x1' ? 1.2 + 0.4 * Math.sin(frame * 2.2) : 0;
		sparks = 1;
	} else if (shot === 'x2' || shot === 'g1' || shot === 'g2' || shot === 'g3') {
		mood = shot === 'g2' ? 'happy' : 'fried';
		sparks = shot === 'g2' ? 0 : 0.4;
		rArm = shot === 'g2' ? 0.95 : 0;
	} else if (shot === 'y1' || shot === 'y2') {
		mood = 'happy';
		lArm = 0.35 + 0.1 * Math.sin(frame * 0.45);
		rArm = 0.35 + 0.1 * Math.sin(frame * 0.45 + 2);
	} else {
		robotPos = [-100, 0, 0];
	}

	// hero
	let heroPos: Vec3 = HERO_DESK;
	let heroPose: Pose = POSES.stand;
	let heroFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry' = 'neutral';
	let heroFacing = 0;
	let heroRight: React.ReactNode = null;
	let heroHead: React.ReactNode = null;
	let heroBlink = false;
	if (shot === 'r1') {
		heroPos = HERO_REEL;
		heroPose = POSES.holdMoney;
		heroFace = 'happy';
		heroFacing = 0.35;
	} else if (shot === 'r2' || shot === 'r3') {
		heroPos = [-100, 0, 0];
	} else if (shot === 'r4' || shot.startsWith('d')) {
		heroPos = HERO_HOME;
		if (shot === 'r4') {
			heroPose = {...POSES.stand, rArm: phoneArm, head: {turn: 0, tilt: 0.05 + 0.25 * Math.max(0, Math.sin(frame * 0.55))}};
			heroFace = 'happy';
			heroBlink = local > 6 && local < 10;
			heroRight = (
				<group scale={1.8}>
					<Phone />
				</group>
			);
		} else if (shot === 'd1') {
			heroPose = POSES.point;
			heroFacing = 0.9;
			heroFace = 'happy';
		} else if (shot === 'd2') {
			heroPos = [BUTTON[0] - 0.62, 0, BUTTON[2]];
			heroFacing = Math.PI / 2;
			heroPose = mixPose(POSES.stand, smash, ease.in(span(local, 0, 4)));
			heroFace = 'happy';
		} else if (shot === 'd3') {
			heroPose = POSES.cheer;
			heroFace = 'happy';
			heroFacing = -0.4;
		} else {
			heroPose = POSES.smug;
			heroFace = 'smug';
			heroHead = <Sunglasses />;
		}
	} else if (shot === 'u1' || shot === 'u2') {
		heroPose = dance(frame);
		heroFace = 'happy';
		heroHead = <Sunglasses />;
	} else if (shot === 'u3') {
		heroPose = {...POSES.stand, rArm: phoneArm, head: {turn: 0, tilt: 0.12}};
		heroFace = 'smug';
		heroHead = <Sunglasses />;
		heroRight = (
			<group scale={1.8}>
				<Phone />
			</group>
		);
	} else if (shot === 's1' || shot === 'p1') {
		heroPose = POSES.smug;
		heroFace = 'smug';
		heroHead = <Sunglasses />;
	} else if (shot === 'p2') {
		heroPose = POSES.stand;
		heroFace = 'neutral';
		heroHead = <Sunglasses />;
		heroBlink = local > 10 && local < 14;
	} else if (shot === 'p3' || shot === 'x1') {
		heroPose = shot === 'x1' ? {...POSES.shocked, spine: 0.4, lift: 0} : POSES.panic;
		heroFace = 'shocked';
		heroFacing = shot === 'x1' ? -0.9 : 0;
	} else if (shot === 'x2' || shot === 'g1') {
		heroPose = POSES.panic;
		heroFace = 'shocked';
	} else if (shot === 'g2') {
		heroPose = POSES.worried;
		heroFace = 'worried';
	} else if (shot === 'g3') {
		heroPose = typing;
		heroFace = 'angry';
		heroRight = (
			<group scale={1.8}>
				<Phone />
			</group>
		);
	} else if (shot === 'y1') {
		heroPos = [-100, 0, 0];
	} else {
		heroPose = {...POSES.worried, rArm: {fwd: 1.2, out: 0.1, bend: 0.25}, head: {turn: 0, tilt: 0.2}};
		heroFace = 'worried';
	}

	return (
		<Stage3D width={width} height={height} camera={c} look="day" alarm={alarm} fogNear={26} fogFar={70}>
			{/* ── the "reel": robot, yacht, cash ── */}
			<group position={[REEL + 0.6, 0, -3.2]} rotation={[0, -0.25, 0]} scale={2.6}>
				<Yacht bob={Math.sin(frame * 0.15)} />
			</group>
			<group position={[REEL - 1.6, 0, -0.6]} scale={1.3}>
				<CashPile level={1} width={1.0} depth={0.7} height={0.8} />
			</group>
			<group position={[REEL + 1.75, 0, -0.4]} scale={1.1}>
				<CashPile level={1} width={0.8} depth={0.6} height={0.6} seed={3} />
			</group>
			{shot === 'r2' || shot === 'r3' ? <MoneyRain frame={frame - cues.r2 + 30} area={{width: 6, depth: 3, top: 4}} density={1.2} coins={0.2} scale={2.2} fall={50} /> : null}
			{shot === 'r1' ? (
				<group position={[HERO_REEL[0] + 0.12, 0.95, HERO_REEL[2] + 0.38]}>
					<MoneyBag scale={1.1} bounce={0.5 + 0.5 * Math.sin(frame * 0.3)} />
				</group>
			) : null}

			{/* ── home ── */}
			<group position={[HOME, 0, -4.2]} scale={2.3}>
				<House lightsOn={0.3} frame={frame} />
			</group>
			{[HOME - 6, HOME + 6].map((x) => (
				<group key={x} position={[x, 0, -6]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}
			<group position={BUTTON} rotation={[0, -0.35, 0]}>
				<BigButton press={pressed} frame={frame} />
			</group>
			<group position={PILE} scale={1.15}>
				<CashPile level={pile} showEmpty={false} />
			</group>
			{shot === 'd2' || shot === 'd3' ? <MoneyFlow from={[PILE[0], 0.8, PILE[2]]} to={[HOME + 6, 2.5, -1]} frame={frame} start={cues.d2 + 4} count={40} interval={2} flight={20} lift={1.4} scale={3} /> : null}

			{/* ── the AI's trading desk ── */}
			<group position={[DESK, 0, -3.0]}>
				<CryptoChart label="AI FUND" progress={chartUp} crash={crash} sink={sink} />
			</group>
			<group position={[DESK, 0, -0.2]}>
				<TradingDesk up={screensUp} frame={frame} />
			</group>
			{[DESK - 6, DESK + 6].map((x) => (
				<group key={x} position={[x, 0, -6]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}
			{bubblePop > 0 ? (
				<group position={BUBBLE}>
					<ThoughtBubble pop={bubblePop} width={2.6} tail={[-0.75, -1.35, 0]}>
						<group position={[-0.55, -0.35, 0.3]} rotation={[0.25, 0.5, 0]} scale={0.42}>
							<Mansion />
						</group>
						<group position={[0.75, -0.4, 0.3]} rotation={[0.35, -0.5, 0]} scale={0.3}>
							<Yacht bob={Math.sin(frame * 0.2)} />
						</group>
					</ThoughtBubble>
				</group>
			) : null}

			<group position={robotPos}>
				<Robot mood={mood} frame={frame} leftArm={lArm} rightArm={rArm} reach={reach} spin={spin} sparks={sparks} headProp={shades ? <Sunglasses /> : undefined} bob={0.03 * Math.sin(frame * 0.25)} />
			</group>
			<Character position={heroPos} facing={heroFacing} outfit="generic" top={HERO_TOP} hair="short" pose={heroPose} expression={heroFace} rightHand={heroRight} headProp={heroHead} blink={heroBlink} />
		</Stage3D>
	);
};
