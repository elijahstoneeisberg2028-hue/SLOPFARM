/**
 * Shared dashboard client library: API helper, toasts, job streaming, the episode
 * player, formatting helpers and the "investigative dossier" UI kit (k-* classes in styles.css).
 * Section authors import everything from here (see sections/README.md).
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Player, type PlayerRef} from '@remotion/player';
import {EpisodeComposition} from '../../src/compositions/Episode';
import {computeTimeline} from '../../src/lib/timeline';
import type {Episode} from '../../src/schema/episode';
import type {NarrationManifest, DataTable} from '../../src/lib/types';

/* ================================================================ api */

/** Error thrown by `api` for non-2xx responses; `details` mirrors the server's PipelineError details. */
export class ApiError extends Error {
	constructor(
		msg: string,
		public details: string[] = [],
	) {
		super(msg);
	}
}

/** JSON request helper. Throws ApiError with the server's `{error, details}` on failure. */
export const api = async <T = any,>(method: string, url: string, body?: unknown): Promise<T> => {
	const res = await fetch(url, {method, headers: body ? {'Content-Type': 'application/json'} : undefined, body: body ? JSON.stringify(body) : undefined});
	const json = await res.json().catch(() => ({}));
	if (!res.ok) throw new ApiError(json.error ?? res.statusText, json.details ?? []);
	return json as T;
};

