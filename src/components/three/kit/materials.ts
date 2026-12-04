/**
 * Shared 3D look for the INTERESTING TRADES economic-animation kit.
 *
 * Style: "studio clay". Matte cream figures, dark slate/ink sets, polished gold money,
 * crimson only for loss and alarm (DESIGN_SYSTEM.md rules carry over: no green for "up").
 *
 * Conventions for every kit component:
 * - Units ≈ metres. A standing adult character is 1.8 tall. Origin at floor level, centred.
 * - Front faces +Z (towards the default camera). +Y is up.
 * - Components are pure functions of their props: no useFrame, no internal state, no randomness
 *   except remotion's seeded `random()`. Scenes drive motion from useCurrentFrame().
 * - Everything casts and receives shadows (`castShadow receiveShadow` on meshes).
 * - Use the shared materials below (memoised once per module) so colours stay on-palette.
 */
import * as THREE from 'three';
import {color, font} from '../../../design/tokens';

/** Non-metals take only a little of the studio reflections, so palette colours stay true; metals take all of it. */
const std = (c: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness: 0.75, metalness: 0, envMapIntensity: (opts.metalness ?? 0) > 0.5 ? 1 : 0.3, ...opts});

/** The palette, as ready-made materials. Do not mutate these; clone if you must change one. */
export const MAT = {
	clay: std('#E4D9C2', {roughness: 0.62}), // characters' skin/body
	clayDim: std('#CFC4AC', {roughness: 0.7}),
	ink: std(color.ink, {roughness: 0.4}),
	charcoal: std(color.charcoal, {roughness: 0.85}),
	slate: std(color.slate, {roughness: 0.6}),
	graphite: std(color.graphite, {roughness: 0.8}),
	floor: std('#141416', {roughness: 0.55, metalness: 0.15}),
	stone: std('#D8CDB4', {roughness: 0.9}), // building stone (cream, slightly darker than clay)
	stoneDark: std('#8F897D', {roughness: 0.9}),
	paper: std(color.paper, {roughness: 0.85}),
	paperShade: std(color.paperShade, {roughness: 0.85}),
	gold: std(color.gold, {metalness: 1, roughness: 0.28}),
	goldBright: std(color.goldBright, {metalness: 1, roughness: 0.18}),
	goldDeep: std(color.goldDeep, {metalness: 0.9, roughness: 0.4}),
	silver: std('#C9C6BF', {metalness: 1, roughness: 0.25}),
	crimson: std(color.crimson, {roughness: 0.5}),
	crimsonGlow: std(color.crimsonBright, {emissive: new THREE.Color(color.crimsonBright), emissiveIntensity: 1.4, roughness: 0.4}),
	goldGlow: std(color.goldBright, {emissive: new THREE.Color(color.goldBright), emissiveIntensity: 1.2, roughness: 0.4}),
	windowLit: std('#E8C77E', {emissive: new THREE.Color('#E0B866'), emissiveIntensity: 0.9, roughness: 0.3}),
	windowDark: std('#1A1C22', {metalness: 0.6, roughness: 0.2}),
	glass: std('#2A3038', {metalness: 0.8, roughness: 0.12}),
	leather: std('#3A2A1C', {roughness: 0.55}),
	canvasBag: std('#B8A27A', {roughness: 0.95}),
	steel: std('#55585F', {metalness: 0.9, roughness: 0.35}),
	wood: std('#5A3E26', {roughness: 0.8}),
} as const;

export type MatName = keyof typeof MAT;

/**
 * A text/symbol texture drawn with the brand fonts (they are loaded before any 3D scene mounts).
 * Cached by key. Use on planes or as `map` for banknote faces, signs, ticker screens.
 */
const texCache = new Map<string, THREE.CanvasTexture>();
export const labelTexture = (
	text: string,
	opts: {fg?: string; bg?: string; face?: 'serif' | 'sans' | 'mono'; weight?: number; w?: number; h?: number; size?: number; border?: string; italic?: boolean} = {},
): THREE.CanvasTexture => {
	const {fg = color.goldDeep, bg = 'transparent', face = 'serif', weight = 700, w = 256, h = 128, size = Math.round(h * 0.62), border, italic = false} = opts;
	const key = JSON.stringify([text, fg, bg, face, weight, w, h, size, border, italic]);
	const hit = texCache.get(key);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d')!;
	if (bg !== 'transparent') {
		g.fillStyle = bg;
		g.fillRect(0, 0, w, h);
	}
	if (border) {
		g.strokeStyle = border;
		g.lineWidth = Math.max(2, h * 0.05);
		g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
	}
	g.fillStyle = fg;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	const fam = face === 'serif' ? font.serif : face === 'mono' ? font.mono : font.sans;
	g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${fam}`;
	g.fillText(text, w / 2, h / 2 + size * 0.04);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	texCache.set(key, t);
	return t;
};

/** Banknote face texture: paper, guilloche frame, a currency symbol and a portrait-free oval. */
export const banknoteTexture = (symbol = '$', tint: string = color.goldDeep): THREE.CanvasTexture => {
	const key = `note:${symbol}:${tint}`;
	const hit = texCache.get(key);
	if (hit) return hit;
	const w = 512;
	const h = 232;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d')!;
	g.fillStyle = color.paper;
	g.fillRect(0, 0, w, h);
	g.strokeStyle = tint;
	g.lineWidth = 8;
	g.strokeRect(10, 10, w - 20, h - 20);
	g.lineWidth = 2;
	g.globalAlpha = 0.55;
	g.strokeRect(26, 26, w - 52, h - 52);
	for (let i = 0; i < 14; i++) {
		g.beginPath();
		g.ellipse(w / 2, h / 2, 60 + i * 3, 70 - i * 2.5, 0, 0, Math.PI * 2);
		g.stroke();
	}
	g.globalAlpha = 1;
	g.fillStyle = tint;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = `700 120px ${font.serif}`;
	g.fillText(symbol, w / 2, h / 2 + 6);
	g.font = `700 46px ${font.serif}`;
	g.fillText(symbol, 62, 58);
	g.fillText(symbol, w - 62, h - 54);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	texCache.set(key, t);
	return t;
};

/** Deterministic easing helpers for kit animations (inputs are 0..1). */
export const ease = {
	out: (t: number) => 1 - Math.pow(1 - clamp01(t), 3),
	inOut: (t: number) => {
		const x = clamp01(t);
		return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
	},
	in: (t: number) => Math.pow(clamp01(t), 3),
	/** Overshoot pop for things landing. */
	back: (t: number) => {
		const x = clamp01(t);
		const c1 = 1.70158;
		const c3 = c1 + 1;
		return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
	},
};
export function clamp01(v: number) {
	return Math.max(0, Math.min(1, v));
}
/** 0..1 progress of an animation starting at `start` frames lasting `dur` frames. */
export const span = (frame: number, start: number, dur: number) => clamp01((frame - start) / Math.max(1, dur));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export type Vec3 = [number, number, number];
/** Point on a parabolic arc from a to b peaking `lift` above the higher end; t in 0..1. */
export const arc = (a: Vec3, b: Vec3, lift: number, t: number): Vec3 => {
	const x = lerp(a[0], b[0], t);
	const z = lerp(a[2], b[2], t);
	const base = lerp(a[1], b[1], t);
	return [x, base + Math.sin(Math.PI * t) * lift, z];
};
