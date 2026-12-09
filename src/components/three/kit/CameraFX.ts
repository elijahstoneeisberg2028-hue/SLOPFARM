/**
 * Cinematic camera language for kit scenes. Every helper is a pure function of the frame (deterministic renders).
 * Typical use in a scene:
 *   const camAt = (f: number): Cam => {...};           // your shot list as a function of frame
 *   const c = handheld(camAt(frame), frame, 0.6);       // subtle life
 *   <Stage3D camera={toStage(c)} polish={{...POLISH, motion: cameraBlur(camAt, frame)}}>
 */
import type {Vec3} from './materials';

export type Cam = {p: Vec3; t: Vec3; fov: number};
const L = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const outExpo = (k: number) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
export const mix = (a: Cam, b: Cam, k: number): Cam => ({p: [L(a.p[0], b.p[0], k), L(a.p[1], b.p[1], k), L(a.p[2], b.p[2], k)], t: [L(a.t[0], b.t[0], k), L(a.t[1], b.t[1], k), L(a.t[2], b.t[2], k)], fov: L(a.fov, b.fov, k)});
export const toStage = (c: Cam) => ({position: c.p, target: c.t, fov: c.fov});

/** Smooth layered-sine wobble (handheld operator). amp 1 ≈ 4 cm / 0.4°. */
export const handheld = (c: Cam, frame: number, amp = 1, seed = 0): Cam => {
	const n = (a: number, b: number) => Math.sin(frame * a + seed * 1.7 + b) * 0.6 + Math.sin(frame * a * 2.3 + b * 3.1) * 0.4;
	const s = 0.04 * amp;
	return {p: [c.p[0] + n(0.07, 0) * s, c.p[1] + n(0.09, 1) * s, c.p[2] + n(0.05, 2) * s], t: [c.t[0] + n(0.06, 3) * s * 2, c.t[1] + n(0.08, 4) * s * 2, c.t[2]], fov: c.fov};
};

/** Impact shake: a hard jolt at `at` decaying over `dur` frames (use on crashes, slams). */
export const impact = (c: Cam, frame: number, at: number, amp = 1, dur = 12): Cam => {
	const t = frame - at;
	if (t < 0 || t > dur) return c;
	const e = Math.exp(-t / (dur / 3)) * amp * 0.12;
	return {...c, p: [c.p[0] + Math.sin(t * 2.9) * e, c.p[1] + Math.cos(t * 3.7) * e, c.p[2]], t: [c.t[0] + Math.sin(t * 2.3) * e * 1.5, c.t[1] + Math.cos(t * 3.1) * e, c.t[2]]};
};

/** Snap zoom: fov punches from c.fov to fov*ratio in `dur` frames (expo-out), holds. Pair with cameraBlur for a radial smear. */
export const snapZoom = (c: Cam, frame: number, at: number, ratio = 0.55, dur = 4): Cam => (frame < at ? c : {...c, fov: L(c.fov, c.fov * ratio, outExpo(clamp((frame - at) / dur)))});

/** Whip-pan from shot a to shot b over `dur` frames centred on `at` (fast in-out; cameraBlur gives the smear). */
export const whip = (a: Cam, b: Cam, frame: number, at: number, dur = 6): Cam => mix(a, b, inOut(clamp((frame - at + dur / 2) / dur)));

/** Dolly zoom (vertigo): the camera travels from d0 to d1 metres from the subject along its view line while the fov
 *  compensates so the subject stays the same size and the background warps. */
export const dollyZoom = (c: Cam, k: number, d1Ratio = 0.45): Cam => {
	const dx = c.p[0] - c.t[0];
	const dy = c.p[1] - c.t[1];
	const dz = c.p[2] - c.t[2];
	const d0 = Math.hypot(dx, dy, dz);
	const d = L(d0, d0 * d1Ratio, inOut(clamp(k)));
	const f = (2 * Math.atan((Math.tan((c.fov * Math.PI) / 360) * d0) / d) * 180) / Math.PI;
	const s = d / d0;
	return {p: [c.t[0] + dx * s, c.t[1] + dy * s, c.t[2] + dz * s], t: c.t, fov: f};
};

/** Slow motion: remaps the scene clock so `dur` frames after `at` play at `rate` (0.25 = 4x slower), then normal speed
 *  resumes (the scene ends up dur*(1-rate) frames "behind" — drive animations with this, not the raw frame). */
export const slowmo = (frame: number, at: number, dur: number, rate = 0.3): number => {
	if (frame < at) return frame;
	if (frame < at + dur) return at + (frame - at) * rate;
	return at + dur * rate + (frame - at - dur);
};