/** GET `url` (skipped when null) and re-fetch when `deps` change or `reload()` is called. */
export function useApi<T = any>(url: string | null, deps: unknown[] = []): {data: T | null; error: string | null; loading: boolean; reload: () => void} {
	const [data, setData] = useState<T | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(!!url);
	const [tick, setTick] = useState(0);
	useEffect(() => {
		if (!url) {
			setData(null);
			setLoading(false);
			return;
		}
		let live = true;
		setLoading(true);
		api<T>('GET', url)
			.then((d) => live && (setData(d), setError(null)))
			.catch((e: Error) => live && setError(e.message))
			.finally(() => live && setLoading(false));
		return () => {
			live = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [url, tick, ...deps]);
	const reload = useCallback(() => setTick((t) => t + 1), []);
	return {data, error, loading, reload};
}

/* ================================================================ toasts */

export type Toast = {msg: string; err?: boolean; details?: string[]} | null;
/** Provided by App; call `useToast()(…)` to show a message. */
export const ToastCtx = React.createContext<(t: Toast) => void>(() => undefined);
export const useToast = () => React.useContext(ToastCtx);

/* ================================================================ routing */

/** Current location.hash split into segments: "#/episode/x/story/hooks" → ['episode', 'x', 'story', 'hooks']. */
export const hashSegments = (): string[] => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);

/** Live hash segments (re-renders on hashchange). */
export const useHashSegments = (): string[] => {
	const [seg, setSeg] = useState(hashSegments);
	useEffect(() => {
		const h = () => setSeg(hashSegments());
		addEventListener('hashchange', h);
		return () => removeEventListener('hashchange', h);
	}, []);
	return seg;
};

/** Navigate to a hash route, e.g. go('#/radar/some-story'). */
export const go = (hash: string) => {
	location.hash = hash;
};

/* ================================================================ jobs */

export interface JobState {
	id: string | null;
	status: 'idle' | 'running' | 'done' | 'error';
	logs: string[];
	progress: any;
	steps: Record<string, string>;
	error?: {message: string; details: string[]};
}

/**
 * Follow a background job's SSE stream. Start jobs with
 * `api('POST', '/api/episodes/:id/jobs', {type, force, params})` or `api('POST', '/api/jobs', {type, params})`
 * and pass the returned jobId to `follow`.
 */
export const useJob = (onFinish?: () => void) => {
	const [job, setJob] = useState<JobState>({id: null, status: 'idle', logs: [], progress: null, steps: {}});
	const esRef = useRef<EventSource | null>(null);
	const follow = useCallback(
		(id: string) => {
			esRef.current?.close();
			setJob({id, status: 'running', logs: [], progress: null, steps: {}});
			const es = new EventSource(`/api/jobs/${id}/events`);
			esRef.current = es;
			es.onmessage = (m) => {
				const ev = JSON.parse(m.data);
				setJob((j) => {
					const n = {...j};
					if (ev.type === 'log') n.logs = [...j.logs, ev.data].slice(-400);
					if (ev.type === 'progress') n.progress = ev.data;
					if (ev.type === 'step') n.steps = {...j.steps, [ev.data.step]: ev.data.state};
					if (ev.type === 'done') n.status = 'done';
					if (ev.type === 'error') {
						n.status = 'error';
						n.error = ev.data;
					}
					return n;
				});
				if (ev.type === 'done' || ev.type === 'error') {
					es.close();
					onFinish?.();
				}
			};
			es.onerror = () => es.close();
		},
		[onFinish],
	);
	useEffect(() => () => esRef.current?.close(), []);
	return {job, follow};
};

/** Steps, progress bar, error and live console for a followed job (renders nothing while idle). */
export const JobPanel: React.FC<{job: JobState}> = ({job}) => {
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
	}, [job.logs.length]);
	if (job.status === 'idle') return null;
	const p = job.progress;
	const pct = p?.progress !== undefined ? p.progress * 100 : p?.narration ? ((p.narration.index + 1) / p.narration.total) * 100 : null;
	return (
		<div className="card">
			<h3>Job {job.status === 'running' ? '· running' : job.status === 'done' ? '· finished' : '· failed'}</h3>
			<div className="row" style={{marginBottom: 10}}>
				{Object.entries(job.steps).map(([s, st]) => (
					<span key={s} className={`badge ${st === 'done' ? 'ok' : st === 'start' ? 'gold' : ''}`}>
						{s} {st === 'start' ? '…' : st === 'done' ? '✓' : '–'}
					</span>
				))}
			</div>
			{pct !== null && job.status === 'running' ? (
				<div style={{marginBottom: 10}}>
					<div className="progress">
						<div style={{width: `${pct}%`}} />
					</div>
					<div className="muted mono" style={{marginTop: 6}}>
						{p?.renderedFrames !== undefined ? `${p.renderedFrames}/${p.totalFrames} frames · ${Math.round(pct)}%${p.etaSeconds ? ` · ETA ${Math.round(p.etaSeconds)} s` : ''}` : p?.narration ? `voice · ${p.narration.scene}${p.narration.sentences ? ` · sentence ${p.narration.sentence + 1}/${p.narration.sentences}` : ''}` : ''}
					</div>
				</div>
			) : null}
			{job.error ? (
				<div className="disc" style={{color: 'var(--red)', marginBottom: 8}}>
					<b>{job.error.message}</b>
					<ul className="issues">{job.error.details.map((d, i) => <li key={i} className="e">{d}</li>)}</ul>
				</div>
			) : null}
			<div className="console" ref={ref}>
				{job.logs.join('\n')}
			</div>
		</div>
	);
};

/* ================================================================ player */

/** Remotion Player for an episode's props (`GET /api/episodes/:id/props`). */
export const EpisodePlayer: React.FC<{props: {episode: Episode; manifest: NarrationManifest | null; data: DataTable}; playerRef?: React.RefObject<PlayerRef | null>}> = ({props, playerRef}) => {
	const tl = useMemo(() => computeTimeline(props.episode, props.manifest), [props]);
	return (
		<div className="player-box">
			<Player
				ref={playerRef as React.RefObject<PlayerRef>}
				component={EpisodeComposition as any}
				inputProps={props as any}
				durationInFrames={tl.totalFrames}
				fps={tl.fps}
				compositionWidth={props.episode.format.width}
				compositionHeight={props.episode.format.height}
				style={{width: '100%', height: '100%'}}
				controls
				clickToPlay
				acknowledgeRemotionLicense
			/>
		</div>
	);
};

