/**
 * Money Mistakes #11 — "Santa Under Oath". FICTIONAL 3D comedy Short (folklore characters only; no real people,
 * brands or companies named; no real-world finance claims).
 * Timeline: samples/santa/timeline.json (tools/qwen-voice/build_comedy.py, pages regrouped). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts SantaOath out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {SET, Santa3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/Santa3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/santa/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const SANTA_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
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

const at = (scene: string, word: string) => cueOf(TL, scene, word) + 2;

/** The joke in words, readable with the sound off: same card on the first and last frame. */
const HookCard: React.FC<{scale: number}> = ({scale}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 280, display: 'flex', justifyContent: 'center'}}>
		<div style={{...card, borderRadius: 30, padding: '16px 36px 20px', textAlign: 'center', transform: `rotate(-3deg) scale(${scale})`}}>
			<div style={{fontWeight: 900, fontSize: 62, lineHeight: 1.1, whiteSpace: 'nowrap'}}>🛷 SLEIGH SECRETS ➜ 🐰</div>
			<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 124, lineHeight: 1.05, color: RED}}>−$4 TRILLION</div>
		</div>
	</div>
);

const PhoneBubble: React.FC<{frame: number; at: number}> = ({frame, at: a}) => {
	const t = frame - a;
	if (t < 0) return null;
	const dots = '.'.repeat(1 + (Math.floor(frame / 6) % 3));
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 400, display: 'flex', justifyContent: 'center'}}>
			<div style={{fontFamily: font.sans, fontWeight: 850, fontSize: 64, padding: '18px 40px 22px', borderRadius: 44, background: '#1FA34A', color: '#fff', boxShadow: '0 10px 0 rgba(0,0,0,0.4)', transform: `scale(${back(t / 6)})`}}>
				📞 Calling 🐰❤️{dots}
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const set = SET[shot];
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const lpAt = cues.lp;
	const hookCard = shot === 'h1' || shot === 'lp';
	const cardScale = shot === 'lp' ? 1 + 0.3 * Math.max(0, 1 - (frame - lpAt) / 6) : frame < 6 ? 1.15 - 0.15 * (frame / 6) : 1;
	const riotBooms = [at('riot', 'elves'), at('riot', 'riot'), at('riot', 'riot') + 10, at('riot', 'riot') + 18];
	const lastBoom = riotBooms.filter((b) => frame >= b).pop() ?? -99;
	const flash = shot === 'riot' ? Math.max(0, 1 - (frame - lastBoom) / 6) * 0.55 : shot === 'lp' ? Math.max(0, 1 - (frame - lpAt) / 7) * 0.6 : 0;
	const dark = set === 'hearing' ? 1 : shot === 'back' ? 0.5 : 0;
	return (
		<AbsoluteFill style={{background: '#1A0E0E'}}>
			<AbsoluteFill>
				<Santa3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{dark > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 32%, rgba(0,0,0,${0.75 * dark}) 100%)`}} /> : null}
			{shot === 'riot' ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(255,120,20,0) 40%, rgba(255,80,0,0.35) 100%)'}} /> : null}

			{shot === 'bun' ? <Pop frame={frame} at={at('hook', 'bunny')} text="🐰 AGENT BUNNY" color={YELLOW} size={104} top={400} rotate={-5} /> : null}
			{shot === 'isl' ? <Pop frame={frame} at={at('island', 'sleighs')} text="🛷🛷🛷🛷 ➜ 🏝️" color="#FFFFFF" size={96} top={400} rotate={-3} /> : null}
			{shot === 'quit' ? <Pop frame={frame} at={at('quit', 'quit')} text="QUIT" color={RED} size={120} top={400} rotate={-8} stamp /> : null}
			{shot === 'riot' ? <Pop frame={frame} at={at('riot', 'riot')} text="🔥 ELF RIOT 🔥" color={YELLOW} size={120} top={400} rotate={-5} /> : null}
			{shot === 'back' ? <Pop frame={frame} at={cues.back + 2} text="11 DAYS LATER" color="#FFFFFF" size={100} top={640} rotate={0} /> : null}
			{shot === 'oath' ? <Pop frame={frame} at={at('oath', 'oath')} text="UNDER OATH" color={RED} size={110} top={400} rotate={-6} stamp /> : null}
			{shot === 'once' && frame >= cues.once + 16 ? <div style={{position: 'absolute', left: 70, top: 1500, fontSize: 120, transform: `scale(${back((frame - cues.once - 16) / 6)}) rotate(${Math.sin(frame * 0.9) * 6}deg)`}}>🦗</div> : null}
			{shot === 'call' ? <PhoneBubble frame={frame} at={cues.call + 4} /> : null}

			{hookCard ? <HookCard scale={cardScale} /> : null}
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash}} /> : null}
			{frame >= lastWord + 10 ? <Pop frame={frame} at={lastWord + 10} text="Should Santa keep his job? 👇" color="#FFFFFF" size={60} top={1420} rotate={-3} /> : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const SantaOath: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#1A0E0E'}} />;
};
