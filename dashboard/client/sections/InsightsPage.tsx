/**
 * Insights — what the channel's own data says about production choices. Every statement shows its sample size,
 * its 90 % interval and a confidence badge; groups under 3 episodes and correlations under 8 are withheld.
 */
import React, {useState} from 'react';
import {FEATURE_LABEL, INSIGHT_METRICS, METRIC_INFO, MIN_CORRELATION_N, MIN_GROUP_N, fmtMetric, type RecommendedExperiment} from '../../../intel/insights';
import type {Insight, MetricKey} from '../../../intel/schema';
import {Badge, BarRows, Card, Empty, KV, PageHead, Sparkline, SubTabs, go, useApi} from '../lib';
import {DRAFT_KEY} from './ExperimentsPage';

type Report = {
	insights: Insight[];
	sample: {videos: number; linked: number; withMetrics: number; episodes: number};
	generatedAt: string;
	recommendations: RecommendedExperiment[];
	suppressed: Array<{feature: string; metric: MetricKey; label: string; n: number}>;
};

const CONF_TONE: Record<string, 'ok' | 'warn' | 'muted'> = {high: 'ok', medium: 'muted', low: 'warn'};

const InsightCard: React.FC<{i: Insight}> = ({i}) => {
	const [open, setOpen] = useState(false);
	return (
		<article className={`ins-item ins-${i.confidence}`}>
			<div className="ins-meta row">
				<Badge tone={CONF_TONE[i.confidence]}>{i.confidence} confidence</Badge>
				<Badge>{i.kind}</Badge>
				<span className="mono ins-n">n = {i.n}</span>
				{i.feature ? <span className="ins-feature">{FEATURE_LABEL[i.feature] ?? i.feature}</span> : null}
			</div>
			<p className="ins-statement">{i.statement}</p>
			{i.kind === 'group-comparison' && i.groups.length ? <BarRows format={(v) => fmtMetric(i.metric, v)} rows={i.groups.map((g, k) => ({label: g.label, value: g.mean, ci: g.ci, n: g.n, tone: k === 0 ? 'gold' : 'muted'}))} /> : null}
			{i.kind === 'trend' && i.groups[0] ? (
				<div className="row ins-trend">
					<Sparkline values={i.groups[0].values} width={260} height={40} />
					<span className="muted mono">oldest → newest</span>
				</div>
			) : null}
			{i.recommendation ? <div className="ins-rec">{i.recommendation}</div> : null}
			<button className="k-link ins-toggle" onClick={() => setOpen(!open)}>
				{open ? 'hide caveats' : `caveats (${i.caveats.length})`}
			</button>
			{open ? (
				<ul className="ins-caveats">
					{i.caveats.map((c) => (
						<li key={c}>{c}</li>
					))}
				</ul>
			) : null}
		</article>
	);
};

const proposeExperiment = (r: RecommendedExperiment) => {
	try {
		localStorage.setItem(
			DRAFT_KEY,
			JSON.stringify({
				title: `${FEATURE_LABEL[r.feature] ?? r.feature}: ${r.control} vs ${r.treatment}`,
				hypothesis: `Changing ${FEATURE_LABEL[r.feature] ?? r.feature} from "${r.control}" to "${r.treatment}" changes ${METRIC_INFO[r.metric].label}.`,
				variable: r.variable,
				control: r.control,
				treatment: r.treatment,
				metric: r.metric,
			}),
		);
	} catch {
		/* storage unavailable: open the empty form */
	}
	go('#/experiments');
};

