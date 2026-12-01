/**
 * Story Radar — discovery, opportunity scoring and candidate → episode (#/radar[/<storyId>]).
 *
 * The opportunity score is DECISION SUPPORT for choosing the next story to research: a
 * transparent weighted mean of per-criterion judgements (auto heuristics, AI or editor).
 * It is not a prediction of views or virality, and the page says so wherever a score appears.
 */
import React, {useMemo, useState} from 'react';
import type {CandidateComparison} from '../../../intel/opportunity';
import type {CriterionAssessment, OpportunityCriterion, OpportunityScore, ScoringWeights, StoryCandidate} from '../../../intel/schema';
import {ApiError, Badge, Card, Empty, JobPanel, KV, PageHead, ScoreBar, SortableTable, SubTabs, api, fmtDate, fmtNum, fmtPct, go, useApi, useHashSegments, useJob, useToast} from '../lib';

/* ================================================================ types */

type Story = StoryCandidate & {score: OpportunityScore};
type CriterionMeta = {id: OpportunityCriterion; label: string; question: string; defaultWeight: number};
type SourceStatus = {id: string; available: boolean; note: string};
type StoriesPayload = {
	stories: Story[];
	weights: ScoringWeights;
	criteria: CriterionMeta[];
	categories: string[];
	status: {sources: SourceStatus[]; ai: {provider: string; available: boolean; model: string; reason: string}};
};
type WeightsPayload = ScoringWeights & {
	defaults: Record<string, number>;
	suggestion: {status: 'insufficient-data' | 'ok'; n: number; note: string; suggestions: Array<{criterion: OpportunityCriterion; current: number; suggested: number; correlation: number | null; ci: [number, number] | null; n: number}>};
};

const STATUSES: StoryCandidate['status'][] = ['candidate', 'shortlisted', 'approved', 'rejected', 'in-production', 'produced', 'archived'];
const STATUS_TONE: Record<string, 'ok' | 'warn' | 'fail' | 'gold' | 'muted'> = {candidate: 'muted', shortlisted: 'gold', approved: 'ok', rejected: 'fail', 'in-production': 'warn', produced: 'ok', archived: 'muted'};
const CONF_TONE: Record<string, 'ok' | 'warn' | 'gold' | 'muted'> = {high: 'ok', medium: 'gold', low: 'muted'};
const SRC_TONE: Record<string, 'ok' | 'warn' | 'gold' | 'muted'> = {editor: 'ok', imported: 'gold', ai: 'warn', auto: 'muted'};

const DISCLAIMER = 'Decision support, not a virality prediction: a weighted mean of transparent per-criterion judgements. Unassessed criteria lower coverage and confidence, never the score.';

const errToast = (toast: ReturnType<typeof useToast>) => (e: unknown) => toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : undefined});

const slug = (s: string) =>
	s
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 48)
		.replace(/-+$/, '');

const Saturation: React.FC<{s: StoryCandidate['signals']['saturation']}> = ({s}) =>
	s?.status === 'measured' ? (
		<span className="mono" title={s.method}>
			~{fmtNum(s.value)}
		</span>
	) : (
		<span className="radar-unknown" title={s?.notes ?? 'Not measured — saturation is never estimated.'}>
			unknown
		</span>
	);

const Note: React.FC = () => <div className="radar-note">{DISCLAIMER}</div>;

/* ================================================================ page */

/** Story Radar top-level page. */
export const StoryRadarPage: React.FC = () => {
	const segs = useHashSegments();
	const storyId = segs[0] === 'radar' ? segs[1] : undefined;
	const {data, error, loading, reload} = useApi<StoriesPayload>('/api/stories');
	const [tab, setTab] = useState<'candidates' | 'compare' | 'weights' | 'discover'>('candidates');
	const [picked, setPicked] = useState<string[]>([]);

	const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? [...p.slice(1), id] : [...p, id]));

	if (error) return <Empty>Could not load stories: {error}</Empty>;
	if (!data) return <Empty>{loading ? 'Loading the radar…' : 'No data.'}</Empty>;

	if (storyId) return <StoryDetail id={storyId} meta={data} onChanged={reload} />;

	const counts = STATUSES.map((s) => [s, data.stories.filter((x) => x.status === s).length] as const).filter(([, n]) => n);
	return (
		<>
			<PageHead
				kicker="Discovery · decision support"
				title="Story Radar"
				sub={
					<>
						{data.stories.length} candidates · {counts.map(([s, n]) => `${n} ${s}`).join(' · ')}. {DISCLAIMER}
					</>
				}
			/>
			<SubTabs
				tabs={[
					{id: 'candidates', label: 'Candidates', badge: String(data.stories.length)},
					{id: 'compare', label: 'Compare', badge: picked.length ? String(picked.length) : undefined},
					{id: 'weights', label: 'Weights'},
					{id: 'discover', label: 'Discover'},
				]}
				active={tab}
				onChange={(t) => setTab(t as typeof tab)}
			/>
			<div className="radar-body">
				{tab === 'candidates' ? <CandidateTable data={data} picked={picked} onPick={togglePick} onCompare={() => setTab('compare')} /> : null}
				{tab === 'compare' ? <CompareView ids={picked} stories={data.stories} criteria={data.criteria} onPick={togglePick} /> : null}
				{tab === 'weights' ? <WeightsEditor criteria={data.criteria} onSaved={reload} /> : null}
				{tab === 'discover' ? <DiscoverPanel data={data} onDone={reload} /> : null}
			</div>
		</>
	);
};

