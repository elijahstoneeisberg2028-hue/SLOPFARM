/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Money Ran Away". Made-up characters only (you, Chewbert); unbranded.
 * Keyed to samples/runaway/timeline.json. Bills with sneakers sprint down the street, you chase them. Frame 0 = the
 * chase already at full speed; the ending replays that shot (PRE frames before the last frame) so the last frame is frame 0.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, runPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, Street} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Stick} from '../kit/Tattoo3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'fast', 'fence', 'goat', 'genius', 'eat', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const Z = -2.4;
const SPEED = 0.06;

const RunBill: React.FC<{p: Vec3; f: number; i: number; scale?: number}> = ({p, f, i, scale = 1}) => {
	const ph = f * 0.9 + i * 1.3;
	return (
		<group position={p} scale={scale}>
			<B p={[0, 0.38, 0]} s={[0.22, 0.3, 0.03]} c="#7BC47F" />
			<Sign p={[0, 0.38, 0.018]} w={0.18} h={0.18} text="$" lit opts={{fg: '#0B3D1A', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
			{[-1, 1].map((s) => {
				const a = Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.55;
				return (
					<group key={s} position={[s * 0.05, 0.24, 0]} rotation={[0, 0, a]}>
						<Stick a={[0, 0, 0]} b={[0, -0.2, 0]} r={0.016} c="#222" />
						<B p={[0.03, -0.22, 0.01]} s={[0.12, 0.05, 0.07]} c={i % 2 ? '#FFFFFF' : '#FF3B3B'} />
					</group>
				);
			})}
		</group>
	);
};

export const Runaway3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const rawShot = shotAt(cues, frame);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	/* the chase clock: the opening, replayed by the ending */
	const F = ending ? frame - endStart + PRE : frame + PRE;
	const chase = rawShot === 'hook' || rawShot === 'fast' || ending;

	/* chase: you run at SPEED; bills run ahead, pulling away during "fast" */
	const youChaseX = (f: number) => f * SPEED;
	const gapAt = (f: number) => 1.3 + (f >= cues.fast ? 0.012 * (f - cues.fast) : 0);
	let youX = youChaseX(F);
	let billsX = youX + gapAt(ending ? frame - endStart + PRE : F);
	const stopF = cues.fence;
	const youStop = youChaseX(stopF + PRE);
	const fenceX = youStop + 1.9;
	let youRun = true;
	let hop = 0;
	let goatX = -50;
	let goatRun = false;
	let eatT = 0;
	let camX = youX + 0.9;
	let shot: Shot = ending ? 'hook' : rawShot;

	if (!ending && rawShot !== 'hook' && rawShot !== 'fast') {
		youX = youStop;
		youRun = rawShot === 'loop' && frame >= at('loop', 'goat') ? true : false;
	}
	if (!ending && rawShot === 'fence') {
		billsX = youStop + gapAt(stopF + PRE);
		hop = span(frame, at('fence', 'climbs') - 2, 14);
		billsX = lerp(youStop + 1.3, fenceX + 1.6, ease.out(hop));
		camX = youX + 1.2;
	}
	if (!ending && rawShot === 'goat') {
		billsX = fenceX + 1.6;
		const g = span(frame, cues.goat, at('goat', 'fast') - cues.goat + 6);
		goatX = lerp(youX - 2.4, billsX - 0.7, ease.out(g));
		goatRun = g < 1;
		camX = lerp(youX + 1.2, billsX - 0.5, sm((frame - cues.goat) / 30));
	}
	if (!ending && (rawShot === 'genius' || rawShot === 'eat')) {
		billsX = fenceX + 1.6;
		goatX = billsX - 0.7;
		youX = billsX - 2.0;
		camX = billsX - 1.0;
		eatT = rawShot === 'eat' ? span(frame, at('eat', 'mouth') - 2, 14) : 0;
	}
	if (!ending && rawShot === 'loop') {
		const run = Math.max(0, frame - at('loop', 'goat'));
		goatX = fenceX + 0.9 + run * 0.18;
		billsX = goatX;
		youX = fenceX - 1.1 + run * 0.1;
		goatRun = run > 0;
		eatT = 1;
		camX = fenceX + 0.2 + run * 0.1;
	}
	if (ending) camX = youX + 0.9;

	const goatHere = !ending && (rawShot === 'goat' || rawShot === 'genius' || rawShot === 'eat' || rawShot === 'loop');
	const fenceHere = !ending && (rawShot === 'fence' || rawShot === 'goat' || rawShot === 'genius' || rawShot === 'eat' || rawShot === 'loop');
	const fenceT = rawShot === 'fence' ? span(frame, at('fence', 'fence') - 2, 8) : 1;
	const gPush = rawShot === 'genius' && !ending ? sm((frame - at('genius', 'Genius') + 2) / 10) : 0;
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const kicks = [at('hook', 'ran'), at('fast', 'sneakers'), at('fence', 'climbs'), at('goat', 'fast'), at('eat', 'mouth')];
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));

	let camP: Vec3 = [camX, 1.35, Z + 4.9];
	let camT: Vec3 = [camX, 1.0, Z];
	let fov = 54;
	if (rawShot === 'genius' && !ending) {
		const kk = sm((frame - at('genius', 'Genius') + 4) / 12);
		camP = [lerp(camX, youX + 0.25, kk), lerp(1.35, 1.5, kk), lerp(Z + 4.9, Z + 1.9, kk)];
		camT = [lerp(camX, youX + 0.1, kk), lerp(1.0, 1.5, kk), Z];
		fov = lerp(54, 44, kk);
	}
	const camera = {position: camP, target: camT, fov: fov - 5 * punch - 4 * gPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	let pose: Pose = runPose(F * 0.55);
	let expr: Expression = 'worried';
	if (!youRun && !ending) {
		pose = mixPose(POSES.panic, POSES.worried, 0.5);
		expr = 'shocked';
	}
	if (rawShot === 'genius' && !ending) {
		const g = frame >= at('genius', 'Genius') - 4;
		pose = g ? POSES.smug : POSES.give;
		expr = g ? 'smug' : 'worried';
	}
	if (rawShot === 'eat' && !ending) { pose = POSES.shocked; expr = 'shocked'; }
	if (rawShot === 'loop' && !ending && youRun) pose = runPose(frame * 0.55);

	const billPos = (i: number): Vec3 => {
		const jitter: Vec3 = [(i % 3) * 0.28 - 0.1, 0, ((i * 7) % 5) * 0.12 - 0.2];
		const arc = rawShot === 'fence' && !ending ? Math.sin(Math.PI * Math.min(1, hop)) * 0.7 : 0;
		const guarded = (rawShot === 'genius' || rawShot === 'eat') && !ending;
		const into = rawShot === 'eat' && !ending ? eatT : 0;
		const base: Vec3 = guarded ? [billsX - 0.1 + (i % 3) * 0.2, 0, Z + 0.45 + (i % 2) * 0.15] : [billsX + jitter[0], 0, Z + jitter[2]];
		return [lerp(base[0], goatX + 0.35, into), lerp(arc, 0.9, into) + (into === 0 && rawShot !== 'loop' ? 0 : 0), lerp(base[2], Z + 0.55, into)];
	};
	const showBills = !(rawShot === 'loop' && !ending);
	const billCount = 7;

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('street', 'day')} sky="#FFE0B0" floor={0}>
			<Street mood="day" clear />
			{fenceHere ? (
				<group position={[fenceX, 0, Z]} scale={[1, ease.out(fenceT), 1]}>
					{[0, 1, 2, 3].map((i) => <B key={i} p={[0, 0.4, -0.5 + i * 0.35]} s={[0.1, 0.8, 0.1]} c="#C89B5C" />)}
					<B p={[0, 0.65, 0.0]} s={[0.06, 0.1, 1.2]} c="#C89B5C" />
					<B p={[0, 0.3, 0.0]} s={[0.06, 0.1, 1.2]} c="#C89B5C" />
				</group>
			) : null}
			{showBills
				? Array.from({length: billCount}, (_, i) => {
						const p = billPos(i);
						const shrink = rawShot === 'eat' && !ending ? 1 - 0.75 * sm(eatT) : 1;
						const hidden = (rawShot === 'eat' && eatT >= 1) || (rawShot === 'loop' && !ending);
						return hidden ? null : <RunBill key={i} p={p} f={chase || rawShot === 'fence' || rawShot === 'goat' ? F : 0} i={i} scale={shrink} />;
				  })
				: null}
			{goatHere ? (
				<group position={[goatX, 0, Z]} rotation={[0, Math.PI / 2 - (rawShot === 'genius' || rawShot === 'eat' ? 0.9 : 0), 0]}>
					<group position={[0, 0.0, 0]}>
						<Chewbert frame={edge ? 36 : frame * 2 + 36} chewing={rawShot === 'eat' || rawShot === 'loop'} face={rawShot === 'loop' ? 'smug' : 'chew'} />
					</group>
				</group>
			) : null}
			<Character {...HERO} position={[youX, 0, Z]} facing={Math.PI / 2} pose={pose} expression={expr} blink={blink} />
			<pointLight position={[camX, 2.6, 0.5]} intensity={1.8} distance={8} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