/** Validation report list (errors / warnings / info). */
export const Issues: React.FC<{v?: {errors?: string[]; warnings?: string[]; info?: string[]} | null}> = ({v}) =>
	v ? (
		<ul className="issues">
			{v.errors?.map((e, i) => <li key={`e${i}`} className="e">{e}</li>)}
			{v.warnings?.map((e, i) => <li key={`w${i}`} className="w">{e}</li>)}
			{v.info?.map((e, i) => <li key={`i${i}`} className="i">{e}</li>)}
		</ul>
	) : null;

/* ================================================================ formatting */

/** Seconds → "m:ss.s" timecode (e.g. 63.2 → "1:03.2"). */
export const fmtS = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** Fraction 0..1 → "42%" (null/NaN → "—"). */
export const fmtPct = (v: number | null | undefined, digits = 0): string => (v == null || !Number.isFinite(v) ? '—' : `${(v * 100).toFixed(digits)}%`);
/** Number → locale string with at most `digits` decimals (null/NaN → "—"). */
export const fmtNum = (v: number | null | undefined, digits = 0): string => (v == null || !Number.isFinite(v) ? '—' : v.toLocaleString('en-GB', {maximumFractionDigits: digits}));
/** Seconds → "12.3 s" (null → "—"). */
export const fmtSec = (v: number | null | undefined, digits = 1): string => (v == null || !Number.isFinite(v) ? '—' : `${v.toFixed(digits)} s`);
/** ISO string / epoch ms / Date → "30 Nov 2026" (invalid → "—"). */
export const fmtDate = (v: string | number | Date | null | undefined): string => {
	if (v == null || v === '') return '—';
	const d = new Date(v);
	return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
};

/* ================================================================ UI kit */

/** Props every per-episode tab receives. `d` is the GET /api/episodes/:id payload. */
export type EpisodeTabProps = {d: any; reload: () => void; run?: (type: string, force?: boolean) => void; busy?: boolean};

const TONE: Record<string, string> = {gold: 'var(--gold)', crimson: 'var(--red)', cream: 'var(--text)', muted: 'var(--muted)', green: 'var(--green)', amber: 'var(--amber)'};
/** Resolve a kit tone name ('gold' | 'crimson' | 'cream' | 'muted' | 'green' | 'amber') to a CSS colour. */
export const toneColor = (tone?: string, fallback = 'gold') => TONE[tone ?? fallback] ?? tone ?? TONE[fallback];

/** Dossier panel with optional kicker, title and right-aligned actions. */
export const Card: React.FC<{title?: React.ReactNode; kicker?: string; actions?: React.ReactNode; className?: string; children?: React.ReactNode}> = ({title, kicker, actions, className, children}) => (
	<section className={`card k-card ${className ?? ''}`}>
		{title || kicker || actions ? (
			<header className="k-card-head">
				<div>
					{kicker ? <div className="k-kicker">{kicker}</div> : null}
					{title ? <h3>{title}</h3> : null}
				</div>
				{actions ? <div className="row">{actions}</div> : null}
			</header>
		) : null}
		{children}
	</section>
);

/** Small uppercase status label. */
export const Badge: React.FC<{tone?: 'ok' | 'warn' | 'fail' | 'gold' | 'muted'; title?: string; children: React.ReactNode}> = ({tone = 'muted', title, children}) => (
	<span className={`badge ${tone === 'muted' ? '' : tone}`} title={title}>
		{children}
	</span>
);

/** Page header used by top-level pages. */
export const PageHead: React.FC<{kicker?: string; title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode}> = ({kicker, title, sub, actions}) => (
	<div className="head">
		<div>
			{kicker ? <div className="kicker">{kicker}</div> : null}
			<h1>{title}</h1>
			{sub ? <div className="muted" style={{maxWidth: 760, marginTop: 6}}>{sub}</div> : null}
		</div>
		{actions ? <div className="row">{actions}</div> : null}
	</div>
);

