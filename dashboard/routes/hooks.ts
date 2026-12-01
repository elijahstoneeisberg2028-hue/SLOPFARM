/**
 * Hooks API — namespace /api/episodes/:id/hooks… (hook variants, evaluation, selection).
 *
 *   GET  /api/episodes/:id/hooks                      → HookSet + {ai, claims}
 *   POST /api/episodes/:id/hooks/generate             {ai?, replace?} → HookSet
 *   POST /api/episodes/:id/hooks                      {text, strategy, claims?, note?, visual?} → HookSet
 *   POST /api/episodes/:id/hooks/:hookId/select       {by?, reason?, createVersion?} → {set, versionId?}
 *   POST /api/episodes/:id/hooks/:hookId/status       {status} → HookSet
 */
import type {Express, Request} from 'express';
import {z} from 'zod';
import {HookStrategy} from '../../intel/schema';
import {claimsFromResearch} from '../../intel/facts';
import {loadEpisode, loadResearch} from '../../pipeline/episodes';
import {PipelineError} from '../../pipeline/log';
import {aiStatus} from '../../pipeline/intel/ai';
import {addHook, generateHooks, loadHookSet, selectHook, setHookStatus} from '../../pipeline/intel/hooks';
import type {RouteContext} from '../context';

const GenerateBody = z.object({ai: z.boolean().optional(), replace: z.boolean().optional()}).default({});
const AddBody = z.object({text: z.string().min(1), strategy: HookStrategy, claims: z.array(z.string()).optional(), note: z.string().optional(), visual: z.string().optional()});
const SelectBody = z.object({by: z.string().optional(), reason: z.string().optional(), createVersion: z.boolean().optional()}).default({});
const StatusBody = z.object({status: z.enum(['candidate', 'shortlisted', 'rejected'])});

/** Parse a request body or throw a readable PipelineError. */
export function parseBody<T>(schema: z.ZodType<T, any, any>, req: Request): T {
	const r = schema.safeParse(req.body ?? {});
	if (!r.success) throw new PipelineError('Invalid request body.', r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`));
	return r.data;
}

/** Claim id → {text, status} for hover chips (empty when research is missing). */
export function claimIndex(id: string): Record<string, {text: string; status: string}> {
	const out: Record<string, {text: string; status: string}> = {};
	try {
		const ep = loadEpisode(id);
		for (const c of claimsFromResearch(loadResearch(id, ep.research?.file ?? 'research.json'))) out[c.id] = {text: c.claim, status: c.status};
	} catch {
		/* no research */
	}
	return out;
}

const ai = () => {
	try {
		const s = aiStatus();
		return {available: s.available, provider: s.provider, reason: s.reason};
	} catch (e) {
		return {available: false, provider: 'none', reason: (e as Error).message};
	}
};

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const id = (req: Request) => String(req.params.id);
	app.get('/api/episodes/:id/hooks', ctx.handler((req) => ({...loadHookSet(id(req)), ai: ai(), claims: claimIndex(id(req))})));
	app.post(
		'/api/episodes/:id/hooks/generate',
		ctx.handler(async (req) => {
			const b = parseBody(GenerateBody, req);
			return generateHooks(id(req), {ai: b.ai, replace: b.replace});
		}),
	);
	app.post('/api/episodes/:id/hooks', ctx.handler((req) => addHook(id(req), {...parseBody(AddBody, req), source: 'editor'})));
	app.post('/api/episodes/:id/hooks/:hookId/select', ctx.handler((req) => selectHook(id(req), String(req.params.hookId), parseBody(SelectBody, req))));
	app.post('/api/episodes/:id/hooks/:hookId/status', ctx.handler((req) => setHookStatus(id(req), String(req.params.hookId), parseBody(StatusBody, req).status)));
}
