/**
 * Money Mistakes — "You Sold Tuesday for $1 Million". FICTIONAL 3D comedy Short, a hyper-fast domino chain
 * (made-up characters only: you, a buyer, a lawyer, a judge, cows, a moon with a face; no real people, brands or companies). Clean: no swears.
 * Timeline: samples/tuesday/timeline.json (tools/qwen-voice/build_comedy.py, pages regrouped). Audio muxed by ffmpeg.
 * The last word "So…" runs straight into the first line: the video loops.
 * Render: npx remotion render src/index.ts SoldTuesday out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Tuesday3D, NIGHT, shotAt, shotCues, type Timeline} from '../components/three/scenes/Tuesday3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/tuesday/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const TUESDAY_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const GREEN = '#2BD96B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	const x = Math.max(0, Math.min(1, t));
	return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const card: React.CSSProperties = {background: '#fff', borderRadius: 36, border: '6px solid #111', boxShadow: '0 12px 0 #111', fontFamily: font.sans, color: '#111'};
const big = (size: number, color: string, w = 13): React.CSSProperties => ({fontFamily: font.sans, fontWeight: 850, fontStretch: '80%', fontSize: size, lineHeight: 1, color, textTransform: 'uppercase', whiteSpace: 'nowrap', ...outline(w)});

const Captions: React.FC<{frame: number}> = ({frame}) => {
	const page = TL.pages.find((p) => frame >= p.start && frame < p.end);
	if (!page) return null;
	const pop = back((frame - page.start + 1) / 4);
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 1215, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 26px', transform: `scale(${0.7 + 0.3 * pop})`, transformOrigin: 'center top'}}>
			{page.words.map((w, i) => (
				<span key={i} style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '82%', fontSize: 104, lineHeight: 1.02, textTransform: 'uppercase', color: w.emphasis === 'crimson' ? RED : w.emphasis === 'gold' ? YELLOW : '#FFFFFF', ...outline(11)}}>
					{w.text.replace(/[.,!?:]+$/, '')}
				</span>
			))}
		</div>
	);
};

const Pop: React.FC<{frame: number; at: number; text: string; color?: string; size?: number; top: number; rotate?: number; stamp?: boolean}> = ({frame, at, text, color = YELLOW, size = 150, top, rotate = -4, stamp}) => {
	const t = frame - at;
	if (t < 0) return null;
	const s = stamp ? 1 + 0.6 * Math.max(0, 1 - t / 5) : back(t / 6);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center'}}>
			<div style={{...big(size, color, 12), transform: `rotate(${rotate}deg) scale(${s})`, ...(stamp ? {border: `10px solid ${color}`, padding: '6px 26px', borderRadius: 14, background: 'rgba(255,255,255,0.92)', textShadow: 'none', WebkitTextStroke: '0px'} : {})}}>{text}</div>
		</div>
	);
};

const at = (scene: string, word: string, nth = 0) => cueOf(TL, scene, word, nth) + 2;

/** The deal in words, readable with the sound off. */
const HookCard: React.FC<{scale: number}> = ({scale}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 270, display: 'flex', justifyContent: 'center'}}>
		<div style={{...card, borderRadius: 30, padding: '16px 36px 20px', textAlign: 'center', transform: `rotate(-3deg) scale(${scale})`}}>
			<div style={{fontWeight: 900, fontSize: 64, lineHeight: 1.1, whiteSpace: 'nowrap'}}>SOLD: NEXT TUESDAY</div>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 118, lineHeight: 1.05, color: GREEN, ...outline(6)}}>$1,000,000</div>
		</div>
	</div>
);

/** Your bank balance: the whole story in one number. */
const BANK: Array<[string, string, number]> = [
	['hook', '1000000', 1_000_000],
	['hours', 'every', 0],
	['paid', '1000000000', 1_000_000_000],
	['bill', 'everything', 0],
];
const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const Bank: React.FC<{frame: number}> = ({frame}) => {
	let value = 0;
	let changed = -99;
	let prev = 0;
	for (const [s, w, v] of BANK) {
		const a = at(s, w);
		if (frame >= a) {
			prev = value;
			value = v;
			changed = a;
		}
	}
	const t = Math.min(1, (frame - changed) / 10);
	const shown = changed < 0 ? 0 : prev + (value - prev) * (1 - Math.pow(1 - t, 3));
	const kick = 1 + 0.25 * Math.max(0, 1 - (frame - changed) / 8);
	const color = value > prev ? GREEN : value < prev && frame - changed < 20 ? RED : '#111';
	return (
		<div style={{position: 'absolute', right: 50, top: 92, transform: `rotate(3deg) scale(${kick})`, transformOrigin: 'right top'}}>
			<div style={{...card, borderRadius: 22, padding: '8px 22px 12px', textAlign: 'right'}}>
				<div style={{fontWeight: 900, fontSize: 30, letterSpacing: '0.06em', color: '#666'}}>YOUR BANK</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 58, color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>{money(shown)}</div>
			</div>
		</div>
	);
};

