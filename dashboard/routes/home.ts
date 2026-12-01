/**
 * Studio home API — namespace /api/studio… (overview of episodes, pipeline status, next actions).
 *
 *   GET /api/studio/status → studioStatus() (episodes with stage/next/retention/QC; story, video and experiment counts)
 */
import type {Express} from 'express';
import {studioStatus} from '../../pipeline/intel/studio';
import type {RouteContext} from '../context';

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	app.get(
		'/api/studio/status',
		ctx.handler(() => studioStatus()),
	);
}
