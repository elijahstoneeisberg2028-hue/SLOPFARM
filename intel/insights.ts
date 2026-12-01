/**
 * Insights — relate episode production features to video performance, honestly.
 * Isomorphic and pure: callers (pipeline/intel/insights.ts) join video records with features.
 *
 * Rules enforced here:
 *  - every statement names its sample size and its 90 % uncertainty interval;
 *  - categorical groups with n < 3 are never reported (they are listed as suppressed);
 *  - correlations are computed only with n ≥ 8 paired observations;
 *  - confidence is "low" whenever n < 10 or the compared intervals overlap;
 *  - every insight carries the correlation-is-not-causation caveat.
 */
import type {EpisodeFeatures, ExperimentVariable, GroupStat, Insight, MetricKey, MetricSnapshot} from './schema';
import {bootstrapCorrelationCI, bootstrapDiffCI, bootstrapMeanCI, finite, mean, overlaps, pearson, quantile, round, seedFrom, shrinkGroups, spearman} from './stats';

/** Minimum episodes in a categorical group before it is reported. */
export const MIN_GROUP_N = 3;
/** Minimum paired observations before a correlation is reported. */
export const MIN_CORRELATION_N = 8;
/** Below this total sample, confidence is always low. */
export const LOW_CONFIDENCE_N = 10;

export const CAUSATION_CAVEAT = 'Correlation is not causation: these episodes differ in story, timing and many other ways at once. Only a controlled experiment can show that this choice causes the difference.';

/** Metrics counted per 1 000 views so episodes of different reach are comparable. */
export const PER_1000: ReadonlySet<MetricKey> = new Set<MetricKey>(['likes', 'comments', 'shares', 'subscribersGained', 'subscribersLost']);

/** Metric metadata for statements and the dashboard. */
export const METRIC_INFO: Record<MetricKey, {label: string; unit: 'pct' | 'sec' | 'count' | 'per1000' | 'hours'}> = {
	views: {label: 'views', unit: 'count'},
	engagedViews: {label: 'engaged views', unit: 'count'},
	viewedPct: {label: 'viewed (stayed to watch) %', unit: 'pct'},
	swipedAwayPct: {label: 'swiped away %', unit: 'pct'},
	avgViewDuration: {label: 'average view duration', unit: 'sec'},
	avgPctViewed: {label: 'average percentage viewed', unit: 'pct'},
	likes: {label: 'likes per 1 000 views', unit: 'per1000'},
	comments: {label: 'comments per 1 000 views', unit: 'per1000'},
	shares: {label: 'shares per 1 000 views', unit: 'per1000'},
	subscribersGained: {label: 'subscribers gained per 1 000 views', unit: 'per1000'},
	subscribersLost: {label: 'subscribers lost per 1 000 views', unit: 'per1000'},
	impressions: {label: 'impressions', unit: 'count'},
	impressionsCtr: {label: 'impressions click-through rate %', unit: 'pct'},
	watchTimeHours: {label: 'watch time (hours)', unit: 'hours'},
};

/** Metrics the insight engine analyses. */
export const INSIGHT_METRICS: MetricKey[] = ['viewedPct', 'avgPctViewed', 'avgViewDuration', 'subscribersGained', 'shares'];

export const CATEGORICAL_FEATURES = ['hookStrategy', 'category', 'structure', 'durationFormat', 'pacingProfile', 'subtitleStyle', 'titleStrategy'] as const;
export const NUMERIC_FEATURES = ['durationSeconds', 'wps', 'visualChangesPer10s', 'hookWords', 'retentionScore', 'opportunityScore'] as const;
export type CategoricalFeature = (typeof CATEGORICAL_FEATURES)[number];
export type NumericFeature = (typeof NUMERIC_FEATURES)[number];

export const FEATURE_LABEL: Record<string, string> = {
	hookStrategy: 'hook strategy',
	category: 'story category',
	structure: 'story structure',
	durationFormat: 'duration format',
	pacingProfile: 'pacing profile',
	subtitleStyle: 'caption style',
	titleStrategy: 'title strategy',
	loopStrategy: 'loop strategy',
	narrationEngine: 'narration engine',
	durationSeconds: 'duration (s)',
	wps: 'words per second',
	visualChangesPer10s: 'visual changes per 10 s',
	hookWords: 'hook length (words)',
	retentionScore: 'retention score',
	opportunityScore: 'opportunity score',
	narrationSpeed: 'narration speed',
};

