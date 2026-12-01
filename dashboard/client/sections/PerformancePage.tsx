/**
 * Performance — import YouTube Studio exports, browse videos with their linked episodes and key metrics,
 * inspect one video's snapshot history and retention curve, add manual snapshots and link videos to episodes.
 * Every number shown comes from an import, a manual entry or the YouTube Data API — nothing is estimated.
 * "Sync now" (./YouTubePanels.tsx) pulls YouTube Analytics for the connected channel.
 */
import React, {useMemo, useState} from 'react';
import {fmtMetric} from '../../../intel/insights';
import type {MetricKey, MetricSnapshot, RetentionPoint, VideoRecord} from '../../../intel/schema';
import {ApiError, Badge, Card, Empty, KV, PageHead, Sparkline, SortableTable, api, fmtDate, useApi, useToast} from '../lib';
import {YouTubeSyncButton} from './YouTubePanels';

type Video = VideoRecord & {latest: Partial<Record<MetricKey, number>>};
type Episode = {id: string; title: string};

const num = (a?: number, b?: number) => (a ?? -Infinity) - (b ?? -Infinity);

const toastErr = (toast: ReturnType<typeof useToast>, e: unknown) => toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});

/** Retention curve: audience ratio over elapsed share of the video (dashed line = 100 %). */
const RetentionCurve: React.FC<{points: RetentionPoint[]}> = ({points}) => {
	const W = 520;
	const H = 170;
	const top = Math.max(1.05, ...points.map((p) => p.ratio));
	const x = (t: number) => 34 + t * (W - 44);
	const y = (r: number) => H - 20 - (r / top) * (H - 34);
	const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.ratio).toFixed(1)}`).join(' ');
	return (
		<svg className="perf-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Audience retention curve">
			{[0, 0.25, 0.5, 0.75, 1].map((t) => (
				<g key={t}>
					<line x1={x(t)} x2={x(t)} y1={10} y2={H - 20} className="perf-curve-grid" />
					<text x={x(t)} y={H - 6} className="perf-curve-tick" textAnchor="middle">
						{Math.round(t * 100)}%
					</text>
				</g>
			))}
			<line x1={x(0)} x2={x(1)} y1={y(1)} y2={y(1)} className="perf-curve-ref" />
			<text x={4} y={y(1) + 3} className="perf-curve-tick">
				100%
			</text>
			<path d={d} className="perf-curve-line" />
			{points.map((p, i) => (
				<circle key={i} cx={x(p.t)} cy={y(p.ratio)} r={2} className="perf-curve-dot">
					<title>{`${Math.round(p.t * 100)}% in: ${(p.ratio * 100).toFixed(1)}% of viewers`}</title>
				</circle>
			))}
		</svg>
	);
};

const IMPORT_HELP = 'YouTube Studio → Analytics → Advanced mode → Content (Shorts) → Export current view → Comma-separated values; upload "Table data.csv". Audience-retention exports (video position + audience retention) are detected automatically.';

const ImportCard: React.FC<{episodes: Episode[]; onDone: () => void}> = ({episodes, onDone}) => {
	const toast = useToast();
	const [name, setName] = useState('');
	const [content, setContent] = useState('');
	const [kind, setKind] = useState<'auto' | 'table' | 'retention'>('auto');
	const [videoId, setVideoId] = useState('');
	const [episodeId, setEpisodeId] = useState('');
	const [busy, setBusy] = useState(false);
	const [result, setResult] = useState<any>(null);
	const pick = async (f: File | undefined) => {
		if (!f) return;
		setName(f.name);
		setContent(await f.text());
	};
	const submit = async () => {
		setBusy(true);
		try {
			const r = await api('POST', '/api/analytics/import', {name: name || 'pasted.csv', content, kind, videoId: videoId || undefined, episodeId: episodeId || undefined});
			setResult(r);
			toast({msg: `Imported ${r.videos.length} video(s), ${r.snapshots} new snapshot(s)`});
			onDone();
		} catch (e) {
			toastErr(toast, e);
		} finally {
			setBusy(false);
		}
	};
	return (
		<Card kicker="Import" title="YouTube Studio export">
			<p className="muted perf-help">{IMPORT_HELP}</p>
			<div className="perf-form">
				<label className="field">
					<span>CSV file</span>
					<input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => pick(e.target.files?.[0])} />
				</label>
				<label className="field perf-span">
					<span>…or paste CSV</span>
					<textarea className="text mono perf-paste" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Content,Video title,Views,…" />
				</label>
				<label className="field">
					<span>Kind</span>
					<select className="text" value={kind} onChange={(e) => setKind(e.target.value as never)}>
						<option value="auto">auto-detect</option>
						<option value="table">table (per-video metrics)</option>
						<option value="retention">audience retention curve</option>
					</select>
				</label>
				<label className="field">
					<span>Video id (retention without id column)</span>
					<input className="text mono" value={videoId} onChange={(e) => setVideoId(e.target.value.trim())} />
				</label>
				<label className="field">
					<span>Link to episode (single-video file)</span>
					<select className="text" value={episodeId} onChange={(e) => setEpisodeId(e.target.value)}>
						<option value="">auto (match by title)</option>
						{episodes.map((e) => (
							<option key={e.id} value={e.id}>
								{e.title}
							</option>
						))}
					</select>
				</label>
			</div>
			<div className="row" style={{marginTop: 12}}>
				<button className="btn primary" disabled={busy || !content.trim()} onClick={submit}>
					{busy ? 'Importing…' : 'Import'}
				</button>
				{name ? <span className="mono muted">{name}</span> : null}
			</div>
			{result ? (
				<div className="perf-result">
					<KV
						items={[
							['Kind', result.kind],
							['Videos', result.videos.length],
							['New snapshots', result.snapshots],
							['Duplicates skipped', result.duplicates ?? 0],
							['Linked', (result.linked ?? []).map((l: any) => `${l.videoId} → ${l.episodeId}`).join(', ') || '—'],
							['Stored as', <span className="mono">{result.stored}</span>],
						]}
					/>
					{result.warnings.length ? (
						<ul className="perf-warn">
							{result.warnings.map((w: string, i: number) => (
								<li key={i}>{w}</li>
							))}
						</ul>
					) : null}
				</div>
			) : null}
		</Card>
	);
};

const SNAP_FIELDS: Array<[MetricKey, string]> = [
	['views', 'Views'],
	['viewedPct', 'Stayed to watch %'],
	['swipedAwayPct', 'Swiped away %'],
	['avgViewDuration', 'Avg view duration (s)'],
	['avgPctViewed', 'Avg % viewed'],
	['likes', 'Likes'],
	['shares', 'Shares'],
	['comments', 'Comments'],
	['subscribersGained', 'Subscribers gained'],
];

const SnapshotForm: React.FC<{videoId: string; onDone: () => void}> = ({videoId, onDone}) => {
	const toast = useToast();
	const [vals, setVals] = useState<Record<string, string>>({});
	const submit = async () => {
		const body: Record<string, number> = {};
		for (const [k] of SNAP_FIELDS) if (vals[k]?.trim()) body[k] = Number(vals[k]);
		try {
			await api('POST', `/api/analytics/videos/${encodeURIComponent(videoId)}/snapshots`, body);
			setVals({});
			toast({msg: 'Snapshot added'});
			onDone();
		} catch (e) {
			toastErr(toast, e);
		}
	};
	return (
		<div>
			<div className="perf-snapgrid">
				{SNAP_FIELDS.map(([k, label]) => (
					<label key={k} className="field">
						<span>{label}</span>
						<input className="text mono" inputMode="decimal" value={vals[k] ?? ''} onChange={(e) => setVals({...vals, [k]: e.target.value})} />
					</label>
				))}
			</div>
			<div className="row" style={{marginTop: 10}}>
				<button className="btn" disabled={!Object.values(vals).some((v) => v.trim())} onClick={submit}>
					Add snapshot
				</button>
				<span className="muted perf-note">Enter only numbers read from YouTube Studio.</span>
			</div>
		</div>
	);
};

const VideoDetail: React.FC<{videoId: string; episodes: Episode[]; onChange: () => void}> = ({videoId, episodes, onChange}) => {
	const toast = useToast();
	const {data: v, error, reload} = useApi<Video>(`/api/analytics/videos/${encodeURIComponent(videoId)}`, [videoId]);
	const [ep, setEp] = useState<string | null>(null);
	if (error) return <Empty>{error}</Empty>;
	if (!v) return <Empty>Loading…</Empty>;
	const snaps = [...v.snapshots].sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
	const series = (k: MetricKey) => snaps.map((s) => s[k]).filter((x): x is number => typeof x === 'number');
	const refresh = () => {
		reload();
		onChange();
	};
	const link = async () => {
		try {
			await api('POST', `/api/analytics/videos/${encodeURIComponent(videoId)}/link`, {episodeId: ep ?? v.episodeId ?? ''});
			toast({msg: ep ? `Linked to ${ep}` : 'Link removed'});
			refresh();
		} catch (e) {
			toastErr(toast, e);
		}
	};
	const fetchStats = async () => {
		try {
			await api('POST', `/api/analytics/videos/${encodeURIComponent(videoId)}/fetch`);
			toast({msg: 'Public statistics fetched'});
			refresh();
		} catch (e) {
			toastErr(toast, e);
		}
	};
	return (
		<div className="perf-detail">
			<Card kicker={v.videoId} title={v.title} actions={v.url ? <a className="btn" href={v.url} target="_blank" rel="noreferrer">Open</a> : null}>
				<KV
					items={[
						['Episode', v.episodeId ? <a href={`#/episode/${v.episodeId}`}>{v.episodeId}</a> : <Badge tone="warn">unlinked</Badge>],
						['Published', v.publishedAt ?? '—'],
						['Duration', v.durationSeconds != null ? `${v.durationSeconds} s` : '—'],
						['Snapshots', snaps.length],
					]}
				/>
				<div className="perf-sparks">
					{(['views', 'viewedPct', 'avgPctViewed', 'avgViewDuration'] as MetricKey[]).map((k) => (
						<div key={k} className="perf-spark">
							<div className="k-kicker">{k}</div>
							<div className="mono perf-big">{fmtMetric(k, v.latest[k])}</div>
							<Sparkline values={series(k)} width={140} height={30} />
						</div>
					))}
				</div>
				<div className="row perf-link">
					<select className="text" value={ep ?? v.episodeId ?? ''} onChange={(e) => setEp(e.target.value)}>
						<option value="">— not linked —</option>
						{episodes.map((e) => (
							<option key={e.id} value={e.id}>
								{e.title} ({e.id})
							</option>
						))}
					</select>
					<button className="btn" onClick={link}>
						Save link
					</button>
					<button className="btn" onClick={fetchStats} title="YouTube Data API v3 public statistics — needs the API key environment variable from Settings">
						Fetch public stats
					</button>
				</div>
			</Card>
			<Card kicker="Audience" title="Retention curve">
				{v.retention?.points.length ? (
					<>
						<RetentionCurve points={v.retention.points} />
						<div className="muted perf-note">
							{v.retention.points.length} points · {v.retention.source} · {fmtDate(v.retention.capturedAt)}
						</div>
					</>
				) : (
					<Empty>No retention curve imported for this video.</Empty>
				)}
			</Card>
			<Card kicker="History" title="Snapshots">
				{snaps.length ? (
					<table className="t perf-snaps">
						<thead>
							<tr>
								<th>Captured</th>
								<th>Source</th>
								<th className="r">Views</th>
								<th className="r">Viewed</th>
								<th className="r">APV</th>
								<th className="r">AVD</th>
								<th className="r">Subs +</th>
							</tr>
						</thead>
						<tbody>
							{[...snaps].reverse().map((s: MetricSnapshot, i) => (
								<tr key={i}>
									<td className="mono">{fmtDate(s.capturedAt)}</td>
									<td>
										<Badge tone={s.source === 'csv' ? 'gold' : 'muted'}>{s.source}</Badge>
									</td>
									<td className="mono r">{fmtMetric('views', s.views)}</td>
									<td className="mono r">{fmtMetric('viewedPct', s.viewedPct)}</td>
									<td className="mono r">{fmtMetric('avgPctViewed', s.avgPctViewed)}</td>
									<td className="mono r">{fmtMetric('avgViewDuration', s.avgViewDuration)}</td>
									<td className="mono r">{s.subscribersGained ?? '—'}</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<Empty>No snapshots yet.</Empty>
				)}
				<h4 className="perf-sub">Manual snapshot</h4>
				<SnapshotForm videoId={v.videoId} onDone={refresh} />
			</Card>
		</div>
	);
};

export const PerformancePage: React.FC = () => {
	const {data, error, reload} = useApi<{videos: Video[]}>('/api/analytics/videos');
	const {data: eps} = useApi<Episode[]>('/api/episodes');
	const [sel, setSel] = useState<string | null>(null);
	const videos = data?.videos ?? [];
	const episodes = useMemo(() => (eps ?? []).map((e) => ({id: e.id, title: e.title})), [eps]);
	const linked = videos.filter((v) => v.episodeId).length;
	return (
		<>
			<PageHead kicker="Channel" title="Performance" sub={`${videos.length} video(s) · ${linked} linked to episodes · ${videos.length - linked} unlinked. Metrics come only from YouTube Studio exports, manual entries or the public Data API.`} actions={<YouTubeSyncButton onDone={reload} />} />
			<div className="grid perf-top" style={{marginTop: 20}}>
				<ImportCard episodes={episodes} onDone={reload} />
				<Card kicker="Library" title="Videos">
					{error ? <Empty>{error}</Empty> : null}
					{!videos.length && !error ? (
						<Empty>No videos yet — import a YouTube Studio "Table data.csv" export.</Empty>
					) : (
						<SortableTable<Video>
							rowKey={(v) => v.videoId}
							rows={videos}
							selected={sel}
							onRowClick={(v) => setSel(v.videoId)}
							initialSort={{key: 'views', dir: 'desc'}}
							columns={[
								{key: 'title', label: 'Video', render: (v) => <span className="perf-title">{v.title}<span className="mono muted perf-vid">{v.videoId}</span></span>, sort: (a, b) => a.title.localeCompare(b.title)},
								{key: 'episode', label: 'Episode', render: (v) => (v.episodeId ? <span className="mono">{v.episodeId}</span> : <Badge tone="warn">unlinked</Badge>), sort: (a, b) => (a.episodeId ?? '').localeCompare(b.episodeId ?? '')},
								{key: 'published', label: 'Published', render: (v) => <span className="mono">{v.publishedAt?.slice(0, 10) ?? '—'}</span>, sort: (a, b) => (a.publishedAt ?? '').localeCompare(b.publishedAt ?? '')},
								{key: 'views', label: 'Views', align: 'right', render: (v) => <span className="mono">{fmtMetric('views', v.latest.views)}</span>, sort: (a, b) => num(a.latest.views, b.latest.views)},
								{key: 'viewed', label: 'Viewed', align: 'right', render: (v) => <span className="mono">{fmtMetric('viewedPct', v.latest.viewedPct)}</span>, sort: (a, b) => num(a.latest.viewedPct, b.latest.viewedPct)},
								{key: 'apv', label: 'APV', align: 'right', render: (v) => <span className="mono">{fmtMetric('avgPctViewed', v.latest.avgPctViewed)}</span>, sort: (a, b) => num(a.latest.avgPctViewed, b.latest.avgPctViewed)},
								{key: 'avd', label: 'AVD', align: 'right', render: (v) => <span className="mono">{fmtMetric('avgViewDuration', v.latest.avgViewDuration)}</span>, sort: (a, b) => num(a.latest.avgViewDuration, b.latest.avgViewDuration)},
								{key: 'retention', label: 'Curve', render: (v) => (v.retention ? <Badge tone="gold">yes</Badge> : <span className="muted">—</span>)},
							]}
						/>
					)}
				</Card>
			</div>
			{sel ? (
				<div style={{marginTop: 16}}>
					<VideoDetail videoId={sel} episodes={episodes} onChange={reload} />
				</div>
			) : null}
		</>
	);
};
