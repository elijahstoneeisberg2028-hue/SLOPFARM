/**
 * RETENTION ENGINE renderer: plays any engine script (see src/engine/plan.ts) on the city kit with no new scene code.
 * Each line of the script is a beat: a set, a time of day, a camera move and an action that lands on the line's
 * hit word. The same hero and the same Chewbert as every episode.
 */
import React from 'react';
import {Stage3D} from '../kit/Stage3D';
import {Street, StreetLamp, roomStage, B, RoomSet, ROOMS, Car, type RoomKind} from '../kit/Rooms3D';
import {BankHall, Laundromat, Museum, WaterTower, GradientSky, SIGNS_2010} from '../kit/RoomsPlus';
import {PriceBoard} from '../kit/Retro3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {handheld, toStage, cameraBlur, opener, type Cam} from '../kit/CameraFX';
import {POLISH} from '../kit/Style3D';
import {CITY_STAGE, CITY_GOLDEN, CITY_NIGHT, City} from '../kit/City3D';
import type {Vec3} from '../kit/materials';
import {walkPath} from '../kit/Motion3D';
import {PiggySmash, CoinSpill, CoinPour, PaperFall, Confetti, CrashCar, pm} from '../kit/PhysicsPlus';
import {doubleTake, withHead, runPlus, floppyFall, DizzyStars, goatTrot, ChewbertActor, goatStill, idle, headbutt, CrowdSim, holdFrame, pushOut} from '../kit/MotionPlus';
import {Stadium, MassCrowd, JokeSign, areaSpots, STADIUM_HERO, type MassMode} from '../kit/Venues3D';
import {timeOfDay, TrashCan, Cone, Mailbox, Pigeons, hitFramesAlong, Rain, Snow, Suburb, Beach, Industrial} from '../kit/CityLife';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {chaseCam, crashZoom, skyDive, shakeFor, punchSlowmo, loopCam} from '../kit/CameraPlus';
import {CashPile} from '../kit/Money3D';
import {beatsOf, moneyAt, isRoom, type Beat, type EngineProps, type SetKind} from '../../../engine/plan';

const S = 0.14;
const ROOF = 24; // rooftop height on the skyline set
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const TOD = {day: 0, golden: 0.55, dusk: 0.7, night: 0.95} as const;
/** Bright daylight (owner's review: the sky still looked like dusk): a high white sun, a clear blue sky, a lighter grade. */
const DAY_LIGHT = {sky: '#8FCBF2', dim: 1, sun: {color: '#FFFAF0', position: [6, 14, 8] as Vec3, intensity: 2.9}, hemi: ['#E6F4FF', '#86B972', 1.15] as [string, string, number]};
const DAY_POLISH = {...POLISH, grade: 0.4};
/** A little richer colour than the default finish (owner's review: richer colour, softer light). Glow stays low. */
const ENGINE_POLISH = {...POLISH, grade: 0.55};

/** Where the hero stands on each set, which way is open for running, and where Chewbert comes from. */
const ANCHOR: Record<SetKind, {hero: Vec3; facing: number; run: Vec3; goatFrom: Vec3; yaw: number}> = {
	street: {hero: [-1.2, S, -4.4], facing: 0.25, run: [1, 0, 0], goatFrom: [5.5, S, -5.3], yaw: 0.35},
	suburb: {hero: [0, 0.12, 3.7], facing: 0.3, run: [1, 0, 0], goatFrom: [5, 0.12, 4.2], yaw: 0.3},
	beach: {hero: [-0.5, 0, 3], facing: 0.4, run: [1, 0, 0], goatFrom: [4.5, 0, 3.6], yaw: 0.4},
	industrial: {hero: [0, 0, -2], facing: 0.3, run: [1, 0, 0], goatFrom: [5, 0, -1.6], yaw: 0.3},
	// the big city: on the grass beside the highway, downtown towers behind
	city: {hero: [0, 0, 21], facing: 0.15, run: [1, 0, 0], goatFrom: [6, 0, 21.6], yaw: 0.3},
	// rooms: open at the front (+Z), so the camera stays in front with a small swing
	...roomAnchors(),
	bank: {hero: [0.4, 0, 0.6], facing: 0.15, run: [1, 0, 0], goatFrom: [2.9, 0, 1.6], yaw: 0.25},
	laundromat: {hero: [0.8, 0, 0.9], facing: 0.1, run: [1, 0, 0], goatFrom: [2.6, 0, 1.8], yaw: 0.25},
	museum: {hero: [0, 0, 0.3], facing: 0.1, run: [1, 0, 0], goatFrom: [3, 0, 1.4], yaw: 0.25},
	// giant scale: the shoreline with the open ocean behind, a giant water tower over the suburb, a rooftop over the city
	ocean: {hero: [0, 0, -1.5], facing: 0.2, run: [1, 0, 0], goatFrom: [5, 0, -1], yaw: 0.3},
	tower: {hero: [0, 0.12, 3.7], facing: 0.3, run: [1, 0, 0], goatFrom: [5, 0.12, 4.2], yaw: 0.3},
	skyline: {hero: [0, ROOF, 40], facing: 0.1, run: [1, 0, 0], goatFrom: [3.6, ROOF, 40.4], yaw: 0.3},
	// the stadium: in the middle of the near straight of the running track, the stands across the infield behind
	stadium: {hero: STADIUM_HERO, facing: 0.15, run: [1, 0, 0], goatFrom: [6, 0, STADIUM_HERO[2] + 0.6], yaw: 0.3},
};

