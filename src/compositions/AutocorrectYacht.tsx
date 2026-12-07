/**
 * Money Mistakes #10 — "Autocorrect Bought You a Yacht". FICTIONAL 3D comedy Short (made-up characters; no real people,
 * brands, phones, apps or banks; no real-world finance claims).
 * Timeline: samples/autocorrect/timeline.json (tools/qwen-voice/build_comedy.py, number words hand-fixed). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts AutocorrectYacht out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Autocorrect3D, nightAt, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Autocorrect3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/autocorrect/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const AUTOCORRECT_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const GREEN = '#1FA34A';
const BLUE = '#2F7BF6';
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

const Pop: React.FC<{frame: number; at: number; text: string; color?: string; size?: number; top: number; rotate?: number}> = ({frame, at, text, color = YELLOW, size = 150, top, rotate = -4}) => {
	const t = frame - at;
	if (t < 0) return null;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center'}}>
			<div style={{...big(size, color, 12), transform: `rotate(${rotate}deg) scale(${back(t / 6)})`}}>{text}</div>
		</div>
	);
};

const at = (scene: string, word: string) => cueOf(TL, scene, word) + 2;

/** What you owe after each purchase (frame, total). Big jumps roll over 8 frames. */
const STEPS: Array<[number, number]> = [
	[at('hook', 'yacht'), 40e6],
	[at('now', 'second'), 80e6],
	[at('camel', 'camel'), 80_009_000],
	[at('heli', 'helicopter'), 95_009_000],
	[at('orca', 'orca'), 97_009_000],
	[at('waiter', 'waiter'), 97_069_000],
	[at('moon', 'own'), 1_097_069_000],
	[at('police', 'paid'), 1_137_069_000],
];
const owedAt = (frame: number): {v: number; since: number} => {
	let v = 0;
	let since = 99;
	let prev = 0;
	for (const [f, nv] of STEPS) {
		if (frame < f) break;
		prev = v;
		v = nv;
		since = frame - f;
	}
	if (since < 8) v = Math.round(prev + (v - prev) * (1 - Math.pow(1 - since / 8, 3)));
	return {v, since};
};
const money = (v: number) => `−$${v.toLocaleString('en-US')}`;

/** The joke in words, readable with the sound off: same card on the first and last frame. */
const HookCard: React.FC<{scale: number}> = ({scale}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 280, display: 'flex', justifyContent: 'center'}}>
		<div style={{...card, background: '#fff', borderRadius: 30, padding: '16px 36px 20px', textAlign: 'center', transform: `rotate(-3deg) scale(${scale})`}}>
			<div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, fontWeight: 900, fontSize: 64, lineHeight: 1.1}}>
				<span style={{color: '#777', textDecoration: 'line-through', textDecorationThickness: 8, textDecorationColor: RED}}>"yes"</span>
				<span>➜</span>
				<span style={{color: '#fff', background: BLUE, borderRadius: 30, padding: '0 24px 6px'}}>"yacht"</span>
				<span>✅</span>
			</div>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 118, lineHeight: 1.05, color: RED, fontVariantNumeric: 'tabular-nums'}}>−$40,000,000</div>
		</div>
	</div>
);

/** Each autocorrect swap: the word you typed (struck out) ➜ the word it sent. */
const SWAPS: Array<[scene: string, typed: string, sent: string, emoji: string]> = [
	['now', 'no', 'now', '🛥️'],
	['camel', 'cancel', 'camel', '🐪'],
	['heli', 'help', 'helicopter', '🚁'],
	['orca', 'okay', 'orca', '🐋'],
	['waiter', 'wait', 'waiter', '🤵'],
	['moon', 'mom', 'moon', '🌕'],
	['police', 'please', 'police', '🚨'],
];
const SwapBubble: React.FC<{frame: number; at: number; sentAt: number; typed: string; sent: string; emoji?: string; top?: number}> = ({frame, at: a, sentAt, typed, sent, emoji, top = 420}) => {
	const t = frame - a;
	if (t < 0) return null;
	const struck = Math.min(1, Math.max(0, (frame - sentAt + 5) / 4));
	const sentPop = back((frame - sentAt) / 6);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center'}}>
			<div style={{...card, borderRadius: 30, padding: '14px 30px 18px', display: 'flex', alignItems: 'center', gap: 20, transform: `rotate(-2deg) scale(${back(t / 5)})`, fontWeight: 900, fontSize: 70, lineHeight: 1.1, whiteSpace: 'nowrap'}}>
				<span style={{position: 'relative', color: '#777'}}>
					{typed}
					<span style={{position: 'absolute', left: -4, top: '52%', height: 9, width: `calc(${struck * 100}% + 8px)`, background: RED, borderRadius: 4}} />
				</span>
				<span>➜</span>
				<span style={{color: '#fff', background: BLUE, borderRadius: 30, padding: '0 26px 6px', transform: `scale(${frame >= sentAt ? sentPop : 0})`, display: 'inline-block'}}>
					{sent} {emoji}
				</span>
			</div>
		</div>
	);
};

