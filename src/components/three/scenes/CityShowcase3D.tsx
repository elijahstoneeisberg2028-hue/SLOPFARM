/**
 * City upgrade showcase: every new piece in short labelled sections on the street set, so each one can be judged
 * on its own. Same hero, same Chewbert as the episodes (lowPoly stage, stock Character + Chewbert).
 * Sections are listed in SECTIONS (title, item numbers from the upgrade list, length, camera, scene, sounds).
 */
import React from 'react';
import {Stage3D} from '../kit/Stage3D';
import {Street, StoreRow, StreetLamp, StreetTree, Hydrant, roomStage, B} from '../kit/Rooms3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {handheld, toStage, cameraBlur, mix, type Cam} from '../kit/CameraFX';
import {POLISH} from '../kit/Style3D';
import {CITY_STAGE} from '../kit/City3D';
import {Lightning} from '../kit/Retro3D';
import type {Vec3} from '../kit/materials';
import {
	ChainReaction, dominoLine, chainTimes, TowerTopple, PiggySmash, Shatter, BreakWall, throwTo, CoinPour, CoinSpill, RollingCoin,
	WreckingBall, wreckHitFrame, SwingingSign, CrashCar, BoxCar, Fountain, Puddle, Splash, Flag, BlowingLeaves, UmbrellaFlip,
	PaperFall, Confetti, flyFixed, pm,
} from '../kit/PhysicsPlus';
import {
	floppyFall, DizzyStars, doubleTake, withHead, runPlus, jumpTo, slideAlong, climbUp, sequence, Rider, CrowdSim, goatTrot,
	headbutt, ChewbertActor, goatStill, lipSync, idle,
} from '../kit/MotionPlus';
import {walkPath} from '../kit/Motion3D';
import {
	timeOfDay, NeonSign, LitWindows, TrashCan, Cone, Mailbox, FoodCart, ParkedScooter, BenchSitter, Pigeons, Dog, Cat, Rain, Snow,
	lightningFlash, PawnShop, CryptoATM, LotteryKiosk, Billboard, WindowRoom, TILT_SHIFT, tiltCam, Suburb, Beach, Industrial,
	CarAlarm, hitFramesAlong, FarShadows, Lod,
} from '../kit/CityLife';
import {chaseCam, crashZoom, skyDive, windowPush, shakeFor, punchSlowmo, loopFrame, loopCam} from '../kit/CameraPlus';
import {FreezeLabel, MeanwhileCard, FlashWhite, Scoreboard, GrowingStack, LOSER, payoff, SpotRing} from '../kit/Overlays';
import type {Hit} from '../kit/SoundMap';

const W = 1080;
const H = 1920;
const S = 0.14; // sidewalk height
const STREET_STAGE = {...roomStage('street', 'day'), polish: POLISH};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (k: number) => {
	const t = clamp01(k);
	return t * t * (3 - 2 * t);
};
const cam = (p: Vec3, t: Vec3, fov = 48): Cam => ({p, t, fov});
const Hero: React.FC<{p: Vec3; facing: number; pose?: Pose; expression?: Expression; frame: number; talk?: number; rot?: Vec3; squash?: number}> = ({p, facing, pose = POSES.stand, expression = 'happy', frame, talk = 0, rot, squash}) =>
	rot ? (
		<group position={p} rotation={[0, facing, 0]}>
			<group position={[0, 0.9, 0]} rotation={rot}>
				<Character {...HERO} position={[0, -0.9, 0]} facing={0} pose={pose} expression={expression} blink={frame % 70 > 66} talk={talk} squash={squash} />
			</group>
		</group>
	) : (
		<Character {...HERO} position={p} facing={facing} pose={pose} expression={expression} blink={frame % 70 > 66} talk={talk} squash={squash} />
	);

export type Section = {
	title: string;
	items: string;
	len: number;
	stage?: (f: number) => Record<string, unknown>;
	cam: (f: number) => Cam;
	body: (f: number) => React.ReactNode;
	overlay?: (f: number) => React.ReactNode;
	hits?: Hit[];
};

/* ───────── 1 + 9: chain reaction into a toppling tower ───────── */
const DOM = dominoLine([-3, S, -4.6], [2, S, -4.6], 14, 0.5);
const DOM_T = chainTimes(DOM, 22);
const TOPPLE_AT = DOM_T[DOM_T.length - 1]! + 12;
const chain: Section = {
	title: 'CHAIN REACTIONS',
	items: '1 · 9 · 15',
	len: 130,
	cam: (f) => cam([0.6 + f * 0.01, 1.5, -1.2], [-0.2 + f * 0.012, 0.45, -4.6], 46),
	body: (f) => (
		<>
			<Street clear />
			<Hero p={[-3.7, S, -4.6]} facing={Math.PI / 2} pose={f < 16 ? POSES.stand : f < 26 ? POSES.point : POSES.cheer} expression={f > 26 ? 'happy' : 'smug'} frame={f} />
			<ChainReaction items={DOM} frame={f} at={22} />
			<TowerTopple base={[2.6, S, -4.6]} n={7} size={[0.45, 0.28, 0.45]} frame={f} at={TOPPLE_AT} dir={0} />
		</>
	),
	hits: [{at: 22, mat: 'domino'}, {at: TOPPLE_AT + 14, mat: 'wood', speed: 6}],
};

