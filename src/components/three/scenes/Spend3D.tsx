/**
 * FICTIONAL 3D comedy: Money Mistakes "Thirty Seconds to Spend Ten Million". Made-up characters only (you, Chewbert);
 * unbranded. Keyed to samples/spend30/timeline.json. A countdown clock runs on screen. Frame 0 = you holding the cash on
 * the start line; the ending replays that shot (PRE frames before the last frame) so the last frame is frame 0.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, Street} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Stick} from '../kit/Tattoo3D';
import {Mansion} from '../kit/Comedy3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'mansion', 'yacht', 'island', 'goat', 'genius', 'eat', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));

const YOU: Vec3 = [-0.6, 0, -2.4];
const YOUF = 0.4;
const CH: Vec3 = [0.9, 0.6, -3.0];
const CHF = -0.5;
const MOUTH: Vec3 = [CH[0] + Math.sin(CHF) * 0.5, CH[1] + 0.79, CH[2] + Math.cos(CHF) * 0.5];
const HAND: Vec3 = [YOU[0] + Math.sin(YOUF) * 0.45, 1.15, YOU[2] + Math.cos(YOUF) * 0.45];

const START = cam([-0.2, 1.45, 1.0], [-0.3, 1.1, -2.4], 46);
const WIDE = cam([0.1, 1.9, 3.4], [0.1, 1.25, -3.6], 58);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.2, 1.4, 0.7], [-0.3, 1.1, -2.4], 44)],
	mansion: [WIDE, WIDE],
	yacht: [WIDE, WIDE],
	island: [WIDE, WIDE],
	goat: [WIDE, cam([0.5, 1.7, 1.3], [0.9, 1.4, -3.0], 48)],
	genius: [cam([0.0, 1.6, 1.0], [-0.3, 1.4, -2.4], 46), cam([-0.2, 1.55, 0.3], [-0.45, 1.5, -2.4], 40)],
	eat: [cam([0.5, 1.7, 1.0], [0.9, 1.4, -3.0], 48), cam([0.6, 1.7, 0.6], [0.9, 1.4, -3.0], 46)],
	loop: [cam([0.0, 1.6, 1.6], [-0.3, 1.1, -2.4], 50), START],
};

const Bill: React.FC<{s?: number; text?: string}> = ({s = 1, text = '$'}) => (
	<group scale={s}>
		<B p={[0, 0, 0]} s={[0.24, 0.11, 0.006]} c="#7BC47F" />
		<Sign p={[0, 0, 0.004]} w={0.2} h={0.08} text={text} lit opts={{fg: '#0B3D1A', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
	</group>
);
const Tag: React.FC<{p: Vec3; t: number; text: string}> = ({p, t, text}) =>
	t > 0 ? (
		<group position={p} scale={ease.out(t)}>
			<B p={[0, 0, 0]} s={[0.7, 0.3, 0.03]} c="#FFD400" />
			<Sign p={[0, 0, 0.02]} w={0.64} h={0.22} text={text} lit opts={{fg: '#111111', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
		</group>
	) : null;

export const Spend3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const rawShot = shotAt(cues, frame);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const S: Shot = ending ? 'hook' : rawShot;
	const idx = SHOTS.indexOf(rawShot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[rawShot]) / Math.max(1, next - cues[rawShot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[rawShot];
		const kc = rawShot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : rawShot === 'hook' ? sm((frame - 14) / Math.max(1, cues.mansion - 14)) : rawShot === 'genius' ? sm((frame - at('genius', 'Genius') + 4) / 12) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const kicks = [at('mansion', 'mansion'), at('yacht', 'yacht'), at('island', 'island'), at('goat', 'Except'), at('eat', 'eats'), at('eat', 'up')];
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const gPush = rawShot === 'genius' && !ending ? sm((frame - at('genius', 'Genius') + 2) / 10) : 0;
	const camera = {position: c.p, target: c.t, fov: c.fov - 5 * punch - 5 * gPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	/* things you have bought so far (permanent once bought) */
	const bought = (shot: Shot, word: string) => !ending && (idx > SHOTS.indexOf(shot) || (rawShot === shot && frame >= at(shot, word) - 6));
	const mansionT = !ending && idx >= 1 ? span(frame, at('mansion', 'mansion') - 4, 8) : 0;
	const yachtT = !ending && idx >= 2 ? span(frame, at('yacht', 'yacht') - 4, 8) : 0;
	const islandT = !ending && idx >= 3 ? span(frame, at('island', 'island') - 4, 8) : 0;
	const tagM = rawShot === 'mansion' || rawShot === 'yacht' ? span(frame, at('mansion', 'dollar') - 2, 5) : 0;
	const tagY = rawShot === 'yacht' || rawShot === 'island' ? span(frame, at('yacht', 'dollar') - 2, 5) : 0;
	const tagI = rawShot === 'island' || rawShot === 'goat' ? span(frame, at('island', 'dollar') - 2, 5) : 0;
	const showChew = !ending && idx >= 4 && rawShot !== 'loop';
	const goatPrice = !ending && (rawShot === 'goat' || rawShot === 'genius') ? span(frame, at('goat', 'goat') - 2, 6) : 0;

	let pose: Pose = mixPose(POSES.give, POSES.holdMoney, 0.5);
	let expr: Expression = 'happy';
	let hand: React.ReactNode = <Bill s={1.5} text="$10M" />;
	if (S === 'mansion' || S === 'yacht' || S === 'island') pose = POSES.cheer;
	if (S === 'goat') { pose = POSES.worried; expr = 'worried'; }
	if (rawShot === 'genius' && !ending) {
		const g = frame >= at('genius', 'Genius') - 4;
		pose = g ? POSES.smug : POSES.give;
		expr = g ? 'smug' : 'worried';
	}
	if (rawShot === 'eat' && !ending) { pose = POSES.shocked; expr = 'shocked'; hand = undefined; }
	if (rawShot === 'loop' && !ending) { pose = mixPose(POSES.give, POSES.holdMoney, 0.5); hand = <Bill s={1.5} text="$10M" />; }
	if (rawShot === 'genius' && !ending && frame >= at('genius', 'him') + 2) hand = undefined;

	/* the cash flies from your hand to his mouth on "him" */
	const flyT = rawShot === 'genius' && !ending ? span(frame, at('genius', 'him') + 2, 10) : 0;
	const chewMouth = rawShot === 'eat' && !ending ? <group position={[0, -0.05, 0.1]} rotation={[0.3, 0, 0]}><Bill s={Math.max(0.25, 1 - sm((frame - at('eat', 'eats') + 4) / 10) * 0.8)} /></group> : undefined;

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('street', 'day')} sky="#FFE0B0" floor={0}>
			<Street mood="day" clear />
			{mansionT > 0 ? (
				<group position={[-1.5, 0, -5.0]} scale={1.15 * ease.out(mansionT)}>
					<B p={[0, 0.01, 0.2]} s={[3.0, 0.02, 2.0]} c="#3DAA4F" />
					<Mansion />
				</group>
			) : null}
			{yachtT > 0 ? (
				<group position={[1.3, 0, -4.3]} scale={1.2 * ease.out(yachtT)}>
					<B p={[0, 0.08, 0]} s={[2.6, 0.16, 1.4]} c="#2F7FD6" />
					<B p={[0, 0.3, 0]} s={[2.0, 0.5, 0.8]} c="#C8102E" />
					<B p={[0.1, 0.7, 0]} s={[1.0, 0.35, 0.6]} c="#FFD400" />
					<B p={[0.1, 0.95, 0]} s={[0.6, 0.18, 0.4]} c="#3A7BD5" />
					<B p={[0.1, 1.3, 0]} s={[0.04, 0.6, 0.04]} c="#9B6B3E" />
				</group>
			) : null}
			{islandT > 0 ? (
				<group position={[0.45, 0, -3.9]} scale={0.7 * ease.out(islandT)}>
					<mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.8, 0.95, 0.2, 16]} /><meshStandardMaterial color="#F2B84B" /></mesh>
					<Stick a={[0.1, 0.2, 0]} b={[0.25, 1.1, 0]} r={0.04} c="#8B5A35" />
					{[0, 1, 2, 3].map((i) => <B key={i} p={[0.25 + Math.cos(i * 1.6) * 0.3, 1.15, Math.sin(i * 1.6) * 0.3]} s={[0.4, 0.05, 0.12]} r={[0, i * 1.6, 0.3]} c="#3DAA4F" />)}
				</group>
			) : null}
			<Tag p={[-0.9, 1.6, -4.4]} t={tagM} text="$1" />
			<Tag p={[1.2, 1.7, -3.8]} t={tagY} text="$1" />
			<Tag p={[0.45, 1.5, -3.3]} t={tagI} text="$1" />
			<B p={[CH[0], 0.3, CH[2]]} s={[0.75, 0.6, 0.6]} c="#9B6B3E" />
			{showChew ? (
				<group position={CH} rotation={[0, CHF, 0]}>
					<Chewbert frame={edge ? 36 : frame + 36} chewing face={rawShot === 'eat' ? 'chew' : 'smug'} mouth={chewMouth} />
				</group>
			) : null}
			{goatPrice > 0 ? <Tag p={[CH[0] + 0.1, 1.95, CH[2] + 0.3]} t={goatPrice} text="$10M" /> : null}
			<Character {...HERO} position={YOU} facing={YOUF} pose={pose} expression={expr} blink={blink} rightHand={hand} />
			{flyT > 0 && flyT < 1 ? (
				<group position={v3(HAND, MOUTH, flyT)} rotation={[0, 0.4, flyT * 6]}><Bill s={1.5} text="$10M" /></group>
			) : null}
			<pointLight position={[0, 2.6, 0.5]} intensity={1.8} distance={7} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