/* ================================================================ table */

const CandidateTable: React.FC<{data: StoriesPayload; picked: string[]; onPick: (id: string) => void; onCompare: () => void}> = ({data, picked, onPick, onCompare}) => {
	const [q, setQ] = useState('');
	const [status, setStatus] = useState('open');
	const [category, setCategory] = useState('');
	const rows = useMemo(
		() =>
			data.stories.filter((s) => {
				if (status === 'open' ? ['rejected', 'archived'].includes(s.status) : status && s.status !== status) return false;
				if (category && s.category !== category) return false;
				if (q && !`${s.title} ${s.subject} ${s.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())) return false;
				return true;
			}),
		[data.stories, q, status, category],
	);
	const cats = [...new Set(data.stories.map((s) => s.category))].sort();
	return (
		<Card
			kicker="Dossier index"
			title="Candidates"
			actions={
				<>
					<span className="muted radar-small">Tick 2–3 rows to compare</span>
					<button className="btn" disabled={picked.length < 2} onClick={onCompare}>
						Compare {picked.length ? `(${picked.length})` : ''}
					</button>
				</>
			}
		>
			<div className="radar-filters">
				<input className="text" placeholder="Search title, subject, tag…" value={q} onChange={(e) => setQ(e.target.value)} />
				<select className="text" value={status} onChange={(e) => setStatus(e.target.value)}>
					<option value="open">Open (not rejected/archived)</option>
					<option value="">All statuses</option>
					{STATUSES.map((s) => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
				<select className="text" value={category} onChange={(e) => setCategory(e.target.value)}>
					<option value="">All categories</option>
					{cats.map((c) => (
						<option key={c} value={c}>
							{c}
						</option>
					))}
				</select>
				<span className="muted mono radar-small">{rows.length} shown</span>
			</div>
			{rows.length ? (
				<div className="radar-scroll">
					<SortableTable<Story>
						rowKey={(r) => r.id}
						rows={rows}
						initialSort={{key: 'score', dir: 'desc'}}
						onRowClick={(r) => go(`#/radar/${encodeURIComponent(r.id)}`)}
						columns={[
							{
								key: 'pick',
								label: '',
								width: 28,
								render: (r) => <input type="checkbox" checked={picked.includes(r.id)} onClick={(e) => e.stopPropagation()} onChange={() => onPick(r.id)} title="Select for comparison" />,
							},
							{
								key: 'title',
								label: 'Story',
								sort: (a, b) => a.title.localeCompare(b.title),
								render: (r) => (
									<div>
										<div className="radar-title">{r.title}</div>
										{r.subject !== r.title ? <div className="muted radar-small">{r.subject}</div> : null}
									</div>
								),
							},
							{key: 'category', label: 'Category', sort: (a, b) => a.category.localeCompare(b.category), render: (r) => <span className="radar-cat">{r.category}</span>},
							{key: 'year', label: 'Year', align: 'right', sort: (a, b) => (a.year ?? 0) - (b.year ?? 0), render: (r) => <span className="mono">{r.year ?? '—'}</span>},
							{key: 'score', label: 'Score', width: 150, sort: (a, b) => a.score.overall - b.score.overall, render: (r) => <ScoreBar value={r.score.overall} compact hint="Decision support, not a view prediction" />},
							{key: 'confidence', label: 'Conf.', sort: (a, b) => ['low', 'medium', 'high'].indexOf(a.score.confidence) - ['low', 'medium', 'high'].indexOf(b.score.confidence), render: (r) => <Badge tone={CONF_TONE[r.score.confidence]}>{r.score.confidence}</Badge>},
							{key: 'coverage', label: 'Cover.', align: 'right', sort: (a, b) => a.score.coverage - b.score.coverage, render: (r) => <span className="mono">{fmtPct(r.score.coverage)}</span>},
							{key: 'magnitude', label: 'Magnitude', align: 'right', sort: (a, b) => (a.magnitude?.amount ?? 0) - (b.magnitude?.amount ?? 0), render: (r) => <span className="mono radar-nowrap" title={r.magnitude?.note}>{r.magnitude?.display ?? '—'}</span>},
							{key: 'status', label: 'Status', sort: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status), render: (r) => <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>},
							{key: 'sources', label: 'Src', align: 'right', sort: (a, b) => a.sources.length - b.sources.length, render: (r) => <span className="mono" title={r.sources.map((s) => `${s.type}: ${s.title}`).join('\n')}>{r.sources.length}</span>},
							{key: 'views', label: 'Views/mo', align: 'right', sort: (a, b) => (a.signals.wikipediaPageviews?.monthlyAvg ?? -1) - (b.signals.wikipediaPageviews?.monthlyAvg ?? -1), render: (r) => <span className="mono">{fmtNum(r.signals.wikipediaPageviews?.monthlyAvg)}</span>},
							{key: 'press', label: 'Archive', align: 'right', sort: (a, b) => (a.signals.newspaperHits?.count ?? -1) - (b.signals.newspaperHits?.count ?? -1), render: (r) => <span className="mono" title={r.signals.newspaperHits?.archive}>{fmtNum(r.signals.newspaperHits?.count)}</span>},
							{key: 'saturation', label: 'Saturation', sort: (a, b) => (a.signals.saturation?.value ?? -1) - (b.signals.saturation?.value ?? -1), render: (r) => <Saturation s={r.signals.saturation} />},
						]}
					/>
				</div>
			) : (
				<Empty>No candidates match. Run a discovery or add one manually (Discover tab).</Empty>
			)}
		</Card>
	);
};

