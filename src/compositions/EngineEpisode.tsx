/**
 * RETENTION ENGINE composition: renders any engine episode from props {script, timeline}.
 *   python tools/episode.py samples/<dir> render   (passes samples/<dir>/engine-props.json as --props)
 * Studio / no props: plays the demo in samples/engine-demo (estimated timing until its voice is built).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, type CalculateMetadataFunction} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {EngineEpisode3D} from '../components/three/scenes/EngineEpisode3D';
import {FreezeLabel, FlashWhite} from '../components/three/kit/Overlays';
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

/** The engagement ask, on screen during the last line only (the voice keeps looping). */
const EngageCard: React.FC<{script: EngineProps['script']; frame: number; from: number}> = ({script, frame, from}) => {
	const e = script.engage;
	if (!e || frame < from) return null;
	const k = back((frame - from + 1) / 6);
	const head = e.kind === 'part2' ? (e.series ?? 'PART 2?') : 'COMMENT 👇';
	return (
		<div style={{position: 'absolute', left: 70, right: 70, top: 230, transform: `scale(${k}) rotate(-1.5deg)`, transformOrigin: 'center top', background: '#FFFFFF', borderRadius: 26, border: '6px solid #111', boxShadow: '0 12px 0 #111', padding: '22px 30px', textAlign: 'center'}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 40, letterSpacing: '0.1em', color: '#B3122E'}}>{head}</div>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 62, lineHeight: 1.05, color: '#111', marginTop: 6}}>{e.text}</div>
			{e.options ? (
				<div style={{display: 'flex', gap: 24, justifyContent: 'center', marginTop: 16}}>
					{e.options.map((o, i) => (
						<div key={i} style={{fontFamily: font.sans, fontWeight: 900, fontSize: 46, padding: '8px 26px', borderRadius: 16, background: i ? RED : YELLOW, color: i ? '#fff' : '#111', border: '5px solid #111'}}>{o}</div>
					))}
				</div>
			) : null}
		</div>
	);
};

/** The running end card "Goat: N. You: 0." during the last line (the channel's signature). */
const Scoreboard: React.FC<{script: EngineProps['script']; frame: number; from: number}> = ({script, frame, from}) => {
	const sb = script.scoreboard;
	if (!sb || frame < from) return null;
	const k = back((frame - from + 1) / 7);
	const tick = Math.max(0, 1 - (frame - from - 8) / 10); // the goat's number lands with a bump
	const cell = (label: string, n: number, c: string, bump: number) => (
		<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 300}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 44, letterSpacing: '0.14em', color: '#FFFFFF'}}>{label}</div>
			<div style={{fontFamily: font.mono, fontWeight: 900, fontSize: 132, lineHeight: 1, color: c, transform: `scale(${1 + 0.25 * bump})`}}>{n}</div>
		</div>
	);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 1500, display: 'flex', justifyContent: 'center', transform: `scale(${k})`, transformOrigin: 'center top'}}>
			<div style={{display: 'flex', gap: 30, alignItems: 'center', background: '#111', border: '6px solid #FFD400', borderRadius: 24, padding: '16px 36px', boxShadow: '0 10px 0 #000'}}>
				{cell('GOAT', sb.goat, YELLOW, frame >= from + 8 ? tick : 0)}
				<div style={{width: 6, alignSelf: 'stretch', background: '#333', borderRadius: 3}} />
				{cell('YOU', sb.you ?? 0, RED, 0)}
			</div>
		</div>
	);
};

const Inner: React.FC<EngineProps> = ({script, timeline}) => {
	const frame = useCurrentFrame();
	const beats = React.useMemo(() => beatsOf(script, timeline), [script, timeline]);
	const money = script.counter ? moneyAt(beats, frame) : null;
	const b = beats.find((x) => frame >= x.start && frame < x.end) ?? beats[beats.length - 1]!;
	const flash = beats.find((x) => (x.shot.act === 'smash' || x.shot.act === 'crash' || x.shot.act === 'goat-rich') && frame >= x.hitAt && frame < x.hitAt + 6);
	const changed = beats.find((x) => x.shot.money !== undefined && frame >= x.hitAt && frame < x.hitAt + 14);
	const kick = changed ? 1 + 0.15 * (1 - (frame - changed.hitAt) / 14) : 1;
	const negative = money !== null && money <= 0 && beats.some((x) => x.shot.money !== undefined && x.shot.money > 0 && x.start < frame);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.3) contrast(1.08) brightness(0.97)'}}>
				<EngineEpisode3D script={script} timeline={timeline} frame={frame} />
			</AbsoluteFill>
			<EngageCard script={script} frame={frame} from={beats[beats.length - 1]!.start} />
			{script.counter && money !== null && !(script.engage && frame >= beats[beats.length - 1]!.start) ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 200, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
					<div style={{transform: `scale(${kick})`, fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 112, lineHeight: 1, color: negative ? RED : YELLOW, whiteSpace: 'nowrap', ...outline(12)}}>{fmtMoney(money, script.counter.prefix ?? '$', script.counter.suffix ?? '')}</div>
					<div style={{fontFamily: font.sans, fontWeight: 900, fontSize: 38, letterSpacing: '0.12em', color: '#FFFFFF', marginTop: 8, ...outline(7)}}>{script.counter.label}</div>
				</div>
			) : null}
			{beats.filter((x) => x.shot.freeze).map((x) => (
				<FreezeLabel key={x.id} frame={frame} at={x.hitAt + 8} dur={40} text={x.shot.freeze!} />
			))}
			<FlashWhite k={flash ? 0.5 * (1 - (frame - flash.hitAt) / 6) : 0} />
			<Scoreboard script={script} frame={frame} from={beats[beats.length - 1]!.start} />
			<Captions tl={timeline} frame={frame} />
			<div style={{position: 'absolute', left: 60, top: 100, padding: '8px 20px', borderRadius: 12, background: YELLOW, fontFamily: font.sans, fontWeight: 900, fontSize: 34, letterSpacing: '0.06em', color: '#111', transform: 'rotate(-2deg)', boxShadow: '0 6px 0 #111'}}>MONEY MISTAKES</div>
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 70, textAlign: 'center', fontFamily: font.sans, fontWeight: 800, fontSize: 26, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.75)', ...outline(4)}}>FICTION · NOT FINANCIAL ADVICE. GOAT ADVICE.</div>
			{timeline.estimated ? <div style={{position: 'absolute', right: 40, top: 110, fontFamily: font.mono, fontSize: 26, color: '#fff', background: 'rgba(0,0,0,0.6)', padding: '4px 10px', borderRadius: 8}}>ESTIMATED TIMING · {b.id}</div> : null}
		</AbsoluteFill>
	);
};

export const EngineEpisode: React.FC<EngineProps> = (props) => {
	const ready = useFontsReady();
	return ready ? <Inner {...props} /> : <AbsoluteFill style={{background: '#111'}} />;
};