/** Muted empty-state message. */
export const Empty: React.FC<{children?: React.ReactNode}> = ({children}) => <div className="empty k-empty">{children ?? 'Nothing here yet.'}</div>;

/** Horizontal score meter 0..max (default 100): <40% crimson, <70% amber, else green; null → "—". */
export const ScoreBar: React.FC<{value: number | null; label?: string; max?: number; compact?: boolean; hint?: string}> = ({value, label, max = 100, compact, hint}) => {
	const pct = value == null || !Number.isFinite(value) ? null : Math.max(0, Math.min(100, (value / max) * 100));
	const tone = pct == null ? 'muted' : pct < 40 ? 'crimson' : pct < 70 ? 'amber' : 'green';
	return (
		<div className={`k-score ${compact ? 'compact' : ''}`} title={hint}>
			{label ? <span className="k-score-label">{label}</span> : null}
			<span className="k-score-track">
				<span className="k-score-fill" style={{width: `${pct ?? 0}%`, background: toneColor(tone)}} />
			</span>
			<span className="k-score-val" style={{color: toneColor(tone)}}>
				{value == null || !Number.isFinite(value) ? '—' : fmtNum(value, max <= 1 ? 2 : 0)}
			</span>
			{hint && !compact ? <span className="k-score-hint">{hint}</span> : null}
		</div>
	);
};

const SEV_TONE = {critical: 'fail', major: 'warn', minor: 'gold', info: 'muted'} as const;
const SEV_ORDER = ['critical', 'major', 'minor', 'info'];

/** Severity label: critical (crimson) · major (amber) · minor (gold) · info (muted). */
export const SeverityBadge: React.FC<{severity: 'critical' | 'major' | 'minor' | 'info'}> = ({severity}) => <Badge tone={SEV_TONE[severity] ?? 'muted'}>{severity}</Badge>;

type FindingItem = {rule: string; category?: string; severity: string; message: string; sceneId?: string; at?: [number, number]; evidence?: string[]; suggestion?: string; subjective?: boolean};

/** Analyzer findings (intel/schema.ts Finding), optionally grouped; `at` ranges seek via onSeek. */
export const FindingList: React.FC<{findings: FindingItem[]; groupBy?: 'severity' | 'category' | 'none'; onSeek?: (t: number) => void; empty?: string}> = ({findings, groupBy = 'severity', onSeek, empty}) => {
	if (!findings.length) return <Empty>{empty ?? 'No findings.'}</Empty>;
	const sorted = [...findings].sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity));
	const groups = new Map<string, FindingItem[]>();
	for (const f of sorted) {
		const k = groupBy === 'severity' ? f.severity : groupBy === 'category' ? (f.category ?? 'other') : '';
		groups.set(k, [...(groups.get(k) ?? []), f]);
	}
	return (
		<div className="k-findings">
			{[...groups.entries()].map(([g, items]) => (
				<div key={g || 'all'} className="k-finding-group">
					{g ? (
						<div className="k-finding-group-head">
							{g} <span className="mono muted">{items.length}</span>
						</div>
					) : null}
					{items.map((f, i) => (
						<div key={`${f.rule}-${i}`} className={`k-finding sev-${f.severity}`}>
							<div className="row">
								<SeverityBadge severity={f.severity as 'critical'} />
								<span className="mono k-rule">{f.rule}</span>
								{f.sceneId ? <span className="mono muted">{f.sceneId}</span> : null}
								{f.at ? (
									onSeek ? (
										<button className="k-link mono" onClick={() => onSeek(f.at![0])}>
											{fmtS(f.at[0])}–{fmtS(f.at[1])}
										</button>
									) : (
										<span className="mono muted">
											{fmtS(f.at[0])}–{fmtS(f.at[1])}
										</span>
									)
								) : null}
								{f.subjective === false ? <Badge tone="gold" title="Objective, measured problem">measured</Badge> : f.subjective ? <Badge title="Editorial judgement">judgement</Badge> : null}
							</div>
							<div className="k-finding-msg">{f.message}</div>
							{f.evidence?.length ? (
								<ul className="k-evidence">
									{f.evidence.map((e, k) => <li key={k}>{e}</li>)}
								</ul>
							) : null}
							{f.suggestion ? <div className="k-suggestion">→ {f.suggestion}</div> : null}
						</div>
					))}
				</div>
			))}
		</div>
	);
};

