/**
 * Stand-alone 10 s preview of the stick-figure Ponzi scene in the channel frame
 * (background, bug, header, a sample caption line). Not used by any episode.
 * Render: npx remotion render src/index.ts SketchSample samples/ponzi-stickman-sample.mp4
 */
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {color, font, label} from '../design/tokens';
import {prog, rise} from '../design/motion';
import {SceneBackground, Grain, Vignette} from '../components/Background';
import {ChannelBug, HonestyTag, Stamp} from '../components/Brand';
import {PonziScene, PONZI_BEATS} from '../components/sketch/PonziScene';

const STEPS = [
	{n: '1', title: 'New money comes in', caption: ['New investors hand over ', {gold: 'their money.'}]},
	{n: '2', title: 'Old investors get “paid”', caption: ['Part of it goes to earlier investors as ', {gold: '“returns”.'}]},
	{n: '3', title: 'New money dries up', caption: ['Then the ', {crimson: 'new money'}, ' dries up…']},
	{n: '4', title: 'It all collapses', caption: ['…and the whole thing ', {crimson: 'collapses.'}]},
] as const;

type Part = string | {gold: string} | {crimson: string};
const Caption: React.FC<{parts: readonly Part[]}> = ({parts}) => (
	<>
		{parts.map((p, i) =>
			typeof p === 'string' ? (
				<span key={i}>{p}</span>
			) : (
				<span key={i} style={{fontFamily: font.serif, fontStyle: 'italic', fontWeight: 600, color: 'gold' in p ? color.goldBright : color.crimsonBright}}>
					{'gold' in p ? p.gold : p.crimson}
				</span>
			),
		)}
	</>
);

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const beats: readonly number[] = PONZI_BEATS;
	const step = beats.reduce<number>((acc, b, i) => (frame >= b ? i : acc), 0);
	// The first beat is already on screen at frame 0 (hook frame); later beats animate in.
	const since = frame - (beats[step] ?? 0) + (step === 0 ? 16 : 0);
	const s = STEPS[step] ?? STEPS[0];
	const push = interpolate(frame, [0, 300], [1, 1.035]);
	const crimsonGlow = prog(frame, PONZI_BEATS[3], 20);
	return (
		<AbsoluteFill style={{background: color.ink}}>
			<SceneBackground cfg={{style: 'charcoal', accent: 'none', vignette: 0.8} as never} seed="ponzi-sample" />
			<AbsoluteFill style={{opacity: crimsonGlow, background: 'radial-gradient(ellipse 70% 45% at 50% 100%, rgba(176,36,44,0.32) 0%, rgba(0,0,0,0) 70%)'}} />
			<AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '50% 42%'}}>
				{/* header */}
				<div style={{position: 'absolute', left: 84, right: 120, top: 250}}>
					<div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
						<div style={label(22, color.gold)}>How a Ponzi scheme works</div>
						<HonestyTag text="Illustrative" delay={-14} />
					</div>
					<div key={step} style={{display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 14, ...rise(since, 0, {dist: 20, dur: 14, blur: 4})}}>
						<span style={{fontFamily: font.mono, fontSize: 30, fontWeight: 600, color: step === 3 ? color.crimsonBright : color.gold}}>0{s.n}</span>
						<span style={{fontFamily: font.serif, fontWeight: 620, fontSize: 70, letterSpacing: '-0.015em', lineHeight: 1.02, color: color.cream}}>{s.title}</span>
					</div>
				</div>
				{/* drawing */}
				<div style={{position: 'absolute', left: 40, top: 400}}>
					<PonziScene width={1000} height={760} />
				</div>
				{/* collapse stamp */}
				{frame >= PONZI_BEATS[3] + 8 ? (
					<div style={{position: 'absolute', left: 0, right: 0, top: 545, display: 'flex', justifyContent: 'center'}}>
						<Stamp text="Collapsed" delay={PONZI_BEATS[3] + 8} size={54} />
					</div>
				) : null}
			</AbsoluteFill>
			<Vignette strength={0.8} />
			{/* sample caption, as narration subtitles would sit */}
			<div
				key={`c${step}`}
				style={{
					position: 'absolute',
					left: 84,
					right: 120,
					bottom: 1920 - 1335,
					textAlign: 'center',
					fontFamily: font.sans,
					fontWeight: 780,
					fontStretch: '88%',
					fontSize: 52,
					lineHeight: 1.15,
					color: color.cream,
					textShadow: '0 4px 0 rgba(0,0,0,0.85)',
					...rise(since, 2, {dist: 12, dur: 10, blur: 0}),
				}}
			>
				<Caption parts={s.caption} />
			</div>
			<Grain amount={0.5} />
			<ChannelBug opacity={0.92} />
		</AbsoluteFill>
	);
};

export const SketchSample: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: color.ink}} />;
};
