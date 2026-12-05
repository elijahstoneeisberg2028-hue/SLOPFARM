/**
 * Money Mistakes #5 — "You Bought a Bank With Its Own Loan". FICTIONAL 3D comedy Short (made-up characters, generic bank).
 * The one real fact: buying a company with debt the company itself must repay is a leveraged buyout (LBO).
 * Timeline: samples/bank/timeline.json (tools/qwen-voice/build_comedy.py). Audio muxed by ffmpeg.
 * Render: npx remotion render src/index.ts BankLoan out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {BankLoan3D, shotAt, shotCues, type Timeline} from '../components/three/scenes/BankLoan3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/bank/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BANK_LOAN_FRAMES = TL.end;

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

/** Frame 0 hook (and the loop): the loan application, readable before anyone can swipe. */
const LoanCard: React.FC<{frame: number; at: number; purpose: string; approved?: number}> = ({frame, at, purpose, approved}) => {
	const s = at === 0 ? 1 : back((frame - at) / 6);
	const wob = 1 + 0.015 * Math.sin(frame * 0.3);
	const st = approved === undefined ? -1 : frame - approved;
	return (
		<div style={{position: 'absolute', left: 90, right: 90, top: 250, transform: `rotate(-2.5deg) scale(${s * wob})`, transformOrigin: 'center top'}}>
			<div style={{...card, padding: '22px 34px 26px', textAlign: 'left'}}>
				<div style={{fontWeight: 900, fontSize: 40, letterSpacing: '0.14em', color: '#666', textAlign: 'center'}}>LOAN APPLICATION</div>
				<div style={{height: 4, background: '#111', margin: '12px 0 14px', borderRadius: 2}} />
				<div style={{fontWeight: 800, fontSize: 32, color: '#777'}}>AMOUNT</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 104, lineHeight: 1.02, color: GREEN, fontVariantNumeric: 'tabular-nums'}}>$1,000,000,000</div>
				<div style={{fontWeight: 800, fontSize: 32, color: '#777', marginTop: 10}}>PURPOSE</div>
				<div style={{fontWeight: 900, fontStretch: '82%', fontSize: purpose.length > 16 ? 64 : 84, lineHeight: 1.02, color: RED}}>{purpose}</div>
			</div>
			{st >= 0 ? (
				<div style={{position: 'absolute', right: 10, bottom: -40, transform: `rotate(-12deg) scale(${1 + 0.7 * Math.max(0, 1 - st / 5)})`, border: `10px solid ${GREEN}`, borderRadius: 16, padding: '4px 24px', background: 'rgba(255,255,255,0.94)', fontFamily: font.sans, fontWeight: 900, fontSize: 84, color: GREEN}}>APPROVED ✅</div>
			) : null}
		</div>
	);
};

/** "You owe the bank": the debt, in red. */
const DebtCard: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 110, right: 110, top: 290, transform: `rotate(2deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, textAlign: 'center', padding: '18px 20px 22px'}}>
				<div style={{fontWeight: 900, fontSize: 42, letterSpacing: '0.1em', color: '#666'}}>YOU OWE THE BANK</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 108, lineHeight: 1.05, color: RED}}>$1,000,000,000</div>
			</div>
		</div>
	);
};

/** The late-fee letter, from you to you. */
const LateFee: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	return (
		<div style={{position: 'absolute', left: 160, right: 160, top: 280, transform: `rotate(-4deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, borderRadius: 18, padding: '20px 30px', textAlign: 'center'}}>
				<div style={{background: RED, color: '#fff', fontWeight: 900, fontSize: 40, letterSpacing: '0.12em', borderRadius: 10, padding: '6px 0'}}>LATE FEE</div>
				<div style={{fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 1.05, color: '#111'}}>$35</div>
				<div style={{fontWeight: 800, fontSize: 36, color: '#555', textAlign: 'left'}}>FROM: 🏦 you</div>
				<div style={{fontWeight: 800, fontSize: 36, color: '#555', textAlign: 'left'}}>TO: 😐 also you</div>
			</div>
		</div>
	);
};

