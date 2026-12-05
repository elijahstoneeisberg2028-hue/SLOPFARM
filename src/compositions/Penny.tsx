/**
 * Money Mistakes #4 — "The Penny". FICTIONAL 3D comedy Short (made-up characters, no real people or brands).
 * Penny doubling is exact maths: 1¢ on day 1, ×2 every day → day 31 = $10,737,418.24.
 * Timeline: samples/penny/timeline.json (tools/qwen-voice/build_comedy.py). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts Penny out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Penny3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Penny3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/penny/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const PENNY_FRAMES = TL.end;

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
const money = (v: number) => '$' + v.toLocaleString('en-US', {minimumFractionDigits: v < 1000 ? 2 : 0, maximumFractionDigits: v < 1000 ? 2 : 0});
const penny = (day: number) => 0.01 * Math.pow(2, day - 1);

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

/** Frame 0 hook: the choice, before anyone can swipe. */
const HookTitle: React.FC<{frame: number}> = ({frame}) => {
	const wob = 1 + 0.03 * Math.sin(frame * 0.3);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 245, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(-3deg) scale(${wob})`}}>
			<div style={big(176, GREEN, 15)}>$1,000,000</div>
			<div style={{...big(74, '#fff', 10), margin: '6px 0'}}>or</div>
			<div style={big(118, YELLOW, 13)}>1¢ doubled daily</div>
			<div style={{marginTop: 18, padding: '8px 30px', borderRadius: 20, background: RED, ...big(70, '#fff', 0), textShadow: 'none', boxShadow: '0 8px 0 #111', border: '5px solid #111'}}>Which one?</div>
		</div>
	);
};

/** The running scoreboard: you vs your friend, with the day counter. */
const DAYS: Partial<Record<Shot, number>> = {d1: 1, d1b: 1, j1: 10, j2: 20, sf: 20, n1: 27, n2: 27, t1: 28, p1: 28, m1: 31, m2: 31, w1: 31, e1: 31};
const Scoreboard: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>}> = ({frame, shot, cues}) => {
	const day = DAYS[shot] ?? 1;
	let v = penny(day);
	if (shot === 't1') v = penny(27);
	if (shot === 'p1') v = penny(27) + (penny(28) - penny(27)) * Math.min(1, Math.max(0, (frame - cues.p1 - 2) / 14));
	if (shot === 'm1') v = penny(28);
	if (shot === 'm2') v = penny(28) + (penny(31) - penny(28)) * (1 - Math.pow(1 - Math.min(1, Math.max(0, (frame - cues.m2) / 20)), 3));
	const passed = v > 1_000_000;
	const s = back((frame - cues.d1) / 6);
	const dayPop = 1 + 0.25 * Math.max(0, 1 - (frame - cues[shot]) / 6);
	const col = (who: string, emoji: string, val: string, color: string, win: boolean) => (
		<div style={{flex: 1, textAlign: 'center', padding: '12px 8px', borderRadius: 26, background: win ? '#E9FBEF' : '#fff'}}>
			<div style={{fontWeight: 900, fontSize: 38, letterSpacing: '0.1em', color: '#555'}}>
				{emoji} {who}
			</div>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: val.length > 11 ? 66 : 78, lineHeight: 1.05, color, fontVariantNumeric: 'tabular-nums'}}>{val}</div>
			{win ? <div style={{fontWeight: 900, fontSize: 30, color: GREEN}}>WINNING 👑</div> : <div style={{height: 36}} />}
		</div>
	);
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 268, transform: `scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{position: 'absolute', left: '50%', top: -34, transform: `translateX(-50%) rotate(-2deg) scale(${dayPop})`, zIndex: 2, padding: '6px 26px', borderRadius: 16, background: RED, border: '5px solid #111', boxShadow: '0 6px 0 #111', fontFamily: font.sans, fontWeight: 900, fontSize: 48, color: '#fff', whiteSpace: 'nowrap'}}>📅 DAY {day}</div>
			<div style={{...card, display: 'flex', gap: 10, padding: '30px 14px 12px'}}>
				{col('YOU', '😎', '$1,000,000', passed ? RED : '#111', !passed)}
				{col('FRIEND', '🪙', money(v), passed ? GREEN : '#111', passed)}
			</div>
		</div>
	);
};

