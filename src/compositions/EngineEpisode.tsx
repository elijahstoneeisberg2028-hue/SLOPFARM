/**
 * RETENTION ENGINE composition: renders any engine episode from props {script, timeline}.
 *   python tools/episode.py samples/<dir> render   (passes samples/<dir>/engine-props.json as --props)
 * Overlays: captions only (owner, Dec 2026: no money number, brand label, cards, scoreboard, freeze labels,
 * disclaimer line or white flash; they read as AI-made). The money is shown in the 3D scene instead (a cash stack
 * beside the hero from frame 0). Captions: about 80% of the width, 2 lines at most, one yellow key word, thick
 * black outline, inside the safe zone.
 * Studio / no props: plays the demo in samples/engine-demo (estimated timing until its voice is built).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, type CalculateMetadataFunction} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {EngineEpisode3D} from '../components/three/scenes/EngineEpisode3D';
import {beatsOf, type EngineProps, type EngineScript, type Timeline} from '../engine/plan';
import demoScript from '../../samples/engine-demo/script.json';
import demoTimeline from '../../samples/engine-demo/timeline.json';

export const ENGINE_DEFAULT_PROPS: EngineProps = {script: demoScript as unknown as EngineScript, timeline: demoTimeline as unknown as Timeline};

export const calculateEngineMetadata: CalculateMetadataFunction<EngineProps> = ({props}) => ({durationInFrames: Math.max(30, props.timeline.end)});

const YELLOW = '#FFD400';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.5}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/**
 * SAFE ZONES (owner's review): YouTube covers the top ~12% (230 px) and the bottom ~20% (384 px) of a Short, so the
 * captions stay between them, above y 1536.
 */
export const SAFE = {top: 230, bottom: 1536} as const;
/** Caption box: about 80% of the 1080 px width, 2 lines at most. */
export const CAPTION = {left: 108, width: 864, top: 1120, maxLines: 2, maxSize: 140, outline: 16} as const;
/** Rough width of one heavy, condensed capital at font size 1 (used to fit the words in the box). */
const CHAR_W = 0.56;

/** The font size that fits a page in the caption box: the longest word on one line, the whole page in 2 lines. */
export const captionSize = (words: string[]) => {
	const longest = Math.max(1, ...words.map((w) => w.length));
	const total = words.join(' ').length;
	return Math.floor(Math.min(CAPTION.maxSize, CAPTION.width / (longest * CHAR_W), (CAPTION.width * CAPTION.maxLines * 0.92) / (total * CHAR_W)));
};

const Captions: React.FC<{tl: Timeline; frame: number}> = ({tl, frame}) => {
	const page = tl.pages.find((p) => frame >= p.start && frame < p.end);
	if (!page) return null;
	const pop = back((frame - page.start + 1) / 4);
	const words = page.words.map((w) => w.text.replace(/[.,!?:]+$/, ''));
	const size = captionSize(words);
	const key = page.words.findIndex((w) => w.emphasis === 'gold' || w.emphasis === 'crimson'); // one yellow key word
	return (
		<div style={{position: 'absolute', left: CAPTION.left, width: CAPTION.width, top: CAPTION.top, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: `0 ${Math.round(size * 0.22)}px`, transform: `scale(${0.75 + 0.25 * pop})`, transformOrigin: 'center top'}}>
			{words.map((w, i) => (
				<span key={i} style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: size, lineHeight: 1.02, textTransform: 'uppercase', whiteSpace: 'nowrap', color: i === key ? YELLOW : '#FFFFFF', ...outline(CAPTION.outline)}}>
					{w}
				</span>
			))}
		</div>
	);
};

const Inner: React.FC<EngineProps> = ({script, timeline}) => {
	const frame = useCurrentFrame();
	const beats = React.useMemo(() => beatsOf(script, timeline), [script, timeline]);
	const twist = beats.find((x) => x.twist);
	const cold = script.look?.coldAfterTwist && twist ? Math.max(0, Math.min(1, (frame - twist.hitAt) / 12)) : 0;
	const b = beats.find((x) => frame >= x.start && frame < x.end) ?? beats[beats.length - 1]!;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: `saturate(${1.3 - 0.45 * cold}) contrast(1.08) brightness(${0.97 - 0.07 * cold}) hue-rotate(${-12 * cold}deg)`}}>
				<EngineEpisode3D script={script} timeline={timeline} frame={frame} />
			</AbsoluteFill>
			{cold > 0 ? <AbsoluteFill style={{background: '#2A4A8A', opacity: 0.16 * cold, mixBlendMode: 'multiply'}} /> : null}
			<Captions tl={timeline} frame={frame} />
			{timeline.estimated ? <div style={{position: 'absolute', right: 40, top: 110, fontFamily: font.mono, fontSize: 26, color: '#fff', background: 'rgba(0,0,0,0.6)', padding: '4px 10px', borderRadius: 8}}>ESTIMATED TIMING · {b.id}</div> : null}
		</AbsoluteFill>
	);
};

export const EngineEpisode: React.FC<EngineProps> = (props) => {
	const ready = useFontsReady();
	return ready ? <Inner {...props} /> : <AbsoluteFill style={{background: '#111'}} />;
};
