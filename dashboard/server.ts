/**
 * Local production dashboard server.
 * Serves the React client, the public assets and episode files, and exposes
 * the pipeline as a small JSON API with live job progress via Server-Sent Events.
 * Jobs live in ./jobs.ts (registry), shared route helpers in ./context.ts and
 * feature APIs in ./routes/* (registered before the SPA fallback).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {Episode} from '../src/schema/episode';
import {Research} from '../src/schema/research';
import {computeTimeline} from '../src/lib/timeline';
import {SHOWCASE} from '../src/library/showcase';
import {EPISODES, PUBLIC, ROOT, episodePaths, readJson, writeJson, ensureDir} from '../pipeline/paths';
import {archiveEpisode, createEpisode, duplicateEpisode, importEpisode, listEpisodes, loadEpisode, loadResearch} from '../pipeline/episodes';
import {formatZodError, validateEpisode} from '../pipeline/validate';
import {explainPronunciation, dictionaryPaths, langOf, listStudioVoices, listVoices, loadManifest, manifestIsCurrent, narrate, studioReady, voiceTest} from '../pipeline/narrate';
import {buildSubtitles} from '../pipeline/subtitles';
import {renderEpisode, renderEpisodeFrame, renderThumbnails} from '../pipeline/render';
import {runQc} from '../pipeline/qc';
import {produce} from '../pipeline/produce';
import {writeReports} from '../pipeline/reports';
import {loadEpisodeData} from '../pipeline/data';
import {PipelineError, log} from '../pipeline/log';
import {buildClient} from './build';
import {getJob, jobsSnapshot, registerJob, startJob, streamJobEvents, type JobContext} from './jobs';
import {handler, openPath, type RouteContext} from './context';
import {registerFeatureRoutes} from './routes';

const fileInfo = (p: string) => (fs.existsSync(p) ? {exists: true, mtime: fs.statSync(p).mtimeMs, size: fs.statSync(p).size} : {exists: false});

const paramsOf = (body: any): Record<string, unknown> => (body?.params && typeof body.params === 'object' && !Array.isArray(body.params) ? body.params : {});

/** The core production jobs (behaviour identical to the original hard-coded switch). */
const registerCoreJobs = () => {
	const step = (ctx: JobContext) => (s: string, st: string) => ctx.emit('step', {step: s, state: st});
	const renderProgress = (ctx: JobContext) => (p: unknown) => ctx.emit('progress', p);
	const ep = (ctx: JobContext) => loadEpisode(ctx.episodeId!);
	registerJob('produce', {scope: 'episode', run: async (ctx) => void (await produce(ctx.episodeId!, {force: ctx.force, onStep: step(ctx), onRenderProgress: renderProgress(ctx), onNarrationProgress: (p) => ctx.emit('progress', {narration: p})}))});
	registerJob('preview', {scope: 'episode', run: async (ctx) => void (await produce(ctx.episodeId!, {preview: true, skip: ['thumbnail', 'qc'], onStep: step(ctx), onRenderProgress: renderProgress(ctx)}))});
	registerJob('narrate', {
		scope: 'episode',
		run: async (ctx) => {
			const e = ep(ctx);
			const m = await narrate(e, {force: ctx.force, onProgress: (p) => ctx.emit('progress', {narration: p})});
			buildSubtitles(e, m);
		},
	});
	registerJob('subtitles', {
		scope: 'episode',
		run: async (ctx) => {
			const e = ep(ctx);
			const m = loadManifest(ctx.episodeId!);
			if (!m) throw new PipelineError('Narrate first.');
			buildSubtitles(e, m);
		},
	});
	registerJob('render', {scope: 'episode', run: async (ctx) => void (await renderEpisode(ep(ctx), {onProgress: renderProgress(ctx)}))});
	registerJob('thumbnail', {scope: 'episode', run: async (ctx) => void (await renderThumbnails(ep(ctx)))});
	registerJob('qc', {scope: 'episode', run: async (ctx) => void (await runQc(ep(ctx)))});
	registerJob('docs', {
		scope: 'episode',
		run: async (ctx) => {
			const e = ep(ctx);
			writeReports(e, loadResearch(ctx.episodeId!, e.research.file));
		},
	});
};

