/**
 * INTERESTING TRADES — Story Intelligence data model.
 *
 * Single source of truth for every artefact of the retention engine:
 * hooks, script versions, retention/pacing reports, shot plans, packaging,
 * story candidates + opportunity scores, analytics, experiments and insights.
 *
 * This module is isomorphic (no Node APIs): it is imported by the CLI/pipeline,
 * the dashboard server AND the dashboard client.
 *
 * Integrity rules encoded here (see CLAUDE.md "Non-negotiable rules"):
 *  - Anything that states a fact (hook, title, script scene, thumbnail figure)
 *    carries the research claim ids it relies on (`claims`).
 *  - Every score records who produced it (`source`) and how sure we are
 *    (`confidence`); nothing is presented as a measurement unless measured.
 *  - Approved artefacts are immutable; changes create new versions.
 */
import {z} from 'zod';

export const INTEL_VERSION = 1;

/* ================================================================ common */

export const Confidence = z.enum(['low', 'medium', 'high']);
export type Confidence = z.infer<typeof Confidence>;

/** critical = objective failure that blocks delivery; major/minor = recommendations by weight; info = note. */
export const Severity = z.enum(['critical', 'major', 'minor', 'info']);
export type Severity = z.infer<typeof Severity>;

/** Who produced a value. `auto` = deterministic code in this repo, `ai` = a language model, `editor` = a human. */
export const Provenance = z.enum(['auto', 'editor', 'ai', 'imported']);
export type Provenance = z.infer<typeof Provenance>;

export const QcCategory = z.enum(['technical', 'research', 'story', 'retention', 'visual', 'packaging']);
export type QcCategory = z.infer<typeof QcCategory>;

/** One diagnostic produced by any analyzer. Rule ids are stable, dotted, lowercase: "hook.banned-opener". */
export const Finding = z.object({
	rule: z.string(),
	category: QcCategory,
	severity: Severity,
	message: z.string(),
	sceneId: z.string().optional(),
	/** Seconds on the final episode timeline [start, end]. */
	at: z.tuple([z.number(), z.number()]).optional(),
	evidence: z.array(z.string()).default([]),
	suggestion: z.string().optional(),
	/** true = editorial judgement (recommendation); false = objective, measured problem. */
	subjective: z.boolean().default(true),
});
export type Finding = z.infer<typeof Finding>;
export type FindingInput = z.input<typeof Finding>;

/** Per-criterion score with its reasoning. `value` is normalised 0..1. */
export const CriterionScore = z.object({
	criterion: z.string(),
	value: z.number().min(0).max(1),
	weight: z.number().min(0),
	reason: z.string(),
});
export type CriterionScore = z.infer<typeof CriterionScore>;

/* ================================================================ story roles & structures */

/**
 * Narrative role of a scene in a retention-engineered Short. The episode schema's
 * legacy `beat` values map onto these (see intel/structure.ts: roleForBeat).
 */
export const StoryRole = z.enum(['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff', 'cta', 'endcard']);
export type StoryRole = z.infer<typeof StoryRole>;

export const StructureId = z.enum([
	'investigation', // hook → context → escalation → turn → consequence → payoff
	'in-medias-res', // dramatic moment → rewind → escalation → turn → consequence → payoff
	'countdown', // deadline/clock drives escalation → turn at the deadline
	'mystery', // contradiction/unknown first; facts accumulate; reveal resolves it
	'rise-and-fall', // ascent → peak → collapse → consequence
	'two-truths', // two incompatible facts; story reconciles them
]);
export type StructureId = z.infer<typeof StructureId>;

export const DurationFormat = z.enum(['25-35', '35-45', '45-55', '55-60']);
export type DurationFormat = z.infer<typeof DurationFormat>;

export const PacingProfileId = z.enum(['cinematic', 'documentary', 'investigative', 'high-energy']);
export type PacingProfileId = z.infer<typeof PacingProfileId>;

/* ================================================================ hooks */

export const HookStrategy = z.enum([
	'consequence', // lead with the extraordinary consequence
	'mystery', // something that does not initially make sense
	'contradiction', // two facts that appear incompatible
	'money', // financial magnitude first
	'character', // an extraordinary person or decision
	'institutional', // how an organisation failed
	'question', // a genuinely compelling question
	'reveal', // a surprising documented fact
	'countdown', // an impending event / deadline
	'in-medias-res', // start at the most dramatic point
]);
export type HookStrategy = z.infer<typeof HookStrategy>;

