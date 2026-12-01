/**
 * Editorial subtitles: bold condensed sans for speech, serif italics for
 * emphasised phrases, a gold underline that follows the spoken word.
 */
import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Episode} from '../schema/episode';
import type {CaptionPage} from '../lib/types';
import {CAPTION_Y, color, font, SAFE} from '../design/tokens';

export const Captions: React.FC<{pages: CaptionPage[]; cfg: Episode['captions']}> = ({pages, cfg}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const page = pages.find((p) => t >= p.start - 0.04 && t < p.end);
	if (!page) return null;

	const enter = interpolate(t, [page.start - 0.04, page.start + 0.12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const exit = interpolate(t, [page.end - 0.1, page.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const o = Math.min(enter, exit);
	const y = CAPTION_Y[page.position];
	const size = cfg.fontSize;
	const maxWidth = SAFE.right - SAFE.left - 20;

	const boxed = cfg.style === 'boxed';
	return (
		<div
			style={{
				position: 'absolute',
				left: SAFE.left,
				width: SAFE.right - SAFE.left,
				top: y,
				transform: `translateY(-50%) translateY(${(1 - enter) * 14}px)`,
				display: 'flex',
				justifyContent: 'center',
				opacity: o,
			}}
		>
			<div
				style={{
					maxWidth,
					textAlign: 'center',
					lineHeight: 1.14,
					padding: boxed ? '14px 26px 18px' : 0,
					background: boxed ? 'rgba(10,10,11,0.78)' : 'transparent',
					textWrap: 'balance' as React.CSSProperties['textWrap'],
				}}
			>
				{page.words.map((w, i) => {
					const active = t >= w.start && t < w.end + 0.06;
					const spoken = t >= w.start;
					const emph = w.emphasis;
					const isSerif = emph === 'gold' || emph === 'crimson';
					const c = emph === 'crimson' ? color.crimsonBright : emph === 'gold' ? color.goldBright : color.cream;
					const underline = active && cfg.style !== 'minimal' ? interpolate(t, [w.start, Math.min(w.end, w.start + 0.18)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : spoken ? 0 : 0;
					const text = cfg.uppercase && !isSerif ? w.text.toUpperCase() : w.text;
					return (
						<span
							key={i}
							style={{
								display: 'inline-block',
								position: 'relative',
								margin: `0 ${size * 0.13}px`,
								fontFamily: isSerif ? font.serif : font.sans,
								fontStyle: isSerif ? 'italic' : 'normal',
								fontWeight: isSerif ? 600 : 780,
								fontStretch: isSerif ? undefined : '88%',
								fontSize: isSerif ? size * 1.08 : size,
								letterSpacing: isSerif ? '-0.01em' : '-0.005em',
								color: c,
								opacity: spoken || cfg.style === 'minimal' ? 1 : 0.5,
								textShadow: '0 3px 0 rgba(0,0,0,0.55), 0 0 28px rgba(0,0,0,0.85), 0 0 6px rgba(0,0,0,0.9)',
								transform: active ? 'scale(1.04)' : 'scale(1)',
							}}
						>
							{text}
							<span
								style={{
									position: 'absolute',
									left: 0,
									right: 0,
									bottom: -size * 0.08,
									height: Math.max(4, size * 0.075),
									background: emph === 'crimson' ? color.crimsonBright : color.gold,
									transformOrigin: 'left center',
									transform: `scaleX(${underline})`,
									boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
								}}
							/>
						</span>
					);
				})}
			</div>
		</div>
	);
};
