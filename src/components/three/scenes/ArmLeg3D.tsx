/**
 * FICTIONAL 3D comedy: Money Mistakes "Your New Phone Cost an Arm and a Leg". Made-up characters only (you, Chewbert
 * the cashier). One set (a phone shop), Semigenius-style: face close-ups, a stubborn hero ("Worth it." / "Genius."),
 * few sound effects, voice at 1.0x. Reuses kit props (RoomShell, ShopShelf, ShopCounter, Sign, Chewbert) and the
 * Character `missing` prop (paid-away limbs). Frame 0 = close-up of your grin holding the phone; the ending cuts back
 * to the identical close-up on the last "Worth it", so the last frame is frame 0.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, ShopShelf, tm, speckTex, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {ShopCounter} from '../kit/Tattoo3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'case', 'genius1', 'insurance', 'genius2', 'face', 'deal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
/** first frame of the closing close-up (the last "Worth it") */
export const endCut = (tl: Timeline) => cueOf(tl, 'loop', 'Worth');

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));

const YOU: Vec3 = [-0.45, 0, -1.6];
const YOUF = 0.25;
const COUNTER: Vec3 = [0.65, 0, -2.0];
const CHEW: Vec3 = [0.65, 0.96, -2.05];
const CHEWF = -0.55;
const FACE: Vec3 = [-0.42, 1.6, -1.55];
const FACE_LOW: Vec3 = [-0.42, 0.72, -1.55];

/** frame 0 / last frame: your grin and the phone */
const START = cam([-0.05, 1.62, 0.45], [-0.3, 1.42, -1.6], 44);
const WIDE = cam([0.05, 1.5, 1.3], [0.05, 1.15, -1.9], 46);
const ON_CHEW = (d = 1.1): Cam => cam([CHEW[0] - 0.6, 1.85, CHEW[2] + d + 0.9], [CHEW[0] - 0.1, 1.6, CHEW[2]], 44);
const ON_FACE = (f: Vec3, d = 0.9): Cam => cam([f[0] + 0.12, f[1] + 0.02, f[2] + d], [f[0], f[1] - 0.02, f[2]], 38);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, WIDE],
	case: [ON_CHEW(1.4), ON_CHEW(1.1)],
	genius1: [WIDE, ON_FACE(FACE, 0.6)],
	insurance: [ON_CHEW(1.2), ON_CHEW(0.95)],
	genius2: [cam([-0.1, 1.2, 0.8], [-0.3, 0.75, -1.6], 44), ON_FACE(FACE_LOW, 0.6)],
	face: [cam([0.1, 1.3, 0.6], [-0.1, 0.95, -1.7], 44), cam([0.05, 1.2, 0.3], [-0.15, 0.9, -1.7], 42)],
	deal: [ON_CHEW(1.3), ON_CHEW(1.0)],
	loop: [cam([-0.2, 1.1, 0.4], [-0.3, 0.85, -1.6], 42), cam([-0.25, 1.0, 0.1], [-0.35, 0.8, -1.6], 40)],
};

/** A blocky phone; `face` puts your grin on the screen. */
const PhoneProp: React.FC<{text?: string; color?: string; big?: boolean}> = ({text = '', color = '#3DDC84', big = false}) => {
	const s = big ? 1.4 : 1;
	return (
		<group scale={s}>
			<B p={[0, 0, 0]} s={[0.085, 0.16, 0.012]} c="#15171C" />
			<B p={[0, 0, 0.0065]} s={[0.075, 0.145, 0.001]} c={big ? '#2A4A8E' : '#1C2A44'} />
			{text ? <Sign p={[0, 0, 0.0075]} w={0.07} h={0.06} text={text} lit opts={{fg: color, bg: 'transparent', face: 'sans', weight: 900}} res={96} /> : null}
		</group>
	);
};

