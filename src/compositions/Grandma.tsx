/**
 * Money Mistakes #7 — "You Skipped 50 Million Birthdays". FICTIONAL 3D comedy Short (made-up characters;
 * no real people, brands or places; no real-world finance claims).
 * Timeline: samples/grandma/timeline.json (tools/qwen-voice/build_comedy.py, number words hand-fixed). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts Grandma out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {DARK, Grandma3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Grandma3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/grandma/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const GRANDMA_FRAMES = TL.end;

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

/** Frame 0 hook (and the loop): the birthday maths. */
const MathCard: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = at === 0 ? 1 : back((frame - at) / 6);
	const wob = 1 + 0.015 * Math.sin(frame * 0.3);
	const row: React.CSSProperties = {display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 18, fontWeight: 900};
	return (
		<div style={{position: 'absolute', left: 110, right: 110, top: 240, transform: `rotate(-2.5deg) scale(${s * wob})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 22, padding: '16px 30px 20px', textAlign: 'center'}}>
				<div style={{...row, fontSize: 62}}>
					<span>🎂 $100</span>
					<span style={{color: '#888'}}>×</span>
					<span>50,000,000</span>
				</div>
				<div style={{borderTop: '5px solid #111', margin: '8px 20px 6px'}} />
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 118, lineHeight: 1.05, color: GREEN}}>$5,000,000,000</div>
			</div>
		</div>
	);
};

const NiceCard: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 170, right: 170, top: 270, transform: `rotate(-5deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 20, background: '#FFF4F7', padding: '16px 24px', textAlign: 'center'}}>
				<div style={{fontSize: 80, lineHeight: 1.1}}>🎂</div>
				<div style={{fontFamily: '"Brush Script MT", "Segoe Script", cursive', fontSize: 66, color: '#C2185B', lineHeight: 1.1}}>Buy yourself something nice!</div>
				<div style={{fontWeight: 800, fontSize: 36, color: '#555', marginTop: 6}}>love, Grandma 💕 (×50,000,000)</div>
			</div>
		</div>
	);
};

