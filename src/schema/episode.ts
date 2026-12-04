/**
 * INTERESTING TRADES — Episode schema.
 *
 * This is the single source of truth for the episode JSON format. The JSON
 * Schema in /schema/episode.schema.json is generated from this file
 * (`npm run schema`), so external tools and other AI models can author
 * episodes without reading TypeScript.
 */
import {z} from 'zod';

export const SCHEMA_VERSION = 1;

const Id = z
	.string()
	.min(1)
	.regex(/^[a-z0-9][a-z0-9-]*$/, 'Use lowercase letters, digits and hyphens only (e.g. "cold-open").');

const ClaimId = z.string().regex(/^[A-Z]\d{2,3}$/, 'Claim ids look like "C01".');
const SourceId = z.string().regex(/^S\d{2,3}$/, 'Source ids look like "S01".');

export const Accent = z.enum(['cream', 'gold', 'crimson', 'muted']);
export type Accent = z.infer<typeof Accent>;

export const IllustrationName = z.enum([
	'bankFacade',
	'tradingPit',
	'quoteBoard',
	'skyline',
	'seismograph',
	'ledger',
	'banknotes',
	'silhouette',
	'airplane',
	'gavel',
	'prisonBars',
	'documents',
]);
export type IllustrationName = z.infer<typeof IllustrationName>;

export const CaptionPosition = z.enum(['auto', 'top', 'middle', 'lower', 'hidden']);
export type CaptionPosition = z.infer<typeof CaptionPosition>;

export const TransitionType = z.enum(['cut', 'fade', 'dip', 'slideUp', 'slideLeft', 'push', 'wipe', 'ledger', 'iris', 'flash', 'shutter']);
export type TransitionType = z.infer<typeof TransitionType>;

export const Transition = z.object({
	type: TransitionType.default('fade'),
	duration: z.number().min(0).max(2).default(0.5).describe('Seconds of overlap between this scene and the next.'),
});
export type Transition = z.infer<typeof Transition>;

export const Background = z.object({
	style: z.enum(['charcoal', 'terminal', 'paper', 'vault', 'spotlight', 'grid', 'ink']).default('charcoal'),
	accent: z.enum(['none', 'crimson', 'gold']).default('none'),
	grain: z.number().min(0).max(1).default(0.5),
	vignette: z.number().min(0).max(1).default(0.65),
	drift: z.enum(['none', 'slow', 'push', 'pull']).default('slow').describe('Subtle camera move over the scene.'),
});
export type Background = z.infer<typeof Background>;

const KV = z.object({k: z.string(), v: z.string(), accent: Accent.optional()});

/* ---------------------------------------------------------------- visuals */

const DataRef = z.object({
	file: z.string().describe('CSV file path relative to the episode folder, e.g. "data/nikkei225.csv".'),
	x: z.string().describe('Column holding the x value (ISO date or number).'),
	y: z.string().describe('Column holding the numeric y value.'),
	from: z.string().optional().describe('Optional inclusive lower bound on x (ISO date or number).'),
	to: z.string().optional().describe('Optional inclusive upper bound on x.'),
});

const ChartHonesty = {
	illustrative: z
		.boolean()
		.default(false)
		.describe('TRUE when values are NOT real data. Illustrative charts are stamped "ILLUSTRATIVE" on screen.'),
	sourceId: SourceId.optional().describe('Research source backing the data. Required unless illustrative.'),
	sourceLabel: z.string().optional().describe('Short on-screen source credit, e.g. "Nikkei Inc. via FRED".'),
};

export const TitleVisual = z.object({
	type: z.literal('title'),
	kicker: z.string().optional(),
	title: z.string(),
	subtitle: z.string().optional(),
	date: z.string().optional(),
	illustration: IllustrationName.optional(),
});

export const HeadlinesVisual = z.object({
	type: z.literal('headlines'),
	items: z
		.array(
			z.object({
				text: z.string(),
				date: z.string().optional(),
				label: z.string().optional().describe('Small label above the headline, e.g. "LONDON · 27 FEB 1995".'),
			}),
		)
		.min(1)
		.max(5),
	reconstruction: z
		.boolean()
		.default(true)
		.describe('Headlines written for the episode (not reproductions of real front pages) are marked as reconstructions.'),
});

