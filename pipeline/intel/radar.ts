/**
 * FEATURE: Story Radar — story discovery, measured signals, opportunity scoring and episode creation.
 * Owner: Story Radar workstream. Data: workspace/stories/<id>.json, workspace/config/scoring.json.
 * Rule: saturation/competition stays "unknown" unless measured.
 *
 * The opportunity score (intel/opportunity.ts) is decision support for picking the next story,
 * not a virality prediction. Discovery sources are documented in docs/STORY_RADAR.md.
 */
import fs from 'node:fs';
import {z} from 'zod';
import {CRITERIA, CRITERION_INFO, DEFAULT_WEIGHTS, autoAssess, eventYear, extractMoneyFigures, mergeAssessments, outranks, resolveWeights, scoreCandidate, suggestWeights, type WeightSuggestion} from '../../intel/opportunity';
import {
	StoryCandidate,
	ScoringWeights,
	type CandidateSource,
	type Confidence,
	type CriterionAssessment,
	type OpportunityCriterion,
	type OpportunityScore,
	type Provenance,
	type StoryCandidateInput,
} from '../../intel/schema';
import {nowIso, slugify} from '../../intel/text';
import {createEpisode, listEpisodes, loadEpisodeRaw} from '../episodes';
import {PipelineError, log} from '../log';
import {episodePaths, readJson, rel, writeJson} from '../paths';
import {aiStatus, briefMarkdown, generateStructured, writeBrief} from './ai';
import {inferCategory} from './discovery/build';
import {generateCandidates, measureSignals, parseSources, type DiscoveryProgress} from './discovery/index';
import {secUserAgent} from './discovery/sec';
import {youtubeKeyStatus} from './discovery/youtube';
import {workspacePaths} from './paths';
import {listModels, readModel, readModelOr, removeModel, writeModel} from './store';

/* ================================================================ CRUD */

/** Every valid story candidate (invalid files are skipped; see listModels for diagnostics). */
export function listStories(): StoryCandidate[] {
	return listModels(workspacePaths.stories, StoryCandidate, {model: 'StoryCandidate'}).items;
}

/** One story candidate. Throws when missing or invalid. */
export function getStory(id: string): StoryCandidate {
	return readModel(workspacePaths.story(id), StoryCandidate, {model: 'StoryCandidate'});
}

/** True when a candidate file exists. */
export const storyExists = (id: string): boolean => fs.existsSync(workspacePaths.story(id));

/** Create or replace a candidate (stamps timestamps). */
export function saveStory(c: StoryCandidateInput): StoryCandidate {
	const now = nowIso();
	let createdAt = c.createdAt;
	if (storyExists(c.id)) {
		try {
			createdAt = getStory(c.id).createdAt;
		} catch {
			/* replace an invalid file */
		}
	}
	return writeModel(workspacePaths.story(c.id), StoryCandidate, {...c, createdAt: createdAt || now, updatedAt: now});
}

/** Patch a candidate (signals and assessments merge one level deep; the id cannot change). Auto assessments are recomputed; editor/AI ones are kept. */
export function updateStory(id: string, patch: Partial<StoryCandidateInput>): StoryCandidate {
	const cur = getStory(id);
	if (patch.id && patch.id !== id) throw new PipelineError(`Cannot change a story id (${id} → ${patch.id}); create a new candidate instead.`);
	const next: StoryCandidateInput = {
		...cur,
		...patch,
		id,
		signals: patch.signals ? {...cur.signals, ...patch.signals} : cur.signals,
		assessments: patch.assessments ? {...cur.assessments, ...patch.assessments} : cur.assessments,
		createdAt: cur.createdAt,
	};
	return saveStory(autoAssessStory(next));
}

/** Delete a candidate file. */
export function deleteStory(id: string): boolean {
	return removeModel(workspacePaths.story(id));
}

