/**
 * ILLUSTRATIVE sketch scene: how a Ponzi scheme works, in ~10 s (300 frames at 30 fps).
 *   1. New investors hand money to the operator (the "fund" pile grows).
 *   2. Part of it is passed up to early investors as fake "returns".
 *   3. New money dries up (new investors fade away, the inflow turns crimson).
 *   4. The pile hits zero and everything collapses (operator flees, stamp, shake).
 * Generic stick figures only; nothing here is data.
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {color, font} from '../../design/tokens';
import {easeInOut, easeOut, prog} from '../../design/motion';
import {StickFigure, POSE, lerpPose, type Expression} from './StickFigure';
import {Bill, CashPile} from './Money';

export const PONZI_FRAMES = 300;
/** Beat boundaries in frames (shared with the header/caption text). */
export const PONZI_BEATS = [0, 105, 168, 228] as const;

const VB = {w: 1080, h: 820};
const PILE = {x: 660, y: 540, bundleH: 22, bundles: 9, scale: 1.25};
const OPERATOR = {x: 440, y: 540};
const EARLY = [
	{x: 190, y: 250, facing: 1 as const},
	{x: 890, y: 250, facing: -1 as const},
];
const NEW = [
	{x: 100, facing: 1 as const, from: -90},
	{x: 290, facing: 1 as const, from: -260},
	{x: 790, facing: -1 as const, from: 1340},
	{x: 980, facing: -1 as const, from: 1170},
];
const NEW_Y = 800;
const NEW_SCALE = 0.95;
const EARLY_SCALE = 1.05;
const OP_SCALE = 1.3;
/** Panicked hands-up pose for the collapse. */
const PANIC = {shoulder: 118, elbow: -4};

const FLIGHT = 22; // frames a bill takes to fly
const IN_W = 0.075; // pile level per arriving bill
// Inflows: every new investor hands over a bill in four rounds; none after ~142 (the money dries up).
const INFLOWS = NEW.flatMap((_, i) => [0, 1, 2, 3].map((r) => ({who: i, at: 46 + i * 6 + r * 26})));
// Outflows ("returns") alternate between the two early investors until the pile is empty.
const OUTFLOWS = new Array(11).fill(0).map((_, k) => ({to: k % 2, at: 118 + k * 11}));
const OUT_W = (INFLOWS.length * IN_W) / OUTFLOWS.length;

const pileLevel = (frame: number) => {
	let l = 0;
	for (const f of INFLOWS) l += IN_W * prog(frame, f.at + FLIGHT - 4, 4);
	for (const f of OUTFLOWS) l -= OUT_W * prog(frame, f.at, 4);
	return Math.max(0, Math.min(1, l));
};
const pileTop = (level: number) => PILE.y - level * PILE.bundles * PILE.bundleH * PILE.scale;

const bez = (a: {x: number; y: number}, b: {x: number; y: number}, lift: number, t: number) => {
	const c = {x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift};
	const u = 1 - t;
	return {x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y};
};

/** A flowing dashed arrow; `flow` animates the dashes, `tint` switches gold → crimson. */
const FlowArrow: React.FC<{d: string; head: {x: number; y: number; angle: number}; opacity: number; tint: string; flow: number}> = ({d, head, opacity, tint, flow}) => (
	<g opacity={opacity}>
		<path d={d} fill="none" stroke={tint} strokeWidth={3} strokeDasharray="4 14" strokeDashoffset={-flow} strokeLinecap="round" />
		<path
			d="M -14 -9 L 0 0 L -14 9"
			transform={`translate(${head.x} ${head.y}) rotate(${head.angle})`}
			fill="none"
			stroke={tint}
			strokeWidth={3.5}
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</g>
);

const Tag: React.FC<{x: number; y: number; text: string; opacity?: number; tint?: string; size?: number}> = ({x, y, text, opacity = 1, tint = color.muted, size = 19}) => (
	<text x={x} y={y} textAnchor="middle" fontFamily={font.sans} fontWeight={650} fontSize={size} letterSpacing="0.22em" fill={tint} opacity={opacity} style={{fontStretch: '78%'}}>
		{text}
	</text>
);

