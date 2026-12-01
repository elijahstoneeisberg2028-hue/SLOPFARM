/**
 * Extensible background-job registry for the dashboard.
 *
 * Features register job types once (`registerJob`) and start them from routes
 * (`startJob`). Exclusive jobs (the default: renders, narration, anything GPU/CPU
 * heavy) run one at a time; non-exclusive jobs may run alongside them.
 * Progress is streamed to the browser over Server-Sent Events with the event
 * format `{type: 'log' | 'progress' | 'step' | 'done' | 'error', data, t}`.
 * Pipeline log lines are attributed to the job whose async context produced them.
 */
import {AsyncLocalStorage} from 'node:async_hooks';
import crypto from 'node:crypto';
import type {Request, Response} from 'express';
import {PipelineError, log, setLogSink} from '../pipeline/log';

/** Everything a job implementation receives. */
export interface JobContext {
	episodeId: string | null;
	params: Record<string, unknown>;
	force: boolean;
	emit: (type: 'log' | 'progress' | 'step', data: unknown) => void;
}

/** A registered job type. */
export interface JobDef {
	scope: 'episode' | 'global';
	/** Default true: only one exclusive job may run at a time (GPU/CPU heavy work). */
	exclusive?: boolean;
	run: (ctx: JobContext) => Promise<unknown>;
}

interface JobEvent {
	type: 'log' | 'progress' | 'step' | 'done' | 'error';
	data: unknown;
	t: number;
}

interface Job {
	id: string;
	episodeId: string | null;
	type: string;
	params: Record<string, unknown>;
	exclusive: boolean;
	status: 'running' | 'done' | 'error';
	startedAt: number;
	finishedAt?: number;
	events: JobEvent[];
	listeners: Set<Response>;
	result?: unknown;
	error?: {message: string; details: string[]};
}

const MAX_KEPT_JOBS = 50;
const registry = new Map<string, JobDef>();
const jobs = new Map<string, Job>();
const active = new Set<Job>();
const store = new AsyncLocalStorage<Job>();
let sinkInstalled = false;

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

const runningExclusive = (): Job | null => [...active].find((j) => j.exclusive) ?? null;

/** Route pipeline log lines to the job whose async context logged them (fallback: the running exclusive job). */
const installSink = () => {
	if (sinkInstalled) return;
	sinkInstalled = true;
	setLogSink((line) => {
		const job = store.getStore() ?? runningExclusive() ?? (active.size === 1 ? [...active][0] : null);
		if (job && active.has(job)) emit(job, 'log', line);
	});
};

const prune = () => {
	if (jobs.size <= MAX_KEPT_JOBS) return;
	for (const [id, j] of jobs) {
		if (jobs.size <= MAX_KEPT_JOBS) break;
		if (j.status !== 'running') jobs.delete(id);
	}
};

/** Register (or replace) a job type. Call at server start-up, typically from a routes/* `register` function. */
export function registerJob(type: string, def: JobDef): void {
	registry.set(type, def);
}

/** Registered job types with their scope, for diagnostics and the client. */
export const listJobTypes = () => [...registry.entries()].map(([type, d]) => ({type, scope: d.scope, exclusive: d.exclusive !== false}));

/**
 * Start a registered job in the background.
 * Throws PipelineError for an unknown type, a missing episode id on an episode job,
 * or when another exclusive job is already running.
 */
export function startJob(type: string, opts: {episodeId?: string | null; params?: Record<string, unknown>; force?: boolean}): {id: string} {
	const def = registry.get(type);
	if (!def) throw new PipelineError(`Unknown job type "${type}".`, [`Known types: ${[...registry.keys()].join(', ')}`]);
	const episodeId = opts.episodeId ?? null;
	if (def.scope === 'episode' && !episodeId) throw new PipelineError(`Job "${type}" needs an episode.`);
	const exclusive = def.exclusive !== false;
	const busy = exclusive ? runningExclusive() : null;
	if (busy) throw new PipelineError(`Another job is running (${busy.type} on ${busy.episodeId ?? 'the studio'}). Wait for it to finish.`);
	installSink();
	const job: Job = {id: crypto.randomUUID().slice(0, 8), episodeId: def.scope === 'episode' ? episodeId : null, type, params: opts.params ?? {}, exclusive, status: 'running', startedAt: Date.now(), events: [], listeners: new Set()};
	jobs.set(job.id, job);
	active.add(job);
	prune();
	const ctx: JobContext = {episodeId: job.episodeId, params: job.params, force: !!opts.force, emit: (t, data) => emit(job, t, data)};
	store
		.run(job, () => Promise.resolve().then(() => def.run(ctx)))
		.then((result) => {
			job.status = 'done';
			job.result = result;
			emit(job, 'done', {seconds: (Date.now() - job.startedAt) / 1000, ...(result !== undefined ? {result} : {})});
		})
		.catch((e: unknown) => {
			job.status = 'error';
			job.error = e instanceof PipelineError ? {message: e.message, details: e.details} : {message: (e as Error).message, details: ((e as Error).stack ?? '').split('\n').slice(1, 8)};
			emit(job, 'error', job.error);
			log.error(job.error.message);
		})
		.finally(() => {
			job.finishedAt = Date.now();
			active.delete(job);
			for (const res of job.listeners) res.end();
			job.listeners.clear();
		});
	return {id: job.id};
}

const summary = (j: Job) => ({id: j.id, type: j.type, episodeId: j.episodeId, status: j.status, startedAt: j.startedAt, finishedAt: j.finishedAt, error: j.error});

/**
 * Body of GET /api/jobs. `running` is the exclusive job in progress (or any running job),
 * `active` lists every running job, `recent` the last 10 jobs.
 */
export const jobsSnapshot = () => {
	const run = runningExclusive() ?? [...active][0] ?? null;
	return {
		running: run && {id: run.id, type: run.type, episodeId: run.episodeId},
		active: [...active].map((j) => ({id: j.id, type: j.type, episodeId: j.episodeId})),
		recent: [...jobs.values()].slice(-10).map(summary),
		types: listJobTypes(),
	};
};

/** Status and stored result of one job (null when unknown). */
export const getJob = (id: string) => {
	const j = jobs.get(id);
	return j ? {...summary(j), params: j.params, result: j.result} : null;
};

/** GET /api/jobs/:id/events — replay stored events, then stream live ones until the job ends. */
export const streamJobEvents = (req: Request, res: Response) => {
	const job = jobs.get(String(req.params.id));
	if (!job) return void res.status(404).end();
	res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});
	for (const ev of job.events) res.write(`data: ${JSON.stringify(ev)}\n\n`);
	if (job.status !== 'running') return void res.end();
	job.listeners.add(res);
	req.on('close', () => job.listeners.delete(res));
};
