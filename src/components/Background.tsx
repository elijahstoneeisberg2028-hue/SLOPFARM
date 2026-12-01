import React from 'react';
import {AbsoluteFill, Img, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Background as BackgroundCfg} from '../schema/episode';
import {asset} from '../design/assets';
import {color} from '../design/tokens';

const BASE: Record<BackgroundCfg['style'], string> = {
	charcoal: `radial-gradient(ellipse 90% 60% at 28% 16%, #2B2A2E 0%, ${color.charcoal} 48%, ${color.ink} 100%)`,
	terminal: `radial-gradient(ellipse 100% 70% at 50% 0%, #1D1C18 0%, #0E0E0F 55%, #070707 100%)`,
	paper: `radial-gradient(ellipse 80% 60% at 50% 35%, #3A3326 0%, #1A1712 60%, #0C0B09 100%)`,
	vault: `radial-gradient(ellipse 120% 70% at 50% 110%, #3A2E17 0%, #17140F 45%, #0A0A0A 100%)`,
	spotlight: `radial-gradient(ellipse 55% 75% at 50% -8%, #3B3833 0%, #161616 50%, #050505 100%)`,
	grid: `radial-gradient(ellipse 100% 80% at 70% 20%, #232327 0%, #121214 55%, #08080A 100%)`,
	ink: `linear-gradient(180deg, #0B0B0C 0%, #060606 100%)`,
};

/** Faint terminal grid with a vertical scan. */
const Grid: React.FC<{step: number; opacity: number; scan?: boolean}> = ({step, opacity, scan}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const scanY = ((frame * 6) % (height + 400)) - 200;
	return (
		<AbsoluteFill style={{opacity}}>
			<svg width={width} height={height}>
				<defs>
					<pattern id="it-grid" width={step} height={step} patternUnits="userSpaceOnUse">
						<path d={`M ${step} 0 L 0 0 0 ${step}`} fill="none" stroke={color.cream} strokeWidth={1} opacity={0.5} />
					</pattern>
					<linearGradient id="it-grid-fade" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#fff" stopOpacity={0.9} />
						<stop offset="0.7" stopColor="#fff" stopOpacity={0.4} />
						<stop offset="1" stopColor="#fff" stopOpacity={0} />
					</linearGradient>
					<mask id="it-grid-mask">
						<rect width={width} height={height} fill="url(#it-grid-fade)" />
					</mask>
				</defs>
				<rect width={width} height={height} fill="url(#it-grid)" mask="url(#it-grid-mask)" />
			</svg>
			{scan ? (
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: scanY,
						height: 220,
						background: 'linear-gradient(180deg, rgba(196,162,92,0) 0%, rgba(196,162,92,0.10) 50%, rgba(196,162,92,0) 100%)',
					}}
				/>
			) : null}
		</AbsoluteFill>
	);
};

/** Slow-drifting dust motes catching the light. */
const Dust: React.FC<{count: number; seed: string}> = ({count, seed}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill>
			{new Array(count).fill(0).map((_, i) => {
				const x0 = random(`${seed}x${i}`) * width;
				const y0 = random(`${seed}y${i}`) * height;
				const sp = 0.15 + random(`${seed}s${i}`) * 0.5;
				const r = 1 + random(`${seed}r${i}`) * 2.6;
				const y = (y0 - frame * sp + height) % height;
				const x = x0 + Math.sin((frame + i * 40) / 70) * 14;
				const tw = 0.25 + 0.55 * Math.abs(Math.sin((frame + i * 17) / 45));
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: y,
							width: r,
							height: r,
							borderRadius: r,
							background: color.cream,
							opacity: tw * 0.35,
							filter: 'blur(0.6px)',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

export const SceneBackground: React.FC<{cfg: BackgroundCfg; seed: string}> = ({cfg, seed}) => {
	const frame = useCurrentFrame();
	const sweep = interpolate(frame % 360, [0, 360], [-60, 160]);
	return (
		<AbsoluteFill style={{background: BASE[cfg.style]}}>
			{cfg.style === 'paper' ? (
				<AbsoluteFill style={{opacity: 0.18, mixBlendMode: 'screen'}}>
					<Img src={asset('textures/paper.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
				</AbsoluteFill>
			) : null}
			{cfg.style === 'terminal' ? <Grid step={54} opacity={0.07} scan /> : null}
			{cfg.style === 'grid' ? <Grid step={90} opacity={0.06} /> : null}
			{cfg.style === 'spotlight' ? (
				<AbsoluteFill
					style={{
						background: 'conic-gradient(from 168deg at 50% -6%, rgba(239,230,210,0) 0deg, rgba(239,230,210,0.10) 12deg, rgba(239,230,210,0) 24deg)',
					}}
				/>
			) : null}
			{cfg.accent !== 'none' ? (
				<AbsoluteFill
					style={{
						background: `radial-gradient(ellipse 70% 45% at 50% 100%, ${
							cfg.accent === 'crimson' ? 'rgba(176,36,44,0.30)' : 'rgba(196,162,92,0.22)'
						} 0%, rgba(0,0,0,0) 70%)`,
					}}
				/>
			) : null}
			{/* cinematic light sweep */}
			<AbsoluteFill
				style={{
					background: `linear-gradient(115deg, rgba(255,255,255,0) ${sweep - 20}%, rgba(239,230,210,0.035) ${sweep}%, rgba(255,255,255,0) ${sweep + 20}%)`,
				}}
			/>
			<Dust count={cfg.style === 'spotlight' ? 38 : 18} seed={seed} />
		</AbsoluteFill>
	);
};

export const Vignette: React.FC<{strength: number}> = ({strength}) => (
	<AbsoluteFill
		style={{
			pointerEvents: 'none',
			background: `radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${0.75 * strength}) 100%)`,
		}}
	/>
);

/** Film grain from pre-rendered noise tiles, cycled at 12 fps. */
export const Grain: React.FC<{amount: number}> = ({amount}) => {
	const frame = useCurrentFrame();
	if (amount <= 0) return null;
	const idx = Math.floor(frame / 2.5) % 6;
	const ox = Math.floor(random(`gx${idx}`) * 200);
	const oy = Math.floor(random(`gy${idx}`) * 200);
	return (
		<AbsoluteFill
			style={{
				pointerEvents: 'none',
				opacity: 0.16 * amount,
				mixBlendMode: 'overlay',
				backgroundImage: `url(${asset(`textures/grain-${idx}.png`)})`,
				backgroundSize: '512px 512px',
				backgroundPosition: `${ox}px ${oy}px`,
			}}
		/>
	);
};
