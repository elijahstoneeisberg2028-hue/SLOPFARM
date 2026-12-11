/**
 * RETENTION ENGINE renderer: plays any engine script (see src/engine/plan.ts) on the city kit with no new scene code.
 * Each line of the script is a beat: a set, a time of day, a camera move and an action that lands on the line's
 * hit word. The same hero and the same Chewbert as every episode.
 */
import React from 'react';
import {Stage3D} from '../kit/Stage3D';
import {Street, StreetLamp, roomStage, B} from '../kit/Rooms3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {handheld, toStage, cameraBlur, opener, type Cam} from '../kit/CameraFX';
import {POLISH} from '../kit/Style3D';
import {CITY_STAGE} from '../kit/City3D';
import type {Vec3} from '../kit/materials';
import {walkPath} from '../kit/Motion3D';
import {PiggySmash, CoinSpill, CoinPour, PaperFall, Confetti, CrashCar, pm} from '../kit/PhysicsPlus';
import {doubleTake, withHead, runPlus, floppyFall, DizzyStars, goatTrot, ChewbertActor, goatStill, idle, headbutt, CrowdSim, holdFrame} from '../kit/MotionPlus';
import {timeOfDay, TrashCan, Cone, Mailbox, Pigeons, hitFramesAlong, Rain, Snow, Suburb, Beach, Industrial} from '../kit/CityLife';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {chaseCam, crashZoom, skyDive, shakeFor, punchSlowmo, loopCam} from '../kit/CameraPlus';
import {CashPile} from '../kit/Money3D';
import {beatsOf, moneyAt, type Beat, type EngineProps, type SetKind} from '../../../engine/plan';

const S = 0.14;
const TOD = {day: 0.1, golden: 0.55, night: 0.95} as const;

/** Where the hero stands on each set, which way is open for running, and where Chewbert comes from. */
const ANCHOR: Record<SetKind, {hero: Vec3; facing: number; run: Vec3; goatFrom: Vec3; yaw: number}> = {
	street: {hero: [-1.2, S, -4.4], facing: 0.25, run: [1, 0, 0], goatFrom: [5.5, S, -5.3], yaw: 0.35},
	suburb: {hero: [0, 0.12, 3.7], facing: 0.3, run: [1, 0, 0], goatFrom: [5, 0.12, 4.2], yaw: 0.3},
	beach: {hero: [-0.5, 0, 3], facing: 0.4, run: [1, 0, 0], goatFrom: [4.5, 0, 3.6], yaw: 0.4},
	industrial: {hero: [0, 0, -2], facing: 0.3, run: [1, 0, 0], goatFrom: [5, 0, -1.6], yaw: 0.3},
};
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Camera side for a beat (alternates line to line so cuts read as cuts). */
const camYaw = (b: Beat) => ANCHOR[b.shot.set].yaw * (b.index % 2 ? -1 : 1);
/** Where Chewbert stands next to the hero (pitch, eat, lounge on the cash). */
const besideOf = (set: SetKind) => add(ANCHOR[set].hero, [0.9, 0, 0.35]);
const PILE_H = 0.55;

const beatAt = (beats: Beat[], f: number) => beats.find((b) => f >= b.start && f < b.end) ?? (f < 0 ? beats[0]! : beats[beats.length - 1]!);

/** The story clock inside a beat: slow motion around the hit, a held frame for a freeze label. */
const storyFrame = (b: Beat, f: number) => {
	let t = f;
	if (b.shot.slowmo) t = punchSlowmo(t, b.hitAt - 4, {dur: 26, rate: 0.28}).t;
	else if (b.shot.ramp) t = punchSlowmo(t, b.hitAt - 2, {dur: 8, rate: 0.45, ramp: 3}).t; // quick speed ramp on a money change
	if (b.shot.freeze) t = holdFrame(t, b.hitAt + 8, 40);
	return t;
};