export const HookCriterion = z.enum([
	'comprehension',
	'intrigue',
	'specificity',
	'surprise',
	'visual',
	'length',
	'delivery',
	'credibility',
	'relevance',
	'openLoop',
]);
export type HookCriterion = z.infer<typeof HookCriterion>;

export const Hook = z.object({
	id: z.string(),
	text: z.string().min(1),
	strategy: HookStrategy,
	/** Research claim ids that support every fact in the hook. */
	claims: z.array(z.string()).default([]),
	/** Suggested opening visual, e.g. "counter: £827M" or a visual type name. */
	visual: z.string().optional(),
	source: Provenance.default('auto'),
	note: z.string().optional(),
	status: z.enum(['candidate', 'shortlisted', 'selected', 'rejected']).default('candidate'),
	createdAt: z.string(),
});
export type Hook = z.infer<typeof Hook>;

export const RuleFlag = z.object({rule: z.string(), severity: Severity, message: z.string()});
export type RuleFlag = z.infer<typeof RuleFlag>;

export const HookEvaluation = z.object({
	hookId: z.string(),
	criteria: z.array(CriterionScore),
	/** Weighted total 0..100. */
	total: z.number(),
	rank: z.number().int(),
	flags: z.array(RuleFlag).default([]),
	strengths: z.array(z.string()).default([]),
	weaknesses: z.array(z.string()).default([]),
	explanation: z.string(),
	words: z.number().int(),
	estSeconds: z.number(),
	/** false when a critical flag (e.g. unverified claim, banned opener) disqualifies it. */
	eligible: z.boolean(),
});
export type HookEvaluation = z.infer<typeof HookEvaluation>;

export const Selection = z.object({
	id: z.string(),
	by: z.string(),
	at: z.string(),
	reason: z.string().optional(),
	/** true when the editor chose something other than the system recommendation. */
	override: z.boolean().default(false),
});
export type Selection = z.infer<typeof Selection>;

export const HookSet = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	updatedAt: z.string(),
	hooks: z.array(Hook).default([]),
	evaluations: z.array(HookEvaluation).default([]),
	recommendation: z.object({hookId: z.string(), reason: z.string()}).nullable().default(null),
	selection: Selection.nullable().default(null),
});
export type HookSet = z.infer<typeof HookSet>;

/* ================================================================ script versions */

export const ScriptScene = z.object({
	sceneId: z.string(),
	role: StoryRole.optional(),
	narration: z.string(),
	claims: z.array(z.string()).default([]),
	visualType: z.string().optional(),
	note: z.string().optional(),
});
export type ScriptScene = z.infer<typeof ScriptScene>;

export const FactItem = z.object({
	kind: z.enum(['number', 'date', 'name', 'quote']),
	value: z.string(),
	sceneId: z.string().optional(),
});
export type FactItem = z.infer<typeof FactItem>;

/** Fact-integrity comparison of a script against the research dossier (and its parent version). */
export const FactDiff = z.object({
	ok: z.boolean(),
	/** Facts present in this version but not in the parent. */
	added: z.array(FactItem).default([]),
	/** Facts present in the parent but dropped here. */
	removed: z.array(FactItem).default([]),
	/** Facts in this version that no verified/interpretation claim supports. Any entry makes ok=false. */
	unsupported: z.array(FactItem).default([]),
	/** Claim ids cited by the parent that no scene cites any more. */
	droppedClaims: z.array(z.string()).default([]),
	notes: z.array(z.string()).default([]),
});
export type FactDiff = z.infer<typeof FactDiff>;

export const ScriptOrigin = z.enum(['snapshot', 'compress', 'suspense', 'clarity', 'visual', 'drama', 'manual', 'ai', 'import', 'hook']);
export type ScriptOrigin = z.infer<typeof ScriptOrigin>;

export const ScriptVersion = z.object({
	version: z.literal(1).default(1),
	id: z.string(),
	episodeId: z.string(),
	label: z.string(),
	createdAt: z.string(),
	createdBy: Provenance,
	origin: ScriptOrigin,
	parentId: z.string().nullable().default(null),
	/** approved versions are immutable; edits create a new draft. */
	status: z.enum(['draft', 'approved', 'archived']).default('draft'),
	approval: z.object({by: z.string(), at: z.string(), note: z.string().optional()}).optional(),
	hookId: z.string().optional(),
	structure: StructureId.optional(),
	targetSeconds: z.number().optional(),
	scenes: z.array(ScriptScene).min(1),
	notes: z.string().optional(),
	metrics: z
		.object({words: z.number().int(), estSeconds: z.number(), actualSeconds: z.number().optional()})
		.optional(),
	factCheck: FactDiff.optional(),
	/** Human-readable list of what changed relative to the parent (compression log etc.). */
	changes: z.array(z.string()).default([]),
});
export type ScriptVersion = z.infer<typeof ScriptVersion>;

