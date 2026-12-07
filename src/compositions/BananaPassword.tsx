/**
 * Money Mistakes #8 — "Your Bitcoin Password Was on a Banana". FICTIONAL 3D comedy Short (made-up characters;
 * no real people, brands or places; no real-world finance claims).
 * Timeline: samples/banana/timeline.json (tools/qwen-voice/build_comedy.py, number words hand-fixed). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts BananaPassword out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {DARK, Banana3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Banana3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/banana/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BANANA_FRAMES = TL.end;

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

/** The running counter: what your locked Bitcoin is worth (then what's left after the monkey's shopping). */
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const spendFrom = cueOf(TL, 'buys', 'bananas');
	const spendTo = cueOf(TL, 'every', 'earth') + 4;
	const looping = shot === 'lp' || shot === 'lp2';
	const spent = !looping && frame >= spendFrom;
	const v = looping ? 4e9 : spent ? Math.round(4e9 * (1 - Math.min(1, (frame - spendFrom) / Math.max(1, spendTo - spendFrom)))) : 4e9;
	const zero = spent && v === 0;
	const big = shot === 'h1' || shot === 'h2' || shot === 'lp2';
	const pop = 1 + 0.3 * Math.max(0, 1 - (frame - (zero ? spendTo : spent ? spendFrom : 0)) / 6);
	const label = spent ? '💸 LEFT' : '🔒 LOCKED';
	if (big)
		return (
			<div style={{position: 'absolute', left: 0, right: 0, top: 260, display: 'flex', justifyContent: 'center'}}>
				<div style={{...card, borderRadius: 22, padding: '14px 30px 18px', textAlign: 'center', transform: 'rotate(-2.5deg)'}}>
					<div style={{fontWeight: 900, fontSize: 46, letterSpacing: '0.08em', color: '#555'}}>🔒 YOUR BITCOIN</div>
					<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 120, lineHeight: 1.05, color: GREEN}}>$4,000,000,000</div>
					<div style={{fontWeight: 900, fontSize: 44, color: RED}}>PASSWORD: ON A BANANA 🍌</div>
				</div>
			</div>
		);
	return (
		<div style={{position: 'absolute', right: 48, top: 236, transform: `rotate(3deg) scale(${pop})`, transformOrigin: 'right top', padding: '10px 22px', borderRadius: 18, background: spent ? RED : '#111', border: '5px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)', fontFamily: font.sans, fontWeight: 900, fontSize: 44, color: '#fff', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
			{label}: ${v.toLocaleString('en-US')}
		</div>
	);
};

const Receipt: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 150, right: 150, top: 300, transform: `rotate(2.5deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 14, padding: '16px 30px 20px', fontFamily: '"Courier New", monospace'}}>
				<div style={{textAlign: 'center', fontWeight: 900, fontSize: 38, letterSpacing: '0.2em', color: '#666'}}>RECEIPT</div>
				<div style={{borderTop: '4px dashed #111', margin: '8px 0 10px'}} />
				<div style={{fontWeight: 900, fontSize: 50}}>1 × MONKEY 🐒</div>
				<div style={{fontWeight: 900, fontSize: 30, color: '#666'}}>(contains: your password)</div>
				<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 100, lineHeight: 1.1, color: RED, textAlign: 'center'}}>$2,000,000</div>
			</div>
		</div>
	);
};

const Bill: React.FC<{frame: number; at: number; amount: string; title: string}> = ({frame, at, amount, title}) => {
	const s = back((frame - at) / 5);
	return (
		<div style={{position: 'absolute', left: 170, right: 170, top: 300, transform: `rotate(-4deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 18, padding: '14px 24px 18px', textAlign: 'center'}}>
				<div style={{background: '#111', color: '#fff', fontWeight: 900, fontSize: 36, letterSpacing: '0.1em', borderRadius: 10, padding: '4px 0'}}>{title}</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 104, lineHeight: 1.15}}>{amount}</div>
				<div style={{fontWeight: 800, fontSize: 32, color: '#666'}}>payable in bananas only</div>
			</div>
		</div>
	);
};

const FactCard: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 120, right: 120, top: 300, transform: `rotate(-2deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 20, padding: '14px 26px 18px', textAlign: 'center', background: '#FFFBE6'}}>
				<div style={{fontWeight: 900, fontSize: 40, letterSpacing: '0.12em', color: GREEN}}>✅ REAL FACT</div>
				<div style={{fontWeight: 900, fontSize: 56, lineHeight: 1.15}}>Millions of Bitcoin are lost forever 🔒</div>
				<div style={{fontWeight: 800, fontSize: 34, color: '#666', marginTop: 4}}>(forgotten passwords, lost drives)</div>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const earthAt = cueOf(TL, 'every', 'earth');
	const eatsAt = cueOf(TL, 'eat', 'eats') + 2;
	const flash = shot === 'every' && frame >= earthAt ? Math.max(0, 1 - (frame - earthAt) / 6) : shot === 'eat' && frame >= eatsAt ? Math.max(0, 1 - (frame - eatsAt) / 5) * 0.5 : 0;
	const dark = DARK[shot] ?? 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<Banana3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{dark > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,${0.75 * dark}) 100%)`}} /> : null}

			{shot === 'h2' ? <Pop frame={frame} at={cueOf(TL, 'hook', 'banana') + 1} text="✍️ p4ssw0rd!" color="#FFFFFF" size={96} top={620} rotate={-6} /> : null}
			{shot === 'eat' ? <Pop frame={frame} at={eatsAt} text="*CHOMP*" size={150} top={380} rotate={6} /> : null}
			{shot === 'buy' ? <Receipt frame={frame} at={cueOf(TL, 'buy', 'buy') + 1} /> : null}
			{shot === 'talk' ? <Pop frame={frame} at={cueOf(TL, 'talk', 'talk') + 1} text="🐒 …" color="#FFFFFF" size={130} top={380} rotate={-3} /> : null}
			{shot === 'law' ? <Pop frame={frame} at={cueOf(TL, 'lawyer', 'lawyer') + 1} text="⚖️ LAWYER" size={120} top={380} rotate={-4} /> : null}
			{shot === 'bill' ? <Bill frame={frame} at={cueOf(TL, 'bill', 'bills') + 1} title="LEGAL FEES" amount="🍌 × 9,000" /> : null}
			{shot === 'owe' ? <Pop frame={frame} at={cueOf(TL, 'owe', 'bananas') + 1} text="🍌 DELIVERED" color={RED} size={100} top={420} rotate={-5} stamp /> : null}
			{shot === 'dark' ? <Pop frame={frame} at={cueOf(TL, 'dark', 'three') + 1} text="3:00 AM" color="#FFFFFF" size={90} top={380} rotate={0} /> : null}
			{shot === 'buys' ? <Pop frame={frame} at={cueOf(TL, 'buys', 'bananas') + 1} text="🛒 BUY ALL BANANAS" color={GREEN} size={84} top={400} rotate={-4} stamp /> : null}
			{shot === 'every' ? <Pop frame={frame} at={earthAt + 2} text="SOLD OUT 🍌" color={RED} size={120} top={420} rotate={-6} stamp /> : null}
			{shot === 'fact' ? <FactCard frame={frame} at={cueOf(TL, 'fact', 'millions')} /> : null}

			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord + 10 ? <Pop frame={frame} at={lastWord + 10} text="Where would YOU hide it? 👇" color="#FFFFFF" size={72} top={1420} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const BananaPassword: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
