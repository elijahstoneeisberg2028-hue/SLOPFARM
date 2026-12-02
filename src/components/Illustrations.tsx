/**
 * Original vector illustrations, drawn in code. Line-art in cream and gold on
 * dark grounds, with draw-on entrances and quiet ambient motion. All artwork
 * is generic (no real logos, banknotes or identifiable buildings).
 */
import React from 'react';
import {interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {IllustrationName} from '../schema/episode';
import {color, font} from '../design/tokens';
import {easeOut, prog} from '../design/motion';

interface IllProps {
	width: number;
	height: number;
	delay?: number;
}

const dash = (len: number, p: number) => ({strokeDasharray: len, strokeDashoffset: len * (1 - p)});

/* ------------------------------------------------------------- bank facade */
const BankFacade: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const p = prog(frame, delay, 40);
	const p2 = prog(frame, delay + 18, 40);
	const cols = 6;
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<defs>
				<linearGradient id="bf-glow" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor={color.goldBright} stopOpacity={0.5} />
					<stop offset="1" stopColor={color.gold} stopOpacity={0.05} />
				</linearGradient>
				<radialGradient id="bf-halo" cx="0.5" cy="0.35" r="0.6">
					<stop offset="0" stopColor={color.gold} stopOpacity={0.18} />
					<stop offset="1" stopColor={color.gold} stopOpacity={0} />
				</radialGradient>
			</defs>
			<rect x={0} y={0} width={800} height={700} fill="url(#bf-halo)" opacity={p} />
			{/* pediment */}
			<path d="M 110 210 L 400 70 L 690 210 Z" fill="none" stroke={color.cream} strokeWidth={3} {...dash(800, p)} />
			<path d="M 170 200 L 400 92 L 630 200" fill="none" stroke={color.gold} strokeWidth={1.5} opacity={0.6} {...dash(600, p2)} />
			<circle cx={400} cy={160} r={22} fill="none" stroke={color.gold} strokeWidth={2} {...dash(140, p2)} />
			{/* entablature */}
			<rect x={100} y={210} width={600} height={44} fill="rgba(239,230,210,0.04)" stroke={color.cream} strokeWidth={3} {...dash(1300, p)} />
			<line x1={100} y1={232} x2={700} y2={232} stroke={color.gold} strokeWidth={1} opacity={0.5 * p2} />
			{/* windows behind columns */}
			{new Array(cols - 1).fill(0).map((_, i) => {
				const x = 150 + i * 100 + 25;
				const flick = 0.55 + 0.45 * Math.abs(Math.sin((frame + i * 23) / 40));
				return (
					<g key={`w${i}`} opacity={p2}>
						<rect x={x} y={300} width={50} height={90} fill="url(#bf-glow)" opacity={flick} />
						<rect x={x} y={430} width={50} height={90} fill="url(#bf-glow)" opacity={flick * 0.7} />
					</g>
				);
			})}
			{/* columns */}
			{new Array(cols).fill(0).map((_, i) => {
				const x = 130 + i * 100;
				const cp = prog(frame, delay + 6 + i * 4, 30);
				return (
					<g key={i}>
						<rect x={x - 6} y={254} width={52} height={14} fill="none" stroke={color.cream} strokeWidth={2} opacity={cp} />
						<line x1={x} y1={268} x2={x} y2={268 + 300 * cp} stroke={color.cream} strokeWidth={3} />
						<line x1={x + 40} y1={268} x2={x + 40} y2={268 + 300 * cp} stroke={color.cream} strokeWidth={3} />
						<line x1={x + 13} y1={272} x2={x + 13} y2={272 + 290 * cp} stroke={color.cream} strokeWidth={1} opacity={0.35} />
						<line x1={x + 27} y1={272} x2={x + 27} y2={272 + 290 * cp} stroke={color.cream} strokeWidth={1} opacity={0.35} />
						<rect x={x - 6} y={568} width={52} height={12} fill="none" stroke={color.cream} strokeWidth={2} opacity={cp} />
					</g>
				);
			})}
			{/* steps */}
			{[0, 1, 2].map((i) => (
				<rect
					key={i}
					x={90 - i * 24}
					y={580 + i * 24}
					width={620 + i * 48}
					height={24}
					fill="rgba(239,230,210,0.03)"
					stroke={color.cream}
					strokeWidth={2}
					{...dash(1400, prog(frame, delay + 20 + i * 5, 26))}
				/>
			))}
		</svg>
	);
};

