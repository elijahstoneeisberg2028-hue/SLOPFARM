/**
 * AI provider API — namespace /api/ai… (provider status).
 *
 *   GET /api/ai/status → {provider, available, model, reason}
 */
import type {Express} from 'express';
import {aiStatus} from '../../pipeline/intel/ai';
import type {RouteContext} from '../context';

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	app.get(
		'/api/ai/status',
		ctx.handler(() => aiStatus()),
	);
}
