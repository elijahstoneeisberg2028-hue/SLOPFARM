/**
 * FICTIONAL 3D comedy: Money Mistakes "You Went Back to 2010 With One Dollar" (sequel to #3 Broke 2010). Made-up
 * characters only (you, Chewbert the goat, a cafe boss); unbranded everything. Keyed to samples/dollar-2010/timeline.json.
 * Three sets: a 2010 street (the washing-machine time machine, a BITCOIN 8¢ board), a 2010 internet cafe, and today
 * (Chewbert on a cash pile in front of his mansion). Chewbert always stands on something (behind/on the machine, a desk,
 * the cash pile) so his face stays above the captions. Three-layer loop: the last frame (2010, you holding $1, Chewbert's
 * head peeking over the machine) is frame 0.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, person, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, Street, tm, speckTex, Window, Desk, Plant, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {EmptyPockets, PriceBoard, Puff, TimeMachine} from '../kit/Retro3D';
import {Sign} from '../kit/Buildings3D';
import {Banknote, CashPile, MoneyRain, Wallet} from '../kit/Money3D';
import {Mansion} from '../kit/Comedy3D';
import {DeskBox, Nameplate} from '../kit/Job3D';
import {NameBadge} from '../kit/Card3D';
import {Stick} from '../kit/Tattoo3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'plan', 'eat', 'broke', 'job', 'chew', 'spend', 'fired', 'fact', 'home', 'lend', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
/** First frame of the loop line that is back in 2010 (the cut on the spoken "2010"). */
export const loopCut = (tl: Timeline) => cueOf(tl, 'loop', '2010');
/** Which year the picture is in (for the on-screen year tag). */
export const yearAt = (tl: Timeline, frame: number): '2010' | 'TODAY' => {
	const s = shotAt(shotCues(tl), frame);
	return s === 'home' || s === 'lend' || (s === 'loop' && frame < loopCut(tl)) ? 'TODAY' : '2010';
};

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/* 2010 street (sidewalk top y 0.14): you in front-left, the machine behind-right, the price board further back left */
const SW = 0.14;
const TM: Vec3 = [0.45, SW, -5.0];
const YOU_S: Vec3 = [-0.3, SW, -4.3];
const YOU_SF = 0.3;
/** frame 0 / last frame: his head pokes over the machine's top-right corner, clear of the steering wheel */
const PEEK: Vec3 = [0.76, 0.47, -5.55];
const TOP: Vec3 = [0.45, SW + 1.075, -5.15];
const TOP_F = -0.5;
const BOARD: Vec3 = [-0.95, SW, -6.0];
const HOOK = cam([-0.05, 1.6, 0.0], [-0.05, 1.25, -4.8], 46);
const STREET_W = cam([-0.3, 1.7, 0.6], [-0.35, 1.3, -5.0], 50);
/* internet cafe (room at the origin, back wall z -2.5) */
const DESK_X = [-1.65, 0, 1.65];
const DESK_Z = -1.7;
/** on the middle desk, right of its monitor, so the screen stays readable */
const CHEW_C: Vec3 = [0.56, 0.765, -1.62];
const CHEW_CF = -0.3;
const YOU_C: Vec3 = [-0.75, 0, -0.9];
/** the fired shot pulls you and the boss in, so the wide frame holds all three */
const YOU_FIRED: Vec3 = [-0.55, 0, -0.9];
const BOSS_FIRED: Vec3 = [1.05, 0, -0.9];
const YOU_CF = 0.35;
const BOSS: Vec3 = [1.3, 0, -0.7];
/* today */
const PILE: Vec3 = [0.55, 0, -3.9];
const CHEW_T: Vec3 = [0.55, 1.0, -3.9];
const YOU_T: Vec3 = [-0.5, 0, -3.3];
const TM_T: Vec3 = [-1.4, 0, -4.1];

