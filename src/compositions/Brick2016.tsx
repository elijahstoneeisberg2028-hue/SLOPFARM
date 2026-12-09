/**
 * Money Mistakes — "Brick Coin 2016." FICTIONAL 3D comedy Short. Timeline: samples/brick2016/timeline.json.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Brick2016_3D, phases, type Timeline} from '../components/three/scenes/Brick2016_3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/brick2016/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const BRICK2016_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const at = (scene: string, word: string) => cueOf(TL, scene, word) + 2;

const Captions: React.FC<{frame: number}> = ({frame}) => {
	const page = TL.pages.find((p) => frame >= p.start && frame < p.end);
	if (!page) return null;
	const pop = back((frame - page.start + 1) / 4);
	return (
		<div style={{position: 'absolute', left: 50, right: 50, top: 1090, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 28px', transform: `scale(${0.7 + 0.3 * pop})`, transformOrigin: 'center top'}}>
			{page.words.map((w, i) => (
				<span key={i} style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 122, lineHeight: 1.0, textTransform: 'uppercase', color: w.emphasis === 'crimson' ? RED : w.emphasis === 'gold' ? YELLOW : '#FFFFFF', ...outline(13)}}>
					{w.text.replace(/[.,!?:]+$/, '')}
				</span>
			))}
		</div>
	);
};

const P = phases(TL);
const fmt = (n: number) => '$' + (n < 1 ? n.toFixed(4) : Math.round(n).toLocaleString('en-US'));
/** YOUR MONEY $10,000 -> BRICK COIN $10,000 -> sinks year by year -> $0.0001 (2026) -> Chewbert pays $10,000 -> loop. */
const Counter: React.FC<{f: number}> = ({f}) => {
	const brick = P.brick;
	const years = cueOf(TL, 'years');
	const now = at('now', 'Brick') - 2;
	const grand = at('buy', 'grand');
	let v = 10000;
	let label = 'YOUR MONEY';
	let changed = -99;
	if (f >= brick) { label = 'YOUR BRICK COIN'; changed = brick; }
	if (f >= years) { v = Math.max(1, 10000 * Math.pow(0.12, (f - years) / Math.max(1, cueOf(TL, 'now') - years) * 4)); }
	if (f >= now) { v = 0.0001; changed = now; }
	if (f >= grand) { v = 10000; label = 'YOUR MONEY'; changed = grand; }
	const kick = f >= changed && changed > 0 ? 1 + 0.25 * Math.max(0, 1 - (f - changed) / 7) : 1;
	const red = f >= years && f < grand;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color: red ? RED : '#3DDC84', whiteSpace: 'nowrap', ...outline(12)}}>{fmt(v)}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{label}</div>
		</div>
	);
};
const Year: React.FC<{f: number}> = ({f}) => {
	const years = cueOf(TL, 'years');
	const now = cueOf(TL, 'now');
	let y = 2016;
	if (f >= years) y = 2017 + Math.min(3, Math.floor(((f - years) / Math.max(1, now - years)) * 4));
	if (f >= now) y = 2026;
	if (f < 0) y = 2016;
	return <div style={{position: 'absolute', right: 56, top: 100, padding: '6px 22px', borderRadius: 12, background: y === 2026 ? '#3D8BFF' : '#FF8A00', fontFamily: font.sans, fontWeight: 900, fontSize: 40, letterSpacing: '0.08em', color: '#FFFFFF', boxShadow: '0 6px 0 #111', transform: 'rotate(2deg)', ...outline(4)}}>{y}</div>;
};

