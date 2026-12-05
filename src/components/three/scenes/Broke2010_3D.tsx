/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #3 "Broke in 2010" (bright day look).
 * Three little sets along X; every shot is keyed to a word of the narration (samples/broke-2010/timeline.json).
 *   x = 0   2010 street: the washing-machine time machine lands next to a "BITCOIN 8¢" board
 *   x = 16  2010: the lemonade stand / "early-stage startup" and its first customer
 *   x = 34  2026: the same stand, still going; the customer drives past in a yellow sports car
 * Generic figures only (made-up customer, no real person, app or brand); prices are illustrative.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, walkPose, type Pose} from '../kit/Characters3D';
import {House} from '../kit/Buildings3D';
import {MoneyRain} from '../kit/Money3D';
import {Mansion, Phone, Road, SportsCar, Sunglasses, ThoughtBubble, Yacht} from '../kit/Comedy3D';
import {EmptyPockets, Laptop, LemonadeStand, Lightning, Moth, PriceBoard, Puff, TimeMachine} from '../kit/Retro3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['t1', 't2', 'c1', 'c2', 'b1', 'b2', 'b3', 'f1', 'f2', 's1', 's2', 'p1', 'p2', 'k1', 'k2', 'th', 'x1', 'a1', 'a2', 'n1', 'n2', 'e1'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	t1: 0,
	t2: cueOf(tl, 'plan', 'buy'),
	c1: cueOf(tl, 'cheap'),
	c2: cueOf(tl, 'cheap', "you're"),
	b1: cueOf(tl, 'broke'),
	b2: cueOf(tl, 'broke', 'zero'),
	b3: cueOf(tl, 'broke', 'you', 1),
	f1: cueOf(tl, 'fuel'),
	f2: cueOf(tl, 'fuel', "it's"),
	s1: cueOf(tl, 'biz'),
	s2: cueOf(tl, 'biz', 'sorry'),
	p1: cueOf(tl, 'pitch'),
	p2: cueOf(tl, 'pitch', 'it'),
	k1: cueOf(tl, 'cust'),
	k2: cueOf(tl, 'ask'),
	th: cueOf(tl, 'think'),
	x1: cueOf(tl, 'cash'),
	a1: cueOf(tl, 'series'),
	a2: cueOf(tl, 'series', 'you'),
	n1: cueOf(tl, 'back'),
	n2: cueOf(tl, 'back', 'hundreds'),
	e1: cueOf(tl, 'end'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 't1');

// ── sets ──
const LAND = 0;
const STAND = 16;
const NOW = 34;
const HERO_TOP = '#3FA7F5';
const NERD_TOP = '#7BC96F';
const MACHINE_LAND: Vec3 = [LAND + 0.75, 0, 0.0];
const HERO_LAND: Vec3 = [LAND - 0.35, 0, 0.75];
const BOARD: Vec3 = [LAND - 2.0, 0, -0.9];
const HERO_C: Vec3 = [LAND - 0.9, 0, 0.85];
const HERO_S: Vec3 = [STAND - 0.15, 0, -0.62];
const NERD: Vec3 = [STAND + 1.35, 0, 0.85];
const NERD_FACING = -1.15;
const MACHINE_NOW: Vec3 = [NOW - 1.75, 0, 0.1];
const HERO_NOW: Vec3 = [NOW - 0.55, 0, 0.95];
const HERO_END: Vec3 = [NOW - 0.15, 0, -0.62];
const ROAD_Z = -2.6;
const ROAD_NOW_Z = 2.4;

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);
const head = (p: Vec3): Vec3 => [p[0], 1.6, p[2]];

