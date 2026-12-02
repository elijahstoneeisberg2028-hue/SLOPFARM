/**
 * Financial data visualisation: line charts from real data files, bars,
 * odometer counters, comparisons and donuts. Every chart either names a
 * source or is visibly stamped ILLUSTRATIVE.
 */
import React, {useMemo} from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type {BarChartVisual, ComparisonVisual, CounterVisual, LineChartVisual, PieVisual} from '../schema/episode';
import {accentColor, color, font, SAFE} from '../design/tokens';
import {easeInOut, easeOut, prog, rise} from '../design/motion';
import {useScene} from '../compositions/SceneContext';
import {HonestyTag, SourceCredit} from '../components/Brand';
import {Headline, Label} from '../components/Text';
import {stageBox} from '../components/Stage';

const W = SAFE.right - SAFE.left;

const fmt = (v: number, decimals: number) => v.toLocaleString('en-GB', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export const fmtDate = (x: string | number) => {
	if (typeof x === 'number') return String(x);
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x);
	if (!m) return x;
	return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
};

const ChartFooter: React.FC<{illustrative?: boolean; sourceLabel?: string}> = ({illustrative, sourceLabel}) => (
	<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 16}}>
		{sourceLabel && !illustrative ? <SourceCredit text={sourceLabel} /> : <div />}
		{illustrative ? <HonestyTag text="Illustrative · not real data" /> : null}
	</div>
);

