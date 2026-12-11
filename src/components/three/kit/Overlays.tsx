/**
 * Overlays: comedy beats drawn over the 3D (HTML layers above <Stage3D>), plus in-world counters and gag helpers.
 *
 *   <FreezeLabel/>     47. freeze-frame flash with a stamped label ("THIS IS STEVE. STEVE HAS $4.")
 *   <MeanwhileCard/>   48. a "MEANWHILE…" card wipe between locations
 *   <Scoreboard/> <GrowingStack/>   46. counters that live in the world
 *   LOSER, loserBeat() 44. the running-gag recurring loser (same guy every episode, something always happens to him)
 *   payoff()           45. plant something in the background early, pay it off later (returns 0..1 states)
 *   <FlashWhite/>          a full-screen flash (lightning, camera flash, impact)
 */
import React from 'react';
import {font} from '../../../design/tokens';
import type {Vec3} from './materials';
import {TextPlane, pm} from './PhysicsPlus';
import {B} from './Rooms3D';
import {CoinStack} from './Money3D';
import type {CharacterProps, Expression} from './Characters3D';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const outBack = (k: number, s = 1.9) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
const outline = (w: number) => ({WebkitTextStroke: `${w}px #111`, paintOrder: 'stroke fill' as const});

/* 47 */
/**
 * Freeze-frame label. Pair with holdFrame()/a frozen scene clock from `at` to `at + dur`: the picture desaturates,
 * a white flash pops, and a tilted label stamps in. Put it after the <Stage3D> inside the composition.
 */