/* ───────── 2 + 11: breaking things, throwing ───────── */
const breaking: Section = {
	title: 'THINGS BREAK',
	items: '2 · 11 · 25',
	len: 120,
	cam: (f) => cam([0.4, 1.7, 0.4], [0.3, 0.9, -4.8], 50),
	body: (f) => {
		const coin = throwTo([-0.6, 1.3, -4.0], [0.7, 1.25, -4.7], 12, f, 38, [20, 0, 0]);
		const hb = headbutt(f, 74);
		const goat = {...goatStill([2.9, S, -3.6], Math.PI + 0.25), lunge: hb.lunge, headTilt: hb.headTilt};
		return (
			<>
				<Street clear />
				<B p={[-1.7, 0.55, -4.7]} s={[0.7, 0.8, 0.6]} c="#8B5A35" />
				<PiggySmash center={[-1.7, 1.2, -4.7]} frame={f} at={18} ground={S} />
				<Hero p={[-0.9, S, -3.9]} facing={-0.4} pose={f < 16 ? POSES.stand : f < 36 ? POSES.shocked : f < 46 ? POSES.give : POSES.stand} expression={f < 16 ? 'smug' : 'shocked'} frame={f} />
				{f > 38 && f < 50 ? (
					<mesh position={coin.p} rotation={coin.r} material={pm('#E7C14A', 0.25, 0.9)}>
						<cylinderGeometry args={[0.06, 0.06, 0.015, 14]} />
					</mesh>
				) : null}
				<Shatter center={[0.7, 1.25, -4.75]} size={0.9} frame={f} at={50} glass ground={S} />
				<BreakWall center={[2.9, S, -5.2]} w={2.2} h={1.8} frame={f} at={77} hit={[0, 0.7, 0]} radius={0.8} />
				<ChewbertActor m={goat} frame={f} face={f > 76 ? 'smug' : 'neutral'} />
			</>
		);
	},
	hits: [{at: 18, mat: 'coin', speed: 6}, {at: 18, mat: 'pop'}, {at: 50, mat: 'glass'}, {at: 77, mat: 'wood', speed: 8}],
};

/* ───────── 3 + 17: money that pours, spills and rolls ───────── */
const money: Section = {
	title: 'MONEY SPILLS',
	items: '3 · 17',
	len: 120,
	cam: (f) => cam([0.2 - f * 0.004, 1.2, -1.6], [0.1, 0.35, -4.6], 44),
	body: (f) => (
		<>
			<Street clear />
			<CoinPour from={[-1.3, 2.2, -4.6]} to={[-1.3, S, -4.6]} frame={f} at={4} dur={60} />
			<CoinSpill center={[1.0, S, -4.6]} frame={f} at={66} />
			<RollingCoin p0={[1.0, S + 0.06, -4.4]} v0={[1.6, 0, 1.4]} frame={f} at={68} radius={0.06} />
			<RollingCoin p0={[1.0, S + 0.06, -4.6]} v0={[-1.2, 0, 1.6]} frame={f} at={70} radius={0.06} />
		</>
	),
	hits: [{at: 4, mat: 'coins'}, {at: 66, mat: 'coins'}, {at: 70, mat: 'coin'}],
};

/* ───────── 4 + 20: double take, floppy fall, dizzy stars ───────── */
const fallSec: Section = {
	title: 'DOUBLE TAKE + FLOPPY FALL',
	items: '4 · 19 · 20',
	len: 150,
	cam: (f) => cam([1.6, 1.6, -0.6], [-0.4, 0.9, -4.4], 46),
	body: (f) => {
		const w = walkPath([[-4, S, -4.4], [-0.6, S, -4.4]], f, 0, {speed: 1.4});
		const dt = doubleTake(f, 34, -1);
		let p: Vec3 = w.position;
		let pose = withHead(w.pose, dt.turn);
		let expr: Expression = dt.expression === 'neutral' ? 'happy' : dt.expression;
		let rot: Vec3 | undefined;
		let dizzy = 0;
		let down = false;
		if (f >= 70) {
			const m = floppyFall(w.position, w.facing, f, 72);
			p = m.position;
			pose = m.pose;
			rot = m.rot;
			dizzy = m.dizzy;
			down = m.down;
			expr = f < 84 ? 'shocked' : 'worried';
		}
		return (
			<>
				<Street clear />
				<mesh position={[0.15, S + 0.01, -4.4]} rotation={[-Math.PI / 2, 0, 0.6]} material={pm('#F5D23A', 0.6)}>
					<planeGeometry args={[0.28, 0.12]} />
				</mesh>
				<Hero p={p} facing={w.facing} pose={pose} expression={expr} frame={f} rot={rot} squash={dt.squash} />
				<DizzyStars p={[p[0], p[1] + (down ? 0.35 : 1.95), p[2]]} frame={f} k={dizzy} />
			</>
		);
	},
	hits: [{at: 52, mat: 'pop'}, {at: 54, mat: 'body'}],
};