/* ------------------------------------------------------------- trading pit */
const Trader: React.FC<{x: number; y: number; s: number; seed: number; frame: number; arm: number}> = ({x, y, s, seed, frame, arm}) => {
	const wave = Math.sin((frame + seed * 13) / (6 + (seed % 5))) * 14 * arm;
	const hue = seed % 3 === 0 ? color.crimson : seed % 3 === 1 ? color.gold : color.slate;
	return (
		<g transform={`translate(${x} ${y}) scale(${s})`}>
			<path d="M -26 60 C -26 20 -14 8 0 8 C 14 8 26 20 26 60 Z" fill={hue} opacity={0.85} />
			<circle cx={0} cy={-6} r={13} fill="#0d0d0e" stroke={color.cream} strokeWidth={1.2} strokeOpacity={0.5} />
			<line x1={-16} y1={18} x2={-30} y2={-30 + wave} stroke={color.cream} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
			<line x1={16} y1={18} x2={28} y2={-26 - wave} stroke={color.cream} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
			<rect x={-34} y={-40 + wave} width={10} height={8} fill={color.cream} opacity={0.8} />
		</g>
	);
};

const TradingPit: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const p = prog(frame, delay, 30);
	const rings = [0, 1, 2, 3];
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			{rings.map((r) => (
				<ellipse
					key={r}
					cx={400}
					cy={470}
					rx={140 + r * 80}
					ry={50 + r * 30}
					fill="none"
					stroke={color.cream}
					strokeOpacity={0.25 + r * 0.08}
					strokeWidth={2}
					{...dash(2400, prog(frame, delay + r * 4, 30))}
				/>
			))}
			{/* overhead board — generic labels: an illustration must never pair a real market symbol with invented prices */}
			<g opacity={p}>
				<rect x={110} y={40} width={580} height={120} fill="#0b0b0c" stroke={color.gold} strokeWidth={2} />
				{['BID', 'ASK', 'LAST'].map((sym, i) => {
					const v = (19000 - frame * 3 * (i + 1) + random(`pit${i}${Math.floor(frame / 8)}`) * 40).toFixed(0);
					return (
						<g key={sym}>
							<text x={140 + i * 190} y={92} fontFamily="IBM Plex Mono" fontSize={26} fill={color.goldBright}>
								{sym}
							</text>
							<text x={140 + i * 190} y={135} fontFamily="IBM Plex Mono" fontSize={30} fill={i === 0 ? color.crimsonBright : color.cream}>
								{v}
							</text>
						</g>
					);
				})}
			</g>
			{new Array(22).fill(0).map((_, i) => {
				const a = (i / 22) * Math.PI * 2;
				const ring = i % 2;
				const rx = 180 + ring * 90;
				const ry = 70 + ring * 34;
				const x = 400 + Math.cos(a) * rx;
				const y = 450 + Math.sin(a) * ry;
				const tp = prog(frame, delay + 8 + i * 1.2, 16);
				return (
					<g key={i} opacity={tp}>
						<Trader x={x} y={y} s={0.8 + (Math.sin(a) + 1) * 0.25} seed={i} frame={frame} arm={1} />
					</g>
				);
			})}
		</svg>
	);
};

