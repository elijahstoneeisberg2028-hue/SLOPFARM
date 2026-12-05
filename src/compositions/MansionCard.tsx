/**
 * Money Mistakes #6 — "You Bought a Mansion on a Credit Card". FICTIONAL 3D comedy Short (made-up characters,
 * generic numbered cards; no real banks or card brands; no real-world finance claims).
 * Timeline: samples/mansion/timeline.json (tools/qwen-voice/build_comedy.py). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts MansionCard out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Mansion3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Mansion3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/mansion/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const MANSION_CARD_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const GREEN = '#1FA34A';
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

/** Frame 0 hook (and the loop): the receipt. */
const Receipt: React.FC<{frame: number; at: number; item: string; cardNo: string}> = ({frame, at, item, cardNo}) => {
	const s = at === 0 ? 1 : back((frame - at) / 6);
	const wob = 1 + 0.015 * Math.sin(frame * 0.3);
	const row: React.CSSProperties = {display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontWeight: 900};
	return (
		<div style={{position: 'absolute', left: 130, right: 130, top: 250, transform: `rotate(2.5deg) scale(${s * wob})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 14, padding: '18px 34px 22px', fontFamily: '"Courier New", monospace'}}>
				<div style={{textAlign: 'center', fontWeight: 900, fontSize: 40, letterSpacing: '0.2em', color: '#666'}}>RECEIPT</div>
				<div style={{borderTop: '4px dashed #111', margin: '10px 0 12px'}} />
				<div style={{...row, fontSize: 50}}>
					<span>1 × {item}</span>
				</div>
				<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 112, lineHeight: 1.05, color: GREEN, textAlign: 'center'}}>$10,000,000</div>
				<div style={{borderTop: '4px dashed #111', margin: '8px 0 10px'}} />
				<div style={{...row, fontSize: 40}}>
					<span>PAID WITH:</span>
					<span style={{color: RED}}>💳 {cardNo}</span>
				</div>
			</div>
		</div>
	);
};

/** The running joke: how many cards deep you are. */
const COUNT: Record<Shot, number> = {s1: 1, b1: 1, b2: 2, ch: 4, w1: 6, w2: 7, w3: 8, a1: 9, f1: 12, f2: 12, n1: 20, k1: 47, r1: 60, r2: 85, wh: 310, cm: 500, ni: 640, sh: 999, lp: 1001};
const Counter: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>; chainAt: number[]}> = ({frame, shot, cues, chainAt}) => {
	let n = COUNT[shot];
	let changed = cues[shot];
	if (shot === 'ch') {
		n = 2;
		changed = cues.ch;
		chainAt.forEach((t, i) => {
			if (frame >= t) {
				n = i + 2;
				changed = t;
			}
		});
	}
	if (shot === 'wh') n = Math.round(85 + (310 - 85) * Math.min(1, Math.max(0, (frame - cues.wh) / Math.max(10, cueOf(TL, 'ware', 'tuesday') - cues.wh))));
	const slam = shot === 'k1' ? 1.6 : 1;
	const pop = 1 + 0.35 * slam * Math.max(0, 1 - (frame - changed) / 6);
	return (
		<div style={{position: 'absolute', right: 56, top: 96, transform: `rotate(3deg) scale(${pop})`, transformOrigin: 'right top', padding: '10px 22px', borderRadius: 18, background: shot === 'k1' ? RED : '#111', border: '5px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)', fontFamily: font.sans, fontWeight: 900, fontSize: 52, color: '#fff', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
			💳 CARD #{n.toLocaleString('en-US')}
		</div>
	);
};

const Bill: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 5);
	return (
		<div style={{position: 'absolute', left: 150, right: 150, top: 300, transform: `rotate(-4deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 18, padding: '16px 26px 20px', textAlign: 'center'}}>
				<div style={{background: RED, color: '#fff', fontWeight: 900, fontSize: 44, letterSpacing: '0.14em', borderRadius: 10, padding: '4px 0'}}>BILL</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 112, lineHeight: 1.1}}>$10,000,000</div>
				<div style={{fontWeight: 900, fontSize: 44, color: RED}}>DUE: FRIDAY 😬</div>
			</div>
		</div>
	);
};

