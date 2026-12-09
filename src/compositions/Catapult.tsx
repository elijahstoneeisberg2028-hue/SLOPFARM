/**
 * Money Mistakes — "The Commuter Catapult." FICTIONAL 3D comedy Short. Timeline: samples/catapult/timeline.json.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Catapult3D, type Timeline} from '../components/three/scenes/Catapult3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/catapult/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const CATAPULT_FRAMES = TL.end;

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

/** YOUR MONEY: $10 at frame 0, +$10 per launch, a million a day, falls out of your pockets mid-air -> $0; loop -> $10. */
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const Counter: React.FC<{frame: number}> = ({frame}) => {
	const endStart = TL.end - 1 - 6;
	const f = frame >= endStart ? 0 : frame;
	const work = cueOf(TL, 'work', 'launch') + 2;
	const boss = cueOf(TL, 'boss', 'ride') + 2;
	const bus = cueOf(TL, 'bus', 'bus') + 2;
	const mil = at('million', 'million');
	const lever = cueOf(TL, 'lever', 'launches') + 10;
	let v = 10;
	let changed = -99;
	if (f >= work) { v = 20; changed = work; }
	if (f >= boss) { v = 30; changed = boss; }
	if (f >= bus) { v = 30 + 10 * Math.min(60, Math.floor((f - bus) / 1.2)); changed = bus; }
	if (f >= mil) { v = Math.min(1000000, 630 + 60000 * (f - mil)); changed = mil; }
	if (f >= lever) { v = Math.max(0, 1000000 - 90000 * (f - lever)); changed = lever; }
	const kick = f >= changed && changed > 0 ? 1 + 0.25 * Math.max(0, 1 - (f - changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color: f >= lever && v < 1 ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR MONEY</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Catapult3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Catapult: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