/* ───────── 5 + 25 + 31: Chewbert's path of damage ───────── */
const GOAT_PATH: Vec3[] = [[-6, S, -4.2], [-1.5, S, -4.7], [2.5, S, -4.2], [7, S, -4.5]];
const CLUTTER: Vec3[] = [[-3.2, S, -4.5], [0.4, S, -4.5], [3.4, S, -4.3]];
const GOAT_HITS = hitFramesAlong(GOAT_PATH, 6, 2.6, CLUTTER);
const goatAt = (f: number) => goatTrot(GOAT_PATH, f, 6, {speed: 2.6});
const damage: Section = {
	title: "CHEWBERT'S PATH OF DAMAGE",
	items: '5 · 25 · 31',
	len: 150,
	cam: (f) => {
		const g = goatAt(f).position;
		return cam([g[0] + 1.2, 1.3, -1.4], [g[0] + 0.6, 0.6, -4.4], 48);
	},
	body: (f) => {
		const g = goatAt(f);
		const lunge = Math.max(...GOAT_HITS.map((h) => headbutt(f, h - 2).lunge));
		const tilt = Math.max(...GOAT_HITS.map((h) => headbutt(f, h - 2).headTilt));
		return (
			<>
				<Street clear />
				<Cone p={CLUTTER[0]!} frame={f} hitAt={GOAT_HITS[0]} dir={Math.PI / 2} />
				<TrashCan p={CLUTTER[1]!} frame={f} hitAt={GOAT_HITS[1]} dir={Math.PI / 2} />
				<Mailbox p={CLUTTER[2]!} frame={f} hitAt={GOAT_HITS[2]} dir={Math.PI / 2} />
				<ParkedScooter p={[5.4, S, -5.3]} />
				<FoodCart p={[-4.5, S, -5.6]} frame={f} />
				<ChewbertActor m={{...g, lunge, headTilt: g.headTilt + tilt}} frame={f} face={f > GOAT_HITS[0]! ? 'smug' : 'chew'} />
				<CrowdSim n={6} center={[0, S, -5.6]} area={[14, 1]} frame={f} events={GOAT_HITS.map((h) => ({at: h, mode: 'stare' as const, focus: CLUTTER[GOAT_HITS.indexOf(h)]}))} seed="dmg" />
			</>
		);
	},
	hits: [{at: GOAT_HITS[0]!, mat: 'pop'}, {at: GOAT_HITS[1]!, mat: 'metal', speed: 4}, {at: GOAT_HITS[2]!, mat: 'metal', speed: 6}],
};

/* ───────── 6 + 40 + 47: punchline slow motion, crash zoom, freeze label ───────── */
const slow: Section = {
	title: 'SLOW-MO PUNCHLINE + FREEZE',
	items: '6 · 18 · 40 · 47',
	len: 140,
	cam: (f) => crashZoom(cam([0.9, 1.7, -2.2], [0, 1.6, -4.4], 46), f, 30, {ratio: 0.6, push: 0.25}),
	body: (f) => {
		const frozen = f >= 70 && f < 110;
		const t = punchSlowmo(frozen ? 70 : f < 110 ? f : f - 40, 30, {dur: 26, rate: 0.2}).t;
		const c = flyFixed([0.32, 1.35, -4.2], [0, 4.0, 0], t, 18, {ground: S + 0.01, spin: [28, 0, 0], bounce: 0.3});
		return (
			<>
				<Street clear />
				<Hero p={[0, S, -4.4]} facing={0.1} pose={t < 18 ? POSES.give : mixPose(POSES.stand, POSES.shocked, smooth((t - 38) / 6))} expression={t < 38 ? 'smug' : 'shocked'} frame={f} />
				<mesh position={c.p} rotation={c.r} material={pm('#E7C14A', 0.2, 0.95)} castShadow>
					<cylinderGeometry args={[0.07, 0.07, 0.016, 18]} />
				</mesh>
			</>
		);
	},
	overlay: (f) => <FreezeLabel frame={f} at={70} dur={40} text="THIS COIN WAS STEVE'S RENT" sub="(it landed tails)" />,
	hits: [{at: 18, mat: 'coin', speed: 8}, {at: 70, name: 'scratch', vol: 0.6}],
};