export const NewspaperVisual = z.object({
	type: z.literal('newspaper'),
	masthead: z.string().default('THE FINANCIAL RECORD'),
	date: z.string(),
	headline: z.string(),
	subhead: z.string().optional(),
	illustration: IllustrationName.optional(),
	stamp: z.string().optional(),
	reconstruction: z.boolean().default(true),
});

export const DocumentVisual = z.object({
	type: z.literal('document'),
	docType: z.enum(['memo', 'ledger', 'report', 'telex']).default('report'),
	header: z.string(),
	title: z.string(),
	lines: z
		.array(
			z.object({
				text: z.string(),
				highlight: z.boolean().default(false),
				redact: z.boolean().default(false),
				accent: Accent.optional(),
			}),
		)
		.min(1)
		.max(12),
	stamp: z.string().optional(),
	footer: z.string().optional(),
	reconstruction: z.boolean().default(true).describe('Stylised reconstruction rather than a facsimile of a real document.'),
});

export const EvidenceVisual = z.object({
	type: z.literal('evidence'),
	label: z.string().default('EXHIBIT A'),
	title: z.string(),
	body: z.string().optional(),
	items: z.array(KV).max(6).default([]),
	stamp: z.string().optional(),
	illustration: IllustrationName.optional(),
});

export const PersonVisual = z.object({
	type: z.literal('person'),
	name: z.string(),
	role: z.string(),
	detail: z.string().optional(),
	facts: z.array(KV).max(4).default([]),
	silhouette: z.enum(['male', 'female', 'generic']).default('generic'),
	caseNumber: z.string().optional(),
});

export const CompanyVisual = z.object({
	type: z.literal('company'),
	name: z.string(),
	founded: z.string().optional(),
	location: z.string().optional(),
	tagline: z.string().optional(),
	facts: z.array(KV).max(4).default([]),
	illustration: IllustrationName.default('bankFacade'),
});

export const DateVisual = z.object({
	type: z.literal('date'),
	date: z.string().describe('ISO date (YYYY-MM-DD) or free text.'),
	label: z.string().optional(),
	sublabel: z.string().optional(),
	style: z.enum(['calendar', 'typewriter', 'stamp']).default('calendar'),
	accent: Accent.default('crimson'),
});

const LonLat = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);

export const MapVisual = z.object({
	type: z.literal('map'),
	center: LonLat.describe('[longitude, latitude] the camera centres on.'),
	zoom: z.number().min(0.5).max(12).default(1.6),
	zoomTo: z.number().min(0.5).max(12).optional().describe('Animate the zoom to this value over the scene.'),
	highlight: z.array(z.string()).default([]).describe('Country names (Natural Earth names, e.g. "Singapore", "Japan", "United Kingdom").'),
	markers: z.array(z.object({label: z.string(), at: LonLat, accent: Accent.default('gold'), delay: z.number().default(0)})).default([]),
	routes: z
		.array(z.object({from: LonLat, to: LonLat, label: z.string().optional(), accent: Accent.default('crimson'), delay: z.number().default(0.3)}))
		.default([]),
	title: z.string().optional(),
});

export const LineChartVisual = z.object({
	type: z.literal('lineChart'),
	title: z.string(),
	subtitle: z.string().optional(),
	data: DataRef.optional(),
	points: z.array(z.object({x: z.union([z.string(), z.number()]), y: z.number()})).optional(),
	valuePrefix: z.string().default(''),
	valueSuffix: z.string().default(''),
	decimals: z.number().int().min(0).max(4).default(0),
	annotations: z
		.array(z.object({x: z.union([z.string(), z.number()]), label: z.string(), accent: Accent.default('crimson')}))
		.default([]),
	showChange: z.boolean().default(true).describe('Show % change badge from first to last visible point.'),
	revealSeconds: z.number().min(0.5).max(30).optional(),
	...ChartHonesty,
});

