/**
 * Money Mistakes — "Your Money Got a Job". FICTIONAL 3D comedy Short (made-up characters only: you, a walking dollar
 * bill, generic coworkers and voters, Chewbert the goat; no real banknote designs). Clean: no swears.
 * First episode in the overhauled look (chunky figures, furnished rooms, background blur).
 * Timeline: samples/money-job/timeline.json. Audio muxed by ffmpeg. "So…" loops into the first line.
 * Render: npx remotion render src/index.ts MoneyJob out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, Freeze, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {MoneyJob3D, isNight, shotAt, shotCues, type Timeline} from '../components/three/scenes/MoneyJob3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/money-job/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const MONEY_JOB_FRAMES = TL.end;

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
type C = {text: string; label: string; color: string; changed: number};
/** One big bare word or number at the top: your dollar's career, then the money supply, then you. */
const counter = (frame: number, shot: string, cues: Record<string, number>): C | null => {
	const up = (a: number, b: number, f0: number, f1: number) => fmt(a + (b - a) * Math.pow(Math.max(0, Math.min(1, (frame - f0) / Math.max(1, f1 - f0))), 2));
	const job = (text: string, changed = -99, label = 'YOUR DOLLAR', color = YELLOW): C => ({text, label, color, changed});
	switch (shot) {
		case 'hook':
			return frame < at('hook', 'job') ? job('$1', 4, 'YOUR MONEY') : job('EMPLOYED', at('hook', 'job'), 'YOUR MONEY');
		case 'chew':
			return job('EMPLOYED', -99, 'YOUR MONEY');
		case 'hired':
			return job('INTERN', at('hired', 'hired'));
		case 'promo':
			return frame < at('promo', 'promoted') ? job('INTERN') : job('MANAGER', at('promo', 'promoted'));
		case 'boss':
		case 'meeting':
			return frame < at('boss', 'boss') ? job('MANAGER') : job('YOUR BOSS', at('boss', 'boss'));
		case 'fired':
			return frame < at('fired', 'fired') ? job('YOUR BOSS') : job('UNEMPLOYED', at('fired', 'fired'), 'YOU', RED);
		case 'home':
			return frame < at('home', 'bought') ? job('UNEMPLOYED', -99, 'YOU', RED) : job('LANDLORD', at('home', 'bought'));
		case 'rent':
			return job('LANDLORD');
		case 'mayor':
			return frame < at('mayor', 'mayor') ? job('LANDLORD') : job('MAYOR', at('mayor', 'mayor'));
		case 'print': {
			const f0 = at('print', 'itself');
			return frame < f0 ? job('1', -99, 'DOLLARS') : job(up(1, 1_000_000, f0, cues.trillion!), f0, 'DOLLARS');
		}
		case 'trillion': {
			const t = at('trillion', 'trillion');
			if (frame < t - 10) return job('1,000,000', -99, 'DOLLARS');
			return job(frame >= t ? '1,000,000,000,000' : up(1_000_000, 1_000_000_000_000, t - 10, t), t, 'DOLLARS');
		}
		case 'coffee':
			return frame < at('coffee', 'million') ? job('$4', cues.coffee!, '1 COFFEE') : job('$1,000,000', at('coffee', 'million'), '1 COFFEE', RED);
		case 'goat':
			return job('$1,000,000', -99, '1 COFFEE', RED);
		case 'broke':
		case 'ask':
			return job('$0', cues.broke!, 'YOU', RED);
		case 'last':
		case 'loop':
			return job('$1', at('last', 'job'), 'YOUR MONEY', '#FFFFFF');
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
	const impacts = [at('promo', 'promoted'), at('boss', 'boss'), at('fired', 'fired'), at('home', 'bought'), at('trillion', 'trillion'), at('coffee', 'million'), at('last', 'job')];
	const hit = impacts.find((f) => frame >= f && frame < f + 3);
	const flash = impacts.reduce((m, f) => (frame >= f && frame < f + 4 ? Math.max(m, 0.55 * (1 - (frame - f) / 4)) : m), 0);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Freeze frame={hit ?? 0} active={hit !== undefined}>
					<MoneyJob3D width={1080} height={1920} tl={TL} />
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

export const MoneyJob: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
