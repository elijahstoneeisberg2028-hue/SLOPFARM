/**
 * Story Radar API — namespaces /api/stories… and /api/scoring… (story discovery, candidates, opportunity scoring).
 *
 *   GET  /api/stories                    candidates with computed scores, weights and source status
 *   GET  /api/stories/:id                one candidate + score
 *   POST /api/stories                    add a manual candidate
 *   PATCH /api/stories/:id               edit text fields (title, summary, hook, ending, …)
 *   POST /api/stories/:id/assess         {criterion, score, rationale, evidence?, confidence?, clear?} (editor)
 *   POST /api/stories/:id/status         {status, note?}
 *   POST /api/stories/:id/enrich         {ai?, overwrite?}
 *   POST /api/stories/:id/refresh        re-measure signals
 *   POST /api/stories/:id/produce        {episodeId}
 *   GET  /api/stories-compare?ids=a,b,c  pairwise comparisons against the first id
 *   GET/PUT /api/scoring/weights         {weights, reason}
 *   POST /api/stories/discover           {sources, limit, categories?} → {jobId}  (job 'story-discovery')
 */
import type {Express} from 'express';
import {z} from 'zod';
import {CRITERIA, CRITERION_INFO, DEFAULT_WEIGHTS, compareCandidates} from '../../intel/opportunity';
import {StoryCategory, StoryCandidate, type OpportunityCriterion} from '../../intel/schema';
import {PipelineError} from '../../pipeline/log';
import {
	addStory,
	assessStory,
	clearAssessment,
	createEpisodeFromStory,
	enrichStory,
	getStory,
	listStories,
	loadWeights,
	radarStatus,
	refreshSignals,
	runDiscovery,
	saveWeights,
	scoreStory,
	setStoryStatus,
	updateStory,
	weightSuggestion,
} from '../../pipeline/intel/radar';
import type {RouteContext} from '../context';