type Cast = {pos: Vec3; facing: number; pose: Pose; expression: Expression; squash: number; dizzy: number; down: boolean; rot?: Vec3};

const runPath = (a: (typeof ANCHOR)[SetKind]): Vec3[] => [a.hero, add(a.hero, a.run, 3), add(a.hero, a.run, 7), add(a.hero, a.run, 12)];
const goatRun = (a: (typeof ANCHOR)[SetKind]): Vec3[] => [add(a.hero, a.run, 1.2), add(a.hero, a.run, 4), add(a.hero, a.run, 9), add(a.hero, a.run, 16)];
const clutterOf = (a: (typeof ANCHOR)[SetKind]): Vec3[] => [add(add(a.hero, a.run, 3.2), [0, 0, -0.1]), add(add(a.hero, a.run, 5.6), [0, 0, -0.2]), add(add(a.hero, a.run, 8.2), [0, 0, 0])];

const heroAt = (b: Beat, f: number, seed: number): Cast => {
	const a = ANCHOR[b.shot.set];
	const id = idle(f, seed);
	const base: Cast = {pos: a.hero, facing: a.facing, pose: id.pose, expression: 'neutral', squash: 0, dizzy: 0, down: false};
	const after = f >= b.hitAt;
	switch (b.shot.act) {
		case 'cheer':
			return {...base, pose: after ? POSES.cheer : mixPose(id.pose, POSES.holdMoney, 1), expression: 'happy', squash: after && f < b.hitAt + 8 ? 0.25 : 0};
		case 'shock':
		case 'goat-in': {
			const dt = doubleTake(f, b.hitAt, 1);
			return {...base, pose: withHead(after ? POSES.shocked : POSES.holdMoney, dt.turn), expression: after ? 'shocked' : 'happy', squash: dt.squash};
		}
		case 'goat-eats':
			return {...base, pose: after ? POSES.shocked : POSES.holdMoney, expression: after ? 'shocked' : 'worried', squash: after && f < b.hitAt + 8 ? -0.2 : 0};
		case 'chase': {
			const r = runPlus(runPath(a), f, b.start + 4, {speed: 4.4});
			return {...base, pos: r.position, facing: r.facing, pose: r.pose, expression: 'angry'};
		}
		case 'trip': {
			const fall = floppyFall(a.hero, a.facing + 1.2, f, b.hitAt);
			return {...base, pos: fall.position, facing: fall.facing, pose: after ? fall.pose : POSES.panic, rot: fall.rot, expression: 'shocked', dizzy: fall.dizzy, down: fall.down};
		}
		case 'smash':
		case 'crash':
			return {...base, pose: after ? POSES.shocked : POSES.point, expression: after ? 'shocked' : 'happy', squash: after && f < b.hitAt + 6 ? -0.25 : 0};
		case 'spill':
		case 'pour':
		case 'rain':
			return {...base, pose: after ? POSES.cheer : POSES.holdMoney, expression: 'happy'};
		case 'walk': {
			const w = walkPath([add(a.hero, a.run, -2.5), a.hero], f, b.start, {speed: 1.3});
			return {...base, pos: w.position, facing: w.done ? a.facing : w.facing, pose: w.done ? id.pose : w.pose, expression: 'smug'};
		}
		case 'sad':
			return {...base, pose: POSES.worried, expression: 'worried'};
		case 'goat-pitch': {
			// Chewbert pitches to camera; the hero waits behind him, already tempted.
			const g = besideOf(b.shot.set);
			return {...base, facing: Math.atan2(g[0] - a.hero[0], g[2] - a.hero[2]), pose: after ? POSES.holdMoney : id.pose, expression: 'happy'};
		}
		case 'goat-rich': {
			// The hero turns, sees Chewbert lounging on the money, and is furious.
			const g = besideOf(b.shot.set);
			const dt = doubleTake(f, b.hitAt - 6, 1);
			const face = Math.atan2(g[0] - a.hero[0], g[2] - a.hero[2]);
			const k = Math.min(1, Math.max(0, (f - b.start) / 10));
			return {...base, facing: a.facing + (face - a.facing) * k, pose: withHead(after ? POSES.panic : POSES.worried, dt.turn), expression: after ? 'angry' : 'worried', squash: dt.squash};
		}
		default:
			return {...base, expression: 'smug'};
	}
};

