/**
 * CITY MINI-EPISODE / SCENE TEMPLATE (54): a 15-second mini-episode built only from the new kit, laid out the way a real
 * episode should be: BEATS (what happens when) → motion functions → shot list → set → sounds.
 * Copy this file, rename it, change BEATS and the beat bodies. With a voice track, swap the BEATS numbers for
 * cueOf(timeline, 'scene') frames and pass lipSync(timeline, frame) as the hero's talk.
 *
 * Story: Steve buys a lottery ticket, Chewbert sneaks up and eats it, Steve chases him down the street through a
 * trail of knocked-over clutter, trips, slow-mo, freeze: "THE TICKET WON $2". Ends where it began (loops).
 */
import React from 'react';
import {Stage3D} from '../kit/Stage3D';
import {Street, StreetLamp, roomStage, B} from '../kit/Rooms3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {handheld, toStage, cameraBlur, opener, type Cam} from '../kit/CameraFX';
import {POLISH} from '../kit/Style3D';
import type {Vec3} from '../kit/materials';
import {walkPath} from '../kit/Motion3D';
import {doubleTake, withHead, runPlus, floppyFall, DizzyStars, goatTrot, ChewbertActor, goatStill, idle, sequence, CrowdSim} from '../kit/MotionPlus';
import {LotteryKiosk, TrashCan, Cone, Mailbox, Pigeons, hitFramesAlong, BenchSitter, NeonSign} from '../kit/CityLife';
import {chaseCam, crashZoom, punchSlowmo, loopFrame, loopCam, shakeFor} from '../kit/CameraPlus';
import type {Hit} from '../kit/SoundMap';
import {pm} from '../kit/PhysicsPlus';

export const CITY_MINI_FRAMES = 450;
const S = 0.14;

/* 1. BEATS: every story moment as a frame number (the only numbers to change when retiming) */
export const BEATS = {
	buy: 10, // hand over cash at the kiosk
	cheer: 50, // ticket in hand
	sneak: 60, // Chewbert starts sneaking in
	take: 92, // double take
	eat: 118, // Chewbert grabs it
	chase: 150, // both run
	trip: 300, // Steve trips on the trash can
	freeze: 352, // freeze label
	end: CITY_MINI_FRAMES,
};

/* 2. MOTION: where everyone is, as functions of the (story) frame */
const KIOSK: Vec3 = [-3.2, S, -5.5];
const STEVE0: Vec3 = [-2.4, S, -4.4];
const CHASE: Vec3[] = [STEVE0, [0, S, -4.4], [5, S, -4.6], [10, S, -4.3]];
const GOAT_SNEAK: Vec3[] = [[-0.2, S, -5.3], [-1.6, S, -4.6]];
const GOAT_RUN: Vec3[] = [[-1.6, S, -4.6], [1, S, -4.4], [6, S, -4.6], [14, S, -4.3]];
const CLUTTER: Vec3[] = [[1.8, S, -4.5], [4.2, S, -4.6], [6.8, S, -4.4]];
const KNOCKS = hitFramesAlong(GOAT_RUN, BEATS.chase, 3.2, CLUTTER);
const TRIP_AT = BEATS.trip;

const steve = (f: number) => {
	const id = idle(f, 1);
	const stand = {position: STEVE0, facing: Math.PI - 0.4, pose: f < BEATS.cheer ? mixPose(id.pose, POSES.give, f > BEATS.buy && f < BEATS.buy + 20 ? 1 : 0) : POSES.cheer};
	const dt = doubleTake(f, BEATS.take, 1);
	const looking = {...stand, facing: 0.2, pose: withHead(f < BEATS.eat ? POSES.holdMoney : POSES.shocked, dt.turn)};
	const run = runPlus(CHASE, f, BEATS.chase + 6, {speed: 4.4});
	const fall = floppyFall(run.position, run.facing, f, TRIP_AT);
	return {
		...sequence(f, [[0, stand], [BEATS.sneak + 10, looking], [BEATS.chase + 4, run], [TRIP_AT, fall]], 5),
		dizzy: f >= TRIP_AT ? fall.dizzy : 0,
		down: f >= TRIP_AT && fall.down,
		expression: (f < BEATS.take ? 'happy' : f < BEATS.chase ? dt.expression === 'neutral' ? 'worried' : 'shocked' : f < TRIP_AT ? 'angry' : 'shocked') as Expression,
		squash: dt.squash,
	};
};
const chewbert = (f: number) => {
	if (f < BEATS.sneak) return {...goatStill(GOAT_SNEAK[0]!, -1.6), done: false, s: 0};
	if (f < BEATS.chase) return goatTrot(GOAT_SNEAK, f, BEATS.sneak, {sneak: true, speed: 0.75});
	return goatTrot(GOAT_RUN, f, BEATS.chase, {speed: 3.2});
};

/* 3. SHOTS: the camera as a function of the story frame (one line per shot) */
const shot = (f: number): Cam => {
	if (f < BEATS.sneak) return opener('push', STEVE0, f, {yaw: 0.5, dist: 3.4, height: 0.3, dur: 22});
	if (f < BEATS.chase) {
		// frame the hero and Chewbert together from the street side (the old fixed target missed the goat and hit the kiosk)
		const a = STEVE0;
		const b = chewbert(BEATS.eat).position;
		const m: Vec3 = [(a[0] + b[0]) / 2, 1.0, (a[2] + b[2]) / 2];
		return crashZoom({p: [m[0] + 0.8, 1.55, m[2] + 4.2], t: m, fov: 46}, f, BEATS.eat + 2, {ratio: 0.6, push: 0.2});
	}
	if (f < TRIP_AT + 8) return shakeFor(chaseCam((x) => steve(x).position, (x) => steve(x).facing, f, {back: 4.6, up: 1.5, lag: 8, side: -2.6, fov: 54}), f, KNOCKS[1]!, 30, 4);
	const p = steve(TRIP_AT + 40).position;
	return {p: [p[0] + 2.0, 1.9, p[2] + 3.9], t: [p[0] + 0.7, 0.4, p[2]], fov: 44};
};

