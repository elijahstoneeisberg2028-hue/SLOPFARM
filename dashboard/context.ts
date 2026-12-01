/**
 * Shared server-side helpers handed to every feature route module (dashboard/routes/*).
 */
import {spawn} from 'node:child_process';
import type {Request, Response} from 'express';
import {PipelineError} from '../pipeline/log';
import type {registerJob, startJob} from './jobs';

/**
 * Wrap a route function: its return value is sent as JSON (`{ok: true}` when undefined),
 * a thrown PipelineError becomes `400 {error, details}`, any other error `400 {error, details: []}`.
 * If the function already wrote the response (files, streams) nothing else is sent.
 */
export const handler =
	(fn: (req: Request, res: Response) => unknown | Promise<unknown>) =>
	async (req: Request, res: Response): Promise<void> => {
		try {
			const out = await fn(req, res);
			if (!res.headersSent) res.json(out ?? {ok: true});
		} catch (e) {
			const err = e instanceof PipelineError ? {error: e.message, details: e.details} : {error: (e as Error).message, details: []};
			if (!res.headersSent) res.status(400).json(err);
		}
	};

/** Open a file or folder in the OS file manager / default app. Returns false if the launcher could not start. */
export const openPath = (p: string): boolean => {
	const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
	try {
		spawn(cmd, [p], {detached: true, stdio: 'ignore'}).on('error', () => undefined).unref();
		return true;
	} catch {
		return false;
	}
};

/** What every routes/* `register(app, ctx)` function receives. */
export interface RouteContext {
	handler: typeof handler;
	registerJob: typeof registerJob;
	startJob: typeof startJob;
	openPath: (p: string) => boolean;
}
