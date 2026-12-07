/**
 * Money Mistakes — "Should You Split the Bill?". FICTIONAL 3D comedy Short (made-up characters only: you, Chewbert the
 * goat, a waiter, a chef, a banker; unbranded restaurant and bank). Clean: no swears. New format (6 Dec): calm everyday
 * question first, one notch crazier per beat, slower voice (tempo 1.2).
 * Timeline: samples/split-bill/timeline.json. Audio muxed by ffmpeg. "So…" loops into the first line.
 * Render: npx remotion render src/index.ts SplitBill out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {SplitBill3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/SplitBill3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/split-bill/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const SPLIT_BILL_FRAMES = TL.end;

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
/** One big bare number at the top: your share of the bill, then what you owe, then your wallet. */
const counter = (frame: number, shot: string, _cues: Record<string, number>): C | null => {
	const c = (text: string, label: string, color: string, changed = -99): C => ({text, label, color, changed});
	const up = (a: number, b: number, f0: number, f1: number) => fmt(a + (b - a) * Math.pow(Math.max(0, Math.min(1, (frame - f0) / Math.max(1, f1 - f0))), 2));
	switch (shot) {
		case 'hook':
			return c('$12', 'YOUR SALAD', YELLOW, frame >= at('hook', 'twelve') ? at('hook', 'twelve') : -99);
		case 'menu':
			return c('$12', 'YOUR SALAD', YELLOW);
		case 'split':
			return frame < at('split', 'split') ? c('$12', 'YOUR SALAD', YELLOW) : c('$40', 'YOUR HALF', YELLOW, at('split', 'split'));
		case 'table':
			return frame < at('table', 'legs') ? c('$40', 'YOUR HALF', YELLOW) : c('2 LEGS', 'YOUR HALF', YELLOW, at('table', 'legs'));
		case 'dessert':
			return frame < at('dessert', 'kitchen') ? c('2 LEGS', 'YOUR HALF', YELLOW) : c('½ KITCHEN', 'YOUR HALF', YELLOW, at('dessert', 'kitchen'));
		case 'restaurant': {
			const t0 = at('restaurant', 'two');
			const t1 = at('restaurant', 'dollars');
			if (frame < t0) return c('½ KITCHEN', 'YOUR HALF', YELLOW);
			return c(frame >= t1 ? '$200,000' : `$${up(40, 200_000, t0, t1)}`, 'YOUR HALF', RED, t1);
		}
		case 'loan':
			return frame < at('loan', 'yes') ? c('$200,000', 'YOUR HALF', RED) : c('$200,000', 'LOAN APPROVED', GREEN, at('loan', 'yes'));
		case 'bank':
			return frame < at('bank', 'bank') ? c('$200,000', 'LOAN APPROVED', GREEN) : c('½ BANK', 'YOU ALSO OWE', RED, at('bank', 'bank'));
		case 'owe':
			return c('$200K + ½ BANK + 2 LEGS', 'YOU OWE', RED, at('owe', 'legs'));
		case 'bill':
			return frame < at('bill', 'eats') ? c('$200K + ½ BANK + 2 LEGS', 'YOU OWE', RED) : c('$0', 'YOU OWE', GREEN, at('bill', 'eats'));
		case 'free':
		case 'wallet':
			return c('$0', 'YOU OWE', GREEN);
		case 'last':
			return frame < at('last', 'yes') ? c('$0', 'YOU OWE', GREEN) : c('NO WALLET', 'YOU', RED, at('last', 'yes'));
		case 'loop':
			return c('$12', 'YOUR SALAD', YELLOW);
		default:
			return null;
	}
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
					<SplitBill3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{shot === 'wallet' ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)'}} /> : null}
			<Counter frame={frame} shot={shot} cues={cues} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const SplitBill: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
