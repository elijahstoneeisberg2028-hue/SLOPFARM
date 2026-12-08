/**
 * Money Mistakes — "The ATM That Doubles Your Money." FICTIONAL 3D comedy Short (made-up
 * characters only: you, Chewbert the goat). Clean. Timeline: samples/atmdouble/timeline.json.
 * Render: npx remotion render src/index.ts AtmDouble out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {AtmDouble3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/AtmDouble3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/atmdouble/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const ATMDOUBLE_FRAMES = TL.end;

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

/** YOUR MONEY: $5 (frame 0) -> $10 on "doubles" -> doubling ticker from "everything" -> $0 on "disappears" -> $5 (the other you) from the encounter on. */
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const endStart = TL.end - 1 - 6;
	let v = 5;
	let sub = '';
	let changed = -99;
	if (frame < endStart) {
		const e = at('hook', 'everything');
		if (shot === 'hook') {
			if (frame >= e) { v = 10 * Math.pow(2, Math.min(36, (frame - e) / 2)); changed = e; }
			else if (frame >= at('hook', 'doubles')) { v = 10; changed = at('hook', 'doubles'); }
		} else if (shot === 'chew') v = 10 * Math.pow(2, Math.min(40, (frame - e) / 2));
		else if (shot === 'inflation' || shot === 'button') { v = 10 * Math.pow(2, 40); if (frame >= at('inflation', 'million')) { sub = '= 0.9 SANDWICHES'; changed = shot === 'inflation' ? at('inflation', 'million') : -99; } }
		else if (shot === 'vanish') { if (frame >= at('vanish', 'disappears')) { v = 0; changed = at('vanish', 'disappears'); } else { v = 10 * Math.pow(2, 40); sub = '= 0.9 SANDWICHES'; } }
		else if (shot === 'encounter') { v = frame >= at('encounter', 'Five') ? 5 : 0; changed = at('encounter', 'Five'); }
	}
	const kick = frame >= changed ? 1 + 0.25 * Math.max(0, 1 - (frame - changed) / 7) : 1;
	const big = v > 1e9;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: big ? 96 : 140, lineHeight: 1, color: v === 0 ? RED : v > 10 ? '#3DDC84' : YELLOW, whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{sub || 'YOUR MONEY'}</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<AtmDouble3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const AtmDouble: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
