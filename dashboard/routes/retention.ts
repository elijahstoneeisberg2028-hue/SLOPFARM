/**
 * Retention API — namespaces /api/episodes/:id/retention… and /api/episodes/:id/structure…
 *
 *   GET  /api/episodes/:id/retention              → RetentionReport | null (cached)
 *   POST /api/episodes/:id/retention/analyze      {basis?: 'auto'|'estimate', profile?} → RetentionReport
 *   GET  /api/episodes/:id/structure?structure=&format=  → structure plan + {structures, formats, claims}
 */
import type {Express, Request} from 'express';
import {z} from 'zod';
import {DurationFormat, PacingProfileId, StructureId} from '../../intel/schema';
import {STRUCTURES} from '../../intel/structure';
import {FORMATS} from '../../intel/profiles';
import {PipelineError} from '../../pipeline/log';
import {analyzeEpisode, loadRetentionReport, structurePlan} from '../../pipeline/intel/retention';
import type {RouteContext} from '../context';
import {claimIndex, parseBody} from './hooks';

const AnalyzeBody = z.object({basis: z.enum(['auto', 'estimate']).optional(), profile: PacingProfileId.optional()}).default({});

const optional = <T>(schema: z.ZodType<T, any, any>, v: unknown, what: string): T | undefined => {
	if (v === undefined || v === '') return undefined;
	const r = schema.safeParse(v);
	if (!r.success) throw new PipelineError(`Unknown ${what} "${String(v)}".`);
	return r.data;
};

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const id = (req: Request) => String(req.params.id);
	app.get('/api/episodes/:id/retention', ctx.handler((req) => loadRetentionReport(id(req)) ?? null));
	app.post(
		'/api/episodes/:id/retention/analyze',
		ctx.handler((req) => {
			const b = parseBody(AnalyzeBody, req);
			return analyzeEpisode(id(req), {basis: b.basis ?? 'auto', profile: b.profile});
		}),
	);
	app.get(
		'/api/episodes/:id/structure',
		ctx.handler((req) => {
			const structure = optional(StructureId, req.query.structure, 'structure');
			const format = optional(DurationFormat, req.query.format, 'format');
			const plan = structurePlan(id(req), {structure, format, write: false});
			return {
				...plan,
				structures: Object.fromEntries(Object.entries(STRUCTURES).map(([k, v]) => [k, {label: v.label, description: v.description, whenToUse: v.whenToUse}])),
				formats: FORMATS,
				claims: claimIndex(id(req)),
			};
		}),
	);
}