/* ------------------------------------------------------------- line chart */
export const LineChart: React.FC<{v: z.infer<typeof LineChartVisual>}> = ({v}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {data, stage, durationInFrames, scene} = useScene();

	const points = useMemo(() => {
		let pts: Array<{x: string | number; y: number}> = [];
		if (v.points?.length) pts = v.points;
		else if (v.data) {
			pts = (data[v.data.file] ?? []).filter((p) => Number.isFinite(p.y));
			if (v.data.from) pts = pts.filter((p) => String(p.x) >= v.data!.from!);
			if (v.data.to) pts = pts.filter((p) => String(p.x) <= v.data!.to!);
		}
		return pts;
	}, [v, data]);

	if (points.length < 2) {
		console.warn(`[QC:data] scene ${scene.id}: line chart has fewer than 2 points`);
		return <Label color={color.crimsonBright}>Data unavailable</Label>;
	}

	const chartH = Math.min(600, stage.bottom - stage.top - 330);
	const chartW = W - 120;
	const ys = points.map((p) => p.y);
	const yMin0 = Math.min(...ys);
	const yMax0 = Math.max(...ys);
	const pad = (yMax0 - yMin0) * 0.12 || 1;
	const yMin = yMin0 - pad;
	const yMax = yMax0 + pad;
	const X = (i: number) => (i / (points.length - 1)) * chartW;
	const Y = (y: number) => chartH - ((y - yMin) / (yMax - yMin)) * chartH;

	const revealFrames = Math.round((v.revealSeconds ?? Math.max(1.5, (durationInFrames / fps) * 0.62)) * fps);
	const rp = prog(frame, 12, revealFrames, easeInOut);
	const upto = rp * (points.length - 1);
	const whole = Math.floor(upto);
	const frac = upto - whole;
	const visible = points.slice(0, whole + 1).map((p, i) => [X(i), Y(p.y)] as const);
	let headY = points[whole].y;
	if (whole < points.length - 1) {
		headY = points[whole].y + (points[whole + 1].y - points[whole].y) * frac;
		visible.push([X(upto), Y(headY)] as const);
	}
	const line = visible.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
	const area = `${line} L${X(upto).toFixed(1)},${chartH} L0,${chartH} Z`;
	const [hx, hy] = visible[visible.length - 1];

	const first = points[0].y;
	const change = ((headY - first) / first) * 100;
	const down = change < 0;
	const ticks = 4;

	const annIdx = v.annotations.map((a) => {
		if (typeof a.x === 'number') {
			const ax = a.x;
			let best = 0;
			points.forEach((p, i) => {
				if (Math.abs(Number(p.x) - ax) < Math.abs(Number(points[best].x) - ax)) best = i;
			});
			return best;
		}
		const i = points.findIndex((p) => String(p.x) >= String(a.x));
		return i < 0 ? points.length - 1 : i;
	});

	return (
		<div style={stageBox(stage)}>
			<div style={rise(frame, 0)}>
				<Label size={22}>{v.subtitle ?? 'Market data'}</Label>
				<Headline id={`${scene.id}-title`} text={v.title} maxWidth={W} maxLines={2} maxSize={70} minSize={44} style={{marginTop: 12}} />
			</div>
			<div style={{display: 'flex', alignItems: 'baseline', gap: 22, marginTop: 22, ...rise(frame, 6)}}>
				<div style={{fontFamily: font.mono, fontWeight: 600, fontSize: 64, color: color.cream, letterSpacing: '-0.02em'}}>
					{v.valuePrefix}
					{fmt(headY, v.decimals)}
					{v.valueSuffix}
				</div>
				{v.showChange ? (
					<div style={{fontFamily: font.mono, fontSize: 34, color: down ? color.crimsonBright : color.goldBright}}>
						{down ? '▼' : '▲'} {Math.abs(change).toFixed(1)}%
					</div>
				) : null}
			</div>
			<svg width={W} height={chartH + 70} style={{marginTop: 18, overflow: 'visible'}}>
				<defs>
					<linearGradient id={`lc-area-${scene.id}`} x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor={down ? color.crimson : color.gold} stopOpacity={0.35} />
						<stop offset="1" stopColor={down ? color.crimson : color.gold} stopOpacity={0} />
					</linearGradient>
					<filter id={`lc-glow-${scene.id}`} x="-50%" y="-50%" width="200%" height="200%">
						<feGaussianBlur stdDeviation="5" />
					</filter>
				</defs>
				{new Array(ticks + 1).fill(0).map((_, i) => {
					const val = yMin + ((yMax - yMin) * i) / ticks;
					const y = Y(val);
					return (
						<g key={i} opacity={prog(frame, i * 2, 12)}>
							<line x1={0} x2={chartW} y1={y} y2={y} stroke={color.cream} strokeOpacity={0.1} strokeDasharray="2 8" />
							<text x={chartW + 14} y={y + 8} fontFamily="IBM Plex Mono" fontSize={22} fill={color.muted}>
								{fmt(val, 0)}
							</text>
						</g>
					);
				})}
				<path d={area} fill={`url(#lc-area-${scene.id})`} />
				<path d={line} fill="none" stroke={down ? color.crimsonBright : color.goldBright} strokeWidth={10} opacity={0.35} filter={`url(#lc-glow-${scene.id})`} />
				<path d={line} fill="none" stroke={color.cream} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
				{v.annotations.map((a, i) => {
					const idx = annIdx[i];
					if (upto < idx) return null;
					const ap = interpolate(upto, [idx, idx + 1.5], [0, 1], {extrapolateRight: 'clamp'});
					const ax = X(idx);
					const c = accentColor(a.accent, color.crimsonBright);
					const labelRight = ax < chartW * 0.55;
					return (
						<g key={i} opacity={ap}>
							<line x1={ax} x2={ax} y1={-10} y2={chartH} stroke={c} strokeWidth={2} strokeDasharray="6 6" />
							<circle cx={ax} cy={Y(points[idx].y)} r={8} fill={c} />
							<g transform={`translate(${labelRight ? ax + 14 : ax - 14} ${40 + i * 58})`}>
								<rect x={labelRight ? 0 : -300} y={-30} width={300} height={46} fill="rgba(10,10,11,0.85)" stroke={c} strokeWidth={1.5} />
								<text
									x={labelRight ? 14 : -14}
									y={2}
									textAnchor={labelRight ? 'start' : 'end'}
									fontFamily="Archivo"
									fontWeight={700}
									fontSize={22}
									letterSpacing="0.1em"
									fill={color.cream}
								>
									{a.label.toUpperCase()}
								</text>
							</g>
						</g>
					);
				})}
				<circle cx={hx} cy={hy} r={18} fill={down ? color.crimsonBright : color.goldBright} opacity={0.25 + 0.15 * Math.sin(frame / 4)} />
				<circle cx={hx} cy={hy} r={8} fill={color.cream} />
				<text x={0} y={chartH + 44} fontFamily="IBM Plex Mono" fontSize={22} fill={color.muted}>
					{fmtDate(points[0].x)}
				</text>
				<text x={chartW} y={chartH + 44} textAnchor="end" fontFamily="IBM Plex Mono" fontSize={22} fill={color.muted}>
					{fmtDate(points[Math.min(points.length - 1, Math.ceil(upto))].x)}
				</text>
			</svg>
			<ChartFooter illustrative={v.illustrative} sourceLabel={v.sourceLabel} />
		</div>
	);
};

