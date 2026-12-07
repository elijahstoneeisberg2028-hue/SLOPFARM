/**
 * FICTIONAL 3D comedy: Money Mistakes "Should You Split the Bill?". Made-up characters only (you, Chewbert the goat,
 * a waiter, a chef, a banker, background diners); unbranded restaurant and bank.
 * New format (6 Dec): calm, ordinary first scene; every beat one notch crazier. Keyed to samples/split-bill/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, person, type Expression, type Pose} from '../kit/Characters3D';
import {Chair, Desk, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Paper} from '../kit/Tuesday3D';
import {Puff} from '../kit/Retro3D';
import {BankLobby} from '../kit/Bank3D';
import {Sign} from '../kit/Buildings3D';
import {ChefHat, Lot, Pan, Restaurant, TableForTwo, TableLeg, Wallet} from '../kit/Bill3D';
import {Swoosh, swooshK} from '../kit/Style3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'menu', 'split', 'table', 'dessert', 'restaurant', 'loan', 'bank', 'owe', 'bill', 'free', 'wallet', 'last', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');

type Cam = {p: Vec3; t: Vec3; fov: number; blur?: number};
const cam = (p: Vec3, t: Vec3, fov = 44, blur = 0): Cam => ({p, t, fov, blur});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const TABLE: Vec3 = [0, 0, 0.4];
const LOT_Z = -0.4;
const WIDE_LOT: [Cam, Cam] = [cam([0.35, 2.3, 5.6], [0, 1.2, -1.0], 46), cam([0.25, 2.0, 4.6], [0, 1.15, -1.0], 46)];
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [cam([0.05, 1.5, 4.2], [0, 1.0, 0.3], 44), cam([0.05, 1.45, 3.5], [0, 1.0, 0.3], 44)],
	menu: [cam([-0.6, 1.4, 1.95], [0.05, 1.3, 0.4], 40, 1), cam([-0.5, 1.38, 1.65], [0.05, 1.3, 0.4], 40, 1)],
	split: [cam([-0.15, 1.35, 1.95], [-0.62, 1.05, 0.4], 40, 0.8), cam([-0.2, 1.33, 1.65], [-0.62, 1.05, 0.4], 40, 0.8)],
	table: [cam([0.05, 1.45, 3.6], [0, 0.95, 0.3], 44), cam([0.05, 1.4, 3.1], [0, 0.95, 0.3], 44)],
	dessert: [cam([0.35, 1.6, 4.7], [0.55, 1.15, -0.6], 44), cam([0.4, 1.55, 4.0], [0.55, 1.15, -0.6], 44)],
	restaurant: WIDE_LOT,
	loan: [cam([0.05, 1.5, 3.5], [0.1, 1.1, -0.4], 44), cam([0.05, 1.45, 3.0], [0.1, 1.1, -0.4], 44)],
	bank: WIDE_LOT,
	owe: [cam([-0.15, 1.35, 1.75], [-0.62, 1.0, LOT_Z], 40, 0.6), cam([-0.2, 1.32, 1.45], [-0.62, 1.0, LOT_Z], 40, 0.6)],
	bill: [cam([0.3, 1.45, 3.0], [0.15, 1.0, LOT_Z - 0.2], 44), cam([0.3, 1.4, 2.6], [0.15, 1.0, LOT_Z - 0.2], 44)],
	free: [cam([-0.1, 1.5, 2.9], [-0.55, 1.35, LOT_Z], 42), cam([-0.1, 1.45, 2.5], [-0.55, 1.35, LOT_Z], 42)],
	wallet: [cam([-0.55, 1.3, 1.3], [0.05, 1.3, LOT_Z], 40, 1), cam([-0.42, 1.28, 0.95], [0.05, 1.3, LOT_Z], 40, 1)],
	last: [cam([0.05, 1.45, 2.9], [0, 1.0, LOT_Z], 44), cam([0.05, 1.4, 2.5], [0, 1.0, LOT_Z], 44)],
	loop: [cam([0.05, 1.45, 3.5], [0, 1.0, 0.3], 44), cam([0.05, 1.5, 4.2], [0, 1.0, 0.3], 44)],
};

const sit: Pose = POSES.sit;
const sitLegs: Pose = {...POSES.sit, lArm: {fwd: 1.0, out: 0.25, bend: 0.5}, rArm: {fwd: 1.0, out: 0.25, bend: 0.5}};
const sitShock: Pose = {...POSES.sit, lArm: {fwd: 0.3, out: 1.3, bend: 1.0, twist: 1.57}, rArm: {fwd: 0.3, out: 1.3, bend: 1.0, twist: 1.57}, spine: -0.1};
const nod: Pose = {...POSES.sit, head: {turn: 0, tilt: 0.3}};
const holdOut: Pose = {...POSES.stand, rArm: {fwd: 1.1, out: 0.1, bend: 0.3}};
const wave: Pose = {...POSES.cheer, rArm: {fwd: 0.25, out: 2.6, bend: 0.15}};

/** Bill / menu / paper in a goat's mouth. */
const InMouth: React.FC<{text: string; s?: number}> = ({text, s = 0.3}) => (
	<group position={[0, -0.02, 0.07]} rotation={[0.2, 0, 0.1]} scale={s}>
		<Paper text={text} />
	</group>
);

