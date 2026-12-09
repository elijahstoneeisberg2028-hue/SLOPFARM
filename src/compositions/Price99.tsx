/**
 * Money Mistakes — "Price99 Bitcoin 2010." FICTIONAL 3D comedy Short. Timeline: samples/price99/timeline.json.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Price99_3D, phases, type Timeline} from '../components/three/scenes/Price99_3D';
import timeline from '../../samples/price99/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const PRICE99_FRAMES = TL.end;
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

const fmt = (n: number) => '$' + (n < 1 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));
/** CHEWBERT'S CENTS: $0.00 -> $0.01 (the deal) -> ticking up through the change montage -> $40,000,000 -> drains to $0.00 when he eats the receipt. */
const Counter: React.FC<{f: number}> = ({f}) => {
	let v = 0;
	let changed = -99;
	if (f >= P.deal) { v = 0.01; changed = P.deal; }
	if (f >= P.change0) { const t = Math.min(1, (f - P.change0) / Math.max(1, P.rich - P.change0)); v = 0.01 + 4_000_000 * t * t * t; changed = P.change0; }
	if (f >= P.rich) { v = 40_000_000; changed = P.rich; }
	if (f >= P.eatsReceipt) { v = Math.max(0, 40_000_000 * (1 - (f - P.eatsReceipt) / 14)); changed = P.eatsReceipt; }
	const kick = f >= changed && changed > 0 ? 1 + 0.25 * Math.max(0, 1 - (f - changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color: f >= P.eatsReceipt ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>CHEWBERT'S CENTS</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const f = P.mapFrame(frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.25) contrast(1.06) brightness(0.98)'}}>
				<Price99_3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter f={f} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Price99: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
