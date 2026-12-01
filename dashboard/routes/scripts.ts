/**
 * Script versions API — namespaces /api/episodes/:id/scripts… and /api/episodes/:id/scripts-diff (versions, variants, fact-diff, A/B compare, apply).
 *
 *   GET  /api/episodes/:id/scripts                 index + full versions + current (identical to episode.json) + ai status
 *   GET  /api/episodes/:id/scripts/:vid            one version
 *   POST /api/episodes/:id/scripts/snapshot        capture episode.json (deduplicated)
 *   POST /api/episodes/:id/scripts/variant         {mode, targetSeconds?, baseVersionId?, ai?}
 *   PUT  /api/episodes/:id/scripts                 {scenes, label, parentId} → new manual draft
 *   PUT  /api/episodes/:id/scripts/:vid            {scenes, label?, notes?} → update a draft (approved → 400)
 *   POST /api/episodes/:id/scripts/:vid/approve    {by, note}
 *   POST /api/episodes/:id/scripts/:vid/apply      writes episode.json after snapshotting the current script
 *   GET  /api/episodes/:id/scripts-diff?a=&b=      per-scene diff, metric deltas, fact diff
 */
import type {Express} from 'express';
import {z} from 'zod';
import {ScriptScene} from '../../intel/schema';
import {PipelineError} from '../../pipeline/log';
import {aiStatus} from '../../pipeline/intel/ai';
import {
	allVersions,
	applyVersion,
	approveVersion,
	createVersion,
	currentVersionId,
	diffVersions,
	getVersion,
	listVersions,
	makeVariant,
	snapshotEpisode,
	updateDraft,
} from '../../pipeline/intel/scripts';
import type {RouteContext} from '../context';

const VariantBody = z.object({
	mode: z.enum(['compress', 'suspense', 'clarity', 'visual', 'drama']),
	targetSeconds: z.coerce.number().positive().optional(),
	baseVersionId: z.string().nullable().optional(),
	ai: z.boolean().optional(),
});
const DraftBody = z.object({scenes: z.array(ScriptScene).min(1), label: z.string().default('Manual edit'), parentId: z.string().nullable().optional(), notes: z.string().optional()});
const UpdateBody = z.object({scenes: z.array(ScriptScene).min(1), label: z.string().optional(), notes: z.string().optional()});
const ApproveBody = z.object({by: z.string().min(1), note: z.string().optional()});

const parse = <T>(schema: z.ZodType<T, any, any>, body: unknown): T => {
	const r = schema.safeParse(body ?? {});
	if (!r.success) throw new PipelineError('Invalid request body.', r.error.issues.map((i) => `${i.path.join('.') || '(body)'}: ${i.message}`));
	return r.data;
};

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const {handler} = ctx;
	const id = (req: {params: Record<string, unknown>}) => String(req.params.id);

	app.get(
		'/api/episodes/:id/scripts',
		handler((req) => {
			const ix = listVersions(id(req));
			return {...ix, versions: allVersions(id(req)), current: currentVersionId(id(req)), ai: aiStatus()};
		}),
	);
	app.get(
		'/api/episodes/:id/scripts-diff',
		handler((req) => {
			const a = String(req.query.a ?? '');
			const b = String(req.query.b ?? '');
			if (!a || !b) throw new PipelineError('Pass two version ids: ?a=<versionId>&b=<versionId>.');
			return diffVersions(id(req), a, b);
		}),
	);
	app.post('/api/episodes/:id/scripts/snapshot', handler((req) => snapshotEpisode(id(req), {createdBy: 'editor', ...(req.body?.label ? {label: String(req.body.label)} : {})})));
	app.post(
		'/api/episodes/:id/scripts/variant',
		handler(async (req) => {
			const b = parse(VariantBody, req.body);
			return makeVariant(id(req), b.mode, {baseVersionId: b.baseVersionId ?? null, targetSeconds: b.targetSeconds, ai: !!b.ai});
		}),
	);
	app.put(
		'/api/episodes/:id/scripts',
		handler((req) => {
			const b = parse(DraftBody, req.body);
			return createVersion(id(req), {scenes: b.scenes, origin: 'manual', label: b.label, parentId: b.parentId ?? null, createdBy: 'editor', ...(b.notes ? {notes: b.notes} : {}), changes: ['Manual draft from the dashboard.']});
		}),
	);
	app.get('/api/episodes/:id/scripts/:vid', handler((req) => getVersion(id(req), String(req.params.vid))));
	app.put(
		'/api/episodes/:id/scripts/:vid',
		handler((req) => {
			const b = parse(UpdateBody, req.body);
			return updateDraft(id(req), String(req.params.vid), b.scenes, {label: b.label, notes: b.notes});
		}),
	);
	app.post(
		'/api/episodes/:id/scripts/:vid/approve',
		handler((req) => {
			const b = parse(ApproveBody, req.body);
			return approveVersion(id(req), String(req.params.vid), b.by, b.note);
		}),
	);
	app.post('/api/episodes/:id/scripts/:vid/apply', handler((req) => applyVersion(id(req), String(req.params.vid), {by: req.body?.by ? String(req.body.by) : undefined})));
}
