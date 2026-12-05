/**
 * Money Mistakes #3 — "Broke in 2010". FICTIONAL 3D comedy Short (made-up characters, no real person, app or
 * brand; prices illustrative). Same style as #1/#2: 1–3 word captions, pop-up gags, cards.
 * Timeline: samples/broke-2010/timeline.json (tools/qwen-voice/build_comedy.py). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts Broke2010 out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Broke2010_3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/Broke2010_3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/broke-2010/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BROKE_2010_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const GREEN = '#22C55E';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	const x = Math.max(0, Math.min(1, t));
	return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const card: React.CSSProperties = {background: '#fff', borderRadius: 44, border: '6px solid #111', boxShadow: '0 12px 0 #111', fontFamily: font.sans, color: '#111'};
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

/** Frame 0 hook: the whole premise before anyone can swipe ("2026" crossed out, "2010" stamped). */
const HookTitle: React.FC<{frame: number}> = ({frame}) => {
	const wob = 1 + 0.03 * Math.sin(frame * 0.3);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(-3deg) scale(${wob})`}}>
			<div style={{position: 'relative', ...big(84, '#fff', 10), opacity: 0.95}}>
				2026
				<div style={{position: 'absolute', left: -14, right: -14, top: '46%', height: 14, background: RED, transform: 'rotate(-8deg)', borderRadius: 8, border: '3px solid #000'}} />
			</div>
			<div style={{...big(250, YELLOW, 16), marginTop: 4}}>2010</div>
			<div style={{...big(104, '#fff', 12), marginTop: 6}}>to buy Bitcoin</div>
		</div>
	);
};

/** Year chip in the top-right corner. */
const YearChip: React.FC<{year: string; flip: number}> = ({year, flip}) => (
	<div style={{position: 'absolute', right: 60, top: 100, padding: '8px 22px', borderRadius: 14, background: '#fff', border: '5px solid #111', boxShadow: '0 6px 0 #111', fontFamily: font.sans, fontWeight: 900, fontSize: 46, color: year === '2010' ? '#C2410C' : '#1F6FD6', transform: `rotate(2deg) scaleY(${flip})`}}>
		📅 {year}
	</div>
);

/** "My pockets" balance card. */
const PocketCard: React.FC<{frame: number; at: number}> = ({frame, at}) => (
	<div style={{position: 'absolute', left: 150, right: 150, top: 260, transform: `scale(${back((frame - at) / 6)}) rotate(-2deg)`, transformOrigin: 'center top'}}>
		<div style={{...card, padding: '24px 36px 30px', textAlign: 'center'}}>
			<div style={{fontWeight: 800, fontSize: 36, letterSpacing: '0.12em', color: '#666'}}>MY POCKETS</div>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 170, lineHeight: 1.05, color: RED, fontVariantNumeric: 'tabular-nums'}}>$0.00</div>
			<div style={{fontWeight: 800, fontSize: 42, color: '#555'}}>+ 1 moth 🦋</div>
		</div>
	</div>
);

/** Flashback to future-you's (equally broke) life. */
const Flashback: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	const row = (emoji: string, text: string, color = '#111') => (
		<div style={{display: 'flex', alignItems: 'center', gap: 22, fontWeight: 850, fontSize: 52, color}}>
			<span style={{fontSize: 64}}>{emoji}</span>
			{text}
		</div>
	);
	return (
		<div style={{position: 'absolute', left: 110, right: 110, top: 250, transform: `scale(${s}) rotate(2deg)`, transformOrigin: 'center top'}}>
			<div style={{...card, background: '#F2EEE6', padding: '24px 40px 32px', display: 'flex', flexDirection: 'column', gap: 12}}>
				<div style={{fontWeight: 900, fontSize: 40, letterSpacing: '0.14em', color: '#777'}}>MEANWHILE IN 2026</div>
				{row('🍜', 'Noodles. Again.')}
				{row('📬', 'FINAL NOTICE', RED)}
				{row('💳', 'Card declined', RED)}
			</div>
		</div>
	);
};

/** The customer's speech bubble (top of frame). */
const SpeechBubble: React.FC<{frame: number; at: number; text: string}> = ({frame, at, text}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 120, right: 120, top: 280, transform: `scale(${s})`, transformOrigin: 'center bottom'}}>
			<div style={{...card, padding: '30px 40px', textAlign: 'center', fontWeight: 900, fontSize: 76, lineHeight: 1.1}}>{text}</div>
			<div style={{width: 0, height: 0, marginLeft: '62%', borderLeft: '34px solid transparent', borderRight: '34px solid transparent', borderTop: '46px solid #111'}} />
		</div>
	);
};

/** Buffering wheel over the hero's head while he "thinks". */
const Thinking: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 5);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 290, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, transform: `scale(${s})`}}>
			<div style={{width: 150, height: 150, borderRadius: 150, border: '22px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', transform: `rotate(${frame * 22}deg)`, boxShadow: '0 0 0 6px rgba(0,0,0,0.25)'}} />
			<div style={{...card, padding: '14px 30px', fontWeight: 900, fontSize: 58}}>10,000 × 8¢ = $800 🤔</div>
		</div>
	);
};

/** "Breaking news" card back in the present. */
const News: React.FC<{frame: number; at: number; worthAt: number}> = ({frame, at, worthAt}) => {
	const s = back((frame - at) / 6);
	const w = frame - worthAt;
	return (
		<div style={{position: 'absolute', left: 70, right: 70, top: 240, transform: `scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, overflow: 'hidden', padding: 0}}>
				<div style={{background: RED, color: '#fff', fontWeight: 900, fontSize: 44, letterSpacing: '0.12em', padding: '12px 32px'}}>● BREAKING</div>
				<div style={{padding: '22px 34px 28px', fontWeight: 900, fontSize: 64, lineHeight: 1.08}}>LEMONADE STAND TURNED DOWN ₿10,000 IN 2010</div>
				{w >= 0 ? (
					<div style={{margin: '0 34px 30px', padding: '14px 24px', borderRadius: 22, background: '#111', color: YELLOW, fontWeight: 900, fontSize: 54, textAlign: 'center', transform: `scale(${back(w / 5)})`}}>WORTH TODAY: HUNDREDS OF MILLIONS 💸</div>
				) : null}
			</div>
		</div>
	);
};