const parse = <T>(schema: z.ZodType<T, any, any>, body: unknown): T => {
	const r = schema.safeParse(body ?? {});
	if (!r.success) throw new PipelineError('Invalid request.', r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`));
	return r.data;
};

const AddBody = z.object({
	title: z.string().min(1),
	subject: z.string().optional(),
	category: StoryCategory,
	summary: z.string().optional(),
	year: z.number().int().optional(),
	sourceUrl: z.string().url().optional(),
	sourceType: z.enum(['primary', 'official', 'court', 'regulator', 'news', 'book', 'academic', 'reference', 'data', 'other']).default('other'),
});

const PatchBody = z
	.object({
		title: z.string().min(1),
		subject: z.string().min(1),
		summary: z.string(),
		date: z.string(),
		year: z.number().int().nullable(),
		category: StoryCategory,
		centralConflict: z.string(),
		coreTwist: z.string(),
		stakes: z.string(),
		potentialHook: z.string(),
		potentialEnding: z.string(),
		humanSignificance: z.string(),
		notes: z.string(),
		tags: z.array(z.string()),
		visualMaterial: z.array(z.string()),
		complexity: z.enum(['low', 'medium', 'high']),
		researchDifficulty: z.enum(['low', 'medium', 'high']),
		productionDifficulty: z.enum(['low', 'medium', 'high']),
		sources: StoryCandidate.shape.sources,
	})
	.partial();

const AssessBody = z.object({
	criterion: z.enum(CRITERIA as [OpportunityCriterion, ...OpportunityCriterion[]]),
	score: z.number().min(0).max(5).optional(),
	rationale: z.string().optional(),
	evidence: z.array(z.string()).optional(),
	confidence: z.enum(['low', 'medium', 'high']).optional(),
	clear: z.boolean().optional(),
});

const StatusBody = z.object({status: StoryCandidate.shape.status.removeDefault(), note: z.string().optional()});

const withScore = (c: StoryCandidate, weights = loadWeights()) => ({...c, score: scoreStory(c, weights)});

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	const {handler} = ctx;

	ctx.registerJob('story-discovery', {
		scope: 'global',
		exclusive: false,
		run: async ({params, emit}) => {
			const sources = Array.isArray(params.sources) ? (params.sources as string[]) : String(params.sources ?? 'wikipedia,newspapers').split(',');
			const limit = Number(params.limit ?? 40);
			const categories = Array.isArray(params.categories) && params.categories.length ? (params.categories as string[]) : undefined;
			emit('step', {step: 'discover', state: 'start'});
			const r = await runDiscovery({sources, limit, categories}, (p) => emit('progress', p));
			emit('step', {step: 'discover', state: 'done'});
			return r;
		},
	});

	app.get(
		'/api/stories',
		handler(() => {
			const weights = loadWeights();
			return {
				stories: listStories().map((c) => withScore(c, weights)),
				weights,
				criteria: CRITERIA.map((k) => ({id: k, ...CRITERION_INFO[k], defaultWeight: DEFAULT_WEIGHTS[k]})),
				categories: StoryCategory.options,
				status: radarStatus(),
			};
		}),
	);

	app.post(
		'/api/stories/discover',
		handler((req) => {
			const b = parse(z.object({sources: z.union([z.array(z.string()), z.string()]).default(['wikipedia', 'newspapers']), limit: z.number().int().min(1).max(200).default(40), categories: z.array(z.string()).optional()}), req.body);
			const sources = Array.isArray(b.sources) ? b.sources : b.sources.split(',');
			return {jobId: ctx.startJob('story-discovery', {params: {sources, limit: b.limit, categories: b.categories}}).id};
		}),
	);

	app.get('/api/stories/:id', handler((req) => withScore(getStory(String(req.params.id)))));

	app.post(
		'/api/stories',
		handler((req) => {
			const b = parse(AddBody, req.body);
			return withScore(addStory({title: b.title, subject: b.subject, category: b.category, summary: b.summary, year: b.year, sources: b.sourceUrl ? [{title: b.sourceUrl, url: b.sourceUrl, type: b.sourceType, reliability: 'medium'}] : []}));
		}),
	);

	app.patch(
		'/api/stories/:id',
		handler((req) => {
			const b = parse(PatchBody, req.body);
			const {year, ...rest} = b;
			return withScore(updateStory(String(req.params.id), {...rest, ...(year === null ? {year: undefined} : year !== undefined ? {year} : {})}));
		}),
	);

	app.post(
		'/api/stories/:id/assess',
		handler((req) => {
			const id = String(req.params.id);
			const b = parse(AssessBody, req.body);
			if (b.clear) return withScore(clearAssessment(id, b.criterion));
			if (b.score === undefined) throw new PipelineError('score is required (0..5).');
			return withScore(assessStory(id, b.criterion, {score: b.score, rationale: b.rationale ?? '', evidence: b.evidence, source: 'editor', confidence: b.confidence}));
		}),
	);

	app.post(
		'/api/stories/:id/status',
		handler((req) => {
			const b = parse(StatusBody, req.body);
			return withScore(setStoryStatus(String(req.params.id), b.status, b.note));
		}),
	);

	app.post(
		'/api/stories/:id/enrich',
		handler(async (req) => {
			const b = parse(z.object({ai: z.boolean().default(false), overwrite: z.boolean().default(false)}), req.body);
			const r = await enrichStory(String(req.params.id), b);
			return {...r, story: withScore(getStory(String(req.params.id)))};
		}),
	);

	app.post('/api/stories/:id/refresh', handler(async (req) => withScore(await refreshSignals(String(req.params.id)))));

	app.post(
		'/api/stories/:id/produce',
		handler((req) => {
			const b = parse(z.object({episodeId: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'lowercase letters, digits and hyphens')}), req.body);
			const r = createEpisodeFromStory(String(req.params.id), b.episodeId);
			return {...r, dir: undefined, story: withScore(getStory(String(req.params.id)))};
		}),
	);

	app.get(
		'/api/stories-compare',
		handler((req) => {
			const ids = String(req.query.ids ?? '').split(',').map((s) => s.trim()).filter(Boolean);
			if (ids.length < 2 || ids.length > 3) throw new PipelineError('Pass 2 or 3 story ids: ?ids=a,b[,c]');
			const weights = loadWeights();
			const stories = ids.map((id) => getStory(id));
			return {
				stories: stories.map((c) => withScore(c, weights)),
				comparisons: stories.slice(1).map((b) => compareCandidates(stories[0], b, weights.weights)),
			};
		}),
	);

	app.get('/api/scoring/weights', handler(async () => ({...loadWeights(), defaults: DEFAULT_WEIGHTS, suggestion: await weightSuggestion()})));

	app.put(
		'/api/scoring/weights',
		handler((req) => {
			const b = parse(z.object({weights: z.record(z.string(), z.number().min(0).max(5)), reason: z.string().min(1, 'a reason is required')}), req.body);
			return saveWeights(b.weights, b.reason);
		}),
	);
}