/** Record an assessment for one opportunity criterion. */
export function assessStory(
	id: string,
	criterion: OpportunityCriterion,
	a: {score: number; rationale: string; evidence?: string[]; source?: Provenance; confidence?: Confidence},
): StoryCandidate {
	if (!CRITERIA.includes(criterion)) throw new PipelineError(`Unknown criterion "${criterion}".`, [`Valid: ${CRITERIA.join(', ')}`]);
	if (!Number.isFinite(a.score) || a.score < 0 || a.score > 5) throw new PipelineError(`Score must be between 0 and 5 (got ${a.score}).`);
	if (!a.rationale?.trim()) throw new PipelineError('An assessment needs a rationale (why this score?).');
	const source: Provenance = a.source ?? 'editor';
	const cur = getStory(id);
	const prev = cur.assessments[criterion];
	if (prev && !outranks(source, prev.source)) throw new PipelineError(`${CRITERION_INFO[criterion].label} already has an ${prev.source} assessment; an ${source} assessment cannot replace it.`);
	if (criterion === 'saturation' && source === 'auto' && cur.signals.saturation.status !== 'measured') throw new PipelineError('Saturation can only be auto-assessed from a measured signal.');
	const entry: CriterionAssessment = {
		score: Math.round(a.score * 10) / 10,
		rationale: a.rationale.trim(),
		evidence: a.evidence ?? [],
		source,
		confidence: a.confidence ?? (source === 'editor' ? 'medium' : 'low'),
		updatedAt: nowIso(),
	};
	return saveStory({...cur, assessments: {...cur.assessments, [criterion]: entry}});
}

/** Remove one assessment (e.g. to fall back to the auto heuristic). */
export function clearAssessment(id: string, criterion: OpportunityCriterion): StoryCandidate {
	const cur = getStory(id);
	const next = {...cur.assessments};
	delete next[criterion];
	return saveStory({...cur, assessments: mergeAssessments(next, autoAssess(cur))});
}

/** Re-run the auto heuristics; editor/AI/imported assessments are kept untouched. */
export function autoAssessStory(c: StoryCandidateInput | StoryCandidate): StoryCandidateInput {
	const parsed = StoryCandidate.parse({...c, createdAt: c.createdAt ?? nowIso(), updatedAt: c.updatedAt ?? nowIso()});
	return {...c, assessments: mergeAssessments(parsed.assessments, autoAssess(parsed))};
}

/** Set a candidate's workflow status. */
export function setStoryStatus(id: string, status: StoryCandidate['status'], note?: string): StoryCandidate {
	const cur = getStory(id);
	const notes = note?.trim() ? `${cur.notes ? `${cur.notes}\n` : ''}[${nowIso().slice(0, 10)}] ${status}: ${note.trim()}` : cur.notes;
	return saveStory({...cur, status, notes});
}

/* ================================================================ scoring & weights */

/** Weighted opportunity score over the assessed criteria. */
export function scoreStory(c: StoryCandidate, weights?: ScoringWeights): OpportunityScore {
	return scoreCandidate(c, (weights ?? loadWeights()).weights);
}

const defaultWeights = (): ScoringWeights => ({version: 1, weights: {...DEFAULT_WEIGHTS}, updatedAt: nowIso(), note: 'Default weights (see docs/STORY_RADAR.md for the rationale).', history: []});

/** Current scoring weights (workspace/config/scoring.json, defaults when absent). */
export function loadWeights(): ScoringWeights {
	const w = readModelOr(workspacePaths.scoring, ScoringWeights, defaultWeights, {model: 'ScoringWeights'});
	return {...w, weights: resolveWeights(w.weights)};
}

/** Save new weights, appending the previous set to history with `reason`. */
export function saveWeights(weights: Record<string, number>, reason: string): ScoringWeights {
	if (!reason?.trim()) throw new PipelineError('Changing weights needs a reason (it is kept in the history).');
	const bad = Object.entries(weights).filter(([k, v]) => !CRITERIA.includes(k as OpportunityCriterion) || typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 5);
	if (bad.length) throw new PipelineError('Invalid weights.', bad.map(([k, v]) => `${k}=${v}: criteria are ${CRITERIA.join(', ')}; values 0..5`));
	const cur = loadWeights();
	const next: ScoringWeights = {
		version: 1,
		weights: resolveWeights({...cur.weights, ...weights}),
		updatedAt: nowIso(),
		note: reason.trim(),
		history: [...cur.history, {at: nowIso(), weights: cur.weights, reason: reason.trim()}].slice(-50),
	};
	return writeModel(workspacePaths.scoring, ScoringWeights, next);
}