export const PonziScene: React.FC<{width: number; height: number; symbol?: string}> = ({width, height, symbol = '$'}) => {
	const frame = useCurrentFrame();
	const [, b2, b3, b4] = PONZI_BEATS;
	const draw = prog(frame, -10, 20); // already ~60% drawn on frame 0 (hook frame shows the picture)
	const level = pileLevel(frame);
	const top = pileTop(level);

	// --- operator -----------------------------------------------------------------
	const opExpr: Expression = frame >= b4 - 4 ? 'shocked' : frame >= b3 + 12 ? 'worried' : frame >= 60 ? 'happy' : 'neutral';
	const runP = prog(frame, b4 + 14, 52, easeInOut);
	const opX = OPERATOR.x - runP * 800; // flees off to the left
	const running = frame >= b4 + 12;
	const opGiving = OUTFLOWS.some((o) => frame >= o.at - 6 && frame < o.at + 6);
	const opArm = running ? POSE.reach : opGiving ? POSE.give : POSE.carry;

	// --- new investors fade to ghosts once the money dries up -----------------------
	const ghost = interpolate(frame, [b3 - 6, b3 + 24], [1, 0.16], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const inflowTint = frame >= b3 ? color.crimsonBright : color.gold;
	const inflowOpacity = interpolate(frame, [36, 50], [0, 0.85], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (frame >= b4 ? 0.4 : 1);
	const returnsOpacity = interpolate(frame, [b2 - 4, b2 + 10], [0, 0.85], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (frame >= b4 ? 0.25 : 1);

	// --- collapse: shake + "$0" -----------------------------------------------------
	const shakeAmt = interpolate(frame, [b4, b4 + 4, b4 + 22], [0, 14, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const shakeX = Math.sin(frame * 2.7) * shakeAmt;
	const shakeY = Math.cos(frame * 3.3) * shakeAmt * 0.6;
	const zeroP = prog(frame, b4 + 2, 12);

	return (
		<svg width={width} height={height} viewBox={`0 0 ${VB.w} ${VB.h}`} style={{overflow: 'visible'}}>
			<g transform={`translate(${shakeX} ${shakeY})`}>
				{/* flows */}
				<FlowArrow d="M 200 640 Q 380 590 570 575" head={{x: 570, y: 575, angle: -6}} opacity={inflowOpacity} tint={inflowTint} flow={frame < b3 ? frame * 1.6 : b3 * 1.6} />
				<FlowArrow d="M 880 640 Q 800 600 755 578" head={{x: 755, y: 578, angle: -150}} opacity={inflowOpacity} tint={inflowTint} flow={frame < b3 ? frame * 1.6 : b3 * 1.6} />
				<FlowArrow d={`M 620 ${Math.min(top, 480) - 10} Q 430 200 300 150`} head={{x: 300, y: 150, angle: 190}} opacity={returnsOpacity} tint={color.goldBright} flow={frame * 1.6} />
				<FlowArrow d={`M 700 ${Math.min(top, 480) - 10} Q 790 210 790 150`} head={{x: 790, y: 150, angle: -92}} opacity={returnsOpacity} tint={color.goldBright} flow={frame * 1.6} />
				<Tag x={540} y={110} text={'“RETURNS”'} tint={color.goldBright} opacity={returnsOpacity} size={22} />
				<Tag x={540} y={668} text={frame >= b3 ? 'NO NEW MONEY' : 'NEW MONEY'} tint={frame >= b3 ? color.crimsonBright : color.gold} opacity={inflowOpacity} size={22} />

				{/* the "fund" */}
				<g opacity={draw}>
					<CashPile x={PILE.x} y={PILE.y} level={level} bundles={PILE.bundles} scale={PILE.scale} symbol={symbol} showEmpty={frame >= b3} />
					<Tag x={PILE.x} y={PILE.y + 36} text={'THE “FUND”'} />
					<text
						x={PILE.x}
						y={PILE.y - 110}
						textAnchor="middle"
						fontFamily={font.mono}
						fontWeight={600}
						fontSize={84}
						fill={color.crimsonBright}
						opacity={zeroP}
						transform={`translate(${PILE.x} ${PILE.y - 130}) scale(${1.6 - 0.6 * zeroP}) translate(${-PILE.x} ${-(PILE.y - 130)})`}
					>
						{symbol}0
					</text>
				</g>

				{/* operator */}
				<StickFigure
					x={opX}
					y={OPERATOR.y}
					scale={OP_SCALE}
					facing={running ? -1 : 1}
					suit
					accent={color.crimsonBright}
					expression={opExpr}
					reveal={draw}
					rightArm={opArm}
					leftArm={running ? POSE.reach : POSE.rest}
					walk={running ? frame * 0.55 : 0}
					walkAmount={running ? 1 : 0}
					lean={running ? 10 : 0}
				/>
				<Tag x={OPERATOR.x} y={OPERATOR.y + 36} text="OPERATOR" opacity={1 - runP} />

				{/* early investors */}
				{EARLY.map((e, i) => {
					const gotPaid = OUTFLOWS.filter((o) => o.to === i && frame >= o.at + FLIGHT - 2).length;
					const catching = OUTFLOWS.some((o) => o.to === i && frame >= o.at + FLIGHT - 10 && frame < o.at + FLIGHT + 8);
					const expr: Expression = frame >= b4 + 6 ? 'shocked' : gotPaid > 0 ? 'happy' : 'neutral';
					const arm = frame >= b4 + 6 ? PANIC : catching ? POSE.reach : gotPaid > 0 ? lerpPose(POSE.rest, POSE.cheer, 0.25) : POSE.rest;
					return (
						<g key={i}>
							<StickFigure x={e.x} y={e.y} scale={EARLY_SCALE} facing={e.facing} expression={expr} reveal={draw} rightArm={arm} leftArm={frame >= b4 + 6 ? PANIC : POSE.rest} />
							<Tag x={e.x} y={e.y + 34} text="EARLY INVESTOR" opacity={draw} size={19} />
						</g>
					);
				})}

				{/* new investors */}
				{NEW.map((n, i) => {
					const walkP = prog(frame, 6 + i * 4, 36, easeOut);
					const x = n.from + (n.x - n.from) * walkP;
					const giving = INFLOWS.some((f) => f.who === i && frame >= f.at - 8 && frame < f.at + 4);
					const expr: Expression = frame >= b3 + 6 ? 'worried' : 'neutral';
					return (
						<StickFigure
							key={i}
							x={x}
							y={NEW_Y}
							scale={NEW_SCALE}
							facing={n.facing}
							expression={expr}
							opacity={ghost}
							walk={walkP < 1 ? frame * 0.5 : 0}
							walkAmount={walkP < 1 ? 1 - walkP * walkP : 0}
							rightArm={giving ? POSE.give : POSE.carry}
						/>
					);
				})}
				<Tag x={540} y={VB.h + 10} text="NEW INVESTORS" opacity={Math.min(draw, ghost + 0.3)} />

				{/* bills in flight: in */}
				{INFLOWS.map((f, k) => {
					const t = prog(frame, f.at, FLIGHT, easeInOut);
					if (t <= 0 || t >= 1) return null;
					const n = NEW[f.who];
					const from = {x: n.x + n.facing * 55, y: NEW_Y - 145};
					const to = {x: PILE.x + (n.facing === 1 ? -10 : 10), y: pileTop(pileLevel(f.at + FLIGHT)) - 12};
					const p = bez(from, to, 110, t);
					return <Bill key={`in${k}`} x={p.x} y={p.y} rotate={t * 360 * n.facing} scale={1.15} symbol={symbol} />;
				})}
				{/* bills in flight: "returns" */}
				{OUTFLOWS.map((o, k) => {
					const t = prog(frame, o.at, FLIGHT, easeInOut);
					if (t <= 0 || t >= 1) return null;
					const e = EARLY[o.to];
					const from = {x: PILE.x, y: pileTop(pileLevel(o.at - 1)) - 10};
					const to = {x: e.x + e.facing * 66, y: e.y - 190};
					const p = bez(from, to, 90, t);
					return <Bill key={`out${k}`} x={p.x} y={p.y} rotate={-t * 300 * e.facing} scale={1.1} symbol={symbol} />;
				})}
			</g>
		</svg>
	);
};
