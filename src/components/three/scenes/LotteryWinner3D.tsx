/**
 * FICTIONAL 3D comedy sketch: "The Lottery Winner" (bright day look, fast cuts).
 * One world, five little sets along X; every shot is keyed to a word of the narration.
 *   x = 0   home lawn: ticket, cash explosion, sitting on a pile of cash
 *   x = 30  the "crypto expert": rented supercar, sunglasses, gold watch
 *   x = 60  giant chart + coin: the advice, the all-in, the dream, the crash
 *   x = 90  bus stop: waiting, while the supercar drives past
 * Generic figures only; the chart and the money are illustrative.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, type Pose} from '../kit/Characters3D';
import {House} from '../kit/Buildings3D';
import {Banknote, CashPile, MoneyFlow, MoneyRain} from '../kit/Money3D';
import {BusStop, CryptoChart, CryptoCoin, GoldWatch, LotteryTicket, Mansion, Phone, Road, SportsCar, Sunglasses, ThoughtBubble, Yacht} from '../kit/Comedy3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';

export type LotteryWord = {scene: string; text: string; start: number; end: number};
export type LotteryTimeline = {fps: number; end: number; scenes: Record<string, number>; words: LotteryWord[]};

/** Frame (minus 2) where the first word of `scene` equal to `match` is spoken (fallback: scene start). */
export const cueOf = (tl: LotteryTimeline, scene: string, match?: string, nth = 0) => {
	if (!match) return tl.scenes[scene] ?? 0;
	const norm = (t: string) => t.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, '');
	const w = tl.words.filter((x) => x.scene === scene && norm(x.text) === match.toLowerCase())[nth];
	return w ? Math.max(0, w.start - 2) : (tl.scenes[scene] ?? 0);
};