/* ------------------------------------------------------------- quote board */
const QuoteBoard: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const rows = 7;
	const cols = 3;
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<rect x={20} y={20} width={760} height={660} fill="#0a0a0a" stroke={color.goldDeep} strokeWidth={2} opacity={prog(frame, delay, 20)} />
			{new Array(rows * cols).fill(0).map((_, k) => {
				const r = Math.floor(k / cols);
				const c = k % cols;
				const x = 50 + c * 245;
				const y = 60 + r * 88;
				const p = prog(frame, delay + 4 + k * 1.3, 14);
				const tick = Math.floor((frame + k * 7) / 18);
				const down = random(`qb${k}-${tick}`) > 0.38;
				const v = (1000 + random(`qbv${k}`) * 8000 + (down ? -1 : 1) * random(`qbd${k}-${tick}`) * 90).toFixed(1);
				return (
					<g key={k} opacity={p}>
						<rect x={x} y={y} width={225} height={72} fill="#111112" stroke={color.rule} />
						<text x={x + 14} y={y + 28} fontFamily="IBM Plex Mono" fontSize={18} fill={color.muted}>
							{`FUT-${String(k + 1).padStart(2, '0')}`}
						</text>
						<text x={x + 14} y={y + 58} fontFamily="IBM Plex Mono" fontSize={28} fill={down ? color.crimsonBright : color.cream}>
							{v}
						</text>
						<text x={x + 196} y={y + 58} fontFamily="IBM Plex Mono" fontSize={24} fill={down ? color.crimsonBright : color.goldBright}>
							{down ? '▼' : '▲'}
						</text>
					</g>
				);
			})}
		</svg>
	);
};

/* ------------------------------------------------------------- skyline */
const Skyline: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const layers = [
		{n: 14, base: 560, hMin: 120, hMax: 300, fill: '#1a1a1d', op: 0.9, seed: 'a', par: 0.05},
		{n: 10, base: 620, hMin: 160, hMax: 420, fill: '#101012', op: 1, seed: 'b', par: 0.12},
	];
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<defs>
				<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1c1915" />
					<stop offset="1" stopColor="#3a2c18" />
				</linearGradient>
			</defs>
			<rect x={0} y={0} width={800} height={700} fill="url(#sky)" opacity={0.6 * prog(frame, delay, 30)} />
			<circle cx={600} cy={200} r={60} fill={color.goldBright} opacity={0.18 * prog(frame, delay, 30)} />
			{layers.map((L) => {
				const w = 800 / L.n;
				return new Array(L.n).fill(0).map((_, i) => {
					const h = L.hMin + random(`${L.seed}h${i}`) * (L.hMax - L.hMin);
					const x = i * w - frame * L.par;
					const rp = prog(frame, delay + i * 1.5, 26);
					return (
						<g key={`${L.seed}${i}`}>
							<rect x={x} y={L.base - h * rp} width={w - 6} height={h * rp + 100} fill={L.fill} opacity={L.op} stroke={color.rule} />
							{new Array(Math.floor(h / 34)).fill(0).map((__, j) =>
								random(`${L.seed}w${i}-${j}`) > 0.55 ? (
									<rect
										key={j}
										x={x + 8 + (j % 2) * ((w - 22) / 2)}
										y={L.base - h * rp + 16 + j * 30}
										width={6}
										height={10}
										fill={color.goldBright}
										opacity={0.5 * rp * (0.6 + 0.4 * Math.sin((frame + i * 9 + j * 5) / 30))}
									/>
								) : null,
							)}
						</g>
					);
				});
			})}
			<rect x={0} y={640} width={800} height={60} fill="#0a0a0a" />
		</svg>
	);
};

/* ------------------------------------------------------------- seismograph */
const Seismograph: React.FC<IllProps & {shockAt?: number}> = ({width, height, delay = 0, shockAt = 0.3}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const shock = Math.max(12, Math.round(durationInFrames * shockAt)) + delay;
	const pts: string[] = [];
	const N = 220;
	for (let i = 0; i <= N; i++) {
		const t = frame - (N - i) * 0.5; // time sample at this x
		const x = (i / N) * 760 + 20;
		const since = t - shock;
		const env = since > 0 ? Math.exp(-since / 40) * 230 : 0;
		const base = (random(`sg${Math.floor(t)}`) - 0.5) * 8;
		const quake = since > 0 ? Math.sin(since * 1.7) * env * (0.6 + random(`sq${Math.floor(t)}`) * 0.6) : 0;
		pts.push(`${x.toFixed(1)},${(350 + base + quake).toFixed(1)}`);
	}
	const p = prog(frame, delay, 20);
	const shake = frame > shock && frame < shock + 25 ? Math.sin(frame * 3) * (25 - (frame - shock)) * 0.4 : 0;
	return (
		<svg width={width} height={height} viewBox="0 0 800 700" style={{transform: `translate(${shake}px, ${shake * 0.6}px)`}}>
			<rect x={20} y={110} width={760} height={480} fill="#E6D9BC" opacity={0.95 * p} />
			{new Array(13).fill(0).map((_, i) => (
				<line key={i} x1={20} x2={780} y1={130 + i * 37} y2={130 + i * 37} stroke="#b9a983" strokeWidth={1} opacity={p} />
			))}
			{new Array(20).fill(0).map((_, i) => {
				const x = 20 + ((i * 40 - frame * 1.5) % 760 + 760) % 760;
				return <line key={`v${i}`} x1={x} x2={x} y1={110} y2={590} stroke="#cdbd95" strokeWidth={1} opacity={p} />;
			})}
			<polyline points={pts.join(' ')} fill="none" stroke={color.paperInk} strokeWidth={2.6} opacity={p} />
			<line x1={780} y1={60} x2={780} y2={350} stroke={color.crimson} strokeWidth={3} opacity={p} />
			<circle cx={780} cy={Number(pts[pts.length - 1].split(',')[1])} r={7} fill={color.crimson} opacity={p} />
			<text x={30} y={640} fontFamily="IBM Plex Mono" fontSize={22} fill={color.muted} opacity={p}>
				SEISMIC TRACE · ILLUSTRATIVE
			</text>
		</svg>
	);
};

