/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #4 "The Penny" (bright day look).
 * Two little sets along X; every shot is keyed to a word of the narration (samples/penny/timeline.json).
 *   x = 0   the offer: two museum pedestals — a pile of cash ($1,000,000) and one shiny penny
 *   x = 20  a month later: your jet skis on a pond vs your friend's tiny safe and a growing mountain of coins
 * Generic figures only (made-up characters, no real people or brands). The doubling numbers are exact maths.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, type Pose} from '../kit/Characters3D';
import {House} from '../kit/Buildings3D';
import {CashPile, MoneyBag, MoneyRain, Safe} from '../kit/Money3D';
import {Sunglasses} from '../kit/Comedy3D';
import {CoinMountain, JetSki, Pedestal, Penny, Pond} from '../kit/Penny3D';
import {Puff} from '../kit/Retro3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['o1', 'o2', 'k1', 'f1', 'f2', 'd1', 'd1b', 'j1', 'j2', 'sf', 'n1', 'n2', 't1', 'p1', 'm1', 'm2', 'w1', 'e1'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	o1: 0,
	o2: cueOf(tl, 'offer', 'or'),
	k1: cueOf(tl, 'take'),
	f1: cueOf(tl, 'friend'),
	f2: cueOf(tl, 'friend', 'he'),
	d1: cueOf(tl, 'd1'),
	d1b: cueOf(tl, 'd1', 'pull'),
	j1: cueOf(tl, 'd10'),
	j2: cueOf(tl, 'd20'),
	sf: cueOf(tl, 'safe'),
	n1: cueOf(tl, 'd27'),
	n2: cueOf(tl, 'd27', 'you'),
	t1: cueOf(tl, 'd28'),
	p1: cueOf(tl, 'pass'),
	m1: cueOf(tl, 'd31'),
	m2: cueOf(tl, 'd31', 'ten'),
	w1: cueOf(tl, 'what'),
	e1: cueOf(tl, 'end'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'o1');

// ── sets ──
const OFFER = 0;
const HOME = 20;
const HERO_TOP = '#3FA7F5';
const FRIEND_TOP = '#FF9F1C';
const PED_CASH: Vec3 = [OFFER - 1.05, 0, -0.35];
const PED_PENNY: Vec3 = [OFFER + 1.05, 0, -0.35];
const HERO_O: Vec3 = [OFFER - 0.4, 0, 0.75];
const FRIEND_O: Vec3 = [OFFER + 0.45, 0, 0.75];
const POND: Vec3 = [HOME - 0.6, 0, -1.4];
const JS1: Vec3 = [HOME - 1.55, 0.03, -0.75];
const JS2: Vec3 = [HOME + 0.45, 0.03, -1.45];
const HERO_H: Vec3 = [HOME - 0.7, 0, 1.0];
const FRIEND_H: Vec3 = [HOME + 2.7, 0, 0.6];
const SAFE_H: Vec3 = [HOME + 2.2, 0, 1.0];
const MOUNTAIN: Vec3 = [HOME + 4.0, 0, -4.2];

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
	o1: cam([OFFER, 1.55, 6.4], [OFFER, 1.25, 0], 42),
	o2: cam([PED_PENNY[0] - 0.25, 1.35, PED_PENNY[2] + 1.6], [PED_PENNY[0], 1.15, PED_PENNY[2]], 34),
	k1: cam([HERO_O[0] + 0.1, 1.5, HERO_O[2] + 2.5], [HERO_O[0], 1.3, HERO_O[2]], 34),
	f1: cam([FRIEND_O[0] + 0.15, 1.5, FRIEND_O[2] + 2.5], [FRIEND_O[0], 1.3, FRIEND_O[2]], 34),
	f2: cam([FRIEND_O[0] - 0.15, 1.3, FRIEND_O[2] + 3.6], [FRIEND_O[0] - 0.2, 1.0, FRIEND_O[2] + 0.3], 38),
	d1: cam([HERO_H[0] + 0.2, 1.55, HERO_H[2] + 3.2], [HERO_H[0], 1.45, HERO_H[2]], 36),
	d1b: cam([HERO_H[0] + 0.15, 1.6, HERO_H[2] + 2.2], [HERO_H[0], 1.4, HERO_H[2]], 32),
	j1: cam([HOME - 1.0, 1.8, 6.6], [HOME - 1.0, 1.2, -0.4], 40),
	j2: cam([HOME - 0.4, 2.0, 7.4], [HOME - 0.4, 1.2, -0.8], 42),
	sf: cam([SAFE_H[0] - 0.3, 1.35, SAFE_H[2] + 3.8], [SAFE_H[0] + 0.2, 1.0, SAFE_H[2] - 0.3], 38),
	n1: cam([HOME - 0.5, 1.25, 4.8], [HOME - 0.5, 0.55, -1.1], 40),
	n2: cam([HOME - 0.5, 1.25, 4.8], [HOME - 0.5, 0.55, -1.1], 40),
	t1: cam([HERO_H[0] + 0.1, 1.64, HERO_H[2] + 1.7], head(HERO_H), 30),
	p1: cam([HOME + 2.9, 2.0, 7.6], [HOME + 3.0, 1.6, -0.8], 44),
	m1: cam([HERO_H[0] - 0.05, 1.55, HERO_H[2] + 2.6], [HERO_H[0] - 0.2, 1.4, HERO_H[2]], 34),
	m2: cam([HOME + 2.2, 3.4, 13.5], [HOME + 2.8, 3.4, -3.0], 46),
	w1: cam([HERO_H[0] + 0.1, 1.64, HERO_H[2] + 1.6], head(HERO_H), 30),
	e1: cam([HOME - 0.8, 1.75, 6.6], [HOME - 0.8, 1.0, -1.0], 40),
};