const goatAt = (b: Beat, f: number) => {
	const a = ANCHOR[b.shot.set];
	const beside = add(a.hero, [0.9, 0, 0.35]);
	switch (b.shot.act) {
		case 'goat-in':
			return goatTrot([a.goatFrom, beside], f, b.start, {speed: Math.max(1.2, 6 / Math.max(8, b.hitAt - b.start) * 30)});
		case 'goat-eats': {
			const hb = headbutt(f, b.hitAt - 6);
			return {...goatStill(beside, -1.3), lunge: hb.lunge, headTilt: hb.headTilt};
		}
		case 'chase':
			return goatTrot(goatRun(a), f, b.start, {speed: 3.4});
		case 'goat-pitch': {
			// Stares into the lens and talks (jaw moving), a small head nod on the offer.
			const g = goatStill(beside, camYaw(b));
			return {...g, headTilt: Math.sin(f * 0.35) * 0.06 + (f >= b.hitAt && f < b.hitAt + 10 ? 0.12 : 0)};
		}
		case 'goat-rich': {
			const g = goatStill(add(beside, [0, PILE_H, 0]), camYaw(b) * 0.6);
			return {...g, low: 0.3, headTilt: -0.15 + Math.sin(f * 0.08) * 0.04};
		}
		default:
			return null;
	}
};

/**
 * AUTO-FRAMING: pulls the camera back along its line of sight until every point (the hero's feet and head) sits
 * inside the safe area of a 9:16 frame: clear of the top 12% (channel name, counter) and the bottom 20% (YouTube's
 * buttons and title), with a little room at the sides. Fixes shots like #44 and #50 that cut the hero off.
 */
export const frameSubject = (c: Cam, pts: Vec3[], o: {top?: number; bottom?: number; side?: number} = {}): Cam => {
	const top = 1 - 2 * (o.top ?? 0.12);
	const bottom = -1 + 2 * (o.bottom ?? 0.2);
	const side = o.side ?? 0.88;
	const aspect = 9 / 16;
	const inside = (cam: Cam) => {
		const f = norm3(sub(cam.t, cam.p));
		const r = norm3(cross(f, [0, 1, 0]));
		const u = cross(r, f);
		const th = Math.tan(((cam.fov ?? 45) * Math.PI) / 360);
		return pts.every((q) => {
			const v = sub(q, cam.p);
			const z = dot(v, f);
			if (z <= 0.2) return false;
			const x = dot(v, r) / (z * th * aspect);
			const y = dot(v, u) / (z * th);
			return x > -side && x < side && y > bottom && y < top;
		});
	};
	let cam = c;
	for (let i = 0; i < 10 && !inside(cam); i++) {
		const back = sub(cam.p, cam.t);
		cam = {...cam, p: add(cam.t, back, 1.12)};
	}
	return cam;
};
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: Vec3): Vec3 => {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};

/** Shots that frame on purpose: Chewbert's pitch close-up, the crash zoom onto Chewbert on the money, the chase, the jump-scare close-up. */
const NO_AUTOFRAME = new Set(['goat-pitch', 'goat-rich', 'chase']);
const camFor = (b: Beat, f: number, seed: number): Cam => {
	const c = rawCam(b, f, seed);
	if (NO_AUTOFRAME.has(b.shot.act) || b.shot.cam === 'scare' || b.shot.cam === 'skydive') return c;
	const h = heroAt(b, f, seed);
	// head clear of the top 12%; feet may sit low in the frame (behind YouTube's buttons) but never off it
	return frameSubject(c, [h.pos, add(h.pos, [0, h.down ? 0.5 : 1.95, 0])], {top: 0.12, bottom: 0.06, side: 0.9});
};