/** Produced stories with a measured outcome ("viewed" % of the latest analytics snapshot), for suggestWeights. */
export async function weightOutcomeRows(): Promise<Array<{storyId: string; scores: Partial<Record<OpportunityCriterion, number>>; outcome: number}>> {
	const produced = listStories().filter((s) => s.episodeId);
	if (!produced.length) return [];
	let videos: Array<{episodeId?: string; snapshots: Array<{viewedPct?: number}>}> = [];
	try {
		videos = (await import('./analytics')).listVideos();
	} catch {
		return [];
	}
	const rows: Array<{storyId: string; scores: Partial<Record<OpportunityCriterion, number>>; outcome: number}> = [];
	for (const s of produced) {
		const v = videos.find((x) => x.episodeId === s.episodeId);
		const last = v?.snapshots.filter((x) => typeof x.viewedPct === 'number').at(-1);
		if (!last) continue;
		const scores: Partial<Record<OpportunityCriterion, number>> = {};
		for (const k of CRITERIA) if (s.assessments[k]) scores[k] = s.assessments[k].score;
		rows.push({storyId: s.id, scores, outcome: last.viewedPct!});
	}
	return rows;
}

/** Weight suggestion from produced stories' outcomes (advisory; insufficient-data below n = 8). */
export async function weightSuggestion(): Promise<WeightSuggestion> {
	return suggestWeights(await weightOutcomeRows(), loadWeights().weights);
}

/* ================================================================ discovery */

/** Which discovery sources can run right now, and why not. */
export function radarStatus(): {sources: Array<{id: string; available: boolean; note: string}>; ai: ReturnType<typeof aiStatus>} {
	const sec = secUserAgent();
	const yt = youtubeKeyStatus();
	return {
		sources: [
			{id: 'wikipedia', available: true, note: 'MediaWiki category members + intro extracts + Wikimedia page views (discovery only; reference source).'},
			{id: 'newspapers', available: true, note: 'Library of Congress Chronicling America page hits (US newspapers ≈1756–1963; slow, ~30 s per query).'},
			{id: 'sec', available: !!sec.ua, note: sec.ua ? 'SEC litigation releases RSS (allegations unless stated).' : sec.reason},
			{id: 'youtube', available: yt.present, note: yt.present ? `YouTube Data API key found in ${yt.env}; saturation is measured (approximate totalResults).` : `Saturation stays unknown — set ${yt.env} to a YouTube Data API v3 key to measure it.`},
		],
		ai: aiStatus(),
	};
}

/** Episodes that exist (or are linked from stories), with subject/title for the "already produced" check. */
function knownEpisodes(): Array<{id: string; title?: string; subject?: string}> {
	const out: Array<{id: string; title?: string; subject?: string}> = [];
	for (const e of listEpisodes()) {
		let subject: string | undefined;
		try {
			subject = (loadEpisodeRaw(e.id) as {meta?: {subject?: string}}).meta?.subject;
		} catch {
			subject = undefined;
		}
		out.push({id: e.id, title: e.title, subject});
	}
	return out;
}

const applySignals = (c: StoryCandidateInput, signals: Partial<StoryCandidate['signals']>): StoryCandidateInput => ({
	...c,
	signals: {saturation: {status: 'unknown'}, ...(c.signals ?? {}), ...signals},
});

/** Discover candidates from public sources (wikipedia, chronicling-america, sec …). */
export async function discoverStories(opts: {sources: string[]; limit?: number; categories?: string[]}): Promise<{added: string[]; updated: string[]; skipped: string[]; errors: string[]}> {
	return runDiscovery(opts);
}