const CAMS: Record<Shot, Cam> = {
	t1: cam([LAND + 0.2, 1.5, 4.5], [LAND + 0.2, 1.45, 0.3], 40),
	t2: cam([HERO_LAND[0] + 0.2, 1.62, HERO_LAND[2] + 2.2], [HERO_LAND[0], 1.5, HERO_LAND[2]], 30),
	c1: cam([LAND - 0.9, 1.75, 4.3], [LAND - 1.55, 1.85, -0.5], 42),
	c2: cam([HERO_C[0] + 0.5, 1.9, HERO_C[2] + 6.2], [HERO_C[0] + 0.5, 1.95, HERO_C[2]], 40),
	b1: cam([HERO_C[0] + 0.1, 1.35, HERO_C[2] + 3.5], [HERO_C[0], 1.2, HERO_C[2]], 36),
	b2: cam([HERO_C[0] + 0.1, 1.62, HERO_C[2] + 1.55], head(HERO_C), 30),
	b3: cam([HERO_C[0] - 0.2, 1.75, HERO_C[2] + 3.0], [HERO_C[0], 1.85, HERO_C[2]], 34),
	f1: cam([LAND - 0.2, 1.5, 6.2], [LAND - 0.2, 1.4, 0.3], 40),
	f2: cam([MACHINE_LAND[0] - 1.05, 0.9, 2.75], [MACHINE_LAND[0] - 0.12, 0.68, 0.2], 36),
	s1: cam([STAND + 0.2, 1.7, 6.0], [STAND, 1.45, 0], 40),
	s2: cam([STAND + 0.1, 1.7, 4.6], [STAND, 1.55, -0.2], 38),
	p1: cam([STAND + 0.1, 1.85, 4.4], [STAND, 1.95, -0.2], 38),
	p2: cam([HERO_S[0] + 0.1, 1.7, HERO_S[2] + 2.1], [HERO_S[0], 1.75, HERO_S[2]], 30),
	k1: cam([STAND + 0.75, 1.8, 8.0], [STAND + 0.7, 1.35, 0.1], 42),
	k2: cam([NERD[0] - 1.0, 1.5, NERD[2] + 2.4], [NERD[0] - 0.1, 1.3, NERD[2]], 32),
	th: cam([HERO_S[0] + 0.1, 1.68, HERO_S[2] + 1.8], head(HERO_S), 30),
	x1: cam([STAND + 0.6, 1.75, 4.8], [STAND + 0.6, 1.3, 0.1], 42),
	a1: cam([STAND + 0.7, 1.75, 5.2], [STAND + 0.7, 1.3, 0.1], 42),
	a2: cam([STAND + 0.2, 1.7, 6.0], [STAND, 1.45, 0], 40),
	n1: cam([NOW - 1.0, 1.6, 5.6], [NOW - 1.0, 1.25, 0.2], 42),
	n2: cam([NOW - 0.5, 1.35, 8.5], [NOW - 0.5, 1.3, 0], 42),
	e1: cam([NOW + 0.1, 1.6, 5.6], [NOW, 1.45, -0.2], 38),
};

const phoneArm = {fwd: 0.85, out: 0.15, bend: 1.2};
const patPockets: Pose = {...POSES.stand, lArm: {fwd: 0.2, out: 0.32, bend: 0.75}, rArm: {fwd: 0.2, out: 0.32, bend: 0.75}, head: {turn: 0, tilt: 0.42}, spine: 0.12};
const thinking: Pose = {...POSES.stand, rArm: {fwd: 0.55, out: 0.05, bend: 2.35}, lArm: {fwd: 0.35, out: 0.1, bend: 1.6, twist: -0.6}, head: {turn: 0.15, tilt: -0.12}};
const offerCup: Pose = {...POSES.give, rArm: {fwd: 1.35, out: 0.05, bend: 0.3}};

const nerd = (position: Vec3, facing: number, pose: Pose, expression: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry', headProp?: React.ReactNode) => (
	<Character position={position} facing={facing} outfit="investor" top={NERD_TOP} hair="short" pose={pose} expression={expression} headProp={headProp} />
);