const rawCam = (b: Beat, f: number, seed: number): Cam => {
	const a = ANCHOR[b.shot.set];
	const lf = f - b.start;
	const yaw = a.yaw * (b.index % 2 ? -1 : 1);
	const subject = b.shot.act === 'chase' ? heroAt(b, f, seed).pos : a.hero;
	if (b.shot.act === 'goat-pitch') {
		// Close on Chewbert's face, slow push in: he is talking to the viewer.
		const g = besideOf(b.shot.set);
		const d = 2.1 - Math.min(0.5, lf * 0.006);
		return {p: add(g, [Math.sin(yaw) * d, 0.62, Math.cos(yaw) * d]), t: add(g, [0, 0.5, 0]), fov: 42};
	}
	if (b.shot.act === 'goat-rich') {
		// Crash zoom onto Chewbert on the pile, the hero in the foreground of the frame.
		const g = add(besideOf(b.shot.set), [0, PILE_H, 0]);
		const mid = add(a.hero, g, 1).map((v) => v / 2) as Vec3;
		// Aim between the hero and the pile (weighted to Chewbert) and zoom less, so both stay in frame; the camera sits
		// closer and higher so set trees in the foreground don't cover the corner (the 'you turn around' shot problem).
		const aim = add(g, [(a.hero[0] - g[0]) * 0.3, 0.3, (a.hero[2] - g[2]) * 0.3]);
		return crashZoom({p: add(mid, [Math.sin(yaw) * 3.8, 1.7, Math.cos(yaw) * 3.8]), t: aim, fov: 46}, f, b.hitAt, {ratio: 0.72, push: 0.2});
	}
	switch (b.shot.cam) {
		case 'crash':
			return crashZoom({p: add(a.hero, [Math.sin(yaw) * 4.2, 1.6, Math.cos(yaw) * 4.2]), t: add(a.hero, [0.3, 1.0, 0]), fov: 46}, f, b.hitAt, {ratio: 0.55, push: 0.2});
		case 'chase':
			return chaseCam((x) => heroAt(b, x, seed).pos, (x) => heroAt(b, x, seed).facing, f, {back: 4.6, up: 1.5, lag: 8, side: 2.6, fov: 54});
		case 'wide':
			return {p: add(a.hero, [Math.sin(yaw) * 8.5 - lf * 0.01, 3.2, Math.cos(yaw) * 8.5]), t: add(a.hero, [0.8, 0.9, 0]), fov: 50};
		case 'low':
			return {p: add(a.hero, [Math.sin(yaw) * 2.6, 0.35, Math.cos(yaw) * 2.6 - lf * 0.004]), t: add(a.hero, [0, 1.35, 0]), fov: 50};
		case 'skydive':
			return skyDive(subject, f, b.start, {dur: Math.min(40, b.end - b.start), yaw, dist: 3.4});
		case 'orbit':
			return opener('orbit', subject, lf, {yaw, dist: 3.6, height: 0.4, dur: Math.max(20, b.end - b.start)});
		case 'whip':
			return opener('whip', subject, lf, {yaw, dist: 3.2, height: 0.3, dur: 14});
		case 'scare': {
			// Jump-scare close-up: a calm medium shot, then a snap to the hero's face on the hit word.
			if (f < b.hitAt) return opener('push', subject, lf, {yaw, dist: 3.6, height: 0.35, dur: 22});
			const k = Math.min(1, (f - b.hitAt) / 2);
			const d = 3.6 - 2.6 * k;
			return {p: add(subject, [Math.sin(yaw) * d, 1.55, Math.cos(yaw) * d]), t: add(subject, [0, 1.6, 0]), fov: 45 + 15 * k};
		}
		default:
			return opener('push', subject, lf, {yaw, dist: 3.4, height: 0.35, dur: 22});
	}
};

