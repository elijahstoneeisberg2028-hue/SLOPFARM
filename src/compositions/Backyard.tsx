/**
 * Money Mistakes — "Backyard Bitcoin 2010." FICTIONAL 3D comedy Short. Timeline: samples/backyard/timeline.json.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Backyard3D, phases, type Timeline} from '../components/three/scenes/Backyard3D';
import timeline from '../../samples/backyard/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BACKYARD_FRAMES = TL.end;
const P = phases(TL);

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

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

const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
/** YOUR BITCOIN: $800 -> $900,000,000 (mall) -> drains to $0 (he eats it) -> $800 again on the loop. */
const Counter: React.FC<{f: number}> = ({f}) => {
	let v = 800;
	let changed = -99;
	if (f >= P.mall) { v = 900000000; changed = P.mall; }
	if (f >= P.eats) { v = Math.max(0, 900000000 - 900000000 * ((f - P.eats) / 36)); changed = P.eats; }
	const kick = f >= changed && changed > 0 ? 1 + 0.25 * Math.max(0, 1 - (f - changed) / 7) : 1;
	const zero = f >= P.eats && v <= 0;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color: zero || (f >= P.eats && f > 0) ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR BITCOIN</div>
		</div>
	);
};
const Year: React.FC<{f: number}> = ({f}) => {
	const y = f >= P.mall ? 2026 : 2010;
	return <div style={{position: 'absolute', right: 56, top: 100, padding: '6px 22px', borderRadius: 12, background: y === 2026 ? '#3D8BFF' : '#FF8A00', fontFamily: font.sans, fontWeight: 900, fontSize: 40, letterSpacing: '0.08em', color: '#FFFFFF', boxShadow: '0 6px 0 #111', transform: 'rotate(2deg)', ...outline(4)}}>{y}</div>;
};
const Beep: React.FC<{f: number}> = ({f}) => {
	const i = P.beeps.findIndex((b) => f >= b && f < b + 8);
	if (i < 0) return null;
	const t = f - P.beeps[i]!;
	return <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', transform: `scale(${0.8 + 0.35 * back((t + 1) / 3)}) rotate(${i % 2 ? 4 : -4}deg)`, fontFamily: font.sans, fontWeight: 900, fontSize: 190, color: '#FF3B3B', ...outline(14)}}>BEEP!</div>;
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const f = P.mapFrame(frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.25) contrast(1.06) brightness(0.98)'}}>
				<Backyard3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter f={f} />
			<Year f={f} />
			<Beep f={f} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Backyard: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