/* 2D screen UI: a generic desktop + browser, hard cuts only (no fades). */
const Taskbar: React.FC = () => (
	<>
		{['My PC', 'Trash', 'Games'].map((t, i) => (
			<div key={t} style={{position: 'absolute', left: 50, top: 420 + i * 170, width: 120, textAlign: 'center', fontFamily: font.sans, fontWeight: 700, fontSize: 26, color: '#fff', textShadow: '0 2px 3px #000'}}>
				<div style={{width: 84, height: 74, margin: '0 auto 8px', borderRadius: 10, background: ['#F2D16B', '#C9D3DC', '#7BD389'][i], border: '4px solid #fff'}} />{t}
			</div>
		))}
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 110, background: 'rgba(20,28,40,0.92)', display: 'flex', alignItems: 'center', padding: '0 30px', gap: 26}}>
			<div style={{width: 70, height: 70, borderRadius: 12, background: '#3D8BFF'}} />
			{[0, 1, 2].map((i) => <div key={i} style={{width: 60, height: 60, borderRadius: 10, background: '#3A4658'}} />)}
			<div style={{marginLeft: 'auto', fontFamily: font.sans, fontWeight: 700, fontSize: 30, color: '#fff'}}>4:20 PM · 2016</div>
		</div>
	</>
);
const Browser: React.FC<{f: number}> = ({f}) => {
	const typing = cueOf(TL, 'type', 'typing');
	const typed = f >= typing ? 'B' : '';
	const inClick = f >= P.clickStart;
	const t = inClick ? (f - P.clickStart) / Math.max(1, P.brick - P.clickStart) : 0;
	// cursor heads for BTC (row 2) then slides onto BRICK (row 1) and clicks
	const cx = 700 - 260 * Math.min(1, t * 1.4);
	const cy = t < 0.6 ? lerp(1500, 760, t / 0.6) : lerp(760, 600, Math.min(1, (t - 0.6) / 0.25));
	const clicked = f >= P.brick;
	const zoom = clicked ? 1 + 0.18 * Math.max(0, 1 - (f - P.brick) / 8) : 1;
	const row = (sym: string, name: string, price: string, hot: boolean) => (
		<div style={{display: 'flex', alignItems: 'center', gap: 26, padding: '30px 34px', borderBottom: '3px solid #E3E7EE', background: hot ? '#FFE9A8' : '#fff'}}>
			<div style={{width: 76, height: 76, borderRadius: 38, background: sym === 'BTC' ? '#F7931A' : '#B5532F', color: '#fff', fontSize: 40, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{sym === 'BTC' ? '₿' : '▦'}</div>
			<div style={{fontSize: 52, fontWeight: 900, color: '#111'}}>{sym}</div>
			<div style={{fontSize: 38, color: '#556'}}>{name}</div>
			<div style={{marginLeft: 'auto', fontSize: 40, fontWeight: 800, color: '#111'}}>{price}</div>
		</div>
	);
	return (
		<AbsoluteFill style={{background: '#38B6FF'}}>
			<div style={{position: 'absolute', left: 40, right: 40, top: 360, bottom: 160, background: '#F4F6FA', borderRadius: 18, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.45)', fontFamily: font.sans, transform: `scale(${zoom})`}}>
				<div style={{height: 70, background: '#DDE2EA', display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px'}}>
					{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 26, height: 26, borderRadius: 13, background: c}} />)}
					<div style={{marginLeft: 20, flex: 1, height: 44, borderRadius: 22, background: '#fff', fontSize: 28, color: '#667', display: 'flex', alignItems: 'center', paddingLeft: 22}}>www.buycoins.web</div>
				</div>
				<div style={{padding: '40px 40px 0', fontSize: 64, fontWeight: 900, color: '#111'}}>BUY COINS</div>
				<div style={{margin: '24px 40px', height: 110, borderRadius: 16, border: '5px solid #3D8BFF', background: '#fff', display: 'flex', alignItems: 'center', paddingLeft: 30, fontSize: 64, fontWeight: 800, color: '#111'}}>
					{typed}<span style={{opacity: Math.floor(f / 8) % 2 ? 1 : 0, marginLeft: 4}}>|</span>
				</div>
				{inClick ? (
					<div style={{margin: '0 40px', borderRadius: 16, overflow: 'hidden', border: '3px solid #E3E7EE'}}>
						{row('BRICK', 'Brick Coin', '$1', clicked)}
						{row('BTC', 'Bitcoin', '$420', false)}
					</div>
				) : null}
				{clicked ? (
					<div style={{margin: '40px', padding: '34px', borderRadius: 18, background: '#E53935', color: '#fff', textAlign: 'center', fontSize: 66, fontWeight: 900}}>BOUGHT: 10,000 BRICK</div>
				) : null}
				{inClick && !clicked ? <div style={{position: 'absolute', left: cx, top: cy - 360, width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderBottom: '56px solid #111', transform: 'rotate(-28deg)'}} /> : null}
			</div>
		</AbsoluteFill>
	);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const f = P.mapFrame(frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Brick2016_3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			{f >= P.wall0 && f < P.snap ? <Taskbar /> : null}
			{(f >= P.snap && f < P.celeb) || (f >= P.clickStart && f < P.gift) ? <Browser f={f} /> : null}
			<Counter f={f} />
			<Year f={f} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Brick2016: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