export const ScriptIndex = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	/** The version currently written into episode.json (null = episode.json edited outside the version system). */
	activeId: z.string().nullable().default(null),
	versions: z
		.array(z.object({id: z.string(), label: z.string(), origin: ScriptOrigin, status: z.enum(['draft', 'approved', 'archived']), createdAt: z.string(), parentId: z.string().nullable(), estSeconds: z.number().optional()}))
		.default([]),
});
export type ScriptIndex = z.infer<typeof ScriptIndex>;

/* ================================================================ retention analysis */

export const SentenceMetrics = z.object({
	sceneId: z.string(),
	index: z.number().int(),
	text: z.string(),
	/** Seconds on the episode timeline. */
	start: z.number(),
	end: z.number(),
	words: z.number().int(),
	syllables: z.number().int(),
	wps: z.number(),
	numbers: z.array(z.string()).default([]),
	dates: z.array(z.string()).default([]),
	names: z.array(z.string()).default([]),
	orgs: z.array(z.string()).default([]),
	passive: z.boolean().default(false),
	/** Count of entities/numbers/dates appearing for the first time in the episode. */
	newInfo: z.number().int(),
	/** 0..1 lexical overlap with earlier sentences. */
	repetition: z.number().min(0).max(1),
});
export type SentenceMetrics = z.infer<typeof SentenceMetrics>;

export const CuriosityLoop = z.object({
	id: z.string(),
	/** The unanswered question in plain words, e.g. "What was hidden in account 88888?" */
	question: z.string(),
	kind: z.enum(['explicit-question', 'mystery', 'contradiction', 'withheld-outcome', 'promise', 'tension']),
	opened: z.object({sceneId: z.string(), t: z.number(), text: z.string()}),
	resolved: z.object({sceneId: z.string(), t: z.number(), text: z.string()}).nullable().default(null),
	evidence: z.array(z.string()).default([]),
});
export type CuriosityLoop = z.infer<typeof CuriosityLoop>;

export const RoleSpan = z.object({sceneId: z.string(), role: StoryRole, start: z.number(), end: z.number(), inferred: z.boolean()});
export type RoleSpan = z.infer<typeof RoleSpan>;

export const LengthAdvice = z.object({
	recommended: DurationFormat,
	recommendedSeconds: z.tuple([z.number(), z.number()]),
	actualSeconds: z.number().nullable(),
	estimatedSeconds: z.number(),
	essentialBeats: z.number().int(),
	rationale: z.array(z.string()),
});
export type LengthAdvice = z.infer<typeof LengthAdvice>;

export const RetentionReport = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	generatedAt: z.string(),
	/** narration = actual generated audio timings; estimate = words-per-second estimate. */
	basis: z.enum(['narration', 'estimate']),
	profile: PacingProfileId,
	duration: z.number(),
	words: z.number().int(),
	wps: z.number(),
	hook: z.object({
		text: z.string(),
		seconds: z.number(),
		firstVisual: z.string(),
		strategy: HookStrategy.nullable(),
		score: z.number(),
	}),
	structure: z.object({template: StructureId.nullable(), roles: z.array(RoleSpan), notes: z.array(z.string()).default([])}),
	sentences: z.array(SentenceMetrics),
	curiosity: z.object({loops: z.array(CuriosityLoop), openAtEnd: z.number().int()}),
	/** Information density per window of the timeline. */
	density: z.array(z.object({t0: z.number(), t1: z.number(), newInfo: z.number(), numbers: z.number(), names: z.number()})),
	length: LengthAdvice,
	scores: z.object({
		overall: z.number(),
		opening: z.number(),
		momentum: z.number(),
		clarity: z.number(),
		curiosity: z.number(),
		payoff: z.number(),
		pacing: z.number(),
	}),
	findings: z.array(Finding),
});
export type RetentionReport = z.infer<typeof RetentionReport>;

/* ================================================================ pacing profiles */

