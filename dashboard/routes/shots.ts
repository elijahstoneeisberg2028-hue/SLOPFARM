/**
 * Shot planning API — namespaces /api/episodes/:id/shots… and /api/episodes/:id/pacing… (shot plan, visual pacing reports).
 *
 *   GET  /api/episodes/:id/shots                 → {plan: ShotPlan | null, profiles, scenes (timeline), duration, profile (episode default)}
 *   POST /api/episodes/:id/shots/plan {profile?}  → ShotPlan (saved)
 *   GET  /api/episodes/:id/pacing                → {report: VisualPacingReport | null, render: {sampleFps, duration, stage} | null}
 *   POST /api/episodes/:id/pacing/analyze {render?, profile?}
 *        → VisualPacingReport (plan basis, synchronous) or {jobId} (job "visual-pacing" when render = true)
 * Job "visual-pacing" (scope episode, non-exclusive) returns {report summary, curve}.
 */
import type {Express, Request} from 'express';
import {z} from 'zod';
import type {RouteContext} from '../context';
import {PipelineError} from '../../pipeline/log';
import {PACING_PROFILES} from '../../intel/profiles';
import {analyzeVisualPacing, lastRenderAnalysis, loadShotPlan, loadVisualPacing, planShots} from '../../pipeline/intel/shots';
import {assertSafeId} from '../../pipeline/intel/paths';
import {loadStoryContext} from '../../pipeline/intel/load';

const ProfileBody = z.object({profile: z.enum(['cinematic', 'documentary', 'investigative', 'high-energy']).optional()}).passthrough();
const AnalyzeBody = ProfileBody.extend({render: z.boolean().optional()});

const idOf = (req: Request) => assertSafeId(String(req.params.id), 'episode id');
const parse = <T>(schema: z.ZodType<T, any, any>, body: unknown): T => {
	const r = schema.safeParse(body ?? {});
	if (!r.success) throw new PipelineError('Invalid request body', r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`));
	return r.data;
};
const curveOf = (id: string) => {
	const a = lastRenderAnalysis(id);
	return a ? {file: a.file, sampleFps: a.sampleFps, duration: a.duration, stage: a.stage, full: a.full} : null;
};

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	ctx.registerJob('visual-pacing', {
		scope: 'episode',
		exclusive: false,
		run: async ({episodeId, params, emit}) => {
			if (!episodeId) throw new PipelineError('visual-pacing needs an episode');
			emit('step', {step: 'analyse', state: 'start'});
			const report = await analyzeVisualPacing(episodeId, {render: params.render !== false, profile: typeof params.profile === 'string' ? params.profile : undefined});
			emit('step', {step: 'analyse', state: 'done'});
			return {basis: report.basis, metrics: report.metrics, staticSpans: report.staticSpans, findings: report.findings.length, curve: curveOf(episodeId)};
		},
	});

	app.get(
		'/api/episodes/:id/shots',
		ctx.handler((req) => {
			const id = idOf(req);
			const story = loadStoryContext(id);
			return {
				plan: loadShotPlan(id),
				profiles: Object.values(PACING_PROFILES),
				profile: story.profile.id,
				duration: story.duration,
				basis: story.basis,
				scenes: story.scenes.map((s) => ({sceneId: s.sceneId, visualType: s.visualType, role: s.role, start: s.start, end: s.end, narrationStart: s.narrationStart, narrationEnd: s.narrationEnd, text: s.text})),
			};
		}),
	);

	app.post(
		'/api/episodes/:id/shots/plan',
		ctx.handler((req) => planShots(idOf(req), {profile: parse(ProfileBody, req.body).profile})),
	);

	app.get(
		'/api/episodes/:id/pacing',
		ctx.handler((req) => {
			const id = idOf(req);
			return {report: loadVisualPacing(id), render: curveOf(id)};
		}),
	);

	app.post(
		'/api/episodes/:id/pacing/analyze',
		ctx.handler(async (req) => {
			const id = idOf(req);
			const body = parse(AnalyzeBody, req.body);
			if (body.render) {
				const {id: jobId} = ctx.startJob('visual-pacing', {episodeId: id, params: {render: true, ...(body.profile ? {profile: body.profile} : {})}});
				return {jobId};
			}
			return analyzeVisualPacing(id, {profile: body.profile});
		}),
	);
}