const Receipt: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	const row: React.CSSProperties = {display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontWeight: 900};
	const zero = frame >= at + 14;
	return (
		<div style={{position: 'absolute', left: 130, right: 130, top: 250, transform: `rotate(2.5deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 14, padding: '18px 34px 22px', fontFamily: '"Courier New", monospace'}}>
				<div style={{textAlign: 'center', fontWeight: 900, fontSize: 40, letterSpacing: '0.2em', color: '#666'}}>RECEIPT</div>
				<div style={{borderTop: '4px dashed #111', margin: '10px 0 12px'}} />
				<div style={{...row, fontSize: 50}}>
					<span>1 × NEW CHEEK</span>
				</div>
				<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 104, lineHeight: 1.05, color: RED, textAlign: 'center'}}>$5,000,000,000</div>
				<div style={{borderTop: '4px dashed #111', margin: '8px 0 10px'}} />
				<div style={{...row, fontSize: 46}}>
					<span>BALANCE:</span>
					<span style={{color: zero ? RED : GREEN, transform: `scale(${zero ? 1 + 0.5 * Math.max(0, 1 - (frame - at - 14) / 5) : 1})`}}>{zero ? '$0 😐' : '$5,000,000,000'}</span>
				</div>
			</div>
		</div>
	);
};

const AgeChip: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const t = frame - at;
	if (t < 0) return null;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center', opacity: Math.min(1, t / 8)}}>
			<div style={{padding: '10px 26px', borderRadius: 14, background: 'rgba(0,0,0,0.65)', border: '4px solid #fff', fontFamily: font.sans, fontWeight: 900, fontSize: 58, color: '#fff', letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums'}}>
				👵 AGE: 50,000,080
			</div>
		</div>
	);
};

/** The back-half running joke: the pinch counter. */
const PINCH: Partial<Record<Shot, number>> = {p1: 1, p2: 1_000_000, p3: 10_000_000, p4: 40_000_000, p5: 50_000_000};
const Counter: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>}> = ({frame, shot, cues}) => {
	const n = PINCH[shot];
	if (!n) return null;
	const changed = cueOf(TL, shot, 'pinch');
	const done = shot === 'p5';
	const pop = 1 + 0.35 * (done ? 1.6 : 1) * Math.max(0, 1 - (frame - changed) / 6);
	return (
		<div style={{position: 'absolute', right: 56, top: 96, transform: `rotate(3deg) scale(${pop})`, transformOrigin: 'right top', padding: '10px 22px', borderRadius: 18, background: done ? RED : '#111', border: '5px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)', fontFamily: font.sans, fontWeight: 900, fontSize: 52, color: '#fff', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
			🤏 PINCH #{n.toLocaleString('en-US')}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const waitAt = cueOf(TL, 'wait', 'waiting');
	const moonAt = cueOf(TL, 'p5', 'moon');
	const flash = shot === 'p5' ? Math.max(0, 1 - (frame - moonAt) / 6) * (frame >= moonAt ? 1 : 0) : shot === 'wt' && frame >= waitAt + 2 ? Math.max(0, 1 - (frame - waitAt - 2) / 6) * 0.5 : 0;
	const dark = DARK[shot] ?? 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<Grandma3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{dark > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,${0.75 * dark}) 100%)`}} /> : null}

			{shot === 'h1' ? <MathCard frame={frame} at={0} /> : null}
			{shot === 'm1' ? <Pop frame={frame} at={cueOf(TL, 'math', 'hundred') + 1} text="🎂 $100" color={GREEN} size={130} top={360} rotate={-5} /> : null}
			{shot === 'm2' ? <Pop frame={frame} at={cueOf(TL, 'math', 'skip') + 1} text="⏩ SKIP × 50,000,000" size={84} top={360} rotate={-3} /> : null}
			{shot === 'ml' ? <Pop frame={frame} at={cueOf(TL, 'mail', 'twice') + 1} text="LAP 2 📬" color={RED} size={110} top={380} rotate={-5} stamp /> : null}
			{shot === 'cd' ? <NiceCard frame={frame} at={cueOf(TL, 'cards', 'buy') + 1} /> : null}
			{shot === 'al' ? <AgeChip frame={frame} at={cueOf(TL, 'alive', 'alive') + 2} /> : null}
			{shot === 'ow' ? <Pop frame={frame} at={cueOf(TL, 'owe', 'pinches') + 1} text="OWED: 🤏 × 50,000,000" color={RED} size={70} top={380} rotate={-4} stamp /> : null}
			{shot === 'ck' ? <Pop frame={frame} at={cueOf(TL, 'crack', 'knuckles') + 3} text="*CRACK*" size={150} top={380} rotate={6} /> : null}
			{shot === 'p1' ? <Pop frame={frame} at={cueOf(TL, 'p1', 'adorable') + 1} text="Adorable 🥰" color={PINK} size={120} top={380} rotate={-4} /> : null}
			{shot === 'p3' ? <Pop frame={frame} at={cueOf(TL, 'p3', 'backup') + 2} text="👵👵👵 BACKUP" size={100} top={380} rotate={-4} /> : null}
			{shot === 'p4' ? <Pop frame={frame} at={cueOf(TL, 'p4', 'zip') + 1} text="📮 ZIP CODE: 00001" color="#FFFFFF" size={84} top={600} rotate={-3} /> : null}
			{shot === 'p5' ? <Pop frame={frame} at={moonAt + 1} text="🌕 MOON" color={PINK} size={140} top={420} left={-300} rotate={-6} stamp /> : null}
			{shot === 'sg' ? <Receipt frame={frame} at={cueOf(TL, 'surg', 'new') + 1} /> : null}
			{shot === 'fc' ? <Pop frame={frame} at={cueOf(TL, 'face', 'face') + 2} text="🤏" size={220} top={330} rotate={0} /> : null}
			{shot === 'lp' ? <Pop frame={frame} at={cueOf(TL, 'loop', 'hundred') + 1} text="🎂 $100" color={GREEN} size={130} top={360} rotate={-5} /> : null}
			{shot === 'lp2' ? <MathCard frame={frame} at={cueOf(TL, 'loop', 'machine') + 2} /> : null}

			<Counter frame={frame} shot={shot} cues={cues} />
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord + 14 ? (
				<>
					<Pop frame={frame} at={lastWord + 14} text="Money Mistake #7" color={RED} size={92} top={1240} rotate={-5} stamp />
					<Pop frame={frame} at={lastWord + 26} text="Follow for #8 👉" size={84} top={1420} rotate={3} />
				</>
			) : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const Grandma: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