/** discoverStories with a progress callback (used by the dashboard job). */
export async function runDiscovery(opts: {sources: string[]; limit?: number; categories?: string[]}, progress?: (p: DiscoveryProgress) => void): Promise<{added: string[]; updated: string[]; skipped: string[]; errors: string[]}> {
	const {sources, unknown} = parseSources(opts.sources.length ? opts.sources : ['wikipedia', 'newspapers']);
	if (unknown.length) throw new PipelineError(`Unknown discovery source(s): ${unknown.join(', ')}`, ['Valid: wikipedia, newspapers (chronicling-america), sec, youtube']);
	const limit = Math.max(1, Math.min(200, Math.round(opts.limit ?? 40)));
	const existing = listStories();
	const episodes = [...knownEpisodes(), ...existing.filter((s) => s.episodeId).map((s) => ({id: s.episodeId!, title: s.title, subject: s.subject}))];
	const added: string[] = [];
	const updated: string[] = [];
	const generators = sources.filter((s) => s === 'wikipedia' || s === 'sec');
	const signalSources = sources.filter((s) => s === 'wikipedia' || s === 'newspapers' || s === 'youtube');
	log.step(`Story Radar discovery · ${sources.join(', ')} · limit ${limit}`);

	const gen = generators.length ? await generateCandidates({sources: generators, limit, categories: opts.categories, existing, episodes, onProgress: progress}) : {fresh: [], skipped: [], errors: []};
	const errors = [...gen.errors];
	// Signals: for new candidates when a generator ran; otherwise refresh existing open candidates.
	const targets: StoryCandidateInput[] = generators.length ? gen.fresh : existing.filter((s) => !['rejected', 'archived'].includes(s.status)).slice(0, limit);
	if (targets.length && signalSources.length) {
		log.info(`Measuring ${signalSources.join(', ')} signals for ${targets.length} candidate(s)…`);
		const measured = await measureSignals(targets as StoryCandidate[], signalSources, {onProgress: progress});
		for (const [i, t] of targets.entries()) {
			const m = measured.get(t.id);
			if (!m) continue;
			targets[i] = applySignals(t, m.signals);
			for (const e of m.errors) errors.push(`${t.id}: ${e}`);
		}
	}
	for (const t of targets) {
		try {
			const saved = saveStory(autoAssessStory(t));
			(generators.length ? added : updated).push(saved.id);
		} catch (e) {
			errors.push(`${t.id}: ${(e as Error).message}`);
		}
	}
	progress?.({phase: 'done', progress: 1});
	log.ok(`Discovery: ${added.length} added, ${updated.length} updated, ${gen.skipped.length} skipped, ${errors.length} error(s).`);
	return {added, updated, skipped: gen.skipped, errors};
}

/** Re-measure a candidate's external signals (page views, archive hits, saturation when measurable). */
export async function refreshSignals(id: string): Promise<StoryCandidate> {
	const c = getStory(id);
	const m = (await measureSignals([c], ['wikipedia', 'newspapers', 'youtube'])).get(id)!;
	for (const e of m.errors) log.warn(`${id}: ${e}`);
	const sat = m.signals.saturation;
	// keep a previous measurement if this run could not measure
	if (sat?.status === 'unknown' && c.signals.saturation.status === 'measured') delete m.signals.saturation;
	return saveStory(autoAssessStory(applySignals(c, m.signals)));
}

/* ================================================================ manual candidates & episodes */

/** Add a manual candidate (auto-assessed). */
export function addStory(input: {title: string; subject?: string; category: StoryCandidate['category']; summary?: string; year?: number; date?: string; id?: string; sources?: CandidateSource[]; tags?: string[]; notes?: string}): StoryCandidate {
	if (!input.title?.trim()) throw new PipelineError('A story needs a title.');
	const id = input.id ?? slugify(input.title, 48);
	if (storyExists(id)) throw new PipelineError(`Story "${id}" already exists.`);
	const at = nowIso();
	const c: StoryCandidateInput = {
		id,
		title: input.title.trim(),
		subject: (input.subject ?? input.title).trim(),
		category: input.category,
		summary: input.summary?.trim() ?? '',
		...(input.year ? {year: input.year} : {}),
		...(input.date ? {date: input.date} : input.year ? {date: String(input.year)} : {}),
		sources: input.sources ?? [],
		discovery: {source: 'manual', at},
		tags: input.tags ?? [],
		notes: input.notes,
		createdAt: at,
		updatedAt: at,
	};
	return saveStory(autoAssessStory(c));
}