export const BarChartVisual = z.object({
	type: z.literal('barChart'),
	title: z.string(),
	subtitle: z.string().optional(),
	bars: z
		.array(
			z.object({
				label: z.string(),
				value: z.number(),
				display: z.string().optional().describe('Text shown instead of the raw number, e.g. "£200M+".'),
				accent: Accent.default('gold'),
				note: z.string().optional(),
			}),
		)
		.min(1)
		.max(8),
	note: z.string().optional(),
	...ChartHonesty,
});

export const PieVisual = z.object({
	type: z.literal('pie'),
	title: z.string(),
	slices: z.array(z.object({label: z.string(), value: z.number().positive(), accent: Accent.default('gold')})).min(1).max(6),
	centerLabel: z.string().optional(),
	...ChartHonesty,
});

export const CounterVisual = z.object({
	type: z.literal('counter'),
	label: z.string(),
	from: z.number().default(0),
	to: z.number(),
	prefix: z.string().default(''),
	suffix: z.string().default(''),
	decimals: z.number().int().min(0).max(3).default(0),
	accent: Accent.default('crimson'),
	sublabel: z.string().optional(),
	rollSeconds: z.number().min(0.3).max(20).default(2.4),
	...ChartHonesty,
});

export const TickerVisual = z.object({
	type: z.literal('ticker'),
	headline: z.string().optional(),
	focus: z.object({symbol: z.string(), name: z.string(), value: z.string(), change: z.string(), direction: z.enum(['up', 'down'])}),
	tape: z.array(z.object({symbol: z.string(), value: z.string(), direction: z.enum(['up', 'down'])})).default([]),
	...ChartHonesty,
});

export const TimelineVisual = z.object({
	type: z.literal('timeline'),
	title: z.string().optional(),
	events: z.array(z.object({date: z.string(), label: z.string(), detail: z.string().optional(), accent: Accent.default('gold')})).min(1).max(7),
});

export const BalanceSheetVisual = z.object({
	type: z.literal('balanceSheet'),
	title: z.string(),
	columns: z.array(z.string()).min(1).max(3),
	rows: z.array(z.object({label: z.string(), values: z.array(z.string()), accent: Accent.optional()})).min(1).max(8),
	total: z.object({label: z.string(), values: z.array(z.string()), accent: Accent.default('crimson')}).optional(),
	...ChartHonesty,
});

export const QuoteVisual = z.object({
	type: z.literal('quote'),
	text: z.string(),
	attribution: z.string(),
	context: z.string().optional(),
	claimId: ClaimId.describe('Quotes MUST reference a verified research claim of category "quote".'),
});

export const VerdictVisual = z.object({
	type: z.literal('verdict'),
	court: z.string(),
	date: z.string(),
	defendant: z.string(),
	outcome: z.string().describe('e.g. "6½ YEARS" — what the card leads with.'),
	charges: z.array(z.string()).max(4).default([]),
	note: z.string().optional(),
});

export const ConsequencesVisual = z.object({
	type: z.literal('consequences'),
	title: z.string().optional(),
	items: z
		.array(z.object({label: z.string(), value: z.string().optional(), detail: z.string().optional(), accent: Accent.default('cream')}))
		.min(1)
		.max(5),
});

export const KineticVisual = z.object({
	type: z.literal('kinetic'),
	lines: z.array(z.string()).min(1).max(6).describe('Lines of text. Wrap words in *asterisks* for gold, **double** for crimson.'),
	style: z.enum(['stack', 'typewriter', 'impact', 'reveal']).default('stack'),
	align: z.enum(['left', 'center']).default('left'),
	kicker: z.string().optional(),
	scale: z.number().min(0.6).max(2).default(1).describe('Text size multiplier (1 = 92 px). Use ~1.5–1.7 on a cold-open card so frame 0 reads at feed size.'),
	instant: z.boolean().default(false).describe('Show every line from frame 0 instead of revealing them one by one. Use on a cold-open card whose hook only works whole ("9 shares vs $56 BILLION").'),
});

export const IllustrationVisual = z.object({
	type: z.literal('illustration'),
	name: IllustrationName,
	kicker: z.string().optional(),
	caption: z.string().optional(),
	headline: z.string().optional(),
});

