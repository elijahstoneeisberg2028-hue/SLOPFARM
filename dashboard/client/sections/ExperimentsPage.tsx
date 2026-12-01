/**
 * Experiments — hypotheses with control/treatment episode groups, honest results (n, 90 % CI, method, confounds)
 * and an explicit decision. Results never claim more than the sample supports.
 */
import React, {useEffect, useState} from 'react';
import {METRIC_INFO, fmtMetric} from '../../../intel/insights';
import type {Experiment, ExperimentResult, ExperimentVariable, MetricKey} from '../../../intel/schema';
import {ApiError, Badge, BarRows, Card, Empty, KV, PageHead, api, fmtDate, useApi, useToast} from '../lib';

const VARIABLES: ExperimentVariable[] = ['hook-strategy', 'duration', 'subtitle-style', 'pacing', 'structure', 'title-strategy', 'ending', 'narration-speed', 'topic', 'other'];
const METRICS: MetricKey[] = ['viewedPct', 'avgPctViewed', 'avgViewDuration', 'swipedAwayPct', 'subscribersGained', 'shares', 'likes', 'comments', 'views', 'impressionsCtr'];
const STATUS_TONE: Record<string, 'ok' | 'warn' | 'gold' | 'muted'> = {planned: 'muted', running: 'gold', concluded: 'ok', abandoned: 'warn'};
const CONF_TONE: Record<string, 'ok' | 'warn' | 'muted'> = {high: 'ok', medium: 'muted', low: 'warn'};
/** Draft handed over by the Insights page ("Create experiment"). */
export const DRAFT_KEY = 'it.experiments.draft';

type Ep = {id: string; title: string};
const toastErr = (toast: ReturnType<typeof useToast>, e: unknown) => toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});

