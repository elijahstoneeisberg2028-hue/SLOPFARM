/**
 * Experiments — pure evaluation logic (isomorphic). Persistence lives in pipeline/intel/experiments.ts.
 *
 * evaluate(): per metric, control vs treatment means with 90 % intervals:
 *  - either arm with n < 2 → method 'insufficient-data' (no difference reported);
 *  - both arms n < 8 → Welch t interval (the bootstrap is too optimistic with tiny arms);
 *  - otherwise → percentile bootstrap (2000 resamples, seeded from the data).
 * Confounds are other production features that differ between the arms.
 */
import type {EpisodeFeatures, Experiment, ExperimentResult, ExperimentVariable, MetricKey} from './schema';
import {METRIC_INFO, fmtMetric, metricValue} from './insights';
import {bootstrapDiffCI, bootstrapMeanCI, mean, overlaps, seedFrom, welch} from './stats';

/** Features controlled by each experiment variable (excluded from confound detection). */
export const VARIABLE_FEATURES: Record<ExperimentVariable, string[]> = {
	'hook-strategy': ['hookStrategy', 'hookText', 'hookWords', 'hookSeconds'],
	duration: ['durationFormat', 'durationSeconds', 'words', 'sceneCount'],
	'subtitle-style': ['subtitleStyle'],
	pacing: ['pacingProfile', 'visualChangesPer10s', 'avgSceneSeconds'],
	structure: ['structure'],
	'title-strategy': ['titleStrategy'],
	ending: ['loopStrategy'],
	'narration-speed': ['narrationSpeed', 'wps'],
	topic: ['category', 'storyId', 'opportunityScore'],
	other: [],
};

/** Categorical features compared between arms. */
export const CONFOUND_CATEGORICAL = ['hookStrategy', 'structure', 'durationFormat', 'pacingProfile', 'subtitleStyle', 'titleStrategy', 'loopStrategy', 'narrationEngine', 'category'] as const;
/** Numeric features compared between arms (relative difference of means > NUMERIC_TOLERANCE). */
export const CONFOUND_NUMERIC = ['durationSeconds', 'wps', 'narrationSpeed', 'visualChangesPer10s'] as const;
export const NUMERIC_TOLERANCE = 0.15;
/** Below this per-arm size the Welch interval is used instead of the bootstrap. */
export const BOOTSTRAP_MIN_N = 8;

/** Allowed status transitions. */
export const TRANSITIONS: Record<Experiment['status'], Array<Experiment['status']>> = {
	planned: ['running', 'abandoned'],
	running: ['concluded', 'abandoned', 'planned'],
	concluded: ['running'],
	abandoned: ['planned'],
};

/** true when `from → to` is allowed (same status is always allowed). */
export const canTransition = (from: Experiment['status'], to: Experiment['status']): boolean => from === to || TRANSITIONS[from].includes(to);

const fmtSet = (s: Set<string>) => (s.size ? [...s].sort().join(', ') : '(none)');

/** Production features (other than the tested variable) that differ between the arms. */
export function detectConfounds(variable: ExperimentVariable, control: ReadonlyArray<EpisodeFeatures>, treatment: ReadonlyArray<EpisodeFeatures>): string[] {
	if (!control.length || !treatment.length) return [];
	const skip = new Set(VARIABLE_FEATURES[variable]);
	const out: string[] = [];
	for (const f of CONFOUND_CATEGORICAL) {
		if (skip.has(f)) continue;
		const a = new Set(control.map((x) => x[f]).filter((v): v is string => v != null).map(String));
		const b = new Set(treatment.map((x) => x[f]).filter((v): v is string => v != null).map(String));
		if (!a.size && !b.size) continue;
		const same = a.size === b.size && [...a].every((v) => b.has(v));
		if (!same) out.push(`${f}: control {${fmtSet(a)}} vs treatment {${fmtSet(b)}}`);
	}
	for (const f of CONFOUND_NUMERIC) {
		if (skip.has(f)) continue;
		const a = control.map((x) => x[f]).filter((v): v is number => typeof v === 'number');
		const b = treatment.map((x) => x[f]).filter((v): v is number => typeof v === 'number');
		if (!a.length || !b.length) continue;
		const ma = mean(a);
		const mb = mean(b);
		const base = Math.max(Math.abs(ma), Math.abs(mb), 1e-9);
		if (Math.abs(ma - mb) / base > NUMERIC_TOLERANCE) out.push(`${f}: control mean ${ma.toFixed(2)} vs treatment mean ${mb.toFixed(2)}`);
	}
	return out;
}