/** Key/value definition list. */
export const KV: React.FC<{items: Array<[React.ReactNode, React.ReactNode]>}> = ({items}) => (
	<dl className="k-kv">
		{items.map(([k, v], i) => (
			<React.Fragment key={i}>
				<dt>{k}</dt>
				<dd>{v}</dd>
			</React.Fragment>
		))}
	</dl>
);

/** Secondary tab row (within a tab). */
export const SubTabs: React.FC<{tabs: Array<{id: string; label: string; badge?: React.ReactNode}>; active: string; onChange: (id: string) => void}> = ({tabs, active, onChange}) => (
	<div className="k-subtabs" role="tablist">
		{tabs.map((t) => (
			<button key={t.id} role="tab" aria-selected={active === t.id} className={`k-subtab ${active === t.id ? 'active' : ''}`} onClick={() => onChange(t.id)}>
				{t.label}
				{t.badge != null ? <span className="k-subtab-badge">{t.badge}</span> : null}
			</button>
		))}
	</div>
);

/** Width of an element, tracked with ResizeObserver. */
const useWidth = <E extends Element,>(fallback = 600): [React.RefObject<E | null>, number] => {
	const ref = useRef<E | null>(null);
	const [w, setW] = useState(fallback);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(([e]) => setW(Math.max(50, Math.round(e.contentRect.width))));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	return [ref, w];
};

/**
 * Responsive SVG timeline: `segments` (labelled band, e.g. scenes/roles), `spans` (thin bars below,
 * e.g. static stretches) and `markers` (vertical ticks, e.g. visual events); second ticks; click to seek.
 */
export const TimelineStrip: React.FC<{duration: number; segments?: Array<{start: number; end: number; label?: string; tone?: string}>; spans?: Array<{start: number; end: number; tone?: string; label?: string}>; markers?: Array<{t: number; label?: string; tone?: string}>; height?: number; onSeek?: (t: number) => void}> = ({duration, segments = [], spans = [], markers = [], height = 56, onSeek}) => {
	const [ref, w] = useWidth<HTMLDivElement>();
	const dur = Math.max(0.001, duration);
	const x = (t: number) => (Math.max(0, Math.min(dur, t)) / dur) * w;
	const axis = 14;
	const segH = Math.max(14, Math.round((height - axis) * 0.62));
	const spanY = segH + 3;
	const spanH = Math.max(3, height - axis - segH - 6);
	const step = dur > 120 ? 10 : dur > 40 ? 5 : dur > 15 ? 2 : 1;
	const ticks: number[] = [];
	for (let t = 0; t <= dur + 1e-6; t += 1) ticks.push(t);
	return (
		<div className="k-timeline" ref={ref}>
			<svg
				width={w}
				height={height}
				viewBox={`0 0 ${w} ${height}`}
				style={{cursor: onSeek ? 'pointer' : 'default'}}
				onClick={(e) => {
					if (!onSeek) return;
					const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
					onSeek(((e.clientX - r.left) / r.width) * dur);
				}}
			>
				<rect x={0} y={0} width={w} height={height - axis} style={{fill: 'var(--panel-2)'}} />
				{segments.map((s, i) => {
					const x0 = x(s.start);
					const sw = Math.max(1, x(s.end) - x0);
					return (
						<g key={`s${i}`}>
							<rect x={x0} y={0} width={sw} height={segH} style={{fill: toneColor(s.tone, 'muted'), fillOpacity: 0.22, stroke: toneColor(s.tone, 'muted'), strokeOpacity: 0.7}} />
							{s.label && sw > 28 ? (
								<text x={x0 + 4} y={segH / 2 + 4} className="k-tl-label">
									{s.label.length * 6.2 > sw - 8 ? `${s.label.slice(0, Math.max(1, Math.floor((sw - 8) / 6.2) - 1))}…` : s.label}
								</text>
							) : null}
							<title>{`${s.label ?? ''} ${fmtS(s.start)}–${fmtS(s.end)}`}</title>
						</g>
					);
				})}
				{spans.map((s, i) => (
					<rect key={`p${i}`} x={x(s.start)} y={spanY} width={Math.max(1, x(s.end) - x(s.start))} height={spanH} style={{fill: toneColor(s.tone, 'crimson')}}>
						<title>{`${s.label ?? ''} ${fmtS(s.start)}–${fmtS(s.end)}`}</title>
					</rect>
				))}
				{markers.map((m, i) => (
					<g key={`m${i}`}>
						<line x1={x(m.t)} x2={x(m.t)} y1={0} y2={height - axis} style={{stroke: toneColor(m.tone, 'gold'), strokeWidth: 1.5}} />
						<title>{`${m.label ?? ''} @ ${fmtS(m.t)}`}</title>
					</g>
				))}
				{ticks.map((t) => (
					<g key={`t${t}`}>
						<line x1={x(t)} x2={x(t)} y1={height - axis} y2={height - axis + (t % step === 0 ? 5 : 2)} style={{stroke: 'var(--muted)'}} />
						{t % step === 0 && x(t) < w - 16 ? (
							<text x={x(t) + 2} y={height - 2} className="k-tl-tick">
								{t}s
							</text>
						) : null}
					</g>
				))}
			</svg>
		</div>
	);
};

