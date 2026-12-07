/**
 * Money Mistakes — "Should You Get a Credit Card?". FICTIONAL 3D comedy Short (made-up characters only: you and
 * Chewbert the goat; unbranded card, water park, cruise ship and bank). Clean: no swears. Calm question first, rule
 * engine (every chew = a purchase: beep + APPROVED stamp), domino chain, three-layer loop (words, picture, counter).
 * Timeline: samples/credit-card/timeline.json. Audio muxed by ffmpeg. "So…" loops into the first line.
 * Render: npx remotion render src/index.ts CreditCard out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {CreditCard3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/CreditCard3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/credit-card/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const CREDIT_CARD_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const at = (scene: string, word: string, nth = 0) => cueOf(TL, scene, word, nth) + 2;

const Captions: React.FC<{frame: number}> = ({frame}) => {
	const page = TL.pages.find((p) => frame >= p.start && frame < p.end);
	if (!page) return null;
	const pop = back((frame - page.start + 1) / 4);
	return (
		<div style={{position: 'absolute', left: 50, right: 50, top: 1090, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 28px', transform: `scale(${0.7 + 0.3 * pop})`, transformOrigin: 'center top'}}>
			{page.words.map((w, i) => (
				<span key={i} style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 122, lineHeight: 1.0, textTransform: 'uppercase', color: w.emphasis === 'crimson' ? RED : w.emphasis === 'gold' ? YELLOW : '#FFFFFF', ...outline(13)}}>
					{w.text.replace(/[.,!?:]+$/, '')}
				</span>
			))}
		</div>
	);
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const GREEN = '#3DDC84';
type C = {text: string; label: string; color: string; changed: number};
/** One big number at the top: what Chewbert has spent on your card, then what you owe, then $0 again (= frame 0). */
const counter = (frame: number, shot: string, _cues: Record<string, number>): C | null => {
	const c = (text: string, label: string, color: string, changed = -99): C => ({text, label, color, changed});
	const up = (a: number, b: number, f0: number, f1: number) => '$' + fmt(a + (b - a) * Math.pow(Math.max(0, Math.min(1, (frame - f0) / Math.max(1, f1 - f0))), 2));
	const S = 'YOU SPENT';
	switch (shot) {
		case 'hook':
			return c('$0', S, YELLOW);
		case 'rule':
			return frame < at('rule', 'dollars') ? c('$0', S, YELLOW) : c('$4', S, YELLOW, at('rule', 'dollars'));
		case 'pizza':
			return frame < at('pizza', 'pizza') ? c('$4', S, YELLOW) : c('$24', S, YELLOW, at('pizza', 'pizza'));
		case 'park': {
			const t0 = at('park', 'park');
			return frame < t0 ? c('$24', S, YELLOW) : c(frame >= t0 + 10 ? '$50,000,024' : up(24, 50_000_024, t0, t0 + 10), S, YELLOW, t0 + 10);
		}
		case 'hire':
			return c('$50,000,024', S, YELLOW);
		case 'night': {
			const steps = ['$50,000,024', '$90,000,024', '$300,000,024', '$640,000,024'];
			let i = 0;
			for (let n = 0; n < 3; n++) if (frame >= at('night', 'chew', n) + 4) i = n + 1;
			return c(steps[i]!, S, YELLOW, i ? at('night', 'chew', i - 1) + 4 : -99);
		}
		case 'ship':
			return frame < at('ship', 'cruise') ? c('$640,000,024', S, YELLOW) : c('$1,000,000,024', S, RED, at('ship', 'cruise'));
		case 'phone':
			return c('$1,000,000,024', S, RED);
		case 'bank':
			return frame < at('bank', 'bank') ? c('$1,000,000,024', S, RED) : c('$9,000,000,024', S, RED, at('bank', 'bank'));
		case 'owe':
			return frame < at('owe', 'goat') ? c('$9,000,000,024', 'YOU OWE THE BANK', RED) : c('$9,000,000,024', 'YOU OWE CHEWBERT', RED, at('owe', 'goat'));
		case 'bill':
			return frame < at('bill', 'interest') ? c('$9,000,000,024', 'YOU OWE CHEWBERT', RED) : c('$9,000,000,024', '+20% A YEAR', RED, at('bill', 'interest'));
		case 'eat':
			return frame < at('eat', 'approved') ? c('$9,000,000,024', '+20% A YEAR', RED) : c('$0', 'YOU OWE', GREEN, at('eat', 'approved'));
		case 'mail':
		case 'loop':
			return c('$0', S, YELLOW);
		default:
			return null;
	}
};

/** Card-terminal stamp on every purchase: pops in, holds, eases out (no flash). */
const BEEPS = (): number[] => [at('rule', 'dollars'), at('pizza', 'pizza'), at('park', 'park'), at('night', 'chew', 0) + 4, at('night', 'chew', 1) + 4, at('night', 'chew', 2) + 4, at('ship', 'ship'), at('bank', 'bank'), at('eat', 'approved')];
const Approved: React.FC<{frame: number}> = ({frame}) => {
	const start = BEEPS().filter((b) => frame >= b && frame < b + 16).pop();
	if (start === undefined) return null;
	const t = frame - start;
	const s = 0.6 + 0.4 * back((t + 1) / 5);
	const o = t < 12 ? 1 : 1 - (t - 12) / 4;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 420, display: 'flex', justifyContent: 'center', opacity: o}}>
			<div style={{transform: `rotate(-6deg) scale(${s})`, padding: '10px 34px', borderRadius: 18, background: GREEN, border: '8px solid #0B3D1A', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 92, letterSpacing: '0.04em', color: '#0B3D1A', boxShadow: '0 10px 0 rgba(0,0,0,0.55)'}}>APPROVED ✓</div>
		</div>
	);
};

const Counter: React.FC<{frame: number; shot: string; cues: Record<string, number>}> = ({frame, shot, cues}) => {
	const c = counter(frame, shot, cues);
	if (!c) return null;
	const kick = frame >= c.changed ? 1 + 0.25 * Math.max(0, 1 - (frame - c.changed) / 7) : 1;
	const size = c.text.length > 16 ? 78 : c.text.length > 10 ? 108 : 150;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${kick})`, transformOrigin: 'center top'}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: size, lineHeight: 1, color: c.color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', ...outline(12)}}>{c.text}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{c.label}</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
					<CreditCard3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{shot === 'night' && frame >= at('night', 'three') ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)'}} /> : null}
			<Counter frame={frame} shot={shot} cues={cues} />
			<Approved frame={frame} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const CreditCard: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