/**
 * NO CLIPPING (owner's review): the furniture on each set as circles on the floor (centre, radius). The hero, Chewbert and
 * the crowd are pushed out of them every frame, so nobody walks through a sofa, a desk or a counter.
 */
const OBSTACLES: Partial<Record<SetKind, Array<[Vec3, number]>>> = {
	bedroom: [[[-1, 0, -1.4], 1.1], [[2.7, 0, -0.5], 0.6], [[2.55, 0, -2.1], 0.35]],
	kitchen: [[[-2.4, 0, -2.18], 0.55], [[-0.9, 0, -2.18], 0.55], [[0.6, 0, -2.18], 0.55], [[2.1, 0, -2.1], 0.55], [[0.25, 0, 0.7], 0.5], [[0.95, 0, 0.7], 0.5], [[0.1, 0, 0.1], 0.3], [[1.1, 0, 0.1], 0.3], [[0.1, 0, 1.3], 0.3], [[-2.6, 0, 1.4], 0.35]],
	living: [[[-1.5, 0, -1.95], 0.55], [[-0.6, 0, -1.95], 0.55], [[0.3, 0, -1.95], 0.55], [[-0.6, 0, -0.6], 0.5], [[2.55, 0, -2.15], 0.35]],
	office: [[[-1.3, 0, -1.5], 0.7], [[1.3, 0, -1.5], 0.7], [[-2.6, 0, -2.1], 0.35]],
	shop: [[[-1.6, 0, -2.6], 0.6], [[-0.2, 0, -2.6], 0.6], [[-1.6, 0, 0], 0.6], [[0.4, 0, 0], 0.6], [[2.4, 0, 1.4], 0.6], [[3, 0, -2.5], 0.35]],
	bank: [...[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => [[x, 0, -1.7], 0.5] as [Vec3, number]), [[2.7, 0, 0.8], 0.6], [[3.1, 0, -2], 0.35], [[-3, 0, 1.9], 0.35]],
	laundromat: [[[-0.8, 0, 0.3], 0.6], ...[-0.6, 0.4, 1.4].map((z) => [[-3.0, 0, z], 0.5] as [Vec3, number]), [[-3.3, 0, 1.6], 0.35], [[3, 0, 1.9], 0.35]],
	museum: [[[-2.2, 0, -1.4], 0.45], [[2.2, 0, -1.4], 0.45], [[2.6, 0, 1.0], 0.45], [[-1.1, 0, 1.3], 0.45], [[-0.1, 0, 1.3], 0.45], [[3.4, 0, 2.3], 0.35]],
	street: [[[-3, 0, -4.0], 0.35], [[3, 0, -4.0], 0.35], [[9, 0, -4.0], 0.35], [[1.3, 0, -3.8], 0.2], [[-1.5, 0, -5.6], 0.5], [[-6, 0, -3.8], 0.15], [[3, 0, -3.8], 0.15], [[9, 0, -3.8], 0.15]],
};
const HERO_R = 0.28;
const GOAT_R = 0.35;
/** A spot pushed clear of the set's furniture. */
const clear = (set: SetKind, p: Vec3, body: number): Vec3 => pushOut(p, OBSTACLES[set] ?? [], body);
/** Where a crowd of hundreds stands on each outdoor set (offset from the hero, area, head count): behind the hero, in view. */
const CROWD_ZONE: Partial<Record<SetKind, {at: Vec3; size: [number, number]; n: number}>> = {
	street: {at: [0, 0, -0.75], size: [28, 2.2], n: 150},
	city: {at: [0, 0, -2.4], size: [30, 2.6], n: 220},
	suburb: {at: [0, 0, -6], size: [22, 6], n: 300},
	tower: {at: [0, 0, -6], size: [22, 6], n: 300},
	beach: {at: [0, 0, -5], size: [22, 5], n: 300},
	ocean: {at: [0, 0, -5], size: [22, 5], n: 300},
	industrial: {at: [0, 0, -3], size: [20, 2.5], n: 160},
	skyline: {at: [0, 0, -2.6], size: [8.5, 3.4], n: 60},
};
const MASS: Record<string, MassMode> = {cheer: 'cheer', chant: 'chant', stare: 'stare', point: 'stare', turn: 'turn', run: 'run', flee: 'run', stroll: 'stroll', gather: 'cheer', dogpile: 'cheer'};
/** Room sets that are the kit's own rooms (Rooms3D), with their spot and facing. */
function roomAnchors() {
	const kinds: RoomKind[] = ['living', 'office', 'shop', 'bedroom', 'kitchen'];
	return Object.fromEntries(kinds.map((k) => [k, {hero: ROOMS[k].spot, facing: ROOMS[k].facing, run: [1, 0, 0] as Vec3, goatFrom: add(ROOMS[k].spot, [2.3, 0, 1.0]), yaw: 0.25}])) as Record<'living' | 'office' | 'shop' | 'bedroom' | 'kitchen', {hero: Vec3; facing: number; run: Vec3; goatFrom: Vec3; yaw: number}>;
}
/** The set a beat is drawn on: a chase or a car crash needs room to run, so in a room (or on the rooftop) it plays on
 * the street (or in the city) instead. */
