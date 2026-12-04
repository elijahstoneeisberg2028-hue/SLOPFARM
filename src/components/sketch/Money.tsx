/** Simple money props for sketch scenes: banknote, coin and a cash pile, centred on their origin. */
import React from 'react';
import {color, font} from '../../design/tokens';

export const Bill: React.FC<{x?: number; y?: number; rotate?: number; scale?: number; opacity?: number; tint?: string; symbol?: string}> = ({
	x = 0,
	y = 0,
	rotate = 0,
	scale = 1,
	opacity = 1,
	tint = color.goldDeep,
	symbol = '$',
}) => (
	<g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
		<rect x={-30} y={-16} width={60} height={32} rx={3} fill={color.paper} stroke={tint} strokeWidth={2.5} />
		<rect x={-24} y={-10} width={48} height={20} rx={2} fill="none" stroke={tint} strokeWidth={1.2} opacity={0.6} />
		<text x={0} y={7} textAnchor="middle" fontFamily={font.serif} fontWeight={700} fontSize={20} fill={tint}>
			{symbol}
		</text>
	</g>
);

export const Coin: React.FC<{x?: number; y?: number; scale?: number; opacity?: number}> = ({x = 0, y = 0, scale = 1, opacity = 1}) => (
	<g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
		<circle r={13} fill={color.gold} stroke={color.goldBright} strokeWidth={2} />
		<circle r={8} fill="none" stroke={color.goldDeep} strokeWidth={1.4} />
	</g>
);

/**
 * A pile of banded cash bundles whose height follows `level` (0..1). Origin = centre of the base.
 * With `showEmpty`, a dashed outline (`empty` tint, crimson by default) marks where the money was.
 */
export const CashPile: React.FC<{x?: number; y?: number; level: number; scale?: number; bundles?: number; empty?: string; symbol?: string; showEmpty?: boolean}> = ({
	x = 0,
	y = 0,
	level,
	scale = 1,
	bundles = 9,
	empty = color.crimsonBright,
	symbol = '$',
	showEmpty = true,
}) => {
	const shown = level * bundles;
	const bw = 96;
	const bh = 22;
	return (
		<g transform={`translate(${x} ${y}) scale(${scale})`}>
			<rect x={-bw / 2 - 10} y={-bh * bundles - 6} width={bw + 20} height={bh * bundles + 6} fill="none" stroke={empty} strokeWidth={2} strokeDasharray="8 8" opacity={showEmpty ? Math.max(0, 1 - shown) * 0.9 : 0} />
			<line x1={-bw / 2 - 26} y1={0} x2={bw / 2 + 26} y2={0} stroke={color.cream} strokeWidth={3} strokeLinecap="round" />
			{new Array(bundles).fill(0).map((_, i) => {
				const vis = Math.max(0, Math.min(1, shown - i));
				if (vis <= 0) return null;
				const off = (i % 2 === 0 ? -1 : 1) * 4;
				return (
					<g key={i} transform={`translate(${off} ${-bh * (i + 1)})`} opacity={vis}>
						<rect x={-bw / 2} y={0} width={bw} height={bh - 2} rx={2} fill={color.paper} stroke={color.goldDeep} strokeWidth={2} />
						<rect x={-9} y={0} width={18} height={bh - 2} fill={color.gold} />
						<text x={-bw / 4 - 4} y={bh - 7} textAnchor="middle" fontFamily={font.serif} fontWeight={700} fontSize={14} fill={color.goldDeep}>
							{symbol}
						</text>
						<text x={bw / 4 + 4} y={bh - 7} textAnchor="middle" fontFamily={font.serif} fontWeight={700} fontSize={14} fill={color.goldDeep}>
							{symbol}
						</text>
					</g>
				);
			})}
		</g>
	);
};
