/** Simple money props for sketch scenes: a banknote and a coin, centred on their origin. */
import React from 'react';
import {color, font} from '../../design/tokens';

export const Bill: React.FC<{x?: number; y?: number; rotate?: number; scale?: number; opacity?: number; tint?: string}> = ({
	x = 0,
	y = 0,
	rotate = 0,
	scale = 1,
	opacity = 1,
	tint = color.goldDeep,
}) => (
	<g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
		<rect x={-30} y={-16} width={60} height={32} rx={3} fill={color.paper} stroke={tint} strokeWidth={2.5} />
		<rect x={-24} y={-10} width={48} height={20} rx={2} fill="none" stroke={tint} strokeWidth={1.2} opacity={0.6} />
		<text x={0} y={7} textAnchor="middle" fontFamily={font.serif} fontWeight={700} fontSize={20} fill={tint}>
			$
		</text>
	</g>
);

export const Coin: React.FC<{x?: number; y?: number; scale?: number; opacity?: number}> = ({x = 0, y = 0, scale = 1, opacity = 1}) => (
	<g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
		<circle r={13} fill={color.gold} stroke={color.goldBright} strokeWidth={2} />
		<circle r={8} fill="none" stroke={color.goldDeep} strokeWidth={1.4} />
	</g>
);