export const SHOTS = ['win1', 'win2', 'win3', 'win4', 'inf1', 'inf2', 'inf3', 'inf4', 'adv1', 'adv2', 'adv3', 'inv1', 'inv2', 'inv3', 'cr1', 'cr2', 'cr3', 'cr4', 'af1', 'af2', 'af3', 'af4'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: LotteryTimeline): Record<Shot, number> => ({
	win1: 0,
	win2: cueOf(tl, 'win', "you're"),
	win3: cueOf(tl, 'win', 'no'),
	win4: cueOf(tl, 'quit'),
	inf1: cueOf(tl, 'influencer'),
	inf2: cueOf(tl, 'influencer', "he's"),
	inf3: cueOf(tl, 'influencer', 'a', 1),
	inf4: cueOf(tl, 'influencer', 'and'),
	adv1: cueOf(tl, 'advice'),
	adv2: cueOf(tl, 'advice', 'you'),
	adv3: cueOf(tl, 'advice', 'obviously'),
	inv1: cueOf(tl, 'invest'),
	inv2: cueOf(tl, 'invest', 'every'),
	inv3: cueOf(tl, 'invest', 'genius'),
	cr1: cueOf(tl, 'crash'),
	cr2: cueOf(tl, 'crash', 'your'),
	cr3: cueOf(tl, 'crash', 'ouch'),
	cr4: cueOf(tl, 'refresh'),
	af1: cueOf(tl, 'after'),
	af2: cueOf(tl, 'after', "he's"),
	af3: cueOf(tl, 'after', "you're"),
	af4: cueOf(tl, 'late'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'win1');

// ── sets ──
const HOME: Vec3 = [0, 0, 0];
const INF = 30;
const CHART = 60;
const BUS = 90;
const HERO_TOP = '#3FA7F5';
const CAR: Vec3 = [INF, 0, -1.1];
const INFLUENCER: Vec3 = [INF + 1.4, 0, 0.85];
const HERO_C: Vec3 = [CHART + 1.9, 0, 0.7];
const PILE_C: Vec3 = [CHART + 1.0, 0, 0.15];
const COIN: Vec3 = [CHART - 0.1, 0.9, -1.55];
const BUBBLE: Vec3 = [CHART + 2.9, 3.55, 0.2];

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const CAMS: Record<Shot, Cam> = {
	win1: cam([0.3, 1.45, 3.2], [0.02, 1.28, 0], 38),
	win2: cam([0.2, 2.3, 7.2], [0, 1.6, -1], 42),
	win3: cam([1.3, 2.0, 5.6], [0, 1.6, 0], 38),
	win4: cam([0.75, 2.4, 3.4], [0.05, 2.2, 0], 34),
	inf1: cam([INF + 1.2, 1.6, 6.4], [INF + 0.9, 1.0, 0], 36),
	inf2: cam([INF + 3.6, 0.55, 3.4], [INF - 0.2, 0.75, -1.1], 42),
	inf3: cam([INF + 2.0, 1.6, 3.7], [INF + 1.3, 1.45, 0.85], 30),
	inf4: cam([INF + 1.6, 1.68, 2.75], [INF + 1.4, 1.62, 0.85], 30),
	adv1: cam([CHART - 0.3, 2.3, 9.2], [CHART - 0.4, 1.8, -1.0], 48),
	adv2: cam([CHART + 3.4, 1.75, 4.4], [CHART + 1.4, 1.55, 0], 40),
	adv3: cam([HERO_C[0] + 0.15, 1.68, HERO_C[2] + 1.55], [HERO_C[0], 1.63, HERO_C[2]], 28),
	inv1: cam([CHART + 3.2, 2.5, 7.2], [CHART + 0.4, 1.1, -0.6], 42),
	inv2: cam([HERO_C[0] + 0.25, 1.35, HERO_C[2] + 1.9], [HERO_C[0] - 0.35, 1.2, HERO_C[2] + 0.2], 32),
	inv3: cam([CHART + 2.2, 2.9, 9.4], [CHART + 2.4, 2.6, 0.3], 42),
	cr1: cam([CHART + 0.6, 2.8, 10.5], [CHART + 0.2, 1.7, -1.4], 46),
	cr2: cam([BUBBLE[0] - 0.3, BUBBLE[1] - 0.2, 6.4], [BUBBLE[0], BUBBLE[1] - 0.1, BUBBLE[2]], 38),
	cr3: cam([HERO_C[0] + 0.15, 1.68, HERO_C[2] + 1.55], [HERO_C[0], 1.63, HERO_C[2]], 28),
	cr4: cam([HERO_C[0] - 0.5, 1.72, HERO_C[2] + 2.6], [HERO_C[0], 1.6, HERO_C[2]], 40),
	af1: cam([INF + 3.2, 2.6, 6.4], [INF, 1.2, -1.0], 32),
	af2: cam([INF + 2.6, 2.3, 4.4], [INF - 0.3, 1.15, -0.9], 32),
	af3: cam([BUS + 0.5, 1.75, 7.0], [BUS + 0.1, 1.1, 0], 40),
	af4: cam([BUS - 0.7, 1.35, 3.6], [BUS, 0.95, -0.8], 36),
};

const nod = (frame: number, amt = 0.28): Pose => ({...POSES.stand, head: {turn: 0, tilt: 0.05 + amt * Math.max(0, Math.sin(frame * 0.55))}});
const checkWatch: Pose = {...POSES.smug, lArm: {fwd: 1.25, out: 0.25, bend: 1.55, twist: 1.1}};
const thumbs: Pose = {...POSES.stand, rArm: {fwd: 1.0, out: 0.35, bend: 1.2, twist: 0.6}};
const phoneArm = {fwd: 0.85, out: 0.15, bend: 1.2};
const slump: Pose = {...POSES.sit, spine: 0.38, head: {turn: 0, tilt: 0.38}, lArm: {fwd: 0.35, out: 0.1, bend: 0.4}, rArm: {fwd: 0.35, out: 0.1, bend: 0.4}};

export const LotteryWinner3D: React.FC<{width: number; height: number; tl: LotteryTimeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const million = cueOf(tl, 'win', 'million');

	// camera: a gentle push in every shot, plus a shake on the crash
	let c = push(CAMS[shot], ease.out(k));
	const shake = shot === 'cr1' ? Math.max(0, 1 - local / 26) : shot === 'win1' && frame >= million ? Math.max(0, 1 - (frame - million) / 12) * 0.6 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.09 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.07 * shake, c.position[2]]};

	// ── state ──
	const scratched = shot === 'win1' ? ease.inOut(span(frame, 0, Math.max(1, million - 2))) : 1;
	const exploded = frame >= million;
	const chartUp = ease.inOut(span(frame, cues.adv1, Math.max(10, cues.adv3 - cues.adv1)));
	const crashT = frame >= cues.cr1 ? span(frame, cues.cr1 + 2, 16) : 0;
	const sinkT = frame >= cues.cr1 ? ease.in(span(frame, cues.cr1 + 12, 22)) : 0;
	const pileLevel = frame < cues.inv1 ? 1 : 1 - ease.inOut(span(frame, cues.inv1 + 4, Math.max(12, cues.inv2 - cues.inv1 - 4)));
	const bubblePop = shot === 'inv3' ? ease.back(span(local, 0, 10)) : shot === 'cr2' ? 1 : 0;
	const mansionGone = shot === 'cr2' ? ease.in(span(local, 4, 8)) : 0;
	const yachtGone = shot === 'cr2' ? ease.in(span(local, 14, 8)) : 0;
	const alarm = shot === 'cr1' ? 0.6 * Math.max(0, 1 - local / 30) : 0;

	// hero
	let heroPos: Vec3 = HOME;
	let heroPose: Pose = POSES.stand;
	let heroFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' = 'neutral';
	let heroFacing = 0;
	let heroRight: React.ReactNode = null;
	let heroLeft: React.ReactNode = null;
	let heroHead: React.ReactNode = null;
	let heroBlink = false;
	if (shot === 'win1') {
		heroPose = exploded ? mixPose(POSES.holdMoney, POSES.cheer, ease.out(span(frame, million, 6))) : POSES.holdMoney;
		heroFace = exploded ? 'shocked' : 'neutral';
		heroRight = (
			<group rotation={[1.5, 0, 0]} position={[0, -0.1, 0]}>
				<LotteryTicket scratched={scratched} scale={1.25} />
			</group>
		);
	} else if (shot === 'win2') {
		heroPose = mixPose(POSES.cheer, POSES.shocked, 0.3 + 0.3 * Math.sin(frame * 0.4));
		heroFace = 'happy';
		heroHead = <Sunglasses />;
	} else if (shot === 'win3') {
		heroPos = [0, 1.1, 0];
		heroPose = {...POSES.sit, lArm: {fwd: 0.2, out: 1.9, bend: 2.3, twist: 1.57}, rArm: {fwd: 0.2, out: 1.9, bend: 2.3, twist: 1.57}, spine: -0.12};
		heroFace = 'smug';
		heroHead = <Sunglasses />;
	} else if (shot === 'win4') {
		heroPos = [0, 1.1, 0];
		heroPose = {...POSES.sit, rArm: phoneArm, lArm: {fwd: 0.2, out: 1.9, bend: 2.3, twist: 1.57}, spine: -0.08, head: {turn: 0, tilt: 0.12}};
		heroFace = 'smug';
		heroHead = <Sunglasses />;
		heroRight = (
			<group scale={1.8}>
				<Phone />
			</group>
		);
	} else if (shot.startsWith('adv') || shot.startsWith('inv') || shot.startsWith('cr')) {
		heroPos = HERO_C;
		heroFacing = shot === 'adv1' || shot === 'adv2' ? -0.75 : shot.startsWith('inv') && shot !== 'inv3' ? -1.9 : 0;
		if (shot === 'adv1' || shot === 'adv2') {
			heroPose = nod(frame);
			heroFace = 'happy';
		} else if (shot === 'adv3') {
			heroPose = POSES.stand;
			heroFace = 'neutral';
			heroBlink = local > 8 && local < 12;
		} else if (shot === 'inv1') {
			heroPose = mixPose(POSES.give, POSES.holdMoney, 0.5 + 0.5 * Math.sin(frame * 0.6));
			heroFace = 'happy';
		} else if (shot === 'inv2') {
			heroPose = POSES.give;
			heroFace = 'happy';
			heroRight = local < 10 ? <Banknote scale={2.2} /> : null;
		} else if (shot === 'inv3') {
			heroPose = POSES.smug;
			heroFace = 'smug';
			heroHead = <Sunglasses />;
		} else if (shot === 'cr1') {
			heroPose = POSES.shocked;
			heroFace = 'shocked';
		} else if (shot === 'cr2') {
			heroPose = POSES.worried;
			heroFace = 'worried';
		} else if (shot === 'cr4') {
			heroPose = {...POSES.worried, rArm: phoneArm, head: {turn: 0, tilt: 0.3}};
			heroFace = 'worried';
			heroRight = (
				<group scale={1.8}>
					<Phone />
				</group>
			);
		} else {
			heroPose = POSES.panic;
			heroFace = 'shocked';
		}
	} else if (shot === 'af3' || shot === 'af4') {
		heroPos = [BUS, 0.04, -0.82];
		heroPose = slump;
		heroFace = 'worried';
	} else {
		heroPos = [-100, 0, 0]; // off stage
	}

	// influencer
	const inCar = shot === 'af1' || shot === 'af2' || shot === 'af3' || shot === 'af4';
	let infPose: Pose = POSES.smug;
	if (shot === 'inf3') infPose = checkWatch;
	if (shot === 'adv1' || shot === 'adv2') infPose = POSES.point;
	if (inCar) infPose = shot === 'af1' ? {...thumbs, lLeg: POSES.sit.lLeg, rLeg: POSES.sit.rLeg, lift: POSES.sit.lift} : {...POSES.sit, rArm: {fwd: 1.1, out: 0.3, bend: 0.4}};
	const influencer = (pos: Vec3, facing: number) => (
		<Character
			position={pos}
			facing={facing}
			outfit="generic"
			top="#1B1B1F"
			hair="short"
			pose={infPose}
			expression="smug"
			headProp={<Sunglasses />}
			leftHand={<GoldWatch sparkle={shot === 'inf3' ? (local % 14) / 14 : 0} />}
		/>
	);

	// the supercar drives past the bus stop in the last shot
	const zoom = shot === 'af3' ? span(local, 4, 40) : 0;
	const busCar: Vec3 = [lerp(BUS - 3.6, BUS + 3.6, zoom), 0, 2.4];

	return (
		<Stage3D width={width} height={height} camera={c} look="day" alarm={alarm} fogNear={26} fogFar={70}>
			{/* ── home lawn ── */}
			<group position={[0, 0, -4.2]} scale={2.3}>
				<House lightsOn={0.3} frame={frame} />
			</group>
			{[-6, 6].map((x) => (
				<group key={x} position={[x, 0, -6]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}
			{shot === 'win3' || shot === 'win4' ? (
				<group position={[0, 0, 0]} scale={1.25}>
					<CashPile level={1} width={1.2} depth={0.9} height={0.9} />
				</group>
			) : null}
			{exploded && frame < cues.inf1 ? (
				<MoneyRain frame={frame - million + 30} area={{width: 7, depth: 4, top: 4.5}} density={shot === 'win1' ? 2.2 : 1.4} coins={0.2} scale={2.4} fall={50} />
			) : null}

			{/* ── the "crypto expert" ── */}
			<group position={CAR}>
				<SportsCar scale={0.72} sticker={shot === 'inf2' ? 'RENTED' : undefined} driver={inCar && shot !== 'af3' ? influencer([0, 0, 0], Math.PI / 2) : undefined} />
			</group>
			{!inCar && shot.startsWith('inf') ? influencer(INFLUENCER, -0.35) : null}
			{[INF - 5, INF + 5].map((x) => (
				<group key={x} position={[x, 0, -6]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}

			{/* ── chart set ── */}
			<group position={[CHART, 0, -2.6]}>
				<CryptoChart progress={frame < cues.adv1 ? 0 : chartUp} crash={crashT} sink={sinkT} />
			</group>
			<group position={[COIN[0], COIN[1] - sinkT * 2.2, COIN[2]]}>
				<CryptoCoin spin={Math.sin(frame * 0.05) * 0.4} />
			</group>
			{shot.startsWith("adv") ? influencer([CHART - 2.3, 0, 0.5], 0.75) : null}
			<group position={PILE_C} scale={1.1}>
				<CashPile level={pileLevel} showEmpty={false} />
			</group>
			{shot === 'inv1' ? (
				<MoneyFlow from={[PILE_C[0], 0.9, PILE_C[2]]} to={[COIN[0] + 0.2, COIN[1], COIN[2] + 0.2]} frame={frame} start={cues.inv1 + 2} count={30} interval={2} flight={18} lift={1.4} scale={3} />
			) : null}
			{shot === 'inv2' ? (
				<MoneyFlow from={[HERO_C[0] - 0.45, 1.2, HERO_C[2] + 0.2]} to={[COIN[0] + 0.2, COIN[1], COIN[2] + 0.2]} frame={frame} start={cues.inv2 + 10} count={1} interval={1} flight={22} lift={1.2} scale={3} />
			) : null}
			{bubblePop > 0 ? (
				<group position={BUBBLE}>
					<ThoughtBubble pop={bubblePop} width={2.6} tail={[-0.95, -1.45, 0]}>
						<group position={[-0.55, -0.35, 0.3]} rotation={[0.25, 0.5, 0]} scale={0.42 * (1 - mansionGone)}>
							<Mansion />
						</group>
						<group position={[0.75, -0.4, 0.3]} rotation={[0.35, -0.5, 0]} scale={0.3 * (1 - yachtGone)}>
							<Yacht bob={Math.sin(frame * 0.2)} />
						</group>
					</ThoughtBubble>
				</group>
			) : null}

			{/* ── bus stop ── */}
			<group position={[BUS, 0, 0]}>
				<Road length={70} width={3.6} />
			</group>
			<group position={[BUS, 0.12, -0.6]}>
				<BusStop />
			</group>
			{[BUS - 6, BUS + 6].map((x) => (
				<group key={x} position={[x, 0, -5]} scale={2}>
					<House lightsOn={0.2} frame={frame} />
				</group>
			))}
			{shot === 'af3' ? (
				<group position={busCar}>
					<SportsCar scale={0.72} wheelSpin={frame * 0.9} driver={influencer([0, 0, 0], Math.PI / 2)} />
				</group>
			) : null}

			{/* hero */}
			<Character position={heroPos} facing={heroFacing} outfit="generic" top={HERO_TOP} hair="short" pose={heroPose} expression={heroFace} rightHand={heroRight} leftHand={heroLeft} headProp={heroHead} blink={heroBlink} />
		</Stage3D>
	);
};
