/**
 * Analytics suite — statistics, YouTube Studio import, production features, insights and experiments.
 * Uses a temporary workspace (workspacePaths redirected) and temporary episodes
 * (episodes/zz-test-analytics-<pid>-NN, episode.json + lab/features.json only); everything is removed afterwards.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {computeInsightsFrom, CAUSATION_CAVEAT, latestMetrics, metricValue, recommendExperiments, CONTROLLABLE, type Observation} from '../../../intel/insights';
import {canTransition, detectConfounds, evaluate} from '../../../intel/experiments';
import {bootstrapDiffCI, bootstrapMeanCI, mean, mulberry32, pearson, quantile, sd, shrinkGroups, spearman, tQuantile, welch} from '../../../intel/stats';
import {EpisodeFeatures, type Experiment} from '../../../intel/schema';
import {PipelineError} from '../../log';
import {EPISODES} from '../../paths';
import {addSnapshot, fetchPublicStats, getVideo, importAnalyticsCsv, importAnalyticsText, linkVideo, listVideos, normTitle, parseCsv, parseDuration, parseNumber} from '../analytics';
import {concludeExperiment, createExperiment, evaluateExperiment, updateExperiment} from '../experiments';
import {durationFormatOf, extractFeatures} from '../features';
import {computeInsights, computeInsightsReport, observations} from '../insights';
import {assertSafeId, safeFileName, workspacePaths} from '../paths';
import type {Check} from './types';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'analytics');
const near = (a: number | null | undefined, b: number, tol = 1e-3) => a != null && Math.abs(a - b) <= tol;
const throws = (fn: () => unknown, re?: RegExp): boolean => {
	try {
		fn();
		return false;
	} catch (e) {
		return e instanceof PipelineError && (!re || re.test(e.message + ' ' + e.details.join(' ')));
	}
};

/* ------------------------------------------------------------ synthetic production features */

const HOOK = (i: number) => (i <= 6 ? 'money' : i <= 10 ? 'mystery' : 'question');
const DUR = [52, 58, 45, 59.5, 38, 49, 57, 44, 33, 51, 47, 56];
const featuresOf = (i: number, episodeId: string): EpisodeFeatures =>
	EpisodeFeatures.parse({
		episodeId,
		extractedAt: '2025-01-01T00:00:00.000Z',
		title: `ZZ Test Case ${String(i).padStart(2, '0')}`,
		category: i % 2 ? 'rogue-trader' : 'ponzi',
		hookStrategy: HOOK(i),
		hookWords: 8 + (i % 5),
		structure: i <= 6 ? 'investigation' : 'mystery',
		durationSeconds: DUR[i - 1],
		durationFormat: durationFormatOf(DUR[i - 1]),
		wps: 2.4 + 0.05 * i,
		sceneCount: 10,
		visualChangesPer10s: 2 + 0.1 * i,
		subtitleStyle: 'editorial',
		pacingProfile: i === 7 || i === 8 ? 'high-energy' : 'investigative',
		narrationEngine: 'chatterbox',
		retentionScore: 60 + 2 * i,
	});

/** Redirect workspacePaths into a temp folder; returns a restore function. */
function redirectWorkspace(root: string): () => void {
	const saved = {...workspacePaths};
	const videos = path.join(root, 'analytics', 'videos');
	const experiments = path.join(root, 'experiments');
	Object.assign(workspacePaths, {
		root,
		analytics: path.join(root, 'analytics'),
		videos,
		video: (id: string) => path.join(videos, `${safeFileName(id)}.json`),
		imports: path.join(root, 'analytics', 'imports'),
		experiments,
		experiment: (id: string) => path.join(experiments, `${assertSafeId(id, 'experiment id')}.json`),
	});
	return () => Object.assign(workspacePaths, saved);
}