export const Broke2010_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	let c = push(CAMS[shot], ease.out(k));
	const shake = shot === 't1' || shot === 'n1' ? Math.max(0, 1 - local / 14) : shot === 'x1' ? Math.max(0, 1 - local / 16) * 1.3 : shot === 'b2' ? Math.max(0, 1 - local / 8) * 0.5 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};
	const in2010 = frame < cues.n1;

	// ── time machine(s) ──
	const landT = shot === 't1' ? local : 99;
	const boltsLand = landT < 12 && Math.floor(landT / 2) % 3 !== 2;
	const arriveT = frame - cues.n1;
	const boltsNow = arriveT >= 0 && arriveT < 12 && Math.floor(arriveT / 2) % 3 !== 2;
	const machineNowIn = arriveT >= 0;

	// ── stand ──
	const standBuild = frame < cues.s1 ? 0 : ease.back(span(frame, cues.s1, 9));
	const startup = frame >= cues.s2 + 5;
	const cash = shot === 'x1' && local >= 3;
	const topSign = startup ? ['EARLY-STAGE', 'STARTUP'] : ['LEMONADE', '$2'];
	const topColors = startup ? ['#1A1A1A', '#1F6FD6'] : ['#1A1A1A', '#2E8B3E'];
	const funded = frame >= cues.a2 + 3 && frame < cues.n1;
	const sign = cash ? ['CASH', 'ONLY!'] : funded ? ['SERIES A', 'FUNDED!'] : startup ? ['PRE-REVENUE', 'SEEKING', 'INVESTORS'] : ['FRESH', 'LEMONS'];
	const signColors = cash ? ['#D62020', '#D62020'] : funded ? ['#2E8B3E', '#1F6FD6'] : startup ? ['#2E8B3E', '#1A1A1A', '#1A1A1A'] : undefined;

	// ── hero ──
	let heroPos: Vec3 = HERO_C;
	let heroPose: Pose = POSES.stand;
	let heroFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry' = 'neutral';
	let heroFacing = 0;
	let heroRight: React.ReactNode = null;
	let heroBlink = false;
	let pockets = 0;
	if (shot === 't1') {
		heroPos = HERO_LAND;
		heroPose = mixPose(POSES.shocked, POSES.cheer, ease.out(span(local, 4, 10)));
		heroFace = 'happy';
		heroFacing = 0.25;
	} else if (shot === 't2') {
		heroPos = HERO_LAND;
		heroPose = POSES.smug;
		heroFace = 'smug';
		heroBlink = local > 8 && local < 12;
	} else if (shot === 'c1') {
		heroPose = POSES.point;
		heroFacing = -2.1;
		heroFace = 'happy';
	} else if (shot === 'c2') {
		heroPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.12}, 0.5 + 0.5 * Math.sin(frame * 0.7));
		heroFace = 'happy';
	} else if (shot === 'b1') {
		heroPose = patPockets;
		heroFace = 'neutral';
		pockets = ease.back(span(local, 8, 8));
	} else if (shot === 'b2') {
		heroPose = POSES.shocked;
		heroFace = 'shocked';
		pockets = 1;
	} else if (shot === 'b3') {
		heroPose = POSES.worried;
		heroFace = 'worried';
		heroBlink = local > 12 && local < 16;
		pockets = 1;
	} else if (shot === 'f1') {
		heroPose = mixPose(POSES.worried, {...POSES.worried, head: {turn: 0.4, tilt: 0.25}}, 0.5);
		heroFace = 'worried';
		heroFacing = 0.9;
		pockets = 1;
	} else if (shot === 'f2') {
		heroPose = POSES.worried;
		heroFace = 'worried';
		heroFacing = 0.9;
		pockets = 1;
	} else if (shot === 's1') {
		heroPos = HERO_S;
		heroPose = offerCup;
		heroFace = 'happy';
	} else if (shot === 's2') {
		heroPos = HERO_S;
		heroPose = local < 5 ? POSES.shocked : POSES.smug;
		heroFace = local < 5 ? 'shocked' : 'smug';
	} else if (shot === 'p1') {
		heroPos = HERO_S;
		heroPose = {...POSES.point, rArm: {fwd: 1.3, out: 0.55, bend: 0.1}};
		heroFace = 'smug';
		heroFacing = -0.2;
	} else if (shot === 'p2') {
		heroPos = HERO_S;
		heroPose = POSES.smug;
		heroFace = 'smug';
		heroBlink = local > 14 && local < 18;
	} else if (shot === 'k1') {
		heroPos = HERO_S;
		heroPose = mixPose(POSES.stand, {...POSES.cheer, lArm: POSES.stand.lArm}, 0.6 + 0.4 * Math.sin(frame * 0.5));
		heroFace = 'happy';
		heroFacing = 0.35;
	} else if (shot === 'k2') {
		heroPos = HERO_S;
		heroPose = POSES.smug;
		heroFace = 'happy';
		heroFacing = 0.5;
	} else if (shot === 'th') {
		heroPos = HERO_S;
		heroPose = thinking;
		heroFace = 'neutral';
		heroBlink = Math.floor(local / 9) % 3 === 2;
	} else if (shot === 'x1') {
		heroPos = HERO_S;
		heroPose = mixPose(thinking, {...POSES.point, spine: 0.15}, ease.out(span(local, 0, 3)));
		heroFace = 'angry';
		heroFacing = 0.75;
	} else if (shot === 'a1') {
		heroPos = HERO_S;
		heroPose = offerCup;
		heroFace = 'neutral';
		heroFacing = 0.6;
	} else if (shot === 'a2') {
		heroPos = HERO_S;
		heroPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.1}, 0.5 + 0.5 * Math.sin(frame * 0.7));
		heroFace = 'happy';
	} else if (shot === 'n1') {
		heroPos = HERO_NOW;
		heroPose = arriveT < 14 ? POSES.shocked : {...POSES.stand, rArm: phoneArm, head: {turn: 0, tilt: 0.25}};
		heroFace = arriveT < 14 ? 'shocked' : 'neutral';
		heroRight =
			arriveT < 14 ? null : (
				<group scale={1.8}>
					<Phone />
				</group>
			);
	} else if (shot === 'n2') {
		heroPos = HERO_NOW;
		heroPose = POSES.panic;
		heroFace = 'shocked';
		heroFacing = -0.25;
	} else {
		heroPos = HERO_END;
		heroPose = offerCup;
		heroFace = 'happy';
		heroBlink = local > 20 && local < 24;
	}
	const blazer = frame >= cues.s2 + 5;

	// ── the customer ──
	const walkIn = span(frame, cues.k1, Math.max(10, cues.k2 - cues.k1 - 8));
	let nerdPos: Vec3 = NERD;
	let nerdPose: Pose = POSES.holdMoney;
	let nerdFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry' = 'happy';
	let nerdFacing = NERD_FACING;
	let laptop = true;
	if (shot === 'k1') {
		nerdPos = [lerp(STAND + 2.9, NERD[0], ease.out(walkIn)), 0, lerp(1.4, NERD[2], walkIn)];
		nerdPose = walkIn < 1 ? mixPose(walkPose(frame * 0.32), POSES.holdMoney, 0.35) : POSES.holdMoney;
		nerdFacing = walkIn < 1 ? -1.45 : NERD_FACING;
	} else if (shot === 'x1') {
		nerdPose = mixPose(POSES.holdMoney, POSES.shocked, ease.out(span(local, 2, 4)));
		nerdFace = 'shocked';
	} else if (shot === 'a1') {
		laptop = false;
		const leave = span(frame, cueOf(tl, 'series', 'leaves'), 30);
		if (leave <= 0) {
			nerdPose = {...POSES.give, rArm: {fwd: 1.3, out: 0.05, bend: 0.25}};
			nerdFace = 'worried';
		} else {
			nerdPos = [lerp(NERD[0], STAND + 4.5, leave), 0, lerp(NERD[2], 1.6, leave)];
			nerdPose = walkPose(frame * 0.3);
			nerdFacing = 1.45;
			nerdFace = 'worried';
		}
	} else if (shot !== 'k2' && shot !== 'th') {
		laptop = false;
		nerdPos = [-100, 0, 0];
	}
	const nerdFwd: Vec3 = [Math.sin(nerdFacing), 0, Math.cos(nerdFacing)];

	// ── the drive-by (2026) ──
	const carT = shot === 'n2' ? span(frame, cues.n2 - 4, 44) : shot === 'e1' ? 1.2 : -1;
	const carX = lerp(NOW - 6.5, NOW + 7.5, carT);

	// ── moth ──
	const mothT = shot === 'b2' ? span(local, 2, 34) : -1;
	const mothPos: Vec3 = [HERO_C[0] + 0.2 - 0.5 * mothT + 0.08 * Math.sin(frame * 0.9), 0.85 + 1.25 * mothT, HERO_C[2] + 0.25 + 0.35 * mothT];

	return (
		<Stage3D width={width} height={height} camera={c} look="day" sky={in2010 ? '#FFE0B0' : undefined} fogNear={24} fogFar={70}>
			{/* ── 2010 landing street ── */}
			<group position={[LAND + 2, 0, ROAD_Z]}>
				<Road length={40} width={3.0} />
			</group>
			{[LAND - 6, LAND, LAND + 6, STAND - 6, STAND + 6].map((x) => (
				<group key={x} position={[x, 0, -6.5]} scale={2}>
					<House lightsOn={0.15} frame={frame} />
				</group>
			))}
			<group position={MACHINE_LAND} rotation={[0, -0.35, 0]}>
				<TimeMachine sock={shot === 'f2'} active={shot === 't1' ? 1 - span(local, 6, 20) : shot === 'f2' ? 1 : 0} smoke={shot === 't1' || shot === 't2' || shot === 'f1' ? 1 : 0.3} open={shot === 't1' ? 1 : shot === 'f2' ? 1.0 : 0.8} frame={frame} year="2010" wobble={shot === 't1' ? 0.12 * Math.sin(local * 1.4) * Math.max(0, 1 - local / 16) : 0} />
			</group>
			{boltsLand ? (
				<>
					<Lightning from={[MACHINE_LAND[0] - 0.8, 7, MACHINE_LAND[2] - 0.5]} to={[MACHINE_LAND[0], 1.2, MACHINE_LAND[2]]} frame={frame} seed="l1" />
					<Lightning from={[MACHINE_LAND[0] + 1.4, 7, MACHINE_LAND[2] - 1]} to={[MACHINE_LAND[0] + 0.3, 1.1, MACHINE_LAND[2]]} frame={frame} seed="l2" width={0.04} />
				</>
			) : null}
			{shot === 't1' ? (
				<group position={[MACHINE_LAND[0], 0, MACHINE_LAND[2] + 0.3]}>
					<Puff t={span(local, 0, 22)} size={1.8} seed="land" />
				</group>
			) : null}
			<group position={BOARD} rotation={[0, 0.35, 0]}>
				<PriceBoard lines={['BITCOIN', '8¢']} />
			</group>
			{shot === 'c2' ? (
				<group position={[HERO_C[0] + 0.95, 2.95, HERO_C[2]]}>
					<ThoughtBubble pop={ease.back(span(local, 2, 10))} width={2.4} tail={[-0.7, -1.2, 0]}>
						<group position={[-0.5, -0.35, 0.3]} rotation={[0.25, 0.5, 0]} scale={0.4}>
							<Mansion />
						</group>
						<group position={[0.7, -0.4, 0.3]} rotation={[0.35, -0.5, 0]} scale={0.28}>
							<Yacht bob={Math.sin(frame * 0.2)} />
						</group>
					</ThoughtBubble>
				</group>
			) : null}
			{pockets > 0 && in2010 && frame < cues.s1 ? (
				<group position={HERO_C}>
					<EmptyPockets out={pockets} />
				</group>
			) : null}
			{mothT >= 0 && mothT < 1 ? (
				<group position={mothPos} rotation={[0.3, -0.6, 0]}>
					<Moth frame={frame} scale={1.4} />
				</group>
			) : null}

			{/* ── 2010 stand ── */}
			<group position={[STAND, 0, 0]}>
				<LemonadeStand topSign={topSign} topSignColors={topColors} sign={sign} signColors={signColors} build={standBuild} frame={frame} cups={3} />
			</group>
			{shot === 's2' ? (
				<group position={[HERO_S[0], 0.5, HERO_S[2] + 0.3]}>
					<Puff t={span(local, 0, 18)} size={1.5} seed="blazer" />
				</group>
			) : null}
			{nerd(nerdPos, nerdFacing, nerdPose, nerdFace)}
			{laptop ? (
				<group position={[nerdPos[0] + nerdFwd[0] * 0.34, 1.1, nerdPos[2] + nerdFwd[2] * 0.34]} rotation={[0, nerdFacing, 0]} scale={1.5}>
					<Laptop screen={shot === 'x1' ? ['₿10,000', '❌'] : ['₿10,000', 'READY TO SEND']} />
				</group>
			) : null}

			{/* ── 2026 ── */}
			<group position={[NOW, 0, ROAD_NOW_Z]}>
				<Road length={50} width={3.0} />
			</group>
			{[NOW - 6, NOW + 6].map((x) => (
				<group key={x} position={[x, 0, -6.5]} scale={2}>
					<House lightsOn={0.15} frame={frame} />
				</group>
			))}
			<group position={[NOW, 0, 0]}>
				<LemonadeStand topSign={['LEMONADE', '$7 (INFLATION)']} topSignColors={['#1A1A1A', '#D62020']} sign={['STARTUP', 'EST. 2010']} signColors={['#1F6FD6', '#1A1A1A']} frame={frame} cups={2} />
			</group>
			{machineNowIn ? (
				<group position={MACHINE_NOW} rotation={[0, 0.35, 0]}>
					<TimeMachine active={1 - span(arriveT, 6, 20)} smoke={1} open={1} frame={frame} year="2026" wobble={0.12 * Math.sin(arriveT * 1.4) * Math.max(0, 1 - arriveT / 16)} />
				</group>
			) : null}
			{boltsNow ? <Lightning from={[MACHINE_NOW[0] + 0.6, 7, MACHINE_NOW[2] - 0.6]} to={[MACHINE_NOW[0], 1.2, MACHINE_NOW[2]]} frame={frame} seed="n1" /> : null}
			{shot === 'n1' ? (
				<group position={[MACHINE_NOW[0], 0, MACHINE_NOW[2] + 0.3]}>
					<Puff t={span(arriveT, 0, 22)} size={1.8} seed="now" />
				</group>
			) : null}
			{carT >= 0 && carT <= 1.1 ? (
				<group position={[carX, 0, ROAD_NOW_Z]}>
					<SportsCar scale={0.72} wheelSpin={frame * 0.9} driver={nerd([0, 0, 0], Math.PI / 2, {...POSES.cheer, lArm: POSES.stand.lArm}, 'smug', <Sunglasses />)} />
				</group>
			) : null}
			{shot === 'n2' ? (
				<group position={[NOW - 0.5, 0, -0.5]}>
					<MoneyRain frame={frame - cues.n2 + 20} area={{width: 7, depth: 3, top: 4.5}} density={1.0} coins={0.3} scale={2.2} fall={45} />
				</group>
			) : null}

			{/* hero */}
			<Character position={heroPos} facing={heroFacing} outfit={blazer ? 'businessperson' : 'generic'} top={HERO_TOP} hair="short" pose={heroPose} expression={heroFace} rightHand={heroRight} blink={heroBlink} />
		</Stage3D>
	);
};