/* ───────── 7 + 24 + 32 + 43: the city reacts ───────── */
const CRASH = 34;
const reacts: Section = {
	title: 'THE CITY REACTS',
	items: '7 · 14 · 24 · 32 · 43',
	len: 150,
	cam: (f) => shakeFor(cam([6.5, 3.4, 7], [0, 0.9, -2.5], 52), f, CRASH, 1200, 10),
	body: (f) => (
		<>
			<Street clear />
			<Hydrant p={[1.0, S, -3.8]} />
			<CrashCar from={[-14, 0, -2.2]} to={[-0.8, 0, -2.2]} frame={f} at={CRASH} drive={28} color="#C0392B" />
			<CarAlarm p={[5.5, 0, -2.3]} frame={f} at={CRASH + 4} />
			<Pigeons center={[2.4, S, -5.2]} frame={f} scatterAt={CRASH + 2} from={[-0.8, 0, -2.2]} />
			<Dog pts={[[8, S, -5.4], [3.5, S, -5.4]]} frame={f} start={0} speed={1.6} barks={[CRASH + 8, CRASH + 20]} />
			<Cat p={[-2.0, 2.6, -6.4]} frame={f} look={[-0.8, 0, -2.2]} facing={0} />
			<BenchSitter p={[-3.6, S, -5.7]} frame={f} lookAt={CRASH + 3} />
			<CrowdSim n={10} center={[0, S, -5.2]} area={[16, 1.4]} frame={f} events={[{at: 0, mode: 'stroll'}, {at: CRASH, mode: 'stare', focus: [-0.8, 0, -2.2]}, {at: CRASH + 50, mode: 'flee', focus: [-0.8, 0, -2.2]}]} seed="react" />
		</>
	),
	hits: [{at: CRASH, mat: 'car', speed: 12}, {at: CRASH + 2, mat: 'birds'}, {at: CRASH + 4, mat: 'horn'}, {at: CRASH + 8, mat: 'dog'}, {at: CRASH + 20, mat: 'dog'}],
};

/* ───────── 21 + 22 + 28 + 39: run, jump, slide, climb, with a chase cam ───────── */
const RUN_PTS: Vec3[] = [[-7, S, -4.2], [-2, S, -4.2], [0.8, S, -5.0]];
const CRATE: Vec3 = [2.2, S + 0.6, -5.0];
const LADDER: Vec3 = [5.4, S, -5.6];
const parkour = (f: number) => {
	const run = runPlus(RUN_PTS, f, 0, {speed: 6});
	const jump = jumpTo(RUN_PTS[2]!, CRATE, f, 46, {height: 0.6, air: 14});
	const slide = slideAlong(CRATE, [5.0, S, -5.0], f, 66, 22);
	const climb = climbUp(LADDER, 2.2, Math.PI, f, 96, 40);
	return sequence(f, [[0, run], [42, jump], [64, slide], [92, climb]]);
};
const parkourSec: Section = {
	title: 'RUN · JUMP · SLIDE · CLIMB',
	items: '21 · 22 · 28 · 39',
	len: 150,
	cam: (f) => chaseCam((x) => parkour(x).position, (x) => parkour(x).facing, f, {back: 4.2, up: 1.4, lag: 7, side: 2.2, fov: 52}),
	body: (f) => {
		const m = parkour(f);
		return (
			<>
				<Street clear />
				<B p={[2.2, S + 0.3, -5.0]} s={[0.9, 0.6, 0.9]} c="#B88A55" />
				<B p={[3.6, S + 0.3, -5.0]} s={[2.4, 0.04, 0.06]} c="#9AA0A6" />
				{[-1, 1].map((s) => <B key={s} p={[LADDER[0] + s * 0.25, S + 1.4, LADDER[2] - 0.15]} s={[0.05, 2.8, 0.05]} c="#C9CED3" />)}
				{Array.from({length: 9}, (_, i) => <B key={i} p={[LADDER[0], S + 0.25 + i * 0.3, LADDER[2] - 0.15]} s={[0.5, 0.04, 0.04]} c="#C9CED3" />)}
				<Hero p={m.position} facing={m.facing} pose={m.pose} expression={f < 90 ? 'happy' : 'worried'} frame={f} rot={m.rot} squash={m.squash} />
			</>
		);
	},
	hits: [{at: 60, mat: 'pop'}, {at: 66, name: 'swish', vol: 0.5}],
};