export const PacingProfile = z.object({
	id: PacingProfileId,
	label: z.string(),
	description: z.string(),
	/** Seconds between meaningful visual changes. */
	changeInterval: z.object({min: z.number(), target: z.number(), max: z.number()}),
	/** Longest acceptable stretch without any meaningful visual change. */
	maxStaticSeconds: z.number(),
	sceneSeconds: z.object({min: z.number(), max: z.number()}),
	/** Max consecutive scenes sharing a visual type. */
	maxRepeatVisual: z.number().int(),
	transitions: z.object({perThirtySeconds: z.number(), preferred: z.array(z.string())}),
	camera: z.object({punchIns: z.boolean(), intensity: z.number().min(0).max(1)}),
	/** The hook must be fully spoken by this time (seconds). */
	hookMaxSeconds: z.number(),
	wps: z.object({min: z.number(), max: z.number()}),
});
export type PacingProfile = z.infer<typeof PacingProfile>;

/* ================================================================ visual pacing & shot planning */

export const VisualEventKind = z.enum(['scene', 'transition', 'reveal', 'camera', 'highlight', 'caption-page', 'frame-change']);
export const VisualEvent = z.object({
	t: z.number(),
	kind: VisualEventKind,
	source: z.enum(['plan', 'render']),
	/** 0..1 — how much of the frame changes. */
	magnitude: z.number().min(0).max(1),
	sceneId: z.string().optional(),
	label: z.string().optional(),
});
export type VisualEvent = z.infer<typeof VisualEvent>;

export const StaticSpan = z.object({start: z.number(), end: z.number(), seconds: z.number(), sceneId: z.string().optional()});
export type StaticSpan = z.infer<typeof StaticSpan>;

export const VisualPacingReport = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	generatedAt: z.string(),
	basis: z.enum(['plan', 'render', 'both']),
	profile: PacingProfileId,
	duration: z.number(),
	events: z.array(VisualEvent),
	staticSpans: z.array(StaticSpan),
	metrics: z.object({
		meaningfulChangesPer10s: z.number(),
		longestStaticSeconds: z.number(),
		avgSceneSeconds: z.number(),
		distinctVisualTypes: z.number().int(),
		maxAdjacentRepeat: z.number().int(),
		transitions: z.number().int(),
		textHeavyScenes: z.number().int(),
	}),
	findings: z.array(Finding),
});
export type VisualPacingReport = z.infer<typeof VisualPacingReport>;

export const ShotTechnique = z.enum([
	'chart',
	'price-move',
	'timeline',
	'map',
	'document',
	'ledger',
	'balance-sheet',
	'counter',
	'org-diagram',
	'building',
	'trading-floor',
	'headline',
	'court-document',
	'evidence',
	'arrow',
	'highlight',
	'kinetic',
	'timeline-compress',
	'calendar',
	'geo-move',
	'cause-effect',
	'structure',
	'split',
	'photo',
	'symbol',
	'mechanics',
	'metaphor',
	'reveal',
	'camera',
]);
export type ShotTechnique = z.infer<typeof ShotTechnique>;

export const VisualChange = z.enum(['cut', 'camera', 'reveal', 'highlight', 'typography', 'chart', 'evidence', 'composition', 'transition']);
export type VisualChange = z.infer<typeof VisualChange>;

export const Shot = z.object({
	id: z.string(),
	sceneId: z.string(),
	/** Seconds from the scene's narration start. */
	start: z.number(),
	duration: z.number(),
	technique: ShotTechnique,
	/** Existing episode Visual type to use, or "camera"/"highlight" for in-scene changes. */
	visualType: z.string(),
	change: VisualChange,
	description: z.string(),
	rationale: z.string(),
	/** Narration words that trigger the change. */
	trigger: z.string().optional(),
	/** Suggested (partial) visual params; never contains invented facts — values come from claims/narration. */
	params: z.record(z.string(), z.unknown()).optional(),
	claims: z.array(z.string()).default([]),
	priority: z.enum(['core', 'optional']).default('core'),
});
export type Shot = z.infer<typeof Shot>;

export const ShotPlan = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	generatedAt: z.string(),
	profile: PacingProfileId,
	shots: z.array(Shot),
	/** Scene-level visual swaps the planner recommends. */
	sceneSuggestions: z
		.array(z.object({sceneId: z.string(), current: z.string(), suggested: z.string(), reason: z.string(), params: z.record(z.string(), z.unknown()).optional()}))
		.default([]),
	variety: z.object({distinctTechniques: z.number().int(), maxRepeat: z.number().int(), avgShotSeconds: z.number(), changesPer10s: z.number()}),
	findings: z.array(Finding).default([]),
});
export type ShotPlan = z.infer<typeof ShotPlan>;