export const startDashboard = async (port = 4400) => {
	await buildClient();
	registerCoreJobs();
	const app = express();
	app.use(express.json({limit: '20mb'}));
	const dist = path.join(ROOT, 'dashboard', 'dist');
	app.use('/public/episodes', express.static(EPISODES, {fallthrough: false}));
	app.use('/public', express.static(PUBLIC));
	app.use('/files', express.static(EPISODES));
	app.use('/out', express.static(path.join(ROOT, 'out')));
	app.use('/', express.static(dist));

	app.get('/api/episodes', handler(() => listEpisodes()));
	app.post('/api/episodes', handler((req) => ({dir: createEpisode(req.body.id, req.body.title)})));
	app.post('/api/episodes/:id/duplicate', handler((req) => ({dir: duplicateEpisode(String(req.params.id), req.body.newId)})));
	app.post('/api/episodes/:id/archive', handler((req) => ({dir: archiveEpisode(String(req.params.id))})));
	app.post(
		'/api/import',
		handler((req) => {
			const tmp = path.join(ROOT, '.cache', 'import');
			ensureDir(tmp);
			const ef = path.join(tmp, 'episode.json');
			writeJson(ef, req.body.episode);
			let rf: string | undefined;
			if (req.body.research) {
				rf = path.join(tmp, 'research.json');
				writeJson(rf, req.body.research);
			}
			return {dir: importEpisode(ef, rf, !!req.body.overwrite)};
		}),
	);

	app.get(
		'/api/episodes/:id',
		handler((req) => {
			const id = String(req.params.id);
			const p = episodePaths(id);
			const raw = readJson(p.episode);
			const parsed = Episode.safeParse(raw);
			const manifest = loadManifest(id);
			let research: unknown = null;
			let researchErrors: string[] = [];
			if (fs.existsSync(p.research)) {
				research = readJson(p.research);
				const r = Research.safeParse(research);
				if (!r.success) researchErrors = formatZodError(r.error);
			}
			const timeline = parsed.success ? computeTimeline(parsed.data, manifest) : null;
			return {
				id,
				raw,
				episode: parsed.success ? parsed.data : null,
				schemaErrors: parsed.success ? [] : formatZodError(parsed.error),
				research,
				researchErrors,
				manifest,
				narrationCurrent: parsed.success ? manifestIsCurrent(parsed.data, manifest) : null,
				timeline: timeline && {fps: timeline.fps, totalFrames: timeline.totalFrames, scenes: timeline.scenes.map((s) => ({id: s.id, from: s.from, durationInFrames: s.durationInFrames}))},
				files: {
					video: fileInfo(p.video),
					preview: fileInfo(p.preview),
					thumbnail: fileInfo(path.join(p.thumbnail, 'thumbnail.jpg')),
					thumbnailWide: fileInfo(path.join(p.thumbnail, 'thumbnail-wide.jpg')),
					srt: fileInfo(path.join(p.subtitles, `${id}.srt`)),
					researchMd: fileInfo(p.researchMd),
					sourcesHtml: fileInfo(p.sourcesHtml),
					scriptMd: fileInfo(p.scriptMd),
					qcMd: fileInfo(p.qcMd),
					contactSheet: fileInfo(path.join(p.render, 'contact-sheet.jpg')),
				},
				qc: fs.existsSync(p.qcJson) ? readJson(p.qcJson) : null,
				renderReport: fs.existsSync(p.renderReport) ? readJson(p.renderReport) : null,
			};
		}),
	);

	app.get(
		'/api/episodes/:id/props',
		handler((req) => {
			const ep = loadEpisode(String(req.params.id));
			return {episode: ep, manifest: loadManifest(ep.id), data: loadEpisodeData(ep)};
		}),
	);

	app.put(
		'/api/episodes/:id',
		handler((req) => {
			const id = String(req.params.id);
			const raw = req.body;
			if (raw?.id !== id) throw new PipelineError(`The "id" field must stay "${id}".`);
			writeJson(episodePaths(id).episode, raw);
			return validateEpisode(id);
		}),
	);

	app.put(
		'/api/episodes/:id/research',
		handler((req) => {
			const id = String(req.params.id);
			const r = Research.safeParse(req.body);
			if (!r.success) throw new PipelineError('Research JSON does not match the schema.', formatZodError(r.error));
			const ep = loadEpisode(id);
			writeJson(path.join(episodePaths(id).dir, ep.research.file), req.body);
			return validateEpisode(id);
		}),
	);

	app.post(
		'/api/episodes/:id/review',
		handler((req) => {
			const id = String(req.params.id);
			const ep = loadEpisode(id);
			const file = path.join(episodePaths(id).dir, ep.research.file);
			const raw = readJson<{claims: Array<{id: string; review?: unknown}>}>(file);
			const ids: string[] = req.body.claimIds;
			for (const c of raw.claims)
				if (ids.includes(c.id))
					c.review = {status: req.body.status, reviewer: req.body.reviewer || 'editor', date: new Date().toISOString().slice(0, 10), ...(req.body.notes ? {notes: req.body.notes} : {})};
			writeJson(file, raw);
			return {ok: true};
		}),
	);

	app.get('/api/episodes/:id/validate', handler((req) => validateEpisode(String(req.params.id))));

	app.post(
		'/api/episodes/:id/frame',
		handler(async (req) => {
			const ep = loadEpisode(String(req.params.id));
			const frame = Math.max(0, Math.round(Number(req.body.seconds ?? 0) * ep.format.fps));
			const out = path.join(episodePaths(ep.id).render, 'stills', `frame-${frame}.jpg`);
			await renderEpisodeFrame(ep, frame, out, 1);
			return {url: `/files/${ep.id}/render/stills/frame-${frame}.jpg?t=${Date.now()}`};
		}),
	);

	app.post(
		'/api/episodes/:id/jobs',
		handler((req) => {
			const job = startJob(String(req.body.type), {episodeId: String(req.params.id), params: paramsOf(req.body), force: !!req.body.force});
			return {jobId: job.id};
		}),
	);
	app.post(
		'/api/jobs',
		handler((req) => {
			const job = startJob(String(req.body.type), {episodeId: req.body.episodeId ? String(req.body.episodeId) : null, params: paramsOf(req.body), force: !!req.body.force});
			return {jobId: job.id};
		}),
	);

	app.get('/api/jobs', handler(() => jobsSnapshot()));
	app.get(
		'/api/jobs/:id',
		handler((req) => {
			const j = getJob(String(req.params.id));
			if (!j) throw new PipelineError(`Unknown job "${req.params.id}".`);
			return j;
		}),
	);
	app.get('/api/jobs/:id/events', streamJobEvents);

	app.get('/api/voices', handler(() => ({voices: listVoices(), studio: listStudioVoices(), studioReady: studioReady()})));
	app.post(
		'/api/voice-test',
		handler(async (req) => {
			const {engine = 'chatterbox', voice = engine === 'kokoro' ? 'bm_george' : 'gb-male', model = 'turbo', speed = 1, text = 'In 1995, one trader brought down a bank that had stood since 1762.'} = req.body;
			const key = crypto.createHash('sha1').update(JSON.stringify([engine, voice, model, speed, text])).digest('hex').slice(0, 12);
			const out = path.join(ROOT, 'out', 'voice-tests', `${key}.wav`);
			const r = fs.existsSync(out) ? {duration: 0} : await voiceTest({text, voice, speed: Number(speed), out, engine, model, lang: String(voice).startsWith('a') || String(voice).startsWith('us') ? 'en-us' : 'en-gb'});
			return {url: `/out/voice-tests/${key}.wav`, duration: r.duration};
		}),
	);
	app.post(
		'/api/pronounce',
		handler((req) => {
			const ep = req.body.episodeId ? loadEpisode(req.body.episodeId) : null;
			return {rows: explainPronunciation(req.body.text, ep ? dictionaryPaths(ep) : [path.join(ROOT, 'pronunciation', 'global.json')], ep ? langOf(ep) : 'en-gb')};
		}),
	);
	app.post(
		'/api/open',
		handler((req) => {
			const id = String(req.body.id);
			const p = episodePaths(id);
			const target = req.body.which === 'render' ? p.render : p.dir;
			return {opened: openPath(target), path: target};
		}),
	);
	app.get('/api/library', handler(() => ({episode: SHOWCASE, manifest: null, data: {}})));

	const ctx: RouteContext = {handler, registerJob, startJob, openPath};
	registerFeatureRoutes(app, ctx);

	app.use((_req, res) => res.sendFile(path.join(dist, 'index.html')));

	await new Promise<void>((resolve) => app.listen(port, '127.0.0.1', () => resolve()));
	log.ok(`Dashboard running at http://localhost:${port}`);
};