const ThankYou: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 190, right: 190, top: 300, transform: `rotate(-5deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 20, background: '#FFF4F7', padding: '18px 26px', textAlign: 'center'}}>
				<div style={{fontSize: 90, lineHeight: 1.1}}>💌</div>
				<div style={{fontFamily: '"Brush Script MT", "Segoe Script", cursive', fontSize: 70, color: '#C2185B', lineHeight: 1.1}}>Thank you!</div>
				<div style={{fontWeight: 800, fontSize: 36, color: '#555', marginTop: 6}}>love, 💳 Card #20</div>
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const chainAt = [cueOf(TL, 'chain', "two's"), cueOf(TL, 'chain', 'three'), cueOf(TL, 'chain', 'four')];
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const flash = shot === 'k1' ? Math.max(0, 1 - (frame - cues.k1) / 6) : 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<Mansion3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>

			{shot === 's1' ? <Receipt frame={frame} at={0} item="MANSION 🏰" cardNo="CARD #1" /> : null}
			{shot === 'b1' ? <Bill frame={frame} at={cues.b1 + 1} /> : null}
			{shot === 'b2' ? <Pop frame={frame} at={cueOf(TL, 'bill', 'card') + 2} text="PAID ✅" color={GREEN} size={120} top={380} rotate={-6} stamp /> : null}
			{shot === 'a1' ? <Pop frame={frame} at={cueOf(TL, 'asst', 'nine') + 1} text="Salary: card #9 💳" size={80} top={380} rotate={-3} /> : null}
			{shot === 'f1' ? <Pop frame={frame} at={cueOf(TL, 'fav', 'seven') + 1} text="❤️ #7 ❤️" color={RED} size={110} top={380} rotate={-5} /> : null}
			{shot === 'f2' ? <Pop frame={frame} at={cues.f2 + 2} text="🤫" size={150} top={380} rotate={0} /> : null}
			{shot === 'n1' ? <ThankYou frame={frame} at={cueOf(TL, 'note', 'thankyou') + 1} /> : null}
			{shot === 'k1' ? <Pop frame={frame} at={cues.k1 + 8} text="CARD #47" color={RED} size={140} top={400} rotate={-6} stamp /> : null}
			{shot === 'r2' ? <Pop frame={frame} at={cueOf(TL, 'room', 'garage') + 8} text="FULL 😬" color={RED} size={120} top={400} rotate={5} stamp /> : null}
			{shot === 'wh' ? <Pop frame={frame} at={cueOf(TL, 'ware', 'tuesday') + 1} text="📅 TUESDAY: FULL" color={RED} size={92} top={400} rotate={-4} stamp /> : null}
			{shot === 'cm' ? <Pop frame={frame} at={cueOf(TL, 'cm', 'mansion') + 2} text="Owner: the cards 💳" size={84} top={380} rotate={-3} /> : null}
			{shot === 'ni' ? (
				<>
					<Pop frame={frame} at={cueOf(TL, 'nicer', 'nicer') + 1} text="Theirs 👑" size={84} top={470} left={420} rotate={4} />
					<Pop frame={frame} at={cueOf(TL, 'nicer', 'yours') + 1} text="Yours 😐" color="#FFFFFF" size={70} top={930} right={620} rotate={-4} />
				</>
			) : null}
			{shot === 'sh' ? <Pop frame={frame} at={cueOf(TL, 'ship', 'vacation') + 1} text="Bon voyage 🛳️" size={96} top={400} rotate={-4} /> : null}
			{shot === 'lp' ? <Receipt frame={frame} at={cueOf(TL, 'loop', 'buy') + 1} item="MANSION (for the ship)" cardNo="CARD #1,001" /> : null}

			{frame >= cues.b2 ? <Counter frame={frame} shot={shot} cues={cues} chainAt={chainAt} /> : null}
			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord + 14 ? (
				<>
					<Pop frame={frame} at={lastWord + 14} text="Money Mistake #6" color={RED} size={92} top={1240} rotate={-5} stamp />
					<Pop frame={frame} at={lastWord + 26} text="Follow for #7 👉" size={84} top={1420} rotate={3} />
				</>
			) : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const MansionCard: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