/* ================================================================ packaging */

export const TitleStrategy = z.enum(['curiosity-gap', 'specific-number', 'contradiction', 'character', 'consequence', 'question', 'how', 'label']);
export type TitleStrategy = z.infer<typeof TitleStrategy>;

export const DiscoverySurface = z.enum(['shortsFeed', 'search', 'browse', 'channelPage']);
export type DiscoverySurface = z.infer<typeof DiscoverySurface>;

export const OptionEvaluation = z.object({
	criteria: z.array(CriterionScore),
	total: z.number(),
	flags: z.array(RuleFlag).default([]),
	explanation: z.string(),
	eligible: z.boolean(),
	/** 0..1 fit per discovery surface (how the option behaves where it is shown). */
	surfaces: z.record(z.string(), z.number()).default({}),
});
export type OptionEvaluation = z.infer<typeof OptionEvaluation>;

export const TitleOption = z.object({
	id: z.string(),
	text: z.string().min(1),
	strategy: TitleStrategy,
	claims: z.array(z.string()).default([]),
	source: Provenance.default('auto'),
	rationale: z.string().optional(),
	evaluation: OptionEvaluation.optional(),
	status: z.enum(['candidate', 'shortlisted', 'selected', 'rejected']).default('candidate'),
	createdAt: z.string(),
});
export type TitleOption = z.infer<typeof TitleOption>;

export const CoverOption = z.object({
	id: z.string(),
	kind: z.enum(['frame', 'thumbnail']),
	/** frame: seconds on the episode timeline. */
	time: z.number().optional(),
	sceneId: z.string().optional(),
	/** Rendered image, relative to the episode folder. */
	file: z.string().optional(),
	/** thumbnail: overrides applied to episode.thumbnail for this concept. */
	thumbnail: z.record(z.string(), z.unknown()).optional(),
	centralVisual: z.string(),
	text: z.string().optional(),
	strategy: z.string(),
	rationale: z.string(),
	claims: z.array(z.string()).default([]),
	evaluation: OptionEvaluation.optional(),
	status: z.enum(['candidate', 'shortlisted', 'selected', 'rejected']).default('candidate'),
	createdAt: z.string(),
});
export type CoverOption = z.infer<typeof CoverOption>;

export const LoopStrategy = z.object({
	kind: z.enum(['echo', 'callback', 'question-return', 'visual-match', 'cut-to-open', 'none']),
	description: z.string(),
	example: z.string().optional(),
});
export type LoopStrategy = z.infer<typeof LoopStrategy>;

export const LoopAnalysis = z.object({
	score: z.number(),
	closure: z.number().min(0).max(1),
	recontextualization: z.number().min(0).max(1),
	transition: z.number().min(0).max(1),
	/** Risk that a loop would feel forced or irritating. */
	irritationRisk: z.enum(['low', 'medium', 'high']),
	natural: z.boolean(),
	strategies: z.array(LoopStrategy),
	verdict: z.string(),
	evidence: z.array(z.string()).default([]),
});
export type LoopAnalysis = z.infer<typeof LoopAnalysis>;

export const Packaging = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	updatedAt: z.string(),
	titles: z.array(TitleOption).default([]),
	covers: z.array(CoverOption).default([]),
	selection: z
		.object({title: Selection.nullable().default(null), cover: Selection.nullable().default(null), thumbnail: Selection.nullable().default(null)})
		.default({}),
	loop: LoopAnalysis.nullable().default(null),
	notes: z.string().optional(),
});
export type Packaging = z.infer<typeof Packaging>;

/* ================================================================ story radar */

export const StoryCategory = z.enum([
	'rogue-trader',
	'corporate-fraud',
	'insider-trading',
	'market-manipulation',
	'bubble',
	'bank-collapse',
	'ponzi',
	'accounting-fraud',
	'bankruptcy',
	'corporate-deception',
	'financial-disaster',
	'financial-crime',
	'economic-crisis',
	'wall-street',
	'market-panic',
	'failed-investment',
	'institution-collapse',
	'unexpected-fortune',
	'billion-dollar-mistake',
	'exploiter',
	'whistleblower',
	'other',
]);
export type StoryCategory = z.infer<typeof StoryCategory>;