const setOf = (b: Beat): SetKind => {
	const s = b.shot.set;
	const run = b.shot.act === 'chase' || b.shot.act === 'crash';
	if (run && isRoom(s)) return 'street';
	if (run && s === 'skyline') return 'city';
	return s;
};
/** Camera side for a beat (alternates line to line so cuts read as cuts). */
const camYaw = (b: Beat) => ANCHOR[setOf(b)].yaw * (b.index % 2 ? -1 : 1);
/** Where Chewbert stands next to the hero (pitch, eat, lounge on the cash). */
const besideOf = (set: SetKind) => add(ANCHOR[set].hero, [0.9, 0, 0.35]);
const PILE_H = 0.55;
const INDOOR = new Set<string>(['living', 'office', 'shop', 'bedroom', 'kitchen', 'bank', 'laundromat', 'museum']);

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

/** The hero's chase lane is 0.85 m behind Chewbert's (away from the camera), so when he catches up they run side by side. */
const laneOf = (a: (typeof ANCHOR)[SetKind]): Vec3 => [a.run[2] * 0.85, 0, -a.run[0] * 0.85];
const runPath = (a: (typeof ANCHOR)[SetKind]): Vec3[] => [a.hero, add(add(a.hero, a.run, 3), laneOf(a)), add(add(a.hero, a.run, 7), laneOf(a)), add(add(a.hero, a.run, 12), laneOf(a))];
const goatRun = (a: (typeof ANCHOR)[SetKind]): Vec3[] => [add(a.hero, a.run, 1.2), add(a.hero, a.run, 4), add(a.hero, a.run, 9), add(a.hero, a.run, 16)];
const clutterOf = (a: (typeof ANCHOR)[SetKind]): Vec3[] => [add(add(a.hero, a.run, 3.2), [0, 0, -0.1]), add(add(a.hero, a.run, 5.6), [0, 0, -0.2]), add(add(a.hero, a.run, 8.2), [0, 0, 0])];