/** Feature → the experiment variable that controls it (absent = not directly controllable). */
export const CONTROLLABLE: Partial<Record<string, ExperimentVariable>> = {
	hookStrategy: 'hook-strategy',
	structure: 'structure',
	durationFormat: 'duration',
	durationSeconds: 'duration',
	pacingProfile: 'pacing',
	visualChangesPer10s: 'pacing',
	subtitleStyle: 'subtitle-style',
	titleStrategy: 'title-strategy',
	wps: 'narration-speed',
	hookWords: 'hook-strategy',
};

/** One episode's joined observation: its features and its (latest) metrics. */
export interface Observation {
	episodeId: string;
	videoId: string;
	title: string;
	publishedAt?: string;
	features: EpisodeFeatures;
	/** Analysis values (see analysisMetrics: counts in PER_1000 are already per 1 000 views). */
	metrics: Partial<Record<MetricKey, number>>;
}

const SNAPSHOT_METRICS: MetricKey[] = ['views', 'engagedViews', 'viewedPct', 'swipedAwayPct', 'avgViewDuration', 'avgPctViewed', 'likes', 'comments', 'shares', 'subscribersGained', 'subscribersLost', 'impressions', 'impressionsCtr', 'watchTimeHours'];

/**
 * Collapse snapshots into one value per metric: for each metric, the value of the most recent
 * snapshot (by capturedAt) that reports it. Returns {} for no snapshots.
 */
export function latestMetrics(snapshots: ReadonlyArray<MetricSnapshot>): Partial<Record<MetricKey, number>> {
	const sorted = [...snapshots].sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
	const out: Partial<Record<MetricKey, number>> = {};
	for (const s of sorted) for (const k of SNAPSHOT_METRICS) if (typeof s[k] === 'number' && Number.isFinite(s[k])) out[k] = s[k] as number;
	return out;
}

/**
 * Analysis values from snapshots: like latestMetrics, but each count in PER_1000 becomes a rate per 1 000 views
 * computed within one snapshot (the most recent one reporting both the count and views > 0), so rates never
 * mix periods. Other metrics are the raw latest values.
 */
export function analysisMetrics(snapshots: ReadonlyArray<MetricSnapshot>): Partial<Record<MetricKey, number>> {
	const out = latestMetrics(snapshots);
	for (const k of PER_1000) delete out[k];
	const sorted = [...snapshots].sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
	for (const s of sorted) for (const k of PER_1000) if (typeof s[k] === 'number' && s.views && s.views > 0) out[k] = ((s[k] as number) / s.views) * 1000;
	return out;
}

/** Analysis value of a metric from analysisMetrics() output (undefined when absent or not finite). */
export function metricValue(metrics: Partial<Record<MetricKey, number>>, key: MetricKey): number | undefined {
	const v = metrics[key];
	return v != null && Number.isFinite(v) ? v : undefined;
}

/** Human formatting of a metric value. */
export function fmtMetric(key: MetricKey, v: number | null | undefined): string {
	if (v == null || !Number.isFinite(v)) return '—';
	const u = METRIC_INFO[key].unit;
	if (u === 'pct') return `${v.toFixed(1)} %`;
	if (u === 'sec') return `${v.toFixed(1)} s`;
	if (u === 'per1000') return `${v.toFixed(2)}/1k`;
	if (u === 'hours') return `${v.toFixed(1)} h`;
	return Math.round(v).toLocaleString('en-GB');
}

const fmtCi = (key: MetricKey, ci: [number, number] | null) => (ci ? `90 % CI ${fmtMetric(key, ci[0])} to ${fmtMetric(key, ci[1])}` : 'no interval');
const fl = (f: string) => FEATURE_LABEL[f] ?? f;

const groupStat = (label: string, values: number[]): GroupStat => ({
	label,
	n: values.length,
	mean: values.length ? mean(values) : null,
	ci: bootstrapMeanCI(values, {seed: seedFrom(values)}),
	values,
});

