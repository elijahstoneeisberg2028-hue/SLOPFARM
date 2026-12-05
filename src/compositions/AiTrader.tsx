/**
 * Money Mistakes #2 — "You Trusted AI With Everything". FICTIONAL 3D comedy Short (made-up AI, no real
 * app or company). Same style as #1 (LotteryWinner): 1–3 word captions, pop-up gags, phone screens.
 * Timeline: samples/ai-trader/timeline.json (tools/qwen-voice/build_comedy.py). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts AiTrader out.mp4 --muted --gl=angle --concurrency=1
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {AiTrader3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/AiTrader3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/ai-trader/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const AI_TRADER_FRAMES = TL.end;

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
			<div style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '80%', fontSize: size, lineHeight: 1, color, textTransform: 'uppercase', whiteSpace: 'nowrap', transform: `rotate(${rotate}deg) scale(${s})`, ...(stamp ? {border: `10px solid ${color}`, padding: '6px 26px', borderRadius: 14, background: 'rgba(255,255,255,0.92)', textShadow: 'none'} : outline(12))}}>
				{text}
			</div>
		</div>
	);
};

/** Frame 0 hook: the whole idea before anyone can swipe. */
const HookTitle: React.FC<{frame: number}> = ({frame}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 270, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(-3deg) scale(${1 + 0.03 * Math.sin(frame * 0.3)})`}}>
		<div style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '80%', fontSize: 140, lineHeight: 1, color: '#fff', textTransform: 'uppercase', ...outline(13)}}>You gave AI</div>
		<div style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '80%', fontSize: 132, lineHeight: 1.05, color: YELLOW, textTransform: 'uppercase', ...outline(13)}}>your life savings</div>
	</div>
);

/** A generic social reel over the 3D shot (no real app). */
const PhoneFrame: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const t = back((frame - at) / 7);
	return (
		<AbsoluteFill style={{transform: `translateY(${(1 - t) * 300}px)`}}>
			<div style={{position: 'absolute', left: 150, top: 330, width: 780, height: 1250, borderRadius: 70, border: '22px solid #111', boxShadow: '0 0 0 3000px #B9E6FF, 0 30px 60px rgba(0,0,0,0.35)'}}>
				<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 140, background: 'rgba(255,255,255,0.92)', borderRadius: '48px 48px 0 0', display: 'flex', alignItems: 'center', gap: 18, padding: '30px 30px 0'}}>
					<div style={{width: 70, height: 70, borderRadius: 70, background: 'linear-gradient(135deg,#5FE6FF,#2F8CFF)'}} />
					<div style={{fontFamily: font.sans, fontWeight: 800, fontSize: 40, color: '#111'}}>@ai.millionaire</div>
					<div style={{width: 30, height: 30, borderRadius: 30, background: '#2F8CFF', color: '#fff', fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font.sans}}>✓</div>
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', justifyContent: 'center'}}>
					<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 64, color: '#fff', padding: '6px 22px', background: 'rgba(0,0,0,0.55)', borderRadius: 18}}>AI NEVER LOSES 🤖📈</div>
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 250, background: 'rgba(255,255,255,0.94)', borderRadius: '0 0 48px 48px', padding: '26px 34px', fontFamily: font.sans, color: '#111'}}>
					<div style={{display: 'flex', gap: 26, alignItems: 'center'}}>
						<div style={{width: 46, height: 46, borderRadius: 46, background: RED}} />
						<div style={{width: 46, height: 46, borderRadius: 12, border: '6px solid #111'}} />
						<div style={{fontWeight: 800, fontSize: 38}}>2.4M likes</div>
					</div>
					<div style={{marginTop: 18, fontWeight: 700, fontSize: 44, lineHeight: 1.15}}>
						<b>@ai.millionaire</b> Let AI trade for you. Link in bio.
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};

/** Bank app balance card; rolls from `from` to `to` starting at `roll`. */
const BankApp: React.FC<{frame: number; at: number; from: number; to?: number; roll?: number; tag?: string; tagColor?: string}> = ({frame, at, from, to, roll = 0, tag, tagColor = GREEN}) => {
	const s = back((frame - at) / 6);
	const t = to === undefined ? 0 : Math.max(0, Math.min(1, (frame - roll) / 16));
	const v = to === undefined ? from : from + (to - from) * (1 - Math.pow(1 - t, 3));
	const cents = Math.abs(v) < 100;
	const txt = '$' + v.toLocaleString('en-US', {minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0});
	const bad = to !== undefined && to < from && t >= 1;
	return (
		<div style={{position: 'absolute', left: 120, right: 120, top: 250, transform: `scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, padding: '28px 36px 36px', textAlign: 'center'}}>
				<div style={{fontWeight: 800, fontSize: 36, letterSpacing: '0.12em', color: '#666'}}>MY SAVINGS</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 1.05, color: bad ? RED : '#111', fontVariantNumeric: 'tabular-nums'}}>{txt}</div>
				{tag && (to === undefined || t > 0.4) ? <div style={{display: 'inline-block', marginTop: 6, padding: '8px 24px', borderRadius: 30, background: tagColor, color: '#fff', fontWeight: 900, fontSize: 44}}>{tag}</div> : null}
			</div>
		</div>
	);
};

