/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Assets Are Liquid". Made-up characters only (you, Chewbert); unbranded.
 * Keyed to samples/liquid/timeline.json. Frame 0 = your new house already melting into a gold puddle while you hold a
 * bucket; the ending replays that shot (PRE frames before the last frame) so the last frame is frame 0.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, Street} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Puff} from '../kit/Retro3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'car', 'bucket', 'genius', 'eat', 'see', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;
/** how melted the frame-0 house is */
export const M0 = 0.4;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 48): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));

const YOU: Vec3 = [-0.7, 0, -2.4];
const YOUF = 0.4;
const HOUSE: Vec3 = [0.6, 0, -4.3];
const CAR: Vec3 = [-1.2, 0, -4.4];
const WATCH: Vec3 = [-0.2, 0, -3.6];
const FRIDGE: Vec3 = [1.5, 0, -3.0];
const CH: Vec3 = [0.5, 0.6, -2.9];
const CHF = -0.4;
const MOUTH: Vec3 = [CH[0] + Math.sin(CHF) * 0.5, CH[1] + 0.79, CH[2] + Math.cos(CHF) * 0.5];

const START = cam([-0.1, 1.6, 2.5], [-0.05, 1.1, -3.2], 52);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.05, 1.5, 2.1], [0.0, 1.1, -3.4], 50)],
	car: [cam([-0.3, 1.6, 2.5], [-0.3, 1.0, -3.8], 52), cam([-0.4, 1.5, 2.1], [-0.4, 1.0, -3.8], 50)],
	bucket: [cam([0.0, 1.5, 2.4], [0.0, 1.1, -3.0], 52), cam([0.2, 1.5, 1.8], [0.3, 1.2, -2.8], 50)],
	genius: [cam([0.0, 1.6, 1.0], [-0.3, 1.4, -2.4], 46), cam([-0.2, 1.55, 0.3], [-0.5, 1.5, -2.4], 40)],
	eat: [cam([0.7, 1.6, 1.2], [1.0, 1.1, -3.0], 52), cam([0.7, 1.6, 0.8], [1.0, 1.2, -3.0], 50)],
	see: [cam([0.3, 1.7, 1.1], [0.5, 1.4, -2.9], 48), cam([0.3, 1.75, 0.6], [0.5, 1.4, -2.9], 46)],
	loop: [cam([0.0, 1.6, 3.0], [0.0, 1.1, -3.2], 54), START],
};

const Gold = '#F2B84B';
/** squashes a thing into a gold puddle: m = 0 solid, 1 puddle */
const Melt: React.FC<{p: Vec3; m: number; r: number; children: React.ReactNode}> = ({p, m, r, children}) => (
	<group position={p}>
		<group scale={[1 + 0.6 * m, Math.max(0.1, 1 - 0.9 * m), 1 + 0.6 * m]}>{children}</group>
		{m > 0.02 ? (
			<mesh position={[0, 0.012, 0.15]}>
				<cylinderGeometry args={[r * (0.2 + 1.0 * m), r * (0.2 + 1.0 * m), 0.02, 24]} />
				<meshStandardMaterial color={Gold} metalness={0.4} roughness={0.35} />
			</mesh>
		) : null}
	</group>
);
const House: React.FC = () => (
	<group>
		<B p={[0, 0.55, 0]} s={[1.5, 1.1, 1.1]} c="#E8B4A0" />
		<B p={[0, 1.25, 0]} s={[1.7, 0.3, 1.3]} c="#C8102E" />
		<B p={[0, 1.5, 0]} s={[1.0, 0.25, 1.0]} c="#C8102E" />
		<B p={[0, 0.4, 0.56]} s={[0.35, 0.8, 0.04]} c="#8B5A35" />
		<B p={[-0.45, 0.65, 0.56]} s={[0.3, 0.3, 0.03]} c="#BFE3F2" />
		<B p={[0.45, 0.65, 0.56]} s={[0.3, 0.3, 0.03]} c="#BFE3F2" />
	</group>
);
const Car: React.FC = () => (
	<group>
		<B p={[0, 0.3, 0]} s={[1.7, 0.4, 0.8]} c="#2F7FD6" />
		<B p={[-0.1, 0.65, 0]} s={[0.9, 0.35, 0.7]} c="#2F7FD6" />
		<B p={[-0.1, 0.65, 0.36]} s={[0.7, 0.25, 0.02]} c="#BFE3F2" />
		{[-0.55, 0.55].map((x) => <B key={x} p={[x, 0.12, 0.38]} s={[0.3, 0.3, 0.1]} c="#222" />)}
	</group>
);
const Watch: React.FC = () => (
	<group>
		<B p={[0, 0.2, 0]} s={[0.12, 0.4, 0.05]} c="#222" />
		<mesh position={[0, 0.28, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.05, 20]} /><meshStandardMaterial color="#D4AF37" metalness={0.5} roughness={0.3} /></mesh>
		<B p={[0, 0.28, 0.06]} s={[0.025, 0.14, 0.01]} c="#111" />
	</group>
);
const Bucket: React.FC<{fill: number}> = ({fill}) => (
	<group>
		<mesh position={[0, 0.09, 0]}><cylinderGeometry args={[0.13, 0.1, 0.18, 14]} /><meshStandardMaterial color="#9AA1AA" /></mesh>
		{fill > 0 ? <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.12, 0.12, 0.02, 14]} /><meshStandardMaterial color={Gold} metalness={0.4} roughness={0.3} /></mesh> : null}
	</group>
);

