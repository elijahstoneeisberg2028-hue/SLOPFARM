/**
 * Money Mistakes — "It's 2010. You Get 1 Bitcoin Every Time Your Heart Beats." FICTIONAL 3D comedy Short.
 * Timeline: samples/beatcoin/timeline.json (written by `python tools/episode.py samples/beatcoin build`).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Beatcoin3D, BEAT_REST, PRE, beatPeriod, shotAt, shotCues, sinceBeat, type Timeline} from '../components/three/scenes/Beatcoin3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/beatcoin/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BEATCOIN_FRAMES = TL.end;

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

/**
 * YOUR BITCOIN: counts one coin per beat, climbs fast once you're paying for pizza and jogging, hits 21,000,001 on
 * "ever", drops to 0 on "spent". A heartbeat strip under it spikes on every beat (faster while jogging).
 */
const fmt = (n: number) => Math.max(0, Math.round(n)).toLocaleString('en-US') + ' BTC';
const valueAt = (f: number): number => {
	const c = shotCues(TL);
	if (f >= at('today', 'spent')) return 0;
	if (f >= at('supply', 'ever')) return 21000001;
	const a = c.pizza;
	if (f < a) return 1 + Math.floor(f / BEAT_REST);
	const b = Math.max(a + 1, at('supply', 'ever'));
	const t = Math.pow(Math.min(1, (f - a) / (b - a)), 1.6);
	let v = Math.exp(Math.log(1 + Math.floor(a / BEAT_REST)) + t * (Math.log(21000001) - Math.log(1 + Math.floor(a / BEAT_REST))));
	if (f >= at('pizza', 'hundred')) v -= 100;
	if (f >= at('rent', 'Ten')) v -= 10000;
	return v;
};
const Counter: React.FC<{frame: number}> = ({frame}) => {
	const endStart = TL.end - 1 - PRE;
	const f = frame >= endStart ? 0 : frame;
	const cues = shotCues(TL);
	const shot = shotAt(cues, f);
	const period = beatPeriod(shot);
	const v = valueAt(f);
	const flat = f >= at('today', 'spent') && f < cues.loop;
	const kick = 1 + 0.12 * Math.exp(-sinceBeat(f, period) / 3);
	const ecgY = (g: number) => {
		if (flat || g < 0) return 0;
		const d = sinceBeat(g, period);
		return d < 6 ? [0, -70, 60, -40, 20, 0][d]! : 0;
	};
	const pts = Array.from({length: 60}, (_, i) => `${i * 10},${50 + ecgY(f - 59 + i)}`).join(' ');
	const dips: Array<[number, string]> = [[at('pizza', 'hundred'), '-100 BTC'], [at('rent', 'Ten'), '-10,000 BTC']];
	const dip = dips.find(([c]) => f >= c && f < c + 20);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 112, lineHeight: 1, color: v <= 0 && f > 0 ? RED : YELLOW, whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>YOUR BITCOIN</div>
			<svg width={600} height={100} viewBox="0 0 600 100" style={{marginTop: 14, background: 'rgba(0,0,0,0.55)', borderRadius: 14, border: '4px solid #000'}}>
				<polyline points={pts} fill="none" stroke={flat ? RED : '#3DFF7A'} strokeWidth={7} strokeLinejoin="round" />
			</svg>
			{dip ? <div style={{marginTop: 10, fontFamily: font.sans, fontWeight: 900, fontSize: 80, color: RED, transform: `translateY(${-(f - dip[0]) * 2}px) scale(${back((f - dip[0] + 1) / 4)})`, ...outline(10)}}>{dip[1]}</div> : null}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Beatcoin3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', right: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: '#FFFFFF', fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#B3122E', transform: 'rotate(2deg)', boxShadow: '0 6px 0 #111'}}>2010</div>
		</AbsoluteFill>
	);
};

export const Beatcoin: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