export const InsightsPage: React.FC = () => {
	const {data, error, loading} = useApi<Report>('/api/insights');
	const [metric, setMetric] = useState<string>('all');
	if (error) return <Empty>{error}</Empty>;
	if (!data) return <Empty>{loading ? 'Computing…' : 'No data.'}</Empty>;
	const list = data.insights.filter((i) => metric === 'all' || i.metric === metric);
	const groups = list.filter((i) => i.kind === 'group-comparison');
	const corr = list.filter((i) => i.kind === 'correlation');
	const trends = list.filter((i) => i.kind === 'trend');
	const head = (
		<PageHead
			kicker="Channel"
			title="Insights"
			sub={`Based on ${data.sample.episodes} episode(s) with linked videos and metrics (${data.sample.videos} videos imported, ${data.sample.linked} linked). Correlation is not causation — use experiments to test a choice.`}
		/>
	);
	if (!data.sample.episodes) {
		return (
			<>
				{head}
				<div className="grid" style={{marginTop: 20}}>
					<Card kicker="No evidence yet" title="Nothing to learn from — yet">
						<Empty>
							Insights need published videos with metrics, linked to the episodes they came from. Import a YouTube Studio export on Performance, link each video to its episode, and keep each
							episode's production features current. Group comparisons appear at {MIN_GROUP_N}+ episodes per group, correlations at {MIN_CORRELATION_N}+ episodes.
						</Empty>
						<div className="row">
							<button className="btn primary" onClick={() => go('#/performance')}>
								Go to Performance
							</button>
						</div>
					</Card>
				</div>
			</>
		);
	}
	return (
		<>
			{head}
			<div style={{marginTop: 16}}>
				<SubTabs active={metric} onChange={setMetric} tabs={[{id: 'all', label: 'All metrics', badge: data.insights.length}, ...INSIGHT_METRICS.map((m) => ({id: m, label: METRIC_INFO[m].label, badge: data.insights.filter((i) => i.metric === m).length}))]} />
			</div>
			<div className="grid ins-layout" style={{marginTop: 16}}>
				<div className="grid">
					<Card kicker="Comparisons" title="Production choices vs performance">
						{groups.length ? groups.map((i) => <InsightCard key={i.id} i={i} />) : <Empty>No feature has two or more groups of at least {MIN_GROUP_N} episodes yet.</Empty>}
					</Card>
					<Card kicker="Over time" title="Trend by publication date">
						{trends.length ? trends.map((i) => <InsightCard key={i.id} i={i} />) : <Empty>Needs at least 3 dated videos.</Empty>}
					</Card>
				</div>
				<div className="grid">
					<Card kicker="Sample" title="Evidence base">
						<KV
							items={[
								['Episodes analysed', data.sample.episodes],
								['Videos imported', data.sample.videos],
								['Linked videos', data.sample.linked],
								['With metrics', data.sample.withMetrics],
								['Insights', data.insights.length],
								['Low confidence', data.insights.filter((i) => i.confidence === 'low').length],
							]}
						/>
					</Card>
					<Card kicker="Numeric features" title="Correlations">
						{corr.length ? (
							<table className="t ins-corr">
								<thead>
									<tr>
										<th>Feature</th>
										<th>Metric</th>
										<th className="r">ρ</th>
										<th className="r">n</th>
										<th>Conf.</th>
									</tr>
								</thead>
								<tbody>
									{corr.map((i) => (
										<tr key={i.id} title={i.statement}>
											<td>{FEATURE_LABEL[i.feature ?? ''] ?? i.feature}</td>
											<td className="muted">{METRIC_INFO[i.metric].label}</td>
											<td className={`mono r ${(i.effect ?? 0) < 0 ? 'ins-neg' : ''}`}>{i.effect?.toFixed(2) ?? '—'}</td>
											<td className="mono r">{i.n}</td>
											<td>
												<Badge tone={CONF_TONE[i.confidence]}>{i.confidence}</Badge>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						) : (
							<Empty>Correlations are withheld below {MIN_CORRELATION_N} episodes.</Empty>
						)}
					</Card>
					<Card kicker="Next tests" title="Recommended experiments">
						{data.recommendations.length ? (
							<div className="ins-recs">
								{data.recommendations.map((r) => (
									<div key={r.variable} className="ins-recitem">
										<div className="row">
											<Badge tone="gold">{r.variable}</Badge>
											<span className="mono">
												{r.control} vs {r.treatment}
											</span>
										</div>
										<p className="muted">{r.reason}</p>
										<button className="btn" onClick={() => proposeExperiment(r)}>
											Create experiment
										</button>
									</div>
								))}
							</div>
						) : (
							<Empty>No controllable variable lacks evidence.</Empty>
						)}
					</Card>
					{data.suppressed.length ? (
						<Card kicker="Withheld" title={`Groups under ${MIN_GROUP_N} episodes`}>
							<ul className="ins-supp">
								{[...new Map(data.suppressed.map((s) => [`${s.feature}:${s.label}`, s])).values()].map((s) => (
									<li key={`${s.feature}:${s.label}`}>
										<span>{FEATURE_LABEL[s.feature] ?? s.feature}</span> <span className="mono">"{s.label}"</span> <span className="muted mono">n = {s.n}</span>
									</li>
								))}
							</ul>
						</Card>
					) : null}
				</div>
			</div>
		</>
	);
};
