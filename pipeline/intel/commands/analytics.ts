/**
 * CLI commands — Analytics, experiments, insights, production features.
 *   `it analytics import <file> [--kind auto|table|retention] [--video <id>] [--episode <id>]`
 *   `it analytics list` · `it analytics show <videoId>` · `it analytics link <videoId> <episodeId>`
 *   `it analytics add <videoId> --views … --viewed-pct … [--title …]` · `it analytics fetch --video <id>`
 *   `it experiment list | create | show <id> | evaluate <id> | conclude <id>`
 *   `it insights` · `it features <episodeId>`
 */
import type {Command} from 'commander';
import {fmtMetric, METRIC_INFO} from '../../../intel/insights';
import type {Experiment, MetricKey} from '../../../intel/schema';
import {PipelineError, log, style} from '../../log';
import {addSnapshot, fetchPublicStats, getVideo, importAnalyticsCsv, linkVideo, listVideos} from '../analytics';
import {concludeExperiment, createExperiment, evaluateExperiment, getExperiment, listExperiments, updateExperiment} from '../experiments';
import {extractFeatures} from '../features';
import {computeInsightsReport} from '../insights';
import {latestMetrics} from '../../../intel/insights';
import {run} from '../run';

const pad = (s: string | number, n: number) => String(s).padEnd(n);
const list = (s?: string) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
const num = (s?: string) => {
	if (s == null) return undefined;
	const v = Number(s);
	if (!Number.isFinite(v)) throw new PipelineError(`Not a number: "${s}"`);
	return v;
};

