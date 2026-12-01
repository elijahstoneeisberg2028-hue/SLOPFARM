import {Easing, interpolate, random} from 'remotion';
import type React from 'react';
import {ease} from './tokens';

export const easeOut = Easing.bezier(...ease.out);
export const easeInOut = Easing.bezier(...ease.inOut);
export const easeIn = Easing.bezier(...ease.in);

/** 0→1 progress of an animation starting at `delay` frames and lasting `dur` frames. */
export const prog = (frame: number, delay: number, dur: number, easing: (t: number) => number = easeOut) =>
	interpolate(frame, [delay, delay + Math.max(1, dur)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

/** Standard entrance: rise + fade + focus pull. */
export const rise = (frame: number, delay = 0, opts: {dist?: number; dur?: number; blur?: number} = {}): React.CSSProperties => {
	const {dist = 36, dur = 22, blur = 8} = opts;
	const p = prog(frame, delay, dur);
	return {
		opacity: p,
		transform: `translateY(${(1 - p) * dist}px)`,
		filter: blur ? `blur(${(1 - p) * blur}px)` : undefined,
	};
};

/** Horizontal slide-in. */
export const slideIn = (frame: number, delay = 0, dist = 60, dur = 22): React.CSSProperties => {
	const p = prog(frame, delay, dur);
	return {opacity: p, transform: `translateX(${(1 - p) * dist}px)`};
};

/** Scale pop with a slight overshoot — for stamps and impacts. */
export const stampIn = (frame: number, delay = 0, dur = 14): React.CSSProperties => {
	const p = interpolate(frame, [delay, delay + dur * 0.6, delay + dur], [0, 1.08, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: easeOut,
	});
	const o = prog(frame, delay, dur * 0.5);
	return {opacity: o, transform: `scale(${1.8 - 0.8 * p}) rotate(-6deg)`};
};

/** Typewriter: number of characters revealed. */
export const typed = (text: string, frame: number, delay = 0, cps = 28, fps = 30) =>
	text.slice(0, Math.max(0, Math.floor(((frame - delay) / fps) * cps)));

/** Deterministic jitter for organic movement. */
export const jitter = (seed: string, frame: number, amp = 1) =>
	(random(`${seed}-${Math.floor(frame / 2)}`) - 0.5) * 2 * amp;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
