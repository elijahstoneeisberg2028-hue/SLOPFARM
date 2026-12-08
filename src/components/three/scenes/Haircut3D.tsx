/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Portfolio Needs a Haircut". Made-up characters only (you, Chewbert the goat
 * barber); unbranded. Keyed to samples/haircut/timeline.json. Frame 0 = you in the barber chair with long hair; the ending
 * replays that shot (PRE frames before the last frame) so the last frame is frame 0.
 */
import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, type Expression, type Hair, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, tm, speckTex, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Stick} from '../kit/Tattoo3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'goat', 'snip', 'genius', 'shred', 'confetti', 'loop'] as const;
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

const YOU: Vec3 = [-0.45, 0.0, -2.1];
const CH: Vec3 = [0.75, 0.6, -2.5];
const CHF = -0.7;
const MOUTH: Vec3 = [CH[0] + Math.sin(CHF) * 0.5, CH[1] + 0.79, CH[2] + Math.cos(CHF) * 0.5];
const HEAD: Vec3 = [YOU[0], 1.35, YOU[2] + 0.1];

const START = cam([-0.1, 1.45, 1.5], [-0.15, 1.2, -2.2], 46);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.1, 1.45, 1.2], [-0.15, 1.2, -2.2], 44)],
	goat: [cam([0.2, 1.5, 1.8], [0.2, 1.2, -2.3], 50), cam([0.4, 1.5, 1.2], [0.5, 1.3, -2.4], 46)],
	snip: [cam([0.0, 1.5, 1.2], [0.0, 1.25, -2.3], 44), cam([-0.2, 1.5, 0.8], [-0.1, 1.3, -2.2], 42)],
	genius: [cam([0.0, 1.5, 1.0], [-0.3, 1.3, -2.2], 44), cam([-0.2, 1.45, 0.4], [-0.35, 1.3, -2.2], 38)],
	shred: [cam([0.3, 1.5, 1.4], [0.3, 1.2, -2.3], 48), cam([0.4, 1.5, 1.0], [0.5, 1.3, -2.4], 46)],
	confetti: [cam([0.1, 1.5, 1.6], [0.0, 1.2, -2.3], 50), cam([-0.1, 1.5, 1.0], [-0.2, 1.25, -2.2], 44)],
	loop: [cam([0.1, 1.5, 1.7], [0.0, 1.2, -2.3], 50), START],
};