/** The AI's speech bubble (top of frame). */
const SpeechBubble: React.FC<{frame: number; at: number; text: string}> = ({frame, at, text}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 110, right: 110, top: 280, transform: `scale(${s})`, transformOrigin: 'center bottom'}}>
			<div style={{...card, padding: '30px 40px', textAlign: 'center', fontWeight: 900, fontSize: 72, lineHeight: 1.1}}>{text}</div>
			<div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '34px solid transparent', borderRight: '34px solid transparent', borderTop: '46px solid #111'}} />
		</div>
	);
};

/** Chat with the AI: your complaint, then its reply typed out word by word in sync with the voice. */
const Chat: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	const reply = TL.words.filter((w) => w.scene === 'reply');
	const shown = reply.filter((w) => frame >= w.start - 1).map((w) => w.text);
	const typingDots = shown.length === 0 && frame >= TL.scenes.reply - 6;
	const yes = reply.length ? frame - reply[reply.length - 1]!.end - 4 : -1;
	const bubble = (mine: boolean): React.CSSProperties => ({alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: 700, padding: '20px 30px', borderRadius: 40, background: mine ? '#1F8CFF' : '#E9E9EE', color: mine ? '#fff' : '#111', fontWeight: mine ? 900 : 750, fontSize: mine ? 56 : 50, lineHeight: 1.15});
	return (
		<div style={{position: 'absolute', left: 70, right: 70, top: 230, transform: `scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, padding: '26px 30px 34px', display: 'flex', flexDirection: 'column', gap: 18}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 18, fontWeight: 800, fontSize: 40}}>
					<div style={{width: 58, height: 58, borderRadius: 58, background: 'linear-gradient(135deg,#5FE6FF,#2F8CFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34}}>🤖</div>
					AI Trader
				</div>
				<div style={bubble(true)}>YOU LOST EVERYTHING 😡</div>
				{typingDots ? <div style={{...bubble(false), letterSpacing: '0.2em'}}>{'•'.repeat(1 + (Math.floor(frame / 5) % 3))}</div> : null}
				{shown.length ? <div style={bubble(false)}>{shown.join(' ')}</div> : null}
				{yes > 0 ? (
					<div style={{display: 'flex', gap: 24, justifyContent: 'center', transform: `scale(${back(yes / 6)})`}}>
						{['YES', 'YES'].map((t, i) => (
							<div key={i} style={{padding: '16px 70px', borderRadius: 26, background: GREEN, color: '#fff', fontWeight: 900, fontSize: 58, boxShadow: '0 8px 0 #116B33'}}>{t}</div>
						))}
					</div>
				) : null}
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const flash = shot === 'd2' ? Math.max(0, 1 - (frame - cues.d2 - 4) / 5) * (frame >= cues.d2 + 4 ? 1 : 0) : shot === 'p3' ? Math.max(0, 1 - (frame - cues.p3) / 5) : 0;
	const inChat = frame >= cues.g3;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<AiTrader3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{shot === 'r2' || shot === 'r3' ? <PhoneFrame frame={frame} at={cues.r2} /> : null}

			{shot === 'r1' ? <HookTitle frame={frame} /> : null}
			{shot === 'r3' ? <Pop frame={frame} at={cueOf(TL, 'reel', 'sunglasses')} text="😎 Legit." size={110} top={1010} rotate={5} /> : null}
			{shot === 'd1' ? <BankApp frame={frame} at={cues.d1} from={48000} /> : null}
			{shot === 'd3' ? <Pop frame={frame} at={cues.d3 + 4} text="Emergency fund: $0" color={RED} size={80} top={360} stamp /> : null}
			{shot === 'd4' ? <Pop frame={frame} at={cues.d4 + 2} text="Genius!" size={190} top={300} /> : null}
			{shot === 'u2' ? <BankApp frame={frame} at={cues.u2} from={48000} to={61000} roll={cueOf(TL, 'up', 'twentyseven')} tag="+27% 🚀" /> : null}
			{shot === 's1' ? <SpeechBubble frame={frame} at={cues.s1 + 2} text="I'm 100% confident 😎" /> : null}
			{shot === 'p2' ? <Pop frame={frame} at={cues.p2 + 2} text="-1%" color={RED} size={170} top={340} rotate={6} stamp /> : null}
			{shot === 'x1' ? <Pop frame={frame} at={cues.x1 + 3} text="SELL ALL" color={RED} size={150} top={330} rotate={-5} stamp /> : null}
			{shot === 'x2' ? <Pop frame={frame} at={cueOf(TL, 'sell', 'bottom')} text="Sold at the bottom" color={RED} size={84} top={360} rotate={4} stamp /> : null}
			{shot === 'g1' ? <BankApp frame={frame} at={cues.g1} from={61000} to={12.4} roll={cues.g1 + 4} tag="-99.98%" tagColor={RED} /> : null}
			{shot === 'g2' ? <Pop frame={frame} at={cues.g2 + 3} text="Task completed ✅" color={GREEN} size={92} top={360} rotate={-4} stamp /> : null}
			{inChat ? <Chat frame={frame} at={cues.g3} /> : null}

			{!(frame >= cues.y1) ? <Captions frame={frame} /> : null}
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord + 14 ? (
				<>
					<Pop frame={frame} at={lastWord + 14} text="Money Mistake #2" color={RED} size={92} top={1240} rotate={-5} stamp />
					<Pop frame={frame} at={lastWord + 26} text="Follow for #3 👉" size={84} top={1420} rotate={3} />
				</>
			) : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const AiTrader: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