export const SplitVisual = z.object({
	type: z.literal('split'),
	title: z.string().optional(),
	left: z.object({title: z.string(), items: z.array(z.string()).max(5).default([])}),
	right: z.object({title: z.string(), items: z.array(z.string()).max(5).default([])}),
	center: z.string().optional().describe('Label for the element bridging both sides (e.g. a person who controls both).'),
	verdict: z.string().optional().describe('Line stamped beneath the diagram.'),
});

export const ComparisonVisual = z.object({
	type: z.literal('comparison'),
	title: z.string(),
	a: z.object({label: z.string(), value: z.number(), display: z.string()}),
	b: z.object({label: z.string(), value: z.number(), display: z.string()}),
	ratioLabel: z.string().optional(),
	...ChartHonesty,
});

export const ImageVisual = z.object({
	type: z.literal('image'),
	src: z.string().describe('Image file in the episode folder, e.g. "assets/bishopsgate-1990.jpg". Use only your own, licensed or public-domain images.'),
	credit: z.string().min(2).describe('On-screen credit / licence, e.g. "Photo: Library of Congress (public domain)". Required.'),
	caption: z.string().optional(),
	kicker: z.string().optional(),
	treatment: z.enum(['archival', 'duotone', 'mono', 'none']).default('archival').describe('archival = warm sepia + grain; duotone = ink/gold; mono = black & white.'),
	kenBurns: z.enum(['in', 'out', 'left', 'right', 'none']).default('in'),
	focus: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).default([0.5, 0.45]).describe('Point of interest [x, y] (0–1) the camera moves towards.'),
	frame: z.enum(['print', 'full']).default('print').describe('print = photographic print with border; full = fills the stage.'),
});

export const EndCardVisual = z.object({
	type: z.literal('endCard'),
	headline: z.string().default('Financial history, documented.'),
	cta: z.string().default('Sources in the description'),
	next: z.string().optional(),
});

export const Visual = z.discriminatedUnion('type', [
	TitleVisual,
	HeadlinesVisual,
	NewspaperVisual,
	DocumentVisual,
	EvidenceVisual,
	PersonVisual,
	CompanyVisual,
	DateVisual,
	MapVisual,
	LineChartVisual,
	BarChartVisual,
	PieVisual,
	CounterVisual,
	TickerVisual,
	TimelineVisual,
	BalanceSheetVisual,
	QuoteVisual,
	VerdictVisual,
	ConsequencesVisual,
	KineticVisual,
	IllustrationVisual,
	SplitVisual,
	ComparisonVisual,
	ImageVisual,
	EndCardVisual,
]);
export type Visual = z.infer<typeof Visual>;
export type VisualType = Visual['type'];

/* ---------------------------------------------------------------- scenes */

export const SfxName = z.enum([
	'whoosh',
	'whooshSoft',
	'impact',
	'impactLow',
	'tick',
	'typewriter',
	'paper',
	'riser',
	'bell',
	'pulse',
	'stamp',
	'glitch',
]);
export type SfxName = z.infer<typeof SfxName>;

export const Beat = z.enum(['cold_open', 'context', 'operation', 'escalation', 'reveal', 'consequences', 'final_line', 'end_card', 'other', 'hook', 'turn', 'payoff', 'cta']);
export type Beat = z.infer<typeof Beat>;

/** Per-scene camera dynamics (rendering follows the episode pacing profile). */
export const SceneCamera = z.object({
	punch: z
		.enum(['auto', 'off', 'on'])
		.default('auto')
		.describe('Emphasis punch-ins: a brief camera push on emphasised words. auto = follow the episode pacing profile.'),
	focus: z
		.tuple([z.number().min(0).max(1), z.number().min(0).max(1)])
		.optional()
		.describe('Point the camera pushes towards [x, y], 0–1.'),
});
export type SceneCamera = z.infer<typeof SceneCamera>;