/* ------------------------------------------------------------- bar chart */
export const BarChart: React.FC<{v: z.infer<typeof BarChartVisual>}> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene, durationInFrames} = useScene();
	const max = Math.max(...v.bars.map((b) => b.value));
	const h = Math.min(600, stage.bottom - stage.top - 400);
	const n = v.bars.length;
	const gap = 34;
	const bw = Math.min(220, (W - gap * (n - 1)) / n);
	const span = Math.max(10, Math.min(26, durationInFrames / (n + 2)));
	return (
		<div style={stageBox(stage)}>
			<div style={rise(frame, 0)}>
				<Label size={22}>{v.subtitle ?? 'By the numbers'}</Label>
				<Headline id={`${scene.id}-title`} text={v.title} maxWidth={W} maxLines={2} maxSize={68} minSize={44} style={{marginTop: 12}} />
			</div>
			<div style={{position: 'relative', height: h + 150, marginTop: 30, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap}}>
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 74, height: 2, background: color.ruleStrong}} />
				{v.bars.map((b, i) => {
					const p = prog(frame, 10 + i * span, span + 10, easeOut);
					const bh = Math.max(6, (b.value / max) * h * p);
					const c = accentColor(b.accent, color.gold);
					return (
						<div key={i} style={{width: bw, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
							<div style={{fontFamily: font.mono, fontWeight: 600, fontSize: 40, color: c, marginBottom: 12, opacity: prog(frame, 10 + i * span + 6, 10)}}>
								{b.display ?? fmt(b.value * p, 0)}
							</div>
							<div
								style={{
									width: bw,
									height: bh,
									background: `linear-gradient(180deg, ${c} 0%, ${c}88 100%)`,
									boxShadow: `0 0 40px ${c}44`,
								}}
							/>
							<div style={{height: 74, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
								<Label size={20} color={color.cream} style={{textAlign: 'center', letterSpacing: '0.14em'}}>
									{b.label}
								</Label>
								{b.note ? <div style={{fontFamily: font.mono, fontSize: 16, color: color.muted, marginTop: 4}}>{b.note}</div> : null}
							</div>
						</div>
					);
				})}
			</div>
			{v.note ? <div style={{fontFamily: font.mono, fontSize: 20, color: color.muted, marginTop: 8, ...rise(frame, 30)}}>{v.note}</div> : null}
			<ChartFooter illustrative={v.illustrative} sourceLabel={v.sourceLabel} />
		</div>
	);
};

/* ------------------------------------------------------------- odometer */
const Digit: React.FC<{pos: number; size: number; c: string}> = ({pos, size, c}) => {
	const lh = size * 1.05;
	return (
		<span style={{display: 'inline-block', height: lh, overflow: 'hidden', verticalAlign: 'top', width: size * 0.6}}>
			<span style={{display: 'block', transform: `translateY(${-(pos % 10) * lh}px)`}}>
				{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
					<span key={i} style={{display: 'block', height: lh, lineHeight: `${lh}px`, color: c}}>
						{d}
					</span>
				))}
			</span>
		</span>
	);
};

/**
 * Wheel positions (most significant first) for an odometer showing `value`. A true odometer: a digit
 * only turns while every digit below it reads 9 and the units wheel is mid-turn, so at any whole
 * value every wheel sits exactly on its digit (the old "turn early" rule left 298 reading as 398).
 */
