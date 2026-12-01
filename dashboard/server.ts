/**
 * Local production dashboard server.
 * Serves the React client, the public assets and episode files, and exposes
 * the pipeline as a small JSON API with live job progress via Server-Sent Events.
 */
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {type Request, type Response} from 'express';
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
import {PipelineError, log, setLogSink} from '../pipeline/log';
import {buildClient} from './build';

type JobType = 'produce' | 'preview' | 'narrate' | 'subtitles' | 'render' | 'thumbnail' | 'qc' | 'docs';
interface JobEvent {
	type: 'log' | 'progress' | 'step' | 'done' | 'error';
	data: unknown;
	t: number;
}
interface Job {
	id: string;
	episodeId: string;
	type: JobType;
	status: 'running' | 'done' | 'error';
	startedAt: number;
	finishedAt?: number;
	events: JobEvent[];
	listeners: Set<Response>;
	error?: {message: string; details: string[]};
}

const jobs = new Map<string, Job>();
let running: Job | null = null;

const emit = (job: Job, type: JobEvent['type'], data: unknown) => {
	const ev = {type, data, t: Date.now()};
	if (type !== 'progress') job.events.push(ev);
	else {
		const last = job.events[job.events.length - 1];
		if (last?.type === 'progress') job.events[job.events.length - 1] = ev;
		else job.events.push(ev);
	}
	for (const res of job.listeners) res.write(`data: ${JSON.stringify(ev)}\n\n`);
};

const startJob = (episodeId: string, type: JobType, opts: {force?: boolean}) => {
	if (running) throw new PipelineError(`Another job is running (${running.type} on ${running.episodeId}). Wait for it to finish.`);
	const job: Job = {id: crypto.randomUUID().slice(0, 8), episodeId, type, status: 'running', startedAt: Date.now(), events: [], listeners: new Set()};
	jobs.set(job.id, job);
	running = job;
	setLogSink((line) => emit(job, 'log', line));
	const onRenderProgress = (p: unknown) => emit(job, 'progress', p);
	(async () => {
		const ep = () => loadEpisode(episodeId);
		switch (type) {
			case 'produce':
				await produce(episodeId, {force: opts.force, onStep: (s, st) => emit(job, 'step', {step: s, state: st}), onRenderProgress, onNarrationProgress: (p) => emit(job, 'progress', {narration: p})});
				break;
			case 'preview':
				await produce(episodeId, {preview: true, skip: ['thumbnail', 'qc'], onStep: (s, st) => emit(job, 'step', {step: s, state: st}), onRenderProgress});
				break;
			case 'narrate': {
				const e = ep();
				const m = await narrate(e, {force: opts.force, onProgress: (p) => emit(job, 'progress', {narration: p})});
				buildSubtitles(e, m);
				break;
			}
			case 'subtitles': {
				const e = ep();
				const m = loadManifest(episodeId);
				if (!m) throw new PipelineError('Narrate first.');
				buildSubtitles(e, m);
				break;
			}
			case 'render':
				await renderEpisode(ep(), {onProgress: onRenderProgress});
				break;
			case 'thumbnail':
				await renderThumbnails(ep());
				break;
			case 'qc':
				await runQc(ep());
				break;
			case 'docs': {
				const e = ep();
				writeReports(e, loadResearch(episodeId, e.research.file));
				break;
			}
		}
	})()
		.then(() => {
			job.status = 'done';
			emit(job, 'done', {seconds: (Date.now() - job.startedAt) / 1000});
		})
		.catch((e: unknown) => {
			job.status = 'error';
			job.error = e instanceof PipelineError ? {message: e.message, details: e.details} : {message: (e as Error).message, details: ((e as Error).stack ?? '').split('\n').slice(1, 8)};
			emit(job, 'error', job.error);
			log.error(job.error.message);
		})
		.finally(() => {
			job.finishedAt = Date.now();
			running = null;
			setLogSink(null);
			for (const res of job.listeners) res.end();
			job.listeners.clear();
		});
	return job;
};

const fileInfo = (p: string) => (fs.existsSync(p) ? {exists: true, mtime: fs.statSync(p).mtimeMs, size: fs.statSync(p).size} : {exists: false});

const handler =
	(fn: (req: Request, res: Response) => unknown | Promise<unknown>) =>
	async (req: Request, res: Response) => {
		try {
			const out = await fn(req, res);
			if (!res.headersSent) res.json(out ?? {ok: true});
		} catch (e) {
			const err = e instanceof PipelineError ? {error: e.message, details: e.details} : {error: (e as Error).message, details: []};
			if (!res.headersSent) res.status(400).json(err);
		}
	};

const openPath = (p: string) => {
	const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
	try {
		spawn(cmd, [p], {detached: true, stdio: 'ignore'}).on('error', () => undefined).unref();
		return true;
	} catch {
		return false;
	}
};

export const startDashboard = async (port = 4400) => {
	await buildClient();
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
			const job = startJob(String(req.params.id), req.body.type as JobType, {force: !!req.body.force});
			return {jobId: job.id};
		}),
	);

	app.get('/api/jobs', handler(() => ({running: running && {id: running.id, type: running.type, episodeId: running.episodeId}, recent: [...jobs.values()].slice(-10).map((j) => ({id: j.id, type: j.type, episodeId: j.episodeId, status: j.status, startedAt: j.startedAt, finishedAt: j.finishedAt, error: j.error}))})));

	app.get('/api/jobs/:id/events', (req, res) => {
		const job = jobs.get(String(req.params.id));
		if (!job) return void res.status(404).end();
		res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});
		for (const ev of job.events) res.write(`data: ${JSON.stringify(ev)}\n\n`);
		if (job.status !== 'running') return void res.end();
		job.listeners.add(res);
		req.on('close', () => job.listeners.delete(res));
	});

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

	app.use((_req, res) => res.sendFile(path.join(dist, 'index.html')));

	await new Promise<void>((resolve) => app.listen(port, '127.0.0.1', () => resolve()));
	log.ok(`Dashboard running at http://localhost:${port}`);
};