const mapResearchType = (t: string): CandidateSource['type'] =>
	(({primary: 'primary', official: 'official', court: 'court', regulator: 'regulator', contemporaneous: 'news', news: 'news', secondary: 'news', memoir: 'book', book: 'book', academic: 'academic', reference: 'reference', data: 'data'}) as Record<string, CandidateSource['type']>)[t] ?? 'other';

/**
 * Candidate for an episode that already exists (e.g. barings-leeson): built from its
 * episode.json meta and research.json sources, status 'produced', auto-assessed.
 */
export function storyFromEpisode(episodeId: string, storyId?: string): StoryCandidate {
	const raw = loadEpisodeRaw(episodeId) as {meta?: {title?: string; subject?: string; description?: string; hook?: string; period?: string; tags?: string[]}; story?: {storyId?: string}};
	const meta = raw.meta ?? {};
	const research = (() => {
		try {
			return readJson<{sources?: Array<{title: string; url?: string; publisher?: string; type: string; reliability?: string}>}>(episodePaths(episodeId).research);
		} catch {
			return {sources: []};
		}
	})();
	const id = storyId ?? raw.story?.storyId ?? slugify(episodeId, 48);
	const text = `${meta.title ?? ''} ${meta.subject ?? ''} ${meta.description ?? ''} ${(meta.tags ?? []).join(' ')}`;
	const {category, secondary} = inferCategory(`${meta.subject ?? ''} ${(meta.tags ?? []).join(' ')}`, text, 'financial-disaster');
	const figures = extractMoneyFigures(meta.description ?? '');
	const top = [...figures].sort((a, b) => b.amount - a.amount)[0];
	const year = eventYear(meta.description ?? '');
	const at = nowIso();
	const prev = storyExists(id) ? getStory(id) : null;
	const c: StoryCandidateInput = {
		id,
		title: meta.title ?? episodeId,
		subject: meta.subject ?? meta.title ?? episodeId,
		...(year ? {year} : {}),
		...(meta.period ? {date: meta.period} : year ? {date: String(year)} : {}),
		category,
		secondaryCategories: secondary,
		summary: meta.description ?? '',
		...(top ? {magnitude: {amount: top.amount, currency: top.currency, display: top.display, basis: 'nominal' as const, note: `from episode ${episodeId} description (research-backed episode)`}} : {}),
		...(meta.hook ? {potentialHook: meta.hook} : {}),
		sources: (research.sources ?? []).map((s) => ({
			title: s.title,
			url: s.url,
			publisher: s.publisher,
			type: mapResearchType(s.type),
			reliability: (['high', 'medium', 'low'].includes(s.reliability ?? '') ? s.reliability : 'medium') as CandidateSource['reliability'],
		})),
		visualMaterial: [],
		discovery: {source: 'episode', ref: episodeId, at},
		signals: prev?.signals ?? {saturation: {status: 'unknown'}},
		assessments: prev?.assessments ?? {},
		status: 'produced',
		episodeId,
		tags: ['episode', ...(meta.tags ?? []).slice(0, 6)],
		createdAt: prev?.createdAt ?? at,
		updatedAt: at,
	};
	return saveStory(autoAssessStory(c));
}

/** Create an episode from an approved story and link them. */
export function createEpisodeFromStory(storyId: string, episodeId: string): {episodeId: string; dir: string} {
	const c = getStory(storyId);
	if (c.episodeId) throw new PipelineError(`Story "${storyId}" is already linked to episode "${c.episodeId}".`);
	if (['rejected', 'archived', 'produced', 'in-production'].includes(c.status)) throw new PipelineError(`Story "${storyId}" is ${c.status}; approve it first.`);
	if (c.status !== 'approved') log.warn(`Story "${storyId}" is ${c.status}, not approved — creating the episode anyway.`);
	const dir = createEpisode(episodeId, c.title);
	const file = episodePaths(episodeId).episode;
	const ep = readJson<Record<string, any>>(file);
	ep.story = {...(ep.story ?? {}), storyId};
	ep.meta = {...(ep.meta ?? {}), subject: c.subject};
	if (c.potentialHook) ep.meta.hook = c.potentialHook;
	writeJson(file, ep);
	saveStory({...c, status: 'in-production', episodeId});
	log.ok(`Created ${rel(dir)} from story ${storyId}. Research every fact in research.json before writing scenes.`);
	return {episodeId, dir};
}