/* ------------------------------------------------------------- ledger */
const Ledger: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const p = prog(frame, delay, 24);
	const rows = 11;
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<g transform="translate(400 360) rotate(-4) translate(-400 -360)" opacity={p}>
				<path d="M 60 120 L 395 100 L 395 640 L 60 660 Z" fill="#DCCCA6" />
				<path d="M 405 100 L 740 120 L 740 660 L 405 640 Z" fill="#E6D9BC" />
				<line x1={400} y1={96} x2={400} y2={644} stroke="#9c8c66" strokeWidth={3} />
				{new Array(rows).fill(0).map((_, i) => (
					<g key={i}>
						<line x1={80} x2={385} y1={170 + i * 42} y2={168 + i * 42} stroke="#a8977103" />
						<line x1={80} x2={385} y1={170 + i * 42} y2={168 + i * 42} stroke="#a89771" strokeWidth={1} />
						<line x1={415} x2={720} y1={168 + i * 42} y2={170 + i * 42} stroke="#a89771" strokeWidth={1} />
					</g>
				))}
				<line x1={300} x2={300} y1={130} y2={630} stroke={color.crimson} strokeWidth={1.5} opacity={0.6} />
				<line x1={640} x2={640} y1={130} y2={630} stroke={color.crimson} strokeWidth={1.5} opacity={0.6} />
				{new Array(rows - 1).fill(0).map((_, i) => {
					const rp = prog(frame, delay + 10 + i * 4, 10);
					const amt = (random(`lg${i}`) * 9000 + 100).toFixed(2);
					const neg = i > 5;
					return (
						<g key={`t${i}`} opacity={rp}>
							<text x={430} y={160 + i * 42} fontFamily="IBM Plex Mono" fontSize={20} fill={color.paperInk}>
								{`ACCT ${['01', '02', '05', '07', '11', '13', '88', '88', '88', '88'][i]}`}
							</text>
							<text x={710} y={160 + i * 42} textAnchor="end" fontFamily="IBM Plex Mono" fontSize={20} fill={neg ? color.crimson : color.paperInk}>
								{neg ? `(${amt})` : amt}
							</text>
						</g>
					);
				})}
			</g>
		</svg>
	);
};

/* ------------------------------------------------------------- banknotes */
const Banknotes: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			{new Array(9).fill(0).map((_, i) => {
				const p = prog(frame, delay + i * 3, 22);
				const rot = -18 + i * 4.5 + Math.sin((frame + i * 20) / 50) * 1.5;
				const y = 420 - i * 14 - (1 - p) * 200;
				return (
					<g key={i} transform={`translate(400 ${y}) rotate(${rot})`} opacity={p}>
						<rect x={-230} y={-100} width={460} height={200} rx={6} fill={i % 2 ? '#2b2a22' : '#33301f'} stroke={color.gold} strokeWidth={2} />
						<rect x={-214} y={-84} width={428} height={168} rx={4} fill="none" stroke={color.goldDeep} strokeWidth={1.5} strokeDasharray="4 4" />
						<circle cx={-130} cy={0} r={50} fill="none" stroke={color.gold} strokeWidth={1.5} opacity={0.7} />
						<text x={-130} y={14} textAnchor="middle" fontFamily="Newsreader" fontWeight={600} fontSize={38} fill={color.goldBright}>
							IT
						</text>
						<text x={190} y={-50} textAnchor="end" fontFamily="IBM Plex Mono" fontSize={30} fill={color.cream} opacity={0.8}>
							1000
						</text>
						<rect x={10} y={10} width={180} height={10} fill={color.gold} opacity={0.35} />
						<rect x={10} y={32} width={140} height={8} fill={color.gold} opacity={0.25} />
					</g>
				);
			})}
		</svg>
	);
};

