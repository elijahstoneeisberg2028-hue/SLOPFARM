/**
 * FICTIONAL 3D comedy: Money Mistakes "Money Burns a Hole in Your Pocket". Made-up characters only (you, Chewbert the
 * goat as a tailor); unbranded. Keyed to samples/pocket/timeline.json. Frame 0 = you stuffing a million into your
 * pocket; the ending re-renders that same shot (PRE frames before the last frame), so the last frame is frame 0.
 */
import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, Street} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Puff} from '../kit/Retro3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'fall', 'legs', 'tailor', 'genius', 'eat', 'see', 'loop'] as const;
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

const YOU: Vec3 = [-0.5, 0, -2.4];
const YOUF = 0.35;
/** a point on your body in world space (x right, z forward in your own frame) */
const onYou = (x: number, y: number, z: number): Vec3 => [YOU[0] + x * Math.cos(YOUF) + z * Math.sin(YOUF), y, YOU[2] - x * Math.sin(YOUF) + z * Math.cos(YOUF)];
const POCKET = onYou(0.2, 0.86, 0.2);
const CRATE: Vec3 = [0.75, 0, -3.1];
const CH: Vec3 = [0.75, 0.6, -3.1];
const CHF = -0.5;
const MOUTH: Vec3 = [CH[0] + Math.sin(CHF) * 0.5, CH[1] + 0.79, CH[2] + Math.cos(CHF) * 0.5];

const START = cam([-0.2, 1.35, 0.9], [-0.35, 1.0, -2.3], 46);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.2, 1.3, 0.55], [-0.3, 0.95, -2.3], 44)],
	fall: [cam([-0.2, 1.1, 0.9], [-0.35, 0.8, -2.3], 46), cam([-0.2, 0.9, 0.7], [-0.35, 0.6, -2.3], 44)],
	legs: [cam([-0.2, 0.9, 1.0], [-0.35, 0.5, -2.3], 46), cam([-0.2, 0.7, 0.8], [-0.35, 0.3, -2.3], 44)],
	tailor: [cam([0.0, 1.6, 1.4], [0.15, 1.2, -2.8], 50), cam([0.15, 1.6, 1.0], [0.3, 1.3, -2.9], 48)],
	genius: [cam([0.0, 1.6, 0.9], [-0.35, 1.4, -2.3], 46), cam([-0.1, 1.55, 0.2], [-0.4, 1.5, -2.3], 40)],
	eat: [cam([0.2, 1.7, 0.9], [0.55, 1.4, -3.0], 48), cam([0.3, 1.7, 0.5], [0.55, 1.4, -3.0], 46)],
	see: [cam([0.25, 1.7, 0.4], [0.65, 1.4, -3.0], 46), cam([0.3, 1.75, 0.0], [0.65, 1.4, -3.0], 44)],
	loop: [cam([0.0, 1.5, 1.3], [-0.2, 1.1, -2.3], 50), START],
};

