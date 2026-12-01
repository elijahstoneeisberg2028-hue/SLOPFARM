/**
 * YouTube API — namespaces /api/youtube… (channel connection, analytics sync) and /api/episodes/:id/youtube… (upload).
 *
 *   GET  /api/youtube/status                 → YouTubeStatus + {setupDoc, lastSync}
 *   POST /api/youtube/connect                → {jobId, url} (job 'youtube-connect', global, non-exclusive; the UI opens `url`)
 *   POST /api/youtube/disconnect             → {revoked, status}
 *   GET  /api/youtube/sync                   → last sync summary | {missing: true}
 *   POST /api/youtube/sync {days?}           → {jobId} (job 'youtube-sync', global, non-exclusive)
 *   GET  /api/episodes/:id/youtube[?useRecommendedTitle=1] → {gates, ready, title, upload, status}
 *   POST /api/episodes/:id/youtube/upload {privacy, publishAt?, dryRun?, force?, useRecommendedTitle?}
 *        → dryRun: UploadPreview (synchronous, nothing sent) · else {jobId} (job 'youtube-upload', episode, exclusive)
 *
 * While the channel is connected the server also syncs analytics once a day by itself
 * (first check 2 minutes after start, then hourly; IT_YOUTUBE_AUTO_SYNC=0 turns it off).
 */
import crypto from 'node:crypto';
import type {Express, Request} from 'express';
import {z} from 'zod';
import {PipelineError, log} from '../../pipeline/log';
import {SETUP_DOC, connectYouTube, disconnectYouTube, loadGoogleClient, youtubeStatus} from '../../pipeline/intel/youtube/auth';
import {PRIVACY, loadUploadRecord, uploadEpisode, uploadGates} from '../../pipeline/intel/youtube/upload';
import {lastSync, syncAnalytics} from '../../pipeline/intel/youtube/sync';
import {parseBody} from './hooks';
import type {RouteContext} from '../context';

const UploadBody = z.object({
	privacy: z.enum(PRIVACY as [string, ...string[]]).default('private'),
	publishAt: z.string().nullable().optional(),
	dryRun: z.boolean().optional(),
	force: z.boolean().optional(),
	useRecommendedTitle: z.boolean().optional(),
});
const SyncBody = z.object({days: z.number().int().min(1).max(3650).nullable().optional()}).default({});