const heroAt = (b: Beat, f: number, seed: number): Cast => {
	const c = heroRaw(b, f, seed);
	return c.down ? c : {...c, pos: clear(setOf(b), c.pos, HERO_R)};
};
const heroRaw = (b: Beat, f: number, seed: number): Cast => {
	const a = ANCHOR[setOf(b)];
	const id = idle(f, seed);
	const base: Cast = {pos: a.hero, facing: a.facing, pose: id.pose, expression: 'deadpan', squash: 0, dizzy: 0, down: false};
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
			return {...base, pos: w.position, facing: w.done ? a.facing : w.facing, pose: w.done ? id.pose : w.pose, expression: 'deadpan'};
		}
		case 'sad':
			return {...base, pose: POSES.worried, expression: 'worried'};
		case 'goat-pitch': {
			// Chewbert pitches to camera; the hero waits behind him, already tempted.
			const g = besideOf(setOf(b));
			return {...base, facing: Math.atan2(g[0] - a.hero[0], g[2] - a.hero[2]), pose: after ? POSES.holdMoney : id.pose, expression: after ? 'happy' : 'deadpan'};
		}
		case 'goat-rich': {
			// The hero turns, sees Chewbert lounging on the money, and is furious.
			const g = besideOf(setOf(b));
			const dt = doubleTake(f, b.hitAt - 6, 1);
			const face = Math.atan2(g[0] - a.hero[0], g[2] - a.hero[2]);
			const k = Math.min(1, Math.max(0, (f - b.start) / 10));
			return {...base, facing: a.facing + (face - a.facing) * k, pose: withHead(after ? POSES.panic : POSES.worried, dt.turn), expression: after ? 'angry' : 'worried', squash: dt.squash};
		}
		default:
			return {...base, expression: 'deadpan'};
	}
};

