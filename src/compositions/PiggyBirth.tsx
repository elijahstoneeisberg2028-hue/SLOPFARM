/**
 * Money Mistakes — "Your Piggy Bank Went Into Labor". FICTIONAL 3D comedy Short (made-up characters only: you,
 * Chewbert the goat, nurses). Clean. Premise first, birth burst on frame 0, compound-interest real line, pigs flood
 * the room until it pops, Chewbert's bill, loop: a new piggy goes into labor. Timeline: samples/piggy/timeline.json.
 * Render: npx remotion render src/index.ts PiggyBirth out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {PiggyBirth3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/PiggyBirth3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/piggy/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const PIGGY_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const PINK = '#FF7FB0';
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

/** PIGGY BANKS: 2 at frame 0 (mid-birth), climbs with every birth, explodes to 9,000, 0 after the pop, 1 by the loop. */
const count = (frame: number, shot: string): {n: string; color: string; changed: number} => {
	const steps: Array<[number, string, string]> = [
		[0, '2', PINK],
		[at('hook', 'savings'), '3', PINK],
		[at('twins', 'twins'), '5', PINK],
		[at('twins', 'triplets'), '8', PINK],
	];
	if (shot === 'loop') return frame >= at('loop', 'labor') ? {n: '2', color: PINK, changed: at('loop', 'labor')} : {n: '1', color: PINK, changed: at('loop', 'piggy')};
	if (shot === 'bill') return {n: '0', color: RED, changed: -99};
	if (shot === 'boom') return frame >= at('boom', 'pops') ? {n: '0', color: RED, changed: at('boom', 'pops')} : {n: '9,000', color: YELLOW, changed: -99};
	if (shot === 'flood') {
		const t0 = at('flood', 'thousand');
		return frame >= t0 ? {n: '9,000', color: YELLOW, changed: t0} : {n: String(Math.round(200 + (frame - shotCues(TL).flood) * 37)), color: YELLOW, changed: -99};
	}
	if (shot === 'compound' || shot === 'fact') {
		const s = shotCues(TL).compound;
		return {n: String(Math.min(199, 8 + Math.floor(Math.pow(Math.max(0, frame - s) / 6, 1.6)))), color: PINK, changed: -99};
	}
	let cur = steps[0]!;
	for (const s of steps) if (frame >= s[0]) cur = s;
	return {n: cur[1], color: cur[2], changed: cur[0] || -99};
};

const Counter: React.FC<{frame: number; shot: string}> = ({frame, shot}) => {
	const c = count(frame, shot);
	const kick = frame >= c.changed ? 1 + 0.25 * Math.max(0, 1 - (frame - c.changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 1, color: c.color, whiteSpace: 'nowrap', ...outline(12)}}>{c.n}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>PIGGY BANKS</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<PiggyBirth3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const PiggyBirth: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
