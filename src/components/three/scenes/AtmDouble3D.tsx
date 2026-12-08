/**
 * FICTIONAL 3D comedy: Money Mistakes "The ATM That Doubles Your Money." Made-up characters only. Keyed to
 * samples/atmdouble/timeline.json. Reuses kit props (Atm, Street, ShopInterior, MachineCrowd, MoneyRain, Chewbert,
 * Puff, CashPile). Frame 0 = you pressing green at a DOUBLE YOUR MONEY ATM; the ending is the other you pressing
 * green in the same spot, and the last PRE frames render frame 0, so the last frame is frame 0.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, runPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, Street, RoomShell, RoomLight, DrinkFridges, tm, tileTex, speckTex} from '../kit/Rooms3D';
import {Chewbert, MachineCrowd, gridPoints} from '../kit/Vending3D';
import {Puff} from '../kit/Retro3D';
import {Atm, Sign} from '../kit/Buildings3D';
import {MoneyRain, CashPile, Banknote} from '../kit/Money3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'chew', 'inflation', 'button', 'vanish', 'encounter', 'warning', 'loop'] as const;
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

const ATM: Vec3 = [0.2, 0.14, -3.2];
const SLOT: Vec3 = [ATM[0] - 0.06, ATM[1] + 1.1, ATM[2] + 0.36];
const YOU: Vec3 = [-0.6, 0.14, -2.4];
const BTN: Vec3 = [1.05, 0.14, -2.9];
const CROWD = gridPoints(21, 2, 1.1, [0, 0.14, -4.5], 0.2, 'atmx');

const START = cam([-0.45, 1.55, -0.1], [-0.05, 1.15, -3.0], 50);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.4, 1.6, 0.2], [0.0, 1.2, -3.0], 50)],
	chew: [cam([0.2, 1.9, 0.4], [0.2, 2.0, -3.2], 50), cam([0.0, 6.5, 4.5], [0.0, 1.0, -7.0], 58)],
	inflation: [cam([0.0, 1.6, 2.9], [0.0, 1.3, -1.6], 50), cam([0.0, 1.55, 2.2], [0.0, 1.35, -1.6], 48)],
	button: [cam([0.4, 1.6, 0.6], [0.6, 1.0, -3.0], 52), cam([0.5, 1.4, -0.4], [0.9, 0.9, -2.9], 46)],
	vanish: [cam([0.0, 3.0, 3.5], [0.0, 1.0, -5.0], 56), cam([-0.2, 1.6, 0.4], [-0.3, 1.2, -2.6], 50)],
	encounter: [cam([0.3, 1.6, 1.6], [0.3, 1.1, -2.8], 52), cam([0.3, 1.55, 1.0], [0.4, 1.1, -2.8], 50)],
	warning: [cam([-0.3, 1.6, 1.3], [-0.8, 1.2, -2.3], 50), cam([-0.4, 1.55, 0.8], [-0.8, 1.25, -2.3], 46)],
	loop: [cam([-0.4, 1.6, 0.2], [0.0, 1.2, -3.0], 50), START],
};

export const AtmDouble3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const fr = ending ? 0 : frame;
	const shot: Shot = ending ? 'hook' : shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : endStart;
	const k = sm((fr - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	const [ca, cb] = CAMS[shot];
	const kc = shot === 'hook' ? sm((fr - 10) / Math.max(1, cues.chew - 10)) : shot === 'chew' ? sm((fr - at('chew', 'thousand') + 4) / 18) : k;
	const c = ending ? START : {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	const kicks = [at('hook', 'everything'), at('chew', 'buys'), at('inflation', 'million'), at('button', 'press'), at('vanish', 'disappears'), at('warning', 'green'), at('loop', 'presses')];
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const camera = {position: c.p, target: c.t, fov: c.fov - 7 * punch};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 80 < 3;
	const street = shot !== 'inflation';
	const mood = shot === 'button' || shot === 'vanish' ? 'evening' : 'day';

	/* cash firehose from the slot after "everything" */
	const bt = shot === 'hook' && !ending && fr >= at('hook', 'everything') ? fr - at('hook', 'everything') : -1;
	const notes: React.ReactNode[] = [];
	if (bt >= 0) {
		for (let i = 0; i < 40; i++) {
			const born = i * 0.9;
			const t = bt - born;
			if (t < 0) continue;
			const u = (t % 30) / 30;
			const a = (Math.sin(i * 12.9898) * 0.5) * 1.6;
			const sp = 3 + ((i * 7) % 5) * 0.6;
			notes.push(<B key={i} p={[SLOT[0] + Math.sin(a) * sp * u, SLOT[1] + (1.5 + (i % 4) * 0.5) * u - 3 * u * u, SLOT[2] + Math.cos(a) * sp * u * 0.9]} s={[0.16, 0.003, 0.08]} r={[u * 9 + i, u * 5, i]} c="#7DBE6A" />);
		}
	}

	/* the ATM screen */
	const scr =
		shot === 'chew' ? 'SOLD|TO CHEWBERT' : shot === 'button' ? 'RESET?|ONE BUTTON LEFT' : shot === 'vanish' ? 'BALANCE|$0' : 'DOUBLE|YOUR MONEY';

	let world: React.ReactNode = null;
	let cast: React.ReactNode = null;

	if (street) {
		/* the 10,000 ATMs: rise in from "thousand", glow red at the button, puff away on "disappears" */
		const crowdN = shot === 'chew' ? Math.round(Math.min(1, span(fr, at('chew', 'thousand') - 2, 14)) * CROWD.length / 7) * 7 : shot === 'button' ? CROWD.length : shot === 'vanish' && fr < at('vanish', 'disappears') ? CROWD.length : 0;
		const gone = shot === 'vanish' ? span(fr, at('vanish', 'disappears'), 18) : 0;
		const redBtn = shot === 'button' || shot === 'vanish';
		const pressed = shot === 'button' && fr >= at('button', 'press') ? 1 : 0;
		world = (
			<group>
				<Street mood={mood} clear />
				<group position={ATM}>
					<Atm dispense={bt >= 0 ? 1 : 0} screen={scr} frame={fr} />
					{/* green DOUBLE button on the fascia */}
					{!redBtn ? <mesh position={[0.24, 0.98, 0.34]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.03, 20]} /><meshBasicMaterial color="#3DDC84" toneMapped={false} /></mesh> : null}
				</group>
				{redBtn ? (
					<group position={BTN}>
						<B p={[0, 0.45, 0]} s={[0.35, 0.9, 0.35]} c="#2A2E35" />
						<mesh position={[0, 0.95 - 0.05 * pressed, 0]}><cylinderGeometry args={[0.14, 0.15, 0.1, 24]} /><meshBasicMaterial color={pressed ? '#8E1A1A' : '#FF2D2D'} toneMapped={false} /></mesh>
						<pointLight position={[0, 1.3, 0.3]} intensity={2.5 * (1 - gone)} distance={3} color="#FF3B3B" />
					</group>
				) : null}
				{crowdN > 0 ? <MachineCrowd points={CROWD.slice(0, crowdN)} scale={0.9} color={redBtn ? '#FF4D4D' : '#FFD400'} glow={0.9} /> : null}
				{shot === 'vanish' && gone > 0 && gone < 1 ? [0, 5, 10, 15, 22, 28, 34, 40].map((i) => (
					<group key={i} position={[CROWD[i]![0], 1.0, CROWD[i]![2]]}><Puff t={gone} size={2.2} seed={`p${i}`} /></group>
				)) : null}
				{shot === 'button' || (shot === 'vanish' && fr < at('vanish', 'disappears')) ? (
					<group position={[0, 0, -3]}><MoneyRain frame={fr} start={cues.button - 40} area={{width: 9, depth: 6, top: 5}} density={0.9} fall={45} linger={10} /></group>
				) : null}
			</group>
		);

		/* who stands where */
		let youP: Vec3 = YOU;
		let face = 0.6;
		let pose: Pose = POSES.point;
		let expr: Expression = 'happy';
		let other: React.ReactNode = null;
		let chew: React.ReactNode = null;
		if (shot === 'hook') {
			pose = fr < at('hook', 'put') ? POSES.point : fr < at('hook', 'everything') ? POSES.holdMoney : POSES.cheer;
			expr = fr < at('hook', 'everything') ? 'smug' : 'happy';
		} else if (shot === 'chew') {
			youP = [-1.1, 0.14, -2.4];
			pose = POSES.shocked;
			expr = 'shocked';
			chew = (
				<group position={[ATM[0], ATM[1] + 1.98, ATM[2]]} rotation={[0, 0.2 + (fr >= at('chew', 'buys') ? 2 * Math.PI * ease.out(span(fr, at('chew', 'buys'), 14)) : 0), 0]}>
					<Chewbert frame={fr + 36} chewing face="smug" />
				</group>
			);
		} else if (shot === 'button') {
			youP = [0.5, 0.14, -2.4];
			face = 0.9;
			pose = fr >= at('button', 'press') - 3 ? POSES.point : POSES.worried;
			expr = fr >= at('button', 'press') ? 'shocked' : 'worried';
		} else if (shot === 'vanish') {
			youP = [-0.3, 0.14, -2.3];
			face = 0.2;
			pose = fr >= at('vanish', 'remember') ? POSES.panic : POSES.shocked;
			expr = 'shocked';
		} else if (shot === 'encounter' || shot === 'warning' || shot === 'loop') {
			/* the other you walks in from the right with five dollars and takes your old spot */
			const walk = shot === 'encounter' ? span(fr, cues.encounter, Math.max(1, at('encounter', 'Five') - cues.encounter)) : 1;
			const oP: Vec3 = [lerp(2.6, YOU[0], walk), 0.14, lerp(-2.0, YOU[2], walk)];
			const pressing = shot === 'loop' && fr >= at('loop', 'presses') - 2;
			const nod = shot === 'loop' && fr >= at('loop', 'nods') && !pressing ? Math.sin((fr - at('loop', 'nods')) * 0.6) * 0.25 : 0;
			const oPose: Pose = walk < 1 ? runPose(fr * 0.5, 0.6) : pressing ? POSES.point : {...POSES.holdMoney, head: {turn: 0, tilt: 0.12 + nod}};
			other = (
				<group>
					<Character {...HERO} position={oP} facing={walk < 1 ? -1.4 : pressing ? 0.6 : 0.6 - 0.9 * (shot === 'warning' ? 1 : 0)} pose={oPose} expression={pressing ? 'smug' : 'neutral'} blink={blink} />
					{!pressing ? <group position={[oP[0] + 0.05, 1.05, oP[2] + 0.35]} rotation={[1.2, 0, 0]}><Banknote symbol="5" scale={2.2} /></group> : null}
				</group>
			);
			if (shot === 'encounter') {
				youP = [-1.5, 0.14, -2.0];
				face = 0.9;
				pose = POSES.shocked;
				expr = 'shocked';
			} else if (shot === 'warning') {
				youP = [-1.3, 0.14, -2.1];
				face = 1.2;
				pose = fr >= at('warning', 'press') - 2 ? POSES.point : runPose(fr * 0.8, 0.5);
				expr = 'shocked';
			} else {
				youP = [-1.5, 0.14, -2.0];
				face = 1.0;
				pose = fr >= at('loop', 'presses') ? POSES.panic : POSES.worried;
				expr = fr >= at('loop', 'presses') ? 'shocked' : 'worried';
			}
		}
		cast = (
			<group>
				<Character {...HERO} position={youP} facing={face} pose={pose} expression={expr} blink={blink} />
				{other}
				{chew}
			</group>
		);
	} else {
		/* inflation: twelve-million-dollar sandwich, Chewbert at the till, you with a pile of cash */
		const price = fr >= at('inflation', 'million') ? '$12,000,000' : '$12';
		const pop = fr >= at('inflation', 'million') ? 1 + 0.3 * Math.max(0, 1 - (fr - at('inflation', 'million')) / 8) : 1;
		world = (
			<group>
				<RoomShell w={6.4} d={5} h={3.1} floor={tm('sfloor', tileTex('#F2F0EA', '#DCD8CE', '#C4BFB2', 7, 6))} wall={tm('swall', speckTex('#F3E9D2', 0.04))} lower={tm('slow', speckTex('#2E7D5B', 0.04))} trim="#F4F1EA" />
				<DrinkFridges p={[-1.6, 0, -2.3]} count={3} />
				<RoomLight mood="day" />
				<B p={[0.3, 0.45, -1.7]} s={[1.6, 0.9, 0.6]} c="#8E5B34" />
				<B p={[0.3, 0.92, -1.7]} s={[1.7, 0.05, 0.7]} c="#E9E2D0" />
				{/* the sandwich */}
				<group position={[0.0, 0.97, -1.5]} scale={1.3}>
					<B p={[0, 0.0, 0]} s={[0.34, 0.05, 0.2]} c="#D9A35B" />
					<B p={[0, 0.04, 0]} s={[0.36, 0.025, 0.22]} c="#5BAA3A" />
					<B p={[0, 0.065, 0]} s={[0.33, 0.025, 0.19]} c="#C0392B" />
					<B p={[0, 0.1, 0]} s={[0.34, 0.05, 0.2]} c="#D9A35B" />
				</group>
				<group position={[0.0, 1.75, -1.45]} scale={0.7 * pop}>
					<B p={[0, 0, -0.02]} s={[1.5, 0.36, 0.03]} c="#FFD400" />
					<Sign p={[0, 0, 0.0]} w={1.42} h={0.3} text={price} lit opts={{fg: '#C8102E', bg: 'transparent', face: 'sans', weight: 900}} res={200} />
				</group>
			</group>
		);
		cast = (
			<group>
				<B p={[0.95, 1.2, -2.2]} s={[0.6, 0.5, 0.5]} c="#9B6B3E" />
				<group position={[0.95, 1.45, -2.2]} rotation={[0, -0.3, 0]}><Chewbert frame={fr + 36} chewing face="smug" /></group>
				<Character {...HERO} position={[-0.95, 0, -1.1]} facing={0.9} pose={POSES.holdMoney} expression={fr >= at('inflation', 'million') ? 'shocked' : 'happy'} blink={blink} />
				<group position={[-1.5, 0, -0.8]}><CashPile level={1} width={0.7} depth={0.5} height={0.9} /></group>
			</group>
		);
	}

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(street ? 'street' : 'shop', mood)} sky={mood === 'evening' ? '#E0745A' : '#BFE3F2'} floor={0}>
			{world}
			{cast}
			{notes}
		</Stage3D>
	);
};
