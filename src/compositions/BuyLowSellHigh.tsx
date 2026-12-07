/**
 * Money Mistakes #13 — "Buy Low, Sell High (Literally)". FICTIONAL 3D comedy Short (made-up characters only;
 * no real people, brands or companies; a common saying taken literally). Swears are bleeped in the audio and
 * starred in the captions (tools/qwen-voice/build_comedy.py "bleep").
 * Timeline: samples/buy-low/timeline.json (build_comedy.py, prices merged into "$8,000" captions). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts BuyLowSellHigh out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {BuyLow3D, PRICE, SET, shotAt, shotCues, type Timeline} from '../components/three/scenes/BuyLow3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/buy-low/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BUYLOW_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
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
				<span key={i} style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '82%', fontSize: 104, lineHeight: 1.02, textTransform: 'uppercase', color: w.text.includes('*') ? RED : w.emphasis === 'crimson' ? RED : w.emphasis === 'gold' ? YELLOW : '#FFFFFF', ...outline(11)}}>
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
const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

/** The joke in words, readable with the sound off: same card on the first and last frame. */
const HookCard: React.FC<{scale: number}> = ({scale}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 270, display: 'flex', justifyContent: 'center'}}>
		<div style={{...card, borderRadius: 30, padding: '16px 36px 20px', textAlign: 'center', transform: `rotate(-3deg) scale(${scale})`}}>
			<div style={{fontWeight: 900, fontSize: 60, lineHeight: 1.1, whiteSpace: 'nowrap'}}>🥪 BUY LOW ⬇ SELL HIGH ⬆</div>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 118, lineHeight: 1.05, color: RED}}>$1 ➜ $300,000,000</div>
		</div>
	</div>
);

/** The sandwich's price tag: rolls up to each new price. */
const PriceTag: React.FC<{frame: number; from: number; to: number; at: number; dim?: boolean}> = ({frame, from, to, at: a, dim}) => {
	const t = Math.max(0, Math.min(1, (frame - a) / 12));
	const e = 1 - Math.pow(1 - t, 3);
	const v = Math.exp(Math.log(Math.max(1, from)) + (Math.log(Math.max(1, to)) - Math.log(Math.max(1, from))) * e);
	const kick = 1 + 0.18 * Math.max(0, 1 - (frame - a) / 8) * (frame >= a ? 1 : 0);
	return (
		<div style={{position: 'absolute', right: 50, top: 190, transform: `rotate(4deg) scale(${kick})`, transformOrigin: 'right top', opacity: dim ? 0 : 1}}>
			<div style={{...card, borderRadius: 22, padding: '8px 22px 10px', display: 'flex', alignItems: 'center', gap: 12}}>
				<span style={{fontSize: 58}}>🥪</span>
				<span style={{fontWeight: 900, fontStretch: '80%', fontSize: 64, color: to >= 1000000 ? RED : '#111'}}>{money(v)}</span>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const set = SET[shot];
	const lpAt = cues.lp;
	const hookCard = shot === 'h1' || shot === 'lp';
	const cardScale = shot === 'lp' ? 1 + 0.3 * Math.max(0, 1 - (frame - lpAt) / 6) : frame < 6 ? 1.15 - 0.15 * (frame / 6) : 1;
	// the price ticks up at the word that names it
	const priceSteps: Array<[number, number]> = [
		[0, 1],
		[at('hook', 'roof'), 50],
		[at('rule', 'costs'), 500],
		[at('goat', '8000'), 8000],
		[cues.plane + 8, 35000],
		[cues.space + 8, 400000],
		[cues.moon + 10, 300000000],
	];
	let from = 1;
	let to = 1;
	let stepAt = 0;
	for (const [a, v] of priceSteps) {
		if (frame >= a) {
			from = to;
			to = v;
			stepAt = a;
		}
	}
	const flash = shot === 'lp' ? Math.max(0, 1 - (frame - lpAt) / 7) * 0.6 : shot === 'high' ? Math.max(0, 1 - (frame - at('self', 'bought')) / 6) * 0.4 : 0;
	const night = shot === 'dark' || shot === 'eat' || shot === 'loop';
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill>
				<BuyLow3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{set === 'basement' || night ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 35%, rgba(0,0,0,${night ? 0.7 : 0.5}) 100%)`}} /> : null}

			{shot === 'cash' ? <Pop frame={frame} at={cues.cash + 6} text="💵 PAID" color={YELLOW} size={110} top={430} rotate={-6} /> : null}
			{shot === 'plane' ? <Pop frame={frame} at={at('plane', 'airport')} text="✈️ 35,000 FT" color="#FFFFFF" size={90} top={430} rotate={-3} /> : null}
			{shot === 'mgoat' || (shot === 'self' && frame < at('self', 'so')) ? <Pop frame={frame} at={cues.mgoat + 10} text="AGAIN?!" color={YELLOW} size={120} top={430} rotate={-5} /> : null}
			{shot === 'self' ? <Pop frame={frame} at={at('self', 'yourself')} text="SOLD TO: YOU" color={YELLOW} size={96} top={430} rotate={-4} /> : null}
			{shot === 'high' ? <Pop frame={frame} at={at('self', 'bought')} text="BOUGHT HIGH" color={RED} size={110} top={1020} rotate={-7} stamp /> : null}
			{shot === 'dark' ? <Pop frame={frame} at={at('dark', '3am')} text="3:00 AM" color="#FFFFFF" size={110} top={430} rotate={0} /> : null}
			{shot === 'eat' ? <Pop frame={frame} at={at('eat', 'eat') + 4} text={'−' + money(300000000)} color={RED} size={100} top={430} rotate={-4} /> : null}

			{!hookCard ? <PriceTag frame={frame} from={from} to={to} at={stepAt} dim={shot === 'eat' || shot === 'loop'} /> : null}
			{hookCard ? <HookCard scale={cardScale} /> : null}
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash}} /> : null}
			{shot === 'loop' && frame >= cues.loop + 4 ? <Pop frame={frame} at={cues.loop + 4} text="Would you buy it? 👇" color="#FFFFFF" size={60} top={1470} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const BuyLowSellHigh: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