export function odometerPositions(value: number, target: number, decimals = 0): number[] {
	const scale = Math.pow(10, decimals);
	const v = Math.max(0, Math.round(value * scale * 1e6) / 1e6);
	const t = Math.max(1, Math.round(Math.abs(target) * scale));
	const nDigits = String(t).length;
	const iv = Math.floor(v);
	const frac = v - iv;
	const out: number[] = [];
	for (let k = nDigits - 1; k >= 0; k--) {
		const unit = Math.pow(10, k);
		const base = Math.floor(iv / unit) % 10;
		const lowerAllNine = k === 0 || iv % unit === unit - 1;
		out.push(base + (lowerAllNine ? frac : 0));
	}
	return out;
}

export const Odometer: React.FC<{value: number; target: number; decimals?: number; size: number; color: string}> = ({value, target, decimals = 0, size, color: c}) => {
	const positions = odometerPositions(value, target, decimals);
	const nDigits = positions.length;
	const parts: React.ReactNode[] = [];
	for (let k = nDigits - 1; k >= 0; k--) {
		const pos = positions[nDigits - 1 - k];
		parts.push(<Digit key={`d${k}`} pos={pos} size={size} c={c} />);
		if (decimals > 0 && k === decimals) parts.push(<span key="dot">.</span>);
		else if (k - decimals > 0 && (k - decimals) % 3 === 0) parts.push(<span key={`c${k}`} style={{color: c, opacity: 0.7}}>,</span>);
	}
	return <span style={{display: 'inline-flex', fontFamily: font.mono, fontWeight: 600, fontSize: size, lineHeight: 1.05, letterSpacing: '-0.04em'}}>{parts}</span>;
};

export const Counter: React.FC<{v: z.infer<typeof CounterVisual>}> = ({v}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {stage} = useScene();
	const c = accentColor(v.accent, color.crimsonBright);
	const roll = prog(frame, 10, Math.round(v.rollSeconds * fps), easeInOut);
	const value = v.from + (v.to - v.from) * roll;
	const done = roll >= 0.999;
	const digits = String(Math.round(Math.abs(v.to))).length + v.decimals;
	const size = Math.min(220, Math.floor((W - 80) / ((digits + Math.floor(digits / 3) * 0.5 + (v.prefix.length + v.suffix.length) * 0.9) * 0.62)));
	const flash = done ? interpolate(frame - (10 + v.rollSeconds * fps), [0, 10], [1, 0], {extrapolateRight: 'clamp'}) : 0;
	return (
		<div style={{...stageBox(stage), textAlign: 'center', alignItems: 'center'}}>
			<div style={rise(frame, 0)}>
				<Label size={26}>{v.label}</Label>
			</div>
			<div
				style={{
					marginTop: 34,
					display: 'inline-flex',
					alignItems: 'baseline',
					gap: 6,
					fontFamily: font.mono,
					fontWeight: 600,
					fontSize: size,
					color: c,
					textShadow: `0 0 ${40 + flash * 60}px ${c}66`,
					transform: `scale(${1 + flash * 0.05})`,
					...rise(frame, 4, {blur: 12}),
				}}
			>
				<span>{v.prefix}</span>
				<Odometer value={Math.abs(value)} target={v.to} decimals={v.decimals} size={size} color={c} />
				<span style={{fontSize: size * 0.8}}>{v.suffix}</span>
			</div>
			<div style={{width: W * 0.7, height: 2, margin: '30px auto 0', background: color.rule}}>
				<div style={{height: 2, width: `${roll * 100}%`, background: c}} />
			</div>
			{v.sublabel ? (
				<div style={{marginTop: 30, fontFamily: font.serif, fontStyle: 'italic', fontSize: 44, color: color.cream, ...rise(frame, 18 + v.rollSeconds * fps * 0.6)}}>
					{v.sublabel}
				</div>
			) : null}
			<div style={{marginTop: 24}}>
				<ChartFooter illustrative={v.illustrative} sourceLabel={v.sourceLabel} />
			</div>
		</div>
	);
};