/* ================================================================ enrichment (AI / brief) */

/** Fields an editor or AI fills; facts must come from the candidate's own material. */
export const Enrichment = z.object({
	centralConflict: z.string().describe('Who is against whom/what, in one sentence, using only facts in the material.'),
	coreTwist: z.string().describe('The documented reveal or reversal, or "" if the material has none.'),
	stakes: z.string().describe('Who stood to lose what, from the material only.'),
	potentialHook: z.string().describe('A one-line factual hook (max 16 words) built only from the material.'),
	potentialEnding: z.string().describe('A closing line or loop-back idea, factual, from the material only.'),
	humanSignificance: z.string().describe('Why a person should care, without new facts.'),
	complexity: z.enum(['low', 'medium', 'high']),
	assessments: z
		.array(z.object({criterion: z.enum(['hook', 'stakes', 'curiosity', 'simplicity', 'twist', 'visual', 'emotion', 'uniqueness', 'relevance']), score: z.number().min(0).max(5), rationale: z.string()}))
		.describe('Editorial 0..5 judgements; never saturation, magnitude or sourceQuality.'),
	needsVerification: z.array(z.string()).describe('Statements in the material that must be checked in primary sources.'),
});
export type Enrichment = z.infer<typeof Enrichment>;

const ENRICH_SYSTEM = `You are an editorial assistant for INTERESTING TRADES, a documentary YouTube Shorts channel about true financial-history stories.
Rules: use ONLY facts present in the material provided. Never add names, numbers, dates, quotes or outcomes that are not in it.
Distinguish allegation, charge, conviction and settlement exactly as the material does. If something is unclear, leave the field as "" and list it under needsVerification.
Scores are editorial judgements 0..5 (5 = strongest opportunity), not predictions of views.`;

const enrichPrompt = (c: StoryCandidate) =>
	[
		`Story candidate: ${c.title} (subject: ${c.subject}; category: ${c.category}${c.year ? `; year: ${c.year}` : ''}).`,
		'',
		'Material (the only facts you may use):',
		c.summary || '(no summary)',
		...(c.magnitude?.display ? [`Stated figure: ${c.magnitude.display} (${c.magnitude.note ?? 'nominal'})`] : []),
		...(c.sources.length ? ['', 'Known sources:', ...c.sources.map((s) => `- ${s.title}${s.publisher ? ` (${s.publisher})` : ''} [${s.type}, ${s.reliability}]`)] : []),
		'',
		'Fill the fields for a 45–60 second Short. Leave a field "" rather than inventing.',
	].join('\n');

const numbersIn = (s: string) => (s.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]+$/, '').replace(/,/g, '')).filter(Boolean);

/** Numbers in `text` that do not appear in the candidate's own material (integrity check). */
export function unsupportedNumbers(text: string, c: Pick<StoryCandidate, 'summary' | 'title' | 'subject' | 'magnitude' | 'year' | 'date'>): string[] {
	const material = `${c.title} ${c.subject} ${c.summary} ${c.magnitude?.display ?? ''} ${c.year ?? ''} ${c.date ?? ''}`;
	const have = new Set(numbersIn(material));
	return numbersIn(text).filter((n) => !have.has(n));
}