export const FreezeLabel: React.FC<{frame: number; at: number; dur?: number; text: string; sub?: string; color?: string; y?: number}> = ({frame, at, dur = 45, text, sub, color = '#F5C518', y = 0.62}) => {
	const u = frame - at;
	if (u < 0 || u > dur) return null;
	const flash = Math.max(0, 1 - u / 4);
	const stamp = outBack(clamp01(u / 7));
	const out = clamp01((u - dur + 5) / 5);
	return (
		<div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
			<div style={{position: 'absolute', inset: 0, backdropFilter: `grayscale(${0.85 * (1 - out)}) contrast(1.15)`}} />
			<div style={{position: 'absolute', inset: 0, background: `rgba(255,255,255,${flash * 0.85})`}} />
			<div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(-4deg) scale(${stamp * (1 - out)})`}}>
				<div style={{background: color, border: '7px solid #111', borderRadius: 18, padding: '14px 34px', boxShadow: '0 12px 0 #111', fontFamily: font.sans, fontWeight: 900, fontSize: 78, lineHeight: 1.05, color: '#111', textAlign: 'center', maxWidth: 940, textTransform: 'uppercase'}}>{text}</div>
				{sub ? <div style={{marginTop: 18, fontFamily: font.sans, fontWeight: 900, fontSize: 46, color: '#FFFFFF', ...outline(9)}}>{sub}</div> : null}
			</div>
		</div>
	);
};

/* 48 */
/** "MEANWHILE…" card: slams in over `wipe` frames, holds, slides away (the scene underneath can cut during the hold). */
export const MeanwhileCard: React.FC<{frame: number; at: number; dur?: number; text?: string; sub?: string; color?: string}> = ({frame, at, dur = 36, text = 'MEANWHILE…', sub, color = '#2F80ED'}) => {
	const u = frame - at;
	if (u < 0 || u > dur) return null;
	const inK = outBack(clamp01(u / 8), 1.4);
	const outK = clamp01((u - dur + 8) / 8);
	const x = (1 - inK) * -110 + outK * 110;
	return (
		<div style={{position: 'absolute', inset: 0, pointerEvents: 'none', transform: `translateX(${x}%)`}}>
			<div style={{position: 'absolute', inset: 0, background: color}} />
			<div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(-45deg, rgba(255,255,255,0.08) 0 40px, transparent 40px 80px)'}} />
			<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
				<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 130, color: '#FFFFFF', transform: 'rotate(-3deg)', ...outline(14)}}>{text}</div>
				{sub ? <div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 52, color: '#F5C518', ...outline(9)}}>{sub}</div> : null}
			</div>
		</div>
	);
};

/** Full-screen flash (0..1). */
export const FlashWhite: React.FC<{k: number; color?: string}> = ({k, color = '255,255,255'}) => (k > 0 ? <div style={{position: 'absolute', inset: 0, background: `rgba(${color},${clamp01(k)})`, pointerEvents: 'none'}} /> : null);

/* 46 */
/** A stadium-style scoreboard in the world: label + number that rolls to `value` (red when it drops). */
export const Scoreboard: React.FC<{p: Vec3; r?: Vec3; label: string; value: number; prev?: number; frame: number; changeAt?: number; prefix?: string; w?: number}> = ({p, r, label, value, prev, frame, changeAt = 0, prefix = '$', w = 2.6}) => {
	const k = clamp01((frame - changeAt) / 14);
	const from = prev ?? value;
	const v = Math.round(from + (value - from) * (1 - Math.pow(1 - k, 3)));
	const down = value < from && frame >= changeAt;
	const blink = frame >= changeAt && frame < changeAt + 20 && Math.floor(frame / 3) % 2 === 0;
	return (
		<group position={p} rotation={r}>
			<B p={[0, 0, -0.08]} s={[w + 0.2, 1.5, 0.15]} c="#15161A" />
			<TextPlane p={[0, 0.45, 0]} w={w} h={0.4} text={label} fg="#F5C518" />
			<TextPlane p={[0, -0.18, 0]} w={w} h={0.8} text={`${prefix}${v.toLocaleString('en-US')}`} fg={down ? '#FF4D4D' : '#3DFF8A'} glow={blink ? 2 : 1.2} />
		</group>
	);
};
/** A coin stack that visibly grows (or shrinks) with a value, with a floating total above it. */
export const GrowingStack: React.FC<{p: Vec3; value: number; max: number; frame: number; label?: string; stacks?: number}> = ({p, value, max, frame, label, stacks = 3}) => {
	const per = Math.max(0, Math.round((value / max) * 30));
	return (
		<group position={p}>
			{Array.from({length: stacks}, (_, i) => (
				<group key={i} position={[(i - (stacks - 1) / 2) * 0.13, 0, (i % 2) * 0.06]} scale={1.6}>
					<CoinStack count={Math.max(0, per - i * 3)} seed={i} />
				</group>
			))}
			<TextPlane p={[0, 0.25 + per * 0.012 + Math.sin(frame * 0.2) * 0.01, 0]} w={0.9} h={0.24} text={label ?? `$${Math.round(value).toLocaleString('en-US')}`} fg="#FFFFFF" bg="#111111" />
		</group>
	);
};

/* 44 */
/** Kevin, the recurring loser: same look every episode so viewers learn him. Spread into <Character {...LOSER}>. */
export const LOSER: Omit<CharacterProps, 'position' | 'facing' | 'pose'> = {outfit: 'generic', top: '#8FA36B', legs: '#6B5A45', hair: 'side', hairColor: '#7A5230', skin: '#E9BE9A'};
export type LoserGag = 'trip' | 'pigeon' | 'splash' | 'wrongbus' | 'dropcoffee';
/** Which bad thing happens to Kevin this episode (stable per episode id) and when, plus his face. */
export const loserBeat = (episode: string, frame: number, at: number): {gag: LoserGag; on: boolean; expression: Expression} => {
	const list: LoserGag[] = ['trip', 'pigeon', 'splash', 'wrongbus', 'dropcoffee'];
	let h = 0;
	for (const c of episode) h = (h * 31 + c.charCodeAt(0)) >>> 0;
	const gag = list[h % list.length]!;
	const on = frame >= at;
	return {gag, on, expression: on ? (frame - at < 20 ? 'shocked' : 'worried') : 'neutral'};
};

/* 45 */
/**
 * Background payoff timing: `plantAt` the thing appears (k.plant 0→1), `payAt` it pays off (k.pay 0→1), with an
 * optional `hint` pulse halfway so sharp-eyed viewers spot it. Drive whatever the gag is with these numbers.
 */
export const payoff = (frame: number, plantAt: number, payAt: number) => ({
	plant: clamp01((frame - plantAt) / 8),
	hint: frame > (plantAt + payAt) / 2 && frame < (plantAt + payAt) / 2 + 12 ? Math.sin(((frame - (plantAt + payAt) / 2) / 12) * Math.PI) : 0,
	pay: clamp01((frame - payAt) / 10),
	paid: frame >= payAt,
});
/** A little glowing ring to mark a planted object in a tutorial / showcase (not for real episodes). */
export const SpotRing: React.FC<{p: Vec3; k: number; r?: number}> = ({p, k, r = 0.6}) =>
	k > 0 ? (
		<mesh position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]} material={pm('#F5C518', 0.4, 0, {emissive: '#F5C518', emissiveIntensity: 1.5 * k, transparent: true, opacity: k})}>
			<ringGeometry args={[r * 0.85, r, 32]} />
		</mesh>
	) : null;
