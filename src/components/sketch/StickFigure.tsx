/**
 * Minimal line-art stick figure in the channel's palette (cream lines, ink head fill, gold/crimson accents).
 * Origin is between the feet; the figure stands ~175 units tall at scale 1. Stroke width stays constant
 * on screen whatever the scale.
 */
import React from 'react';
import {color} from '../../design/tokens';

export type Expression = 'neutral' | 'happy' | 'worried' | 'shocked';
/** Arm pose in degrees: 0 = hanging straight down, 90 = out to the side, 180 = straight up. */
export type ArmPose = {shoulder: number; elbow: number};

export const POSE = {
	rest: {shoulder: 14, elbow: 6},
	cheer: {shoulder: 158, elbow: 14},
	reach: {shoulder: 128, elbow: -6},
	give: {shoulder: 112, elbow: 18},
	shocked: {shoulder: 120, elbow: 70},
	carry: {shoulder: 40, elbow: 70},
} as const satisfies Record<string, ArmPose>;

export const lerpPose = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({
	shoulder: a.shoulder + (b.shoulder - a.shoulder) * t,
	elbow: a.elbow + (b.elbow - a.elbow) * t,
});

const rad = (d: number) => (d * Math.PI) / 180;
/** Point at `len` from (x,y) along an angle measured from straight down; `side` mirrors left/right. */
const limb = (x: number, y: number, angle: number, len: number, side: 1 | -1) => ({
	x: x + Math.sin(rad(angle)) * len * side,
	y: y + Math.cos(rad(angle)) * len,
});

export type StickFigureProps = {
	x: number;
	y: number;
	scale?: number;
	line?: string;
	accent?: string;
	/** Jacket and tie — marks the scheme's operator. */
	suit?: boolean;
	expression?: Expression;
	leftArm?: ArmPose;
	rightArm?: ArmPose;
	/** Walk cycle phase in radians; `walkAmount` 0..1 blends from standing to full stride. */
	walk?: number;
	walkAmount?: number;
	/** Whole-body lean in degrees (positive leans right). */
	lean?: number;
	/** 1 = faces right (default), -1 = mirrored to face left. */
	facing?: 1 | -1;
	opacity?: number;
	/** 0..1 draw-on reveal of the lines. */
	reveal?: number;
	/** Returns the right hand's position in canvas units (for props held in the hand). */
	children?: React.ReactNode;
};