/* 4. SOUNDS on the raw timeline (slow-mo shifts them: keep hits before the slow-mo or remap with punchSlowmo) */
export const CITY_MINI_HITS: Hit[] = [
	{at: BEATS.buy, name: 'chaching', vol: 0.5},
	{at: BEATS.take + 20, name: 'scratch', vol: 0.5},
	{at: BEATS.eat, name: 'pop', vol: 0.6},
	{at: BEATS.chase, name: 'zoom', vol: 0.4},
	{at: KNOCKS[0]!, mat: 'pop'},
	{at: KNOCKS[1]!, mat: 'metal', speed: 5},
	{at: KNOCKS[2]!, mat: 'metal', speed: 6},
	{at: KNOCKS[1]! + 2, mat: 'birds'},
	{at: TRIP_AT - 18, mat: 'body'},
	{at: BEATS.freeze, name: 'sadtrombone', vol: 0.6},
];
export const FREEZE = {at: BEATS.freeze, dur: 70, text: 'THE TICKET WON $2'};

/* 5. SET + CAST */
export const CityMini3D: React.FC<{frame: number}> = ({frame}) => {
	// story clock: slow-mo on the trip, frozen during the label, pulled back to the start for the loop
	const looped = loopFrame(frame, CITY_MINI_FRAMES, 16);
	const frozen = Math.min(looped, FREEZE.at + (looped > FREEZE.at + FREEZE.dur ? looped - FREEZE.at - FREEZE.dur : 0));
	const f = punchSlowmo(frozen, TRIP_AT + 4, {dur: 24, rate: 0.25}).t;
	const camAt = (x: number) => shot(punchSlowmo(Math.max(0, x), TRIP_AT + 4, {dur: 24, rate: 0.25}).t);
	const c = handheld(loopCam(camAt, frame, CITY_MINI_FRAMES, 16), frame, 0.4, 2);
	const s = steve(f);
	const g = chewbert(f);
	const hasTicket = f > BEATS.buy + 14 && f < BEATS.eat;
	const ticket = <B p={[0, -0.08, 0.03]} s={[0.12, 0.07, 0.005]} c="#FFF4C2" />;
	return (
		<Stage3D width={1080} height={1920} {...roomStage('street', 'day')} polish={{...POLISH, motion: cameraBlur(camAt, frame)}} camera={toStage(c)} lowPoly avoid clearView>
			<Street clear />
			<LotteryKiosk p={KIOSK} r={[0, 0.5, 0]} frame={f} />
			<NeonSign p={[-3.2, 3.2, -6.4]} text="LUCKY" color="#FFD23F" w={1.4} h={0.45} frame={f} on={0.7} />
			{[-6, 3, 9].map((x) => <StreetLamp key={x} p={[x, S, -6.2]} />)}
			<Cone p={CLUTTER[0]!} frame={f} hitAt={KNOCKS[0]} dir={Math.PI / 2} />
			<TrashCan p={CLUTTER[1]!} frame={f} hitAt={KNOCKS[1]} dir={Math.PI / 2} />
			<Mailbox p={CLUTTER[2]!} frame={f} hitAt={KNOCKS[2]} dir={Math.PI / 2} />
			<Pigeons center={[4.8, S, -5.4]} frame={f} scatterAt={KNOCKS[1]! + 2} from={CLUTTER[1]!} />
			<BenchSitter p={[12.5, S, -5.9]} frame={f} lookAt={TRIP_AT} />
			<CrowdSim n={7} center={[2, S, -5.6]} area={[16, 1]} frame={f} events={[{at: 0, mode: 'stroll'}, {at: BEATS.chase, mode: 'part', focus: [0, S, -4.4]}, {at: TRIP_AT, mode: 'point', focus: s.position}]} seed="test" />
			<group position={s.position} rotation={[0, s.facing, 0]}>
				<group position={[0, 0.9, 0]} rotation={s.rot ?? [0, 0, 0]}>
					<Character {...HERO} position={[0, -0.9, 0]} facing={0} pose={s.pose as Pose} expression={s.expression} blink={f % 70 > 66} squash={s.squash} rightHand={hasTicket ? ticket : undefined} />
				</group>
			</group>
			<DizzyStars p={[s.position[0], s.position[1] + (s.down ? 0.35 : 1.95), s.position[2]]} frame={f} k={s.dizzy} />
			<ChewbertActor m={g} frame={f} face={f >= BEATS.eat && f < BEATS.chase ? 'chew' : f >= BEATS.chase ? 'smug' : 'neutral'} chewing={f >= BEATS.eat} mouth={f >= BEATS.eat - 6 && f < BEATS.eat + 20 ? <mesh position={[0, 0, 0.05]} material={pm('#FFF4C2', 0.7)}><boxGeometry args={[0.1, 0.06, 0.005]} /></mesh> : undefined} />
		</Stage3D>
	);
};
