/**
 * CameraPlus: more camera moves on top of kit/CameraFX (same Cam type, pure functions of the frame).
 *
 *   chaseCam(posAt, headingAt, frame)   39. chase camera that lags behind a runner / car and swings wide on turns
 *   crashZoom(c, frame, at)             40. crash zoom onto a face (fast fov punch + push + overshoot)
 *   skyDive(subject, frame, at)         41. dive from the sky down to street level
 *   windowPush(outside, window, inside) 42. push through a window into a room
 *   shakeFor(c, frame, at, mass, speed) 43. shake scaled to how hard the hit was
 *   punchSlowmo(frame, at)               6. ramp into slow motion on the punchline and ramp out (time remap)
 *   loopFrame / loopCam                  8. seamless loop: last second lands on the first frame
 */
import {mix, type Cam} from './CameraFX';
import type {Vec3} from './materials';

const L = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const outExpo = (k: number) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const outBack = (k: number, s = 1.7) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);

/* 39 */
/**
 * Chase cam: sits `back` m behind and `up` m above where the subject WAS `lag` frames ago (so it trails and
 * catches up), looking a little ahead of where the subject is now. posAt/headingAt are your motion functions.
 */
export const chaseCam = (posAt: (f: number) => Vec3, headingAt: (f: number) => number, frame: number, o: {back?: number; up?: number; lag?: number; lead?: number; fov?: number; side?: number} = {}): Cam => {
	const {back = 4.5, up = 1.6, lag = 6, lead = 2, fov = 50, side = 0.6} = o;
	const p0 = posAt(frame - lag);
	const h0 = headingAt(frame - lag);
	const p = posAt(frame);
	const h = headingAt(frame);
	return {
		p: [p0[0] - Math.sin(h0) * back + Math.cos(h0) * side, p0[1] + up, p0[2] - Math.cos(h0) * back - Math.sin(h0) * side],
		t: [p[0] + Math.sin(h) * lead, p[1] + 1.0, p[2] + Math.cos(h) * lead],
		fov,
	};
};

/* 40 */
/** Crash zoom: in `dur` frames the fov punches to fov*ratio and the camera lunges `push` of the way in, with an overshoot. */
export const crashZoom = (c: Cam, frame: number, at: number, o: {ratio?: number; push?: number; dur?: number} = {}): Cam => {
	const {ratio = 0.5, push = 0.35, dur = 5} = o;
	if (frame < at) return c;
	const k = clamp((frame - at) / dur);
	const e = outBack(k, 2.2);
	const pk = push * e;
	return {p: [L(c.p[0], c.t[0], pk), L(c.p[1], c.t[1], pk), L(c.p[2], c.t[2], pk)], t: c.t, fov: L(c.fov, c.fov * ratio, outExpo(k))};
};

/* 41 */
/** Dive from ~height m straight above `subject` down to a street-level shot of it over `dur` frames (spirals 90°). */
export const skyDive = (subject: Vec3, frame: number, at: number, o: {height?: number; dur?: number; yaw?: number; dist?: number; fov?: number} = {}): Cam => {
	const {height = 60, dur = 36, yaw = 0.3, dist = 4, fov = 45} = o;
	const k = inOut(clamp((frame - at) / dur));
	const y = yaw + (1 - k) * 1.6;
	const d = L(1.5, dist, k);
	const h = L(height, 1.6, k);
	return {p: [subject[0] + Math.sin(y) * d, subject[1] + h, subject[2] + Math.cos(y) * d], t: [subject[0], subject[1] + L(0, 1.2, k), subject[2]], fov: L(fov * 1.2, fov, k)};
};

/* 42 */
/**
 * Push from an outside shot through a window into the room behind it. Pass the outside shot, the window centre
 * and the inside shot; k 0..1 (e.g. clamp((frame - at) / 40)). The middle third flies straight at the glass.
 */
export const windowPush = (outside: Cam, windowAt: Vec3, inside: Cam, k: number): Cam => {
	const e = inOut(clamp(k));
	const glass: Cam = {p: windowAt, t: [windowAt[0] + (inside.t[0] - windowAt[0]) * 0.5, inside.t[1], windowAt[2] + (inside.t[2] - windowAt[2]) * 0.5], fov: inside.fov};
	if (e < 0.5) return mix(outside, glass, e / 0.5);
	return mix(glass, inside, (e - 0.5) / 0.5);
};

/* 43 */
/** Impact shake sized by the hit: mass (kg-ish) x speed (m/s). A pigeon barely nudges, a car rattles the screen. */
export const shakeFor = (c: Cam, frame: number, at: number, mass: number, speed: number): Cam => {
	const energy = 0.5 * mass * speed * speed;
	const amp = Math.min(3, Math.log10(1 + energy) / 1.6);
	const dur = Math.round(L(6, 22, Math.min(1, amp / 3)));
	const t = frame - at;
	if (t < 0 || t > dur) return c;
	const e = Math.exp(-t / (dur / 3)) * amp * 0.12;
	return {...c, p: [c.p[0] + Math.sin(t * 2.9) * e, c.p[1] + Math.cos(t * 3.7) * e, c.p[2]], t: [c.t[0] + Math.sin(t * 2.3) * e * 1.5, c.t[1] + Math.cos(t * 3.1) * e, c.t[2]]};
};

/* 6 */
/**
 * Punchline slow motion with smooth ramps: scene time eases from 1x down to `rate` over `ramp` frames, holds for
 * `dur` frames, eases back. Returns the remapped scene frame (drive every animation with it, not the raw frame).
 * Also returns `k` 0..1 (how deep in slow-mo) for a sound duck or a blur.
 */
export const punchSlowmo = (frame: number, at: number, o: {dur?: number; rate?: number; ramp?: number} = {}): {t: number; k: number} => {
	const {dur = 30, rate = 0.25, ramp = 6} = o;
	// integrate speed(f) numerically: speed 1 → rate → 1
	const speed = (f: number) => {
		const u = f - at;
		if (u < 0 || u > dur + ramp * 2) return 1;
		if (u < ramp) return L(1, rate, inOut(u / ramp));
		if (u < ramp + dur) return rate;
		return L(rate, 1, inOut((u - ramp - dur) / ramp));
	};
	if (frame <= at) return {t: frame, k: 0};
	let t = at;
	const steps = Math.ceil((frame - at) * 4);
	const h = (frame - at) / steps;
	for (let i = 0; i < steps; i++) t += speed(at + (i + 0.5) * h) * h;
	return {t, k: (1 - speed(frame)) / (1 - rate)};
};

/* 8 */
/**
 * Seamless loop: over the last `blend` frames the scene time is pulled back toward the first frames so the final
 * frame matches frame 0 (viewers rewatch without noticing). Use with an action that starts mid-motion.
 */
export const loopFrame = (frame: number, total: number, blend = 12): number => {
	const start = total - blend;
	if (frame < start) return frame;
	const k = (frame - start) / blend;
	// slides from "now" to "a loop earlier": at the last frame the scene is one frame before frame 0
	return L(frame, frame - total, inOut(k));
};
/** Camera for a loop: blend the shot at the end back into the opening shot. */
export const loopCam = (camAt: (f: number) => Cam, frame: number, total: number, blend = 12): Cam => {
	const start = total - blend;
	if (frame < start) return camAt(frame);
	return mix(camAt(frame), camAt(frame - total), inOut((frame - start) / blend));
};