/** Receipt for the "time machine". */
const Receipt: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	const line = (a: string, b: string, color = '#111') => (
		<div style={{display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 46, color}}>
			<span>{a}</span>
			<span>{b}</span>
		</div>
	);
	return (
		<div style={{position: 'absolute', left: 170, right: 170, top: 250, transform: `scale(${s}) rotate(-3deg)`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 10, padding: '22px 34px 28px', fontFamily: '"Courier New", monospace', display: 'flex', flexDirection: 'column', gap: 8}}>
				<div style={{textAlign: 'center', fontWeight: 900, fontSize: 44, letterSpacing: '0.2em'}}>RECEIPT</div>
				<div style={{borderTop: '4px dashed #999', margin: '4px 0'}} />
				{line('Time machine', '$40')}
				{line('(used, 1 owner)', '')}
				{line('Refunds', 'NO', RED)}
				<div style={{borderTop: '4px dashed #999', margin: '4px 0'}} />
				{line('LEFT', '$0.00', RED)}
			</div>
		</div>
	);
};

/** A one-slide pitch deck; the punchline appears on "lemons". */
const PitchDeck: React.FC<{frame: number; at: number; reveal: number}> = ({frame, at, reveal}) => {
	const s = back((frame - at) / 6);
	const r = frame - reveal;
	return (
		<div style={{position: 'absolute', left: 90, right: 90, top: 240, transform: `scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 18, padding: 0, overflow: 'hidden'}}>
				<div style={{display: 'flex', justifyContent: 'space-between', background: '#1F2937', color: '#fff', fontWeight: 800, fontSize: 36, padding: '12px 26px'}}>
					<span>📊 PITCH DECK</span>
					<span>Slide 1 of 1</span>
				</div>
				<div style={{height: 330, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFFBEA'}}>
					{r >= 0 ? <div style={{...big(132, YELLOW, 12), transform: `scale(${back(r / 6)}) rotate(-3deg)`}}>LEMONS. 🍋</div> : <div style={{fontWeight: 700, fontSize: 40, color: '#aaa'}}>click to add title</div>}
				</div>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const flash = shot === 't1' ? (frame >= 2 && frame < 8 ? (Math.floor(frame / 2) % 2 ? 0.25 : 0.7) : 0) : shot === 'x1' ? Math.max(0, 1 - (frame - cues.x1) / 5) : shot === 'n1' ? Math.max(0, 1 - (frame - cues.n1) / 6) : 0;
	const in2010 = frame < cues.n1;
	const yearFlip = Math.min(1, Math.abs(frame - cues.n1) / 4);
	return (
		<AbsoluteFill style={{background: '#FFE0B0'}}>
			<AbsoluteFill>
				<Broke2010_3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{in2010 ? <AbsoluteFill style={{background: 'rgba(255,170,60,0.08)', mixBlendMode: 'multiply'}} /> : null}

			{shot === 't1' ? <HookTitle frame={frame} /> : null}
			{shot === 'c1' ? <Pop frame={frame} at={cueOf(TL, 'cheap', 'eight') + 2} text="8¢?!" size={220} top={300} rotate={-6} /> : null}
			{shot === 'b2' ? <PocketCard frame={frame} at={cues.b2 + 2} /> : null}
			{shot === 'b3' ? <Flashback frame={frame} at={cues.b3 + 2} /> : null}
			{shot === 'f1' ? <Receipt frame={frame} at={cues.f1 + 2} /> : null}
			{shot === 'f2' ? <Pop frame={frame} at={cues.f2 + 8} text="Comes with a sock 🧦" size={84} top={330} rotate={4} /> : null}
			{shot === 'p1' || shot === 'p2' ? <PitchDeck frame={frame} at={cues.p1 + 2} reveal={cueOf(TL, 'pitch', 'lemons')} /> : null}
			{shot === 'a2' ? <Pop frame={frame} at={cueOf(TL, 'series', 'series') + 2} text="Series A: $4 🎉" color={GREEN} size={110} top={1000} rotate={-4} stamp /> : null}
			{shot === 's2' ? <Pop frame={frame} at={cueOf(TL, 'biz', 'startup') + 2} text="Valuation: $1B 🦄" color={GREEN} size={92} top={1000} rotate={-4} stamp /> : null}
			{shot === 'k2' ? <SpeechBubble frame={frame} at={cues.k2 + 2} text="Bitcoin OK? 🤓" /> : null}
			{shot === 'th' ? <Thinking frame={frame} at={cues.th + 2} /> : null}
			{shot === 'x1' ? <Pop frame={frame} at={cues.x1 + 3} text="CASH ONLY" color={RED} size={170} top={320} rotate={-6} stamp /> : null}
			{shot === 'n1' || shot === 'n2' ? <News frame={frame} at={cues.n1 + 10} worthAt={cueOf(TL, 'back', 'hundreds')} /> : null}
			{shot === 'e1' ? <Pop frame={frame} at={cueOf(TL, 'end', 'survived') + 2} text="Revenue: $14 🍋" color={GREEN} size={96} top={960} rotate={-3} stamp /> : null}

			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.65}} /> : null}
			{frame >= lastWord + 14 ? (
				<>
					<Pop frame={frame} at={lastWord + 14} text="Money Mistake #3" color={RED} size={92} top={1240} rotate={-5} stamp />
					<Pop frame={frame} at={lastWord + 26} text="Follow for #4 👉" size={84} top={1420} rotate={3} />
				</>
			) : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
			<YearChip year={in2010 ? '2010' : '2026'} flip={yearFlip} />
		</AbsoluteFill>
	);
};

export const Broke2010: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#FFE0B0'}} />;
};