export const run = async (check: Check): Promise<void> => {
	/* ================================================================ stats (hand-computed) */
	const xs = [2, 4, 4, 4, 5, 5, 7, 9];
	check('stats: mean of 2,4,4,4,5,5,7,9 = 5', mean(xs) === 5);
	check('stats: sample sd = sqrt(32/7) = 2.1381', near(sd(xs), Math.sqrt(32 / 7), 1e-9));
	check('stats: quantile type 7 (median of 1..4 = 2.5, q25 = 1.75)', quantile([4, 1, 3, 2], 0.5) === 2.5 && quantile([1, 2, 3, 4], 0.25) === 1.75);
	check('stats: pearson r = 6/sqrt(60) = 0.7746', near(pearson([1, 2, 3, 4, 5], [2, 4, 5, 4, 5])?.r, 6 / Math.sqrt(60), 1e-9));
	check('stats: spearman with ties = 7/sqrt(90) = 0.7379', near(spearman([1, 2, 3, 4, 5], [2, 4, 5, 4, 5])?.r, 7 / Math.sqrt(90), 1e-9));
	const w = welch([1, 2, 3], [4, 5, 6, 7]);
	check('stats: welch diff 3.5, se sqrt(0.75), df 4.959', !!w && near(w.diff, 3.5) && near(w.se, Math.sqrt(0.75), 1e-9) && near(w.df, 4.959, 0.01));
	check('stats: t quantile 0.95 at df 5 ≈ 2.015, df 30 ≈ 1.697', near(tQuantile(0.95, 5), 2.015, 0.02) && near(tQuantile(0.95, 30), 1.697, 0.005));
	const r1 = mulberry32(42);
	const r2 = mulberry32(42);
	const seq1 = [r1(), r1(), r1()];
	const seq2 = [r2(), r2(), r2()];
	check('stats: mulberry32 deterministic and in [0,1)', seq1.every((v, i) => v === seq2[i]) && seq1.every((v) => v >= 0 && v < 1) && mulberry32(43)() !== seq1[0]);
	const ci1 = bootstrapMeanCI(xs);
	const ci2 = bootstrapMeanCI(xs);
	check('stats: bootstrap CI reproducible and contains the mean', !!ci1 && !!ci2 && ci1[0] === ci2[0] && ci1[1] === ci2[1] && ci1[0] < 5 && ci1[1] > 5);
	check('stats: bootstrap needs n ≥ 2', bootstrapMeanCI([3]) === null && bootstrapDiffCI([1], [1, 2]) === null);
	const sh = shrinkGroups([
		{label: 'A', values: [1, 2, 3]},
		{label: 'B', values: [5, 6, 7]},
	]);
	check('stats: shrinkage τ² = 8 − 1/3, A → 2.0833', near(sh.tau2, 8 - 1 / 3, 1e-9) && near(sh.groups[0].shrunk, 0.958333 * 2 + 0.041667 * 4, 1e-4));

	/* ================================================================ parsing */
	const csv = parseCsv('﻿a,b,c\r\n"x, y","say ""hi""",3\r\n\r\n4,5,6\n');
	check('csv: BOM, quoted comma, doubled quotes, blank lines', csv.length === 3 && csv[0][0] === 'a' && csv[1][0] === 'x, y' && csv[1][1] === 'say "hi"' && csv[2][2] === '6');
	check('csv: semicolon delimiter detected', parseCsv('a;b\n1;"2;3"')[1][1] === '2;3');
	check('durations: 0:00:59, 1:05, PT1M5S, 41', parseDuration('0:00:59') === 59 && parseDuration('1:05') === 65 && parseDuration('PT1M5S') === 65 && parseDuration('41') === 41);
	check('numbers: "12,400", "3.1%", "—"', parseNumber('12,400') === 12400 && parseNumber('3.1%') === 3.1 && parseNumber('—') === undefined);
	check('titles: normalised match ignores case, #shorts and punctuation', normTitle('ZZ TEST CASE 02 #shorts') === normTitle('ZZ Test Case 02'));

	/* ================================================================ temp workspace + episodes */
	const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'it-analytics-'));
	const restore = redirectWorkspace(wsRoot);
	const base = JSON.parse(fs.readFileSync(path.join(EPISODES, 'barings-leeson', 'episode.json'), 'utf8'));
	const ids: string[] = [];
	try {
		for (let i = 1; i <= 12; i++) {
			const id = `zz-test-analytics-${process.pid}-${String(i).padStart(2, '0')}`;
			ids.push(id);
			const dir = path.join(EPISODES, id);
			fs.mkdirSync(path.join(dir, 'lab'), {recursive: true});
			fs.writeFileSync(path.join(dir, 'episode.json'), JSON.stringify({...base, id, meta: {...base.meta, title: `ZZ Test Case ${String(i).padStart(2, '0')}`}}, null, 2));
			fs.writeFileSync(path.join(dir, 'lab', 'features.json'), JSON.stringify(featuresOf(i, id), null, 2));
		}

		/* ---------------- table import */
		const table = path.join(FIX, 'table-data.csv');
		const r = importAnalyticsCsv(table);
		check('import: table detected, Total row skipped (14 videos)', r.kind === 'table' && r.videos.length === 14 && !r.videos.includes('Total'), JSON.stringify(r.videos));
		check('import: 14 snapshots added', r.snapshots === 14);
		check('import: 12 auto-linked by title (incl. normalised "#shorts" variant), 2 unlinked', r.linked?.length === 12 && r.unlinked?.length === 2 && r.linked.every((l) => l.by === 'title'), JSON.stringify(r.unlinked));
		const v1 = getVideo('zzTestCas01');
		const s1 = v1.snapshots[0];
		check('import: metrics parsed (views 12 400, viewed 68.2 %, AVD 0:00:41 → 41 s, CTR 3.1)', s1.views === 12400 && s1.viewedPct === 68.2 && s1.avgViewDuration === 41 && s1.impressionsCtr === 3.1 && s1.subscribersGained === 31 && s1.comments === 38);
		check('import: duration and publish date parsed', v1.durationSeconds === 52 && v1.publishedAt === '2025-01-06');
		check('import: quoted title with comma and quotes kept', getVideo('zzUnlinkd13').title === 'Money, Lies & "Tape"');
		check('import: raw file copied to imports/', fs.readdirSync(workspacePaths.imports).length === 1 && !!r.stored);
		const again = importAnalyticsCsv(table);
		check('import: re-import is idempotent (no duplicate snapshots, no second copy)', again.snapshots === 0 && again.duplicates === 14 && getVideo('zzTestCas01').snapshots.length === 1 && fs.readdirSync(workspacePaths.imports).length === 1);

		const variant = importAnalyticsCsv(path.join(FIX, 'table-variant.csv'));
		const v1b = getVideo('zzTestCas01');
		check('import: alias headers + semicolons; new snapshot appended', variant.snapshots === 2 && v1b.snapshots.length === 2 && v1b.snapshots[1].viewedPct === 68.9 && v1b.snapshots[1].avgViewDuration === 42);
		check('import: net "Subscribers" column ignored with a warning', variant.warnings.some((x) => /Subscribers/.test(x)) && v1b.snapshots[1].subscribersGained === undefined);
		check('import: semicolon inside quoted title', getVideo('zzVariant99').title === 'Variant; Only Row');

		/* ---------------- retention import */
		check('retention: needs a video id', throws(() => importAnalyticsCsv(path.join(FIX, 'retention-percent.csv')), /video id/));
		const rp = importAnalyticsCsv(path.join(FIX, 'retention-percent.csv'), {videoId: 'zzTestCas01'});
		const curve = getVideo('zzTestCas01').retention;
		check('retention: percent position/retention converted to 0..1 ratios', rp.kind === 'retention' && rp.retentionPoints === 6 && !!curve && curve.points[1].t === 0.1 && near(curve.points[1].ratio, 0.925) && near(curve.points[5].relative, 0.62));
		const rr = importAnalyticsCsv(path.join(FIX, 'retention-ratio.csv'));
		const c4 = getVideo('zzTestCas04').retention;
		check('retention: ratio form grouped by video id (rewatch ratio > 1 kept)', rr.videos.length === 2 && !!c4 && c4.points.length === 3 && c4.points[2].ratio === 1.12);
		check('retention: re-import replaces the curve (no growth)', (importAnalyticsCsv(path.join(FIX, 'retention-ratio.csv')), getVideo('zzTestCas04').retention?.points.length === 3));
		check('import: unrecognised export rejected', throws(() => importAnalyticsText('x.csv', 'foo,bar\n1,2\n'), /unrecognised/));

		/* ---------------- manual snapshots + links */
		const before = getVideo('zzUnlinkd14').snapshots.length;
		addSnapshot('zzUnlinkd14', {views: 2600, viewedPct: 55.9});
		check('snapshot: manual snapshot appended with source manual', getVideo('zzUnlinkd14').snapshots.length === before + 1 && getVideo('zzUnlinkd14').snapshots.at(-1)?.source === 'manual');
		check('snapshot: negative / >100 % / empty rejected', throws(() => addSnapshot('zzUnlinkd14', {views: -1})) && throws(() => addSnapshot('zzUnlinkd14', {viewedPct: 120})) && throws(() => addSnapshot('zzUnlinkd14', {})));
		check('snapshot: unknown video needs a title', throws(() => addSnapshot('zzNewVideo1', {views: 10}), /Unknown video/) && addSnapshot('zzNewVideo1', {views: 10, title: 'New one'}).title === 'New one');
		check('link: unknown episode rejected', throws(() => linkVideo('zzUnlinkd14', 'zz-no-such-episode'), /not found/));
		check('link: manual link stored', linkVideo('zzUnlinkd14', ids[0]).episodeId === ids[0]);

		/* ---------------- public statistics (mocked YouTube Data API) */
		let requested = '';
		const mock = async (u: string) => {
			requested = u;
			return {ok: true, status: 200, json: async () => ({items: [{snippet: {title: 'API title', publishedAt: '2025-05-01T10:00:00Z'}, statistics: {viewCount: '4321', likeCount: '99', commentCount: '7'}, contentDetails: {duration: 'PT48S'}}]})};
		};
		let noKey = false;
		try {
			await fetchPublicStats('zzApiVideo1', {env: {}, fetchImpl: mock});
		} catch (e) {
			noKey = e instanceof PipelineError && /YOUTUBE_API_KEY|environment variable/.test(e.message);
		}
		check('fetch: refuses without the API key env var (no request made)', noKey && requested === '');
		const api = await fetchPublicStats('zzApiVideo1', {env: {YOUTUBE_API_KEY: 'test-key'}, fetchImpl: mock});
		check('fetch: videos.list statistics stored as an api snapshot', /youtube\/v3\/videos\?part=statistics/.test(requested) && api.snapshots.at(-1)?.source === 'api' && api.snapshots.at(-1)?.views === 4321 && api.durationSeconds === 48 && api.title === 'API title');

		/* ---------------- features */
		const real = extractFeatures('barings-leeson', {write: false});
		check('features: barings-leeson extracted from episode + lab (duration, format, wps, visual types, captions)', real.durationFormat === '55-60' && !!real.wps && real.sceneCount > 0 && Object.keys(real.visualTypes).length > 3 && real.subtitleStyle === 'editorial' && real.retentionScore != null);
		check('features: durationFormatOf buckets', durationFormatOf(30) === '25-35' && durationFormatOf(59.9) === '55-60' && durationFormatOf(80) === undefined);

		/* ---------------- insights (pipeline join) */
		const obs = observations();
		check('insights: 12 linked episodes joined with features', obs.observations.length === 12, `${obs.observations.length}`);
		const report = computeInsights();
		check('insights: sample reported', report.sample.videos === listVideos().length && report.sample.linked >= 12);
		const g = report.insights.find((i) => i.id === 'group.hookStrategy.viewedPct');
		check('insights: hook-strategy comparison reports money (n=6) vs mystery (n=4)', !!g && g.groups.length === 2 && g.groups.some((x) => x.label === 'money' && x.n === 6) && g.groups.some((x) => x.label === 'mystery' && x.n === 4));
		check('insights: groups with n < 3 suppressed ("question" n=2)', !!g && !g.groups.some((x) => x.label === 'question') && computeInsightsReport().suppressed.some((s) => s.feature === 'hookStrategy' && s.label === 'question' && s.n === 2));
		check('insights: statement names n and the 90 % CI', !!g && /n = 6/.test(g.statement) && /90 % CI/.test(g.statement) && /sample of 10 episodes/.test(g.statement));
		check('insights: every insight carries the causation caveat and its n', report.insights.length > 0 && report.insights.every((i) => i.caveats.includes(CAUSATION_CAVEAT) && i.n > 0 && /n = \d+|\d+ (dated )?episodes/.test(i.statement)));
		check('insights: correlations reported with n ≥ 8', report.insights.some((i) => i.kind === 'correlation' && i.feature === 'durationSeconds' && i.n === 12));
		check('insights: trend over publication time', report.insights.some((i) => i.kind === 'trend' && i.metric === 'viewedPct' && i.groups[0]?.values.length === 12));
		const small = computeInsightsFrom(obs.observations.slice(0, 7));
		check('insights: correlations suppressed below n = 8', !small.insights.some((i) => i.kind === 'correlation'));
		check('insights: n < 10 → confidence low', small.insights.every((i) => i.n >= 10 || i.confidence === 'low'));
		const nine = computeInsightsFrom(obs.observations.slice(0, 9)).insights.filter((i) => i.kind === 'group-comparison');
		check('insights: low confidence below 10 episodes', nine.every((i) => i.confidence === 'low'));
		const m1 = obs.observations.find((o) => o.videoId === 'zzTestCas01')!.metrics;
		check('insights: shares counted per 1 000 views (latest snapshot per metric)', near(metricValue(m1, 'shares'), (44 / 12400) * 1000, 1e-6) && m1.viewedPct === 68.9);
		const recs = recommendExperiments(obs.observations, report.insights);
		check('insights: recommended experiments only on controllable variables', recs.length > 0 && recs.every((x) => CONTROLLABLE[x.feature] === x.variable));
		check('insights: empty data → no insights', computeInsightsFrom([]).insights.length === 0);
		check('insights: latestMetrics keeps the newest value per metric', latestMetrics([
			{capturedAt: '2025-01-02', source: 'manual', views: 5},
			{capturedAt: '2025-01-01', source: 'csv', views: 3, viewedPct: 60},
		]).views === 5);

		/* ---------------- experiments */
		const exp = createExperiment({
			title: 'Money hooks vs mystery hooks',
			hypothesis: 'Opening on the money figure keeps more viewers than opening on a mystery.',
			variable: 'hook-strategy',
			control: {label: 'money', value: 'money', episodeIds: ids.slice(0, 6)},
			treatment: {label: 'mystery', value: 'mystery', episodeIds: ids.slice(6, 10)},
			metrics: ['viewedPct', 'avgPctViewed'],
		});
		check('experiments: created with slug id and planned status', exp.id === 'money-hooks-vs-mystery-hooks' && exp.status === 'planned');
		const res = evaluateExperiment(exp.id);
		const vp = res.find((x) => x.metric === 'viewedPct')!;
		check('experiments: welch for small arms; difference = 61.875 − 70.083', vp.method === 'welch' && near(vp.difference, 61.875 - 420.5 / 6, 1e-6) && vp.control.n === 6 && vp.treatment.n === 4);
		check('experiments: confounds detected (pacing, structure) with a multi-variable warning', vp.confounds.some((c) => c.startsWith('pacingProfile')) && vp.confounds.some((c) => c.startsWith('structure')) && /other production variables differ/.test(vp.summary) && vp.confidence === 'low');
		check('experiments: tested variable not listed as a confound', !vp.confounds.some((c) => c.startsWith('hookStrategy')));
		const fa = featuresOf(1, 'a');
		check('experiments: identical arms → no confounds', detectConfounds('hook-strategy', [fa], [{...fa, hookStrategy: 'mystery'}]).length === 0);
		const thin = evaluate({...exp, control: {...exp.control, episodeIds: ['x']}} as Experiment, new Map([['x', {episodeId: 'x', metrics: {viewedPct: 60}, features: null}]]));
		check('experiments: insufficient-data below n = 2 per arm', thin.every((x) => x.method === 'insufficient-data' && x.difference === null));
		check('experiments: illegal transition planned → concluded rejected', !canTransition('planned', 'concluded') && throws(() => updateExperiment(exp.id, {status: 'concluded', decision: 'adopt'}), /cannot change/));
		updateExperiment(exp.id, {status: 'running'});
		check('experiments: conclude needs a decision', throws(() => updateExperiment(exp.id, {status: 'concluded'}), /decision/));
		const done = concludeExperiment(exp.id, {decision: 'inconclusive', interpretation: 'Confounded by pacing and structure.'});
		check('experiments: concluded with decision', done.status === 'concluded' && done.decision === 'inconclusive');
		check('experiments: episode in both arms rejected', throws(() => createExperiment({title: 'Overlap', hypothesis: 'h', variable: 'pacing', control: {label: 'a', value: 'a', episodeIds: [ids[0]]}, treatment: {label: 'b', value: 'b', episodeIds: [ids[0]]}, metrics: ['viewedPct']}), /both arms/));
	} finally {
		restore();
		for (const id of ids) fs.rmSync(path.join(EPISODES, id), {recursive: true, force: true});
		fs.rmSync(wsRoot, {recursive: true, force: true});
	}
};

export type {Observation};
