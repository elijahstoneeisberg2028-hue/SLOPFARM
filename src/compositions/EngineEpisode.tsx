/**
 * RETENTION ENGINE composition: renders any engine episode from props {script, timeline}.
 *   python tools/episode.py samples/<dir> render   (passes samples/<dir>/engine-props.json as --props)
 * Overlays: captions and the bare money number only (owner, Dec 2026: no brand label, cards, scoreboard,
 * freeze labels, disclaimer line or white flash; they read as AI-made).
 * Studio / no props: plays the demo in samples/engine-demo (estimated timing until its voice is built).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, type CalculateMetadataFunction} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {EngineEpisode3D} from '../components/three/scenes/EngineEpisode3D';
import {beatsOf, moneyAt, type EngineProps, type EngineScript, type Timeline} from '../engine/plan';
import demoScript from '../../samples/engine-demo/script.json';
import demoTimeline from '../../samples/engine-demo/timeline.json';

export const ENGINE_DEFAULT_PROPS: EngineProps = {script: demoScript as unknown as EngineScript, timeline: demoTimeline as unknown as Timeline};

export const calculateEngineMetadata: CalculateMetadataFunction<EngineProps> = ({props}) => ({durationInFrames: Math.max(30, props.timeline.end)});

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const outline = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${w * 0.6}px 0 #000`});
const back = (t: number) => {
	const c1 = 1.70158;
	const x = Math.max(0, Math.min(1, t));
	return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const Captions: React.FC<{tl: Timeline; frame: number}> = ({tl, frame}) => {
	const page = tl.pages.find((p) => frame >= p.start && frame < p.end);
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

const fmtMoney = (v: number, prefix = '$', suffix = '') => {
	const neg = v < 0;
	const a = Math.abs(Math.round(v));
	return (neg ? '-' : '') + prefix + a.toLocaleString('en-US') + suffix;
};

/**
 * SAFE ZONES (owner's review): YouTube covers the top ~12% (230 px) and the bottom ~20% (384 px) of a Short, so the
 * money number sits at y 250 and the captions stay above y 1536.
 */
export const SAFE = {top: 230, bottom: 1536} as const;

const Inner: React.FC<EngineProps> = ({script, timeline}) => {
	const frame = useCurrentFrame();
	const beats = React.useMemo(() => beatsOf(script, timeline), [script, timeline]);
	// Frame 0 rule: the money number is on screen from the first frame. Until the first money change it shows the
	// stake (the first amount in the script), never $0: the hook is about the money, so frame 0 must show it.
	const stake = beats.find((x) => x.shot.money !== undefined && x.shot.money !== 0)?.shot.money ?? 0;
	const money = script.counter ? moneyAt(beats, frame) ?? stake : null;
	const twist = beats.find((x) => x.twist);
	const cold = script.look?.coldAfterTwist && twist ? Math.max(0, Math.min(1, (frame - twist.hitAt) / 12)) : 0;
	const b = beats.find((x) => frame >= x.start && frame < x.end) ?? beats[beats.length - 1]!;
	const changed = beats.find((x) => x.shot.money !== undefined && frame >= x.hitAt && frame < x.hitAt + 14);
	const kick = changed ? 1 + 0.15 * (1 - (frame - changed.hitAt) / 14) : 1;
	const negative = money !== null && money <= 0 && beats.some((x) => x.shot.money !== undefined && x.shot.money > 0 && x.start < frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: `saturate(${1.3 - 0.45 * cold}) contrast(1.08) brightness(${0.97 - 0.07 * cold}) hue-rotate(${-12 * cold}deg)`}}>
				<EngineEpisode3D script={script} timeline={timeline} frame={frame} />
			</AbsoluteFill>
			{cold > 0 ? <AbsoluteFill style={{background: '#2A4A8A', opacity: 0.16 * cold, mixBlendMode: 'multiply'}} /> : null}
			{script.counter && money !== null ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', justifyContent: 'center'}}>
					<div style={{transform: `scale(${kick})`, fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 112, lineHeight: 1, color: negative ? RED : YELLOW, whiteSpace: 'nowrap', ...outline(12)}}>{fmtMoney(money, script.counter.prefix ?? '$', script.counter.suffix ?? '')}</div>
				</div>
			) : null}
			<Captions tl={timeline} frame={frame} />
			{timeline.estimated ? <div style={{position: 'absolute', right: 40, top: 110, fontFamily: font.mono, fontSize: 26, color: '#fff', background: 'rgba(0,0,0,0.6)', padding: '4px 10px', borderRadius: 8}}>ESTIMATED TIMING · {b.id}</div> : null}
		</AbsoluteFill>
	);
};

export const EngineEpisode: React.FC<EngineProps> = (props) => {
	const ready = useFontsReady();
	return ready ? <Inner {...props} /> : <AbsoluteFill style={{background: '#111'}} />;
};
