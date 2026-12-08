/**
 * Money Mistakes — "Money Burns a Hole in Your Spend" FICTIONAL 3D comedy Short (made-up
 * characters only: you, Chewbert the goat). Clean. Timeline: samples/spend30/timeline.json.
 * Render: npx remotion render src/index.ts Spend out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Spend3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Spend3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/spend30/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const SPEND_FRAMES = TL.end;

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

/** MONEY LEFT $10,000,000 -> one dollar per buy -> $0 once the goat is bought; TIME LEFT counts 0:30 -> 0:00 at "Time is up"; loop resets both. */
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const endStart = TL.end - 1 - 6;
	const T = at('eat', 'up');
	const ending = frame >= endStart;
	let money = 10000000;
	let changed = -99;
	if (!ending) {
		const buys: Array<[string, number]> = [['mansion', 1], ['yacht', 1], ['island', 1]];
		for (const [sc, cost] of buys) if (frame >= at(sc, 'dollar')) { money -= cost; changed = Math.max(changed, at(sc, 'dollar')); }
		if (frame >= at('genius', 'him')) { money = 0; changed = at('genius', 'him'); }
		if (shot === 'loop' && frame >= at('loop', 'million')) { money = 10000000; changed = at('loop', 'million'); }
	}
	const secs = ending ? 30 : shot === 'loop' && frame >= at('loop', 'thirty') ? 30 : Math.max(0, Math.ceil(30 * (1 - frame / T)));
	const urgent = !ending && secs <= 10;
	const kick = frame >= changed ? 1 + 0.25 * Math.max(0, 1 - (frame - changed) / 7) : 1;
	const fmt = (n: number) => '$' + n.toLocaleString('en-US');
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 175, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 1, color: urgent ? RED : '#FFFFFF', whiteSpace: 'nowrap', ...outline(13)}}>{'0:' + String(secs).padStart(2, '0')}</div>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 100, lineHeight: 1, marginTop: 6, color: money === 0 ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(11)}}>{fmt(money)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 6, ...outline(7)}}>MONEY LEFT</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Spend3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Spend: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