const urlWaiters = new Map<string, (url: string) => void>();
let autoTimer: NodeJS.Timeout | null = null;
let syncRunning = false;

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const id = (req: Request) => String(req.params.id);

	ctx.registerJob('youtube-connect', {
		scope: 'global',
		exclusive: false,
		run: async ({params, emit}) => {
			const key = String(params.key ?? '');
			const st = await connectYouTube({
				onUrl: (url) => {
					emit('progress', {url});
					urlWaiters.get(key)?.(url);
					urlWaiters.delete(key);
					log.info('Waiting for you to finish on Google\'s sign-in page (up to 5 minutes)…');
				},
			});
			log.ok(st.reason);
			return st;
		},
	});
	ctx.registerJob('youtube-upload', {
		scope: 'episode',
		exclusive: true,
		run: async ({episodeId, params, emit}) => {
			const r = await uploadEpisode(String(episodeId), {
				privacy: params.privacy as 'private' | 'unlisted' | 'public',
				publishAt: typeof params.publishAt === 'string' && params.publishAt ? params.publishAt : undefined,
				force: params.force === true,
				useRecommendedTitle: params.useRecommendedTitle === true,
				onProgress: (p) => emit('progress', {progress: p.fraction, sent: p.sent, total: p.total}),
			});
			return r.dryRun ? r : {url: r.record.url, videoId: r.record.videoId, privacy: r.record.privacy, publishAt: r.record.publishAt ?? null, warnings: r.warnings};
		},
	});
	ctx.registerJob('youtube-sync', {
		scope: 'global',
		exclusive: false,
		run: async ({params, emit}) => {
			if (syncRunning) throw new PipelineError('An analytics sync is already running.');
			syncRunning = true;
			try {
				const r = await syncAnalytics({days: typeof params.days === 'number' ? params.days : undefined, onProgress: (p) => emit('progress', {progress: p.total ? p.done / p.total : 1})});
				return {checked: r.checked, snapshotsAdded: r.snapshotsAdded, snapshotsUpdated: r.snapshotsUpdated, retentionCurves: r.retentionCurves, discovered: r.discovered.length, warnings: r.warnings.length};
			} finally {
				syncRunning = false;
			}
		},
	});

	app.get('/api/youtube/status', ctx.handler(() => ({...youtubeStatus(), setupDoc: SETUP_DOC, lastSync: lastSync()})));
	app.post(
		'/api/youtube/connect',
		ctx.handler(async () => {
			loadGoogleClient(); // plain-English error before starting anything
			const key = crypto.randomBytes(8).toString('hex');
			const urlP = new Promise<string>((resolve, reject) => {
				urlWaiters.set(key, resolve);
				setTimeout(() => {
					urlWaiters.delete(key);
					reject(new PipelineError('The sign-in helper did not start. Try "Connect" again.'));
				}, 15_000).unref();
			});
			const job = ctx.startJob('youtube-connect', {params: {key}});
			return {jobId: job.id, url: await urlP};
		}),
	);
	app.post('/api/youtube/disconnect', ctx.handler(() => disconnectYouTube()));
	app.get('/api/youtube/sync', ctx.handler(() => lastSync() ?? {missing: true}));
	app.post(
		'/api/youtube/sync',
		ctx.handler((req) => {
			const b = parseBody(SyncBody, req);
			const st = youtubeStatus();
			if (!st.connected) throw new PipelineError(st.reason);
			return {jobId: ctx.startJob('youtube-sync', {params: {days: b.days ?? null}}).id};
		}),
	);

	app.get(
		'/api/episodes/:id/youtube',
		ctx.handler((req) => {
			const g = uploadGates(id(req), {useRecommendedTitle: req.query.useRecommendedTitle === '1'});
			return {...g, upload: loadUploadRecord(id(req)), status: youtubeStatus()};
		}),
	);
	app.post(
		'/api/episodes/:id/youtube/upload',
		ctx.handler(async (req) => {
			const b = parseBody(UploadBody, req);
			const opts = {privacy: b.privacy as 'private' | 'unlisted' | 'public', publishAt: b.publishAt || undefined, force: !!b.force, useRecommendedTitle: !!b.useRecommendedTitle};
			if (b.dryRun) return uploadEpisode(id(req), {...opts, dryRun: true});
			const existing = loadUploadRecord(id(req));
			if (existing && !opts.force) throw new PipelineError(`This episode is already on YouTube: ${existing.url}. Nothing was uploaded.`);
			const g = uploadGates(id(req), {useRecommendedTitle: opts.useRecommendedTitle});
			const blocked = g.gates.filter((x) => !x.ok);
			if (blocked.length) throw new PipelineError(`Not ready to upload yet — ${blocked.length} thing(s) to do first:`, blocked.map((x) => `${x.label}: ${x.detail} → ${x.fix ?? ''}`));
			return {jobId: ctx.startJob('youtube-upload', {episodeId: id(req), params: opts}).id};
		}),
	);

	// Automatic daily analytics sync while connected.
	if (process.env.IT_YOUTUBE_AUTO_SYNC !== '0' && !autoTimer) {
		const tick = () => {
			try {
				if (syncRunning || !youtubeStatus().connected) return;
				const last = lastSync();
				if (last && last.syncedAt.slice(0, 10) === new Date().toISOString().slice(0, 10)) return;
				ctx.startJob('youtube-sync', {params: {auto: true}});
			} catch {
				/* try again next hour */
			}
		};
		autoTimer = setTimeout(function again() {
			tick();
			autoTimer = setTimeout(again, 60 * 60_000);
			autoTimer.unref();
		}, 2 * 60_000);
		autoTimer.unref();
	}
}
