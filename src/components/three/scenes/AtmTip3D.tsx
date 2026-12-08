/**
 * FICTIONAL 3D comedy: Money Mistakes "Your ATM Gave You $1 Billion. Then It Asked for a Tip." Made-up characters
 * only. Keyed to samples/atm-tip/timeline.json. Reuses kit props (Atm, Street, RoomShell, Sofa, Fridge, Door, Invoice,
 * CardReader). Frame 0 = cash blasting out of the ATM under a TIP? screen; the ending restarts that burst PRE frames
 * before the last frame, so the last frame is frame 0. Chewbert always stands on something.
 */
import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, runPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, Street, tm, speckTex, tileTex, Sofa, Fridge, Door, Window} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Puff} from '../kit/Retro3D';
import {Atm, Sign} from '../kit/Buildings3D';
import {Invoice} from '../kit/Friend3D';
import {Bed} from '../kit/Tuesday3D';
import {CardReader} from '../kit/Cards3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'no', 'home', 'reveal', 'couch', 'doorbell', 'dog', 'fridge', 'bed', 'rent', 'loop'] as const;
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
const spin = (f: number, kf: number, dur = 13, n = 1) => (f < kf ? 0 : 2 * Math.PI * n * ease.out(Math.min(1, (f - kf) / dur)));

/* street */
const ATM_S: Vec3 = [0.2, 0.14, -3.2];
const SLOT: Vec3 = [ATM_S[0] - 0.06, ATM_S[1] + 1.1, ATM_S[2] + 0.36];
const YOU_S: Vec3 = [-0.6, 0.14, -2.4];
/* house */
const ATM_H: Vec3 = [-1.3, 0, -2.0];
const CRATE_H: Vec3 = [-1.3, 0, -2.2];
const SOFA: Vec3 = [0.3, 0, -2.3];
const CHEW_SOFA: Vec3 = [0.3, 0.48, -2.35];
const FRIDGE: Vec3 = [1.9, 0, -2.4];
const DOOR: Vec3 = [-2.4, 0, -2.95];
const YOU_H: Vec3 = [-0.4, 0, -1.2];

const START = cam([0.15, 1.35, -1.4], [0.15, 1.2, -3.2], 50);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.3, 1.6, 0.3], [0.0, 1.1, -3.0], 50)],
	no: [cam([-0.6, 1.5, -0.6], [0.1, 1.2, -3.1], 46), cam([-0.5, 1.45, -1.0], [0.1, 1.2, -3.1], 44)],
	home: [cam([-2.2, 1.7, 1.4], [0.0, 0.9, -3.0], 52), cam([2.0, 1.7, 1.2], [0.5, 0.9, -3.0], 52)],
	reveal: [cam([0.0, 1.5, 1.2], [-1.0, 1.2, -2.0], 48), cam([-0.4, 1.45, 0.6], [-1.2, 1.3, -2.1], 46)],
	couch: [cam([0.3, 1.5, 1.2], [0.3, 1.1, -2.3], 50), cam([0.3, 1.45, 0.7], [0.3, 1.15, -2.3], 48)],
	doorbell: [cam([-0.6, 1.5, 0.9], [-2.0, 1.2, -2.6], 48), cam([-0.8, 1.5, 0.5], [-2.1, 1.25, -2.6], 46)],
	dog: [cam([-2.0, 2.3, 2.6], [-0.3, 1.7, -3.0], 58), cam([1.8, 2.3, 2.4], [0.3, 1.7, -3.0], 58)],
	bed: [cam([0.3, 1.6, 1.2], [0.3, 1.0, -2.3], 50), cam([0.3, 1.55, 0.7], [0.3, 1.05, -2.3], 48)],
	fridge: [cam([0.6, 1.5, 0.9], [1.7, 1.2, -2.3], 48), cam([0.8, 1.5, 0.5], [1.8, 1.2, -2.3], 46)],
	rent: [cam([0.0, 1.55, 1.3], [0.1, 1.2, -2.2], 50), cam([0.0, 1.5, 0.8], [0.1, 1.25, -2.2], 48)],
	loop: [cam([-0.3, 1.6, 0.3], [0.0, 1.1, -3.0], 50), START],
};

