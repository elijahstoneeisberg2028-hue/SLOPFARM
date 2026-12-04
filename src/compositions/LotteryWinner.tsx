/**
 * Sample comedy Short (not an episode): "Money Mistakes #1 — The Lottery Winner". FICTIONAL 3D sketch in a bright,
 * fast style (punchy 1–3 word captions, pop-up gags, phone screens). Not the documentary look.
 * Timeline (scene + word frames, caption pages) comes from the narration:
 * samples/lottery-winner/timeline.json. Audio is mixed and muxed by ffmpeg.
 * Render: npx remotion render src/index.ts LotteryWinner out.mp4 --gl=angle --concurrency=1
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {LotteryWinner3D, cueOf, shotAt, shotCues, type LotteryTimeline} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/lottery-winner/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as LotteryTimeline & {pages: Page[]};
export const LOTTERY_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	const x = Math.max(0, Math.min(1, t));
	return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Big, chunky captions: 1–3 words, white with a black outline, key words in yellow/red, pop in. */
const Captions: React.FC<{frame: number}> = ({frame}) => {
	const page = TL.pages.find((p) => frame >= p.start && frame < p.end);
	if (!page) return null;
	const pop = back((frame - page.start + 1) / 4);
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 1215, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 26px', transform: `scale(${0.7 + 0.3 * pop})`, transformOrigin: 'center top'}}>
			{page.words.map((w, i) => (
				<span
					key={i}
					style={{
						fontFamily: font.sans,
						fontWeight: 850,
						fontStretch: '82%',
						fontSize: 104,
						lineHeight: 1.02,
						letterSpacing: '0.005em',
						textTransform: 'uppercase',
						color: w.emphasis === 'crimson' ? RED : w.emphasis === 'gold' ? YELLOW : '#FFFFFF',
						...outline(11),
					}}
				>
					{w.text.replace(/[.,!?]+$/, '')}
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
			<div
				style={{
					fontFamily: font.sans,
					fontWeight: 850,
					fontStretch: '80%',
					fontSize: size,
					lineHeight: 1,
					color,
					textTransform: 'uppercase',
					transform: `rotate(${rotate}deg) scale(${s})`,
					...(stamp ? {border: `10px solid ${color}`, padding: '6px 26px', borderRadius: 14, background: 'rgba(255,255,255,0.9)', textShadow: 'none'} : outline(12)),
				}}
			>
				{text}
			</div>
		</div>
	);
};

/** A phone screen over the 3D shot (generic social app; no real brand). */
const PhoneFrame: React.FC<{frame: number; at: number; handle: string; caption: string; likes: string}> = ({frame, at, handle, caption, likes}) => {
	const t = back((frame - at) / 7);
	return (
		<AbsoluteFill style={{transform: `translateY(${(1 - t) * 300}px)`}}>
			<div style={{position: 'absolute', left: 150, top: 330, width: 780, height: 1250, borderRadius: 70, border: '22px solid #111', boxShadow: '0 0 0 3000px #FFB8D1, 0 30px 60px rgba(0,0,0,0.35)'}}>
				<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 140, background: 'rgba(255,255,255,0.92)', borderRadius: '48px 48px 0 0', display: 'flex', alignItems: 'center', gap: 18, padding: '30px 30px 0'}}>
					<div style={{width: 70, height: 70, borderRadius: 70, background: 'linear-gradient(135deg,#F2B705,#E5383B)'}} />
					<div style={{fontFamily: font.sans, fontWeight: 800, fontSize: 40, color: '#111'}}>{handle}</div>
					<div style={{width: 30, height: 30, borderRadius: 30, background: '#2F8CFF', color: '#fff', fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font.sans}}>✓</div>
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 250, background: 'rgba(255,255,255,0.94)', borderRadius: '0 0 48px 48px', padding: '26px 34px', fontFamily: font.sans, color: '#111'}}>
					<div style={{display: 'flex', gap: 26, alignItems: 'center'}}>
						<div style={{width: 46, height: 46, borderRadius: 46, background: RED}} />
						<div style={{width: 46, height: 46, borderRadius: 12, border: '6px solid #111'}} />
						<div style={{fontWeight: 800, fontSize: 38}}>{likes} likes</div>
					</div>
					<div style={{marginTop: 18, fontWeight: 700, fontSize: 44, lineHeight: 1.15}}>
						<b>{handle}</b> {caption}
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};

/** A text-message thread with the boss: "I QUIT. I'M RICH." pops in on "By text". */
const QuitChat: React.FC<{frame: number; at: number; reply: number}> = ({frame, at, reply}) => {
	const card = back((frame - at) / 6);
	const r = frame >= reply ? back((frame - reply) / 5) : 0;
	const bubble = (mine: boolean): React.CSSProperties => ({
		alignSelf: mine ? 'flex-end' : 'flex-start',
		maxWidth: 620,
		padding: '20px 30px',
		borderRadius: 40,
		background: mine ? '#1F8CFF' : '#E9E9EE',
		color: mine ? '#fff' : '#111',
		fontWeight: mine ? 900 : 700,
		fontSize: mine ? 58 : 46,
	});
	return (
		<div style={{position: 'absolute', left: 90, right: 90, top: 250, transform: `scale(${card})`, transformOrigin: 'center top'}}>
			<div style={{background: '#fff', borderRadius: 44, border: '6px solid #111', boxShadow: '0 12px 0 #111', padding: '26px 30px 34px', fontFamily: font.sans, display: 'flex', flexDirection: 'column', gap: 18}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 18, fontWeight: 800, fontSize: 40, color: '#111'}}>
					<div style={{width: 58, height: 58, borderRadius: 58, background: '#9AA0A6'}} />
					Boss
				</div>
				<div style={bubble(false)}>It&apos;s Monday. Where are you??</div>
				{r > 0 ? <div style={{...bubble(true), transform: `scale(${r})`, transformOrigin: 'right center'}}>I QUIT. I&apos;M RICH.</div> : null}
			</div>
		</div>
	);
};