export const OpportunityCriterion = z.enum([
	'hook',
	'stakes',
	'curiosity',
	'simplicity',
	'twist',
	'visual',
	'emotion',
	'magnitude',
	'uniqueness',
	'sourceQuality',
	'relevance',
	'saturation',
]);
export type OpportunityCriterion = z.infer<typeof OpportunityCriterion>;

export const CriterionAssessment = z.object({
	/** 0..5 (5 = strongest opportunity). For saturation, 5 = least saturated. */
	score: z.number().min(0).max(5),
	rationale: z.string(),
	evidence: z.array(z.string()).default([]),
	source: Provenance,
	confidence: Confidence,
	updatedAt: z.string(),
});
export type CriterionAssessment = z.infer<typeof CriterionAssessment>;

export const CandidateSource = z.object({
	title: z.string(),
	url: z.string().optional(),
	publisher: z.string().optional(),
	type: z.enum(['primary', 'official', 'court', 'regulator', 'news', 'book', 'academic', 'reference', 'data', 'other']),
	reliability: z.enum(['high', 'medium', 'low']),
	note: z.string().optional(),
});
export type CandidateSource = z.infer<typeof CandidateSource>;

export const Difficulty = z.enum(['low', 'medium', 'high']);

export const StoryCandidate = z.object({
	version: z.literal(1).default(1),
	id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
	title: z.string(),
	subject: z.string(),
	/** Historical date or period as text ("1995", "1919–1920"). */
	date: z.string().optional(),
	year: z.number().int().optional(),
	category: StoryCategory,
	secondaryCategories: z.array(StoryCategory).default([]),
	summary: z.string(),
	centralConflict: z.string().optional(),
	coreTwist: z.string().optional(),
	stakes: z.string().optional(),
	magnitude: z
		.object({
			amount: z.number().optional(),
			currency: z.string().optional(),
			display: z.string().optional(),
			year: z.number().int().optional(),
			basis: z.enum(['nominal', 'inflation-adjusted', 'unknown']).default('nominal'),
			note: z.string().optional(),
		})
		.optional(),
	humanSignificance: z.string().optional(),
	sources: z.array(CandidateSource).default([]),
	visualMaterial: z.array(z.string()).default([]),
	complexity: Difficulty.optional(),
	potentialHook: z.string().optional(),
	potentialEnding: z.string().optional(),
	researchDifficulty: Difficulty.optional(),
	productionDifficulty: Difficulty.optional(),
	discovery: z.object({
		source: z.enum(['wikipedia', 'sec', 'doj', 'chronicling-america', 'manual', 'ai', 'import', 'episode']),
		ref: z.string().optional(),
		url: z.string().optional(),
		query: z.string().optional(),
		at: z.string(),
	}),
	/** Measured external signals. Absent = not measured (never guessed). */
	signals: z
		.object({
			wikipediaPageviews: z.object({monthlyAvg: z.number(), months: z.number().int(), article: z.string(), at: z.string()}).optional(),
			newspaperHits: z.object({count: z.number().int(), query: z.string(), archive: z.string(), at: z.string()}).optional(),
			saturation: z
				.object({
					status: z.enum(['unknown', 'measured']),
					/** e.g. number of Shorts found for the query within the window. */
					value: z.number().optional(),
					method: z.string().optional(),
					query: z.string().optional(),
					at: z.string().optional(),
					notes: z.string().optional(),
				})
				.default({status: 'unknown'}),
		})
		.default({}),
	/** Keyed by OpportunityCriterion. */
	assessments: z.record(z.string(), CriterionAssessment).default({}),
	status: z.enum(['candidate', 'shortlisted', 'approved', 'rejected', 'in-production', 'produced', 'archived']).default('candidate'),
	episodeId: z.string().optional(),
	tags: z.array(z.string()).default([]),
	notes: z.string().optional(),
	createdAt: z.string(),
	updatedAt: z.string(),
});
export type StoryCandidate = z.infer<typeof StoryCandidate>;
export type StoryCandidateInput = z.input<typeof StoryCandidate>;

export const ScoringWeights = z.object({
	version: z.literal(1).default(1),
	/** Keyed by OpportunityCriterion; non-negative, need not sum to 1. */
	weights: z.record(z.string(), z.number().min(0)),
	updatedAt: z.string(),
	note: z.string().optional(),
	history: z.array(z.object({at: z.string(), weights: z.record(z.string(), z.number()), reason: z.string()})).default([]),
});
export type ScoringWeights = z.infer<typeof ScoringWeights>;

