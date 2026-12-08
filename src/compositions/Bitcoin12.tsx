/**
 * Money Mistakes — "You Bought Bitcoin in 2012. Chewbert Bought the Rest." FICTIONAL 3D comedy Short (made-up
 * characters only: you, Chewbert the goat). Clean. Timeline: samples/bitcoin12/timeline.json.
 * Render: npx remotion render src/index.ts Bitcoin12 out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Bitcoin12_3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Bitcoin12_3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/bitcoin12/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BITCOIN12_FRAMES = TL.end;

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

/** CHEWBERT OWNS: 0% -> 99% on "million" -> 100% on "government" -> 0% when the block breaks -> 100% on "copy" -> 0% from the encounter on (frame 0). */
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const endStart = TL.end - 1 - 6;
	let v = 0;
	let changed = -99;
	if (frame < endStart) {
		if (shot === 'origin') { v = frame >= at('origin', 'million') ? 99 : 0; changed = at('origin', 'million'); }
		else if (shot === 'empire') { v = 99; if (frame >= at('empire', 'government')) { v = 100; changed = at('empire', 'government'); } }
		else if (shot === 'control' || shot === 'portal' || shot === 'discovery') v = 100;
		else if (shot === 'solution') { v = frame >= at('solution', 'disappears') ? 0 : 100; changed = at('solution', 'disappears'); }
		else if (shot === 'reset') v = 0;
		else if (shot === 'twist') { v = frame >= at('twist', 'copy') ? 100 : 0; changed = at('twist', 'copy'); }
		else if (shot === 'encounter') { v = frame >= at('encounter', 'stumbles') ? 0 : 100; changed = at('encounter', 'stumbles'); }
	}
	const kick = frame >= changed ? 1 + 0.25 * Math.max(0, 1 - (frame - changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 140, lineHeight: 1, color: v === 0 ? '#3DDC84' : v === 100 ? RED : '#FFD400', whiteSpace: 'nowrap', ...outline(12)}}>{v + '%'}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>CHEWBERT OWNS</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Bitcoin12_3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Bitcoin12: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