/** The wallet app, refreshed over and over: still $50,000. */
const RefreshApp: React.FC<{frame: number; at: number; forty: number}> = ({frame, at, forty}) => {
	const card = back((frame - at) / 6);
	const n = frame < forty ? 1 + Math.floor(Math.max(0, frame - at) / 12) : Math.min(40, 3 + Math.floor((frame - forty) * 2.6));
	const jolt = frame >= forty && n < 40 ? Math.sin(frame * 2.1) * 6 : 0;
	return (
		<div style={{position: 'absolute', left: 120, right: 120, top: 250, transform: `scale(${card}) rotate(${jolt * 0.15}deg)`, transformOrigin: 'center top'}}>
			<div style={{background: '#fff', borderRadius: 44, border: '6px solid #111', boxShadow: '0 12px 0 #111', padding: '28px 36px 36px', fontFamily: font.sans, textAlign: 'center', color: '#111'}}>
				<div style={{fontWeight: 800, fontSize: 36, letterSpacing: '0.12em', color: '#666'}}>MY WALLET</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 1.05, color: RED, fontVariantNumeric: 'tabular-nums'}}>$50,000</div>
				<div style={{fontWeight: 900, fontSize: 44, color: RED}}>-95%</div>
				<div style={{marginTop: 18, display: 'inline-block', padding: '10px 26px', borderRadius: 30, background: '#111', color: '#fff', fontWeight: 900, fontSize: 40, fontVariantNumeric: 'tabular-nums'}}>REFRESHED ×{n}</div>
			</div>
		</div>
	);
};

/** The bus-stop departure board. */
const BusBoard: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const t = frame - at;
	if (t < 0) return null;
	const s = 1 + 0.5 * Math.max(0, 1 - t / 5);
	const blink = Math.floor(t / 8) % 2 === 0;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center'}}>
			<div style={{transform: `scale(${s}) rotate(-3deg)`, background: '#111', border: '8px solid #333', borderRadius: 24, padding: '22px 44px', fontFamily: 'monospace', fontWeight: 900, fontSize: 76, letterSpacing: '0.06em', color: '#FF9F1C', textShadow: '0 0 18px rgba(255,159,28,0.7)'}}>
				NEXT BUS: <span style={{color: RED, opacity: blink ? 1 : 0.35}}>DELAYED</span>
			</div>
		</div>
	);
};

/** $1,000,000 → $50,000, rolling down. */
const Counter: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const t = Math.max(0, Math.min(1, (frame - at) / 18));
	const v = Math.round((1_000_000 - 950_000 * (1 - Math.pow(1 - t, 3))) / 1000) * 1000;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center'}}>
			<div style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '80%', fontSize: 170, color: t >= 1 ? RED : '#FFFFFF', fontVariantNumeric: 'tabular-nums', transform: `rotate(-3deg) scale(${t >= 1 ? 1 + 0.25 * Math.max(0, 1 - (frame - at - 18) / 6) : 1})`, ...outline(12)}}>
				${v.toLocaleString('en-US')}
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const million = cueOf(TL, 'win', 'million');
	const lastWord = TL.words[TL.words.length - 1].end;
	const flash = shot === 'cr1' ? Math.max(0, 1 - (frame - cues.cr1) / 5) : frame >= million && frame < million + 5 ? 1 - (frame - million) / 5 : 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<LotteryWinner3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{shot === 'inf1' ? <PhoneFrame frame={frame} at={cues.inf1} handle="@crypto.king" caption="Quit your 9 to 5. DM me." likes="1.2M" /> : null}
			{shot === 'af1' ? <PhoneFrame frame={frame} at={cues.af1} handle="@crypto.king" caption="BUY THE DIP!! Stay strong." likes="3.4M" /> : null}

			{/* gags */}
			{shot === 'win1' ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center'}}>
					<div style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '80%', fontSize: 190, color: YELLOW, transform: `rotate(-4deg) scale(${1 + 0.035 * Math.sin(frame * 0.3) + (frame >= million ? 0.3 * Math.max(0, 1 - (frame - million) / 7) : 0)})`, ...outline(13)}}>$1,000,000</div>
				</div>
			) : null}
			{shot === 'inf4' ? <Pop frame={frame} at={cues.inf4 + 6} text="Qualifications: 0" color={RED} size={84} top={360} stamp /> : null}
			{shot === 'inv3' ? <Pop frame={frame} at={cues.inv3 + 2} text="Genius!" size={190} top={300} /> : null}
			{shot === 'cr2' ? <Counter frame={frame} at={cues.cr2 + 4} /> : null}
			{shot === 'win4' ? <QuitChat frame={frame} at={cues.win4} reply={cueOf(TL, 'quit', 'by')} /> : null}
			{shot === 'cr4' ? <RefreshApp frame={frame} at={cues.cr4} forty={cueOf(TL, 'refresh', 'forty')} /> : null}
			{shot === 'af4' ? <BusBoard frame={frame} at={cueOf(TL, 'late', 'late')} /> : null}
			{shot === 'cr3' ? <Pop frame={frame} at={cues.cr3 + 1} text="Ouch." color={RED} size={170} top={340} rotate={6} stamp /> : null}

			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord ? <Pop frame={frame} at={lastWord + 2} text="Money Mistake #1" color={RED} size={96} top={620} rotate={-5} stamp /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const LotteryWinner: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