const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [HOOK, STREET_W],
	plan: [STREET_W, cam([-0.3, 1.65, -1.0], [-0.35, 1.42, -5.2], 48)],
	eat: [cam([0.15, 1.7, -1.2], [0.1, 1.45, -4.8], 46), cam([0.15, 1.7, -1.45], [0.1, 1.47, -4.8], 46)],
	broke: [cam([-0.1, 1.6, -1.6], [0.0, 1.45, -4.6], 44), cam([-0.1, 1.6, -1.85], [0.0, 1.47, -4.6], 44)],
	job: [cam([-0.15, 1.55, 2.6], [-0.15, 1.05, -1.4], 50), cam([-0.15, 1.53, 2.3], [-0.15, 1.05, -1.4], 50)],
	chew: [cam([0.35, 1.45, 1.6], [0.15, 1.12, -1.75], 44), cam([0.35, 1.44, 1.35], [0.15, 1.12, -1.75], 44)],
	spend: [cam([0.15, 1.42, 1.5], [0.08, 1.12, -1.8], 42), cam([0.15, 1.41, 1.25], [0.08, 1.12, -1.8], 42)],
	fired: [cam([0.25, 1.55, 3.9], [0.25, 1.0, -1.0], 50), cam([0.25, 1.54, 3.6], [0.25, 1.0, -1.0], 50)],
	fact: [cam([-2.3, 1.45, 0.6], [0.3, 1.05, -1.75], 46), cam([-2.1, 1.45, 0.45], [0.3, 1.05, -1.75], 46)],
	home: [cam([0.05, 1.6, 0.6], [0.05, 1.25, -3.8], 48), cam([0.05, 1.6, 0.3], [0.05, 1.27, -3.8], 48)],
	lend: [cam([0.0, 1.6, 0.1], [0.0, 1.3, -3.7], 46), cam([0.0, 1.58, -0.15], [0.0, 1.3, -3.7], 46)],
	loop: [cam([-0.55, 1.55, 0.2], [-0.8, 1.15, -3.9], 46), cam([-0.6, 1.55, -0.1], [-0.85, 1.15, -3.9], 46)],
};
/** the 2010 half of the loop line eases back into the hook framing and stops on it */
const LOOP_2010 = cam([-0.1, 1.64, 0.6], [-0.05, 1.27, -4.8], 48);

const BOSS_LOOK = {...person('cafeboss4'), outfit: 'executive' as const, hair: 'short' as const};

