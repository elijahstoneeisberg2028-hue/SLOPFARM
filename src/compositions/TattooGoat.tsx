/**
 * Money Mistakes — "Your Bitcoin Password Is Tattooed on a Goat". FICTIONAL 3D comedy Short (made-up characters only:
 * you, Chewbert the goat, a tattoo artist, a goat catcher, a town of goats). Clean: no swears. Premise statement first,
 * domino chain, one real line (millions of Bitcoins are probably lost), three-layer loop (words, picture, counter).
 * Timeline: samples/tattoo-goat/timeline.json. Audio muxed by ffmpeg. "For the tattoo." loops into the first line.
 * Render: npx remotion render src/index.ts TattooGoat out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {TattooGoat3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/TattooGoat3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/tattoo-goat/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const TATTOO_GOAT_FRAMES = TL.end;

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
/** One big number at the top: your Bitcoin. Drains to $0 when the goats buy hay, comes back when Chewbert returns it. */
const counter = (frame: number, shot: string): C => {
	const c = (text: string, label: string, color: string, changed = -99): C => ({text, label, color, changed});
	const run = (a: number, b: number, f0: number, f1: number) => '$' + fmt(a + (b - a) * Math.pow(Math.max(0, Math.min(1, (frame - f0) / Math.max(1, f1 - f0))), 2));
	const S = 'YOUR BITCOIN';
	const FULL = '$40,000,000';
	switch (shot) {
		case 'login': {
			const t0 = at('login', 'hay');
			return frame < t0 ? c(FULL, S, YELLOW) : c(frame >= t0 + 12 ? '$0' : run(40_000_000, 0, t0, t0 + 12), S, RED, t0 + 12);
		}
		case 'fact':
			return c('$0', S, RED);
		case 'sell': {
			const t0 = at('sell', 'back');
			return frame < t0 ? c('$0', S, RED) : c(frame >= t0 + 10 ? FULL : run(0, 40_000_000, t0, t0 + 10), S, GREEN, t0 + 10);
		}
		default:
			return c(FULL, S, YELLOW);
	}
};

const Counter: React.FC<{frame: number; shot: string}> = ({frame, shot}) => {
	const c = counter(frame, shot);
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
				<TattooGoat3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const TattooGoat: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
