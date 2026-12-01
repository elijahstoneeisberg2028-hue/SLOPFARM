/**
 * Channel analytics API — namespaces /api/analytics…, /api/experiments… and /api/insights… (imports, experiments, insights),
 * plus per-episode production features at /api/episodes/:id/features.
 *
 *   GET  /api/analytics/videos                      → {videos: [VideoRecord + latest metrics]}
 *   GET  /api/analytics/videos/:videoId             → VideoRecord + latest
 *   POST /api/analytics/import {name, content, kind?, videoId?, episodeId?} → ImportResult
 *   POST /api/analytics/videos/:videoId/snapshots   → VideoRecord (body = MetricSnapshot fields, optional title)
 *   POST /api/analytics/videos/:videoId/link {episodeId} → VideoRecord (empty episodeId unlinks)
 *   POST /api/analytics/videos/:videoId/fetch       → VideoRecord (YouTube Data API public statistics; needs the key env var)
 *   GET  /api/insights                              → insights report (insights, sample, recommendations, suppressed)
 *   GET  /api/experiments · POST /api/experiments   → list · create
 *   GET  /api/experiments/:id · PATCH /api/experiments/:id
 *   GET  /api/experiments/:id/results               → {experiment, results}
 *   POST /api/experiments/:id/conclude {decision, interpretation?, nextAction?}
 *   GET  /api/episodes/:id/features[?refresh=1] · POST /api/episodes/:id/features (extract + save)
 */
import type {Express} from 'express';
import {latestMetrics} from '../../intel/insights';
import type {MetricSnapshot} from '../../intel/schema';
import {PipelineError} from '../../pipeline/log';
import {addSnapshot, fetchPublicStats, getVideo, importAnalyticsText, linkVideo, listVideos, unlinkVideo} from '../../pipeline/intel/analytics';
import {concludeExperiment, createExperiment, evaluateExperiment, getExperiment, listExperiments, updateExperiment} from '../../pipeline/intel/experiments';
import {extractFeatures, loadFeatures} from '../../pipeline/intel/features';
import {computeInsightsReport} from '../../pipeline/intel/insights';
import type {RouteContext} from '../context';

const withLatest = <T extends {snapshots: MetricSnapshot[]}>(v: T) => ({...v, latest: latestMetrics(v.snapshots)});
const KINDS = ['auto', 'table', 'retention'];

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const h = ctx.handler;
	app.get('/api/analytics/videos', h(() => ({videos: listVideos().map(withLatest)})));
	app.get('/api/analytics/videos/:videoId', h((req) => withLatest(getVideo(String(req.params.videoId)))));
	app.post(
		'/api/analytics/import',
		h((req) => {
			const b = req.body ?? {};
			if (typeof b.content !== 'string' || !b.content.trim()) throw new PipelineError('Paste or choose a CSV export (content is empty).');
			const name = typeof b.name === 'string' && b.name.trim() ? b.name.trim() : 'pasted.csv';
			const kind = KINDS.includes(b.kind) ? b.kind : 'auto';
			return importAnalyticsText(/\.(csv|tsv|txt)$/i.test(name) ? name : `${name}.csv`, b.content, {kind, videoId: b.videoId || undefined, episodeId: b.episodeId || undefined});
		}),
	);
	app.post('/api/analytics/videos/:videoId/snapshots', h((req) => withLatest(addSnapshot(String(req.params.videoId), req.body ?? {}))));
	app.post(
		'/api/analytics/videos/:videoId/link',
		h((req) => {
			const id = String(req.params.videoId);
			const ep = req.body?.episodeId;
			return withLatest(ep ? linkVideo(id, String(ep)) : unlinkVideo(id));
		}),
	);
	app.post('/api/analytics/videos/:videoId/fetch', h(async (req) => withLatest(await fetchPublicStats(String(req.params.videoId)))));

	app.get('/api/insights', h(() => computeInsightsReport()));

	app.get('/api/experiments', h(() => ({experiments: listExperiments()})));
	app.post('/api/experiments', h((req) => createExperiment(req.body ?? {})));
	app.get('/api/experiments/:id', h((req) => getExperiment(String(req.params.id))));
	app.patch('/api/experiments/:id', h((req) => updateExperiment(String(req.params.id), req.body ?? {})));
	app.get(
		'/api/experiments/:id/results',
		h((req) => {
			const id = String(req.params.id);
			return {experiment: getExperiment(id), results: evaluateExperiment(id)};
		}),
	);
	app.post('/api/experiments/:id/conclude', h((req) => concludeExperiment(String(req.params.id), req.body ?? {})));

	app.get(
		'/api/episodes/:id/features',
		h((req) => {
			const id = String(req.params.id);
			if (req.query.refresh) return extractFeatures(id);
			return loadFeatures(id) ?? extractFeatures(id, {write: false});
		}),
	);
	app.post('/api/episodes/:id/features', h((req) => extractFeatures(String(req.params.id))));
}