export const ArmLeg3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const cut = endCut(tl);
	const ending = frame >= cut;

	/* camera: frame 0 holds the grin, pulls back on "Worth it"; every "Genius." is a slow push-in on your face */
	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[shot];
		const kc = shot === 'hook' ? sm((frame - at('hook', 'Worth') + 4) / 14) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const geniusPush = shot === 'genius1' ? sm((frame - at('genius1', 'Genius') + 2) / 10) : shot === 'genius2' ? sm((frame - at('genius2', 'Genius') + 2) / 10) : 0;
	const camera = {position: c.p, target: c.t, fov: c.fov - 6 * geniusPush};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	/* what you've paid so far */
	const paidRArm = !ending && (idx > SHOTS.indexOf('genius1') || (shot === 'genius1' && frame >= at('genius1', 'pay')));
	const paidRLeg = !ending && (idx > SHOTS.indexOf('insurance') || (shot === 'insurance' && frame >= at('insurance', 'leg')));
	const faceGone = !ending && shot === 'loop' && frame >= at('loop', 'yes');
	const missing = {lArm: true, lLeg: true, rArm: paidRArm, rLeg: paidRLeg};

	/* poses: proud grin with the phone up; a smug nod on every "Genius." */
	let pose: Pose = mixPose(POSES.cheer, POSES.holdMoney, 0.8);
	let expr: Expression = 'happy';
	if (shot === 'case') expr = 'worried';
	if (shot === 'genius1' || shot === 'genius2') expr = 'smug';
	if (shot === 'insurance') expr = 'worried';
	if (shot === 'face' || shot === 'deal') expr = 'shocked';
	if (shot === 'loop') expr = 'happy';
	if (paidRArm) pose = POSES.stand;
	const nod = shot === 'genius1' || shot === 'genius2' ? 0.15 * Math.max(0, Math.sin((frame - cues[shot]) * 0.25)) : 0;
	pose = {...pose, head: {...pose.head, tilt: pose.head.tilt + nod}};
	const youY = paidRLeg ? -0.86 : 0;
	const phoneInHand = !paidRArm ? (
		<group position={[0, -0.02, 0.06]} rotation={[0.2, 0, 0]}>
			<PhoneProp text="NEW" />
		</group>
	) : undefined;
	/* once both arms are gone the phone sits on your head */
	const phoneOnHead =
		paidRArm && !faceGone ? (
			<group position={[0, 0.2, 0]} rotation={[-Math.PI / 2 + 0.1, 0, 0]}>
				<PhoneProp text={shot === 'face' || shot === 'deal' ? '🔒' : 'NEW'} color={shot === 'face' || shot === 'deal' ? '#FF3B3B' : '#3DDC84'} />
			</group>
		) : undefined;

	/* Chewbert: chewing your arm in the hook, holds the phone to your face, slides the new model across */
	const holdUp = shot === 'face' ? sm((frame - at('face', 'face') + 4) / 8) : 0;
	const slide = shot === 'deal' ? sm((frame - at('deal', 'model') + 2) / 10) : shot === 'loop' ? 1 : 0;
	const armInMouth = shot === 'hook' || shot === 'case' || ending ? <B p={[0, -0.05, 0.16]} r={[0, 0.9, 0.2]} s={[0.07, 0.07, 0.42]} c="#E2A878" /> : undefined;

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('shop', 'day')} sky="#BFE3F2" floor={0}>
			<RoomShell w={5.6} d={5} h={3.0} floor={tm('phfloor', tileTex('#E4E7EA', '#CDD2D7', '#B5BCC3', 8, 6))} wall={tm('phwall', speckTex('#F4F6F8', 0.03))} lower={tm('phlow', speckTex('#3A7BD5', 0.03))} trim="#FFFFFF" />
			<ShopShelf p={[-1.2, 0, -2.35]} len={2.2} seed="ph" />
			<B p={[0.6, 2.25, -2.46]} s={[1.6, 0.42, 0.04]} c="#15171C" />
			<Sign p={[0.6, 2.25, -2.43]} w={1.5} h={0.3} text="PHONE SHOP" lit opts={{fg: '#3DDC84', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
			<ShopCounter p={COUNTER} />
			{/* price tag */}
			<group position={[COUNTER[0] - 0.35, 1.18, COUNTER[2] + 0.3]} rotation={[0, 0.3, 0]}>
				<B p={[0, 0, 0]} s={[0.46, 0.26, 0.02]} c="#FFD400" />
				<Sign p={[0, 0.05, 0.012]} w={0.42} h={0.09} text="1 ARM" lit opts={{fg: '#111111', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
				<Sign p={[0, -0.06, 0.012]} w={0.42} h={0.09} text="+ 1 LEG" lit opts={{fg: '#111111', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
			</group>
			<group position={CHEW} rotation={[0, CHEWF + (shot === 'face' ? -0.4 * holdUp : 0), 0]}>
				<Chewbert frame={edge ? 36 : frame + 36} chewing face={shot === 'deal' || shot === 'case' ? 'smug' : 'chew'} mouth={armInMouth} />
			</group>
			{/* the locked phone held up to your face */}
			{holdUp > 0 ? (
				<group position={v3([CHEW[0] - 0.2, 1.7, CHEW[2] + 0.4], [FACE_LOW[0] + 0.12, FACE_LOW[1], FACE_LOW[2] + 0.3], holdUp)} rotation={[0, -0.3, 0]}>
					<PhoneProp text="🔒" color="#FF3B3B" big />
				</group>
			) : null}
			{/* the new model slides across the counter */}
			{slide > 0 ? (
				<group position={[lerp(COUNTER[0] + 0.3, COUNTER[0] - 0.5, slide), 1.06, COUNTER[2] + 0.2]} rotation={[-0.2, 0.2, 0]}>
					<PhoneProp text={faceGone ? '😀' : 'NEW 2'} color={faceGone ? '#FFD400' : '#3DDC84'} big />
				</group>
			) : null}
			{faceGone ? (
				<group position={[FACE_LOW[0] + 0.03, FACE_LOW[1] + 0.1, FACE_LOW[2] + 0.22]} rotation={[0, YOUF, 0]} scale={2.2}>
					<PhoneProp text="😀" color="#FFD400" big />
				</group>
			) : null}
			<group position={[YOU[0], youY, YOU[2]]}>
				<Character {...HERO} position={[0, 0, 0]} facing={YOUF} pose={pose} expression={expr} blink={blink} missing={missing} rightHand={phoneInHand} headProp={phoneOnHead} opacity={faceGone ? 0.999 : 1} />
			</group>
			<RoomLight mood="day" />
			<pointLight position={[0, 2.6, 0.5]} intensity={2.0} distance={6} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