/** A text from the bank (grey, incoming) or you typing (blue, with a caret). */
const Bubble: React.FC<{frame: number; at: number; text: string; from: 'bank' | 'you'; top?: number}> = ({frame, at: a, text, from, top = 430}) => {
	const t = frame - a;
	if (t < 0) return null;
	const caret = from === 'you' && Math.floor(frame / 8) % 2 === 0 ? '|' : '';
	return (
		<div style={{position: 'absolute', left: 90, right: 90, top, display: 'flex', justifyContent: from === 'bank' ? 'flex-start' : 'flex-end'}}>
			<div style={{fontFamily: font.sans, fontWeight: 850, fontSize: 64, lineHeight: 1.15, padding: '18px 34px 22px', borderRadius: 40, background: from === 'bank' ? '#E6E8EE' : BLUE, color: from === 'bank' ? '#111' : '#fff', boxShadow: '0 10px 0 rgba(0,0,0,0.4)', transform: `scale(${back(t / 6)})`, transformOrigin: from === 'bank' ? 'left bottom' : 'right bottom'}}>
				{from === 'bank' ? <div style={{fontSize: 32, letterSpacing: '0.1em', color: '#666', marginBottom: 4}}>🏦 YOUR BANK · 3:00 AM</div> : null}
				{text}
				{caret}
			</div>
		</div>
	);
};

const Counter: React.FC<{frame: number}> = ({frame}) => {
	const {v, since} = owedAt(frame);
	const pop = 1 + 0.35 * Math.max(0, 1 - since / 6);
	return (
		<div style={{position: 'absolute', right: 48, top: 236, transform: `rotate(3deg) scale(${pop})`, transformOrigin: 'right top', padding: '10px 22px', borderRadius: 18, background: RED, border: '5px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)', fontFamily: font.sans, fontWeight: 900, fontSize: 46, color: '#fff', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
			💸 {money(v)}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot: Shot = shotAt(cues, frame);
	const night = nightAt(TL, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const yachtAt = at('loop', 'yacht');
	const hookCard = shot === 'h1' || shot === 'h2' || (shot === 'lp' && frame >= yachtAt);
	const cardScale = shot === 'lp' ? 1 + 0.3 * Math.max(0, 1 - (frame - yachtAt) / 6) : frame < 6 ? 1.15 - 0.15 * (frame / 6) : 1;
	const flash = shot === 'lp' && frame >= yachtAt ? Math.max(0, 1 - (frame - yachtAt) / 7) : 0;
	const swapIdx = SWAPS.findIndex(([scene]) => scene === (shot === 'plz' ? 'police' : shot));
	const swap = swapIdx >= 0 ? SWAPS[swapIdx]! : null;
	return (
		<AbsoluteFill style={{background: '#9FD8F5'}}>
			<AbsoluteFill>
				<Autocorrect3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{night > 0 ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.7) 100%)'}} /> : null}

			{swap ? <SwapBubble frame={frame} at={at(swap[0], 'sends')} sentAt={at(swap[0], swap[2])} typed={swap[1]} sent={swap[2]} emoji={swap[3]} /> : null}
			{shot === 'sick' ? <Pop frame={frame} at={at('sick', 'seasick')} text="🤢 SEASICK" color="#8BE04A" size={110} top={1010} rotate={-5} /> : null}
			{shot === 'moon' && frame >= at('moon', 'own') ? <Pop frame={frame} at={at('moon', 'own') + 2} text="🌕 SOLD" color={YELLOW} size={120} top={620} rotate={4} /> : null}
			{shot === 'dark' ? <Pop frame={frame} at={cues.dark + 4} text="3:00 AM" color="#FFFFFF" size={90} top={420} rotate={0} /> : null}
			{shot === 'ask' || shot === 'yes' ? <Bubble frame={frame} at={cues.ask + 2} text="Was this a mistake?" from="bank" top={380} /> : null}
			{shot === 'yes' ? <Bubble frame={frame} at={at('yes', 'yes')} text="yes" from="you" top={640} /> : null}
			{shot === 'lp' && frame < yachtAt ? <SwapBubble frame={frame} at={at('loop', 'sends')} sentAt={yachtAt + 40} typed="yes" sent="yacht" emoji="🛥️" /> : null}

			{hookCard ? <HookCard scale={cardScale} /> : shot === 'dark' || shot === 'ask' || shot === 'yes' || shot === 'lp' ? null : <Counter frame={frame} />}
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.7}} /> : null}
			{frame >= lastWord + 10 ? <Pop frame={frame} at={lastWord + 10} text="What would YOUR autocorrect buy? 👇" color="#FFFFFF" size={50} top={1420} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const AutocorrectYacht: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#9FD8F5'}} />;
};