/** Compare the metric across the values of one categorical feature. null when fewer than two groups have n ≥ MIN_GROUP_N. */
export function groupComparison(obs: ReadonlyArray<Observation>, feature: CategoricalFeature, metric: MetricKey): {insight: Insight | null; suppressed: Array<{label: string; n: number}>} {
	const buckets = new Map<string, number[]>();
	for (const o of obs) {
		const fv = o.features[feature];
		const mv = metricValue(o.metrics, metric);
		if (fv == null || mv == null) continue;
		const k = String(fv);
		buckets.set(k, [...(buckets.get(k) ?? []), mv]);
	}
	const suppressed = [...buckets].filter(([, v]) => v.length < MIN_GROUP_N).map(([label, v]) => ({label, n: v.length}));
	const eligible = [...buckets].filter(([, v]) => v.length >= MIN_GROUP_N).map(([label, values]) => ({label, values}));
	if (eligible.length < 2) return {insight: null, suppressed};
	const shrunk = shrinkGroups(eligible);
	const stats = eligible.map((g) => groupStat(g.label, g.values));
	const order = shrunk.groups.map((g, i) => ({g, s: stats[i]})).sort((a, b) => b.g.shrunk - a.g.shrunk);
	const top = order[0];
	const bottom = order[order.length - 1];
	const n = eligible.reduce((s, g) => s + g.values.length, 0);
	const diffCi = bootstrapDiffCI(bottom.s.values, top.s.values);
	const overlap = overlaps(top.s.ci, bottom.s.ci);
	const confidence = n < LOW_CONFIDENCE_N || overlap ? 'low' : n >= 20 && diffCi && diffCi[0] > 0 ? 'high' : 'medium';
	const describe = (x: (typeof order)[number]) =>
		`"${x.g.label}" ${fmtMetric(metric, x.s.mean)} (${fmtCi(metric, x.s.ci)}, n = ${x.s.n}${x.g.weight < 0.999 ? `; shrunk estimate ${fmtMetric(metric, x.g.shrunk)}` : ''})`;
	const statement =
		`In the current sample of ${n} episodes, ${fl(feature)} ${describe(top)} led on ${METRIC_INFO[metric].label}, ` +
		`while ${describe(bottom)} trailed` +
		(order.length > 2 ? ` (${order.length} groups compared)` : '') +
		`. Difference ${fmtMetric(metric, top.g.shrunk - bottom.g.shrunk)} after shrinkage` +
		(diffCi ? ` (raw difference ${fmtCi(metric, diffCi)})` : '') +
		'.';
	const caveats = [CAUSATION_CAVEAT];
	if (n < LOW_CONFIDENCE_N) caveats.push(`Only ${n} episodes: any difference this small sample shows can easily be chance.`);
	if (overlap) caveats.push('The 90 % intervals of the leading and trailing groups overlap, so the ranking is not reliable.');
	if (suppressed.length) caveats.push(`Not reported (fewer than ${MIN_GROUP_N} episodes): ${suppressed.map((s) => `"${s.label}" (n = ${s.n})`).join(', ')}.`);
	if (order.some((x) => x.g.weight < 0.5)) caveats.push('Small groups were pulled strongly toward the overall average (empirical-Bayes shrinkage).');
	const variable = CONTROLLABLE[feature];
	return {
		insight: {
			id: `group.${feature}.${metric}`,
			kind: 'group-comparison',
			statement,
			metric,
			feature,
			groups: order.map((x) => x.s),
			effect: round(top.g.shrunk - bottom.g.shrunk, 4),
			n,
			confidence,
			caveats,
			recommendation:
				variable && confidence !== 'high'
					? `Test it: experiment on ${fl(feature)} — "${bottom.g.label}" (control) vs "${top.g.label}" (treatment), measuring ${METRIC_INFO[metric].label}, holding story length and pacing constant.`
					: undefined,
		},
		suppressed,
	};
}

