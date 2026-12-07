/**
 * STYLE TEST (not an episode): Tuesday frames 60–247 re-staged in one continuous world, no overlay cards.
 * Render: npx remotion render src/index.ts SoldTuesdayStyleTest out.mp4 --muted --gl=angle
 */
import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {TuesdayStyleTest3D} from '../components/three/scenes/TuesdayStyleTest3D';
import type {LotteryTimeline as Timeline} from '../components/three/scenes/LotteryWinner3D';
import timeline from '../../samples/tuesday/timeline.json';

type Page = {start: number; end: number; words: Array<{text: string; emphasis: 'gold' | 'crimson' | null}>};
const TL = timeline as Timeline & {pages: Page[]};
export const STYLE_TEST_FROM = 60;
export const STYLE_TEST_FRAMES = 248 - STYLE_TEST_FROM;

const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const Captions: React.FC<{frame: number}> = ({frame}) => {
	const page = TL.pages.find((p) => frame >= p.start && frame < p.end);
	if (!page) return null;
	const pop = back((frame - page.start + 1) / 4);
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 1215, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 26px', transform: `scale(${0.7 + 0.3 * pop})`, transformOrigin: 'center top'}}>
			{page.words.map((w, i) => (
				<span key={i} style={{fontFamily: font.sans, fontWeight: 850, fontStretch: '82%', fontSize: 104, lineHeight: 1.02, textTransform: 'uppercase', color: w.emphasis === 'crimson' ? '#FF3B3B' : w.emphasis === 'gold' ? '#FFD400' : '#FFFFFF', ...outline(11)}}>
					{w.text.replace(/[.,!?:]+$/, '')}
				</span>
			))}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill>
				<TuesdayStyleTest3D width={1080} height={1920} tl={TL} />
			</AbsoluteFill>
			<Captions frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: '#FFD400', fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
		</AbsoluteFill>
	);
};

export const SoldTuesdayStyleTest: React.FC = () => {
	const ready = useFontsReady();
	return (
		<Sequence from={-STYLE_TEST_FROM}>
			{ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />}
		</Sequence>
	);
};