const handProp = (prop: string): React.ReactNode => {
	switch (prop) {
		case 'cash':
			return <B p={[0, -0.08, 0.03]} s={[0.17, 0.08, 0.03]} c="#5DBB63" />;
		case 'ticket':
			return <B p={[0, -0.08, 0.03]} s={[0.12, 0.07, 0.005]} c="#FFF4C2" />;
		case 'phone':
			return <B p={[0, -0.08, 0.03]} s={[0.08, 0.15, 0.012]} c="#1D1D22" />;
		case 'card':
			return <B p={[0, -0.08, 0.03]} s={[0.13, 0.08, 0.006]} c="#2F80ED" />;
		case 'contract':
			return (
				<group>
					<B p={[0, -0.1, 0.03]} s={[0.15, 0.2, 0.004]} c="#FAFAF5" />
					{[0.03, 0.0, -0.03, -0.06].map((y) => <B key={y} p={[0, -0.1 + y, 0.033]} s={[0.11, 0.008, 0.002]} c="#8A8A8A" />)}
					<B p={[0.03, -0.18, 0.033]} s={[0.06, 0.006, 0.002]} c="#1F3BB3" />
				</group>
			);
		case 'coin':
			return (
				<mesh position={[0, -0.08, 0.04]} rotation={[Math.PI / 2, 0, 0]} material={pm('#F5C518', 0.35, 0.8)}>
					<cylinderGeometry args={[0.06, 0.06, 0.015, 18]} />
				</mesh>
			);
		default:
			return undefined;
	}
};

const SetPiece: React.FC<{set: SetKind; frame: number; mood: 'day' | 'evening' | 'night'; lamps: number}> = ({set, frame, mood, lamps}) => {
	if (set === 'suburb') return <Suburb frame={frame} lights={lamps} />;
	if (set === 'beach') return <Beach frame={frame} />;
	if (set === 'industrial') return <Industrial frame={frame} />;
	return (
		<>
			<Street mood={mood} clear />
			{[-6, 3, 9].map((x) => <StreetLamp key={x} p={[x, S, -3.8]} on={lamps} />)}
		</>
	);
};

const stageFor = (b: Beat) => {
	const tod = timeOfDay(TOD[b.shot.time]);
	if (b.shot.set === 'street') return {stage: {...roomStage('street', tod.mood), ...(b.shot.time === 'day' ? {} : tod.stage), polish: POLISH}, tod};
	return {stage: {...CITY_STAGE, fogNear: 60, fogFar: 400, ...(b.shot.time === 'day' ? {} : tod.stage)}, tod};
};

/**
 * Optional looks (script.look): Chewbert creeps a little closer every line (stands in the back, watching), and a
 * cash pile beside the hero grows and shrinks with the money counter.
 */
const creepAt = (s: EngineProps['script'], beats: Beat[], b: Beat, goatOnScreen: boolean): Vec3 | null => {
	if (!s.look?.creep || goatOnScreen || b.index === 0 || b.reveal) return null;
	const reveal = beats.findIndex((x) => x.reveal);
	const last = reveal > 0 ? reveal : beats.length - 1;
	if (b.index >= last) return null;
	const a = ANCHOR[b.shot.set];
	const k = b.index / Math.max(1, last); // 0 -> 1 as the reveal gets closer
	return add(a.hero, [-a.run[0] * (8 - 5.5 * k) + 1.4, 0, -2.2 + 1.4 * k]);
};
const pileAt = (s: EngineProps['script'], beats: Beat[], frame: number): number => {
	if (!s.look?.moneyPile) return 0;
	const max = Math.max(0, ...beats.map((x) => x.shot.money ?? 0));
	const v = moneyAt(beats, frame);
	return max > 0 && v !== null ? Math.max(0, Math.min(1, v / max)) : 0;
};

