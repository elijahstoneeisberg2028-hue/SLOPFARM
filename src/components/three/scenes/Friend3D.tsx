/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #9 "Your Friend Charged You $100 for Being Broke" (bright day look, one
 * dark scene). One set (your living room) with a chalkboard on the back wall; every shot is keyed to a word of the
 * narration (samples/friend/timeline.json). Generic figures only (no real people or brands).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, type Pose} from '../kit/Characters3D';
import {EmptyPockets} from '../kit/Retro3D';
import {Couch, PriceTag} from '../kit/Home3D';
import {MoneyRain} from '../kit/Money3D';
import {Sign} from '../kit/Buildings3D';
import {FloorLamp, Parlour} from '../kit/Grandma3D';
import {Chalkboard, Envelope, GiftBox, Invoice, InvoiceHeap, Stopwatch} from '../kit/Friend3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'h2', 'more', 'bill', 'look', 'blink', 'acct', 'rent', 'spin', 'dark', 'flip', 'buy', 'fact', 'lp', 'lp2'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	h2: cueOf(tl, 'hook', 'for'),
	more: cueOf(tl, 'more'),
	bill: cueOf(tl, 'bill'),
	look: cueOf(tl, 'look'),
	blink: cueOf(tl, 'blink'),
	acct: cueOf(tl, 'acct'),
	rent: cueOf(tl, 'rent'),
	spin: cueOf(tl, 'spin'),
	dark: cueOf(tl, 'dark'),
	flip: cueOf(tl, 'flip'),
	buy: cueOf(tl, 'buy'),
	fact: cueOf(tl, 'fact'),
	lp: cueOf(tl, 'loop'),
	lp2: cueOf(tl, 'loop', 'so'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');

export const DARK: Partial<Record<Shot, number>> = {dark: 1};

// ── set ──
const HERO_TOP = '#3FA7F5';
const FRIEND_TOP = '#7BC950';
const YOU: Vec3 = [-0.4, 0, 0.55];
const HIM: Vec3 = [0.42, 0, 0.55];
const ACCT: Vec3 = [1.12, 0, 0.2];
const BOARD: Vec3 = [-0.3, 0, -2.25];
const SPOT: Vec3 = [0.1, 0, -1.0]; // where you cheer in front of the chalkboard
const THINK: Vec3 = [0.65, 0, -1.4]; // where you stand at 3 a.m., looking at the board

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const OPEN = cam([0.0, 1.5, 3.1], [0.0, 1.36, 0.4], 46);
const MED = cam([0.0, 1.55, 3.7], [0.0, 1.38, 0], 46);
const CAMS: Record<Shot, Cam> = {
	h1: OPEN,
	h2: cam([-0.05, 1.45, 2.45], [-0.05, 1.33, 0.6], 34),
	more: cam([-0.3, 1.5, 2.9], [-0.35, 1.3, 0.45], 40),
	bill: cam([0.22, 1.5, 2.9], [0.22, 1.4, 0.5], 40),
	look: MED,
	blink: cam([-0.3, 1.6, 2.6], [-0.38, 1.45, 0.55], 34),
	acct: cam([0.8, 1.5, 3.5], [0.8, 1.25, 0], 44),
	rent: cam([0.0, 1.6, 3.9], [0.0, 1.42, -1.0], 46),
	spin: cam([0, 2.3, 6.2], [0, 1.2, 0], 50),
	dark: cam([0.25, 1.5, 2.6], [-0.15, 1.45, BOARD[2]], 50),
	flip: cam([0.15, 1.35, 1.6], [-0.05, 1.45, -1.6], 48),
	buy: cam([0.0, 1.8, 3.9], [0.0, 1.65, 0], 46),
	fact: cam([0.02, 1.5, 4.0], [0.02, 1.15, 0], 46),
	lp: OPEN,
	lp2: OPEN,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const holdOut: Pose = {...POSES.stand, rArm: {fwd: 1.25, out: 0.15, bend: 0.35}, lArm: {fwd: 0.1, out: 0.1, bend: 0.2}, head: {turn: 0, tilt: 0.05}};
const holdBoth: Pose = {...POSES.stand, rArm: {fwd: 1.2, out: 0.2, bend: 0.35}, lArm: {fwd: 1.2, out: 0.2, bend: 0.35}};
const sad: Pose = {...POSES.worried, spine: 0.25, head: {turn: 0, tilt: 0.35}};
const pockets: Pose = {...POSES.stand, lArm: {fwd: 0.15, out: 0.35, bend: 0.5}, rArm: {fwd: 0.15, out: 0.35, bend: 0.5}, head: {turn: 0, tilt: 0.1}};
const lookAway: Pose = {...POSES.stand, lArm: {fwd: 0.6, out: 0.1, bend: 1.9}, rArm: {fwd: 0.6, out: 0.1, bend: 1.9}, head: {turn: -1.25, tilt: -0.15}};

/** Floating name tag above a head (same look as #5's "ALSO YOU"). */
const Tag: React.FC<{at: Vec3; text: string; pop?: number; color?: string}> = ({at, text, pop = 1, color = '#FFD400'}) =>
	pop <= 0 ? null : (
		<group position={[at[0], 1.86, at[2]]} scale={ease.back(Math.min(1, pop))}>
			<Sign w={0.075 * text.length + 0.12} h={0.13} text={text} opts={{fg: '#111', bg: color, face: 'sans', weight: 900, border: '#111'}} lit />
		</group>
	);

/** Spots on your body where invoices get stuck (your local space: front = +Z). */
const STUCK: {p: Vec3; r: number}[] = [
	{p: [0.0, 1.28, 0.17], r: 0.08},
	{p: [-0.11, 1.05, 0.17], r: -0.15},
	{p: [0.12, 1.02, 0.17], r: 0.2},
	{p: [0.0, 0.8, 0.16], r: -0.05},
	{p: [-0.26, 1.2, 0.12], r: -0.3},
	{p: [0.27, 1.18, 0.12], r: 0.3},
	{p: [-0.1, 0.55, 0.14], r: 0.12},
	{p: [0.11, 0.58, 0.14], r: -0.18},
];
const Stuck: React.FC<{n: number; pop: number}> = ({n, pop}) => (
	<>
		{STUCK.slice(0, n).map((s, i) => (
			<group key={i} position={s.p} rotation={[0, 0, s.r]} scale={0.75 * (i === n - 1 ? ease.back(Math.min(1, pop)) : 1)}>
				<Invoice />
			</group>
		))}
	</>
);

export const Friend3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const at = (scene: string, word: string) => cueOf(tl, scene, word) + 2;

	const billionAt = at('spin', 'billion');
	const posAt = at('flip', 'positive');
	let c = push(CAMS[shot], shot === 'dark' ? ease.inOut(k) : ease.out(k), shot === 'dark' ? 0.35 : shot === 'spin' ? 0.18 : 0.1);
	const shake =
		shot === 'spin' && frame >= billionAt
			? Math.max(0, 1 - (frame - billionAt) / 14) * 0.9
			: shot === 'flip' && frame >= posAt
				? Math.max(0, 1 - (frame - posAt) / 16) * 1.1
				: shot === 'h2'
					? Math.max(0, 1 - local / 8) * 0.25
					: shot === 'h1' || shot === 'lp2'
						? Math.max(0, 1 - local / 10) * 0.45
						: 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};
	const dark = DARK[shot] ?? 0;

	// invoices stuck on you: one more on each charge
	const charges = [at('hook', 'broke'), at('more', 'another'), at('bill', 'bill'), at('bill', 'envelope'), at('look', 'that'), at('blink', 'another'), at('acct', 'glasses'), at('rent', 'house'), at('spin', 'million'), billionAt];
	const n = shot === 'lp' || shot === 'lp2' ? 0 : charges.filter((f) => frame >= f).length;
	const lastPop = n > 0 ? (frame - charges[n - 1]!) / 6 : 1;
	const afterFlip = ['flip', 'buy', 'fact'].includes(shot);
	const stuckN = afterFlip ? 0 : Math.min(8, n);

	// ── you ──
	let yPose: Pose = pockets;
	let yFace: Face = 'worried';
	let yFacing = 0.6;
	let yPos: Vec3 = YOU;
	let yRight: React.ReactNode = null;
	let showPockets = true;
	if (shot === 'more') {
		yPose = sad;
		yFace = 'worried';
	} else if (shot === 'bill') {
		yPose = POSES.shocked;
		yFace = 'shocked';
		showPockets = false;
	} else if (shot === 'look') {
		yPose = lookAway;
		yFace = 'angry';
		showPockets = false;
	} else if (shot === 'blink') {
		yPose = POSES.worried;
		yFace = local < 5 ? 'neutral' : 'worried';
		showPockets = false;
	} else if (shot === 'rent') {
		yPose = POSES.shocked;
		yFace = 'shocked';
		yFacing = 0.25;
		showPockets = false;
	} else if (shot === 'acct' || shot === 'spin') {
		yPose = shot === 'spin' ? POSES.panic : POSES.worried;
		yFace = 'shocked';
		yFacing = shot === 'spin' ? 0.1 : 0.6;
		showPockets = false;
	} else if (shot === 'dark') {
		yPos = THINK;
		yPose = {...POSES.stand, head: {turn: 0, tilt: -0.15}};
		yFace = 'neutral';
		yFacing = -2.3;
		showPockets = false;
	} else if (shot === 'flip') {
		yPos = SPOT;
		yPose = frame >= posAt ? POSES.cheer : POSES.shocked;
		yFace = frame >= posAt ? 'happy' : 'shocked';
		yFacing = frame >= posAt ? 0.15 : Math.PI * 0.6;
		showPockets = false;
	} else if (shot === 'buy' || shot === 'fact') {
		yPose = POSES.smug;
		yFace = 'smug';
		yFacing = 0.45;
		showPockets = false;
	} else if (shot === 'lp' || shot === 'lp2') {
		yPose = shot === 'lp2' ? holdOut : POSES.smug;
		yFace = 'smug';
		yFacing = 0.6;
		showPockets = false;
	}

	// ── your friend ──
	let fPose: Pose = holdOut;
	let fFace: Face = 'smug';
	let fFacing = -0.6;
	let fPockets = false;
	let showFriend = !['dark', 'flip'].includes(shot);
	let inBox = false;
	if (shot === 'more') fPose = holdOut;
	else if (shot === 'bill') fPose = holdBoth;
	else if (shot === 'look') fPose = holdOut;
	else if (shot === 'acct') fPose = POSES.smug;
	else if (shot === 'rent') fPose = holdOut;
	else if (shot === 'spin') {
		fPose = POSES.smug;
		fFacing = -0.2;
	} else if (shot === 'buy' || shot === 'fact') {
		inBox = true;
		fFace = 'worried';
		fPose = {...POSES.worried, lArm: {fwd: 0.3, out: 0.6, bend: 1.2}, rArm: {fwd: 0.3, out: 0.6, bend: 1.2}};
		fFacing = -0.25;
	} else if (shot === 'lp' || shot === 'lp2') {
		fPose = pockets;
		fFace = 'worried';
		fPockets = true;
	}
	if (shot === 'spin') showFriend = true;

	// timings inside shots
	const envIn = shot === 'bill' ? ease.back(span(frame, at('bill', 'envelope') - 2, 7)) : 0;
	const acctIn = shot === 'acct' ? ease.back(span(local, 2, 8)) : shot === 'spin' ? 1 : 0;
	const heap = shot === 'spin' ? ease.out(span(local, 0, Math.max(10, next - cues.spin - 6))) : 0;
	const board1 = shot === 'dark' ? (frame >= at('dark', 'remember') ? 1 : 0) : shot === 'flip' ? 1 : 0;
	const board2 = shot === 'flip' && frame >= posAt ? 1 : 0;
	const boxIn = shot === 'buy' ? ease.back(span(frame, at('buy', 'him') - 3, 8)) : shot === 'fact' ? 1 : 0;

	return (
		<Stage3D
			width={width}
			height={height}
			camera={c}
			look="day"
			dim={dark ? 0.06 : 0.85}
			sky={dark ? '#121320' : '#BFE3F2'}
			fogNear={40}
			fogFar={120}
		>
			<Parlour width={6.4} depth={5} height={3.1} portrait={shot === 'rent' && frame >= at('rent', 'house') ? 'HIS HOUSE NOW' : 'BEST FRIENDS ♥'} />
			<group position={[1.75, 0, -1.7]}>
				<FloorLamp on={dark ? 0.1 : 0.5} />
			</group>
			<group position={[2.1, 0, -0.8]} rotation={[0, -0.5, 0]}>
				<Couch width={1.8} />
			</group>
			<group position={BOARD}>
				<Chalkboard lines={['(−) × (−) =', '(+)']} reveal={board1 + board2} glow={dark ? 1 : board2 ? 0.35 : 0} colors={['#F4F4EC', '#69DB7C']} />
			</group>
			{dark ? <pointLight position={[BOARD[0], 1.6, BOARD[2] + 1.2]} intensity={3.5} distance={4} decay={1.5} color={new THREE.Color('#BFFFD8')} /> : null}

			{/* you */}
			<group>
				<Character position={yPos} facing={yFacing} outfit="generic" top={HERO_TOP} hair="short" pose={yPose} expression={yFace} rightHand={yRight} blink={shot === 'blink' ? local >= 2 && local < 6 : frame % 75 < 3} />
				<group position={yPos} rotation={[0, yFacing, 0]}>
					{showPockets ? <EmptyPockets /> : null}
					{stuckN > 0 && shot !== 'dark' ? <Stuck n={stuckN} pop={lastPop} /> : null}
				</group>
			</group>

			{/* your friend (green shirt, cap) */}
			{showFriend ? (
				<group>
					<Character position={HIM} facing={fFacing} outfit="generic" top={FRIEND_TOP} hair="cap" pose={fPose} expression={fFace} blink={(frame + 30) % 80 < 3} />
					{fPockets ? (
						<group position={HIM} rotation={[0, fFacing, 0]}>
							<EmptyPockets />
						</group>
					) : null}
				</group>
			) : null}
			{inBox ? (
				<group position={[HIM[0], 0, HIM[2]]} scale={[1, boxIn, 1]}>
					<GiftBox w={0.85} h={1.05} lid={1} />
				</group>
			) : null}
			{inBox && boxIn > 0.5 ? (
				<group position={[HIM[0] + 0.32, 1.45, HIM[2] + 0.3]} scale={0.55}>
					<PriceTag text="SOLD" frame={frame} />
				</group>
			) : null}

			{/* the invoice he holds out (frame 0) / you hold out (loop) */}
			{shot === 'h1' || shot === 'h2' || shot === 'more' || shot === 'look' || shot === 'rent' || shot === 'lp2' ? (
				<group position={shot === 'h2' ? [-0.05, 1.36, 1.0] : shot === 'look' ? [-0.12, 1.3, 1.0] : [0.02, 1.33, 0.98]} rotation={[0, shot === 'lp2' ? 0.25 : -0.2, shot === 'lp2' ? 0.06 : -0.06]} scale={shot === 'h2' ? 1.5 : shot === 'h1' || shot === 'lp2' ? lerp(1.95, 1.5, ease.out(span(local, 0, 6))) : 1.7}>
					<Invoice item={shot === 'more' ? 'MORE BROKE' : shot === 'look' ? 'LOOKING AWAY' : shot === 'rent' ? 'RENT (YOUR HOUSE)' : 'BEING BROKE'} />
				</group>
			) : null}
			{shot === 'bill' ? (
				<>
					<group position={[-0.02, 1.3, 1.0]} rotation={[0, 0, -0.08]} scale={1.2}>
						<Invoice item="THIS INVOICE" />
					</group>
					{envIn > 0 ? (
						<group position={[0.36, 1.22, 1.08]} rotation={[0, -0.1, 0.1]} scale={envIn * 1.2}>
							<Envelope />
							<group position={[-0.02, 0.17, 0.02]} scale={0.32}>
								<PriceTag text="$100" frame={frame} />
							</group>
						</group>
					) : null}
				</>
			) : null}
			{shot === 'look' ? (
				<group position={[0.32, 1.52, 0.95]} scale={1.9}>
					<Stopwatch t={local / 30} />
				</group>
			) : null}

			{/* the accountant: also him, in glasses */}
			{acctIn > 0 ? (
				<>
					<group position={ACCT} scale={acctIn}>
						<Character position={[0, 0, 0]} facing={-0.55} outfit="generic" top={FRIEND_TOP} hair="cap" glasses pose={holdOut} expression="smug" blink={(frame + 50) % 90 < 3} />
					</group>
					{shot === 'acct' ? (
						<group position={[ACCT[0] - 0.42, 1.3, ACCT[2] + 0.45]} rotation={[0, 0.3, 0]} scale={acctIn * 1.2}>
							<Invoice title="ACCOUNTANT" item="FEES" amount="$100" />
						</group>
					) : null}
					<Tag at={ACCT} text="ALSO HIM" pop={shot === 'acct' ? (local - 6) / 6 : 1} color="#FF9F1C" />
				</>
			) : null}

			{/* the invoice heap */}
			{shot === 'spin' ? (
				<group position={[YOU[0] + 0.1, 0, YOU[2] - 0.2]}>
					<InvoiceHeap width={3.6} depth={2.4} maxHeight={1.3} level={Math.max(0.05, heap)} count={150} seed="spin" />
				</group>
			) : null}

			{/* money rain on the flip */}
			{shot === 'flip' && frame >= posAt ? (
				<group position={[SPOT[0], 0, SPOT[2] + 0.4]}>
					<MoneyRain frame={frame} start={posAt} area={{width: 3, depth: 1.6, top: 3}} density={1.2} fall={40} />
				</group>
			) : null}
			{shot === 'buy' || shot === 'fact' ? (
				<group position={[0, 0, 0.4]}>
					<MoneyRain frame={frame} start={cues.buy - 30} area={{width: 4, depth: 2, top: 3}} density={0.5} fall={60} />
				</group>
			) : null}
		</Stage3D>
	);
};
