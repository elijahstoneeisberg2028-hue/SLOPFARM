/**
 * Money Mistakes — "Money Burns a Hole in Your Pocket" FICTIONAL 3D comedy Short (made-up
 * characters only: you, Chewbert the goat). Clean. Timeline: samples/pocket/timeline.json.
 * Render: npx remotion render src/index.ts Pocket out.mp4 --muted --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Pocket3D, shotAt, shotCues, type Shot, type Timeline} from '../components/three/scenes/Pocket3D';
import {cueOf} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/pocket/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; start: number; end: number; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const POCKET_FRAMES = TL.end;

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const at = (scene: string, word: string, nth = 0) => cueOf(TL, scene, word, nth) + 2;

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

/** IN YOUR POCKET: $1,000,000 -> $0 when it burns through -> -$1,000,000 owed to the tailor -> $0 after cash -> back to $1,000,000. */
const Counter: React.FC<{frame: number; shot: Shot}> = ({frame, shot}) => {
	const endStart = TL.end - 1 - 6;
	let n = '$1,000,000';
	let label = 'IN YOUR POCKET';
	let color = '#3DDC84';
	let changed = -99;
	if (frame < endStart) {
		if (shot === 'hook') {
			if (frame >= at('hook', 'hole')) { n = '$900,000'; changed = at('hook', 'hole'); color = '#FF8A00'; }
		} else if (shot === 'fall') { n = frame >= at('fall', 'growing') ? '$0' : '$400,000'; color = '#FF3B3B'; changed = frame >= at('fall', 'growing') ? at('fall', 'growing') : cueOf(TL, 'fall') + 2; }
		else if (shot === 'legs') { n = '$0'; color = '#FF3B3B'; }
		else if (shot === 'tailor') { n = frame >= at('tailor', 'million') ? '-$1,000,000' : '$0'; label = frame >= at('tailor', 'million') ? 'YOU OWE' : 'IN YOUR POCKET'; color = '#FF3B3B'; changed = at('tailor', 'million'); }
		else if (shot === 'genius') { n = frame >= at('genius', 'cash') ? '$0' : '-$1,000,000'; label = frame >= at('genius', 'cash') ? 'YOU OWE' : 'YOU OWE'; color = frame >= at('genius', 'cash') ? '#FFD400' : '#FF3B3B'; changed = at('genius', 'cash'); }
		else if (shot === 'eat' || shot === 'see') { n = '$0'; label = 'YOU OWE'; color = '#FFD400'; }
		else if (shot === 'loop') { n = frame >= at('loop', 'million') ? '$1,000,000' : '$0'; label = frame >= at('loop', 'million') ? 'IN YOUR POCKET' : 'YOU OWE'; color = frame >= at('loop', 'million') ? '#3DDC84' : '#FFD400'; changed = at('loop', 'million'); }
	}
	const kick = frame >= changed ? 1 + 0.25 * Math.max(0, 1 - (frame - changed) / 7) : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{transform: `scale(${kick})`, transformOrigin: 'center top', fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 130, lineHeight: 1, color, whiteSpace: 'nowrap', ...outline(12)}}>{n}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{label}</div>
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const shot = shotAt(shotCues(TL), frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<Pocket3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Counter frame={frame} shot={shot} />
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const Pocket: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
