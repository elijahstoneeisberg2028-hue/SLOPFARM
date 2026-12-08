/**
 * Money Mistakes — "Your Heart Skips a Beat." FICTIONAL 3D comedy Short. Timeline: samples/heartbeat/timeline.json.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Heartbeat3D, type Timeline} from '../components/three/scenes/Heartbeat3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/heartbeat/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const HEARTBEAT_FRAMES = TL.end;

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

/** YOUR MONEY: $50,000 at frame 0 (heart skipped), +$50K per jumpscare, -$90M at the bill, ECG strip under it. */
const fmt = (n: number) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const EVENTS = (): number[] => [0, at('scares', 'grand'), cueOf(TL, 'scares', 'grand', 1) + 2, at('loop', 'skips')];
const ecgY = (f: number, ev: number[]): number => {
	for (const e of ev) { const d = f - e; if (d >= 0 && d < 6) return [0, -70, 60, -40, 20, 0][d]!; }
	const p = ((f % 20) + 20) % 20;
	return p === 0 ? -14 : p === 1 ? 10 : 0;
};
const Counter: React.FC<{frame: number}> = ({frame}) => {
	const endStart = TL.end - 1 - 6;
	const f = frame >= endStart ? 0 : frame;
	const g1 = at('scares', 'grand');
	const g2 = cueOf(TL, 'scares', 'grand', 1) + 2;
	const bill = at('bill', 'Ninety');
	let v = 50000;
	let changed = 0;
	if (f >= g1) { v = 100000; changed = g1; }
	if (f >= g2) { v = 150000; changed = g2; }
	if (f >= bill) { v = 150000 - 90000000; changed = bill; }
	const kick = f >= changed ? 1 + 0.25 * Math.max(0, 1 - (f - changed) / 7) : 1;
	const ev = EVENTS();
	const pts = Array.from({length: 60}, (_, i) => `${i * 10},${50 + ecgY(f - 59 + i, ev)}`).join(' ');
	const pay = [0, g1, g2].find((e) => f >= e && f < e + 18);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 120, lineHeight: 1, color: v < 0 ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR MONEY</div>
			<svg width={600} height={100} viewBox="0 0 600 100" style={{marginTop: 14, background: 'rgba(0,0,0,0.55)', borderRadius: 14, border: '4px solid #000'}}>
				<polyline points={pts} fill="none" stroke="#3DFF7A" strokeWidth={7} strokeLinejoin="round" />
			</svg>
			{pay !== undefined ? <div style={{marginTop: 10, fontFamily: font.sans, fontWeight: 900, fontSize: 80, color: YELLOW, transform: `translateY(${-(f - pay) * 2}px) scale(${back((f - pay + 1) / 4)})`, ...outline(10)}}>+$50,000</div> : null}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Heartbeat3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Heartbeat: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