export const AtmTip3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const endStart = last - PRE;
	const ending = frame >= endStart;
	/* cash-burst clock: frame 0 is PRE in; the ending restarts it */
	const bt = ending ? frame - endStart : shot === 'hook' ? frame + PRE : -1;

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[shot];
		const kc = shot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : shot === 'hook' ? sm((frame - 12) / Math.max(1, cues.no - 12)) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const kicks = [at('hook', 'tip'), at('no', 'sighs'), at('reveal', 'Chewbert'), at('couch', 'million'), at('doorbell', 'million'), at('fridge', 'fridge', 1), at('rent', 'percent')];
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const punch = Math.max(bt >= 0 ? pk(bt, 2) : 0, ...kicks.map((kf) => (ending ? 0 : pk(frame, kf))));
	const camera = {position: c.p, target: c.t, fov: c.fov - 6 * punch};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 80 < 3;
	const street = shot === 'hook' || shot === 'no' || shot === 'home' || shot === 'dog' || shot === 'loop';

	/* cash firehose from the slot */
	const notes: React.ReactNode[] = [];
	if (bt >= 0) {
		for (let i = 0; i < 40; i++) {
			const born = i * 0.9;
			const t = (bt + 30 - born) % 30;
			if (bt + 30 - born < 30 && bt - born < 0) continue;
			const u = t / 30;
			const a = (random(`na${i}`) - 0.5) * 1.6;
			const sp = 3 + random(`ns${i}`) * 3;
			notes.push(
				<B key={i} p={[SLOT[0] + Math.sin(a) * sp * u, SLOT[1] + (1.5 + random(`nv${i}`) * 2) * u - 3 * u * u, SLOT[2] + Math.cos(a) * sp * u * 0.9]} s={[0.16, 0.003, 0.08]} r={[u * 9 + i, u * 5, i]} c="#7DBE6A" />,
			);
		}
	}

	/* ATM screen text */
	const scr =
		shot === 'no' ? (frame >= at('no', 'sighs') ? 'NO TIP?|... OK.' : frame >= at('no', 'press') ? 'NO TIP|SELECTED' : 'TIP?|20%  50%  ALL') : shot === 'home' ? 'I SEE|YOU' : 'TIP?|20%  50%  ALL';

	let you: React.ReactNode = null;
	let setNode: React.ReactNode = null;
	let chew: React.ReactNode = null;
	const Chew = (p: Vec3, f: number, face: 'smug' | 'chew' = 'chew', extra = 0, mouth?: React.ReactNode) => (
		<group position={p} rotation={[0, f + extra, 0]}>
			<Chewbert frame={edge ? 36 : frame + 36} chewing face={face} mouth={mouth} />
		</group>
	);

	if (street) {
		const sigh = shot === 'no' ? sm((frame - at('no', 'sighs') + 2) / 8) : 0;
		/* walking ATM in "home": waddles left to right with tiny stick legs */
		const walk = shot === 'home' || shot === 'dog' ? (frame - cues.home) / Math.max(1, next - cues.home) : 0;
		const atmP: Vec3 = shot === 'home' || shot === 'dog' ? [lerp(-1.6, 1.8, walk), 0.14 + 0.18 + Math.abs(Math.sin(frame * 0.5)) * 0.06, -3.0] : ATM_S;
		const legs = shot === 'home' || shot === 'dog' ? (
			<group>
				{[-0.22, 0.22].map((x, i) => (
					<B key={i} p={[x, -0.09, 0.1 * Math.sin(frame * 0.5 + i * Math.PI)]} s={[0.06, 0.2, 0.06]} c="#2A2E35" />
				))}
			</group>
		) : null;
		setNode = (
			<group>
				<Street mood={shot === 'home' || shot === 'dog' ? 'evening' : 'day'} clear />
				<group position={atmP} rotation={[sigh * 0.12, shot === 'home' || shot === 'dog' ? Math.PI / 2 * 0.6 + Math.sin(frame * 0.5) * 0.08 : 0, shot === 'home' || shot === 'dog' ? Math.sin(frame * 0.5) * 0.06 : 0]} scale={[1, 1 - 0.08 * sigh, 1]}>
					{legs}
					<Atm dispense={bt >= 0 ? 1 : 0} screen={scr} frame={frame} />
					{sigh > 0 ? <B p={[-0.06, 1.0 - 0.15 * sigh, 0.4]} r={[0.9 * sigh, 0, 0]} s={[0.1, 0.003, 0.35 * sigh]} c="#FFFFFF" /> : null}
				</group>
			</group>
		);
		if (shot === 'dog') {
			chew = (
				<group position={[atmP[0], atmP[1] + 1.98, atmP[2]]} rotation={[0, Math.PI / 2 * 0.6, 0]}>
					<Chewbert frame={frame + 36} chewing face="smug" mouth={<B p={[0, -0.25, 0.25]} r={[0.9, 0, 0]} s={[0.02, 0.02, 0.7]} c="#C8102E" />} />
				</group>
			);
		}
		const pose: Pose = shot === 'dog' ? POSES.shocked : shot === 'home' ? runPose(frame * 0.55) : shot === 'no' ? (frame >= at('no', 'press') && frame < at('no', 'press') + 10 ? POSES.point : POSES.smug) : POSES.cheer;
		const expr: Expression = shot === 'dog' ? 'shocked' : shot === 'home' ? 'shocked' : shot === 'no' ? 'smug' : 'happy';
		const youP: Vec3 = shot === 'dog' ? [lerp(-2.4, 0.6, walk), 0.14, -2.2] : shot === 'home' ? [lerp(-0.6, 2.8, walk), 0.14, -2.6] : YOU_S;
		you = <Character {...HERO} position={youP} facing={shot === 'home' ? Math.PI / 2 : 0.6 + (ending ? 0 : spin(frame, at('hook', 'tip'), 12, 2))} pose={pose} expression={expr} blink={blink} />;
	} else {
		const open = shot === 'reveal' ? sm((frame - at('reveal', 'opens') + 1) / 8) : 1;
		const fridgeGone = shot === 'fridge' && frame >= at('fridge', 'fridge', 1);
		const onSofa = shot === 'couch' || shot === 'doorbell' || shot === 'rent' || shot === 'bed';
		setNode = (
			<group>
				<RoomShell w={6.4} d={5} h={3.1} floor={tm('atmfloor', tileTex('#C9A77E', '#B38F66', '#9C7A55', 8, 6))} wall={tm('atmwall', speckTex('#F2E6D0', 0.04))} lower={tm('atmlow', speckTex('#7A5A8E', 0.04))} trim="#F4F1EA" />
				<Window p={[0.3, 1.8, -2.48]} w={1.3} h={0.9} mood="evening" />
				<Door p={DOOR} />
				{shot === 'bed' ? (
					<group position={[SOFA[0], 0, SOFA[2]]} scale={1.1}>
						<Bed />
						<B p={[-0.55, 0.62, 0.3]} s={[0.4, 0.25, 0.15]} c="#2A2E35" />
						<B p={[-0.55, 0.68, 0.38]} s={[0.22, 0.03, 0.01]} c="#F2C230" />
						<Sign p={[-0.55, 0.56, 0.38]} w={0.34} h={0.08} text="NAP: $5M" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
					</group>
				) : <Sofa p={SOFA} w={2.0} c="#3F6F9E" />}
				{fridgeGone ? (
					<group position={[FRIDGE[0], 1.0, FRIDGE[2]]}>
						<Puff t={span(frame, at('fridge', 'fridge', 1), 18)} size={1.1} seed="fr" />
					</group>
				) : (
					<group>
						<Fridge p={FRIDGE} />
						<B p={[FRIDGE[0] - 0.2, 1.2, FRIDGE[2] + 0.38]} s={[0.24, 0.3, 0.03]} c="#1E2430" />
						<Sign p={[FRIDGE[0] - 0.2, 1.25, FRIDGE[2] + 0.4]} w={0.2} h={0.08} text={shot === 'fridge' && frame >= at('fridge', 'now') ? 'WRONG' : 'PIN'} lit opts={{fg: '#FF3B3B', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
					</group>
				)}
				{shot === 'reveal' || shot === 'couch' ? (<group>{/* the ATM in your living room; on "opens" its front swings away like a door */}
				<group position={[ATM_H[0] - 0.39, 0, ATM_H[2] + 0.3]} rotation={[0, -1.9 * open, 0]}>
					<group position={[0.39, 0, -0.3]} scale={[1, 1, open > 0.05 ? 0.15 : 1]}>
						<Atm screen={shot === 'reveal' && open < 0.05 ? 'HELLO|AGAIN' : 'TIP?|20%  50%  ALL'} frame={frame} />
					</group>
				</group>
				</group>) : null}
				{/* doorbell card reader */}
				<group position={[DOOR[0] + 0.7, 1.2, DOOR[2] + 0.06]} scale={1.6}>
					<CardReader approved={shot === 'doorbell' && frame >= at('doorbell', 'million')} />
				</group>
				{shot === 'couch' ? (
					<group position={[DOOR[0] + 1.3, 1.9, DOOR[2] + 0.1]}>
						<B p={[0, 0, 0]} s={[0.9, 0.3, 0.02]} c="#FFD400" />
						<Sign p={[0, 0, 0.012]} w={0.85} h={0.16} text="WC: $1,000,000" lit opts={{fg: '#111111', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
					</group>
				) : null}
				<RoomLight mood="evening" />
				<pointLight position={[0, 2.6, 0.3]} intensity={2.2} distance={6} decay={1.4} color="#FFE7C2" />
			</group>
		);
		const chewP: Vec3 = onSofa ? CHEW_SOFA : fridgeGone ? [FRIDGE[0], 0, FRIDGE[2]] : [CRATE_H[0], 0.45, CRATE_H[2]];
		chew = (
			<group>
				{!onSofa ? <B p={[chewP[0], 0.22 + (fridgeGone ? 0 : 0), chewP[2]]} s={[0.7, 0.45, 0.55]} c="#9B6B3E" /> : null}
				{Chew(
					fridgeGone ? [chewP[0], 0.45, chewP[2]] : chewP,
					onSofa ? 0 : fridgeGone ? -0.6 : 0.3,
					shot === 'reveal' || shot === 'rent' ? 'smug' : 'chew',
					spin(frame, at('reveal', 'Chewbert'), 14, 2) + spin(frame, at('fridge', 'fridge', 1), 12),
					shot === 'reveal' ? <B p={[0, -0.05, 0.12]} s={[0.05, 0.002, 0.25]} r={[0.5, 0, 0]} c="#FFFFFF" /> : undefined,
				)}
			</group>
		);
		let youP: Vec3 = YOU_H;
		let pose: Pose = POSES.shocked;
		let expr: Expression = 'shocked';
		let face = 0.2;
		if (shot === 'couch') {
			youP = [-1.5, 0, -2.2];
			pose = runPose(frame * 0.9, 0.4);
			expr = 'worried';
			face = 1.2;
		} else if (shot === 'doorbell') {
			youP = [DOOR[0] + 0.5, 0, DOOR[2] + 0.6];
			pose = frame >= at('doorbell', 'Ringing') && frame < at('doorbell', 'Two') ? POSES.point : POSES.shocked;
			face = -2.6;
			expr = 'shocked';
		} else if (shot === 'fridge') {
			youP = [FRIDGE[0] - 0.9, 0, FRIDGE[2] + 0.9];
			pose = fridgeGone ? POSES.shocked : POSES.point;
			face = 2.4;
		} else if (shot === 'bed') {
			youP = [-1.0, 0, -1.4];
			pose = POSES.shocked;
			face = 0.6;
		} else if (shot === 'rent') {
			youP = [-0.9, 0, -1.4];
			pose = POSES.worried;
			expr = 'worried';
			face = 0.5;
		}
		you = <Character {...HERO} position={youP} facing={face + spin(frame, at('rent', 'percent'), 14, 3)} pose={pose} expression={expr} blink={blink} />;
		if (shot === 'rent' && frame >= at('rent', 'loan') - 2) {
			const s = ease.out(span(frame, at('rent', 'loan') - 2, 7));
			you = (
				<group>
					{you}
					<group position={[0.3, 1.6, -1.6]} rotation={[0, -0.1, 0]} scale={1.3 * s}>
						<Invoice title="LOAN" item="INTEREST" amount={frame >= at('rent', 'nine') ? '900%' : '...'} stamp={frame >= at('rent', 'percent') ? 'CHEWED' : undefined} />
					</group>
				</group>
			);
		}
	}

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(street ? 'street' : 'office', street && (shot === 'home' || shot === 'dog') ? 'evening' : 'day')} sky={street ? (shot === 'home' || shot === 'dog' ? '#F7A86B' : '#BFE3F2') : '#BFE3F2'} floor={0}>
			{setNode}
			{chew}
			{you}
			{notes}
		</Stage3D>
	);
};