const laugh = (frame: number): Pose => ({
	...POSES.stand,
	spine: 0.45 + 0.08 * Math.sin(frame * 1.3),
	lArm: {fwd: 0.55, out: 0.25, bend: 1.7},
	rArm: {fwd: 0.55, out: 0.25, bend: 1.7},
	head: {turn: 0, tilt: -0.35},
	lift: 0.03 * Math.abs(Math.sin(frame * 0.9)),
});
const ouch: Pose = {...POSES.worried, spine: 0.4, rArm: {fwd: -0.6, out: 0.35, bend: 1.9}, lArm: {fwd: 0.3, out: 0.3, bend: 0.4}, head: {turn: 0.2, tilt: 0.1}};
const ride: Pose = {...POSES.sit, lArm: {fwd: 1.25, out: 0.25, bend: 0.2}, rArm: {fwd: 1.25, out: 0.25, bend: 0.2}, lift: -0.48};

/** Friend's coin mountain height (metres) by story beat — log-ish so day 28/31 hit hard. */
const mountainH = (shot: Shot, local: number) => {
	switch (shot) {
		case 'j2':
		case 'sf':
			return 0.12;
		case 'n1':
		case 'n2':
		case 't1':
			return 0.45;
		case 'p1':
			return lerp(0.45, 2.2, ease.back(span(local, 2, 10)));
		case 'm1':
			return 2.2;
		case 'm2':
			return lerp(2.2, 7.5, ease.out(span(local, 0, 22)));
		case 'w1':
		case 'e1':
			return 7.5;
		default:
			return 0;
	}
};