/** Correlation of a numeric feature with a metric. null below MIN_CORRELATION_N pairs or for constant data. */
export function correlationInsight(obs: ReadonlyArray<Observation>, feature: NumericFeature, metric: MetricKey): Insight | null {
	const xs: number[] = [];
	const ys: number[] = [];
	for (const o of obs) {
		const x = o.features[feature];
		const y = metricValue(o.metrics, metric);
		if (typeof x !== 'number' || !Number.isFinite(x) || y == null) continue;
		xs.push(x);
		ys.push(y);
	}
	const n = xs.length;
	if (n < MIN_CORRELATION_N) return null;
	const rho = spearman(xs, ys);
	if (!rho) return null;
	const r = pearson(xs, ys);
	const ci = bootstrapCorrelationCI(xs, ys, 'spearman');
	const excludesZero = !!ci && (ci[0] > 0 || ci[1] < 0);
	const confidence = n < LOW_CONFIDENCE_N || !excludesZero ? 'low' : n >= 30 && Math.abs(rho.r) >= 0.5 ? 'high' : 'medium';
	const dir = rho.r > 0 ? 'higher' : 'lower';
	const strength = Math.abs(rho.r) < 0.1 ? 'essentially no' : Math.abs(rho.r) < 0.3 ? 'a weak' : Math.abs(rho.r) < 0.5 ? 'a moderate' : 'a strong';
	const statement =
		`In the current sample of ${n} episodes, ${strength} association: higher ${fl(feature)} goes with ${dir} ${METRIC_INFO[metric].label} ` +
		`(Spearman ρ = ${rho.r.toFixed(2)}, ${ci ? `90 % CI ${ci[0].toFixed(2)} to ${ci[1].toFixed(2)}` : 'no interval'}; Pearson r = ${r ? r.r.toFixed(2) : '—'}; n = ${n}).`;
	const caveats = [CAUSATION_CAVEAT];
	if (n < LOW_CONFIDENCE_N) caveats.push(`Only ${n} episodes: correlations this small are unstable.`);
	if (!excludesZero) caveats.push('The interval includes zero: the data are consistent with no relationship at all.');
	const variable = CONTROLLABLE[feature];
	const med = quantile(xs, 0.5);
	return {
		id: `corr.${feature}.${metric}`,
		kind: 'correlation',
		statement,
		metric,
		feature,
		groups: [],
		effect: round(rho.r, 4),
		n,
		confidence,
		caveats,
		recommendation:
			variable && confidence !== 'high'
				? `Test it: experiment on ${fl(feature)} — below vs above the current median (${round(med, 2)}), measuring ${METRIC_INFO[metric].label}.`
				: undefined,
	};
}

/** Metric over publication time (oldest → newest). null with fewer than 3 dated observations. */
export function trendInsight(obs: ReadonlyArray<Observation>, metric: MetricKey): Insight | null {
	const pts = obs
		.map((o) => ({t: o.publishedAt ? Date.parse(o.publishedAt) : NaN, y: metricValue(o.metrics, metric)}))
		.filter((p): p is {t: number; y: number} => Number.isFinite(p.t) && p.y != null)
		.sort((a, b) => a.t - b.t);
	const n = pts.length;
	if (n < 3) return null;
	const values = pts.map((p) => p.y);
	const g = groupStat('by publication date', values);
	const caveats = [CAUSATION_CAVEAT, 'Older videos have had longer to accumulate views; platform-wide changes also move every video at once.'];
	let statement: string;
	let effect: number | null = null;
	let confidence: Insight['confidence'] = 'low';
	if (n < MIN_CORRELATION_N) {
		statement = `${METRIC_INFO[metric].label} over the ${n} dated episodes: mean ${fmtMetric(metric, g.mean)} (${fmtCi(metric, g.ci)}). Too few episodes to estimate a trend (needs ${MIN_CORRELATION_N}).`;
	} else {
		const order = pts.map((_, i) => i);
		const rho = spearman(order, values);
		const ci = bootstrapCorrelationCI(order, values, 'spearman');
		effect = rho ? round(rho.r, 4) : null;
		const excl = !!ci && (ci[0] > 0 || ci[1] < 0);
		confidence = n < LOW_CONFIDENCE_N || !excl ? 'low' : 'medium';
		statement =
			`In the current sample of ${n} episodes, ${METRIC_INFO[metric].label} has ${rho && rho.r > 0 ? 'risen' : 'fallen'} with publication order ` +
			`(Spearman ρ = ${rho ? rho.r.toFixed(2) : '—'}, ${ci ? `90 % CI ${ci[0].toFixed(2)} to ${ci[1].toFixed(2)}` : 'no interval'}; n = ${n}).`;
		if (!excl) caveats.push('The interval includes zero: no clear trend.');
	}
	return {id: `trend.${metric}`, kind: 'trend', statement, metric, groups: [g], effect, n, confidence, caveats};
}