const SNAP_OPTS: Array<[string, MetricKey, string]> = [
	['--views <n>', 'views', 'views'],
	['--engaged-views <n>', 'engagedViews', 'engaged views'],
	['--viewed-pct <pct>', 'viewedPct', 'stayed to watch / viewed %'],
	['--swiped-pct <pct>', 'swipedAwayPct', 'swiped away %'],
	['--avd <seconds>', 'avgViewDuration', 'average view duration (s)'],
	['--apv <pct>', 'avgPctViewed', 'average percentage viewed'],
	['--likes <n>', 'likes', 'likes'],
	['--comments <n>', 'comments', 'comments'],
	['--shares <n>', 'shares', 'shares'],
	['--subs-gained <n>', 'subscribersGained', 'subscribers gained'],
	['--subs-lost <n>', 'subscribersLost', 'subscribers lost'],
	['--impressions <n>', 'impressions', 'impressions'],
	['--ctr <pct>', 'impressionsCtr', 'impressions CTR %'],
	['--watch-hours <h>', 'watchTimeHours', 'watch time (hours)'],
];
const optKey = (flag: string) => flag.replace(/^--/, '').split(' ')[0].replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function printExperiment(e: Experiment): void {
	log.raw(`${style.bold(e.title)} ${style.dim(`(${e.id})`)} — ${e.status}${e.decision ? ` · decision: ${e.decision}` : ''}`);
	log.raw(`  hypothesis: ${e.hypothesis}`);
	log.raw(`  variable:   ${e.variable} · metrics: ${e.metrics.join(', ')}`);
	log.raw(`  control:    ${e.control.label} = ${e.control.value} [${e.control.episodeIds.join(', ') || 'no episodes'}]`);
	log.raw(`  treatment:  ${e.treatment.label} = ${e.treatment.value} [${e.treatment.episodeIds.join(', ') || 'no episodes'}]`);
	if (e.interpretation) log.raw(`  interpretation: ${e.interpretation}`);
	if (e.nextAction) log.raw(`  next: ${e.nextAction}`);
}

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	const a = program.command('analytics').description('Channel analytics: import YouTube Studio exports, snapshots, episode links');

	a.command('import <file>')
		.description('Import a YouTube Studio CSV (Table data.csv or an audience-retention export)')
		.option('--kind <kind>', 'auto | table | retention', 'auto')
		.option('--video <id>', 'video id (retention exports without an id column, or single-row tables)')
		.option('--episode <id>', 'link the (single) imported video to this episode')
		.action(
			run((file: string, o: {kind: 'auto' | 'table' | 'retention'; video?: string; episode?: string}) => {
				if (!['auto', 'table', 'retention'].includes(o.kind)) throw new PipelineError(`--kind must be auto, table or retention (got "${o.kind}")`);
				const r = importAnalyticsCsv(file, {kind: o.kind, videoId: o.video, episodeId: o.episode});
				log.ok(`${r.kind} import: ${r.videos.length} video(s), ${r.snapshots} new snapshot(s)${r.duplicates ? `, ${r.duplicates} duplicate(s) skipped` : ''}${r.retentionPoints ? `, ${r.retentionPoints} retention point(s)` : ''}`);
				log.info(style.dim(`stored as ${r.stored}`));
				for (const l of r.linked ?? []) log.info(`linked ${l.videoId} → ${l.episodeId} (${l.by})`);
				for (const w of r.warnings) log.warn(w);
			}),
		);

	a.command('list')
		.description('Every imported video with its linked episode and latest key metrics')
		.action(
			run(() => {
				const vids = listVideos();
				if (!vids.length) return log.info('No videos yet — import a YouTube Studio export with `it analytics import <file>`.');
				log.raw(style.dim(`  ${pad('video', 14)}${pad('episode', 22)}${pad('views', 10)}${pad('viewed', 9)}${pad('APV', 9)}${pad('AVD', 9)}title`));
				for (const v of vids) {
					const m = latestMetrics(v.snapshots);
					log.raw(`  ${pad(v.videoId, 14)}${pad(v.episodeId ?? style.dim('—'), 22)}${pad(fmtMetric('views', m.views), 10)}${pad(fmtMetric('viewedPct', m.viewedPct), 9)}${pad(fmtMetric('avgPctViewed', m.avgPctViewed), 9)}${pad(fmtMetric('avgViewDuration', m.avgViewDuration), 9)}${v.title}`);
				}
			}),
		);

	a.command('show <videoId>')
		.description('One video: snapshots history and retention curve summary')
		.action(
			run((videoId: string) => {
				const v = getVideo(videoId);
				log.raw(`${style.bold(v.title)} ${style.dim(v.videoId)}${v.episodeId ? ` → ${v.episodeId}` : style.dim(' (unlinked)')}`);
				if (v.publishedAt) log.info(`published ${v.publishedAt}${v.durationSeconds != null ? ` · ${v.durationSeconds} s` : ''}`);
				for (const s of v.snapshots) {
					const parts = (Object.keys(METRIC_INFO) as MetricKey[]).filter((k) => s[k] != null).map((k) => `${k}=${s[k]}`);
					log.raw(`  ${style.dim(s.capturedAt)} [${s.source}] ${parts.join(' ')}`);
				}
				if (v.retention) {
					const pts = v.retention.points;
					const at = (t: number) => pts.reduce((b, p) => (Math.abs(p.t - t) < Math.abs(b.t - t) ? p : b), pts[0]);
					log.info(`retention (${pts.length} points): start ${(at(0).ratio * 100).toFixed(0)} % · 25 % ${(at(0.25).ratio * 100).toFixed(0)} % · 50 % ${(at(0.5).ratio * 100).toFixed(0)} % · end ${(at(1).ratio * 100).toFixed(0)} %`);
				}
			}),
		);

	a.command('link <videoId> <episodeId>')
		.description('Link a video to the episode it was produced from')
		.action(run((videoId: string, episodeId: string) => log.ok(`linked ${linkVideo(videoId, episodeId).videoId} → ${episodeId}`)));

	const add = a.command('add <videoId>').description('Add a manual metric snapshot (only numbers you read from YouTube Studio)').option('--title <title>', 'title (creates the record when new)').option('--at <iso>', 'capture time (default now)');
	for (const [flag, , desc] of SNAP_OPTS) add.option(flag, desc);
	add.action(
		run((videoId: string, o: Record<string, string | undefined>) => {
			const snap: Record<string, unknown> = {source: 'manual'};
			if (o.at) snap.capturedAt = o.at;
			if (o.title) snap.title = o.title;
			for (const [flag, key] of SNAP_OPTS) {
				const v = num(o[optKey(flag)]);
				if (v != null) snap[key] = v;
			}
			const rec = addSnapshot(videoId, snap);
			log.ok(`${rec.videoId}: ${rec.snapshots.length} snapshot(s)`);
		}),
	);

	a.command('fetch')
		.description('Fetch public statistics (views, likes, comments) from the YouTube Data API v3 — needs the API key env var from settings')
		.requiredOption('--video <id>', 'YouTube video id')
		.action(
			run(async (o: {video: string}) => {
				const rec = await fetchPublicStats(o.video);
				const m = rec.snapshots[rec.snapshots.length - 1];
				log.ok(`${rec.videoId}: views ${m.views ?? '—'} · likes ${m.likes ?? '—'} · comments ${m.comments ?? '—'}`);
			}),
		);

	const x = program.command('experiment').description('Experiments: list | create | show | evaluate | conclude');
	x.command('list').action(
		run(() => {
			const all = listExperiments();
			if (!all.length) return log.info('No experiments yet — `it experiment create --title … --hypothesis … --variable …`.');
			for (const e of all) log.raw(`  ${pad(e.status, 11)}${pad(e.id, 32)}${e.title} ${style.dim(`(${e.control.episodeIds.length} vs ${e.treatment.episodeIds.length})`)}`);
		}),
	);
	x.command('create')
		.requiredOption('--title <t>', 'title')
		.requiredOption('--hypothesis <h>', 'hypothesis')
		.requiredOption('--variable <v>', 'hook-strategy | duration | subtitle-style | pacing | structure | title-strategy | ending | narration-speed | topic | other')
		.option('--control <label=value>', 'control arm label=value', 'control=current')
		.option('--treatment <label=value>', 'treatment arm label=value', 'treatment=new')
		.option('--control-episodes <ids>', 'comma-separated episode ids')
		.option('--treatment-episodes <ids>', 'comma-separated episode ids')
		.option('--metrics <keys>', 'metric keys, primary first', 'viewedPct,avgPctViewed')
		.option('--status <s>', 'planned | running', 'planned')
		.action(
			run((o: Record<string, string>) => {
				const arm = (s: string, ids?: string) => {
					const [label, ...rest] = s.split('=');
					return {label: label.trim(), value: (rest.join('=') || label).trim(), episodeIds: list(ids)};
				};
				const e = createExperiment({title: o.title, hypothesis: o.hypothesis, variable: o.variable, control: arm(o.control, o.controlEpisodes), treatment: arm(o.treatment, o.treatmentEpisodes), metrics: list(o.metrics), status: o.status});
				log.ok(`created experiment ${e.id}`);
				printExperiment(e);
			}),
		);
	x.command('show <id>').action(run((id: string) => printExperiment(getExperiment(id))));
	x.command('start <id>').description('Mark as running').action(run((id: string) => log.ok(`${updateExperiment(id, {status: 'running'}).id} is running`)));
	x.command('evaluate <id>')
		.description('Compare control vs treatment on every metric')
		.action(
			run((id: string) => {
				const rs = evaluateExperiment(id);
				for (const r of rs) {
					const tone = r.confidence === 'low' ? style.yellow : style.green;
					log.raw(`  ${tone(`[${r.confidence}]`)} ${r.summary}`);
					for (const c of r.confounds) log.raw(style.dim(`      confound · ${c}`));
				}
			}),
		);
	x.command('conclude <id>')
		.requiredOption('--decision <d>', 'adopt | reject | inconclusive | extend')
		.option('--interpretation <text>', 'what the result means')
		.option('--next <text>', 'next action')
		.action(run((id: string, o: {decision: Experiment['decision']; interpretation?: string; next?: string}) => printExperiment(concludeExperiment(id, {decision: o.decision, interpretation: o.interpretation, nextAction: o.next}))));

	program
		.command('insights')
		.description('What the channel data says about production choices — with sample sizes, intervals and caveats')
		.option('--all', 'also print low-confidence insights')
		.action(
			run((o: {all?: boolean}) => {
				const r = computeInsightsReport();
				log.step(`Insights · ${r.sample.episodes} episode(s) with metrics (${r.sample.videos} videos, ${r.sample.linked} linked)`);
				if (!r.insights.length) log.info('No reportable insights yet: groups need ≥ 3 episodes and correlations ≥ 8. Import more analytics and link videos to episodes.');
				const shown = o.all ? r.insights : r.insights.filter((i) => i.confidence !== 'low');
				for (const i of shown) log.raw(`  [${i.confidence}] ${i.statement}`);
				if (!o.all && shown.length < r.insights.length) log.info(style.dim(`${r.insights.length - shown.length} low-confidence insight(s) hidden — use --all.`));
				if (r.insights.length) log.raw(style.dim(`  Caveat: correlation is not causation; only experiments isolate a choice's effect.`));
				for (const rec of r.recommendations) log.raw(`  ${style.gold('→ experiment')} ${rec.variable}: ${rec.control} vs ${rec.treatment} — ${rec.reason}`);
			}),
		);

	program
		.command('features <id>')
		.description('Extract an episode’s production features (lab/features.json)')
		.action(
			run((id: string) => {
				const f = extractFeatures(id);
				for (const [k, v] of Object.entries(f)) if (k !== 'visualTypes') log.raw(`  ${pad(k, 22)}${typeof v === 'object' ? JSON.stringify(v) : v}`);
				log.raw(`  ${pad('visualTypes', 22)}${Object.entries(f.visualTypes).map(([k, n]) => `${k}×${n}`).join(' ')}`);
			}),
		);
}