/* ================================================================ detail */

const StoryDetail: React.FC<{id: string; meta: StoriesPayload; onChanged: () => void}> = ({id, meta, onChanged}) => {
	const toast = useToast();
	const {data: s, error, reload: reloadOne} = useApi<Story>(`/api/stories/${encodeURIComponent(id)}`, [id]);
	const [busy, setBusy] = useState(false);
	const [episodeId, setEpisodeId] = useState('');
	const reload = () => {
		reloadOne();
		onChanged();
	};
	const call = async (method: string, url: string, body?: unknown, ok?: string) => {
		setBusy(true);
		try {
			const r = await api(method, url, body);
			if (ok) toast({msg: ok});
			reload();
			return r;
		} catch (e) {
			errToast(toast)(e);
			return null;
		} finally {
			setBusy(false);
		}
	};
	if (error) return <Empty>Could not load story “{id}”: {error}</Empty>;
	if (!s) return <Empty>Loading…</Empty>;
	const base = `/api/stories/${encodeURIComponent(s.id)}`;
	const epDefault = episodeId || slug(s.subject || s.title);
	const canProduce = !s.episodeId && !['rejected', 'archived', 'produced', 'in-production'].includes(s.status);

	return (
		<>
			<PageHead
				kicker={`Story Radar · ${s.category}${s.year ? ` · ${s.year}` : ''}`}
				title={s.title}
				sub={s.subject !== s.title ? s.subject : undefined}
				actions={
					<>
						<button className="btn" onClick={() => go('#/radar')}>
							← All candidates
						</button>
						<Badge tone={STATUS_TONE[s.status]}>{s.status}</Badge>
					</>
				}
			/>
			<div className="radar-actions card">
				<div className="row">
					{(['shortlisted', 'approved', 'rejected', 'archived', 'candidate'] as const).map((st) => (
						<button key={st} className={`btn ${st === 'approved' ? 'primary' : ''} ${st === 'rejected' ? 'radar-danger' : ''}`} disabled={busy || s.status === st || ['in-production', 'produced'].includes(s.status)} onClick={() => call('POST', `${base}/status`, {status: st}, `Marked ${st}.`)}>
							{st === 'candidate' ? 'Reset' : st === 'shortlisted' ? 'Shortlist' : st === 'approved' ? 'Approve' : st === 'rejected' ? 'Reject' : 'Archive'}
						</button>
					))}
					<span className="radar-sep" />
					<button className="btn" disabled={busy} onClick={() => call('POST', `${base}/refresh`, undefined, 'Signals re-measured.')} title="Page views, newspaper archive hits and (with a key) saturation">
						Refresh signals
					</button>
					<button
						className="btn"
						disabled={busy}
						onClick={async () => {
							const r = await call('POST', `${base}/enrich`, {ai: meta.status.ai.available});
							if (r) toast({msg: r.message ?? 'Done.', details: [...(r.fields?.length ? [`Filled: ${r.fields.join(', ')}`] : []), ...(r.dropped ?? [])]});
						}}
						title={meta.status.ai.available ? `Ask ${meta.status.ai.model} to fill hook/twist/ending from the quoted material only` : 'Writes a brief for any assistant (AI provider not available)'}
					>
						{meta.status.ai.available ? 'Enrich with AI' : 'Write enrichment brief'}
					</button>
				</div>
				{s.episodeId ? (
					<div className="radar-produce">
						Linked episode:{' '}
						<a className="k-link" href={`#/episode/${s.episodeId}/overview`}>
							{s.episodeId}
						</a>
					</div>
				) : (
					<div className="radar-produce">
						<span className="radar-label">Create episode</span>
						<input className="text mono" value={epDefault} onChange={(e) => setEpisodeId(e.target.value)} disabled={!canProduce || busy} />
						<button
							className="btn primary"
							disabled={!canProduce || busy}
							onClick={async () => {
								const r = await call('POST', `${base}/produce`, {episodeId: epDefault}, `Episode ${epDefault} created. Research every fact before writing scenes.`);
								if (r) go(`#/episode/${epDefault}/overview`);
							}}
							title={s.status !== 'approved' ? 'Approve the story first (recommended)' : undefined}
						>
							Create episode
						</button>
						{s.status !== 'approved' && canProduce ? <span className="muted radar-small">Not approved yet</span> : null}
					</div>
				)}
			</div>

			<div className="radar-detail">
				<div>
					<Card kicker="Opportunity" title={<span>Score {fmtNum(s.score.overall, 1)} <span className="muted radar-small">/ 100</span></span>} actions={<><Badge tone={CONF_TONE[s.score.confidence]}>{s.score.confidence} confidence</Badge><Badge>{fmtPct(s.score.coverage)} coverage</Badge></>}>
						<Note />
						<ScoreBar value={s.score.overall} label="Overall" hint={`${fmtPct(s.score.coverage)} of weight assessed`} />
						<ScoreBar value={s.score.coverage} max={1} label="Coverage" />
						<div className="radar-criteria">
							{s.score.criteria.map((c) => (
								<CriterionRow key={c.criterion} c={c} a={s.assessments[c.criterion] as CriterionAssessment | undefined} meta={meta.criteria.find((m) => m.id === c.criterion)} onSave={(body) => call('POST', `${base}/assess`, {criterion: c.criterion, ...body}, body.clear ? 'Assessment cleared.' : 'Editor score saved.')} busy={busy} />
							))}
						</div>
					</Card>
				</div>
				<div>
					<Card kicker="Why / why not" title="Explanation">
						<ExplainList title="Strengths" items={s.score.reasons} />
						<ExplainList title="Weaknesses" items={s.score.weaknesses} danger />
						<ExplainList title="Next steps" items={s.score.suggestions} />
					</Card>
					<Card kicker="Material" title="Summary (discovery, unverified)">
						<blockquote className="radar-quote">{s.summary || <span className="muted">No summary.</span>}</blockquote>
						{s.magnitude?.display ? (
							<KV items={[['Stated figure', <span className="mono">{s.magnitude.display}</span>], ['Basis', s.magnitude.basis], ['Note', s.magnitude.note ?? '—']]} />
						) : null}
					</Card>
					<StoryFields s={s} onSave={(patch) => call('PATCH', base, patch, 'Saved.')} busy={busy} />
					<Card kicker="Measured signals" title="Signals">
						<KV
							items={[
								['Wikipedia views', s.signals.wikipediaPageviews ? <span className="mono">{fmtNum(s.signals.wikipediaPageviews.monthlyAvg)}/month · {s.signals.wikipediaPageviews.months} mo · {fmtDate(s.signals.wikipediaPageviews.at)}</span> : <span className="muted">not measured</span>],
								['Newspaper archive', s.signals.newspaperHits ? <span className="mono" title={s.signals.newspaperHits.archive}>{fmtNum(s.signals.newspaperHits.count)} pages for {s.signals.newspaperHits.query}</span> : <span className="muted">not measured</span>],
								['Saturation', s.signals.saturation?.status === 'measured' ? <span className="mono" title={s.signals.saturation.method}>~{fmtNum(s.signals.saturation.value)} recent Shorts (approximate)</span> : <span className="radar-unknown">unknown — {s.signals.saturation?.notes ?? 'needs a YouTube API key; never estimated'}</span>],
								['Discovered', `${s.discovery.source}${s.discovery.query ? ` · ${s.discovery.query}` : ''} · ${fmtDate(s.discovery.at)}`],
							]}
						/>
					</Card>
					<Card kicker="Documentation" title={`Sources (${s.sources.length})`}>
						{s.sources.length ? (
							<ul className="radar-sources">
								{s.sources.map((src, i) => (
									<li key={i}>
										<Badge tone={src.type === 'reference' ? 'muted' : ['primary', 'official', 'court', 'regulator'].includes(src.type) ? 'ok' : 'gold'}>{src.type}</Badge> <Badge tone={src.reliability === 'high' ? 'ok' : src.reliability === 'low' ? 'warn' : 'muted'}>{src.reliability}</Badge>{' '}
										{src.url ? (
											<a className="k-link" href={src.url} target="_blank" rel="noreferrer">
												{src.title}
											</a>
										) : (
											src.title
										)}
										{src.note ? <div className="muted radar-small">{src.note}</div> : null}
									</li>
								))}
							</ul>
						) : (
							<Empty>No sources yet — find a primary source before approving.</Empty>
						)}
						{s.visualMaterial.length ? <div className="radar-small muted">Visual material to look for: {s.visualMaterial.join(' · ')}</div> : null}
					</Card>
					{s.notes ? (
						<Card kicker="Log" title="Notes">
							<pre className="radar-notes">{s.notes}</pre>
						</Card>
					) : null}
				</div>
			</div>
		</>
	);
};