export const SplitBill3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const f = frame - cues[shot];
	const k = ease.inOut(Math.min(1, f / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	/* which set: the restaurant turns into a lot on "restaurant"; the bank into a lot on "bank" */
	const restaurantGone = frame >= at('restaurant', 'restaurant');
	const bankGone = frame >= at('bank', 'bank');
	type SetName = 'diner' | 'bank' | 'bankLot' | 'dinerLot';
	const set: SetName =
		shot === 'hook' || shot === 'menu' || shot === 'split' || shot === 'table' || shot === 'dessert' || shot === 'loop'
			? 'diner'
			: shot === 'restaurant'
				? restaurantGone
					? 'dinerLot'
					: 'diner'
				: shot === 'loan'
					? 'bank'
					: shot === 'bank'
						? bankGone
							? 'bankLot'
							: 'bank'
						: 'dinerLot';

	/* camera (+ a smooth zoom punch on impacts: no per-frame shake, which strobes) */
	const [ca0, cb0] = CAMS[shot];
	const [ca, cb] = set === 'diner' && shot === 'restaurant' ? CAMS.table : set === 'bank' && shot === 'bank' ? CAMS.loan : [ca0, cb0];
	const kicks = [at('table', 'table'), at('dessert', 'kitchen'), at('restaurant', 'restaurant'), at('bank', 'bank'), at('bill', 'eats'), at('last', 'yes')];
	const punch = kicks.reduce((m, kf) => (frame >= kf && frame < kf + 14 ? Math.max(m, Math.sin(Math.min(1, (frame - kf) / 3) * Math.PI / 2) * (1 - Math.max(0, (frame - kf - 3) / 11))) : m), 0);
	const p = v3(ca.p, cb.p, k);
	const camera = {position: p, target: v3(ca.t, cb.t, k), fov: lerp(ca.fov, cb.fov, k) - 5 * punch};

	const blinkYou = frame % 80 < 3;
	const You = (pp: Vec3, facing: number, pose: Pose, expr: Expression, right?: React.ReactNode, left?: React.ReactNode) => (
		<Character {...HERO} position={pp} facing={facing} pose={pose} expression={expr} rightHand={right} leftHand={left} blink={blinkYou} />
	);
	const Waiter = (pp: Vec3, facing: number, pose: Pose = POSES.stand, right?: React.ReactNode) => (
		<Character outfit="generic" top="#FFFFFF" legs="#1E1E22" hair="side" hairColor="#5A3A22" position={pp} facing={facing} pose={pose} expression="happy" rightHand={right} blink={(frame + 31) % 77 < 3} />
	);
	const Goat = (pp: Vec3, facing: number, opts: {chewing?: boolean; mouth?: React.ReactNode; face?: 'neutral' | 'smug' | 'shocked' | 'chew'; turn?: number; tilt?: number} = {}) => (
		<group position={pp} rotation={[0, facing, 0]}>
			<Chewbert frame={frame} chewing={opts.chewing ?? true} mouth={opts.mouth} face={opts.face} headTurn={opts.turn} headTilt={opts.tilt} />
		</group>
	);

	let content: React.ReactNode = null;
	if (set === 'diner') {
		const tableGone = (shot === 'table' && frame >= at('table', 'table')) || shot === 'dessert' || shot === 'restaurant';
		const holdingLegs = tableGone;
		/* frame 0 hook: Chewbert is already chewing the menu while you calmly ask the question (and the loop matches it) */
		const menuInMouth = shot === 'hook' || shot === 'menu' || shot === 'loop';
		const kitchenGone = (shot === 'dessert' && frame >= at('dessert', 'kitchen')) || shot === 'restaurant';
		const youPose = holdingLegs ? sitLegs : shot === 'split' && frame >= at('split', 'split') - 4 ? nod : shot === 'menu' ? sitShock : sit;
		const youExpr: Expression = holdingLegs ? 'shocked' : shot === 'menu' ? 'shocked' : shot === 'split' ? 'worried' : 'happy';
		const legs = holdingLegs ? <group rotation={[Math.PI / 2, 0, 0]}><TableLeg /></group> : undefined;
		const chef = shot === 'dessert' && kitchenGone ? span(frame, at('dessert', 'kitchen'), 16) : 0;
		const tableT = shot === 'table' ? span(frame, at('table', 'table') - 2, 14) : 0;
		content = (
			<group>
				<Restaurant kitchenGone={kitchenGone} />
				{tableGone ? null : <TableForTwo p={TABLE} menu={!menuInMouth && shot !== 'split' && shot !== 'table'} />}
				<group position={[TABLE[0], 0.2, TABLE[2]]}>
					<Puff t={tableT} size={1.3} seed="tbl" />
				</group>
				<Chair p={[-0.62, 0, TABLE[2]]} r={[0, Math.PI / 2, 0]} c="#C0392B" />
				<Chair p={[0.62, 0, TABLE[2]]} r={[0, -Math.PI / 2, 0]} c="#C0392B" />
				{You([-0.62, 0, TABLE[2]], Math.PI / 2, youPose, youExpr, legs, legs)}
				{Goat([0.62, 0.485, TABLE[2]], -Math.PI / 2, {chewing: true, mouth: menuInMouth ? (shot === 'menu' ? <InMouth text="MENU" /> : <group position={[0.06, -0.06, 0.1]} rotation={[0, Math.PI / 2 - 0.25, 0.15]} scale={0.6}><Paper text="MENU" /></group>) : undefined, face: shot === 'hook' || shot === 'loop' ? 'chew' : undefined})}
				{shot === 'split' || shot === 'dessert' ? Waiter([0.05, 0, -0.45], 0, POSES.stand, <group rotation={[-1.2, 0, 0]} scale={0.35}><Paper text="ORDER" /></group>) : null}
				{chef > 0 ? (
					<group>
						<Character outfit="generic" top="#FFFFFF" legs="#3A3A40" hair="bald" position={[1.35, 0, lerp(-2.3, -1.4, ease.out(chef))]} facing={0} pose={{...POSES.shocked, rArm: {fwd: 0.6, out: 0.4, bend: 0.4}}} expression="shocked" rightHand={<Pan />} headProp={<ChefHat />} blink={false} />
						<group position={[1.35, 0.4, -2.3]}>
							<Puff t={span(frame, at('dessert', 'kitchen') - 2, 14)} size={1.6} seed="kit" />
						</group>
					</group>
				) : null}
			</group>
		);
	} else if (set === 'bank') {
		const bankChew = shot === 'bank';
		content = (
			<group>
				<BankLobby sign="BANK" />
				<Desk p={[0.15, 0, -0.55]} r={[0, Math.PI / 2, 0]} />
				<Sign p={[0.15, 0.95, -0.15]} w={0.5} h={0.14} text="LOANS" opts={{fg: '#FFFFFF', bg: '#2E5E4E', face: 'sans', weight: 900}} />
				<Character outfit="banker" position={[0.9, 0, -0.55]} facing={-Math.PI / 2} pose={frame >= at('loan', 'yes') - 4 ? POSES.give : POSES.stand} expression="happy" blink={(frame + 11) % 70 < 3} />
				{You([-0.6, 0, -0.45], Math.PI / 2, frame >= at('loan', 'yes') - 4 ? POSES.cheer : POSES.stand, 'happy')}
				{Goat([-0.3, 0, 0.4], Math.PI / 2 - 0.3, {chewing: bankChew})}
			</group>
		);
	} else {
		/* the lots */
		const marble = set === 'bankLot';
		const billT = shot === 'bill' ? span(frame, cues.bill, Math.max(1, at('bill', 'eats') - cues.bill - 2)) : 0;
		const billEaten = (shot === 'bill' && frame >= at('bill', 'eats')) || shot === 'free';
		const walletEaten = shot === 'last';
		const standing = shot === 'free' || shot === 'wallet' || shot === 'last';
		const youPose: Pose =
			shot === 'restaurant' ? sitLegs : shot === 'owe' ? sitLegs : shot === 'bill' ? sit : shot === 'free' ? (frame >= at('free', 'genius') - 4 ? wave : POSES.cheer) : shot === 'wallet' ? holdOut : shot === 'last' ? POSES.panic : POSES.stand;
		const youExpr: Expression = shot === 'free' || shot === 'wallet' ? 'happy' : shot === 'last' || shot === 'restaurant' ? 'shocked' : 'worried';
		const legs = (shot === 'restaurant' || shot === 'owe') && !marble ? <group rotation={[Math.PI / 2, 0, 0]}><TableLeg /></group> : undefined;
		const youRight = shot === 'free' || shot === 'wallet' ? <Wallet s={1.3} /> : legs;
		const goatMouth = billEaten ? <InMouth text="BILL" /> : walletEaten ? <group position={[0, -0.02, 0.08]} rotation={[0.3, 0, 0]}><Wallet s={0.9} /></group> : undefined;
		content = (
			<group>
				<Lot floor={marble ? 'marble' : 'diner'} sign={marble ? 'BANK' : 'DINER'} />
				{marble ? (
					<group>
						<Desk p={[0.6, 0, -1.2]} r={[0, Math.PI / 2, 0]} />
						<Character outfit="banker" position={[1.35, 0, -1.2]} facing={-Math.PI / 2} pose={POSES.stand} expression="shocked" blink={false} />
						{You([-0.5, 0, -0.6], 0.5, POSES.shocked, 'shocked')}
						{Goat([0.0, 0, 0.1], -0.6, {chewing: true})}
					</group>
				) : (
					<group>
						{standing ? null : <Chair p={[-0.62, 0, LOT_Z]} r={[0, Math.PI / 2, 0]} c="#C0392B" />}
						<Chair p={[0.62, 0, LOT_Z]} r={[0, -Math.PI / 2, 0]} c="#C0392B" />
						{You(standing ? [-0.55, 0, LOT_Z + 0.1] : [-0.62, 0, LOT_Z], standing ? 0.9 : Math.PI / 2, youPose, youExpr, youRight, standing ? undefined : legs)}
						{Goat([0.62, 0.485, LOT_Z], -Math.PI / 2 + (shot === 'wallet' ? 0.35 : 0), {
							chewing: !(shot === 'wallet'),
							mouth: goatMouth,
							face: shot === 'wallet' ? 'smug' : undefined,
							tilt: shot === 'wallet' ? -0.35 * ease.out(span(frame, cues.wallet, 20)) : 0,
						})}
						{shot === 'restaurant' || shot === 'owe' || shot === 'bill'
							? Waiter(
									shot === 'bill' ? [lerp(-0.1, 0.2, ease.out(billT)), 0, lerp(-1.6, -1.0, ease.out(billT))] : [0.05, 0, -1.25],
									shot === 'bill' ? 0.4 : 0,
									shot === 'bill' && !billEaten ? holdOut : POSES.stand,
									shot === 'bill' && !billEaten ? <group rotation={[-1.4, 0, 0]} scale={0.4}><Paper text="BILL" /></group> : <group rotation={[-1.2, 0, 0]} scale={0.35}><Paper text="ORDER" /></group>,
								)
							: null}
						{shot === 'free' ? (
							<group position={[-0.55, 1.3, LOT_Z + 0.1]}>
								<Swoosh frame={frame} k={swooshK(frame, at('free', 'genius') - 3, 16)} r={0.8} />
							</group>
						) : null}
						{shot === 'last' ? (
							<group position={[0.62, 0.9, LOT_Z]}>
								<Swoosh frame={frame} k={swooshK(frame, at('last', 'yes') - 3, 14)} r={0.45} />
							</group>
						) : null}
					</group>
				)}
			</group>
		);
	}

	const kind = set === 'dinerLot' || set === 'bankLot' ? 'street' : 'kitchen';
	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(kind, 'day')} sky={kind === 'street' ? '#9ED3F0' : '#F3E3C3'} blur={ca.blur ?? 0}>
			{content}
		</Stage3D>
	);
};