export const StickFigure: React.FC<StickFigureProps> = ({
	x,
	y,
	scale = 1,
	line = color.cream,
	accent = color.gold,
	suit = false,
	expression = 'neutral',
	leftArm = POSE.rest,
	rightArm = POSE.rest,
	walk = 0,
	walkAmount = 0,
	lean = 0,
	facing = 1,
	opacity = 1,
	reveal = 1,
	children,
}) => {
	const sw = 6.5 / Math.sqrt(scale); // constant-ish on screen, slightly heavier for small figures
	const stride = Math.sin(walk) * 26 * walkAmount;
	const bob = Math.abs(Math.cos(walk)) * 4 * walkAmount;
	const hip = {x: 0, y: -66 + bob};
	const shoulder = {x: 0, y: -118 + bob};
	const head = {x: 0, y: -146 + bob};

	const leg = (angle: number, side: 1 | -1) => {
		const knee = limb(hip.x, hip.y, angle, 34, side);
		const foot = limb(knee.x, knee.y, angle * 0.45 - Math.max(0, -angle) * 0.4, 33, side);
		return `M ${hip.x} ${hip.y} L ${knee.x} ${knee.y} L ${foot.x} ${foot.y}`;
	};
	const arm = (p: ArmPose, side: 1 | -1) => {
		const elbow = limb(shoulder.x, shoulder.y, p.shoulder, 30, side);
		const hand = limb(elbow.x, elbow.y, p.shoulder + p.elbow, 29, side);
		return {d: `M ${shoulder.x} ${shoulder.y} L ${elbow.x} ${elbow.y} L ${hand.x} ${hand.y}`, hand};
	};
	const swing = Math.sin(walk) * 22 * walkAmount;
	const la = arm({shoulder: leftArm.shoulder - swing, elbow: leftArm.elbow}, -1);
	const ra = arm({shoulder: rightArm.shoulder + swing, elbow: rightArm.elbow}, 1);
	const draw = (len: number) => (reveal >= 1 ? {} : {strokeDasharray: len, strokeDashoffset: len * (1 - reveal)});
	const common = {fill: 'none', stroke: line, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

	return (
		<g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale}) rotate(${lean})`} opacity={opacity}>
			{/* legs + body */}
			<path d={leg(stride, 1)} {...common} {...draw(80)} />
			<path d={leg(-stride, -1)} {...common} {...draw(80)} />
			{suit ? (
				<g opacity={reveal}>
					<path
						d={`M ${-17} ${shoulder.y + 2} L 17 ${shoulder.y + 2} L 13 ${hip.y + 4} L -13 ${hip.y + 4} Z`}
						fill={color.slate}
						stroke={line}
						strokeWidth={sw * 0.7}
						strokeLinejoin="round"
					/>
					<path d={`M -5 ${shoulder.y + 3} L 5 ${shoulder.y + 3} L 3 ${shoulder.y + 10} L 6 ${shoulder.y + 34} L 0 ${shoulder.y + 41} L -6 ${shoulder.y + 34} L -3 ${shoulder.y + 10} Z`} fill={accent} />
				</g>
			) : (
				<path d={`M ${shoulder.x} ${shoulder.y - 6} L ${hip.x} ${hip.y}`} {...common} {...draw(60)} />
			)}
			<path d={la.d} {...common} {...draw(64)} />
			<path d={ra.d} {...common} {...draw(64)} />
			{/* head */}
			<circle cx={head.x} cy={head.y} r={22} fill={color.ink} fillOpacity={Math.min(1, reveal * 1.5)} stroke={line} strokeWidth={sw * 0.85} {...draw(140)} />
			<g opacity={reveal >= 1 ? 1 : Math.max(0, reveal * 2 - 1)}>
				<Face cx={head.x} cy={head.y} expression={expression} ink={line} sw={sw} />
			</g>
			{children ? <g transform={`translate(${ra.hand.x} ${ra.hand.y})`}>{children}</g> : null}
		</g>
	);
};

const Face: React.FC<{cx: number; cy: number; expression: Expression; ink: string; sw: number}> = ({cx, cy, expression, ink, sw}) => {
	const eyeY = cy - 3;
	const m = {fill: 'none', stroke: ink, strokeWidth: sw * 0.5, strokeLinecap: 'round' as const};
	const eyes =
		expression === 'shocked' ? (
			<>
				<circle cx={cx - 8} cy={eyeY} r={3.6} fill="none" stroke={ink} strokeWidth={sw * 0.38} />
				<circle cx={cx + 8} cy={eyeY} r={3.6} fill="none" stroke={ink} strokeWidth={sw * 0.38} />
			</>
		) : expression === 'happy' ? (
			<>
				<path d={`M ${cx - 11} ${eyeY + 1} Q ${cx - 8} ${eyeY - 4} ${cx - 5} ${eyeY + 1}`} {...m} />
				<path d={`M ${cx + 5} ${eyeY + 1} Q ${cx + 8} ${eyeY - 4} ${cx + 11} ${eyeY + 1}`} {...m} />
			</>
		) : (
			<>
				<circle cx={cx - 8} cy={eyeY} r={2.6} fill={ink} />
				<circle cx={cx + 8} cy={eyeY} r={2.6} fill={ink} />
			</>
		);
	const brows =
		expression === 'worried' || expression === 'shocked' ? (
			<>
				<path d={`M ${cx - 13} ${eyeY - 7} L ${cx - 4} ${eyeY - 10}`} {...m} />
				<path d={`M ${cx + 4} ${eyeY - 10} L ${cx + 13} ${eyeY - 7}`} {...m} />
			</>
		) : null;
	const mouth =
		expression === 'happy' ? (
			<path d={`M ${cx - 9} ${cy + 7} Q ${cx} ${cy + 16} ${cx + 9} ${cy + 7}`} {...m} />
		) : expression === 'shocked' ? (
			<ellipse cx={cx} cy={cy + 10} rx={4.5} ry={6} fill="none" stroke={ink} strokeWidth={sw * 0.42} />
		) : expression === 'worried' ? (
			<path d={`M ${cx - 8} ${cy + 12} Q ${cx - 3} ${cy + 7} ${cx} ${cy + 10} Q ${cx + 4} ${cy + 13} ${cx + 8} ${cy + 9}`} {...m} />
		) : (
			<path d={`M ${cx - 6} ${cy + 10} L ${cx + 6} ${cy + 10}`} {...m} />
		);
	return (
		<>
			{eyes}
			{brows}
			{mouth}
		</>
	);
};
