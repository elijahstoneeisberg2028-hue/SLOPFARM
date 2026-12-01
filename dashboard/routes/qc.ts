/**
 * Editorial QC API — namespace /api/episodes/:id/qc… (categorised QC findings beyond the technical report).
 *
 *   GET /api/episodes/:id/qc → latest render/qc-report.json (legacy checks + categories, critical, recommendations),
 *                               or {missing: true} when QC has not run. QC itself runs as the existing `qc` job.
 */
import fs from 'node:fs';
import type {Express} from 'express';
import {episodePaths, readJson} from '../../pipeline/paths';
import type {QcReport} from '../../pipeline/qc';
import type {RouteContext} from '../context';

/** The latest QC report of an episode, or null. */
export function latestQc(id: string): QcReport | null {
	const f = episodePaths(id).qcJson;
	return fs.existsSync(f) ? readJson<QcReport>(f) : null;
}

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	app.get(
		'/api/episodes/:id/qc',
		ctx.handler((req) => {
			const r = latestQc(String(req.params.id));
			return r ? {...r, missing: false, categorised: !!r.categories} : {missing: true};
		}),
	);
}