const goatAt = (b: Beat, f: number) => {
	const g = goatRaw(b, f);
	return g ? {...g, position: clear(setOf(b), g.position, GOAT_R)} : null;
};
const goatRaw = (b: Beat, f: number) => {
	const a = ANCHOR[setOf(b)];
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
/** Cams that frame their own way (no tight framing, no cut on the hit word). */
const OWN_FRAMING = new Set(['scare', 'skydive', 'chase', 'aerial', 'worm', 'crash', 'wide']);
/**
 * TIGHT FRAMING (owner's review): the hero fills about 60% of the frame height with the head in the top third.
 * Keeps the camera's direction (and its push-in) and moves it to the distance that gives that size.
 */
export const tighten = (c: Cam, hero: Vec3, height = 1.95): Cam => {
	const back = sub(c.p, c.t);
	const d = Math.hypot(back[0], back[1], back[2]) || 1;
	const dir: Vec3 = [back[0] / d, back[1] / d, back[2] / d];
	const th = Math.tan(((c.fov ?? 45) * Math.PI) / 360);
	const k = Math.max(0.85, Math.min(2.6, d / 3.4)); // keep the opener's push-in: further at the start, closer at the end
	const z = (height / (1.2 * th)) * k;
	const t = add(hero, [0, 0.54 * height, 0]); // head about halfway between the middle and the top edge (top third)
	return {...c, t, p: add(t, dir, z)};
};
/** CUT on the stressed word: a closer angle from the other side, held to the end of the line. */
const cutCam = (b: Beat, hero: Vec3): Cam => {
	const yaw = -camYaw(b) * 1.4;
	return {p: add(hero, [Math.sin(yaw) * 2.3, 1.55, Math.cos(yaw) * 2.3]), t: add(hero, [0, 1.4, 0]), fov: 42};
};
const camFor = (b: Beat, f: number, seed: number): Cam => {
	let c = rawCam(b, f, seed);
	if (NO_AUTOFRAME.has(b.shot.act) || b.shot.cam === 'scare' || b.shot.cam === 'skydive') return c;
	const h = heroAt(b, f, seed);
	const own = OWN_FRAMING.has(b.shot.cam ?? 'push');
	if (!own && !h.down) c = b.shot.cut && b.hitAt > b.start && f >= b.hitAt ? cutCam(b, h.pos) : tighten(c, h.pos);
	// head clear of the top 12%; feet may sit low in the frame (behind YouTube's buttons) but never off it
	return frameSubject(c, [h.pos, add(h.pos, [0, h.down ? 0.5 : 1.95, 0])], {top: 0.12, bottom: 0.06, side: 0.9});
};

/**
 * SLOW DRIFT (owner, 11 Dec 2026: "a ton of flickering"). The kit's push and orbit openers start far away (2.4x the
 * distance, often outside the room) and rush in over a few frames with motion blur, which flickered on almost every
 * line. Lines now open already framed and drift in 8 % (and swing at most `swing` radians) over the whole line.
 */
const drift = (subject: Vec3, lf: number, o: {yaw: number; dist: number; height: number; dur: number; swing?: number; look?: number; fov?: number}): Cam => {
	const u = Math.min(1, Math.max(0, lf / Math.max(1, o.dur * 2)));
	const k = u * u * (3 - 2 * u);
	const d = o.dist * (1.08 - 0.08 * k);
	const y = o.yaw + (o.swing ?? 0) * (1 - k);
	const look = o.look ?? 1.1;
	return {p: [subject[0] + Math.sin(y) * d, subject[1] + look + o.height, subject[2] + Math.cos(y) * d], t: [subject[0], subject[1] + look, subject[2]], fov: o.fov ?? 45};
};

const rawCam = (b: Beat, f: number, seed: number): Cam => {
	const a = ANCHOR[setOf(b)];
	const lf = f - b.start;
	const yaw = a.yaw * (b.index % 2 ? -1 : 1);
	const subject = b.shot.act === 'chase' ? heroAt(b, f, seed).pos : a.hero;
	if (b.shot.act === 'goat-pitch') {
		// Close on Chewbert's face, slow push in: he is talking to the viewer.
		const g = besideOf(setOf(b));
		const d = 2.1 - Math.min(0.5, lf * 0.006);
		return {p: add(g, [Math.sin(yaw) * d, 0.62, Math.cos(yaw) * d]), t: add(g, [0, 0.5, 0]), fov: 42};
	}
	if (b.shot.act === 'goat-rich') {
		// Crash zoom onto Chewbert on the pile, the hero in the foreground of the frame.
		const g = add(besideOf(setOf(b)), [0, PILE_H, 0]);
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
			return drift(subject, lf, {yaw, dist: 3.6, height: 0.4, dur: Math.max(20, b.end - b.start), swing: 0.3});
		case 'whip':
			return b.twist ? opener('whip', subject, lf, {yaw, dist: 3.2, height: 0.3, dur: 14}) : drift(subject, lf, {yaw, dist: 3.2, height: 0.3, dur: 22, swing: 0.25}); // whip only on the one big beat
		case 'worm':
			// worm's-eye: from the ground, looking up past the hero at the sky (makes things look huge)
			return {p: add(subject, [Math.sin(yaw) * (2.4 - lf * 0.004), 0.14, Math.cos(yaw) * (2.4 - lf * 0.004)]), t: add(subject, [0, 2.3, 0]), fov: 62};
		case 'aerial': {
			// high above, looking down on the hero and the whole set, sinking slowly
			const h = Math.max(7, 15 - lf * 0.05);
			return {p: add(subject, [Math.sin(yaw) * 7, h, Math.cos(yaw) * 7]), t: add(subject, [0, 0.6, 0]), fov: 46};
		}
		case 'scare': {
			// Jump-scare close-up: a calm medium shot, then a snap to the hero's face on the hit word.
			if (f < b.hitAt) return drift(subject, lf, {yaw, dist: 3.6, height: 0.35, dur: 22});
			const k = Math.min(1, (f - b.hitAt) / 2);
			const d = 3.6 - 2.6 * k;
			return {p: add(subject, [Math.sin(yaw) * d, 1.55, Math.cos(yaw) * d]), t: add(subject, [0, 1.6, 0]), fov: 45 + 15 * k};
		}
		default:
			return drift(subject, lf, {yaw, dist: 3.4, height: 0.35, dur: 22});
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

type Time = keyof typeof TOD;
const OUTDOOR_SKY = new Set<SetKind>(['street', 'suburb', 'beach', 'industrial', 'ocean', 'tower', 'stadium']);

const SetPiece: React.FC<{set: SetKind; frame: number; mood: 'day' | 'evening' | 'night'; lamps: number; time: Time; era?: '2010'; full?: boolean; crowd?: MassMode; crowdAt?: number; focus?: Vec3}> = ({set, frame, mood, lamps, time, era, full, crowd, crowdAt, focus}) => {
	// gradient skies: a clear blue day, golden hour and dusk (the city draws its own sky)
	const sky = OUTDOOR_SKY.has(set) && time !== 'night' ? <GradientSky time={time} radius={250} /> : null;
	const city = <City frame={frame} night={time === 'night'} golden={time === 'golden' || time === 'dusk'} />;
	switch (set) {
		case 'suburb':
			return <>{sky}<Suburb frame={frame} lights={lamps} /></>;
		case 'beach':
		case 'ocean':
			return <>{sky}<Beach frame={frame} /></>;
		case 'industrial':
			return <>{sky}<Industrial frame={frame} /></>;
		case 'tower':
			return (
				<>
					{sky}
					<Suburb frame={frame} lights={lamps} />
					<WaterTower p={[-6, 0, -18]} label={era === '2010' ? 'EST. 2010' : 'TOWN'} fill={full ? 1 : 0} frame={frame} />
				</>
			);
		case 'stadium':
			return <>{sky}<Stadium frame={frame} crowd={crowd ?? 'idle'} crowdAt={crowdAt} focus={focus} /></>;
		case 'city':
			return city;
		case 'skyline':
			// a rooftop high over the city: the hero stands on it, the whole city below
			return (
				<>
					{city}
					<group position={[0, 0, 40]}>
						<B p={[0, ROOF / 2, 0]} s={[10, ROOF, 10]} c="#8F96A3" />
						<B p={[0, ROOF + 0.05, 0]} s={[10.2, 0.1, 10.2]} c="#6E747E" />
						{[-1, 1].map((x) => <B key={x} p={[x * 5, ROOF + 0.5, 0]} s={[0.2, 1, 10]} c="#A3AAB5" />)}
						<B p={[0, ROOF + 0.5, -5]} s={[10, 1, 0.2]} c="#A3AAB5" />
						<B p={[-3, ROOF + 0.6, -3]} s={[1.6, 1.1, 1.2]} c="#C9CDD2" />
						<B p={[3.2, ROOF + 0.45, -2.6]} s={[1.2, 0.8, 1.2]} c="#B8BEC6" />
					</group>
				</>
			);
		case 'living':
		case 'office':
		case 'shop':
		case 'bedroom':
		case 'kitchen':
			return <RoomSet kind={set} mood={mood} frame={frame} />;
		case 'bank':
			return <BankHall mood={mood} frame={frame} vaultOpen={full ? 1 : 0} />;
		case 'laundromat':
			return <Laundromat mood={mood} frame={frame} />;
		case 'museum':
			return <Museum mood={mood} frame={frame} />;
		default:
			return (
				<>
					{sky}
					<Street mood={mood} clear signs={era === '2010' ? SIGNS_2010 : undefined} />
					{[-6, 3, 9].map((x) => <StreetLamp key={x} p={[x, S, -3.8]} on={lamps} />)}
					{era === '2010' ? (
						<>
							{/* the 2010 series: Bitcoin at 8 cents on a board, older boxy cars parked at the kerb */}
							<group position={[3.4, S, -5.3]} rotation={[0, -0.2, 0]}>
								<PriceBoard lines={['BITCOIN', '8¢']} />
							</group>
							<Car p={[-8.5, 0, -2.3]} c="#8C8F94" />
							<Car p={[8.5, 0, -2.3]} c="#7A2E35" />
						</>
					) : null}
				</>
			);
	}
};

const stageFor = (b: Beat) => {
	const set = setOf(b);
	const tod = timeOfDay(TOD[b.shot.time]);
	const day = b.shot.time === 'day';
	if (set === 'street') return {stage: {...roomStage('street', tod.mood), ...(day ? DAY_LIGHT : tod.stage), polish: day ? DAY_POLISH : ENGINE_POLISH}, tod};
	if (isRoom(set)) {
		const kind: RoomKind = set === 'bank' || set === 'laundromat' || set === 'museum' ? 'office' : (set as RoomKind);
		return {stage: {...roomStage(kind, tod.mood), polish: ENGINE_POLISH}, tod};
	}
	if (set === 'city' || set === 'skyline') {
		const base = b.shot.time === 'night' ? CITY_NIGHT : b.shot.time === 'day' ? CITY_STAGE : CITY_GOLDEN;
		return {stage: {...base, ...(day ? {sun: DAY_LIGHT.sun, hemi: DAY_LIGHT.hemi} : {}), polish: day ? DAY_POLISH : ENGINE_POLISH}, tod};
	}
	if (set === 'stadium') return {stage: {...CITY_STAGE, fogNear: 140, fogFar: 700, ...(day ? DAY_LIGHT : tod.stage), polish: day ? DAY_POLISH : ENGINE_POLISH}, tod};
	return {stage: {...CITY_STAGE, fogNear: 60, fogFar: 400, ...(day ? DAY_LIGHT : tod.stage), polish: day ? DAY_POLISH : ENGINE_POLISH}, tod};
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
	const a = ANCHOR[setOf(b)];
	const k = b.index / Math.max(1, last); // 0 -> 1 as the reveal gets closer
	if (isRoom(setOf(b))) return clear(setOf(b), add(a.hero, [-2.2 + 1.0 * k, 0, -1.5 + 0.7 * k]), GOAT_R); // inside the room, by the back wall
	return clear(setOf(b), add(a.hero, [-a.run[0] * (8 - 5.5 * k) + 1.4, 0, -2.2 + 1.4 * k]), GOAT_R);
};
const pileAt = (s: EngineProps['script'], beats: Beat[], frame: number): number => {
	if (!s.look?.moneyPile) return 0;
	const max = Math.max(0, ...beats.map((x) => x.shot.money ?? 0));
	const v = moneyAt(beats, frame);
	return max > 0 && v !== null ? Math.max(0, Math.min(1, v / max)) : 0;
};

/**
 * QUICK CUT on every change of place (owner's review): the first 6 frames of a line on a new set start 22% closer and
 * snap back out, so the change reads as a hard cut with a punch (the mix plays a swish on the same frame).
 */
export const PUNCH_FRAMES = 6;
const punchIn = (beats: Beat[], b: Beat, x: number, c: Cam): Cam => {
	// Off (owner, 11 Dec 2026: "a ton of flickering"): the 6-frame zoom showed the empty space outside the set and
	// read as a flash on every cut. A change of place is now a plain hard cut, like the reference channel.
	if (PUNCH_FRAMES <= 6) return c;
	const prev = beats[b.index - 1];
	if (!prev || setOf(prev) === setOf(b)) return c;
	const u = x - b.start;
	if (u < 0 || u >= PUNCH_FRAMES) return c;
	const k = 0.22 * Math.pow(1 - u / PUNCH_FRAMES, 2);
	return {...c, p: add(c.p, sub(c.t, c.p), k)};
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
		const shaken = h ? shakeFor(c, xx, h.hitAt, 40, 5) : sc ? shakeFor(c, xx, sc.hitAt, 30, 4) : c;
		return punchIn(beats, b, xx, shaken);
	};
	const b = beatAt(beats, frame);
	const f = storyFrame(b, frame);
	const c = handheld(loopCam(camAt, frame, total, 10), frame, 0.4, 2);
	// no motion blur on the first 8 frames: frame 0 is the first impression and must be sharp
	const {stage, tod} = stageFor(b);
	const a = ANCHOR[setOf(b)];
	const h = heroAt(b, f, seed);
	const g = goatAt(b, f);
	const ate = b.shot.act === 'goat-eats' && f >= b.hitAt;
	const prop = ate ? 'none' : b.shot.prop;
	const near = add(a.hero, [0.75, 0, 0.45]);
	const clutter = clutterOf(a);
	const knocks = b.shot.act === 'chase' ? hitFramesAlong(goatRun(a), b.start, 3.4, clutter) : [];
	const creep = creepAt(script, beats, b, g !== null);
	const pile = pileAt(script, beats, frame);
	const set = setOf(b);
	const room = isRoom(set);
	// close-ups get a soft background (depth of field focused on the hero's face)
	const head = add(h.pos, [0, 1.5, 0]);
	const camDist = Math.hypot(c.p[0] - head[0], c.p[1] - head[1], c.p[2] - head[2]);
	const blur = camDist < 3.4 ? Math.min(0.6, (3.4 - camDist) * 0.45 + 0.2) : 0;
	// money on screen from frame 0 in both openers: a stack of cash beside whoever is talking in the first line
	const firstMoney = b.index === 0 && b.shot.act !== 'goat-rich' && pile === 0;
	const firstSpot = b.shot.act === 'goat-pitch' ? add(besideOf(set), [-0.45, 0, 0.4]) : add(h.pos, [0.42, 0, 0.5]);
	const full = ['pour', 'rain', 'spill', 'cheer', 'goat-rich'].includes(b.shot.act ?? '') && f >= b.hitAt;
	// crowds keep clear of the hero, Chewbert and the furniture (a dogpile lands on its focus on purpose)
	const crowdAvoid: Array<[Vec3, number]> = [[h.pos, 0.75], ...(g ? [[g.position, 0.7] as [Vec3, number]] : []), ...(OBSTACLES[set] ?? [])];
	const zone = CROWD_ZONE[set];
	const massSpots = React.useMemo(() => (zone ? areaSpots(add(a.hero, zone.at), zone.size, zone.n, Math.PI, `mass${set}`, [[a.hero, 2.2], [besideOf(set), 1.2], ...(OBSTACLES[set] ?? [])]) : []), [zone, set, a.hero]);
	return (
		<Stage3D width={1080} height={1920} {...stage} camera={toStage(c)} focus={blur > 0 ? camDist : undefined} polish={{...POLISH, ...((stage as {polish?: object}).polish ?? {}), motion: frame < 8 ? undefined : cameraBlur(camAt, frame), ...(blur > 0 ? {blur} : {})}} lowPoly avoid clearView>
			<SetPiece set={set} frame={f} mood={tod.mood} lamps={tod.lamps} time={b.shot.time} era={script.era} full={full} crowd={b.shot.crowd ? MASS[b.shot.crowd] ?? 'cheer' : 'idle'} crowdAt={b.shot.crowd ? b.hitAt : 0} focus={a.hero} />
			{zone && b.shot.bigCrowd ? <MassCrowd spots={massSpots} frame={f} mode={b.shot.crowd ? MASS[b.shot.crowd] ?? 'idle' : 'idle'} at={b.hitAt} focus={a.hero} seed={`mass${set}`} runDir={a.run} /> : null}
			{b.shot.sign ? <JokeSign text={b.shot.sign} p={clear(set, add(a.hero, [-1.25, 0, -0.55]), 0.4)} yaw={camYaw(b) * 0.7} frame={f} at={b.hitAt} /> : null}
			{b.shot.weather === 'rain' ? <Rain center={add(a.hero, [0, 0, -2])} frame={f} /> : null}
			{b.shot.weather === 'snow' ? <Snow center={add(a.hero, [0, 0, -2])} frame={f} /> : null}
			{b.shot.crowd ? <CrowdSim n={room ? 5 : 7} center={add(a.hero, room ? [0.6, 0, -1.1] : [1.5, 0, -1.4])} area={room ? [4, 0.8] : [12, 1.2]} frame={f} events={[{at: 0, mode: 'stroll'}, {at: b.hitAt, mode: b.shot.crowd, focus: b.shot.crowd === 'dogpile' && g ? g.position : a.hero}]} seed={`${b.id}`} avoid={crowdAvoid} runDir={a.run} /> : null}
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
				<group position={besideOf(setOf(b))} scale={[1.3, PILE_H / 0.9, 1.3]} userData={{keepInView: true}}>
					<CashPile level={1} seed={7} showEmpty={false} />
				</group>
			) : null}
			{b.shot.act === 'goat-rich' && script.scoreboard ? (() => {
				// The scoreboard stands behind Chewbert and the hero, facing the reveal camera; the goat's number ticks up early in the shot, while it is still wide (the crash zoom crops it later).
				const g = add(besideOf(b.shot.set), [0, PILE_H, 0]);
				const mid = add(a.hero, g, 1).map((v) => v / 2) as Vec3;
				const yaw = camYaw(b);
				// Indoors the back wall is close, so the board stands nearer and smaller (it vanished behind the bedroom wall).
				const inside = INDOOR.has(b.shot.set);
				const back = inside ? 1.6 : 3.4, side = inside ? 0.55 : 0.8, sc = inside ? 0.5 : 0.8;
				return (
					<group position={[mid[0] - Math.sin(yaw) * back + Math.cos(yaw) * side, a.hero[1] - (inside ? 0.35 : 0.75), mid[2] - Math.cos(yaw) * back - Math.sin(yaw) * side]} rotation={[0, yaw, 0]} scale={sc}>
						<Scoreboard3D goat={script.scoreboard.goat} you={script.scoreboard.you ?? 0} lit={Math.max(0, Math.min(1, (f - b.start - 14) / 10))} />
					</group>
				);
			})() : null}
			{b.shot.act === 'crash' ? <CrashCar from={add(a.hero, [-14, 0, 1.8])} to={add(a.hero, [1.6, 0, 1.2])} frame={f} at={b.hitAt} drive={30} /> : null}
			{creep ? <ChewbertActor m={goatStill(creep, Math.atan2(a.hero[0] - creep[0], a.hero[2] - creep[2]))} frame={f} face="smug" chewing /> : null}
			{firstMoney ? (
				<group position={firstSpot} scale={[0.5, 0.45, 0.5]} userData={{keepInView: true}}>
					<CashPile level={1} seed={11} showEmpty={false} />
				</group>
			) : null}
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
					face={ate ? 'chew' : b.shot.act === 'chase' || b.shot.act === 'goat-pitch' || b.shot.act === 'goat-rich' ? 'smug' : 'deadpan'}
					chewing={ate || b.shot.act === 'goat-pitch' || b.shot.act === 'goat-rich'}
					mouth={ate && f < b.hitAt + 24 ? handProp(b.shot.prop) : undefined}
				/>
			) : null}
		</Stage3D>
	);
};

/** For tools/engine smoke checks only: the pure per-frame helpers behind the renderer. */
export const __engineTest = {heroAt, goatAt, camFor, rawCam, storyFrame, beatAt, frameSubject, punchIn, setOf, OBSTACLES, HERO_R, GOAT_R};
