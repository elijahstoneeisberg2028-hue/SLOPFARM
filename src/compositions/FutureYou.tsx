/**
 * Money Mistakes #13 — "You Borrowed a Billion Dollars From Future You". FICTIONAL 3D comedy Short (made-up characters
 * only: you at every age and a baby you; no real people, brands or companies). Clean: no swears.
 * Timeline: samples/future-you/timeline.json (tools/qwen-voice/build_comedy.py, pages regrouped). Audio muxed by ffmpeg.
 * The last word runs straight into the first (no end pause): the video loops.
 * Render: npx remotion render src/index.ts FutureYou out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {FutureYou3D, NIGHT, PAYER, shotAt, shotCues, type Timeline} from '../components/three/scenes/FutureYou3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/future-you/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const FUTUREYOU_FRAMES = TL.end;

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

/** The joke in words, readable with the sound off. */
const HookCard: React.FC<{scale: number}> = ({scale}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 270, display: 'flex', justifyContent: 'center'}}>
		<div style={{...card, borderRadius: 30, padding: '16px 36px 20px', textAlign: 'center', transform: `rotate(-3deg) scale(${scale})`}}>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 118, lineHeight: 1.05, color: RED}}>💸 $1,000,000,000</div>
			<div style={{fontWeight: 900, fontSize: 60, lineHeight: 1.1, whiteSpace: 'nowrap'}}>LENDER: FUTURE YOU 👴</div>
		</div>
	</div>
);

/** Who's paying: a tag that flips to the next (older) you. */
const PayTag: React.FC<{frame: number; text: string; at: number}> = ({frame, text, at: a}) => {
	const kick = 1 + 0.2 * Math.max(0, 1 - (frame - a) / 8);
	return (
		<div style={{position: 'absolute', right: 50, top: 190, transform: `rotate(4deg) scale(${kick})`, transformOrigin: 'right top'}}>
			<div style={{...card, borderRadius: 22, padding: '8px 22px 12px', textAlign: 'center'}}>
				<div style={{fontWeight: 900, fontSize: 30, letterSpacing: '0.06em', color: '#666'}}>PAID BY</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 56, color: RED, whiteSpace: 'nowrap'}}>{text}</div>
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
	const payer = PAYER[shot];
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill>
				<FutureYou3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{night ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.65) 100%)'}} /> : null}

			{shot === 'jet' ? <Pop frame={frame} at={at('jet', 'jet')} text="✈️ $1B JET" color={YELLOW} size={110} top={430} rotate={-5} /> : null}
			{shot === 'knock' ? <Pop frame={frame} at={at('knock', '50')} text="YOU, AGE 50" color="#FFFFFF" size={96} top={430} rotate={-3} /> : null}
			{shot === 'pony' && frame >= at('pony', 'nobody') + 8 ? <div style={{position: 'absolute', left: 70, top: 1500, fontSize: 120, transform: `scale(${back((frame - at('pony', 'nobody') - 8) / 6)}) rotate(${Math.sin(frame * 0.9) * 6}deg)`}}>🦗</div> : null}
			{shot === 'old' ? <Pop frame={frame} at={at('old', '102')} text="AGE 102" color={YELLOW} size={110} top={430} rotate={-4} /> : null}
			{shot === 'dark' ? <Pop frame={frame} at={at('dark', '3am')} text="3:00 AM" color="#FFFFFF" size={110} top={430} rotate={0} /> : null}
			{shot === 'baby' ? <Pop frame={frame} at={at('baby', 'allowance')} text="ALLOWANCE: $5" color={YELLOW} size={100} top={430} rotate={-5} /> : null}
			{shot === 'fact' ? <Pop frame={frame} at={at('fact', 'loan')} text="LOAN = FUTURE YOU PAYS" color={YELLOW} size={72} top={430} rotate={-3} /> : null}
			{shot === 'fjet' ? <Pop frame={frame} at={at('fjet', 'future')} text="🛩️ FUTURE JET" color="#FFFFFF" size={96} top={430} rotate={-4} /> : null}

			{payer ? <PayTag frame={frame} text={payer} at={cues[shot]} /> : null}
			{shot === 'h1' ? <HookCard scale={cardScale} /> : null}
			<Captions frame={frame} />
			{shot === 'loop' && frame >= cues.loop + 4 ? <Pop frame={frame} at={cues.loop + 4} text="Would you borrow from future you? 👇" color="#FFFFFF" size={54} top={1470} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const FutureYou: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