/** The real bit: what a leveraged buyout is. */
const LboCard: React.FC<{frame: number; at: number}> = ({frame, at}) => {
	const s = back((frame - at) / 6);
	const row = (i: number, text: string) => {
		const t = back((frame - at - 6 - i * 5) / 5);
		return (
			<div style={{fontWeight: 900, fontSize: 50, lineHeight: 1.25, transform: `scale(${t})`, transformOrigin: 'left center', whiteSpace: 'nowrap'}}>{text}</div>
		);
	};
	return (
		<div style={{position: 'absolute', left: 80, right: 80, top: 270, transform: `rotate(-2deg) scale(${s})`, transformOrigin: 'center top'}}>
			<div style={{...card, padding: '20px 34px 24px'}}>
				<div style={{...big(86, YELLOW, 10), textAlign: 'center'}}>Leveraged buyout</div>
				<div style={{height: 4, background: '#111', margin: '14px 0', borderRadius: 2}} />
				{row(0, '1. Borrow a LOT 💸')}
				{row(1, '2. Buy a company 🏢')}
				{row(2, '3. The COMPANY pays it back 😬')}
			</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const cues = shotCues(TL);
	const shot = shotAt(cues, frame);
	const lastWord = TL.words[TL.words.length - 1]!.end;
	const flash = shot === 'o2' ? Math.max(0, 1 - (frame - cues.o2) / 6) : shot === 'v2' ? Math.max(0, 1 - (frame - cues.v2) / 6) : 0;
	const dark = shot === 're' || shot === 're2' || shot === 'lb' ? Math.min(0.35, (frame - cues.re) / 30) : 0;
	return (
		<AbsoluteFill style={{background: '#BFE3F2'}}>
			<AbsoluteFill>
				<BankLoan3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{dark > 0 ? <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, transparent 35%, rgba(0,0,0,${dark * 2}) 100%)`}} /> : null}

			{shot === 'h1' ? <LoanCard frame={frame} at={0} purpose="BUY THIS BANK 🏦" /> : null}
			{shot === 'y1' ? <LoanCard frame={frame} at={cues.y1} purpose="BUY THIS BANK 🏦" approved={cueOf(TL, 'yes', 'yes') + 3} /> : null}
			{shot === 'y2' ? <Pop frame={frame} at={cueOf(TL, 'yes', 'fire') + 2} text="FIRED 🔥" color={RED} size={130} top={380} rotate={-6} stamp /> : null}
			{shot === 'y3' ? <Pop frame={frame} at={cueOf(TL, 'yes', 'boss') + 1} text="New boss: you 😎" size={92} top={360} rotate={-3} /> : null}
			{shot === 'o1' ? <DebtCard frame={frame} at={cueOf(TL, 'owe', 'billion') + 1} /> : null}
			{shot === 'o2' ? <Pop frame={frame} at={cueOf(TL, 'owe', 'bank', 1) + 2} text="The bank = you 🤯" color={RED} size={90} top={360} rotate={-4} stamp /> : null}
			{shot === 'c1' ? <Pop frame={frame} at={cueOf(TL, 'call', 'yourself') + 1} text="📞 Calling: you" size={92} top={360} rotate={3} /> : null}
			{shot === 'n1' ? <Pop frame={frame} at={cueOf(TL, 'no', 'no') + 1} text="DENIED ❌" color={RED} size={130} top={380} rotate={-6} stamp /> : null}
			{shot === 'f1' || shot === 'f2' ? <LateFee frame={frame} at={cueOf(TL, 'fee', 'late') + 1} /> : null}
			{shot === 'f3' ? (
				<>
					<Pop frame={frame} at={cues.f3 + 1} text="PROFIT! 🎉" size={150} top={330} rotate={-5} />
					<Pop frame={frame} at={cues.f3 + 8} text="+$35 − $35 = $0" color="#FFFFFF" size={70} top={520} rotate={2} />
				</>
			) : null}
			{shot === 'w2' ? <Pop frame={frame} at={cueOf(TL, 'cow', 'coworkers', 1) + 4} text="HR is also you 🙃" size={84} top={360} rotate={-3} /> : null}
			{shot === 'r1' ? <Pop frame={frame} at={cues.r1 + 6} text="BANK RUN 🏃‍♂️" color={RED} size={120} top={380} rotate={-5} stamp /> : null}
			{shot === 'v1' ? <Pop frame={frame} at={cueOf(TL, 'none', 'no') + 1} text="VAULT: $0" color={RED} size={120} top={380} rotate={4} stamp /> : null}
			{shot === 'v2' ? <Pop frame={frame} at={cueOf(TL, 'none', 'spent') + 1} text="Spent on: this bank 🏦" size={80} top={380} rotate={-3} /> : null}
			{shot === 're2' ? <Pop frame={frame} at={cues.re2 + 2} text="THIS IS REAL 😳" color={RED} size={100} top={380} rotate={-5} stamp /> : null}
			{shot === 'lb' ? <LboCard frame={frame} at={cueOf(TL, 'lbo', 'leveraged') + 1} /> : null}
			{shot === 'lp' ? <LoanCard frame={frame} at={cueOf(TL, 'loop', 'loan') + 1} purpose="THE BANK ACROSS THE STREET 👉" /> : null}

			<Captions frame={frame} />
			{flash > 0 ? <AbsoluteFill style={{background: '#FFFFFF', opacity: flash * 0.6}} /> : null}
			{frame >= lastWord + 14 ? (
				<>
					<Pop frame={frame} at={lastWord + 14} text="Money Mistake #5" color={RED} size={92} top={1240} rotate={-5} stamp />
					<Pop frame={frame} at={lastWord + 26} text="Follow for #6 👉" size={84} top={1420} rotate={3} />
				</>
			) : null}
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 60, top: 170, padding: '8px 18px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', fontFamily: font.sans, fontWeight: 700, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>FICTION · NOT FINANCIAL ADVICE</div>
		</AbsoluteFill>
	);
};

export const BankLoan: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#BFE3F2'}} />;
};
