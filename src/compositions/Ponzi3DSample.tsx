/**
 * Stand-alone 12 s preview of the 3D Ponzi scene in the channel frame (header, honesty tag,
 * step titles, a sample caption line, collapse stamp). Not used by any episode.
 * Render: npx remotion render src/index.ts Ponzi3DSample samples/ponzi-3d-sample.mp4 --gl=angle --concurrency=1
 * (3D scenes must render with --concurrency=1 here: parallel software-WebGL tabs drop ~20% of frames.)
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {color, font, label} from '../design/tokens';
import {rise} from '../design/motion';
import {Grain, Vignette} from '../components/Background';
import {ChannelBug, HonestyTag, Stamp} from '../components/Brand';
import {Ponzi3D, PONZI3D_BEATS} from '../components/three/scenes/Ponzi3D';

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
	const beats: readonly number[] = PONZI3D_BEATS;
	const step = beats.reduce<number>((acc, b, i) => (frame >= b ? i : acc), 0);
	// The first beat is already on screen at frame 0 (hook frame); later beats animate in.
	const since = frame - (beats[step] ?? 0) + (step === 0 ? 16 : 0);
	const s = STEPS[step] ?? STEPS[0];
	const collapse = beats[3] ?? 0;
	return (
		<AbsoluteFill style={{background: `radial-gradient(ellipse 90% 60% at 50% 30%, #2B2A2E 0%, ${color.charcoal} 50%, ${color.ink} 100%)`}}>
			<AbsoluteFill>
				<Ponzi3D width={1080} height={1920} />
			</AbsoluteFill>
			{/* darken the top and bottom so text reads over the set */}
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,10,11,0.92) 0%, rgba(10,10,11,0.6) 16%, rgba(10,10,11,0) 22%, rgba(10,10,11,0) 63%, rgba(10,10,11,0.8) 69%, rgba(10,10,11,0.96) 100%)'}} />
			<Vignette strength={0.7} />
			{/* header */}
			<div style={{position: 'absolute', left: 84, right: 120, top: 236}}>
				<div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
					<div style={label(22, color.gold)}>How a Ponzi scheme works</div>
					<HonestyTag text="Illustrative" delay={-14} />
				</div>
				<div key={step} style={{display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 14, ...rise(since, 0, {dist: 20, dur: 14, blur: 4})}}>
					<span style={{fontFamily: font.mono, fontSize: 30, fontWeight: 600, color: step === 3 ? color.crimsonBright : color.gold}}>0{s.n}</span>
					<span style={{fontFamily: font.serif, fontWeight: 620, fontSize: 58, letterSpacing: '-0.015em', lineHeight: 1.02, color: color.cream}}>{s.title}</span>
				</div>
			</div>
			{frame >= collapse + 30 ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 1130, display: 'flex', justifyContent: 'center'}}>
					<Stamp text="Collapsed" delay={collapse + 30} size={58} />
				</div>
			) : null}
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

export const Ponzi3DSample: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: color.ink}} />;
};