/** Per-episode data an evaluation needs. */
export interface ArmData {
	episodeId: string;
	metrics: Partial<Record<MetricKey, number>>;
	features: EpisodeFeatures | null;
}

const stat = (label: string, values: number[]) => ({label, n: values.length, mean: values.length ? mean(values) : null, ci: bootstrapMeanCI(values, {seed: seedFrom(values)}), values});

/**
 * Evaluate every metric of the experiment. `data` maps episode id → its metrics and features
 * (missing episodes or metrics simply reduce n).
 */
export function evaluate(exp: Experiment, data: ReadonlyMap<string, ArmData>): ExperimentResult[] {
	const ctl = exp.control.episodeIds.map((id) => data.get(id)).filter((x): x is ArmData => !!x);
	const trt = exp.treatment.episodeIds.map((id) => data.get(id)).filter((x): x is ArmData => !!x);
	const confounds = detectConfounds(
		exp.variable,
		ctl.map((x) => x.features).filter((f): f is EpisodeFeatures => !!f),
		trt.map((x) => x.features).filter((f): f is EpisodeFeatures => !!f),
	);
	const both = exp.control.episodeIds.filter((id) => exp.treatment.episodeIds.includes(id));
	return exp.metrics.map((metric): ExperimentResult => {
		const a = ctl.map((x) => metricValue(x.metrics, metric)).filter((v): v is number => v != null);
		const b = trt.map((x) => metricValue(x.metrics, metric)).filter((v): v is number => v != null);
		const control = stat(exp.control.label, a);
		const treatment = stat(exp.treatment.label, b);
		const warnings: string[] = [];
		if (both.length) warnings.push(`Episode(s) in both arms: ${both.join(', ')}.`);
		if (confounds.length > 1) warnings.push(`Warning: ${confounds.length} other production variables differ between the arms, so the result cannot be attributed to ${exp.variable}.`);
		else if (confounds.length === 1) warnings.push(`Confound: ${confounds[0]}.`);
		const label = METRIC_INFO[metric].label;
		if (a.length < 2 || b.length < 2) {
			return {
				experimentId: exp.id,
				metric,
				control,
				treatment,
				difference: null,
				ci: null,
				method: 'insufficient-data',
				confounds,
				confidence: 'low',
				summary: `Insufficient data for ${label}: control n = ${a.length}, treatment n = ${b.length} (each arm needs at least 2 episodes with this metric).${warnings.length ? ' ' + warnings.join(' ') : ''}`,
			};
		}
		const useWelch = a.length < BOOTSTRAP_MIN_N || b.length < BOOTSTRAP_MIN_N;
		const diff = mean(b) - mean(a);
		const ci = useWelch ? (welch(a, b)?.ci ?? null) : bootstrapDiffCI(a, b);
		const excludesZero = !!ci && (ci[0] > 0 || ci[1] < 0);
		const minN = Math.min(a.length, b.length);
		const confidence = !excludesZero || confounds.length || overlaps(control.ci, treatment.ci) || minN < 10 ? 'low' : minN >= 20 ? 'high' : 'medium';
		const verdict = !excludesZero ? 'the interval includes zero — no detectable difference yet' : diff > 0 ? 'treatment higher' : 'treatment lower';
		return {
			experimentId: exp.id,
			metric,
			control,
			treatment,
			difference: diff,
			ci,
			method: useWelch ? 'welch' : 'bootstrap',
			confounds,
			confidence,
			summary:
				`${label}: ${exp.treatment.label} ${fmtMetric(metric, mean(b))} (n = ${b.length}) vs ${exp.control.label} ${fmtMetric(metric, mean(a))} (n = ${a.length}); ` +
				`difference ${fmtMetric(metric, diff)} (90 % CI ${ci ? `${fmtMetric(metric, ci[0])} to ${fmtMetric(metric, ci[1])}` : '—'}, ${useWelch ? 'Welch t' : 'bootstrap'}) — ${verdict}.` +
				(warnings.length ? ' ' + warnings.join(' ') : ''),
		};
	});
}