/* ───────── 23: riding things ───────── */
const rides: Section = {
	title: 'BIKES · SCOOTERS · CARTS · CARS',
	items: '23',
	len: 130,
	cam: (f) => cam([1.5 - f * 0.01, 3.2, 8.5], [0, 0.8, -1.5], 54),
	body: (f) => (
		<>
			<Street clear />
			<Rider kind="bike" pts={[[-10, 0, 1.6], [10, 0, 1.6]]} frame={f} start={0} speed={4} character={HERO} />
			<Rider kind="scooter" pts={[[9, S, -4.4], [-9, S, -4.4]]} frame={f} start={10} speed={3} character={{top: '#56CCF2', hair: 'beanie'}} />
			<Rider kind="cart" pts={[[-9, S, -5.4], [9, S, -5.4]]} frame={f} start={25} speed={3.4} character={LOSER} expression="shocked" />
			<Rider kind="car" pts={[[16, 0, -1.6], [-16, 0, -1.6]]} frame={f} start={30} speed={7} character={{top: '#B967DB', hair: 'long'}} color="#3E7CB1" />
		</>
	),
	hits: [{at: 40, mat: 'horn'}],
};

/* ───────── 10 + 14: ropes, swings and crashes ───────── */
const WB_HIT = wreckHitFrame(12, 5);
const ropes: Section = {
	title: 'WRECKING BALLS + CRASHES',
	items: '10 · 14 · 43',
	len: 140,
	cam: (f) => shakeFor(shakeFor(cam([5.5, 3.0, 6], [0, 1.6, -3.5], 54), f, WB_HIT, 2000, 6), f, 90, 1200, 12),
	body: (f) => (
		<>
			<Street clear />
			<BreakWall center={[0, S, -5.6]} w={3} h={2.4} frame={f} at={WB_HIT} hit={[1.3, 1.3, 0]} radius={1.1} power={1.4} />
			<WreckingBall pivot={[1.3, 7, -5.0]} length={5} frame={f} at={12} angle0={1.0} dir={0} />
			<SwingingSign p={[-3.5, 3.2, -3.9]} text="OPEN" frame={f} at={WB_HIT} kick={0.6} />
			<Cone p={[3.6, 0, -1.8]} />
			<CrashCar from={[16, 0, -1.8]} to={[4.4, 0, -1.8]} frame={f} at={90} drive={26} color="#2F80ED" />
		</>
	),
	hits: [{at: WB_HIT, mat: 'metal', speed: 9}, {at: WB_HIT, mat: 'wood', speed: 8}, {at: 90, mat: 'car', speed: 10}],
};

/* ───────── 12 + 13: water and wind ───────── */
const SPLASH_AT = 44;
const waterWind: Section = {
	title: 'WATER + WIND',
	items: '12 · 13',
	len: 140,
	cam: (f) => cam([3.2, 1.9, 2.2], [0, 1.0, -3.6], 52),
	body: (f) => {
		const carX = -14 + Math.max(0, f - 20) * 0.6;
		return (
			<>
				<Street clear />
				<Fountain p={[-3.2, S, -5.2]} frame={f} />
				<Puddle p={[0.6, 0.01, -2.6]} frame={f} />
				<group position={[carX, 0, -2.2]}>
					<BoxCar color="#3DAA6B" />
				</group>
				<Splash center={[0.6, 0.05, -2.6]} frame={f} at={SPLASH_AT} size={1.4} />
				<Hero p={[0.7, S, -3.9]} facing={0} pose={f < SPLASH_AT + 3 ? POSES.stand : POSES.shocked} expression={f < SPLASH_AT + 3 ? 'happy' : 'shocked'} frame={f} />
				<Flag p={[3.6, S, -5.8]} frame={f} wind={1.4} />
				<BlowingLeaves center={[0, S, -4]} frame={f} wind={1.3} bills />
				<Character position={[-1.6, S, -4.4]} facing={0.3} pose={{...POSES.stand, rArm: {fwd: 2.6, out: 0.2, bend: 0.3}}} expression={f > 92 ? 'shocked' : 'neutral'} top="#E05A47" hair="ponytail" />
				<group position={[-1.75, S + 2.05, -4.35]}>
					<UmbrellaFlip frame={f} at={90} />
				</group>
			</>
		);
	},
	hits: [{at: SPLASH_AT, mat: 'water'}, {at: 90, name: 'swish', vol: 0.6}],
};

