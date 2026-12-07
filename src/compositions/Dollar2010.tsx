/**
 * Money Mistakes — "You Went Back to 2010 With One Dollar" (sequel to #3 Broke 2010). FICTIONAL 3D comedy Short (made-up
 * characters only: you, Chewbert the goat, a cafe boss). Clean: no swears. Premise statement first, domino chain, one
 * real line (2010 Bitcoin was mined on regular computers), three-layer loop (words, picture, counter): "This time,
 * alone." loops into "You went back to 2010 with one dollar. Chewbert followed you." A year tag (2010 / TODAY) under the
 * counter keeps the two time jumps clear. Timeline: samples/dollar-2010/timeline.json. Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts Dollar2010 out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Dollar2010_3D, shotAt, shotCues, yearAt, type Timeline} from '../components/three/scenes/Dollar2010_3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/dollar-2010/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const DOLLAR_2010_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const GREEN = '#3DDC84';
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

type C = {text: string; color: string; changed: number};
/** YOUR MONEY: $1 until Chewbert eats it, $0 through 2010 and today, $1 again when he lends you one (yellow by the loop). */
const counter = (frame: number, shot: string): C => {
	const c = (text: string, color: string, changed = -99): C => ({text, color, changed});
	switch (shot) {
		case 'eat': {
			const t0 = at('eat', 'dollar');
			return frame < t0 ? c('$1', YELLOW) : c('$0', RED, t0);
		}
		case 'lend': {
			const t0 = at('lend', 'dollar');
			return frame < t0 ? c('$0', RED) : c('$1', GREEN, t0);
		}
		case 'hook':
		case 'plan':
		case 'loop':
			return c('$1', YELLOW);
		default:
			return c('$0', RED);
	}
};

const Counter: React.FC<{frame: number; shot: string}> = ({frame, shot}) => {
	const c = counter(frame, shot);
	const kick = frame >= c.changed ? 1 + 0.25 * Math.max(0, 1 - (frame - c.changed) / 7) : 1;
	const year = yearAt(TL, frame);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 1, color: c.color, whiteSpace: 'nowrap', ...outline(12)}}>{c.text}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR MONEY</div>
			<div style={{marginTop: 14, padding: '4px 22px', borderRadius: 10, background: year === '2010' ? '#FF8A00' : '#1E90FF', fontFamily: font.sans, fontWeight: 900, fontSize: 40, letterSpacing: '0.1em', color: '#FFFFFF', boxShadow: '0 5px 0 #111', ...outline(4)}}>{year === '2010' ? 'YEAR: 2010' : 'TODAY'}</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Dollar2010_3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Dollar2010: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
