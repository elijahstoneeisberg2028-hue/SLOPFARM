/**
 * Thumbnail engine: documentary "case file" covers. Renders as stills in a
 * vertical 1080×1920 cover and a 1280×720 wide variant.
 */
import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import type {Episode} from '../schema/episode';
import type {DataTable} from '../lib/types';
import {useFontsReady} from '../design/fonts';
import {asset, episodeAsset} from '../design/assets';
import {color, font} from '../design/tokens';
import {Logo, Wordmark} from '../components/Brand';
import {Illustration, SilhouetteArt} from '../components/Illustrations';
import {fitWrapped} from '../components/Text';

export interface ThumbnailProps {
	episode: unknown;
	data: DataTable;
	variant: 'vertical' | 'wide';
	[key: string]: unknown;
}

const CrashLine: React.FC<{width: number; height: number; points: number[]; accent: string}> = ({width, height, points, accent}) => {
	if (points.length < 2) return null;
	const min = Math.min(...points);
	const max = Math.max(...points);
	const d = points
		.map((v, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * width).toFixed(1)},${(height - ((v - min) / (max - min || 1)) * height).toFixed(1)}`)
		.join(' ');
	return (
		<svg width={width} height={height} style={{overflow: 'visible'}}>
			<path d={`${d} L${width},${height} L0,${height} Z`} fill={accent} opacity={0.14} />
			<path d={d} fill="none" stroke={accent} strokeWidth={8} opacity={0.35} style={{filter: 'blur(6px)'}} />
			<path d={d} fill="none" stroke={color.cream} strokeWidth={5} strokeLinejoin="round" />
		</svg>
	);
};

export const ThumbnailComposition: React.FC<ThumbnailProps> = (props) => {
	const fontsReady = useFontsReady();
	return fontsReady ? <ThumbnailInner {...props} /> : <AbsoluteFill style={{background: color.ink}} />;
};

const ThumbnailInner: React.FC<ThumbnailProps> = ({episode: ep, data, variant}) => {
	const episode = ep as Episode;
	const th = episode.thumbnail;
	const wide = variant === 'wide';
	const W = wide ? 1280 : 1080;
	const H = wide ? 720 : 1920;
	const accent = th.accent === 'gold' ? color.goldBright : color.crimsonBright;
	const pad = wide ? 56 : 84;

	const textW = wide ? 700 : W - pad * 2;
	const headSize = fitWrapped(th.headline, {
		fontFamily: 'Newsreader',
		fontWeight: 700,
		maxWidth: textW * 0.97,
		maxLines: wide ? 3 : 4,
		maxSize: Math.round((wide ? 92 : 150) * th.headlineScale),
		minSize: wide ? 46 : 70,
	}).fontSize;

	const lineChart = episode.scenes.map((s) => s.visual).find((v) => v.type === 'lineChart');
	const series = lineChart && lineChart.type === 'lineChart' && lineChart.data ? (data[lineChart.data.file] ?? []).filter((p) => (!lineChart.data!.from || String(p.x) >= lineChart.data!.from) && (!lineChart.data!.to || String(p.x) <= lineChart.data!.to)).map((p) => p.y) : [];

	const art = (() => {
		if (th.image) return <Img src={episodeAsset(episode.id, th.image)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(0.6) contrast(1.1)'}} />;
		if (th.layout === 'portrait' || th.illustration === 'silhouette') {
			const h = wide ? 680 : 1100;
			return <SilhouetteArt width={h * 0.77} height={h} variant="male" delay={-200} />;
		}
		if (th.illustration) {
			const h = wide ? 560 : 860;
			return <Illustration name={th.illustration} width={h * 1.14} height={h} delay={-200} />;
		}
		return null;
	})();

	return (
		<AbsoluteFill style={{background: `radial-gradient(ellipse 90% 70% at 70% 30%, #2A2622 0%, ${color.charcoal} 50%, ${color.ink} 100%)`, overflow: 'hidden'}}>
			<AbsoluteFill style={{opacity: 0.1, mixBlendMode: 'screen'}}>
				<Img src={asset('textures/paper.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
			</AbsoluteFill>
			{th.layout === 'chart' || series.length > 1 ? (
				<div style={{position: 'absolute', left: wide ? 0 : -20, bottom: wide ? 40 : 900, opacity: th.layout === 'chart' ? 1 : 0.7}}>
					<CrashLine width={wide ? 1280 : 1120} height={wide ? 260 : 380} points={series} accent={accent} />
				</div>
			) : null}
			{/* art */}
			<div
				style={{
					position: 'absolute',
					right: wide ? -40 : (W - (wide ? 0 : 1100 * 0.77)) / 2 - 40,
					top: wide ? 40 : 330,
					opacity: th.layout === 'chart' ? 0.35 : 0.9,
					...(th.image ? {left: wide ? 640 : 0, right: 0, top: 0, bottom: wide ? 0 : 900} : {}),
				}}
			>
				{art}
			</div>
			<AbsoluteFill style={{background: wide ? 'linear-gradient(90deg, rgba(10,10,11,0.96) 0%, rgba(10,10,11,0.8) 48%, rgba(10,10,11,0) 75%)' : 'linear-gradient(0deg, rgba(10,10,11,0.97) 0%, rgba(10,10,11,0.8) 38%, rgba(10,10,11,0.0) 58%)'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 75% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.7) 100%)'}} />

			{/* frame + brand */}
			<div style={{position: 'absolute', inset: wide ? 18 : 28, border: `2px solid ${color.gold}`, opacity: 0.55}} />
			<div style={{position: 'absolute', left: pad, top: wide ? 44 : 96, display: 'flex', alignItems: 'center', gap: 16}}>
				<Logo size={wide ? 46 : 64} />
				<Wordmark size={wide ? 20 : 28} />
			</div>

			{/* text block */}
			<div style={{position: 'absolute', left: pad, width: textW, bottom: wide ? 54 : 230}}>
				{th.kicker ? (
					<div style={{fontFamily: font.sans, fontWeight: 700, fontStretch: '76%', letterSpacing: '0.24em', fontSize: wide ? 22 : 30, color: color.goldBright, textTransform: 'uppercase'}}>{th.kicker}</div>
				) : null}
				{th.figure ? (
					<div style={{marginTop: wide ? 10 : 18, display: 'flex', alignItems: 'baseline', gap: 18}}>
						<div style={{fontFamily: font.mono, fontWeight: 600, fontSize: wide ? 104 : 190, color: accent, letterSpacing: '-0.04em', lineHeight: 1, textShadow: `0 0 50px ${accent}55`}}>{th.figure}</div>
					</div>
				) : null}
				{th.figureLabel ? (
					<div style={{fontFamily: font.sans, fontWeight: 650, fontStretch: '80%', letterSpacing: '0.16em', fontSize: wide ? 20 : 28, color: color.creamDim, textTransform: 'uppercase', marginTop: 6}}>{th.figureLabel}</div>
				) : null}
				<div style={{height: 3, width: wide ? 140 : 200, background: accent, margin: wide ? '18px 0 16px' : '30px 0 26px'}} />
				<div style={{fontFamily: font.serif, fontWeight: 700, fontSize: headSize, lineHeight: 1.0, letterSpacing: '-0.02em', color: color.cream, textWrap: 'balance' as React.CSSProperties['textWrap']}}>{th.headline}</div>
				{th.date || th.subject ? (
					<div style={{marginTop: wide ? 14 : 24, fontFamily: font.mono, fontSize: wide ? 22 : 30, color: color.muted}}>{[th.subject, th.date].filter(Boolean).join(' · ')}</div>
				) : null}
			</div>
		</AbsoluteFill>
	);
};