const ExplainList: React.FC<{title: string; items: string[]; danger?: boolean}> = ({title, items, danger}) =>
	items.length ? (
		<div className="radar-explain">
			<div className="radar-label">{title}</div>
			<ul className={danger ? 'radar-weak' : undefined}>
				{items.map((x, i) => (
					<li key={i}>{x}</li>
				))}
			</ul>
		</div>
	) : null;

type ScoreRow = OpportunityScore['criteria'][number];

const CriterionRow: React.FC<{c: ScoreRow; a?: CriterionAssessment; meta?: CriterionMeta; busy: boolean; onSave: (b: {score?: number; rationale?: string; clear?: boolean; confidence?: string}) => Promise<unknown>}> = ({c, a, meta, busy, onSave}) => {
	const [edit, setEdit] = useState(false);
	const [score, setScore] = useState<string>(a ? String(a.score) : '3');
	const [rationale, setRationale] = useState('');
	const [conf, setConf] = useState('medium');
	return (
		<div className={`radar-crit ${c.score === null ? 'radar-crit-empty' : ''}`}>
			<div className="radar-crit-head">
				<span className="radar-crit-label" title={meta?.question}>
					{meta?.label ?? c.criterion}
				</span>
				<span className="mono radar-small muted" title="weight">
					×{c.weight}
				</span>
				<ScoreBar value={c.score} max={5} compact />
				{c.source ? <Badge tone={SRC_TONE[c.source]}>{c.source}</Badge> : <Badge>{c.criterion === 'saturation' ? 'not measured' : 'unassessed'}</Badge>}
				{c.confidence ? <Badge tone={CONF_TONE[c.confidence]}>{c.confidence}</Badge> : null}
				<button className="btn radar-mini" onClick={() => setEdit((e) => !e)} disabled={busy}>
					{edit ? 'Close' : 'Score'}
				</button>
			</div>
			<div className="radar-crit-why">{c.rationale}</div>
			{a?.evidence?.length ? (
				<details className="radar-evidence">
					<summary>Evidence ({a.evidence.length})</summary>
					<ul>
						{a.evidence.map((e, i) => (
							<li key={i}>{e}</li>
						))}
					</ul>
				</details>
			) : null}
			{edit ? (
				<div className="radar-crit-edit">
					<input className="text mono" type="number" min={0} max={5} step={0.5} value={score} onChange={(e) => setScore(e.target.value)} />
					<select className="text" value={conf} onChange={(e) => setConf(e.target.value)}>
						<option value="low">low</option>
						<option value="medium">medium</option>
						<option value="high">high</option>
					</select>
					<input className="text radar-grow" placeholder={meta?.question ?? 'Rationale (required)'} value={rationale} onChange={(e) => setRationale(e.target.value)} />
					<button
						className="btn primary"
						disabled={busy || !rationale.trim()}
						onClick={async () => {
							await onSave({score: Number(score), rationale, confidence: conf});
							setEdit(false);
							setRationale('');
						}}
					>
						Save as editor
					</button>
					{a ? (
						<button className="btn" disabled={busy} onClick={() => onSave({clear: true}).then(() => setEdit(false))} title="Remove this assessment; the auto heuristic returns where one exists">
							Clear
						</button>
					) : null}
				</div>
			) : null}
		</div>
	);
};

