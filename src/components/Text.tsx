import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {measureText} from '@remotion/layout-utils';
import {font} from '../design/tokens';
import {markupSegments} from '../lib/markup';
import {color} from '../design/tokens';

const reported = new Set<string>();

/**
 * Reports text that overflows its box. The renderer captures these browser
 * logs and writes them into the QC report.
 */
export const useOverflowCheck = (ref: React.RefObject<HTMLElement | null>, id: string) => {
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el || reported.has(id)) return;
		const over = el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2;
		if (over) {
			reported.add(id);
			console.warn(`[QC:overflow] ${id} (${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight})`);
		}
	});
};

/** Greedy word-wrap measurement to find the largest font size that fits. */
export const fitWrapped = (
	text: string,
	o: {fontFamily: string; fontWeight: number; maxWidth: number; maxLines: number; maxSize: number; minSize: number; letterSpacing?: string},
): {fontSize: number; lines: number} => {
	const words = text.split(/\s+/).filter(Boolean);
	for (let size = o.maxSize; size >= o.minSize; size -= 2) {
		const space = measureText({text: ' ', fontFamily: o.fontFamily, fontSize: size, fontWeight: o.fontWeight, letterSpacing: o.letterSpacing, validateFontIsLoaded: false}).width;
		let lines = 1;
		let line = 0;
		let ok = true;
		for (const w of words) {
			const ww = measureText({text: w, fontFamily: o.fontFamily, fontSize: size, fontWeight: o.fontWeight, letterSpacing: o.letterSpacing, validateFontIsLoaded: false}).width;
			if (ww > o.maxWidth) {
				ok = false;
				break;
			}
			if (line === 0) line = ww;
			else if (line + space + ww <= o.maxWidth) line += space + ww;
			else {
				lines++;
				line = ww;
			}
		}
		if (ok && lines <= o.maxLines) return {fontSize: size, lines};
	}
	return {fontSize: o.minSize, lines: o.maxLines};
};

/** Serif display headline that sizes itself to the box. */
export const Headline: React.FC<{
	text: string;
	id: string;
	maxWidth: number;
	maxLines?: number;
	maxSize?: number;
	minSize?: number;
	weight?: number;
	italic?: boolean;
	color?: string;
	align?: 'left' | 'center';
	style?: React.CSSProperties;
	lineHeight?: number;
}> = ({text, id, maxWidth, maxLines = 3, maxSize = 120, minSize = 44, weight = 560, italic, color: c = color.cream, align = 'left', style, lineHeight = 1.02}) => {
	const ref = useRef<HTMLDivElement>(null);
	const plain = useMemo(() => markupSegments(text).map((s) => s.text).join(''), [text]);
	const {fontSize} = useMemo(
		() => fitWrapped(plain, {fontFamily: 'Newsreader', fontWeight: weight, maxWidth: maxWidth * 0.97, maxLines, maxSize, minSize}),
		[plain, weight, maxWidth, maxLines, maxSize, minSize],
	);
	useOverflowCheck(ref, `headline:${id}`);
	return (
		<div
			ref={ref}
			style={{
				fontFamily: font.serif,
				fontWeight: weight,
				fontStyle: italic ? 'italic' : 'normal',
				fontSize,
				lineHeight,
				letterSpacing: '-0.015em',
				color: c,
				width: maxWidth,
				maxHeight: fontSize * (lineHeight * maxLines + 0.32),
				paddingBottom: fontSize * 0.06,
				overflow: 'hidden',
				textAlign: align,
				textWrap: 'balance' as React.CSSProperties['textWrap'],
				...style,
			}}
		>
			<Marked text={text} />
		</div>
	);
};

/** Render inline *gold* / **crimson** markup. */
export const Marked: React.FC<{text: string; goldStyle?: React.CSSProperties; crimsonStyle?: React.CSSProperties}> = ({text, goldStyle, crimsonStyle}) => (
	<>
		{markupSegments(text).map((s, i) =>
			s.kind === 'gold' ? (
				<span key={i} style={{color: color.goldBright, fontStyle: 'italic', ...goldStyle}}>
					{s.text}
				</span>
			) : s.kind === 'crimson' ? (
				<span key={i} style={{color: color.crimsonBright, ...crimsonStyle}}>
					{s.text}
				</span>
			) : (
				<React.Fragment key={i}>{s.text}</React.Fragment>
			),
		)}
	</>
);

/** Condensed tracked label. */
export const Label: React.FC<{children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties}> = ({
	children,
	size = 24,
	color: c = color.gold,
	style,
}) => (
	<div
		style={{
			fontFamily: font.sans,
			fontSize: size,
			fontWeight: 640,
			fontStretch: '76%',
			letterSpacing: '0.24em',
			textTransform: 'uppercase',
			color: c,
			lineHeight: 1.2,
			...style,
		}}
	>
		{children}
	</div>
);

/** Thin rule that draws itself in. */
export const Rule: React.FC<{progress: number; color?: string; width?: number | string; thickness?: number; style?: React.CSSProperties}> = ({
	progress,
	color: c = color.gold,
	width = '100%',
	thickness = 2,
	style,
}) => (
	<div style={{width, height: thickness, position: 'relative', ...style}}>
		<div style={{position: 'absolute', inset: 0, background: c, transformOrigin: 'left center', transform: `scaleX(${progress})`}} />
	</div>
);