export const Scene = z.object({
	id: Id,
	beat: Beat.default('other'),
	narration: z
		.string()
		.default('')
		.describe('Spoken text. *phrase* = gold emphasis in subtitles, **phrase** = crimson emphasis. Use real numbers ("£827 million"); pronunciation is handled automatically.'),
	audioFile: z.string().optional().describe('Import a recorded narration for this scene (path relative to the episode folder) instead of TTS.'),
	duration: z
		.object({
			min: z.number().min(0.5).max(120).optional().describe('Minimum scene length in seconds.'),
			fixed: z.number().min(0.5).max(120).optional().describe('Exact scene length (silent scenes, end cards).'),
			padBefore: z.number().min(0).max(5).optional().describe('Silence before narration starts.'),
			padAfter: z.number().min(0).max(5).optional().describe('Hold after narration ends.'),
		})
		.default({}),
	visual: Visual,
	background: Background.default({}),
	transition: Transition.default({}).describe('Transition from this scene into the next.'),
	camera: SceneCamera.default({}).describe('Camera dynamics within the scene (emphasis punch-ins).'),
	captions: z
		.object({
			position: CaptionPosition.default('auto'),
			emphasis: z.array(z.string()).default([]).describe('Extra words/phrases to highlight in gold.'),
		})
		.default({}),
	sfx: z
		.array(z.object({name: SfxName, at: z.number().min(0).default(0), volume: z.number().min(0).max(2).default(1)}))
		.optional()
		.describe('Sound effects (seconds from scene start). Omit to use automatic cues for the visual type.'),
	claims: z.array(ClaimId).default([]).describe('Research claim ids supporting everything said or shown in this scene.'),
	notes: z.string().optional().describe('Production notes (not rendered).'),
});
export type Scene = z.infer<typeof Scene>;

/* ---------------------------------------------------------------- episode */

export const Thumbnail = z.object({
	layout: z.enum(['dossier', 'chart', 'portrait', 'headline']).default('dossier'),
	kicker: z.string().optional(),
	headline: z.string(),
	figure: z.string().optional().describe('Big number on the thumbnail. Must be backed by figureClaim.'),
	figureLabel: z.string().optional(),
	figureClaim: ClaimId.optional(),
	subject: z.string().optional(),
	date: z.string().optional(),
	illustration: IllustrationName.optional(),
	image: z.string().optional().describe('Custom image path relative to the episode folder (PNG/JPG). Overrides illustration.'),
	accent: z.enum(['crimson', 'gold']).default('crimson'),
	headlineScale: z.number().min(0.5).max(1.5).default(1),
});
export type Thumbnail = z.infer<typeof Thumbnail>;