const Bill: React.FC<{s?: number; text?: string}> = ({s = 1, text = '$'}) => (
	<group scale={s}>
		<B p={[0, 0, 0]} s={[0.24, 0.11, 0.006]} c="#7BC47F" />
		<Sign p={[0, 0, 0.004]} w={0.2} h={0.08} text={text} lit opts={{fg: '#0B3D1A', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
	</group>
);
/** a burn hole: dark (or see-through) disc with a glowing fire ring */
const Hole: React.FC<{p: Vec3; r: number; fill: string; flicker: number}> = ({p, r, fill, flicker}) =>
	r > 0.005 ? (
		<group position={p}>
			<mesh position={[0, 0, 0.012]}><circleGeometry args={[r, 20]} /><meshBasicMaterial color={fill} /></mesh>
			<mesh position={[0, 0, 0.008]}><ringGeometry args={[r, r * 1.35, 20]} /><meshBasicMaterial color={flicker % 2 ? '#FF8A00' : '#FF3B1E'} /></mesh>
			<mesh position={[0, 0, 0.004]}><ringGeometry args={[r * 1.35, r * 1.7, 20]} /><meshBasicMaterial color="#3A2410" /></mesh>
		</group>
	) : null;

export const Pocket3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const rawShot = shotAt(cues, frame);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	/* the ending replays the opening shot: S/F are the shot and clock the scene is drawn with */
	const S: Shot = ending ? 'hook' : rawShot;
	const F = ending ? frame - endStart : frame + PRE;
	const idx = SHOTS.indexOf(rawShot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[rawShot]) / Math.max(1, next - cues[rawShot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[rawShot];
		const kc = rawShot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : rawShot === 'hook' ? sm((frame - 12) / Math.max(1, cues.fall - 12)) : rawShot === 'genius' ? sm((frame - at('genius', 'Genius') + 4) / 12) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const kicks = [at('hook', 'hole'), at('fall', 'growing'), at('legs', 'shoes'), at('tailor', 'tailor'), at('eat', 'through'), at('see', 'still')];
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const gPush = rawShot === 'genius' && !ending ? sm((frame - at('genius', 'Genius') + 2) / 10) : 0;
	const camera = {position: c.p, target: c.t, fov: c.fov - 5 * punch - 5 * gPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;
	const flick = Math.floor(frame / 3);

	/* your pocket burns from "hole" on; the hole is grown by the cues */
	const burnT = S === 'hook' ? Math.max(0, (F - at('hook', 'hole') + 2) / 24) : 1;
	const pocketR = S === 'hook' ? 0.025 + 0.03 * Math.min(1, burnT) : S === 'fall' ? lerp(0.055, 0.11, sm((frame - cues.fall) / 25)) : 0.11;
	const legT = S === 'legs' ? sm((frame - cues.legs) / 20) : S === 'hook' || S === 'fall' ? 0 : 1;
	const shoeT = S === 'legs' ? sm((frame - at('legs', 'shoes') + 2) / 14) : S === 'hook' || S === 'fall' ? 0 : 1;
	const youHole = S !== 'eat' && S !== 'see';

	let pose: Pose = mixPose(POSES.give, POSES.holdMoney, 0.4);
	let expr: Expression = 'happy';
	let hand: React.ReactNode = <Bill s={1} />;
	if (S === 'hook') pose = mixPose(POSES.give, POSES.holdMoney, 0.6);
	if (S === 'hook' && F >= at('hook', 'burns')) expr = 'worried';
	if (S === 'fall' || S === 'legs') {
		pose = POSES.panic;
		expr = 'shocked';
		hand = undefined;
	}
	if (S === 'tailor') {
		pose = POSES.worried;
		expr = 'worried';
		hand = undefined;
	}
	if (S === 'genius') {
		const g = frame >= at('genius', 'Genius') - 4;
		pose = g ? POSES.smug : POSES.give;
		expr = g ? 'smug' : 'happy';
		hand = <Bill s={1.5} />;
	}
	if (S === 'eat' || S === 'see') {
		pose = S === 'see' ? POSES.shocked : POSES.worried;
		expr = 'shocked';
		hand = undefined;
	}
	if (S === 'loop') {
		pose = mixPose(POSES.give, POSES.holdMoney, 0.4);
		expr = 'happy';
		hand = <Bill s={1} />;
	}
	if (S === 'hook') hand = <Bill s={1.3} text="$1M" />;
	if (S === 'loop') hand = <Bill s={1.3} text="$1M" />;

	/* money pouring out of the hole */
	const money: React.ReactNode[] = [];
	if (!ending) {
		const f0 = rawShot === 'fall' ? frame - cues.fall : rawShot === 'legs' ? 24 + (frame - cues.legs) * 0.5 : -1;
		if (f0 >= 0) {
			for (let i = 0; i < 12; i++) {
				const t = Math.max(0, f0 - i * 2) / 14;
				if (f0 - i * 2 < 0) continue;
				const y = Math.max(0.03, POCKET[1] - 3.2 * t * t);
				money.push(<group key={i} position={[POCKET[0] + 0.1 * Math.sin(i * 2.1) * (1 + t), y, POCKET[2] + 0.05 * i * 0.1]} rotation={[-Math.PI / 2 + (y > 0.05 ? 0.4 * Math.sin(t * 8 + i) : 0), 0, i]}><Bill s={0.7} /></group>);
			}
		}
	}

	/* Chewbert: tailor, eats the cash, goes see-through */
	const eatT = S === 'eat' ? sm((frame - at('eat', 'eats') + 4) / 8) : 0;
	const holeT = S === 'eat' ? sm((frame - at('eat', 'through') + 2) / 18) : S === 'see' ? 1 : 0;
	const chewMouth = S === 'genius' && frame >= at('genius', 'cash') ? <group position={[0, -0.05, 0.1]} rotation={[0.3, 0, 0]}><Bill s={0.8} /></group> : S === 'eat' ? <group position={[0, -0.05, 0.1]} rotation={[0.3, 0, 0]}><Bill s={Math.max(0.2, 1 - eatT * 0.8)} /></group> : undefined;
	const showChew = S !== 'hook' && S !== 'fall' && S !== 'legs' && S !== 'loop';

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('street', 'day')} sky="#FFE0B0" floor={0}>
			<Street mood="day" clear />
			{S === 'tailor' || S === 'genius' ? (
				<group position={[CRATE[0] + 1.0, 0.2, CRATE[2] - 0.5]}>
					<B p={[0, 1.0, 0]} s={[1.1, 0.34, 0.04]} c="#15171C" />
					<Sign p={[0, 1.0, 0.025]} w={1.0} h={0.24} text="TAILOR" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
				</group>
			) : null}
			<B p={[CRATE[0], 0.3, CRATE[2]]} s={[0.75, 0.6, 0.6]} c="#9B6B3E" />
			{showChew ? (
				<group position={CH} rotation={[0, CHF, 0]}>
					<Chewbert frame={edge ? 36 : frame + 36} chewing face={S === 'see' ? 'smug' : 'chew'} mouth={chewMouth} />
				</group>
			) : null}
			{S === 'eat' || S === 'see' ? (
				<Hole p={[CH[0] + 0.1, CH[1] + 0.45, CH[2] + 0.28]} r={0.1 * holeT} fill="#BFE3F2" flicker={flick} />
			) : null}
			<Character {...HERO} position={YOU} facing={YOUF} pose={pose} expression={expr} blink={blink} rightHand={hand} />
			{youHole ? (
				<group>
					<Hole p={[POCKET[0], POCKET[1], POCKET[2] + 0.1]} r={pocketR} fill="#2A1A10" flicker={flick} />
					{legT > 0 ? <Hole p={[onYou(-0.1, 0.5, 0.2)[0], 0.5, onYou(-0.1, 0.5, 0.2)[2] + 0.1]} r={0.12 * legT} fill="#2A1A10" flicker={flick} /> : null}
					{shoeT > 0 ? <Hole p={[onYou(0.12, 0.05, 0.18)[0], 0.06, onYou(0.12, 0.05, 0.18)[2] + 0.1]} r={0.07 * shoeT} fill="#2A1A10" flicker={flick} /> : null}
				</group>
			) : null}
			{S === 'hook' || S === 'loop' ? (
				<group position={[POCKET[0] + 0.02, POCKET[1] + 0.12, POCKET[2] + 0.12]}>
					<Puff t={((F % 40) / 40) * 0.9} size={0.22} seed="smoke" />
				</group>
			) : null}
			{money}
			{S === 'genius' && frame >= at('genius', 'cash') - 2 && frame < at('genius', 'cash') + 12 ? (
				<group position={v3(onYou(0.3, 1.2, 0.3), MOUTH, sm((frame - at('genius', 'cash') + 2) / 12))}><Bill s={1.4} /></group>
			) : null}
			<pointLight position={[0, 2.6, 0.5]} intensity={1.8} distance={7} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