const FIELDS: Array<{key: 'potentialHook' | 'coreTwist' | 'centralConflict' | 'stakes' | 'potentialEnding' | 'humanSignificance'; label: string; hint: string}> = [
	{key: 'potentialHook', label: 'Potential hook', hint: 'One factual line (≤ 16 words) supported by the sources.'},
	{key: 'centralConflict', label: 'Central conflict', hint: 'Who against whom/what.'},
	{key: 'coreTwist', label: 'Core twist', hint: 'The documented reveal or reversal.'},
	{key: 'stakes', label: 'Stakes', hint: 'Who stood to lose what.'},
	{key: 'potentialEnding', label: 'Potential ending', hint: 'Closing line or loop-back idea.'},
	{key: 'humanSignificance', label: 'Why it matters', hint: 'Human significance, no new facts.'},
];

const StoryFields: React.FC<{s: Story; busy: boolean; onSave: (patch: Record<string, string>) => Promise<unknown>}> = ({s, busy, onSave}) => {
	const [draft, setDraft] = useState<Record<string, string>>({});
	const dirty = Object.keys(draft).length > 0;
	return (
		<Card
			kicker="Editorial judgement"
			title="Hook · twist · ending"
			actions={
				<button
					className="btn primary"
					disabled={!dirty || busy}
					onClick={async () => {
						await onSave(draft);
						setDraft({});
					}}
				>
					Save fields
				</button>
			}
		>
			<div className="muted radar-small">Filled only by an editor or AI from the sources — never invent facts. Empty fields stay empty until someone writes them.</div>
			{FIELDS.map((f) => (
				<label key={f.key} className="radar-field">
					<span className="radar-label">{f.label}</span>
					<textarea className="text" rows={2} placeholder={f.hint} value={draft[f.key] ?? s[f.key] ?? ''} onChange={(e) => setDraft((d) => ({...d, [f.key]: e.target.value}))} />
				</label>
			))}
		</Card>
	);
};

