import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {color, font, SAFE} from '../design/tokens';
import {prog, stampIn} from '../design/motion';
import {Label} from './Text';

/**
 * The INTERESTING TRADES mark: a ledger frame holding a serif "IT" with a
 * descending price line cutting through — finance and story in one glyph.
 */
export const Logo: React.FC<{size?: number; draw?: number; accent?: string}> = ({size = 64, draw = 1, accent = color.crimsonBright}) => {
	const len = 140;
	return (
		<svg width={size} height={size} viewBox="0 0 100 100" style={{overflow: 'visible'}}>
			<rect x={3} y={3} width={94} height={94} fill="none" stroke={color.gold} strokeWidth={3} strokeDasharray={376} strokeDashoffset={376 * (1 - draw)} />
			<line x1={3} y1={74} x2={97} y2={74} stroke={color.gold} strokeWidth={1.5} opacity={0.6 * draw} />
			<text x={50} y={66} textAnchor="middle" fontFamily="Newsreader" fontWeight={600} fontSize={54} fill={color.cream} opacity={draw} letterSpacing={-1}>
				IT
			</text>
			<polyline
				points="10,30 30,38 44,34 60,56 74,52 92,86"
				fill="none"
				stroke={accent}
				strokeWidth={4}
				strokeLinejoin="round"
				strokeLinecap="round"
				strokeDasharray={len}
				strokeDashoffset={len * (1 - draw)}
			/>
		</svg>
	);
};

export const Wordmark: React.FC<{size?: number; color?: string}> = ({size = 30, color: c = color.cream}) => (
	<div style={{fontFamily: font.sans, fontWeight: 700, fontStretch: '72%', letterSpacing: '0.26em', fontSize: size, color: c, lineHeight: 1}}>
		INTERESTING&nbsp;<span style={{color: color.goldBright}}>TRADES</span>
	</div>
);

/** Persistent corner identity. */
export const ChannelBug: React.FC<{opacity: number}> = ({opacity}) => (
	<div style={{position: 'absolute', left: SAFE.left, top: 120, display: 'flex', alignItems: 'center', gap: 16, opacity}}>
		<Logo size={44} />
		<Wordmark size={20} />
	</div>
);

export const CaseFile: React.FC<{caseNumber: string; period: string; opacity: number}> = ({caseNumber, period, opacity}) => (
	<div style={{position: 'absolute', right: 1080 - SAFE.right + 4, top: 128, textAlign: 'right', opacity}}>
		<Label size={18} color={color.muted}>
			Case {caseNumber} · {period}
		</Label>
	</div>
);

/** Ruler-style progress indicator: one tick per scene. */
export const ProgressRuler: React.FC<{progress: number; marks: number[]; opacity: number}> = ({progress, marks, opacity}) => {
	const w = SAFE.right - SAFE.left;
	return (
		<div style={{position: 'absolute', left: SAFE.left, top: 186, width: w, height: 10, opacity}}>
			<div style={{position: 'absolute', left: 0, right: 0, top: 4, height: 1, background: color.rule}} />
			<div style={{position: 'absolute', left: 0, top: 3, height: 3, width: w * progress, background: color.gold}} />
			{marks.map((m, i) => (
				<div key={i} style={{position: 'absolute', left: w * m, top: 0, width: 1, height: 10, background: m <= progress ? color.gold : color.ruleStrong}} />
			))}
		</div>
	);
};

export const Stamp: React.FC<{text: string; delay?: number; accent?: string; size?: number; style?: React.CSSProperties}> = ({
	text,
	delay = 0,
	accent = color.crimsonBright,
	size = 44,
	style,
}) => {
	const frame = useCurrentFrame();
	return (
		<div
			style={{
				display: 'inline-block',
				padding: '10px 22px 8px',
				border: `4px solid ${accent}`,
				color: accent,
				fontFamily: font.sans,
				fontWeight: 800,
				fontStretch: '80%',
				letterSpacing: '0.16em',
				fontSize: size,
				textTransform: 'uppercase',
				mixBlendMode: 'normal',
				boxShadow: `inset 0 0 0 2px rgba(0,0,0,0.15)`,
				...stampIn(frame, delay),
				...style,
			}}
		>
			{text}
		</div>
	);
};

/** Honesty tag for reconstructions and illustrative data. */
export const HonestyTag: React.FC<{text: string; delay?: number; style?: React.CSSProperties}> = ({text, delay = 10, style}) => {
	const frame = useCurrentFrame();
	const o = prog(frame, delay, 14);
	return (
		<div
			style={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: 10,
				padding: '6px 12px',
				border: `1px solid ${color.ruleStrong}`,
				background: 'rgba(10,10,11,0.72)',
				opacity: o,
				...style,
			}}
		>
			<div style={{width: 8, height: 8, borderRadius: 8, background: color.gold}} />
			<Label size={16} color={color.creamDim}>
				{text}
			</Label>
		</div>
	);
};

export const SourceCredit: React.FC<{text: string; delay?: number}> = ({text, delay = 20}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{fontFamily: font.mono, fontSize: 20, color: color.muted, opacity: interpolate(frame, [delay, delay + 15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
			SOURCE: {text}
		</div>
	);
};

/**
 * Branding fade-in (0..1). By default the bug, case file and progress ruler fade
 * in over 0.4–1.0 s; with `revealAfter` (seconds — the end of the hook's narration)
 * they fade in from 0.2 s after it, over 0.6 s, keeping the hook frame clean.
 */
export const brandReveal = (frame: number, fps: number, revealAfter?: number | null): number => {
	const [a, b] = revealAfter != null ? [revealAfter + 0.2, revealAfter + 0.8] : [0.4, 1.0];
	return interpolate(frame, [fps * a, fps * b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
};
