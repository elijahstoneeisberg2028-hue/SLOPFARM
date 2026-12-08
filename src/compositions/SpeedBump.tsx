/**
 * Money Mistakes — "You Bought a Speed Bump to Charge a Toll." FICTIONAL 3D comedy Short (made-up
 * characters only: you, Chewbert the goat). Clean. Timeline: samples/speedbump/timeline.json.
 * Render: npx remotion render src/index.ts SpeedBump out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {SpeedBump3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/SpeedBump3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/speedbump/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const SPEEDBUMP_FRAMES = TL.end;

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

/** TOLL MONEY: $0 (frame 0) -> ticks up as cars launch -> coins pour -> ten bumps -> hot dogs -> $0 in the sinkhole (and frame 0). */
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const endStart = TL.end - 1 - 6;
	const t0 = at('hook', 'toll');
	const c0 = at('launch', 'Coins');
	const m0 = at('more', 'ten');
	const h0 = at('hotdogs', 'Forty');
	const d0 = at('saw', 'drop');
	let v = 0;
	let changed = -99;
	if (frame < endStart && frame >= t0 && frame < d0) {
		v = 5 * (frame - t0);
		if (frame >= c0) v += 900 * (frame - c0);
		if (frame >= m0) v += 25000 * Math.min(frame - m0, 60);
		if (frame >= h0) { v += 40 * 60000 * Math.min(1, (frame - h0) / 20); }
		if (frame >= m0 + 60 && frame < h0) v = 5 * (frame - t0) + 900 * (frame - c0) + 25000 * 60;
		if (frame >= at('inspector', 'Chewbert')) v = 5 * (at('inspector', 'Chewbert') - t0) + 900 * (at('inspector', 'Chewbert') - c0) + 25000 * 60 + 2400000;
		changed = frame >= h0 ? h0 : frame >= m0 ? m0 : frame >= c0 ? c0 : -99;
	}
	if (frame >= d0 && frame < endStart) changed = d0;
	const kick = frame >= changed && changed > 0 ? 1 + 0.25 * Math.max(0, 1 - (frame - changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color: v === 0 ? (frame >= d0 && frame < endStart ? RED : YELLOW) : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>TOLL MONEY</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<SpeedBump3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const SpeedBump: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