/* ───────── 16 + 46: paper, confetti, counters ───────── */
const counters: Section = {
	title: 'COUNTERS IN THE WORLD',
	items: '16 · 46',
	len: 130,
	cam: (f) => cam([0.3, 2.2, 1.2], [0, 1.9, -5.2], 50),
	body: (f) => {
		const up = f < 60;
		const val = up ? 4200 * smooth((f - 8) / 14) : 4200 - 4150 * smooth((f - 60) / 14);
		return (
			<>
				<Street clear />
				<Scoreboard p={[0, 3.6, -6.3]} label="STEVE'S SAVINGS" value={up ? 4200 : 50} prev={up ? 0 : 4200} frame={f} changeAt={up ? 8 : 60} />
				<B p={[1.4, 0.55, -4.8]} s={[0.8, 0.8, 0.6]} c="#8B5A35" />
				<GrowingStack p={[1.4, 0.95, -4.8]} value={val} max={4200} frame={f} />
				<Confetti center={[0, 0.6, -4.4]} frame={f} at={10} />
				<PaperFall center={[0, S, -4.4]} frame={f} at={62} />
				<Hero p={[-0.6, S, -4.3]} facing={0.2} pose={up ? POSES.cheer : POSES.panic} expression={up ? 'happy' : 'shocked'} frame={f} />
			</>
		);
	},
	hits: [{at: 8, name: 'chaching', vol: 0.6}, {at: 10, name: 'party', vol: 0.4}, {at: 60, name: 'sadtrombone', vol: 0.6}],
};

/* ───────── 29 + 30 + 36 + 42: day to night, neon, lit windows, push through a window ───────── */
const WIN: Vec3 = [0, 4.2, -5.0];
const dayNight: Section = {
	title: 'DAY TO NIGHT + INTO THE WINDOW',
	items: '29 · 30 · 36 · 42',
	len: 170,
	stage: (f) => ({...STREET_STAGE, ...timeOfDay(clamp01(f / 100)).stage}),
	cam: (f) => {
		const out = cam([2.4, 1.9, 4.5], [0, 3.2, -5], 52);
		const inside = cam([0.5, 3.75, -5.4], [-0.4, 3.2, -7.0], 58);
		return windowPush(out, WIN, inside, (f - 108) / 44);
	},
	body: (f) => {
		const tod = timeOfDay(clamp01(f / 100));
		return (
			<>
				<Street mood={tod.mood} clear />
				<WindowRoom p={WIN} w={1.6} h={1.3} frame={f} on={Math.max(0.3, tod.lamps)} facade={{w: 12, h: 9, color: '#B5654A', y: 4.2 - S}} />
				<LitWindows p={[-3.8, 2.2, -4.98]} cols={2} rows={3} gap={[1.6, 2.0]} on={tod.lamps} frame={f} seed="la" />
				<LitWindows p={[3.8, 2.2, -4.98]} cols={2} rows={3} gap={[1.6, 2.0]} on={tod.lamps} frame={f} seed="lb" />
				<NeonSign p={[0, 2.1, -4.85]} text="OPEN 24/7" color="#FF3DAA" frame={f} on={tod.lamps} />
				<NeonSign p={[-3.6, 1.0, -4.85]} text="PAWN" color="#3DE0FF" w={1.2} h={0.45} frame={f} on={tod.lamps} broken seed={4} />
				{[-4, 4].map((x) => <StreetLamp key={x} p={[x, S, -3.8]} on={tod.lamps} />)}
				<Hero p={[0.6, S, -3.4]} facing={Math.PI - 0.3} pose={withHead(POSES.stand, 0, -0.4)} expression="happy" frame={f} />
			</>
		);
	},
	hits: [{at: 60, name: 'buzz', vol: 0.3}, {at: 108, name: 'zoom', vol: 0.5}],
};

/* ───────── 33: weather ───────── */
const BOLT = 66;
const weather: Section = {
	title: 'RAIN · LIGHTNING · SNOW',
	items: '33',
	len: 150,
	stage: (f) => ({...STREET_STAGE, ...timeOfDay(f < 85 ? 0.62 : 0.15).stage, dim: (f < 85 ? 0.5 : 0.85) + lightningFlash(f, BOLT) * 0.8, fogNear: 10, fogFar: 60}),
	cam: (f) => cam([2.6, 1.8, 1.2], [0, 1.2, -4.4], 50),
	body: (f) => (
		<>
			<Street mood={f < 85 ? 'evening' : 'day'} clear />
			{f < 85 ? <Rain center={[0, 0, -3]} frame={f} amount={smooth(f / 20)} /> : <Snow center={[0, 0, -3]} frame={f} amount={smooth((f - 85) / 15)} />}
			<Puddle p={[1.4, 0.01, -2.4]} frame={f} rain={f < 85} />
			{f >= BOLT && f < BOLT + 6 ? <Lightning from={[8, 24, -30]} to={[3, 6, -14]} frame={f} /> : null}
			<Hero p={[0, S, -4.4]} facing={0.2} pose={f < 85 ? POSES.worried : mixPose(POSES.stand, POSES.worried, 0.6 + 0.2 * Math.sin(f * 1.5))} expression={f < BOLT ? 'worried' : f < 85 ? 'shocked' : 'worried'} frame={f} />
		</>
	),
	overlay: (f) => <FlashWhite k={lightningFlash(f, BOLT) * 0.6} />,
	hits: [{at: 0, name: 'rain', vol: 0.5}, {at: BOLT, name: 'thunder', vol: 0.8}],
};