/* ------------------------------------------------------------- silhouette */
export const SilhouetteArt: React.FC<IllProps & {variant?: 'male' | 'female' | 'generic'}> = ({width, height, delay = 0, variant = 'generic'}) => {
	const frame = useCurrentFrame();
	const p = prog(frame, delay, 30);
	const hair =
		variant === 'female'
			? 'M 118 170 C 110 70 290 70 282 170 L 300 300 C 270 250 130 250 100 300 Z'
			: 'M 128 150 C 124 82 276 82 272 150 C 262 118 138 118 128 150 Z';
	return (
		<svg width={width} height={height} viewBox="0 0 400 520">
			<defs>
				<radialGradient id="sil-light" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor={color.gold} stopOpacity={0.35} />
					<stop offset="1" stopColor={color.gold} stopOpacity={0} />
				</radialGradient>
				<linearGradient id="sil-rim" x1="0" x2="1">
					<stop offset="0" stopColor={color.cream} stopOpacity={0.55} />
					<stop offset="0.25" stopColor={color.cream} stopOpacity={0} />
				</linearGradient>
			</defs>
			<ellipse cx={200} cy={190} rx={200} ry={210} fill="url(#sil-light)" opacity={p} />
			<g opacity={p} transform={`translate(0 ${(1 - p) * 30})`}>
				<path d="M 30 520 C 30 400 110 350 200 342 C 290 350 370 400 370 520 Z" fill="#0c0c0d" />
				<rect x={168} y={262} width={64} height={90} fill="#0c0c0d" />
				<ellipse cx={200} cy={180} rx={80} ry={100} fill="#0c0c0d" />
				<path d={hair} fill="#070707" />
				<path d="M 30 520 C 30 400 110 350 200 342 C 290 350 370 400 370 520 Z" fill="url(#sil-rim)" />
				<ellipse cx={200} cy={180} rx={80} ry={100} fill="none" stroke={color.cream} strokeOpacity={0.25} strokeWidth={2} />
				<path d="M 150 350 L 200 420 L 250 350" fill="none" stroke={color.cream} strokeOpacity={0.3} strokeWidth={3} />
			</g>
		</svg>
	);
};

/* ------------------------------------------------------------- airplane */
const Airplane: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const p = prog(frame, delay, 60);
	const x = interpolate(p, [0, 1], [80, 640]);
	const y = 420 - Math.sin(p * Math.PI) * 180;
	const ang = Math.cos(p * Math.PI) * -28;
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<path d="M 80 420 Q 360 60 720 420" fill="none" stroke={color.cream} strokeOpacity={0.3} strokeWidth={2} strokeDasharray="8 10" />
			<path d="M 80 420 Q 360 60 720 420" fill="none" stroke={color.crimsonBright} strokeWidth={3} {...dash(900, p * 0.9)} />
			<circle cx={80} cy={420} r={9} fill={color.gold} />
			<circle cx={720} cy={420} r={9} fill="none" stroke={color.gold} strokeWidth={3} />
			<g transform={`translate(${x} ${y}) rotate(${ang})`}>
				<path d="M -44 0 L 40 -4 C 52 -4 56 0 52 4 L 40 4 Z M -6 -2 L -26 -40 L -14 -40 L 18 -2 Z M -6 2 L -26 40 L -14 40 L 18 2 Z M -40 -2 L -50 -18 L -42 -18 L -30 -2 Z M -40 2 L -50 18 L -42 18 L -30 2 Z" fill={color.cream} />
			</g>
		</svg>
	);
};