/* ------------------------------------------------------------- comparison */
export const Comparison: React.FC<{v: z.infer<typeof ComparisonVisual>}> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const max = Math.max(v.a.value, v.b.value);
	const rows = [
		{...v.a, c: color.goldBright, delay: 12},
		{...v.b, c: color.crimsonBright, delay: 30},
	];
	return (
		<div style={stageBox(stage)}>
			<div style={rise(frame, 0)}>
				<Headline id={`${scene.id}-title`} text={v.title} maxWidth={W} maxLines={2} maxSize={72} minSize={46} />
			</div>
			<div style={{marginTop: 60, display: 'flex', flexDirection: 'column', gap: 54}}>
				{rows.map((r, i) => {
					const p = prog(frame, r.delay, 30, easeInOut);
					return (
						<div key={i}>
							<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', ...rise(frame, r.delay - 6)}}>
								<Label size={24} color={color.cream}>
									{r.label}
								</Label>
								<div style={{fontFamily: font.mono, fontWeight: 600, fontSize: 52, color: r.c}}>{r.display}</div>
							</div>
							<div style={{marginTop: 14, height: 64, background: 'rgba(239,230,210,0.06)', position: 'relative'}}>
								<div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(r.value / max) * 100 * p}%`, background: r.c, boxShadow: `0 0 40px ${r.c}55`}} />
							</div>
						</div>
					);
				})}
			</div>
			{v.ratioLabel ? (
				<div style={{marginTop: 56, fontFamily: font.serif, fontStyle: 'italic', fontWeight: 500, fontSize: 60, color: color.cream, ...rise(frame, 58)}}>
					{v.ratioLabel}
				</div>
			) : null}
			<ChartFooter illustrative={v.illustrative} sourceLabel={v.sourceLabel} />
		</div>
	);
};

/* ------------------------------------------------------------- donut */
export const Pie: React.FC<{v: z.infer<typeof PieVisual>}> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const total = v.slices.reduce((a, s) => a + s.value, 0);
	const R = 250;
	const r = 150;
	const sweep = prog(frame, 10, 40, easeInOut);
	let acc = 0;
	const arc = (a0: number, a1: number) => {
		const p = (a: number, rad: number) => [Math.cos(a - Math.PI / 2) * rad, Math.sin(a - Math.PI / 2) * rad];
		const [x0, y0] = p(a0, R);
		const [x1, y1] = p(a1, R);
		const [x2, y2] = p(a1, r);
		const [x3, y3] = p(a0, r);
		const large = a1 - a0 > Math.PI ? 1 : 0;
		return `M${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3} Z`;
	};
	return (
		<div style={stageBox(stage)}>
			<div style={rise(frame, 0)}>
				<Headline id={`${scene.id}-title`} text={v.title} maxWidth={W} maxLines={2} maxSize={68} minSize={44} />
			</div>
			<div style={{display: 'flex', justifyContent: 'center', marginTop: 30}}>
				<svg width={560} height={560} viewBox="-280 -280 560 560">
					{v.slices.map((s, i) => {
						const a0 = (acc / total) * Math.PI * 2 * sweep;
						acc += s.value;
						const a1 = (acc / total) * Math.PI * 2 * sweep;
						return <path key={i} d={arc(a0, Math.max(a0 + 0.0001, a1 - 0.01))} fill={accentColor(s.accent, color.gold)} opacity={0.92} />;
					})}
					{v.centerLabel ? (
						<text x={0} y={14} textAnchor="middle" fontFamily="Newsreader" fontWeight={600} fontSize={52} fill={color.cream}>
							{v.centerLabel}
						</text>
					) : null}
				</svg>
			</div>
			<div style={{display: 'flex', flexWrap: 'wrap', gap: '14px 30px', justifyContent: 'center', marginTop: 10}}>
				{v.slices.map((s, i) => (
					<div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, ...rise(frame, 30 + i * 5)}}>
						<div style={{width: 18, height: 18, background: accentColor(s.accent, color.gold)}} />
						<Label size={20} color={color.cream}>
							{s.label} · {((s.value / total) * 100).toFixed(0)}%
						</Label>
					</div>
				))}
			</div>
			<ChartFooter illustrative={v.illustrative} sourceLabel={v.sourceLabel} />
		</div>
	);
};
