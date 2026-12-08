/**
 * Money Mistakes — "Your Piggy Bank Went Into Labor". FICTIONAL 3D comedy Short (made-up characters only: you,
 * Chewbert the goat, nurses). Clean. Premise first, birth burst on frame 0, compound-interest real line, pigs flood
 * the room until it pops, Chewbert's bill, loop: a new piggy goes into labor. Timeline: samples/atm-tip/timeline.json.
 * Render: npx remotion render src/index.ts PiggyBirth out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {AtmTip3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/AtmTip3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/atm-tip/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const ATM_TIP_FRAMES = TL.end;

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

/** YOUR CASH: $1B, TIP? flash, minus each fee, -$9 BILLION on the loan, $1B again by the loop. */
const value = (frame: number, shot: string): {n: string; color: string; changed: number} => {
	const G = '#3DDC84';
	switch (shot) {
		case 'couch': return frame >= at('couch', 'million') ? {n: '$999,000,000', color: G, changed: at('couch', 'million')} : {n: '$1,000,000,000', color: G, changed: -99};
		case 'doorbell': return frame >= at('doorbell', 'million') ? {n: '$997,000,000', color: G, changed: at('doorbell', 'million')} : {n: '$999,000,000', color: G, changed: -99};
		case 'fridge':
		case 'dog': return {n: '$997,000,000', color: G, changed: -99};
		case 'bed': return frame >= at('bed', 'extra') ? {n: '$992,000,000', color: G, changed: at('bed', 'extra')} : {n: '$997,000,000', color: G, changed: -99};
		case 'rent': return frame >= at('rent', 'nine') ? {n: '-$9 BILLION', color: '#FF3B3B', changed: at('rent', 'nine')} : {n: '$992,000,000', color: G, changed: -99};
		case 'no': return frame >= at('no', 'press') ? {n: '$1,000,000,000', color: G, changed: at('no', 'press')} : {n: 'TIP: $1B?', color: '#FFD400', changed: -99};
		default: return {n: '$1,000,000,000', color: G, changed: -99};
	}
};

const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const c = value(frame, shot);
	const kick = frame >= c.changed ? 1 + 0.25 * Math.max(0, 1 - (frame - c.changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 120, lineHeight: 1, color: c.color, whiteSpace: 'nowrap', ...outline(12)}}>{c.n}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR CASH</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<AtmTip3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const AtmTip: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