const Cert: React.FC<{half?: number}> = ({half = 1}) => (
	<group>
		<B p={[0, 0, 0]} s={[0.26 * half, 0.18, 0.01]} c="#FFFDF2" />
		<Sign p={[0, 0.02, 0.008]} w={0.22 * half} h={0.09} text="STOCK" lit opts={{fg: '#1E2430', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
	</group>
);
const Scissors: React.FC<{open: number}> = ({open}) => (
	<group>
		<Stick a={[0, 0, 0]} b={[0.04 + open * 0.05, 0.24, 0]} r={0.012} c="#C9CED6" />
		<Stick a={[0, 0, 0]} b={[-0.04 - open * 0.05, 0.24, 0]} r={0.012} c="#C9CED6" />
		<B p={[0.05, -0.03, 0]} s={[0.05, 0.05, 0.015]} c="#C8102E" />
		<B p={[-0.05, -0.03, 0]} s={[0.05, 0.05, 0.015]} c="#C8102E" />
	</group>
);

export const Haircut3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const rawShot = shotAt(cues, frame);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const idx = SHOTS.indexOf(rawShot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[rawShot]) / Math.max(1, next - cues[rawShot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[rawShot];
		const kc = rawShot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : rawShot === 'hook' ? sm((frame - 14) / Math.max(1, cues.goat - 14)) : rawShot === 'genius' ? sm((frame - at('genius', 'Genius') + 4) / 12) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const kicks = [at('goat', 'goat'), at('snip', 'hair'), at('shred', 'half'), at('shred', 'again'), at('confetti', 'confetti'), at('confetti', 'bald')];
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const gPush = rawShot === 'genius' && !ending ? sm((frame - at('genius', 'Genius') + 2) / 10) : 0;
	const camera = {position: c.p, target: c.t, fov: c.fov - 5 * punch - 5 * gPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	/* hair: long -> short ("cuts") -> bald ("hair") -> grows back through the loop */
	let hair: Hair = 'long';
	if (!ending) {
		if (rawShot === 'snip') hair = frame >= at('snip', 'hair') ? 'bald' : frame >= at('snip', 'cuts') ? 'short' : 'long';
		else if (idx > SHOTS.indexOf('snip') && rawShot !== 'loop') hair = 'bald';
		else if (rawShot === 'loop') hair = frame >= at('loop', 'grows') + 10 ? 'long' : frame >= at('loop', 'grows') ? 'short' : frame >= at('loop', 'stocks') ? 'bald' : 'bald';
	}

	let pose: Pose = mixPose(POSES.stand, POSES.worried, 0.4);
	let expr: Expression = 'happy';
	if (rawShot === 'goat') expr = 'worried';
	if (rawShot === 'snip') { pose = POSES.shocked; expr = 'shocked'; }
	if (rawShot === 'genius') {
		const g = frame >= at('genius', 'Genius') - 4;
		pose = g ? POSES.smug : POSES.give;
		expr = g ? 'smug' : 'worried';
	}
	if (rawShot === 'shred') { pose = POSES.worried; expr = 'worried'; }
	if (rawShot === 'confetti') { pose = POSES.shocked; expr = 'shocked'; }
	if (rawShot === 'loop' && !ending) { pose = POSES.give; expr = 'happy'; }

	/* scissors snip near your head during "snip", then at the stock during "shred" */
	const open = Math.abs(Math.sin(frame * 0.7));
	const scissorsPos: Vec3 = rawShot === 'snip' ? [HEAD[0] + 0.25, HEAD[1] + 0.15, HEAD[2] + 0.2] : rawShot === 'shred' ? [CH[0] - 0.35, 1.3, CH[2] + 0.4] : rawShot === 'goat' ? [MOUTH[0], MOUTH[1], MOUTH[2]] : [0, -9, 0];
	const scissorsShown = !ending && (rawShot === 'goat' || rawShot === 'snip' || rawShot === 'shred');

	/* hair clippings fall while cutting */
	const clips: React.ReactNode[] = [];
	if (!ending && rawShot === 'snip') {
		const t0 = frame - at('snip', 'cuts');
		if (t0 >= 0 && t0 < 40) {
			for (let i = 0; i < 12; i++) {
				const t = Math.max(0, t0 - i) / 20;
				clips.push(<B key={i} p={[HEAD[0] + (random(`h${i}`) - 0.5) * 0.8, Math.max(0.05, HEAD[1] + 0.2 - 3 * t * t), HEAD[2] + 0.15]} s={[0.05, 0.14, 0.02]} r={[0, 0, i]} c="#2B1B10" />);
			}
		}
	}

	/* stock certificate: you hand it over, he cuts it in half, then in half again, then confetti */
	const certShown = !ending && (rawShot === 'genius' || rawShot === 'shred');
	const half1 = rawShot === 'shred' ? sm((frame - at('shred', 'half')) / 6) : 0;
	const half2 = rawShot === 'shred' ? sm((frame - at('shred', 'again')) / 6) : 0;
	const conf: React.ReactNode[] = [];
	if (!ending && rawShot === 'confetti') {
		const t0 = frame - cues.confetti;
		for (let i = 0; i < 28; i++) {
			const t = Math.max(0, t0 - (i % 8)) / 40;
			conf.push(<B key={i} p={[-0.9 + random(`cx${i}`) * 2.2, Math.max(0.05, 2.4 - 1.8 * t - random(`cy${i}`) * 0.4), -2.1 + random(`cz${i}`) * 0.8]} s={[0.07, 0.04, 0.01]} r={[t0 * 0.3 + i, i, 0]} c={['#FFFDF2', '#7BC47F', '#FFD400', '#FF3B3B'][i % 4]!} />);
		}
	}

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('shop', 'day')} sky="#BFE3F2" floor={0}>
			<RoomShell w={5.6} d={5} h={3.0} floor={tm('bbfloor', tileTex('#2A2D33', '#F4F0E8', '#1E2024', 8, 6))} wall={tm('bbwall', speckTex('#E9E1CF', 0.03))} lower={tm('bblow', speckTex('#1E4F8E', 0.03))} trim="#FFFFFF" />
			{/* mirror, barber pole, sign */}
			<B p={[-0.6, 1.5, -2.46]} s={[1.5, 1.2, 0.04]} c="#8B5A35" />
			<B p={[-0.6, 1.5, -2.43]} s={[1.38, 1.08, 0.02]} c="#BFD8E8" />
			<mesh position={[-2.1, 1.1, -2.2]}><cylinderGeometry args={[0.11, 0.11, 1.2, 14]} /><meshStandardMaterial color="#C8102E" /></mesh>
			<mesh position={[-2.1, 1.1, -2.2]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.112, 0.112, 0.4, 14]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
			<B p={[1.55, 2.25, -2.46]} s={[1.2, 0.36, 0.04]} c="#15171C" />
			<Sign p={[1.55, 2.25, -2.43]} w={1.1} h={0.24} text="BARBER" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			{/* chair */}
			<B p={[YOU[0], 0.28, YOU[2]]} s={[0.7, 0.5, 0.7]} c="#C8102E" />
			<B p={[YOU[0], 0.1, YOU[2]]} s={[0.3, 0.2, 0.3]} c="#2A2D33" />
			<B p={[YOU[0], 0.75, YOU[2] - 0.35]} s={[0.7, 0.9, 0.1]} c="#C8102E" />
			{/* goat barber on a crate */}
			<B p={[CH[0], 0.3, CH[2]]} s={[0.75, 0.6, 0.6]} c="#9B6B3E" />
			<group position={CH} rotation={[0, CHF, 0]}>
				<Chewbert frame={edge ? 36 : frame + 36} chewing={false} face={rawShot === 'confetti' || rawShot === 'shred' ? 'smug' : 'neutral'} />
			</group>
			{scissorsShown ? (
				<group position={scissorsPos} rotation={[0.3, 0, rawShot === 'snip' ? 0.6 : 0.2]}><Scissors open={open} /></group>
			) : null}
			<group position={[0, 0.5, 0]}>
				<Character {...HERO} hair={hair} position={[YOU[0], 0.0, YOU[2]]} facing={0.1} pose={POSES.sit ?? pose} expression={expr} blink={blink} />
			</group>
			{/* barber cape */}
			<B p={[YOU[0], 0.85, YOU[2] + 0.2]} s={[0.95, 0.75, 0.4]} c="#FFFFFF" />
			{certShown ? (
				<group position={rawShot === 'genius' ? [YOU[0] + 0.3, 1.0, YOU[2] + 0.5] : [CH[0] - 0.35, 1.0, CH[2] + 0.5]} rotation={[0, 0.2, 0]}>
					{half2 > 0.5 ? (
						<group>
							<group position={[-0.1 - half2 * 0.08, -half2 * 0.1, 0]}><Cert half={0.25} /></group>
							<group position={[0.1 + half2 * 0.08, -half2 * 0.1, 0]}><Cert half={0.25} /></group>
						</group>
					) : half1 > 0.5 ? (
						<group>
							<group position={[-0.1 - half1 * 0.1, 0, 0]}><Cert half={0.5} /></group>
							<group position={[0.1 + half1 * 0.1, 0, 0]}><Cert half={0.5} /></group>
						</group>
					) : (
						<Cert />
					)}
				</group>
			) : null}
			{clips}
			{conf}
			<RoomLight mood="day" />
			<pointLight position={[0, 2.6, 0.5]} intensity={2.0} distance={6} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
