/**
 * Money Mistakes #9 — "Your Friend Charged You $100 for Being Broke". FICTIONAL 3D comedy Short (made-up characters;
 * no real people, brands or places; no real-world finance claims).
 * Timeline: samples/friend/timeline.json (tools/qwen-voice/build_comedy.py, number words hand-fixed). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts FriendBroke out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {DARK, Friend3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Friend3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/friend/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const FRIEND_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const GREEN = '#1FA34A';
const PINK = '#FF5FA2';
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

const Pop: React.FC<{frame: number; at: number; text: string; color?: string; size?: number; top: number; rotate?: number; stamp?: boolean; left?: number; right?: number}> = ({frame, at, text, color = YELLOW, size = 150, top, rotate = -4, stamp, left = 0, right = 0}) => {
	const t = frame - at;
	if (t < 0) return null;
	const s = stamp ? 1 + 0.6 * Math.max(0, 1 - t / 5) : back(t / 6);
	return (
		<div style={{position: 'absolute', left, right, top, display: 'flex', justifyContent: 'center'}}>
			<div style={{...big(size, color, 12), transform: `rotate(${rotate}deg) scale(${s})`, ...(stamp ? {border: `10px solid ${color}`, padding: '6px 26px', borderRadius: 14, background: 'rgba(255,255,255,0.92)', textShadow: 'none', WebkitTextStroke: '0px'} : {})}}>{text}</div>
		</div>
	);
};

const at = (scene: string, word: string) => cueOf(TL, scene, word) + 2;

/** Every charge (frame, new balance). Big jumps roll over 8 frames. */
const STEPS: Array<[number, number]> = [
	[at('hook', 'broke'), -100],
	[at('more', 'another'), -200],
	[at('bill', 'bill'), -300],
	[at('bill', 'envelope'), -400],
	[at('look', 'that'), -500],
	[at('blink', 'another'), -600],
	[at('acct', 'glasses'), -700],
	[at('rent', 'house'), -800],
	[at('spin', 'million'), -1e6],
	[at('spin', 'billion'), -1e9],
	[at('flip', 'positive'), 1e9],
	[at('buy', 'him'), 1e9 - 100],
	[at('loop', 'dollars'), 1e9],
];
const balanceAt = (frame: number): {v: number; since: number} => {
	let v = 0;
	let since = 99;
	let prev = 0;
	for (const [f, nv] of STEPS) {
		if (frame < f) break;
		prev = v;
		v = nv;
		since = frame - f;
	}
	if (Math.abs(v - prev) >= 1e6 && since < 8) {
		const t = since / 8;
		const e = 1 - Math.pow(1 - t, 3);
		v = Math.round(prev + (v - prev) * e);
	}
	return {v, since};
};
const money = (v: number) => `${v < 0 ? '−' : v > 0 ? '+' : ''}$${Math.abs(v).toLocaleString('en-US')}`;

