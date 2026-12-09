/**
 * Money Mistakes — "Red Light Forever." FICTIONAL 3D comedy Short. Timeline: samples/redlight/timeline.json.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {RedLight3D, type Timeline} from '../components/three/scenes/RedLight3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/redlight/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const REDLIGHT_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const at = (scene: string, word: string) => cueOf(TL, scene, word) + 2;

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

/** YOUR MONEY: $1, hot dogs, ring, rent, $10M; drains to $0 when every car floors it (dents); loop -> $1. */
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const Counter: React.FC<{frame: number}> = ({frame}) => {
	const endStart = TL.end - 1 - 6;
	const f = frame >= endStart ? 0 : frame;
	const dog = at('hotdog', 'hundred');
	const ring = at('ring', 'charge');
	const rent = at('houses', 'rent');
	const mil = at('mayor', 'million');
	const go = at('green', 'floor');
	let v = 1;
	let changed = -99;
	if (f >= dog) { v = 1 + 100 * Math.min(40, Math.floor((f - dog) / 1.5)); changed = dog; }
	if (f >= ring) { v = 4001 + 5000; changed = ring; }
	if (f >= rent) { v = 9001 + 1500 * Math.min(200, f - rent); changed = rent; }
	if (f >= mil) { v = 10000000; changed = mil; }
	if (f >= go) { v = Math.max(0, 10000000 - 450000 * (f - go)); changed = go; }
	const kick = f >= changed && changed > 0 ? 1 + 0.25 * Math.max(0, 1 - (f - changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color: f >= go && v < 1 ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR MONEY</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<RedLight3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const RedLight: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