/** Apply an enrichment (AI or imported). Only empty fields are filled unless `overwrite`; fields with numbers not in the material are dropped. */
export function applyEnrichment(id: string, data: Enrichment, opts: {source?: 'ai' | 'imported'; overwrite?: boolean; model?: string} = {}): {story: StoryCandidate; fields: string[]; dropped: string[]} {
	const parsed = Enrichment.parse(data);
	const c = getStory(id);
	const source = opts.source ?? 'ai';
	const next: StoryCandidateInput = {...c};
	const fields: string[] = [];
	const dropped: string[] = [];
	for (const k of ['centralConflict', 'coreTwist', 'stakes', 'potentialHook', 'potentialEnding', 'humanSignificance'] as const) {
		const v = parsed[k]?.trim();
		if (!v) continue;
		const bad = unsupportedNumbers(v, c);
		if (bad.length) {
			dropped.push(`${k}: numbers not in the material (${bad.join(', ')})`);
			continue;
		}
		if (c[k] && !opts.overwrite) {
			dropped.push(`${k}: already filled (use overwrite)`);
			continue;
		}
		next[k] = v;
		fields.push(k);
	}
	if (!c.complexity || opts.overwrite) next.complexity = parsed.complexity;
	const assessments = {...c.assessments};
	for (const a of parsed.assessments) {
		const prev = assessments[a.criterion];
		if (prev && !outranks(source, prev.source)) {
			dropped.push(`${a.criterion}: ${prev.source} assessment kept`);
			continue;
		}
		assessments[a.criterion] = {score: a.score, rationale: a.rationale, evidence: [`${source === 'ai' ? `AI (${opts.model ?? 'model'})` : 'imported'} judgement from the quoted summary only`], source, confidence: 'low', updatedAt: nowIso()};
		fields.push(`assessment:${a.criterion}`);
	}
	next.assessments = assessments;
	const verify = parsed.needsVerification.filter(Boolean);
	const line = `[${nowIso().slice(0, 10)}] ${source} enrichment: ${fields.join(', ') || 'nothing applied'}${verify.length ? `. Verify: ${verify.join('; ')}` : ''}`;
	next.notes = c.notes ? `${c.notes}\n${line}` : line;
	next.tags = [...new Set([...(c.tags ?? []), `${source}-enriched`])];
	const story = saveStory(autoAssessStory(next));
	return {story, fields, dropped};
}

/** Enrich a candidate: with `ai`, ask the configured provider (manual → brief); without, write a brief for any assistant. */
export async function enrichStory(id: string, opts: {ai?: boolean; overwrite?: boolean} = {}): Promise<{status: 'applied' | 'brief'; fields: string[]; dropped: string[]; brief?: string; message: string}> {
	const c = getStory(id);
	const req = {
		task: `story-enrich-${id}`,
		system: ENRICH_SYSTEM,
		prompt: enrichPrompt(c),
		schema: Enrichment,
		importHint: `Save the JSON reply to a file and run \`npm run it -- story enrich ${id} --import <file>\`. Fields with numbers that are not in the material are rejected.`,
	};
	if (!opts.ai) {
		const file = writeBrief({episodeId: null}, req.task, briefMarkdown(req));
		return {status: 'brief', fields: [], dropped: [], brief: rel(file), message: `Brief written to ${rel(file)}.`};
	}
	try {
		const {data, model} = await generateStructured({...req, maxTokens: 4000, effort: 'medium'});
		const r = applyEnrichment(id, data, {source: 'ai', overwrite: opts.overwrite, model});
		return {status: 'applied', fields: r.fields, dropped: r.dropped, message: `AI enrichment applied (${model}).`};
	} catch (e) {
		if (e instanceof PipelineError && e.message.startsWith('manual provider')) {
			const file = e.message.replace(/^manual provider: brief written to /, '');
			return {status: 'brief', fields: [], dropped: [], brief: file, message: e.message};
		}
		throw e;
	}
}

/** Import an assistant's JSON reply for `enrichStory`. */
export function importEnrichment(id: string, file: string, overwrite = false): {story: StoryCandidate; fields: string[]; dropped: string[]} {
	let raw: unknown;
	try {
		raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/^```(json)?\s*|```\s*$/g, ''));
	} catch (e) {
		throw new PipelineError(`Could not read JSON from ${file}`, [(e as Error).message]);
	}
	const r = Enrichment.safeParse(raw);
	if (!r.success) throw new PipelineError('The reply does not match the enrichment schema.', r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
	return applyEnrichment(id, r.data, {source: 'imported', overwrite});
}
