/**
 * Packaging API — namespaces /api/episodes/:id/packaging… and /api/episodes/:id/publish… (titles, covers, loop ending, publish prep).
 *
 *   GET  /api/episodes/:id/packaging            → Packaging + {recommendations, claims, ai}
 *   POST /api/episodes/:id/packaging/prepare    {ai?, covers?} → {jobId} (job 'packaging': renders cover stills, exclusive)
 *   POST /api/episodes/:id/packaging/titles     {text, strategy, claims?} → Packaging
 *   POST /api/episodes/:id/packaging/select     {what: title|cover|thumbnail, optionId, reason?, by?} → Packaging
 *   GET  /api/episodes/:id/loop                 → LoopAnalysis (computed fresh; stored when packaging exists)
 *   POST /api/episodes/:id/publish/prepare      → {metadata, checklist}
 *   GET  /api/episodes/:id/publish              → {metadata, checklist} | {missing: true}
 */
import type {Express, Request} from 'express';
import {z} from 'zod';
import {TitleStrategy} from '../../intel/schema';
import {addTitle, analyzeLoop, loadPackaging, loadPublish, packagingRecommendations, preparePackaging, preparePublish, selectPackaging} from '../../pipeline/intel/packaging';
import {claimIndex, parseBody} from './hooks';
import type {RouteContext} from '../context';

const PrepareBody = z.object({ai: z.boolean().optional(), covers: z.boolean().optional()}).default({});
const TitleBody = z.object({text: z.string().min(1), strategy: TitleStrategy, claims: z.array(z.string()).optional(), rationale: z.string().optional()});
const SelectBody = z.object({what: z.enum(['title', 'cover', 'thumbnail']), optionId: z.string().min(1), reason: z.string().optional(), by: z.string().optional()});

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const id = (req: Request) => String(req.params.id);

	ctx.registerJob('packaging', {
		scope: 'episode',
		exclusive: true,
		run: async ({episodeId, params}) => {
			const pkg = await preparePackaging(String(episodeId), {ai: params.ai === true, covers: params.covers !== false});
			const rec = packagingRecommendations(pkg);
			return {titles: pkg.titles.length, covers: pkg.covers.length, recommendedTitle: rec.title?.text ?? null, loop: pkg.loop?.score ?? null};
		},
	});

	app.get(
		'/api/episodes/:id/packaging',
		ctx.handler((req) => {
			const pkg = loadPackaging(id(req));
			const rec = packagingRecommendations(pkg);
			return {...pkg, recommendations: {title: rec.title?.id ?? null, cover: rec.cover?.id ?? null, thumbnail: rec.thumbnail?.id ?? null}, claims: claimIndex(id(req))};
		}),
	);
	app.post(
		'/api/episodes/:id/packaging/prepare',
		ctx.handler((req) => {
			const b = parseBody(PrepareBody, req);
			return {jobId: ctx.startJob('packaging', {episodeId: id(req), params: {ai: !!b.ai, covers: b.covers !== false}}).id};
		}),
	);
	app.post('/api/episodes/:id/packaging/titles', ctx.handler((req) => addTitle(id(req), {...parseBody(TitleBody, req), source: 'editor'})));
	app.post(
		'/api/episodes/:id/packaging/select',
		ctx.handler((req) => {
			const b = parseBody(SelectBody, req);
			return selectPackaging(id(req), b.what, b.optionId, {by: b.by ?? 'editor', reason: b.reason});
		}),
	);
	app.get('/api/episodes/:id/loop', ctx.handler((req) => analyzeLoop(id(req))));
	app.post(
		'/api/episodes/:id/publish/prepare',
		ctx.handler(async (req) => {
			await preparePublish(id(req));
			return loadPublish(id(req));
		}),
	);
	app.get('/api/episodes/:id/publish', ctx.handler((req) => loadPublish(id(req)) ?? {missing: true}));
}