/* ───────── 34 + 35 + 40: money shops, billboards that react, crash zoom ───────── */
const CRYPTO_CRASH = 62;
const shops: Section = {
	title: 'MONEY SHOPS + BILLBOARDS',
	items: '34 · 35 · 40 · 27',
	len: 140,
	cam: (f) => crashZoom(cam([1.6, 2.1, 2.6], [0.2, 2.0, -6], 54), f, CRYPTO_CRASH + 4, {ratio: 0.45, push: 0.3}),
	body: (f) => {
		const id = idle(f, 2, {phone: true});
		return (
			<>
				<Street clear />
				<PawnShop p={[-4.5, S, -6.0]} frame={f} />
				<LotteryKiosk p={[4.2, S, -5.6]} frame={f} />
				<CryptoATM p={[0.4, S, -5.4]} frame={f} crashAt={CRYPTO_CRASH} />
				<Billboard p={[0.4, 0, -9]} w={5} h={2.4} pole={4} frame={f} keys={[{at: 0, text: 'BUY THE DIP'}, {at: CRYPTO_CRASH, text: 'IT DIPPED', fg: '#FF4D4D', bg: '#111111'}]} />
				<Hero p={[0.3, S, -4.5]} facing={Math.PI + 0.1} pose={f < CRYPTO_CRASH ? id.pose : POSES.shocked} expression={f < CRYPTO_CRASH ? 'smug' : 'shocked'} frame={f} />
			</>
		);
	},
	hits: [{at: CRYPTO_CRASH, name: 'scratch', vol: 0.6}, {at: CRYPTO_CRASH + 6, name: 'sadtrombone', vol: 0.6}],
};

/* ───────── 37 + 38 + 41 + 52: neighbourhoods, sky dive, toy-city tilt shift, far-shadow culling ───────── */
const hoods: Section = {
	title: 'SUBURB · BEACH · INDUSTRIAL',
	items: '37 · 38 · 41 · 52',
	len: 180,
	stage: (f) => (f >= 60 && f < 120 ? {...CITY_STAGE, ...TILT_SHIFT, fogNear: 60, fogFar: 400} : {...CITY_STAGE, fogNear: 60, fogFar: 400}),
	cam: (f) => {
		if (f < 60) return skyDive([0, 0.12, 3.7], f, 0, {height: 45, dur: 44, dist: 4.5});
		if (f < 120) {
			const t = tiltCam([0, 0, 2], f - 60, {dist: 26, yaw: 0.7, drift: 0.004});
			return cam(t.position, t.target, t.fov);
		}
		const a = 0.4 + (f - 120) * 0.008;
		return cam([Math.sin(a) * 12, 4, 6 + Math.cos(a) * 8], [0, 2, -6], 50);
	},
	body: (f) => {
		if (f < 60)
			return (
				<>
					<Suburb frame={f} forSale={3} />
					<Hero p={[0, 0.12, 3.7]} facing={0.3} pose={POSES.cheer} expression="happy" frame={f} />
				</>
			);
		if (f < 120)
			return (
				<>
					<Beach frame={f} />
					<Character {...HERO} position={[-0.5, 0, 3]} facing={2.6} pose={POSES.cheer} expression="happy" />
					<CrowdSim n={8} center={[0, 0, 5]} area={[14, 4]} frame={f} events={[{at: 0, mode: 'stroll'}]} seed="beach" />
				</>
			);
		const c: Vec3 = [Math.sin(0.4 + (f - 120) * 0.008) * 12, 4, 6];
		return (
			<>
				<Industrial frame={f} />
				{[-10, -5, 5, 10, 15].map((x) => (
					<FarShadows key={x} p={[x, 0, 8]} cam={c} dist={18}>
						<StreetTree p={[0, 0, 0]} />
					</FarShadows>
				))}
				<Lod p={[0, 0, -2]} cam={c} dist={30} near={<Hero p={[0, 0, -2]} facing={0.5} pose={POSES.worried} expression="worried" frame={f} />} />
			</>
		);
	},
	hits: [{at: 0, name: 'zoom', vol: 0.5}, {at: 60, name: 'swish', vol: 0.5}, {at: 120, name: 'swish', vol: 0.5}],
};

