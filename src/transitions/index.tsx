/**
 * Scene transitions. Each scene knows the transition it enters with and the
 * transition it leaves with; overlapping frames are rendered with the
 * incoming scene on top.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {TransitionType} from '../schema/episode';
import {color} from '../design/tokens';
import {easeIn, easeInOut, easeOut} from '../design/motion';

export interface TransitionState {
	style: React.CSSProperties;
	overlay?: React.ReactNode;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Style for a scene that is ENTERING, given progress 0→1. */
export function enterState(type: TransitionType, p: number): TransitionState {
	const e = easeInOut(clamp(p));
	switch (type) {
		case 'cut':
			return {style: {}};
		case 'fade':
			return {style: {opacity: e}};
		case 'dip':
			return {style: {opacity: clamp((p - 0.5) * 2)}};
		case 'slideUp':
			return {style: {transform: `translateY(${(1 - easeOut(p)) * 100}%)`}};
		case 'slideLeft':
			return {style: {transform: `translateX(${(1 - easeOut(p)) * 100}%)`}};
		case 'push':
			return {style: {transform: `translateY(${(1 - e) * 100}%)`}};
		case 'wipe':
			return {
				style: {clipPath: `inset(0 ${(1 - e) * 100}% 0 0)`},
				overlay: p < 1 ? <div style={{position: 'absolute', top: 0, bottom: 0, left: `${e * 100}%`, width: 4, background: color.gold, boxShadow: `0 0 30px ${color.gold}`}} /> : null,
			};
		case 'ledger': {
			const bands = 12;
			const polys: string[] = [];
			for (let i = 0; i < bands; i++) {
				const bp = clamp(p * 1.6 - (i / bands) * 0.6);
				const be = easeOut(bp);
				const y0 = (i / bands) * 100;
				const y1 = ((i + 1) / bands) * 100 + 0.05;
				const x1 = be * 100;
				polys.push(`0% ${y0}%, ${x1}% ${y0}%, ${x1}% ${y1}%, 0% ${y1}%`);
			}
			// Single polygon tracing every band (zig-zag keeps it valid).
			const pts: string[] = [];
			for (let i = 0; i < bands; i++) {
				const bp = clamp(p * 1.6 - (i / bands) * 0.6);
				const x = easeOut(bp) * 100;
				pts.push(`${x}% ${(i / bands) * 100}%`, `${x}% ${((i + 1) / bands) * 100}%`);
			}
			return {style: {clipPath: `polygon(0% 0%, ${pts.join(', ')}, 0% 100%)`}};
		}
		case 'iris': {
			const r = easeIn(clamp(p)) * 120;
			return {style: {clipPath: `circle(${r}% at 50% 45%)`}};
		}
		case 'flash':
			return {style: {opacity: p >= 0.5 ? 1 : 0}};
		case 'shutter':
			return {style: {opacity: p >= 0.5 ? 1 : 0}};
		default:
			return {style: {}};
	}
}

/** Style for a scene that is EXITING, given progress 0→1. */
export function exitState(type: TransitionType, p: number): TransitionState {
	const e = easeInOut(clamp(p));
	switch (type) {
		case 'dip':
			return {style: {opacity: clamp(1 - p * 2)}};
		case 'slideUp':
		case 'push':
			return {style: {transform: `translateY(${-e * 30}%)`, filter: `brightness(${1 - e * 0.6})`}};
		case 'slideLeft':
			return {style: {transform: `translateX(${-e * 30}%)`, filter: `brightness(${1 - e * 0.6})`}};
		case 'wipe':
		case 'ledger':
		case 'iris':
			return {style: {filter: `brightness(${1 - e * 0.5})`, transform: `scale(${1 + e * 0.04})`}};
		default:
			return {style: {}};
	}
}

/** Full-frame overlays that sit above both scenes (flash, shutter). */
export const TransitionOverlay: React.FC<{type: TransitionType; p: number}> = ({type, p}) => {
	if (p <= 0 || p >= 1) return null;
	if (type === 'flash') {
		const k = 1 - Math.abs(p - 0.5) * 2;
		return (
			<AbsoluteFill style={{pointerEvents: 'none'}}>
				<AbsoluteFill style={{background: color.crimsonBright, opacity: Math.pow(k, 1.5) * 0.55, mixBlendMode: 'screen'}} />
				<AbsoluteFill style={{background: color.cream, opacity: Math.pow(k, 4) * 0.8}} />
			</AbsoluteFill>
		);
	}
	if (type === 'shutter') {
		const k = 1 - Math.abs(p - 0.5) * 2;
		const h = easeInOut(k) * 50;
		return (
			<AbsoluteFill style={{pointerEvents: 'none'}}>
				<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: `${h}%`, background: color.ink, borderBottom: `2px solid ${color.gold}`}} />
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: `${h}%`, background: color.ink, borderTop: `2px solid ${color.gold}`}} />
			</AbsoluteFill>
		);
	}
	if (type === 'dip') {
		const k = 1 - Math.abs(p - 0.5) * 2;
		return <AbsoluteFill style={{background: color.ink, opacity: k, pointerEvents: 'none'}} />;
	}
	return null;
};

/** Which sound effect accompanies each transition. */
export const transitionSfx = (type: TransitionType) =>
	type === 'cut' ? null : type === 'flash' ? ('impact' as const) : type === 'shutter' ? ('stamp' as const) : type === 'fade' || type === 'dip' ? ('whooshSoft' as const) : ('whoosh' as const);