/* ================================================================ compare */

const CompareView: React.FC<{ids: string[]; stories: Story[]; criteria: CriterionMeta[]; onPick: (id: string) => void}> = ({ids, stories, criteria, onPick}) => {
	const {data, error, loading} = useApi<{stories: Story[]; comparisons: CandidateComparison[]}>(ids.length >= 2 ? `/api/stories-compare?ids=${ids.map(encodeURIComponent).join(',')}` : null, [ids.join(',')]);
	if (ids.length < 2)
		return (
			<Card kicker="Side by side" title="Compare candidates">
				<Empty>Tick 2 or 3 candidates in the Candidates table to compare them.</Empty>
			</Card>
		);
	if (error) return <Empty>{error}</Empty>;
	if (!data) return <Empty>{loading ? 'Comparing…' : ''}</Empty>;
	const crits = data.stories[0].score.criteria.map((c) => c.criterion);
	const best = (k: OpportunityCriterion) => Math.max(...data.stories.map((s) => (s.assessments[k] as CriterionAssessment | undefined)?.score ?? -1));
	return (
		<Card kicker="Side by side" title="Compare candidates" actions={<span className="muted radar-small">Δ = vs the first column</span>}>
			<Note />
			<table className="t radar-compare">
				<thead>
					<tr>
						<th>Criterion</th>
						{data.stories.map((s) => (
							<th key={s.id}>
								<a className="k-link" href={`#/radar/${encodeURIComponent(s.id)}`}>
									{s.title}
								</a>{' '}
								<button className="btn radar-mini" onClick={() => onPick(s.id)} title="Remove from comparison">
									×
								</button>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					<tr className="radar-compare-total">
						<td>Overall</td>
						{data.stories.map((s) => (
							<td key={s.id}>
								<ScoreBar value={s.score.overall} compact />
								<span className="muted radar-small">
									{s.score.confidence} · {fmtPct(s.score.coverage)} coverage
								</span>
							</td>
						))}
					</tr>
					{crits.map((k) => {
						const top = best(k);
						return (
							<tr key={k}>
								<td>
									<span className="radar-crit-label" title={criteria.find((c) => c.id === k)?.question}>{criteria.find((c) => c.id === k)?.label ?? k}</span>
									<span className="muted mono radar-small"> ×{data.stories[0].score.criteria.find((c) => c.criterion === k)?.weight}</span>
								</td>
								{data.stories.map((s, i) => {
									const a = s.assessments[k] as CriterionAssessment | undefined;
									const d = i > 0 ? data.comparisons[i - 1].criteria.find((c) => c.criterion === k)?.delta : null;
									return (
										<td key={s.id} className={a && a.score === top && top >= 0 ? 'radar-best' : undefined}>
											<span className="mono">{a ? a.score.toFixed(1) : '—'}</span> {a ? <Badge tone={SRC_TONE[a.source]}>{a.source}</Badge> : null}
											{d != null && d !== 0 ? <span className={`mono radar-delta ${d < 0 ? 'neg' : 'pos'}`}> {d > 0 ? '+' : ''}{d}</span> : null}
										</td>
									);
								})}
							</tr>
						);
					})}
				</tbody>
			</table>
			{data.comparisons.map((c, i) => (
				<div key={i} className="radar-explain">
					<div className="radar-label">
						{c.a.title} vs {c.b.title}
					</div>
					<ul>
						{c.summary.map((x, j) => (
							<li key={j}>{x}</li>
						))}
					</ul>
				</div>
			))}
			{ids.length < 3 ? <div className="muted radar-small">Add a third candidate from the table: {stories.length} available.</div> : null}
		</Card>
	);
};

/* ================================================================ weights */

const WeightsEditor: React.FC<{criteria: CriterionMeta[]; onSaved: () => void}> = ({criteria, onSaved}) => {
	const toast = useToast();
	const {data, reload} = useApi<WeightsPayload>('/api/scoring/weights');
	const [draft, setDraft] = useState<Record<string, number>>({});
	const [reason, setReason] = useState('');
	if (!data) return <Empty>Loading weights…</Empty>;
	const val = (k: string) => draft[k] ?? data.weights[k] ?? data.defaults[k];
	const total = criteria.reduce((s, c) => s + val(c.id), 0) || 1;
	const dirty = Object.keys(draft).some((k) => draft[k] !== data.weights[k]);
	const save = async (weights: Record<string, number>, why: string) => {
		try {
			await api('PUT', '/api/scoring/weights', {weights, reason: why});
			toast({msg: 'Weights saved. Every score is recomputed with them.'});
			setDraft({});
			setReason('');
			reload();
			onSaved();
		} catch (e) {
			errToast(toast)(e);
		}
	};
	return (
		<div className="radar-weights">
			<Card kicker="Scoring model" title="Criterion weights" actions={<button className="btn" onClick={() => setDraft({...data.defaults})}>Reset to defaults</button>}>
				<div className="muted radar-small">Relative weights (0–3). Magnitude is deliberately low by default so money never dominates. Changes are kept in the history with your reason.</div>
				{criteria.map((c) => (
					<div key={c.id} className="radar-wrow">
						<span className="radar-crit-label" title={c.question}>
							{c.label}
						</span>
						<input type="range" min={0} max={3} step={0.05} value={val(c.id)} onChange={(e) => setDraft((d) => ({...d, [c.id]: Number(e.target.value)}))} />
						<span className="mono">{val(c.id).toFixed(2)}</span>
						<span className="mono muted radar-small" title="share of total weight">
							{fmtPct(val(c.id) / total)}
						</span>
						<span className="mono muted radar-small" title="default">
							def {data.defaults[c.id]}
						</span>
					</div>
				))}
				<div className="radar-filters">
					<input className="text radar-grow" placeholder="Reason for the change (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
					<button className="btn primary" disabled={!dirty || !reason.trim()} onClick={() => save(Object.fromEntries(criteria.map((c) => [c.id, val(c.id)])), reason)}>
						Save weights
					</button>
				</div>
			</Card>
			<div>
				<Card kicker="Evidence from outcomes" title="Suggested weights">
					<div className={data.suggestion.status === 'ok' ? '' : 'muted'}>{data.suggestion.note}</div>
					{data.suggestion.status === 'ok' ? (
						<table className="t radar-compare">
							<thead>
								<tr>
									<th>Criterion</th>
									<th>r</th>
									<th>95% CI</th>
									<th>Current</th>
									<th>Suggested</th>
								</tr>
							</thead>
							<tbody>
								{data.suggestion.suggestions.map((x) => (
									<tr key={x.criterion}>
										<td>{x.criterion}</td>
										<td className="mono">{x.correlation ?? '—'}</td>
										<td className="mono">{x.ci ? `${x.ci[0]} … ${x.ci[1]}` : '—'}</td>
										<td className="mono">{x.current}</td>
										<td className={`mono ${x.suggested !== x.current ? 'radar-changed' : ''}`}>{x.suggested}</td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<div className="mono radar-small">n = {data.suggestion.n}</div>
					)}
					<div className="muted radar-small">Suggestions are never applied automatically.</div>
				</Card>
				<Card kicker="Audit trail" title="History">
					<div className="radar-small">
						Current since {fmtDate(data.updatedAt)} — {data.note ?? ''}
					</div>
					{data.history.length ? (
						<ul className="radar-history">
							{[...data.history].reverse().map((h, i) => (
								<li key={i}>
									<span className="mono">{fmtDate(h.at)}</span> — {h.reason}
									<div className="muted radar-small mono">{Object.entries(h.weights).map(([k, v]) => `${k} ${v}`).join(' · ')}</div>
								</li>
							))}
						</ul>
					) : (
						<Empty>No changes yet.</Empty>
					)}
				</Card>
			</div>
		</div>
	);
};

/* ================================================================ discovery */

const DiscoverPanel: React.FC<{data: StoriesPayload; onDone: () => void}> = ({data, onDone}) => {
	const toast = useToast();
	const {job, follow} = useJob(onDone);
	const [sources, setSources] = useState<string[]>(['wikipedia', 'newspapers']);
	const [limit, setLimit] = useState(40);
	const [add, setAdd] = useState({title: '', subject: '', category: 'financial-crime', year: '', summary: '', sourceUrl: '', sourceType: 'other'});
	const launch = async () => {
		try {
			const r = await api<{jobId: string}>('POST', '/api/stories/discover', {sources, limit});
			follow(r.jobId);
		} catch (e) {
			errToast(toast)(e);
		}
	};
	const create = async () => {
		try {
			const r = await api<Story>('POST', '/api/stories', {
				title: add.title,
				subject: add.subject || undefined,
				category: add.category,
				summary: add.summary || undefined,
				year: add.year ? Number(add.year) : undefined,
				sourceUrl: add.sourceUrl || undefined,
				sourceType: add.sourceType,
			});
			toast({msg: `Added ${r.title}.`});
			onDone();
			go(`#/radar/${encodeURIComponent(r.id)}`);
		} catch (e) {
			errToast(toast)(e);
		}
	};
	return (
		<div className="radar-weights">
			<div>
				<Card kicker="Public sources" title="Run discovery">
					<div className="muted radar-small">Polite requests (≤ 1 per second, descriptive User-Agent, no personal data). Wikipedia is a discovery source only; every fact must be verified in primary sources before production.</div>
					<ul className="radar-srcs">
						{data.status.sources.map((s) => (
							<li key={s.id}>
								<label>
									<input type="checkbox" disabled={!s.available} checked={sources.includes(s.id) && s.available} onChange={() => setSources((x) => (x.includes(s.id) ? x.filter((y) => y !== s.id) : [...x, s.id]))} /> <b>{s.id}</b> {s.available ? <Badge tone="ok">available</Badge> : <Badge tone="warn">unavailable</Badge>}
								</label>
								<div className="muted radar-small">{s.note}</div>
							</li>
						))}
					</ul>
					<div className="radar-filters">
						<span className="radar-label">Limit</span>
						<input className="text mono" type="number" min={1} max={200} value={limit} onChange={(e) => setLimit(Number(e.target.value) || 40)} />
						<button className="btn primary" disabled={!sources.length || job.status === 'running'} onClick={launch}>
							{job.status === 'running' ? 'Discovering…' : 'Start discovery'}
						</button>
					</div>
					<div className="muted radar-small">Without wikipedia/sec, the selected signal sources re-measure existing open candidates. Newspaper archive queries are slow (~30 s each).</div>
				</Card>
				<JobPanel job={job} />
			</div>
			<Card kicker="Manual" title="Add a candidate">
				<label className="radar-field">
					<span className="radar-label">Title</span>
					<input className="text" value={add.title} onChange={(e) => setAdd({...add, title: e.target.value})} />
				</label>
				<label className="radar-field">
					<span className="radar-label">Subject</span>
					<input className="text" value={add.subject} placeholder="defaults to the title" onChange={(e) => setAdd({...add, subject: e.target.value})} />
				</label>
				<div className="radar-filters">
					<select className="text" value={add.category} onChange={(e) => setAdd({...add, category: e.target.value})}>
						{data.categories.map((c) => (
							<option key={c} value={c}>
								{c}
							</option>
						))}
					</select>
					<input className="text mono" placeholder="Year" value={add.year} onChange={(e) => setAdd({...add, year: e.target.value.replace(/\D/g, '').slice(0, 4)})} />
				</div>
				<label className="radar-field">
					<span className="radar-label">Summary (facts you can source)</span>
					<textarea className="text" rows={3} value={add.summary} onChange={(e) => setAdd({...add, summary: e.target.value})} />
				</label>
				<div className="radar-filters">
					<input className="text radar-grow" placeholder="Source URL (optional)" value={add.sourceUrl} onChange={(e) => setAdd({...add, sourceUrl: e.target.value})} />
					<select className="text" value={add.sourceType} onChange={(e) => setAdd({...add, sourceType: e.target.value})}>
						{['primary', 'official', 'court', 'regulator', 'news', 'book', 'academic', 'reference', 'data', 'other'].map((t) => (
							<option key={t} value={t}>
								{t}
							</option>
						))}
					</select>
				</div>
				<button className="btn primary" disabled={!add.title.trim()} onClick={create}>
					Add candidate
				</button>
			</Card>
		</div>
	);
};