/* ───────── 44 + 45 + 26 + 48 + 8: running-gag loser, background payoff, lip sync, meanwhile card, loop ───────── */
const GAG_LEN = 170;
const KEVIN_WORDS = {words: [
	{text: 'why', start: 108, end: 114},
	{text: 'is', start: 115, end: 118},
	{text: 'it', start: 119, end: 122},
	{text: 'always', start: 123, end: 133},
	{text: 'me', start: 134, end: 144},
]};
const gag: Section = {
	title: 'KEVIN + BACKGROUND PAYOFF + LOOP',
	items: '8 · 26 · 44 · 45 · 48',
	len: GAG_LEN,
	cam: (f) => loopCam((x) => (x < 40 ? cam([1.4, 1.8, -0.6], [-0.6, 1.1, -5], 50) : cam([0.6, 1.5, -2.6], [-1.6, 1.0, -5.4], 46)), f, GAG_LEN, 14),
	body: (fr) => {
		const f = loopFrame(fr, GAG_LEN, 14);
		const p = payoff(f, 4, 92);
		const kev = walkPath([[3.5, S, -5.0], [-1.6, S, -5.0]], f, 50, {speed: 1.3});
		const sitting = f >= 80 && f < 92;
		const pose = sitting ? POSES.sit : p.paid ? mixPose(POSES.shocked, POSES.worried, smooth((f - 100) / 10)) : kev.pose;
		return (
			<>
				<Street clear />
				<group position={[-1.6, S, -5.6]}>
					<B p={[0, 0.45, 0]} s={[1.6, 0.06, 0.45]} c="#4FB35A" />
					<B p={[0, 0.8, -0.22]} s={[1.6, 0.4, 0.05]} c="#4FB35A" />
					{[-0.7, 0.7].map((x) => <B key={x} p={[x, 0.22, 0]} s={[0.06, 0.44, 0.4]} c="#2E3A2E" />)}
					<group scale={p.plant} position={[0.9, 0.9, 0.1]}>
						<B p={[0, 0, 0]} s={[0.5, 0.3, 0.02]} c="#FFFFFF" />
					</group>
				</group>
				<SpotRing p={[-1.6, S, -5.4]} k={p.hint} r={1.0} />
				<Character {...LOSER} position={sitting ? [-1.6, S + 0.05, -5.45] : p.paid ? [-1.6, S, -4.9] : kev.position} facing={sitting || p.paid ? 0 : kev.facing} pose={pose} expression={p.paid ? 'shocked' : 'neutral'} talk={lipSync(KEVIN_WORDS, f)} blink={f % 64 < 3} />
				{p.paid ? <B p={[-1.6, S + 0.85, -5.08]} s={[0.36, 0.25, 0.02]} c="#4FB35A" /> : null}
				<Hero p={[1.8, S, -4.2]} facing={-0.6} pose={f < 40 ? POSES.point : p.paid ? POSES.cheer : POSES.stand} expression={p.paid ? 'happy' : 'smug'} frame={f} />
			</>
		);
	},
	overlay: (f) => <MeanwhileCard frame={f} at={38} dur={30} text="MEANWHILE…" sub="KEVIN" />,
	hits: [{at: 38, name: 'swish', vol: 0.6}, {at: 92, name: 'boing', vol: 0.6}],
};

export const SECTIONS: Section[] = [chain, breaking, money, fallSec, damage, slow, reacts, parkourSec, rides, ropes, waterWind, counters, dayNight, weather, shops, hoods, gag];
export const SECTION_STARTS = SECTIONS.reduce<number[]>((a, s, i) => [...a, i === 0 ? 0 : a[i - 1]! + SECTIONS[i - 1]!.len], []);
export const SHOWCASE_FRAMES = SECTIONS.reduce((a, s) => a + s.len, 0);
export const sectionAt = (frame: number) => {
	let i = 0;
	while (i < SECTIONS.length - 1 && frame >= SECTION_STARTS[i + 1]!) i++;
	return {i, s: SECTIONS[i]!, f: frame - SECTION_STARTS[i]!};
};
/** All section sounds on the showcase's own timeline. */
export const SHOWCASE_HITS: Hit[] = SECTIONS.flatMap((s, i) => (s.hits ?? []).map((h) => ({...h, at: h.at + SECTION_STARTS[i]!})));

export const CityShowcase3D: React.FC<{frame: number}> = ({frame}) => {
	const {s, f} = sectionAt(frame);
	const camAt = (x: number) => s.cam(Math.max(0, Math.min(s.len - 1, x)));
	const c = handheld(camAt(f), frame, 0.35, 1);
	const stage = s.stage ? s.stage(f) : STREET_STAGE;
	return (
		<Stage3D width={W} height={H} {...stage} camera={toStage(c)} polish={{...POLISH, ...((stage.polish as object) ?? {}), motion: cameraBlur(camAt, f)}} lowPoly avoid clearView>
			{s.body(f)}
		</Stage3D>
	);
};
/** Section overlays (freeze label, meanwhile card, flashes). */
export const ShowcaseOverlay: React.FC<{frame: number}> = ({frame}) => {
	const {s, f} = sectionAt(frame);
	return <>{s.overlay ? s.overlay(f) : null}</>;
};
export {mix};