export const OpportunityScore = z.object({
	/** 0..100 weighted over the criteria that have assessments. */
	overall: z.number(),
	criteria: z.array(
		z.object({
			criterion: OpportunityCriterion,
			score: z.number().nullable(),
			weight: z.number(),
			contribution: z.number(),
			source: Provenance.nullable(),
			confidence: Confidence.nullable(),
			rationale: z.string(),
		}),
	),
	/** Share of total weight that has an assessment (0..1). */
	coverage: z.number(),
	confidence: Confidence,
	reasons: z.array(z.string()),
	weaknesses: z.array(z.string()),
	suggestions: z.array(z.string()),
});
export type OpportunityScore = z.infer<typeof OpportunityScore>;

/* ================================================================ analytics */

export const MetricKey = z.enum([
	'views',
	'engagedViews',
	'viewedPct',
	'swipedAwayPct',
	'avgViewDuration',
	'avgPctViewed',
	'likes',
	'comments',
	'shares',
	'subscribersGained',
	'subscribersLost',
	'impressions',
	'impressionsCtr',
	'watchTimeHours',
]);
export type MetricKey = z.infer<typeof MetricKey>;

export const MetricSnapshot = z.object({
	capturedAt: z.string(),
	periodStart: z.string().optional(),
	periodEnd: z.string().optional(),
	views: z.number().optional(),
	engagedViews: z.number().optional(),
	/** "Viewed" share in the Shorts feed (stayed to watch), percent 0..100. */
	viewedPct: z.number().optional(),
	swipedAwayPct: z.number().optional(),
	/** Seconds. */
	avgViewDuration: z.number().optional(),
	/** Percent; can exceed 100 for Shorts that loop. */
	avgPctViewed: z.number().optional(),
	likes: z.number().optional(),
	comments: z.number().optional(),
	shares: z.number().optional(),
	subscribersGained: z.number().optional(),
	subscribersLost: z.number().optional(),
	impressions: z.number().optional(),
	impressionsCtr: z.number().optional(),
	watchTimeHours: z.number().optional(),
	trafficSources: z.record(z.string(), z.number()).optional(),
	source: z.enum(['csv', 'manual', 'api']),
	file: z.string().optional(),
});
export type MetricSnapshot = z.infer<typeof MetricSnapshot>;

export const RetentionPoint = z.object({
	/** Elapsed share of the video 0..1. */
	t: z.number().min(0).max(1),
	/** Audience watch ratio (can exceed 1 with rewatches). */
	ratio: z.number().min(0),
	relative: z.number().optional(),
});
export type RetentionPoint = z.infer<typeof RetentionPoint>;

export const VideoRecord = z.object({
	version: z.literal(1).default(1),
	/** YouTube video id, or "local-<episodeId>" before publication. */
	videoId: z.string(),
	episodeId: z.string().optional(),
	title: z.string(),
	publishedAt: z.string().optional(),
	durationSeconds: z.number().optional(),
	url: z.string().optional(),
	snapshots: z.array(MetricSnapshot).default([]),
	retention: z.object({points: z.array(RetentionPoint), capturedAt: z.string(), source: z.enum(['csv', 'manual', 'api'])}).optional(),
	notes: z.string().optional(),
	updatedAt: z.string(),
});
export type VideoRecord = z.infer<typeof VideoRecord>;

/** Production features captured per episode so performance can be related to decisions. */
export const EpisodeFeatures = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	extractedAt: z.string(),
	title: z.string(),
	category: StoryCategory.optional(),
	hookStrategy: HookStrategy.optional(),
	hookText: z.string().optional(),
	hookWords: z.number().int().optional(),
	hookSeconds: z.number().optional(),
	structure: StructureId.optional(),
	durationSeconds: z.number().optional(),
	durationFormat: DurationFormat.optional(),
	words: z.number().int().optional(),
	wps: z.number().optional(),
	sceneCount: z.number().int(),
	avgSceneSeconds: z.number().optional(),
	visualChangesPer10s: z.number().optional(),
	visualTypes: z.record(z.string(), z.number()).default({}),
	subtitleStyle: z.string().optional(),
	pacingProfile: PacingProfileId.optional(),
	titleStrategy: TitleStrategy.optional(),
	loopStrategy: z.string().optional(),
	narrationEngine: z.string().optional(),
	narrationSpeed: z.number().optional(),
	retentionScore: z.number().optional(),
	opportunityScore: z.number().optional(),
	storyId: z.string().optional(),
});
export type EpisodeFeatures = z.infer<typeof EpisodeFeatures>;