export const Episode = z.object({
	$schema: z.string().optional(),
	schemaVersion: z.literal(SCHEMA_VERSION).default(SCHEMA_VERSION),
	id: Id,
	caseNumber: z.string().default('000').describe('Episode number shown as "CASE 001".'),
	meta: z.object({
		title: z.string().min(3),
		description: z.string().min(10),
		subject: z.string(),
		period: z.string(),
		location: z.string(),
		hook: z.string(),
		tags: z.array(z.string()).default([]),
		language: z.string().default('en-GB'),
	}),
	format: z
		.object({
			width: z.number().int().min(320).max(3840).default(1080),
			height: z.number().int().min(320).max(3840).default(1920),
			fps: z.number().int().min(12).max(60).default(30),
		})
		.default({}),
	voice: z
		.object({
			engine: z
				.enum(['chatterbox', 'kokoro', 'import'])
				.default('chatterbox')
				.describe('chatterbox = studio-quality natural voice (default); kokoro = fast draft voice; import = recorded narration in audio/import/.'),
			voice: z
				.string()
				.optional()
				.describe('chatterbox: a house voice in voices/ (gb-male, gb-female, us-male, us-female) or a .wav reference path. kokoro: a voice id such as "bm_george" or a blend "bm_george:0.7,bm_fable:0.3".'),
			model: z.enum(['turbo', 'standard']).default('turbo').describe('Chatterbox model: turbo (faster, very natural) or standard (supports exaggeration).'),
			exaggeration: z.number().min(0).max(2).default(0.5).describe('Chatterbox standard only: emotional intensity (0.3 calm … 0.8 dramatic).'),
			cfgWeight: z.number().min(0).max(1).default(0.5).describe('Chatterbox standard only: lower = faster, looser pacing.'),
			temperature: z.number().min(0.1).max(1.5).default(0.8),
			seed: z.number().int().default(7).describe('Change to get a different read of the same lines.'),
			verify: z.boolean().default(true).describe('Transcribe every generated sentence and regenerate it if words were skipped or repeated.'),
			speed: z.number().min(0.5).max(1.6).optional().describe('Tempo. Defaults: chatterbox 1.0, kokoro 1.1. Chatterbox uses pitch-preserving time-stretch.'),
			pronunciation: z.array(z.string()).default(['global']).describe('Pronunciation dictionaries to apply, in order. "episode" loads the episode-local file.'),
			sentencePause: z.number().min(0).max(2).default(0.3),
			leadIn: z.number().min(0).max(3).default(0.35).describe('Silence before the first word of the episode.'),
		})
		.default({}),
	audio: z
		.object({
			music: z
				.object({
					track: z.string().nullable().default('tension'),
					volume: z.number().min(0).max(1).default(0.22),
					duckTo: z.number().min(0).max(1).default(0.09),
				})
				.default({}),
			sfx: z.object({enabled: z.boolean().default(true), volume: z.number().min(0).max(2).default(0.55)}).default({}),
			narrationVolume: z.number().min(0).max(2).default(1),
			targetLufs: z.number().min(-30).max(-8).default(-14),
		})
		.default({}),
	captions: z
		.object({
			enabled: z.boolean().default(true),
			position: CaptionPosition.default('lower'),
			fontSize: z.number().min(32).max(120).default(68),
			maxWordsPerPage: z.number().int().min(1).max(10).default(4),
			maxCharsPerPage: z.number().int().min(8).max(60).default(24),
			minPageSeconds: z.number().min(0.2).max(3).default(0.7),
			offsetSeconds: z.number().min(-1).max(1).default(0).describe('Shift all subtitles (negative = earlier).'),
			style: z.enum(['editorial', 'boxed', 'minimal', 'punch', 'clean']).default('editorial'),
			uppercase: z.boolean().default(false),
			autoEmphasis: z.boolean().default(true).describe('Highlight money, percentages and key figures that are not already marked.'),
			safeZone: z.enum(['shorts', 'none']).default('shorts').describe('Keep captions inside the YouTube Shorts UI-safe area.'),
		})
		.default({}),
	research: z
		.object({
			file: z.string().default('research.json'),
			gate: z.enum(['strict', 'warn']).default('strict').describe('strict: unverified claims block rendering.'),
		})
		.default({}),
	branding: z
		.object({
			showBug: z.boolean().default(true),
			showCaseFile: z.boolean().default(true),
			showProgress: z.boolean().default(true),
			revealAfterHook: z
				.boolean()
				.default(true)
				.describe('Hold the channel bug and case file until the hook has been spoken, keeping the opening seconds clean.'),
		})
		.default({}),
	pacing: z
		.object({
			profile: z
				.enum(['cinematic', 'documentary', 'investigative', 'high-energy'])
				.default('investigative')
				.describe('Pacing profile used by the shot planner, visual-pacing analysis and camera punch-ins (see intel/profiles.ts).'),
			punchIns: z
				.enum(['auto', 'off', 'subtle', 'strong'])
				.default('auto')
				.describe('Emphasis punch-in intensity for the whole episode. auto = as the pacing profile prescribes.'),
		})
		.default({}),
	story: z
		.object({
			storyId: z.string().optional(),
			structure: z.string().optional(),
			format: z.string().optional(),
			hookStrategy: z.string().optional(),
			hookId: z.string().optional(),
			scriptVersion: z.string().optional(),
		})
		.default({})
		.describe('Story-intelligence metadata written by the Story Lab (informational).'),
	scenes: z.array(Scene).min(1),
	thumbnail: Thumbnail,
});
export type Episode = z.infer<typeof Episode>;
export type EpisodeInput = z.input<typeof Episode>;
