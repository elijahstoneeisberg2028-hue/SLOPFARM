/**
 * Money Mistakes — "This Vending Machine Sells Vending Machines". FICTIONAL 3D comedy Short (made-up characters only:
 * you, your neighbor, Chewbert the goat, generic aliens; unbranded machines). Clean: no swears. First episode in the
 * new style: no cards, one big bare counter at the top, bigger mid-screen captions.
 * Timeline: samples/vending/timeline.json. Audio muxed by ffmpeg. "So…" loops into the first line.
 * Render: npx remotion render src/index.ts VendingMachines out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, Freeze, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Vending3D, isNight, shotAt, shotCues, type Timeline} from '../components/three/scenes/Vending3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/vending/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const VENDING_FRAMES = TL.end;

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

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
/** One big bare number at the top (no card), the way the story escalates. */
const counter = (frame: number, shot: string, cues: Record<string, number>): {text: string; label: string; color: string; changed: number} | null => {
	const up = (a: number, b: number, f0: number, f1: number) => fmt(a + (b - a) * Math.pow(Math.max(0, Math.min(1, (frame - f0) / Math.max(1, f1 - f0))), 2));
	switch (shot) {
		case 'hook':
			if (frame < at('hook', 'gives')) return null;
			return frame < at('hook', 'machine', 1) + 4 ? {text: '1', label: 'MACHINES', color: YELLOW, changed: at('hook', 'gives')} : {text: '2', label: 'MACHINES', color: YELLOW, changed: at('hook', 'machine', 1) + 4};
		case 'chew':
			return {text: '2', label: 'MACHINES', color: YELLOW, changed: -99};
		case 'both':
			return frame < at('both', 'four') ? {text: '2', label: 'MACHINES', color: YELLOW, changed: -99} : {text: '4', label: 'MACHINES', color: YELLOW, changed: at('both', 'four')};
		case 'lunch': {
			const m = at('lunch', 'million');
			if (frame < m - 14) return {text: '64', label: 'MACHINES', color: YELLOW, changed: cues.lunch};
			return {text: frame >= m ? '1,000,000' : up(64, 1_000_000, m - 14, m), label: 'MACHINES', color: YELLOW, changed: m};
		}
		case 'street':
			return {text: '1,000,000', label: 'MACHINES', color: YELLOW, changed: -99};
		case 'gum':
			return {text: frame < at('gum', 'got') + 6 ? '1,000,000' : '1,000,001', label: 'MACHINES', color: YELLOW, changed: at('gum', 'got') + 6};
		case 'city':
			return {text: up(1_000_001, 900_000_000, cues.city, cues.power), label: 'MACHINES', color: YELLOW, changed: -99};
		case 'power':
			return {text: '900,000,000', label: 'MACHINES', color: YELLOW, changed: -99};
		case 'space':
		case 'aliens':
			return {text: '7,000,000,000', label: 'MACHINES', color: YELLOW, changed: cues.space};
		case 'alienpay':
			return {text: frame < at('alienpay', 'machine') ? '7,000,000,000' : '7,000,000,001', label: 'MACHINES', color: YELLOW, changed: at('alienpay', 'machine')};
		case 'galaxy':
		case 'eat':
			return {text: '∞', label: 'MACHINES', color: YELLOW, changed: cues.galaxy};
		case 'stars':
			return {text: frame < at('stars', 'eats') + 6 ? '∞' : '∞ − 1', label: 'MACHINES', color: YELLOW, changed: at('stars', 'eats') + 6};
		case 'restock':
			return frame < at('restock', 'each') ? null : {text: '$1 EACH', label: 'RESTOCKING', color: YELLOW, changed: at('restock', 'each')};
		case 'owe':
			return {text: '−$8,000,000,000,000,000', label: 'YOUR BANK', color: RED, changed: cues.owe};
		case 'last':
		case 'loop':
			return {text: '$1', label: 'YOUR BANK', color: '#FFFFFF', changed: cues.last};
		default:
			return null;
	}
};

const Counter: React.FC<{frame: number; shot: string; cues: Record<string, number>}> = ({frame, shot, cues}) => {
	const c = counter(frame, shot, cues);
	if (!c) return null;
	const kick = frame >= c.changed ? 1 + 0.25 * Math.max(0, 1 - (frame - c.changed) / 7) : 1;
	const size = c.text.length > 16 ? 78 : c.text.length > 10 ? 108 : 150;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${kick})`, transformOrigin: 'center top'}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: size, lineHeight: 1, color: c.color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', ...outline(12)}}>{c.text}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{c.label}</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	/* impact frames: hold the picture for 3 frames and flash white when something lands */
	const impacts = [at('hook', 'machine', 1) + 4, at('both', 'four'), at('gum', 'got') + 6, at('power', 'dark'), at('dark', 'stops'), cues.owe + 2];
	const hit = impacts.find((f) => frame >= f && frame < f + 3);
	const flash = impacts.reduce((m, f) => (frame >= f && frame < f + 4 ? Math.max(m, 0.55 * (1 - (frame - f) / 4)) : m), 0);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: "saturate(1.3) contrast(1.08) brightness(0.97)"}}>
				<Freeze frame={hit ?? 0} active={hit !== undefined}>
					<Vending3D width={1080} height={1920} tl={TL} />
				</Freeze>
			</AbsoluteFill>
			{isNight(shot) ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)'}} /> : null}
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash}} /> : null}
			<Counter frame={frame} shot={shot} cues={cues} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const VendingMachines: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