export const Penny3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	let c = push(CAMS[shot], ease.out(k), shot === 't1' ? 0.25 : 0.12);
	const shake = shot === 'p1' ? Math.max(0, 1 - local / 18) : shot === 'm2' ? Math.max(0, 1 - local / 24) * 1.4 : shot === 'w1' ? Math.max(0, 1 - local / 12) : shot === 'd1b' ? Math.max(0, 1 - local / 8) * 0.5 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};
	const atOffer = frame < cues.d1;

	// ── offer set state ──
	const cashTaken = frame >= cues.k1 + 6;
	const pennyTaken = frame >= cues.f1 + 4;
	const intoSafe = frame >= cueOf(tl, 'friend', 'tiny') + 2;

	// ── home set state ──
	const js1 = frame >= cues.j1 + 4;
	const js2 = frame >= cues.j2 + 4;
	const named = frame >= cueOf(tl, 'd27', 'name');
	const mh = mountainH(shot, local);
	const upgradeAt = cueOf(tl, 'safe', 'medium');
	const safeScale = frame < upgradeAt ? 0.32 : lerp(0.32, 0.6, ease.back(span(frame, upgradeAt, 8)));

	// ── hero ──
	let heroPos: Vec3 = HERO_H;
	let heroPose: Pose = POSES.stand;
	let heroFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry' = 'neutral';
	let heroFacing = 0;
	let heroHead: React.ReactNode = null;
	let heroBlink = false;
	let heroBag = false;
	if (shot === 'o1' || shot === 'o2') {
		heroPos = HERO_O;
		heroPose = mixPose(POSES.stand, POSES.point, 0.5);
		heroFacing = -0.5;
		heroFace = 'happy';
	} else if (shot === 'k1') {
		heroPos = HERO_O;
		heroPose = cashTaken ? POSES.holdMoney : POSES.point;
		heroFace = cashTaken ? 'smug' : 'happy';
		heroFacing = cashTaken ? 0 : -0.6;
		heroBag = cashTaken;
	} else if (shot === 'f1' || shot === 'f2') {
		heroPos = HERO_O;
		heroPose = laugh(frame);
		heroFace = 'happy';
		heroBag = true;
	} else if (shot === 'd1') {
		heroPose = laugh(frame);
		heroFace = 'happy';
	} else if (shot === 'd1b') {
		heroPose = ouch;
		heroFace = 'shocked';
	} else if (shot === 'j1') {
		heroPos = [HOME - 0.1, 0, 0.7];
		heroPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.1}, 0.5 + 0.5 * Math.sin(frame * 0.7));
		heroFace = 'happy';
		heroFacing = -0.3;
	} else if (shot === 'j2') {
		heroPose = POSES.cheer;
		heroFace = 'happy';
		heroHead = <Sunglasses />;
	} else if (shot === 'sf') {
		heroPos = [-100, 0, 0];
	} else if (shot === 'n1' || shot === 'n2') {
		heroPos = [HOME + 0.75, 0, 0.6];
		heroPose = shot === 'n2' ? POSES.point : POSES.smug;
		heroFace = 'smug';
		heroFacing = shot === 'n2' ? -1.3 : -0.3;
		heroHead = <Sunglasses />;
	} else if (shot === 't1') {
		heroPose = POSES.smug;
		heroFace = 'smug';
		heroHead = <Sunglasses />;
		heroBlink = local > 10 && local < 14;
	} else if (shot === 'p1') {
		heroPose = POSES.shocked;
		heroFace = 'shocked';
		heroFacing = 0.8;
	} else if (shot === 'm1') {
		heroPose = {...POSES.worried, rArm: {fwd: 0.6, out: 0.2, bend: 2.4}, head: {turn: 0.2, tilt: -0.1}};
		heroFace = 'worried';
	} else if (shot === 'm2') {
		heroPose = POSES.panic;
		heroFace = 'shocked';
		heroFacing = 0.5;
	} else if (shot === 'w1') {
		heroPose = POSES.shocked;
		heroFace = 'shocked';
	} else {
		heroPose = POSES.worried;
		heroFace = 'worried';
		heroFacing = -0.4;
		heroPos = [HOME - 0.2, 0, 1.3];
	}

	// ── friend ──
	let friendPos: Vec3 = FRIEND_H;
	let friendPose: Pose = POSES.stand;
	let friendFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry' = 'neutral';
	let friendFacing = -0.3;
	let friendHead: React.ReactNode = null;
	let friendOnSki = false;
	if (atOffer) {
		friendPos = FRIEND_O;
		if (shot === 'o1' || shot === 'o2' || shot === 'k1') {
			friendPose = POSES.stand;
			friendFace = 'neutral';
			friendFacing = 0.4;
		} else {
			friendPose = shot === 'f2' && intoSafe ? {...POSES.give, spine: 0.5} : POSES.holdMoney;
			friendFace = 'smug';
			friendFacing = 0;
		}
	} else if (shot === 'p1' || shot === 'm1' || shot === 'm2' || shot === 'w1') {
		friendPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.12}, 0.5 + 0.5 * Math.sin(frame * 0.7));
		friendFace = 'happy';
		friendHead = <Sunglasses />;
		friendPos = shot === 'm2' || shot === 'w1' ? [MOUNTAIN[0], mh, MOUNTAIN[2]] : FRIEND_H;
	} else if (shot === 'e1') {
		friendOnSki = true;
		friendHead = <Sunglasses />;
	} else if (shot === 'sf') {
		friendPose = frame >= upgradeAt + 4 ? POSES.cheer : POSES.point;
		friendFace = 'happy';
		friendFacing = -0.9;
	} else {
		friendPose = POSES.smug;
		friendFace = 'neutral';
	}

	// end: friend rides off on jet ski #1 towing #2
	const rideT = shot === 'e1' ? span(frame, cues.e1, 70) : 0;
	const rideX = lerp(POND[0] - 2.2, POND[0] + 2.4, ease.inOut(rideT));

	const friendChar = (pos: Vec3, facing: number, pose: Pose) => <Character position={pos} facing={facing} outfit="generic" top={FRIEND_TOP} hair="cap" pose={pose} expression={friendOnSki ? 'happy' : friendFace} headProp={friendHead} />;

	return (
		<Stage3D width={width} height={height} camera={c} look="day" fogNear={26} fogFar={80}>
			{/* ── the offer ── */}
			<group position={PED_CASH}>
				<Pedestal label="$1,000,000" width={0.8}>
					<group scale={0.95}>
						<CashPile level={cashTaken ? 0 : 1} width={0.62} depth={0.5} height={0.5} showEmpty={false} />
					</group>
				</Pedestal>
			</group>
			<group position={PED_PENNY}>
				<Pedestal label="1¢ × 2 DAILY" width={0.8}>{!pennyTaken ? <Penny radius={0.2} spin={Math.sin(frame * 0.08) * 0.6} glow={1} /> : null}</Pedestal>
			</group>
			{[OFFER - 6, OFFER + 6].map((x) => (
				<group key={x} position={[x, 0, -6]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}
			{heroBag ? (
				<group position={[HERO_O[0] + 0.02, 0.92, HERO_O[2] + 0.36]}>
					<MoneyBag scale={0.9} bounce={0.5 + 0.5 * Math.sin(frame * 0.35)} />
				</group>
			) : null}
			{atOffer && pennyTaken && !intoSafe ? (
				<group position={[FRIEND_O[0], 1.02, FRIEND_O[2] + 0.36]}>
					<Penny radius={0.07} spin={frame * 0.1} />
				</group>
			) : null}
			{shot === 'f2' || shot === 'f1' ? (
				<group position={[FRIEND_O[0] - 0.3, 0, FRIEND_O[2] + 0.5]} rotation={[0, 0.3, 0]}>
					<Safe open={intoSafe ? Math.max(0, 1 - span(frame, cueOf(tl, 'friend', 'tiny') + 6, 6)) : 1} contents={false} scale={0.32} spin={intoSafe ? frame * 0.3 : 0} />
				</group>
			) : null}
			{atOffer ? friendChar(friendPos, friendFacing, friendPose) : null}

			{/* ── a month later ── */}
			<group position={POND}>
				<Pond width={7} depth={3.2} frame={frame} />
			</group>
			{[HOME - 7, HOME + 7].map((x) => (
				<group key={x} position={[x, 0, -7]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}
			{js1 && shot !== 'e1' ? (
				<group position={JS1} rotation={[0, 0.12, 0]}>
					<JetSki name={named ? 'WINNER' : undefined} bob={Math.sin(frame * 0.25)} />
				</group>
			) : null}
			{js2 && shot !== 'e1' ? (
				<group position={JS2} rotation={[0, -0.1, 0]}>
					<JetSki name={named ? 'WINNER 2' : undefined} bob={Math.sin(frame * 0.25 + 1)} />
				</group>
			) : null}
			{shot === 'j1' ? (
				<group position={JS1}>
					<Puff t={span(local, 2, 18)} size={1.6} seed="js1" />
				</group>
			) : null}
			{shot === 'sf' ? (
				<group position={SAFE_H}>
					<Puff t={span(frame, upgradeAt, 16)} size={1.1} seed="safe" />
				</group>
			) : null}
			{shot === 'j2' ? (
				<group position={JS2}>
					<Puff t={span(local, 2, 18)} size={1.6} seed="js2" />
				</group>
			) : null}
			{shot === 'e1' ? (
				<>
					<group position={[rideX, 0.03, POND[2] + 0.1]}>
						<JetSki name="WINNER" bob={Math.sin(frame * 0.5)} spray={1} frame={frame} rider={friendChar([0, 0, 0], Math.PI / 2, ride)} />
					</group>
					<group position={[rideX - 2.6, 0.03, POND[2] - 0.2]}>
						<JetSki name="WINNER 2" bob={Math.sin(frame * 0.5 + 1)} spray={0.6} frame={frame} />
					</group>
				</>
			) : null}
			{!atOffer ? (
				<group position={SAFE_H} rotation={[0, -0.3, 0]}>
					<Safe open={0} contents={false} scale={safeScale} spin={shot === 'sf' ? frame * 0.2 : 0} />
				</group>
			) : null}
			{mh > 0 ? (
				<group position={MOUNTAIN}>
					<CoinMountain level={1} maxHeight={mh} frame={frame} />
				</group>
			) : null}
			{shot === 'm2' || shot === 'w1' ? (
				<group position={[MOUNTAIN[0] - 1.5, 0, MOUNTAIN[2] + 1.5]}>
					<MoneyRain frame={frame - cues.m2 + 25} area={{width: 12, depth: 5, top: 9}} density={1.4} coins={0.5} scale={2.6} fall={55} />
				</group>
			) : null}
			{!atOffer && !friendOnSki ? friendChar(friendPos, friendFacing, friendPose) : null}

			{/* hero */}
			<Character position={heroPos} facing={heroFacing} outfit="generic" top={HERO_TOP} hair="short" pose={heroPose} expression={heroFace} headProp={heroHead} blink={heroBlink} />
		</Stage3D>
	);
};