/* ------------------------------------------------------------- gavel */
const Gavel: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const strike = delay + 18;
	const lift = interpolate(frame, [delay, strike - 4, strike, strike + 6], [-8, -38, 6, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
	const ring = prog(frame, strike, 18);
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<ellipse cx={420} cy={520} rx={210} ry={42} fill="#2a1f14" stroke={color.gold} strokeWidth={2} />
			<rect x={250} y={470} width={340} height={50} rx={6} fill="#3b2b1a" stroke={color.gold} strokeWidth={2} />
			<circle cx={420} cy={470} r={60 + ring * 200} fill="none" stroke={color.goldBright} strokeWidth={3} opacity={(1 - ring) * 0.7} />
			<g transform={`rotate(${lift} 600 300)`}>
				<rect x={330} y={252} width={300} height={22} rx={10} fill="#4a3520" stroke={color.gold} strokeWidth={2} transform="rotate(-20 480 263)" />
				<rect x={270} y={300} width={150} height={92} rx={16} fill="#5a4026" stroke={color.goldBright} strokeWidth={3} transform="rotate(-20 345 346)" />
			</g>
		</svg>
	);
};

/* ------------------------------------------------------------- prison bars */
const PrisonBars: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	const p = prog(frame, delay, 24);
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			<rect width={800} height={700} fill="#0b0b0c" />
			<rect x={250} y={80} width={300} height={200} fill={color.gold} opacity={0.12} />
			{new Array(9).fill(0).map((_, i) => (
				<g key={i}>
					<rect x={60 + i * 85} y={0} width={22} height={700 * p} fill="#2b2b2f" stroke={color.cream} strokeOpacity={0.3} />
					<rect x={64 + i * 85} y={0} width={4} height={700 * p} fill={color.cream} opacity={0.25} />
				</g>
			))}
			<rect x={0} y={190} width={800 * p} height={26} fill="#2b2b2f" stroke={color.cream} strokeOpacity={0.3} />
			<rect x={0} y={520} width={800 * p} height={26} fill="#2b2b2f" stroke={color.cream} strokeOpacity={0.3} />
		</svg>
	);
};

/* ------------------------------------------------------------- documents */
const Documents: React.FC<IllProps> = ({width, height, delay = 0}) => {
	const frame = useCurrentFrame();
	return (
		<svg width={width} height={height} viewBox="0 0 800 700">
			{new Array(5).fill(0).map((_, i) => {
				const p = prog(frame, delay + i * 4, 22);
				const rot = -12 + i * 6;
				return (
					<g key={i} transform={`translate(400 360) rotate(${rot * p}) translate(-190 -250)`} opacity={p}>
						<rect width={380} height={500} fill={i === 4 ? '#EDE3CC' : '#D8CBA9'} stroke="#9c8c66" />
						{new Array(14).fill(0).map((_, j) =>
							i === 4 ? (
								<rect
									key={j}
									x={30}
									y={60 + j * 30}
									width={j % 4 === 2 ? 200 : 300 - (j % 3) * 40}
									height={j % 5 === 3 ? 16 : 6}
									fill={j % 5 === 3 ? '#111' : '#7a6d52'}
									opacity={j % 5 === 3 ? 0.95 : 0.5}
								/>
							) : null,
						)}
					</g>
				);
			})}
		</svg>
	);
};

export const ILLUSTRATIONS: Record<IllustrationName, React.FC<IllProps>> = {
	bankFacade: BankFacade,
	tradingPit: TradingPit,
	quoteBoard: QuoteBoard,
	skyline: Skyline,
	seismograph: Seismograph,
	ledger: Ledger,
	banknotes: Banknotes,
	silhouette: (p) => <SilhouetteArt {...p} />,
	airplane: Airplane,
	gavel: Gavel,
	prisonBars: PrisonBars,
	documents: Documents,
};

export const Illustration: React.FC<{name: IllustrationName; width: number; height: number; delay?: number}> = ({name, ...rest}) => {
	const C = ILLUSTRATIONS[name];
	return <C {...rest} />;
};

// Keep `font` referenced for tree-shaking clarity in some bundlers.
export const _fontRef = font;