/** Minimal line chart; last value marked with a dot. */
export const Sparkline: React.FC<{values: number[]; width?: number; height?: number; tone?: string}> = ({values, width = 120, height = 28, tone = 'gold'}) => {
	const v = values.filter((n) => Number.isFinite(n));
	if (v.length < 2) return <svg width={width} height={height} className="k-spark" />;
	const lo = Math.min(...v);
	const hi = Math.max(...v);
	const pts = v.map((n, i) => [(i / (v.length - 1)) * (width - 4) + 2, height - 2 - ((n - lo) / (hi - lo || 1)) * (height - 4)]);
	const [lx, ly] = pts[pts.length - 1];
	return (
		<svg width={width} height={height} className="k-spark">
			<polyline points={pts.map((p) => p.join(',')).join(' ')} style={{fill: 'none', stroke: toneColor(tone), strokeWidth: 1.5}} />
			<circle cx={lx} cy={ly} r={2.5} style={{fill: toneColor(tone)}} />
		</svg>
	);
};

/** Horizontal bar rows with optional confidence-interval whiskers and sample size. */
export const BarRows: React.FC<{rows: Array<{label: string; value: number | null; ci?: [number, number] | null; n?: number; tone?: string}>; format?: (v: number) => string; max?: number}> = ({rows, format = (v) => fmtNum(v, 2), max}) => {
	const top = max ?? Math.max(1e-9, ...rows.flatMap((r) => [r.value ?? 0, r.ci?.[1] ?? 0]));
	const pct = (v: number) => `${Math.max(0, Math.min(100, (v / top) * 100))}%`;
	return (
		<div className="k-bars">
			{rows.map((r, i) => (
				<div key={`${r.label}-${i}`} className="k-bar-row">
					<span className="k-bar-label" title={r.label}>
						{r.label}
					</span>
					<span className="k-bar-track">
						{r.value != null ? <span className="k-bar-fill" style={{width: pct(r.value), background: toneColor(r.tone)}} /> : null}
						{r.ci ? <span className="k-bar-ci" style={{left: pct(r.ci[0]), width: `calc(${pct(r.ci[1])} - ${pct(r.ci[0])})`}} title={`CI ${format(r.ci[0])} – ${format(r.ci[1])}`} /> : null}
					</span>
					<span className="k-bar-val">{r.value == null ? '—' : format(r.value)}</span>
					<span className="k-bar-n">{r.n != null ? `n=${r.n}` : ''}</span>
				</div>
			))}
		</div>
	);
};