/** Two-line monitor text, placed on a Desk's screen (desk-local). */
const Screen: React.FC<{lines: string[]; color?: string}> = ({lines, color = '#FFD400'}) => (
	<group position={[0, 1.15, -0.152]}>
		<B p={[0, 0, -0.002]} s={[0.66, 0.38, 0.002]} c="#0E1A2A" />
		{lines.map((l, i) => (
			<Sign key={i} p={[0, lines.length === 1 ? 0 : 0.08 - i * 0.16, 0.001]} w={0.62} h={lines.length === 1 ? 0.2 : 0.13} text={l} opts={{fg: i === 0 ? color : '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
		))}
	</group>
);

export const Dollar2010_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = ease.inOut(Math.min(1, (frame - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const cut = loopCut(tl);
	const loop2010 = shot === 'loop' && frame >= cut;

	type SetName = 'street' | 'cafe' | 'today';
	const set: SetName = shot === 'job' || shot === 'chew' || shot === 'spend' || shot === 'fired' || shot === 'fact' ? 'cafe' : shot === 'home' || shot === 'lend' || (shot === 'loop' && !loop2010) ? 'today' : 'street';

	/* camera: hook pulls slowly back out of frame 0; the 2010 half of the loop pushes back into it and stops */
	const [ca, cb] = loop2010 ? [LOOP_2010, HOOK] : CAMS[shot];
	const kc = shot === 'hook' ? ease.inOut(span(frame, 0, cues.plan)) : loop2010 ? ease.inOut(span(frame, cut, last - cut)) : shot === 'loop' ? ease.inOut(span(frame, cues.loop, cut - cues.loop)) : k;
	const kicks = [at('hook', 'followed'), at('eat', 'dollar'), at('broke', 'Again'), at('chew', 'buy'), at('fired', 'promoted'), at('home', 'billionaire'), at('lend', 'interest')];
	/* smooth zoom punch: 6-frame ease in, 14-frame ease out (no flash, no shake) */
	const punch = kicks.reduce((m, kf) => (frame >= kf - 2 && frame < kf + 18 ? Math.max(m, frame < kf + 4 ? ease.inOut(span(frame, kf - 2, 6)) : 1 - ease.inOut(span(frame, kf + 4, 14))) : m), 0);
	const camera = {position: v3(ca.p, cb.p, kc), target: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc) - 3 * punch};

	/* no blinks on the first or last frames, so frame 0 = last frame */
	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 80 < 3;
	const You = (pp: Vec3, facing: number, pose: Pose, expr: Expression, s = 1) =>
		s <= 0.01 ? null : (
			<group position={pp} scale={s}>
				<Character {...HERO} position={[0, 0, 0]} facing={facing} pose={pose} expression={expr} blink={blink} />
			</group>
		);
	const Chew = (pp: Vec3, facing: number, o: {mouth?: React.ReactNode; face?: 'neutral' | 'smug' | 'shocked' | 'chew'; chewing?: boolean; headTurn?: number; headTilt?: number} = {}) => (
		<group position={pp} rotation={[0, facing, 0]}>
			<Chewbert frame={edge ? 36 : frame + 36} chewing={o.chewing ?? true} mouth={o.mouth} face={o.face} headTurn={o.headTurn ?? 0} headTilt={o.headTilt ?? 0} />
		</group>
	);
	const mouthOf = (pp: Vec3, f: number): Vec3 => [pp[0] + Math.sin(f) * 0.5, pp[1] + 0.79, pp[2] + Math.cos(f) * 0.5];
	/** the bill held in both hands in front of your chest, facing the camera */
	const handsOf = (pp: Vec3, f: number): Vec3 => [pp[0] + Math.sin(f) * 0.36, pp[1] + 1.12, pp[2] + Math.cos(f) * 0.36];
	const Bill = (p: Vec3, f: number, s = 2.4) => (
		<group position={p} rotation={[Math.PI / 2 - 0.15, 0, 0]}>
			<group rotation={[0, 0, -f]}>
				<Banknote scale={s} />
			</group>
		</group>
	);
	const mouthBill = (
		<group position={[0, -0.04, 0.1]} rotation={[0.3, 0, 0]} scale={1.6}>
			<Banknote />
		</group>
	);

	let content: React.ReactNode = null;
	if (set === 'street') {
		/* Chewbert: peeking over the machine (frame 0 / last frame), hops on top on "followed" */
		const hopT = shot === 'hook' ? ease.inOut(span(frame, at('hook', 'followed') - 3, 10)) : loop2010 ? 0 : 1;
		const rise = loop2010 ? ease.inOut(span(frame, last - 16, 12)) : 1; // his head comes up for the last beat ("alone")
		const peekP: Vec3 = [PEEK[0], PEEK[1] - 0.55 * (1 - rise), PEEK[2]];
		const chewP: Vec3 = hopT <= 0 ? peekP : [lerp(peekP[0], TOP[0], hopT), lerp(peekP[1], TOP[1], hopT) + Math.sin(hopT * Math.PI) * 0.35, lerp(peekP[2], TOP[2], hopT)];
		const chewF = lerp(0, TOP_F, hopT);
		/* the dollar: in your hands until "eats", then flies to his mouth; the wallet follows on "wallet" */
		const eatT = shot === 'eat' ? ease.inOut(span(frame, at('eat', 'eats') - 1, 6)) : shot === 'broke' ? 1 : 0;
		const walT = shot === 'eat' ? ease.inOut(span(frame, at('eat', 'wallet') - 1, 6)) : shot === 'broke' ? 1 : 0;
		const hands = handsOf(YOU_S, YOU_SF);
		const mouth = mouthOf(TOP, TOP_F);
		const youIn = loop2010 ? ease.out(span(frame, cut + 2, 8)) : 1;
		const youPose: Pose = shot === 'broke' ? POSES.worried : eatT > 0.5 ? POSES.shocked : POSES.holdMoney;
		const youExpr: Expression = shot === 'broke' ? 'worried' : eatT > 0.5 ? 'shocked' : shot === 'hook' && frame >= at('hook', 'followed') ? 'worried' : 'happy';
		const boardLines = shot === 'plan' && frame >= at('plan', 'twelve') - 2 ? ['$1 =', '12 ₿'] : ['BITCOIN', '8¢'];
		content = (
			<group>
				<Street mood="day" clear />
				<group position={TM}>
					<TimeMachine active={0} smoke={0} open={1} frame={frame} year="2010" />
				</group>
				{loop2010 ? (
					<group position={[TM[0], 0.7, TM[2] + 0.2]}>
						<Puff t={span(frame, cut - 2, 18)} size={1.3} seed="arr" />
					</group>
				) : null}
				<group position={BOARD} scale={0.72}>
					<PriceBoard lines={boardLines} colors={['#FFFFFF', '#FFD400']} />
				</group>
				{Chew(chewP, chewF, {
					face: shot === 'broke' ? 'smug' : eatT > 0 ? 'chew' : 'neutral',
					chewing: eatT > 0.9,
					headTurn: hopT > 0.5 ? (shot === 'plan' ? 0.5 : 0.3) : 0,
					mouth: shot === 'eat' && eatT >= 1 ? (walT >= 1 ? <group position={[0, -0.05, 0.12]} rotation={[0.4, 0, 0]} scale={0.9}><Wallet /></group> : mouthBill) : shot === 'broke' ? mouthBill : undefined,
				})}
				{You(YOU_S, YOU_SF, youPose, youExpr, youIn)}
				{shot === 'broke' ? (
					<group position={YOU_S} rotation={[0, YOU_SF, 0]}>
						<EmptyPockets out={ease.out(span(frame, cues.broke + 2, 8))} />
					</group>
				) : null}
				{eatT < 1 && youIn > 0.5 ? Bill(v3(hands, mouth, eatT), YOU_SF) : null}
				{shot === 'eat' && walT > 0 && walT < 1 ? (
					<group position={v3([YOU_S[0] + 0.2, 1.0, YOU_S[2] + 0.1], mouth, walT)}>
						<Wallet scale={1.2} />
					</group>
				) : null}
			</group>
		);
	} else if (set === 'cafe') {
		/* the keyboard chew types BUY; the cafe's money becomes Bitcoin in his name; you get the box, he gets the plate */
		const typed = shot === 'chew' ? Math.min(3, Math.max(0, Math.floor((frame - at('chew', 'keyboard')) / 5) + 1)) : 0;
		const midScreen =
			shot === 'chew' ? (frame >= at('chew', 'buy') - 2 ? ['BUY ₿?', '✓ YES'] : ['TYPE:', 'BUY'.slice(0, typed) || '_']) : shot === 'spend' ? (frame >= at('spend', 'name') - 2 ? ['OWNER:', 'CHEWBERT'] : ['CAFE BANK', '→ ₿ BITCOIN']) : shot === 'fact' ? ['MINING ₿', '▮▮▮▮▯'] : shot === 'fired' ? ['OWNER:', 'CHEWBERT'] : ['INTERNET', '$3 / HOUR'];
		const sideScreen = shot === 'fact' ? ['MINING ₿', '▮▮▮▯▯'] : ['INTERNET', '$3 / HOUR'];
		const fired = shot === 'fired';
		const promoted = fired && frame >= at('fired', 'promoted') - 2;
		const keyboard = (
			<group position={[0, -0.06, 0.14]} rotation={[0.9, 0, 0]}>
				<B p={[0, 0, 0]} s={[0.32, 0.025, 0.11]} c="#2A2A30" />
				<B p={[0, 0.015, 0]} s={[0.29, 0.008, 0.085]} c="#BFC3C9" />
				{[-0.026, 0, 0.026].map((z) => <B key={z} p={[0, 0.02, z]} s={[0.29, 0.004, 0.006]} c="#4A4D55" />)}
			</group>
		);
		const youPose: Pose = fired ? POSES.holdMoney : shot === 'chew' || shot === 'spend' ? POSES.shocked : POSES.stand;
		content = (
			<group>
				<RoomShell w={6.4} d={5} h={3.1} floor={tm('cafefloor', tileTex('#D9D2C3', '#B9AF9C', '#A39886', 8, 6))} wall={tm('cafewall', speckTex('#F2E3C6', 0.05))} lower={tm('cafelow', speckTex('#3E6E8E', 0.05))} trim="#F4F1EA" />
				<B p={[-1.05, 2.12, -2.475]} s={[1.05, 0.56, 0.02]} c="#1E2430" />
				<Sign p={[-1.05, 2.24, -2.46]} w={0.95} h={0.22} text="INTERNET" lit opts={{fg: '#FFD400', bg: '#1E2430', face: 'sans', weight: 900}} res={160} />
				<Sign p={[-1.05, 2.0, -2.46]} w={0.95} h={0.22} text="CAFÉ" lit opts={{fg: '#FFD400', bg: '#1E2430', face: 'sans', weight: 900}} res={160} />
				<Window p={[2.4, 1.7, -2.48]} w={1.2} h={1.0} mood="day" blinds />
				<Plant p={[-2.8, 0, -2.0]} s={1.0} />
				{DESK_X.map((x, i) => (
					<group key={i} position={[x, 0, DESK_Z]}>
						<Desk p={[0, 0, 0]} />
						<Screen lines={i === 1 ? midScreen : sideScreen} color={i === 1 && shot === 'spend' && frame >= at('spend', 'name') - 2 ? '#3DDC84' : '#FFD400'} />
					</group>
				))}
				{Chew(CHEW_C, CHEW_CF, {face: promoted ? 'smug' : 'chew', chewing: shot !== 'fact', headTurn: 0.25, mouth: shot === 'chew' || shot === 'spend' ? keyboard : undefined})}
				{promoted ? (
					<group position={[CHEW_C[0] - 0.12, 0.765, CHEW_C[2] + 0.33]} scale={1.8 * ease.out(span(frame, at('fired', 'promoted') - 2, 6))}>
						<Nameplate text="MANAGER" w={0.62} />
					</group>
				) : null}
				{shot === 'fact' || shot === 'chew' || shot === 'spend' ? null : You(fired ? YOU_FIRED : YOU_C, YOU_CF, youPose, fired ? 'worried' : shot === 'job' ? 'happy' : 'shocked')}
				{shot === 'fact' || shot === 'chew' || shot === 'spend' ? null : !fired ? (
					<group position={[YOU_C[0] + Math.sin(YOU_CF) * 0.17, 1.33, YOU_C[2] + Math.cos(YOU_CF) * 0.17]} rotation={[0, YOU_CF, 0]} scale={0.7}>
						<NameBadge text="STAFF" />
					</group>
				) : (
					<group position={[YOU_FIRED[0] + Math.sin(YOU_CF) * 0.42, 1.0, YOU_FIRED[2] + Math.cos(YOU_CF) * 0.42]} rotation={[0, YOU_CF, 0]}>
						<DeskBox />
					</group>
				)}
				{shot === 'fact' ? null : <Character {...BOSS_LOOK} position={fired ? BOSS_FIRED : BOSS} facing={-0.6} pose={fired ? POSES.point : POSES.stand} expression={fired ? 'angry' : 'neutral'} blink={frame % 90 < 3} />}
				<RoomLight mood="day" window={[2.4, 1.7, -2.48]} />
				<pointLight position={[0, 2.6, 0.5]} intensity={2.0} distance={5} decay={1.5} color="#FFE7C2" />
			</group>
		);
	} else {
		/* today: Chewbert on his cash pile, mansion behind; he lends you a dollar; you climb back into the machine */
		const lendT = shot === 'lend' ? ease.inOut(span(frame, at('lend', 'dollar') - 2, 9)) : 0;
		const rate = shot === 'lend' && frame >= at('lend', 'interest') - 2;
		const gone = shot === 'loop' ? ease.inOut(span(frame, at('loop', 'go') - 1, 8)) : 0;
		const mouth = mouthOf(CHEW_T, -0.4);
		const hands = handsOf(YOU_T, 0.5);
		const youPose: Pose = shot === 'lend' && lendT > 0.6 ? POSES.holdMoney : shot === 'loop' ? POSES.holdMoney : POSES.worried;
		content = (
			<group>
				<group position={[0.2, 0, -9.5]} scale={2.6}>
					<Mansion />
				</group>
				<group position={PILE}>
					<CashPile level={1} width={1.5} depth={1.0} height={1.0} seed={7} />
				</group>
				{shot === 'home' && frame >= at('home', 'billionaire') - 3 ? (
					<group position={[PILE[0], 0, PILE[2] + 0.3]}>
						<MoneyRain frame={frame} start={at('home', 'billionaire') - 3} area={{width: 2.2, depth: 1.2, top: 3.2}} density={1.2} coins={0.3} fall={22} linger={10} />
					</group>
				) : null}
				{Chew(CHEW_T, -0.4, {face: 'smug', chewing: false, headTurn: shot === 'lend' ? 0.4 : 0.2, mouth: shot === 'lend' && lendT <= 0 ? mouthBill : undefined})}
				{rate ? (
					<group scale={ease.out(span(frame, at('lend', 'interest') - 2, 6))} position={[PILE[0] - 0.25, 0, PILE[2] + 0.6]}>
						<Stick a={[0, 0.4, 0]} b={[0, 1.2, 0]} r={0.02} />
						<B p={[0, 1.36, 0]} s={[0.66, 0.34, 0.03]} c="#C8102E" />
						<Sign p={[0, 1.43, 0.02]} w={0.4} h={0.17} text="20%" opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
						<Sign p={[0, 1.27, 0.02]} w={0.62} h={0.1} text="INTEREST" opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
					</group>
				) : null}
				<group position={TM_T}>
					<TimeMachine active={gone > 0 ? 1 : 0} smoke={gone > 0 ? 1 : 0} open={1} frame={frame} year="TODAY" />
				</group>
				{shot === 'loop' ? (
					<group position={[TM_T[0], 0.8, TM_T[2] + 0.3]}>
						<Puff t={span(frame, at('loop', 'go') + 4, 16)} size={1.2} seed="dep" />
					</group>
				) : null}
				{You(gone > 0 ? v3(YOU_T, [TM_T[0], 0, TM_T[2] + 0.45], gone) : YOU_T, 0.5 - 1.2 * gone, youPose, shot === 'loop' ? 'happy' : shot === 'lend' && lendT > 0.6 ? 'happy' : 'worried', 1 - gone)}
				{shot === 'home' ? (
					<group position={YOU_T} rotation={[0, 0.5, 0]}>
						<EmptyPockets out={1} />
					</group>
				) : null}
				{lendT > 0 && gone < 0.5 ? Bill(v3(mouth, hands, lendT), 0.5) : null}
			</group>
		);
	}

	const outdoor = set !== 'cafe';
	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(outdoor ? 'street' : 'office', 'day')} sky={set === 'street' ? '#FFE0B0' : set === 'today' ? '#9ED3F0' : '#BFE3F2'} floor={set === 'today' ? 60 : 0}>
			{content}
		</Stage3D>
	);
};