/** The invoice the lawyer sends at 3 a.m. */
const Invoice: React.FC<{frame: number; from: number}> = ({frame, from}) => {
	const t = frame - from;
	if (t < 0) return null;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 360, display: 'flex', justifyContent: 'center'}}>
			<div style={{...card, borderRadius: 18, padding: '18px 34px 22px', transform: `rotate(-4deg) scale(${back(t / 7)})`, textAlign: 'left', width: 760}}>
				<div style={{fontWeight: 900, fontSize: 46, letterSpacing: '0.08em', borderBottom: '4px solid #111', paddingBottom: 6}}>🧾 INVOICE</div>
				<div style={{fontWeight: 800, fontSize: 44, marginTop: 10, lineHeight: 1.2}}>For: the lawyer's time</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 72, color: RED, marginTop: 8}}>TOTAL: EVERYTHING</div>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const night = NIGHT.includes(shot);
	const cardScale = frame < 6 ? 1.15 - 0.15 * (frame / 6) : 1;
	const P = 430;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill>
				<Tuesday3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{night ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.65) 100%)'}} /> : null}

			{shot === 'skip' ? <Pop frame={frame} at={at('skip', 'tuesday')} text="TUESDAY: DELETED" color={RED} size={80} top={P} rotate={-5} stamp /> : null}
			{shot === 'trash' ? <Pop frame={frame} at={at('trash', 'trash')} text="🗑️ TRASH DAY" color={YELLOW} size={110} top={P} rotate={-4} /> : null}
			{shot === 'sue' ? <Pop frame={frame} at={at('sue', 'sues')} text="SUED" color={RED} size={150} top={P} rotate={-6} stamp /> : null}
			{shot === 'hours' ? <Pop frame={frame} at={at('hours', 'every')} text="ALL HOURS: YOURS" color={YELLOW} size={100} top={P} rotate={-4} /> : null}
			{shot === 'win' ? <Pop frame={frame} at={at('win', 'win')} text="YOU WIN" color={GREEN} size={150} top={P} rotate={-5} stamp /> : null}
			{shot === 'crash' ? <Pop frame={frame} at={at('crash', 'crash')} text="🧀 CHEESE −99%" color={RED} size={100} top={P} rotate={-4} /> : null}
			{shot === 'cows' ? <Pop frame={frame} at={at('cows', 'jobs')} text="FIRED" color={RED} size={150} top={P} rotate={-6} stamp /> : null}
			{shot === 'milk' ? <Pop frame={frame} at={at('milk', 'milk')} text="SOLD OUT" color={RED} size={120} top={P} rotate={-4} stamp /> : null}
			{shot === 'latte' ? <Pop frame={frame} at={at('latte', 'lattes')} text="☕ NO LATTES" color={YELLOW} size={110} top={P} rotate={-4} /> : null}
			{shot === 'office' ? <Pop frame={frame} at={at('office', 'asleep')} text="Z Z Z" color="#FFFFFF" size={140} top={P} rotate={-6} /> : null}
			{shot === 'econ' ? <Pop frame={frame} at={at('econ', 'stops')} text="ECONOMY: OFF" color={RED} size={110} top={P} rotate={-4} stamp /> : null}
			{shot === 'restart' ? <Pop frame={frame} at={at('restart', 'own')} text="⏳ 1 HOUR = $1B" color={YELLOW} size={100} top={P} rotate={-4} /> : null}
			{shot === 'dark' ? <Pop frame={frame} at={at('dark', '3am')} text="3:00 AM" color="#FFFFFF" size={110} top={P} rotate={0} /> : null}
			{shot === 'bill' ? <Invoice frame={frame} from={at('bill', 'for')} /> : null}

			{shot === 'h1' ? <HookCard scale={cardScale} /> : null}
			<Bank frame={frame} />
			<Captions frame={frame} />
			{shot === 'loop' ? <Pop frame={frame} at={cues.loop + 2} text="What would YOU sell? 👇" color="#FFFFFF" size={64} top={1470} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const SoldTuesday: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