export const ExperimentVariable = z.enum([
	'hook-strategy',
	'duration',
	'subtitle-style',
	'pacing',
	'structure',
	'title-strategy',
	'ending',
	'narration-speed',
	'topic',
	'other',
]);
export type ExperimentVariable = z.infer<typeof ExperimentVariable>;

export const Experiment = z.object({
	version: z.literal(1).default(1),
	id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
	title: z.string(),
	hypothesis: z.string(),
	variable: ExperimentVariable,
	control: z.object({label: z.string(), value: z.string(), episodeIds: z.array(z.string()).default([])}),
	treatment: z.object({label: z.string(), value: z.string(), episodeIds: z.array(z.string()).default([])}),
	/** MetricKey values; the first is primary. */
	metrics: z.array(MetricKey).min(1),
	status: z.enum(['planned', 'running', 'concluded', 'abandoned']).default('planned'),
	interpretation: z.string().optional(),
	decision: z.enum(['adopt', 'reject', 'inconclusive', 'extend']).optional(),
	nextAction: z.string().optional(),
	notes: z.string().optional(),
	createdAt: z.string(),
	updatedAt: z.string(),
});
export type Experiment = z.infer<typeof Experiment>;

export const GroupStat = z.object({
	label: z.string(),
	n: z.number().int(),
	mean: z.number().nullable(),
	/** 90% interval for the mean (bootstrap or t); null when n < 2. */
	ci: z.tuple([z.number(), z.number()]).nullable(),
	values: z.array(z.number()).default([]),
});
export type GroupStat = z.infer<typeof GroupStat>;

export const ExperimentResult = z.object({
	experimentId: z.string(),
	metric: MetricKey,
	control: GroupStat,
	treatment: GroupStat,
	/** treatment mean − control mean. */
	difference: z.number().nullable(),
	ci: z.tuple([z.number(), z.number()]).nullable(),
	method: z.enum(['bootstrap', 'welch', 'insufficient-data']),
	/** Other production variables that differ between the two groups. */
	confounds: z.array(z.string()).default([]),
	confidence: Confidence,
	summary: z.string(),
});
export type ExperimentResult = z.infer<typeof ExperimentResult>;

export const Insight = z.object({
	id: z.string(),
	kind: z.enum(['group-comparison', 'correlation', 'trend', 'experiment', 'outlier']),
	statement: z.string(),
	metric: MetricKey,
	feature: z.string().optional(),
	groups: z.array(GroupStat).default([]),
	effect: z.number().nullable().default(null),
	/** Total episodes behind the statement. */
	n: z.number().int(),
	confidence: Confidence,
	caveats: z.array(z.string()).default([]),
	recommendation: z.string().optional(),
});
export type Insight = z.infer<typeof Insight>;

/* ================================================================ settings */

export const StudioSettings = z.object({
	version: z.literal(1).default(1),
	pacingProfile: PacingProfileId.default('investigative'),
	defaultFormat: DurationFormat.optional(),
	ai: z
		.object({
			/** none = deterministic engine only; manual = export/import prompt briefs for any assistant; anthropic = Claude API. */
			provider: z.enum(['none', 'manual', 'anthropic']).default('manual'),
			model: z.string().default('claude-opus-5-5'),
			effort: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).default('high'),
		})
		.default({}),
	discovery: z
		.object({
			/** SEC EDGAR requires a declared User-Agent with contact details; SEC discovery is skipped while unset. */
			secUserAgent: z.string().optional(),
			/** Name of the environment variable holding a YouTube Data API key (for saturation measurement). */
			youtubeApiKeyEnv: z.string().default('YOUTUBE_API_KEY'),
		})
		.default({}),
	/** YouTube upload defaults (pipeline/intel/youtube). Absent = category 27 (Education), no A/S disclosure. */
	youtube: z
		.object({
			/** YouTube video category id (27 = Education). */
			categoryId: z.string().regex(/^\d+$/).default('27'),
			/** status.containsSyntheticMedia — the "altered or synthetic content" disclosure. */
			containsSyntheticMedia: z.boolean().default(false),
		})
		.optional(),
	updatedAt: z.string().optional(),
});
export type StudioSettings = z.infer<typeof StudioSettings>;