const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const {v, since} = balanceAt(frame);
	const bg = v < 0 ? RED : v > 0 ? GREEN : '#111';
	const pop = 1 + 0.35 * Math.max(0, 1 - since / 6);
	const flipBig = shot === 'flip' && frame >= at('flip', 'positive');
	if (shot === 'h1' || shot === 'h2' || shot === 'lp2') {
		// the joke in words, readable with the sound off: same card on the first and last frame
		const s0 = shot === 'lp2' ? 1 + 0.3 * Math.max(0, 1 - (frame - cueOf(TL, 'loop', 'so')) / 6) : frame < 6 ? 1.25 - 0.25 * (frame / 6) : 1;
		return (
			<div style={{position: 'absolute', left: 0, right: 0, top: 290, display: 'flex', justifyContent: 'center'}}>
				<div style={{...card, background: RED, borderColor: '#fff', boxShadow: '0 12px 0 rgba(0,0,0,0.45)', borderRadius: 26, padding: '12px 40px 18px', textAlign: 'center', transform: `rotate(-3deg) scale(${s0})`, color: '#fff'}}>
					<div style={{fontWeight: 900, fontSize: 54, letterSpacing: '0.06em'}}>🧾 BROKE FEE</div>
					<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 170, lineHeight: 1.0}}>$100</div>
				</div>
			</div>
		);
	}
	const big = shot === 'spin' || flipBig;
	if (big)
		return (
			<div style={{position: 'absolute', left: 0, right: 0, top: 290, display: 'flex', justifyContent: 'center'}}>
				<div style={{...card, background: bg, borderColor: '#fff', boxShadow: '0 12px 0 rgba(0,0,0,0.45)', borderRadius: 26, padding: '12px 34px 18px', textAlign: 'center', transform: `rotate(-2.5deg) scale(${pop * (flipBig ? 1.08 : 1)})`, color: '#fff'}}>
					<div style={{fontWeight: 900, fontSize: 46, letterSpacing: '0.08em', opacity: 0.9}}>💸 YOU HAVE</div>
					<div style={{fontWeight: 900, fontStretch: '80%', fontSize: Math.abs(v) >= 1e8 ? 112 : 150, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{money(v)}</div>
				</div>
			</div>
		);
	return (
		<div style={{position: 'absolute', right: 48, top: 236, transform: `rotate(3deg) scale(${pop})`, transformOrigin: 'right top', padding: '10px 22px', borderRadius: 18, background: bg, border: '5px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)', fontFamily: font.sans, fontWeight: 900, fontSize: 46, color: '#fff', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
			💸 {money(v)}
		</div>
	);
};

const Receipt: React.FC<{frame: number; at: number}> = ({frame, at: a}) => {
	const s = back((frame - a) / 6);
	return (
		<div style={{position: 'absolute', left: 170, right: 170, top: 330, transform: `rotate(2.5deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 14, padding: '16px 30px 20px', fontFamily: '"Courier New", monospace'}}>
				<div style={{textAlign: 'center', fontWeight: 900, fontSize: 38, letterSpacing: '0.2em', color: '#666'}}>RECEIPT</div>
				<div style={{borderTop: '4px dashed #111', margin: '8px 0 10px'}} />
				<div style={{fontWeight: 900, fontSize: 50}}>1 × FRIEND 🎁</div>
				<div style={{fontWeight: 900, fontSize: 30, color: '#666'}}>(used)</div>
				<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 100, lineHeight: 1.1, color: RED, textAlign: 'center'}}>$100</div>
				<div style={{textAlign: 'center', fontWeight: 900, fontSize: 34, letterSpacing: '0.1em'}}>NO REFUNDS</div>
			</div>
		</div>
	);
};

const FactCard: React.FC<{frame: number; at: number}> = ({frame, at: a}) => {
	const s = back((frame - a) / 6);
	return (
		<div style={{position: 'absolute', left: 110, right: 110, top: 300, transform: `rotate(-2deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 20, padding: '14px 26px 18px', textAlign: 'center', background: '#FFFBE6'}}>
				<div style={{fontWeight: 900, fontSize: 40, letterSpacing: '0.12em', color: GREEN}}>✅ REAL FACT</div>
				<div style={{fontWeight: 900, fontSize: 64, lineHeight: 1.15}}>
					(−) × (−) = <span style={{color: GREEN}}>(+)</span>
				</div>
				<div style={{fontWeight: 900, fontSize: 64, lineHeight: 1.15}}>
					(−) + (−) = <span style={{color: RED}}>MORE (−)</span>
				</div>
				<div style={{fontWeight: 800, fontSize: 36, color: '#666', marginTop: 4}}>Debt adds up. It never multiplies into money.</div>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const posAt = at('flip', 'positive');
	const flash = shot === 'flip' && frame >= posAt ? Math.max(0, 1 - (frame - posAt) / 7) : 0;
	const dark = DARK[shot] ?? 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<Friend3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{dark > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,${0.75 * dark}) 100%)`}} /> : null}

			{shot === 'look' ? <Pop frame={frame} at={at('look', 'that')} text="👀 LOOKING-AWAY FEE" color={YELLOW} size={78} top={420} rotate={-4} /> : null}
			{shot === 'rent' ? <Pop frame={frame} at={at('rent', 'house')} text="🏠 HIS HOUSE NOW" color={YELLOW} size={84} top={420} rotate={-4} /> : null}
			{shot === 'spin' ? <Pop frame={frame} at={at('spin', 'billion')} text="OVERDUE" color={RED} size={110} top={640} rotate={-7} stamp /> : null}
			{shot === 'dark' ? <Pop frame={frame} at={cues.dark + 4} text="3:00 AM" color="#FFFFFF" size={90} top={380} rotate={0} /> : null}
			{shot === 'flip' && frame >= posAt ? <Pop frame={frame} at={posAt + 3} text="BILLIONAIRE 🤑" color={YELLOW} size={110} top={620} rotate={-5} /> : null}
			{shot === 'buy' ? <Receipt frame={frame} at={at('buy', 'him')} /> : null}
			{shot === 'fact' ? <FactCard frame={frame} at={at('fact', 'only')} /> : null}

			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.7}} /> : null}
			{frame >= lastWord + 10 ? <Pop frame={frame} at={lastWord + 10} text="Who owes who now? 👇" color="#FFFFFF" size={76} top={1420} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const FriendBroke: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
