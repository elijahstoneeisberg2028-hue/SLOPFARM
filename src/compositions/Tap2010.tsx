/**
 * Money Mistakes — "You Went Back to 2010 to Buy Bitcoin. You Forgot 2010 Money." FICTIONAL 3D comedy Short (made-up
 * characters only: you, a cashier, an officer, Chewbert the goat). Clean. Timeline: samples/tap-2010/timeline.json.
 * Render: npx remotion render src/index.ts Tap2010 out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Tap2010_3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Tap2010_3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/tap-2010/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const TAP_2010_FRAMES = TL.end;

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

/** YOUR BITCOIN: 0 all the way; $12,000,000 (in goat) flashes on "twelve million"; back to 0 for the loop. */
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const hit = at('today', 'million') - 6;
	const rich = shot === 'today' && frame >= hit;
	const kick = rich ? 1 + 0.25 * Math.max(0, 1 - (frame - hit) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: rich ? 120 : 140, lineHeight: 1, color: rich ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{rich ? '$12,000,000' : '$0'}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{rich ? 'IN GOAT' : 'YOUR BITCOIN'}</div>
			<div style={{marginTop: 14, padding: '4px 22px', borderRadius: 10, background: '#FF8A00', fontFamily: font.sans, fontWeight: 900, fontSize: 40, letterSpacing: '0.1em', color: '#FFFFFF', boxShadow: '0 5px 0 #111', ...outline(4)}}>YEAR: 2010</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Tap2010_3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Tap2010: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