const readDraft = (): Record<string, any> | null => {
	try {
		const raw = localStorage.getItem(DRAFT_KEY);
		if (raw) localStorage.removeItem(DRAFT_KEY);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
};

const ArmPicker: React.FC<{episodes: Ep[]; value: string[]; other: string[]; onChange: (v: string[]) => void}> = ({episodes, value, other, onChange}) => (
	<div className="exp-arm-list">
		{episodes.map((e) => (
			<label key={e.id} className={`exp-arm-item ${other.includes(e.id) ? 'exp-dim' : ''}`}>
				<input type="checkbox" checked={value.includes(e.id)} disabled={other.includes(e.id)} onChange={(ev) => onChange(ev.target.checked ? [...value, e.id] : value.filter((x) => x !== e.id))} />
				<span>{e.title}</span>
				<span className="mono muted">{e.id}</span>
			</label>
		))}
		{!episodes.length ? <span className="muted">No episodes.</span> : null}
	</div>
);

const CreateForm: React.FC<{episodes: Ep[]; onCreated: (id: string) => void}> = ({episodes, onCreated}) => {
	const toast = useToast();
	const [f, setF] = useState({title: '', hypothesis: '', variable: 'hook-strategy' as ExperimentVariable, cLabel: 'control', cValue: '', tLabel: 'treatment', tValue: '', metrics: ['viewedPct', 'avgPctViewed'] as MetricKey[], notes: ''});
	const [ctl, setCtl] = useState<string[]>([]);
	const [trt, setTrt] = useState<string[]>([]);
	useEffect(() => {
		const d = readDraft();
		if (d) setF((x) => ({...x, title: d.title ?? x.title, hypothesis: d.hypothesis ?? x.hypothesis, variable: d.variable ?? x.variable, cValue: d.control ?? '', cLabel: d.control ?? x.cLabel, tValue: d.treatment ?? '', tLabel: d.treatment ?? x.tLabel, metrics: d.metric ? [d.metric] : x.metrics}));
	}, []);
	const set = (k: string, v: unknown) => setF({...f, [k]: v});
	const submit = async () => {
		try {
			const e = await api<Experiment>('POST', '/api/experiments', {
				title: f.title,
				hypothesis: f.hypothesis,
				variable: f.variable,
				control: {label: f.cLabel || 'control', value: f.cValue || f.cLabel || 'control', episodeIds: ctl},
				treatment: {label: f.tLabel || 'treatment', value: f.tValue || f.tLabel || 'treatment', episodeIds: trt},
				metrics: f.metrics,
				notes: f.notes || undefined,
			});
			toast({msg: `Experiment ${e.id} created`});
			onCreated(e.id);
		} catch (e) {
			toastErr(toast, e);
		}
	};
	return (
		<Card kicker="New" title="Design an experiment">
			<div className="exp-form">
				<label className="field exp-span">
					<span>Title</span>
					<input className="text" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Money-figure hooks vs mystery hooks" />
				</label>
				<label className="field exp-span">
					<span>Hypothesis</span>
					<textarea className="text" value={f.hypothesis} onChange={(e) => set('hypothesis', e.target.value)} placeholder="Opening on the documented money figure keeps more viewers past the first two seconds." />
				</label>
				<label className="field">
					<span>Variable (change only this)</span>
					<select className="text" value={f.variable} onChange={(e) => set('variable', e.target.value)}>
						{VARIABLES.map((v) => (
							<option key={v}>{v}</option>
						))}
					</select>
				</label>
				<div className="field">
					<span>Metrics (first = primary)</span>
					<div className="exp-metrics">
						{METRICS.map((m) => (
							<label key={m} className="exp-metric">
								<input type="checkbox" checked={f.metrics.includes(m)} onChange={(e) => set('metrics', e.target.checked ? [...f.metrics, m] : f.metrics.filter((x) => x !== m))} />
								{METRIC_INFO[m].label}
							</label>
						))}
					</div>
				</div>
				<div className="exp-arm">
					<div className="k-kicker">Control</div>
					<div className="row">
						<input className="text" value={f.cLabel} onChange={(e) => set('cLabel', e.target.value)} placeholder="label" />
						<input className="text" value={f.cValue} onChange={(e) => set('cValue', e.target.value)} placeholder="value (e.g. mystery)" />
					</div>
					<ArmPicker episodes={episodes} value={ctl} other={trt} onChange={setCtl} />
				</div>
				<div className="exp-arm">
					<div className="k-kicker">Treatment</div>
					<div className="row">
						<input className="text" value={f.tLabel} onChange={(e) => set('tLabel', e.target.value)} placeholder="label" />
						<input className="text" value={f.tValue} onChange={(e) => set('tValue', e.target.value)} placeholder="value (e.g. money)" />
					</div>
					<ArmPicker episodes={episodes} value={trt} other={ctl} onChange={setTrt} />
				</div>
			</div>
			<div className="row" style={{marginTop: 12}}>
				<button className="btn primary" disabled={!f.title.trim() || !f.hypothesis.trim() || !f.metrics.length} onClick={submit}>
					Create experiment
				</button>
				<span className="muted exp-note">Keep everything except the variable constant; differences elsewhere are reported as confounds.</span>
			</div>
		</Card>
	);
};

const ResultBlock: React.FC<{r: ExperimentResult}> = ({r}) => {
	const fmt = (v: number) => fmtMetric(r.metric, v);
	return (
		<div className="exp-result">
			<div className="exp-result-head">
				<h4>{METRIC_INFO[r.metric].label}</h4>
				<div className="row">
					<Badge tone={r.method === 'insufficient-data' ? 'warn' : 'muted'}>{r.method}</Badge>
					<Badge tone={CONF_TONE[r.confidence]}>{r.confidence} confidence</Badge>
				</div>
			</div>
			<BarRows
				format={fmt}
				rows={[
					{label: r.control.label, value: r.control.mean, ci: r.control.ci, n: r.control.n, tone: 'muted'},
					{label: r.treatment.label, value: r.treatment.mean, ci: r.treatment.ci, n: r.treatment.n, tone: 'gold'},
				]}
			/>
			<div className="exp-diff mono">
				Δ {r.difference == null ? '—' : fmt(r.difference)} {r.ci ? `· 90 % CI ${fmt(r.ci[0])} to ${fmt(r.ci[1])}` : ''}
			</div>
			<p className="exp-summary">{r.summary}</p>
			{r.confounds.length ? (
				<ul className="exp-confounds">
					{r.confounds.map((c) => (
						<li key={c}>{c}</li>
					))}
				</ul>
			) : null}
		</div>
	);
};

const Detail: React.FC<{id: string; onChange: () => void}> = ({id, onChange}) => {
	const toast = useToast();
	const {data, error, reload} = useApi<{experiment: Experiment; results: ExperimentResult[]}>(`/api/experiments/${id}/results`, [id]);
	const [c, setC] = useState({decision: 'inconclusive', interpretation: '', nextAction: ''});
	if (error) return <Empty>{error}</Empty>;
	if (!data) return <Empty>Loading…</Empty>;
	const e = data.experiment;
	const patch = async (body: Record<string, unknown>) => {
		try {
			await api('PATCH', `/api/experiments/${id}`, body);
			reload();
			onChange();
		} catch (err) {
			toastErr(toast, err);
		}
	};
	const conclude = async () => {
		try {
			await api('POST', `/api/experiments/${id}/conclude`, c);
			toast({msg: 'Experiment concluded'});
			reload();
			onChange();
		} catch (err) {
			toastErr(toast, err);
		}
	};
	return (
		<Card
			kicker={`${e.variable} · ${e.id}`}
			title={e.title}
			actions={
				<>
					<Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
					{e.status === 'planned' ? <button className="btn" onClick={() => patch({status: 'running'})}>Start</button> : null}
					{e.status === 'planned' || e.status === 'running' ? <button className="btn" onClick={() => patch({status: 'abandoned'})}>Abandon</button> : null}
					{e.status === 'concluded' && e.decision === 'extend' ? <button className="btn" onClick={() => patch({status: 'running'})}>Re-open</button> : null}
				</>
			}
		>
			<p className="exp-hyp">{e.hypothesis}</p>
			<KV
				items={[
					['Control', `${e.control.label} = ${e.control.value} · ${e.control.episodeIds.length} episode(s)`],
					['Treatment', `${e.treatment.label} = ${e.treatment.value} · ${e.treatment.episodeIds.length} episode(s)`],
					['Created', fmtDate(e.createdAt)],
					...(e.decision ? ([['Decision', <Badge tone="gold">{e.decision}</Badge>]] as Array<[React.ReactNode, React.ReactNode]>) : []),
					...(e.interpretation ? ([['Interpretation', e.interpretation]] as Array<[React.ReactNode, React.ReactNode]>) : []),
					...(e.nextAction ? ([['Next', e.nextAction]] as Array<[React.ReactNode, React.ReactNode]>) : []),
				]}
			/>
			<div className="exp-results">
				{data.results.map((r) => (
					<ResultBlock key={r.metric} r={r} />
				))}
			</div>
			{e.status === 'running' ? (
				<div className="exp-conclude">
					<div className="k-kicker">Conclude</div>
					<div className="exp-form">
						<label className="field">
							<span>Decision</span>
							<select className="text" value={c.decision} onChange={(ev) => setC({...c, decision: ev.target.value})}>
								{['adopt', 'reject', 'inconclusive', 'extend'].map((d) => (
									<option key={d}>{d}</option>
								))}
							</select>
						</label>
						<label className="field">
							<span>Next action</span>
							<input className="text" value={c.nextAction} onChange={(ev) => setC({...c, nextAction: ev.target.value})} />
						</label>
						<label className="field exp-span">
							<span>Interpretation</span>
							<textarea className="text" value={c.interpretation} onChange={(ev) => setC({...c, interpretation: ev.target.value})} />
						</label>
					</div>
					<button className="btn primary" onClick={conclude}>
						Record decision
					</button>
				</div>
			) : null}
		</Card>
	);
};

export const ExperimentsPage: React.FC = () => {
	const {data, error, reload} = useApi<{experiments: Experiment[]}>('/api/experiments');
	const {data: eps} = useApi<Ep[]>('/api/episodes');
	const [sel, setSel] = useState<string | null>(null);
	const [creating, setCreating] = useState(false);
	useEffect(() => {
		try {
			if (localStorage.getItem(DRAFT_KEY)) setCreating(true);
		} catch {
			/* storage unavailable */
		}
	}, []);
	const list = data?.experiments ?? [];
	return (
		<>
			<PageHead
				kicker="Channel"
				title="Experiments"
				sub="Change one production variable between two groups of episodes and compare. Small groups give wide intervals; differences in other variables are reported as confounds."
				actions={
					<button className="btn primary" onClick={() => setCreating(!creating)}>
						{creating ? 'Close form' : 'New experiment'}
					</button>
				}
			/>
			<div className="grid exp-layout" style={{marginTop: 20}}>
				<Card kicker="Register" title="Experiments">
					{error ? <Empty>{error}</Empty> : null}
					{!list.length && !error ? <Empty>No experiments yet. Insights suggests where the evidence is weakest.</Empty> : null}
					<div className="exp-list">
						{list.map((e) => (
							<button key={e.id} className={`exp-item ${sel === e.id ? 'active' : ''}`} onClick={() => setSel(e.id)}>
								<span className="exp-item-title">{e.title}</span>
								<span className="row">
									<Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
									<span className="mono muted">
										{e.control.episodeIds.length} vs {e.treatment.episodeIds.length}
									</span>
									<span className="muted exp-var">{e.variable}</span>
								</span>
							</button>
						))}
					</div>
				</Card>
				<div className="grid">
					{creating ? (
						<CreateForm
							episodes={eps ?? []}
							onCreated={(id) => {
								setCreating(false);
								setSel(id);
								reload();
							}}
						/>
					) : null}
					{sel ? <Detail id={sel} onChange={reload} /> : !creating ? <Card><Empty>Select an experiment to see its results.</Empty></Card> : null}
				</div>
			</div>
		</>
	);
};
