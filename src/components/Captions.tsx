/**
 * Editorial subtitles: bold condensed sans for speech, serif italics for
 * emphasised phrases, a gold underline that follows the spoken word.
 *
 * Styles: `editorial` (default), `boxed`, `minimal`, `punch` (uppercase
 * condensed sans, the active word on a gold block in ink, 1.1× size) and
 * `clean` (no underline, no dimming, subtle shadow). With safeZone "shorts"
 * the block is kept inside x 84–960 and its bottom at or above y 1480.
 */
import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Episode} from '../schema/episode';
import type {CaptionPage} from '../lib/types';
import {CAPTION_SAFE, estimateCaptionBlock, safeCaptionY} from '../lib/captions';
import {CAPTION_Y, color, font} from '../design/tokens';

const SHADOW = '0 3px 0 rgba(0,0,0,0.55), 0 0 28px rgba(0,0,0,0.85), 0 0 6px rgba(0,0,0,0.9)';
const SHADOW_SUBTLE = '0 2px 10px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.8)';

export const Captions: React.FC<{pages: CaptionPage[]; cfg: Episode['captions']}> = ({pages, cfg}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const page = pages.find((p) => t >= p.start - 0.04 && t < p.end);
	if (!page) return null;

	const style = cfg.style;
	const punch = style === 'punch';
	const clean = style === 'clean';
	const boxed = style === 'boxed';
	const enter = interpolate(t, [page.start - 0.04, page.start + 0.12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const exit = interpolate(t, [page.end - 0.1, page.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const o = Math.min(enter, exit);
	const size = punch ? cfg.fontSize * 1.1 : cfg.fontSize;
	const left = CAPTION_SAFE.left;
	const width = CAPTION_SAFE.right - CAPTION_SAFE.left;
	const maxWidth = width - 20;
	const upper = punch || cfg.uppercase;
	const block = estimateCaptionBlock(page.words, size, maxWidth, {uppercase: upper, padding: boxed ? 32 : punch ? 12 : 0});
	const y = safeCaptionY(CAPTION_Y[page.position], block.height + 14, cfg.safeZone ?? 'shorts');

	return (
		<div
			style={{
				position: 'absolute',
				left,
				width,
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
					const isSerif = !punch && (emph === 'gold' || emph === 'crimson');
					const c = emph === 'crimson' ? color.crimsonBright : emph === 'gold' ? color.goldBright : color.cream;
					const text = upper && !isSerif ? w.text.toUpperCase() : w.text;
					if (punch) {
						// Active word on a gold block in ink; emphasis keeps its colour when not active.
						const on = active ? interpolate(t, [w.start, w.start + 0.08], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
						return (
							<span
								key={i}
								style={{
									display: 'inline-block',
									position: 'relative',
									margin: `0 ${size * 0.1}px`,
									padding: `0 ${size * 0.08}px`,
									fontFamily: font.sans,
									fontWeight: 800,
									fontStretch: '80%',
									fontSize: size,
									letterSpacing: '0.01em',
									color: on > 0.5 ? color.ink : c,
									background: on > 0 ? `rgba(221, 191, 122, ${on})` : 'transparent',
									opacity: spoken ? 1 : 0.62,
									textShadow: on > 0.5 ? 'none' : SHADOW,
									transform: active ? 'scale(1.03)' : 'scale(1)',
								}}
							>
								{text}
							</span>
						);
					}
					const underline = active && style !== 'minimal' && !clean ? interpolate(t, [w.start, Math.min(w.end, w.start + 0.18)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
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
								opacity: spoken || style === 'minimal' || clean ? 1 : 0.5,
								textShadow: clean ? SHADOW_SUBTLE : SHADOW,
								transform: active && !clean ? 'scale(1.04)' : 'scale(1)',
							}}
						>
							{text}
							{clean ? null : (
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
							)}
						</span>
					);
				})}
			</div>
		</div>
	);
};