/** "Turns out it's a long month": a calendar with a bonus 31st. */
const Calendar: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 80, right: 560, top: 560, transform: `scale(${s}) rotate(-5deg)`, transformOrigin: 'center center'}}>
			<div style={{...card, borderRadius: 22, overflow: 'hidden', padding: 0, textAlign: 'center'}}>
				<div style={{background: RED, color: '#fff', fontWeight: 900, fontSize: 40, padding: '8px 0', letterSpacing: '0.12em'}}>THIS MONTH</div>
				<div style={{position: 'relative', fontWeight: 900, fontSize: 170, lineHeight: 1.1}}>
					31
					<div style={{position: 'absolute', left: '50%', top: '50%', width: 230, height: 170, transform: 'translate(-50%,-50%) rotate(-8deg)', border: `10px solid ${RED}`, borderRadius: '50%'}} />
				</div>
				<div style={{fontWeight: 900, fontSize: 36, color: RED, paddingBottom: 10}}>BONUS DAY 😬</div>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const flash = shot === 'p1' ? Math.max(0, 1 - (frame - cues.p1) / 6) : shot === 'm2' ? Math.max(0, 1 - (frame - cues.m2) / 6) : 0;
	const dark = shot === 't1' ? Math.min(0.35, (frame - cues.t1) / 40) : 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<Penny3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{dark > 0 ? <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, transparent 30%, rgba(0,0,0,${dark * 2}) 100%)`}} /> : null}

			{shot === 'o1' ? <HookTitle frame={frame} /> : null}
			{shot === 'o2' ? <Pop frame={frame} at={cueOf(TL, 'offer', 'doubles')} text="×2 every day" size={120} top={330} rotate={-5} /> : null}
			{shot === 'f2' ? <Pop frame={frame} at={cueOf(TL, 'friend', 'tiny') + 3} text="Max security 🔒" color={RED} size={76} top={330} rotate={-4} stamp /> : null}
			{frame >= cues.d1 ? <Scoreboard frame={frame} shot={shot} cues={cues} /> : null}
			{shot === 'd1b' ? <Pop frame={frame} at={cues.d1b + 3} text="🤕 Pulled muscle" color={RED} size={76} top={1010} rotate={5} stamp /> : null}
			{shot === 'sf' ? <Pop frame={frame} at={cueOf(TL, 'safe', 'medium') + 3} text="Medium safe 🔒" color={RED} size={96} top={930} rotate={4} stamp /> : null}
			{shot === 'n2' ? <Pop frame={frame} at={cueOf(TL, 'd27', 'name') + 4} text="Very original 🏆" size={84} top={930} rotate={-4} /> : null}
			{shot === 'm1' ? <Calendar frame={frame} at={cueOf(TL, 'd31', 'turns') + 2} /> : null}
			{shot === 'w1' ? <Pop frame={frame} at={cues.w1 + 1} text="WHAT?!" size={260} top={860} rotate={-6} /> : null}
			{shot === 'e1' ? <Pop frame={frame} at={cueOf(TL, 'end', 'jet') + 2} text="SOLD 🏷️" color={RED} size={130} top={570} rotate={-5} stamp /> : null}

			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord + 14 ? (
				<>
					<Pop frame={frame} at={lastWord + 14} text="Money Mistake #4" color={RED} size={92} top={1240} rotate={-5} stamp />
					<Pop frame={frame} at={lastWord + 26} text="Follow for #5 👉" size={84} top={1420} rotate={3} />
				</>
			) : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const Penny: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
