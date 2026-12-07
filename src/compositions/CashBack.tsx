/**
 * Money Mistakes "Cash Back" (FICTIONAL 3D comedy). Frame 0 is mid-blast; the last frame is the same frame. Clean, no swears.
 * Timeline: samples/cash-back/timeline.json. Audio muxed by ffmpeg.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {CashBack3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/CashBack3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/cash-back/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const CASH_BACK_FRAMES = TL.end;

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
/** CASH BACK: $50 (yours, blasted at you), EVERYTHING when Chewbert asks, $0 once the bank calls it a deposit, $50 again by the loop. */
const counter = (frame: number, shot: string): C => {
	const c = (text: string, color: string, changed = -99): C => ({text, color, changed});
	switch (shot) {
		case 'ask': {
			const t0 = at('ask', 'Everything');
			return frame < t0 ? c('$50', YELLOW) : c('EVERYTHING', GREEN, t0);
		}
		case 'fires':
		case 'flies':
			return c('EVERYTHING', GREEN);
		case 'deposit': {
			const t0 = at('deposit', 'deposit');
			return frame < t0 ? c('EVERYTHING', GREEN) : c('$0', RED, t0);
		}
		case 'fact':
		case 'back':
			return c('$0', RED);
		case 'loop': {
			const t0 = at('loop', 'cash');
			return frame < t0 ? c('$0', RED) : c('$50', YELLOW, t0);
		}
		default:
			return c('$50', YELLOW);
	}
};

const Counter: React.FC<{frame: number; shot: string}> = ({frame, shot}) => {
	const c = counter(frame, shot);
	const kick = frame >= c.changed ? 1 + 0.25 * Math.max(0, 1 - (frame - c.changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: c.text.length > 6 ? 116 : 150, lineHeight: 1, height: 150, display: 'flex', alignItems: 'center', color: c.color, whiteSpace: 'nowrap', ...outline(12)}}>{c.text}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>CASH BACK</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<CashBack3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const CashBack: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