type Column<T> = {key: string; label: string; render?: (row: T) => React.ReactNode; sort?: (a: T, b: T) => number; align?: 'left' | 'right'; width?: number | string};

/** Table whose columns with a `sort` comparator are sortable by clicking the header. */
export function SortableTable<T>(p: {columns: Array<Column<T>>; rows: T[]; initialSort?: {key: string; dir: 'asc' | 'desc'}; onRowClick?: (row: T) => void; rowKey: (row: T) => string; selected?: string | null}): React.JSX.Element {
	const [sort, setSort] = useState(p.initialSort ?? null);
	const rows = useMemo(() => {
		const col = sort && p.columns.find((c) => c.key === sort.key);
		if (!col?.sort) return p.rows;
		const out = [...p.rows].sort(col.sort);
		return sort!.dir === 'desc' ? out.reverse() : out;
	}, [p.rows, p.columns, sort]);
	return (
		<table className="t k-table">
			<thead>
				<tr>
					{p.columns.map((c) => (
						<th
							key={c.key}
							style={{width: c.width, textAlign: c.align ?? 'left'}}
							className={c.sort ? 'k-sortable' : undefined}
							onClick={c.sort ? () => setSort((s) => ({key: c.key, dir: s?.key === c.key && s.dir === 'desc' ? 'asc' : 'desc'})) : undefined}
						>
							{c.label}
							{sort?.key === c.key ? <span className="k-sort">{sort.dir === 'desc' ? ' ▾' : ' ▴'}</span> : null}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.map((r) => {
					const k = p.rowKey(r);
					return (
						<tr key={k} className={`${p.onRowClick ? 'k-clickable' : ''} ${p.selected === k ? 'k-selected' : ''}`} onClick={p.onRowClick ? () => p.onRowClick!(r) : undefined}>
							{p.columns.map((c) => (
								<td key={c.key} style={{textAlign: c.align ?? 'left'}}>
									{c.render ? c.render(r) : String((r as any)[c.key] ?? '')}
								</td>
							))}
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}

/** Word-level LCS diff of two texts → [op, word][] ('=' kept, '-' deleted from a, '+' inserted in b). */
export const diffWords = (a: string, b: string): Array<['=' | '-' | '+', string]> => {
	const x = a.split(/\s+/).filter(Boolean);
	const y = b.split(/\s+/).filter(Boolean);
	if (x.length * y.length > 4_000_000) return [...x.map((w) => ['-', w] as ['-', string]), ...y.map((w) => ['+', w] as ['+', string])];
	const n = x.length;
	const m = y.length;
	const L = Array.from({length: n + 1}, () => new Uint32Array(m + 1));
	for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
	const out: Array<['=' | '-' | '+', string]> = [];
	let i = 0;
	let j = 0;
	while (i < n && j < m) {
		if (x[i] === y[j]) out.push(['=', x[i++]]), j++;
		else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', x[i++]]);
		else out.push(['+', y[j++]]);
	}
	while (i < n) out.push(['-', x[i++]]);
	while (j < m) out.push(['+', y[j++]]);
	return out;
};

/** Inline word diff: deletions struck through (muted), insertions underlined in gold. */
export const WordDiff: React.FC<{a: string; b: string}> = ({a, b}) => {
	const parts = useMemo(() => diffWords(a, b), [a, b]);
	return (
		<span className="k-diff">
			{parts.map(([op, w], i) => (
				<React.Fragment key={i}>
					{op === '=' ? w : op === '-' ? <del>{w}</del> : <ins>{w}</ins>}
					{i < parts.length - 1 ? ' ' : ''}
				</React.Fragment>
			))}
		</span>
	);
};