export const Liquid3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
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
		const kc = rawShot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : rawShot === 'hook' ? sm((frame - 14) / Math.max(1, cues.car - 14)) : rawShot === 'genius' ? sm((frame - at('genius', 'Genius') + 4) / 12) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const kicks = [at('hook', 'puddle'), at('car', 'puddle'), at('car', 'watch'), at('bucket', 'goat'), at('eat', 'drinks'), at('see', 'gold')];
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const gPush = rawShot === 'genius' && !ending ? sm((frame - at('genius', 'Genius') + 2) / 10) : 0;
	const camera = {position: c.p, target: c.t, fov: c.fov - 5 * punch - 5 * gPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	/* melt amounts (0 solid .. 1 puddle) */
	const houseM = ending ? M0 : rawShot === 'hook' ? lerp(M0, 1, sm((frame - at('hook', 'puddle') + 8) / 14)) : rawShot === 'car' ? 1 : rawShot === 'bucket' ? 1 - sm((frame - at('bucket', 'scoop') + 2) / 16) : rawShot === 'loop' ? lerp(0, M0, sm((frame - at('loop', 'melt') + 6) / Math.max(1, endStart - at('loop', 'melt') + 6))) : 0;
	const houseHere = !(rawShot !== 'hook' && rawShot !== 'car' && rawShot !== 'bucket' && rawShot !== 'loop') || ending;
	const carHere = !ending && (rawShot === 'car' || rawShot === 'bucket');
	const carM = rawShot === 'car' ? sm((frame - at('car', 'puddle') + 8) / 14) : rawShot === 'bucket' ? 1 - sm((frame - at('bucket', 'scoop') + 2) / 16) : 0;
	const watchM = rawShot === 'car' ? sm((frame - at('car', 'watch') + 8) / 12) : rawShot === 'bucket' ? 1 - sm((frame - at('bucket', 'scoop') + 2) / 16) : 0;
	const houseSolidBack = rawShot === 'loop' && !ending;

	const filled = !ending && (rawShot === 'bucket' ? frame >= at('bucket', 'scoop') + 10 : idx > SHOTS.indexOf('bucket') && rawShot !== 'loop');
	const fridgeHere = !ending && (rawShot === 'genius' || rawShot === 'eat' || rawShot === 'see');
	const doorOpen = rawShot === 'eat' ? sm((frame - at('eat', 'opens') + 2) / 10) : rawShot === 'see' ? 1 : 0;
	const chewHere = !ending && (rawShot === 'bucket' || rawShot === 'eat' || rawShot === 'see' || rawShot === 'genius');

	let pose: Pose = mixPose(POSES.give, POSES.holdMoney, 0.5);
	let expr: Expression = 'shocked';
	let hand: React.ReactNode = <Bucket fill={0} />;
	if (rawShot === 'car') { pose = POSES.panic; expr = 'shocked'; }
	if (rawShot === 'bucket') { pose = mixPose(POSES.give, POSES.holdMoney, 0.5); expr = 'worried'; hand = <Bucket fill={filled ? 1 : 0} />; }
	if (rawShot === 'genius') {
		const g = frame >= at('genius', 'Genius') - 4;
		pose = g ? POSES.smug : POSES.give;
		expr = g ? 'smug' : 'worried';
		hand = frame >= at('genius', 'freezer') + 4 ? undefined : <Bucket fill={1} />;
	}
	if (rawShot === 'eat' || rawShot === 'see') { pose = POSES.shocked; expr = 'shocked'; hand = undefined; }
	if (rawShot === 'loop' && !ending) { pose = POSES.worried; expr = 'worried'; hand = <Bucket fill={0} />; }
	if (rawShot === 'hook' || ending) { pose = POSES.panic; expr = 'shocked'; hand = undefined; }
	if (rawShot === 'car') hand = undefined;

	/* the bucket flies into the freezer on "freezer", and out to the goat on "drinks" */
	const intoFridge = rawShot === 'genius' && !ending ? span(frame, at('genius', 'freezer') + 2, 10) : 0;
	const toMouth = rawShot === 'eat' && !ending ? span(frame, at('eat', 'drinks') - 2, 10) : 0;
	const FR_IN: Vec3 = [FRIDGE[0], 1.0, FRIDGE[2] + 0.3];
	const HANDP: Vec3 = [YOU[0] + Math.sin(YOUF) * 0.45, 1.1, YOU[2] + Math.cos(YOUF) * 0.45];
	const mouthFill = rawShot === 'eat' && toMouth >= 1 || rawShot === 'see';

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('street', 'day')} sky="#FFE0B0" floor={0}>
			<Street mood="day" clear />
			{houseHere && !houseSolidBack ? <Melt p={HOUSE} m={houseM} r={1.0}><House /></Melt> : null}
			{houseSolidBack ? <Melt p={HOUSE} m={houseM} r={1.0}><House /></Melt> : null}
			{carHere ? <Melt p={CAR} m={carM} r={1.0}><Car /></Melt> : null}
			{carHere ? <Melt p={WATCH} m={watchM} r={0.35}><Watch /></Melt> : null}
			{fridgeHere ? (
				<group position={FRIDGE}>
					<B p={[0, 0.9, 0]} s={[0.9, 1.8, 0.8]} c="#E8F2F7" />
					<group position={[-0.45, 0, 0.4]} rotation={[0, -doorOpen * 1.7, 0]}>
						<B p={[0.45, 0.9, 0.02]} s={[0.9, 1.8, 0.05]} c="#F4FAFD" />
						<B p={[0.75, 0.95, 0.07]} s={[0.05, 0.5, 0.05]} c="#9AA1AA" />
					</group>
					{doorOpen > 0.1 ? <B p={[0, 0.9, 0.2]} s={[0.78, 1.6, 0.3]} c="#BFE3F2" /> : null}
				</group>
			) : null}
			{chewHere ? (
				<group>
					<B p={[CH[0], 0.3, CH[2]]} s={[0.75, 0.6, 0.6]} c="#9B6B3E" />
					<group position={CH} rotation={[0, CHF, 0]}>
						<Chewbert frame={edge ? 36 : frame + 36} chewing face={rawShot === 'see' ? 'smug' : 'chew'} mouth={mouthFill ? <group position={[0, -0.04, 0.1]} rotation={[0.3, 0, 0]}><Bucket fill={1} /></group> : undefined} />
					</group>
				</group>
			) : null}
			{rawShot === 'see' && !ending ? (
				<group position={[MOUTH[0], MOUTH[1] + 0.1, MOUTH[2] + 0.1]}><Puff t={span(frame, at('see', 'burping'), 18)} size={0.5} seed="gold" /></group>
			) : null}
			<Character {...HERO} position={YOU} facing={YOUF} pose={pose} expression={expr} blink={blink} rightHand={hand} />
			{intoFridge > 0 && intoFridge < 1 ? <group position={v3(HANDP, FR_IN, intoFridge)}><Bucket fill={1} /></group> : null}
			{rawShot === 'genius' && !ending && intoFridge >= 1 ? <group position={FR_IN}><Bucket fill={1} /></group> : null}
			{rawShot === 'eat' && !ending && toMouth > 0 && toMouth < 1 ? <group position={v3(FR_IN, MOUTH, toMouth)}><Bucket fill={1} /></group> : null}
			{rawShot === 'eat' && !ending && toMouth === 0 ? <group position={FR_IN}><Bucket fill={1} /></group> : null}
			<pointLight position={[0, 2.6, 0.5]} intensity={1.8} distance={7} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