const CONF_RANK = {high: 2, medium: 1, low: 0} as const;

/** Every insight for the observations, strongest evidence first. */
export function computeInsightsFrom(obs: ReadonlyArray<Observation>, metrics: MetricKey[] = INSIGHT_METRICS): {insights: Insight[]; suppressed: Array<{feature: string; metric: MetricKey; label: string; n: number}>} {
	const insights: Insight[] = [];
	const suppressed: Array<{feature: string; metric: MetricKey; label: string; n: number}> = [];
	for (const metric of metrics) {
		for (const f of CATEGORICAL_FEATURES) {
			const r = groupComparison(obs, f, metric);
			if (r.insight) insights.push(r.insight);
			for (const s of r.suppressed) suppressed.push({feature: f, metric, ...s});
		}
		for (const f of NUMERIC_FEATURES) {
			const c = correlationInsight(obs, f, metric);
			if (c) insights.push(c);
		}
		const t = trendInsight(obs, metric);
		if (t) insights.push(t);
	}
	insights.sort((a, b) => CONF_RANK[b.confidence] - CONF_RANK[a.confidence] || Math.abs(b.effect ?? 0) - Math.abs(a.effect ?? 0));
	return {insights, suppressed};
}

export interface RecommendedExperiment {
	variable: ExperimentVariable;
	feature: string;
	metric: MetricKey;
	/** Proposed arms (from values already used on the channel, or a median split). */
	control: string;
	treatment: string;
	reason: string;
}

/**
 * Where the evidence is weakest but the variable is under the editor's control, propose an experiment.
 * Features with no reportable insight come first, then low-confidence ones. At most `limit`.
 */
export function recommendExperiments(obs: ReadonlyArray<Observation>, insights: ReadonlyArray<Insight>, limit = 5): RecommendedExperiment[] {
	const out: RecommendedExperiment[] = [];
	const seenVar = new Set<string>();
	const features = [...CATEGORICAL_FEATURES, ...NUMERIC_FEATURES].filter((f) => CONTROLLABLE[f]);
	const strength = (f: string) => {
		const own = insights.filter((i) => i.feature === f);
		return own.length ? Math.max(...own.map((i) => CONF_RANK[i.confidence])) : -1;
	};
	const ranked = features.map((f) => ({f, s: strength(f)})).filter((x) => x.s < 1).sort((a, b) => a.s - b.s);
	for (const {f, s} of ranked) {
		const variable = CONTROLLABLE[f]!;
		if (seenVar.has(variable)) continue;
		const values = obs.map((o) => o.features[f as keyof EpisodeFeatures]).filter((v) => v != null);
		let control: string;
		let treatment: string;
		if ((NUMERIC_FEATURES as readonly string[]).includes(f)) {
			const nums = finite(values as number[]);
			if (!nums.length) {
				control = 'current practice';
				treatment = 'deliberately different value';
			} else {
				const med = round(quantile(nums, 0.5), 2);
				control = `≤ ${med}`;
				treatment = `> ${med}`;
			}
		} else {
			const counts = new Map<string, number>();
			for (const v of values) counts.set(String(v), (counts.get(String(v)) ?? 0) + 1);
			const top = [...counts].sort((a, b) => b[1] - a[1]).map(([k]) => k);
			control = top[0] ?? 'current practice';
			treatment = top[1] ?? 'an untried alternative';
		}
		const reason =
			s < 0
				? `No reportable evidence on ${fl(f)} yet (groups below ${MIN_GROUP_N} episodes or fewer than ${MIN_CORRELATION_N} observations among ${obs.length}).`
				: `Evidence on ${fl(f)} is low-confidence (small sample or overlapping intervals).`;
		out.push({variable, feature: f, metric: 'viewedPct', control, treatment, reason});
		seenVar.add(variable);
		if (out.length >= limit) break;
	}
	return out;
}