export const EngineEpisode3D: React.FC<EngineProps & {frame: number}> = ({script, timeline, frame}) => {
	const beats = React.useMemo(() => beatsOf(script, timeline), [script, timeline]);
	const seed = script.seed ?? 1;
	const total = timeline.end;
	const camAt = (x: number) => {
		const b = beatAt(beats, x < 0 ? x + total : x);
		const xx = x < 0 ? x + total : x;
		const c = camFor(b, storyFrame(b, xx), seed);
		const hits = beats.filter((y) => y.shot.act === 'smash' || y.shot.act === 'crash');
		const h = hits.find((y) => xx >= y.hitAt && xx < y.hitAt + 20);
		const sc = beats.find((y) => y.shot.cam === 'scare' && xx >= y.hitAt && xx < y.hitAt + 14);
		return h ? shakeFor(c, xx, h.hitAt, 40, 5) : sc ? shakeFor(c, xx, sc.hitAt, 30, 4) : c;
	};
	const b = beatAt(beats, frame);
	const f = storyFrame(b, frame);
	const c = handheld(loopCam(camAt, frame, total, 10), frame, 0.4, 2);
	// no motion blur on the first 8 frames: frame 0 is the first impression and must be sharp
	const {stage, tod} = stageFor(b);
	const a = ANCHOR[b.shot.set];
	const h = heroAt(b, f, seed);
	const g = goatAt(b, f);
	const ate = b.shot.act === 'goat-eats' && f >= b.hitAt;
	const prop = ate ? 'none' : b.shot.prop;
	const near = add(a.hero, [0.75, 0, 0.45]);
	const clutter = clutterOf(a);
	const knocks = b.shot.act === 'chase' ? hitFramesAlong(goatRun(a), b.start, 3.4, clutter) : [];
	const creep = creepAt(script, beats, b, g !== null);
	const pile = pileAt(script, beats, frame);
	return (
		<Stage3D width={1080} height={1920} {...stage} camera={toStage(c)} polish={{...POLISH, ...((stage as {polish?: object}).polish ?? {}), motion: frame < 8 ? undefined : cameraBlur(camAt, frame)}} lowPoly avoid clearView>
			<SetPiece set={b.shot.set} frame={f} mood={tod.mood} lamps={tod.lamps} />
			{b.shot.weather === 'rain' ? <Rain center={add(a.hero, [0, 0, -2])} frame={f} /> : null}
			{b.shot.weather === 'snow' ? <Snow center={add(a.hero, [0, 0, -2])} frame={f} /> : null}
			{b.shot.crowd ? <CrowdSim n={7} center={add(a.hero, [1.5, 0, -1.4])} area={[12, 1.2]} frame={f} events={[{at: 0, mode: 'stroll'}, {at: b.hitAt, mode: b.shot.crowd, focus: a.hero}]} seed={`${b.id}`} /> : null}
			{b.shot.act === 'chase' ? (
				<>
					<Cone p={clutter[0]!} frame={f} hitAt={knocks[0]} dir={Math.PI / 2} />
					<TrashCan p={clutter[1]!} frame={f} hitAt={knocks[1]} dir={Math.PI / 2} />
					<Mailbox p={clutter[2]!} frame={f} hitAt={knocks[2]} dir={Math.PI / 2} />
					<Pigeons center={add(clutter[1]!, [0.4, 0, -0.9])} frame={f} scatterAt={knocks[1]} from={clutter[1]!} />
				</>
			) : null}
			{b.shot.act === 'smash' ? <PiggySmash center={near} frame={f} at={b.hitAt} ground={a.hero[1]} /> : null}
			{b.shot.act === 'spill' ? <CoinSpill center={near} frame={f} at={b.hitAt} /> : null}
			{b.shot.act === 'pour' ? <CoinPour from={add(near, [0, 3, 0])} to={near} frame={f} at={b.start} dur={Math.max(20, b.hitAt - b.start + 20)} /> : null}
			{b.shot.act === 'rain' ? <PaperFall center={add(a.hero, [0.4, 0, 0])} frame={f} at={b.start} n={40} colors={['#5DBB63', '#7BCB7F', '#4A9E50']} size={[0.16, 0.08]} ground={a.hero[1]} /> : null}
			{b.shot.act === 'cheer' ? <Confetti center={add(a.hero, [0, 1.6, 0])} frame={f} at={b.hitAt} n={60} ground={a.hero[1]} /> : null}
			{b.shot.act === 'goat-rich' ? (
				<group position={besideOf(b.shot.set)} scale={[1.3, PILE_H / 0.9, 1.3]} userData={{keepInView: true}}>
					<CashPile level={1} seed={7} showEmpty={false} />
				</group>
			) : null}
			{b.shot.act === 'goat-rich' && script.scoreboard ? (() => {
				// The scoreboard stands behind Chewbert and the hero, facing the reveal camera; the goat's number ticks up early in the shot, while it is still wide (the crash zoom crops it later).
				const g = add(besideOf(b.shot.set), [0, PILE_H, 0]);
				const mid = add(a.hero, g, 1).map((v) => v / 2) as Vec3;
				const yaw = camYaw(b);
				return (
					<group position={[mid[0] - Math.sin(yaw) * 3.4 + Math.cos(yaw) * 0.8, a.hero[1] - 0.75, mid[2] - Math.cos(yaw) * 3.4 - Math.sin(yaw) * 0.8]} rotation={[0, yaw, 0]} scale={0.8}>
						<Scoreboard3D goat={script.scoreboard.goat} you={script.scoreboard.you ?? 0} lit={Math.max(0, Math.min(1, (f - b.start - 14) / 10))} />
					</group>
				);
			})() : null}
			{b.shot.act === 'crash' ? <CrashCar from={add(a.hero, [-14, 0, 1.8])} to={add(a.hero, [1.6, 0, 1.2])} frame={f} at={b.hitAt} drive={30} /> : null}
			{creep ? <ChewbertActor m={goatStill(creep, Math.atan2(a.hero[0] - creep[0], a.hero[2] - creep[2]))} frame={f} face="smug" chewing /> : null}
			{pile > 0 && b.shot.act !== 'goat-rich' ? (
				<group position={add(a.hero, [-0.95, 0, 0.3])} scale={[0.9, 0.5 + 0.5 * pile, 0.9]} userData={{keepInView: true}}>
					<CashPile level={pile} seed={3} showEmpty={false} />
				</group>
			) : null}
			<group position={h.pos} rotation={[0, h.facing, 0]}>
				<group position={[0, 0.9, 0]} rotation={h.rot ?? [0, 0, 0]}>
					<Character {...HERO} position={[0, -0.9, 0]} facing={0} pose={h.pose} expression={h.expression} blink={f % 70 > 66} squash={h.squash} rightHand={handProp(prop)} />
				</group>
			</group>
			<DizzyStars p={[h.pos[0], h.pos[1] + (h.down ? 0.35 : 1.95), h.pos[2]]} frame={f} k={h.dizzy} />
			{g ? (
				<ChewbertActor
					m={g}
					frame={f}
					face={ate ? 'chew' : b.shot.act === 'chase' || b.shot.act === 'goat-pitch' || b.shot.act === 'goat-rich' ? 'smug' : 'neutral'}
					chewing={ate || b.shot.act === 'goat-pitch' || b.shot.act === 'goat-rich'}
					mouth={ate && f < b.hitAt + 24 ? handProp(b.shot.prop) : undefined}
				/>
			) : null}
		</Stage3D>
	);
};

/** For tools/engine smoke checks only: the pure per-frame helpers behind the renderer. */
export const __engineTest = {heroAt, goatAt, camFor, rawCam, storyFrame, beatAt, frameSubject};