/** Follow-cam: sits at `offset` from a moving subject, looking slightly ahead of it. */
export const follow = (subject: Vec3, offset: Vec3, lead: Vec3 = [0, 0, 0], fov = 48): Cam => ({p: [subject[0] + offset[0], subject[1] + offset[1], subject[2] + offset[2]], t: [subject[0] + lead[0], subject[1] + lead[1], subject[2] + lead[2]], fov});

/** Screen-space motion blur for Stage3D polish.motion, estimated from how much the shot changes between frames.
 *  strength 1 = a realistic 180° shutter; caps the smear so cuts don't smear (cuts: big jumps -> no blur). */
export const cameraBlur = (camAt: (f: number) => Cam, frame: number, strength = 1, width = 1080, height = 1920): {dx: number; dy: number; zoom: number} => {
	const a = camAt(frame - 1);
	const b = camAt(frame);
	const dir = (c: Cam) => {
		const x = c.t[0] - c.p[0];
		const y = c.t[1] - c.p[1];
		const z = c.t[2] - c.p[2];
		return {yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z))};
	};
	const da = dir(a);
	const db = dir(b);
	let dyaw = db.yaw - da.yaw;
	if (dyaw > Math.PI) dyaw -= 2 * Math.PI;
	if (dyaw < -Math.PI) dyaw += 2 * Math.PI;
	const dpitch = db.pitch - da.pitch;
	const vf = (b.fov * Math.PI) / 180;
	const pxPerRad = height / 2 / Math.tan(vf / 2);
	let dx = -dyaw * pxPerRad * 0.5 * strength;
	let dy = dpitch * pxPerRad * 0.5 * strength;
	let zoom = ((a.fov - b.fov) / b.fov) * 0.25 * strength;
	const moved = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]);
	if (Math.hypot(dx, dy) > width * 0.35 || moved > 25) return {dx: 0, dy: 0, zoom: 0}; // hard cut
	const cap = 60;
	const m = Math.hypot(dx, dy);
	if (m > cap) {
		dx *= cap / m;
		dy *= cap / m;
	}
	zoom = Math.max(-0.05, Math.min(0.05, zoom));
	return {dx, dy, zoom};
};

/* ───────── opening moves (frame 0 is already moving: the first second is where viewers swipe) ───────── */
export type OpenerKind = 'push' | 'whip' | 'crash' | 'swoop' | 'orbit';
export type OpenerOpts = {yaw?: number; dist?: number; height?: number; look?: number; fov?: number; dur?: number};
/**
 * A ready-made opening camera move onto `subject` (feet position). Settles at the rest shot
 * (yaw/dist/height around the subject, looking at subject + look) after `dur` frames, then holds it.
 *  push  — fast push-in from 2.4x distance;  crash — starts tight on the face, crash-zooms out to reveal;
 *  whip  — starts looking 70° away, whips onto the subject;  swoop — drone dive from high above;
 *  orbit — sweeps 80° around the subject while settling.
 */
export const opener = (kind: OpenerKind, subject: Vec3, frame: number, o: OpenerOpts = {}): Cam => {
	const {yaw = 0, dist = 2.4, height = 0.4, look = 1.1, fov = 45, dur = 18} = o;
	const k = outExpo(clamp(frame / dur));
	const t: Vec3 = [subject[0], subject[1] + look, subject[2]];
	const at = (d: number, h: number, y = yaw, f = fov): Cam => ({p: [subject[0] + Math.sin(y) * d, subject[1] + look + h, subject[2] + Math.cos(y) * d], t, fov: f});
	switch (kind) {
		case 'push':
			return at(L(dist * 2.4, dist, k), L(height * 2 + 0.3, height, k), yaw, L(fov * 1.15, fov, k));
		case 'crash':
			return at(L(dist * 0.45, dist, k), L(height * 0.3, height, k), yaw, L(fov * 0.6, fov, k));
		case 'swoop': {
			const s = inOut(clamp(frame / dur));
			return at(L(dist * 9, dist, s), L(height + 14, height, s), L(yaw + 0.7, yaw, s), L(fov * 1.2, fov, s));
		}
		case 'orbit':
			return at(dist, height, yaw + (1 - k) * 1.4);
		case 'whip': {
			const c = at(dist, height);
			const w = inOut(clamp(frame / 7));
			const a = (1 - w) * 1.2;
			const dx = c.t[0] - c.p[0];
			const dz = c.t[2] - c.p[2];
			return {...c, t: [c.p[0] + dx * Math.cos(a) - dz * Math.sin(a), c.t[1], c.p[2] + dx * Math.sin(a) + dz * Math.cos(a)]};
		}
	}
};
