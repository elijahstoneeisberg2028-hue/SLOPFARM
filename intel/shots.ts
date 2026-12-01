/**
 * Story Intelligence — the shot planner.
 *
 * Reads each narrated sentence for content features (money, dates, places,
 * travel, documents, structures, legal outcomes, market moves, cause/effect,
 * contrast, emphasis) and schedules visual changes on the trigger words so
 * that a meaningful change lands within the pacing profile's change interval.
 * In-scene changes (highlight / reveal / camera) are preferred; a cut to a new
 * visual is planned only for a strong feature the current visual cannot show.
 *
 * Integrity: suggested params are derived ONLY from the narration sentence
 * they come from (numbers, dates and names as written) and the dates of the
 * verified claims that support it. A sentence with any unsupported fact gets
 * no params. Isomorphic and deterministic (apart from generatedAt).
 */
import type {VisualType} from '../src/schema/episode';
import {checkTextSupport, extractDates, extractNames, extractNumbers, USABLE_STATUSES, type ExtractedDate, type ExtractedNumber} from './facts';
import type {SceneSpan, SpanWord, StoryContext} from './context';
import {MEANINGFUL_MAGNITUDE, visualBeats} from './visual-events';
import {punchIntensity, scenePunches} from '../src/lib/captions';
import {Finding, type FindingInput, type Shot, type ShotPlan, type ShotTechnique, type VisualChange} from './schema';

export type ContentFeature =
	| 'money'
	| 'figure'
	| 'ratio'
	| 'date'
	| 'place'
	| 'travel'
	| 'document'
	| 'structure'
	| 'legal'
	| 'market'
	| 'cause'
	| 'contrast'
	| 'emphasis';

/** Strength of a feature: how strongly it asks for its own visual. ≥ 6 justifies a new visual. */
export const FEATURE_PRIORITY: Record<ContentFeature, number> = {
	money: 9,
	legal: 8,
	date: 7,
	travel: 7,
	place: 6,
	document: 6,
	market: 6,
	figure: 6,
	ratio: 6,
	structure: 4,
	cause: 3,
	contrast: 3,
	emphasis: 2,
};

/** Techniques that show a feature, best first. */
export const FEATURE_TECHNIQUES: Record<ContentFeature, ShotTechnique[]> = {
	money: ['counter', 'chart', 'highlight'],
	figure: ['counter', 'highlight'],
	ratio: ['chart', 'highlight'],
	date: ['calendar', 'timeline', 'timeline-compress'],
	place: ['map', 'highlight'],
	travel: ['geo-move', 'map'],
	document: ['document', 'ledger', 'evidence'],
	structure: ['split', 'org-diagram', 'structure'],
	legal: ['court-document', 'highlight'],
	market: ['price-move', 'chart'],
	cause: ['cause-effect', 'arrow'],
	contrast: ['kinetic', 'highlight'],
	emphasis: ['highlight', 'camera'],
};

/** Visual type to propose for a feature the current visual cannot show. */
export const FEATURE_VISUAL: Record<ContentFeature, VisualType> = {
	money: 'counter',
	figure: 'counter',
	ratio: 'comparison',
	date: 'date',
	place: 'map',
	travel: 'map',
	document: 'document',
	structure: 'split',
	legal: 'verdict',
	market: 'lineChart',
	cause: 'consequences',
	contrast: 'kinetic',
	emphasis: 'kinetic',
};

/** Features each visual type can show natively. */
export const VISUAL_SHOWS: Record<VisualType, ContentFeature[]> = {
	title: ['contrast', 'emphasis'],
	headlines: ['date', 'legal', 'contrast'],
	newspaper: ['date', 'legal', 'contrast'],
	document: ['document', 'figure', 'emphasis'],
	evidence: ['document', 'figure', 'emphasis'],
	person: ['place', 'date', 'emphasis'],
	company: ['structure', 'date', 'place', 'figure'],
	date: ['date'],
	map: ['place', 'travel'],
	lineChart: ['market', 'date', 'figure'],
	barChart: ['money', 'figure', 'ratio', 'date'],
	pie: ['figure', 'ratio'],
	counter: ['money', 'figure'],
	ticker: ['market', 'figure'],
	timeline: ['date', 'cause'],
	balanceSheet: ['money', 'document', 'figure'],
	quote: ['emphasis'],
	verdict: ['legal', 'date'],
	consequences: ['cause', 'money', 'figure'],
	kinetic: ['contrast', 'emphasis'],
	illustration: [],
	split: ['structure', 'contrast'],
	comparison: ['ratio', 'money', 'figure'],
	image: ['place'],
	endCard: [],
};

/** The technique a scene's own visual represents. */
export const VISUAL_TECHNIQUE: Record<VisualType, ShotTechnique> = {
	title: 'headline',
	headlines: 'headline',
	newspaper: 'headline',
	document: 'document',
	evidence: 'evidence',
	person: 'symbol',
	company: 'building',
	date: 'calendar',
	map: 'map',
	lineChart: 'price-move',
	barChart: 'chart',
	pie: 'chart',
	counter: 'counter',
	ticker: 'price-move',
	timeline: 'timeline',
	balanceSheet: 'balance-sheet',
	quote: 'document',
	verdict: 'court-document',
	consequences: 'cause-effect',
	kinetic: 'kinetic',
	illustration: 'metaphor',
	split: 'split',
	comparison: 'chart',
	image: 'photo',
	endCard: 'symbol',
};

const LEXICON: Array<[ContentFeature, RegExp]> = [
	['travel', /\b(?:fled|flew|flight|sent|moved|travell?ed|escaped|arrived|left|posted|extradited)\b/gi],
	['document', /\b(?:accounts?|audit(?:ors?|s)?|ledger|books|memo|reports?|records?|filings?|statements?|letter|contract)\b/gi],
	['structure', /\b(?:back office|front office|banks?|board|regulators?|exchange|department|subsidiary|desk|both)\b/gi],
	['legal', /\b(?:sentenced|convicted|charged|pleaded|court|arrested|jailed|prison|trial|guilty|fined|indicted)\b/gi],
	['market', /\b(?:markets?|fell|rose|crash(?:ed)?|plunged?|index|shares|stocks?|futures|prices?|rebound|rall(?:y|ied)|betting|bets?)\b/gi],
	['cause', /\b(?:because|so|then|led to|caused|as a result|until|three days later|later)\b/gi],
	['contrast', /\b(?:but|only|never|nobody|nothing|no one|oldest|biggest|largest|more than|twice|undone|collapsed|lost)\b/gi],
];

/** One trigger: a feature stated at a narration word. */
export interface ShotTrigger {
	feature: ContentFeature;
	/** Absolute seconds (word start). */
	t: number;
	word: SpanWord;
	/** Matched text in the narration. */
	text: string;
	/** The narration sentence holding it (markup stripped). */
	sentence: string;
	number?: ExtractedNumber;
	date?: ExtractedDate;
	names?: string[];
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;
const r2 = (n: number) => Math.round(n * 100) / 100;
const clean = (w: string) => w.replace(/^[^\p{L}\p{N}£$€¥]+|[^\p{L}\p{N}%½]+$/gu, '');

/** Char offsets of each scene word in the scene's plain narration (sequential match, proportional fallback). */
function wordOffsets(s: SceneSpan): Array<[number, number]> {
	const out: Array<[number, number]> = [];
	let cur = 0;
	for (const w of s.words) {
		const key = clean(w.text);
		const at = key ? s.text.indexOf(key, cur) : -1;
		if (at >= 0) {
			out.push([at, at + key.length]);
			cur = at + key.length;
		} else out.push([cur, cur]);
	}
	return out;
}

/** Sentence spans of a plain text. */
function sentenceSpans(text: string): Array<{start: number; end: number; text: string}> {
	const out: Array<{start: number; end: number; text: string}> = [];
	for (const m of text.matchAll(/[^.!?]+(?:[.!?]+["'”’)]*|$)/g)) {
		const t = m[0].trim();
		if (t) out.push({start: m.index!, end: m.index! + m[0].length, text: t});
	}
	return out.length ? out : [{start: 0, end: text.length, text: text.trim()}];
}

/** Content triggers of one narrated scene, in time order (one per word: the strongest feature). */
export function sceneTriggers(s: SceneSpan, known: string[] = []): ShotTrigger[] {
	if (!s.hasNarration || !s.words.length || !s.text) return [];
	const offsets = wordOffsets(s);
	const sentences = sentenceSpans(s.text);
	const wordAt = (ci: number) => {
		let best = 0;
		offsets.forEach(([a], i) => {
			if (a <= ci) best = i;
		});
		return best;
	};
	const sentenceAt = (ci: number) => (sentences.find((x) => ci >= x.start && ci < x.end) ?? sentences[sentences.length - 1]).text;
	const found: Array<{i: number; f: ContentFeature; text: string; number?: ExtractedNumber; date?: ExtractedDate; names?: string[]; ci: number}> = [];
	for (const n of extractNumbers(s.text)) {
		const f: ContentFeature = n.kind === 'money' ? 'money' : n.kind === 'ratio' ? 'ratio' : 'figure';
		if (n.kind === 'ordinal' || n.kind === 'age' || (n.kind === 'count' && (n.value ?? 0) < 10 && !/\d/.test(n.raw))) continue;
		found.push({i: wordAt(n.index), f, text: n.raw, number: n, ci: n.index});
	}
	for (const d of extractDates(s.text)) found.push({i: wordAt(d.index), f: 'date', text: d.raw, date: d, ci: d.index});
	const names = extractNames(s.text, known);
	for (const nm of names) if (nm.kind === 'place') found.push({i: wordAt(nm.index), f: 'place', text: nm.raw, names: [nm.raw], ci: nm.index});
	for (const [f, re] of LEXICON) for (const m of s.text.matchAll(re)) found.push({i: wordAt(m.index!), f, text: m[0], ci: m.index!});
	s.words.forEach((w, i) => {
		if (w.emphasis) found.push({i, f: 'emphasis', text: clean(w.text), ci: offsets[i][0]});
	});
	const byWord = new Map<number, (typeof found)[number]>();
	for (const x of found) {
		const cur = byWord.get(x.i);
		if (!cur || FEATURE_PRIORITY[x.f] > FEATURE_PRIORITY[cur.f]) byWord.set(x.i, x);
	}
	const placeNames = names.filter((n) => n.kind === 'place').map((n) => n.raw);
	return [...byWord.values()]
		.sort((a, b) => a.i - b.i)
		.map((x) => {
			const sentence = sentenceAt(x.ci);
			const sentPlaces = placeNames.filter((p) => sentence.includes(p));
			return {
				feature: x.f,
				t: s.words[x.i].start,
				word: s.words[x.i],
				text: x.text,
				sentence,
				...(x.number ? {number: x.number} : {}),
				...(x.date ? {date: x.date} : {}),
				...(x.f === 'place' || x.f === 'travel' ? {names: x.names ?? sentPlaces} : {}),
			};
		});
}

const CURRENCY: Record<string, string> = {GBP: '£', USD: '$', EUR: '€', JPY: '¥'};
const SCALE_SUFFIX: Record<number, string> = {1e3: 'K', 1e6: 'M', 1e9: 'B', 1e12: 'T'};
const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Params for a suggested visual, derived only from the trigger's sentence and
 * the claims supporting it. Returns no params when the sentence states any fact
 * not supported by a usable claim.
 */
export function deriveParams(ctx: StoryContext, s: SceneSpan, tr: ShotTrigger, visual: VisualType, all: ShotTrigger[]): {params?: Record<string, unknown>; claims: string[]; note?: string} {
	const usable = ctx.claims.filter((c) => USABLE_STATUSES.includes(c.status));
	const check = checkTextSupport(tr.sentence, usable, {ignoreNames: ['INTERESTING TRADES', ...ctx.knownNames.filter((n) => /^interesting trades$/i.test(n))]});
	// Cite the scene's own claims where they support a fact; otherwise the first supporting claim.
	const claims = [
		...new Set(
			check.facts.flatMap((f) => {
				if (!f.support.supported) return [];
				const own = f.support.claimIds.filter((c) => s.claims.includes(c));
				return own.length ? own : f.support.claimIds.slice(0, 1);
			}),
		),
	];
	if (check.unsupported.length) return {claims, note: `params withheld — not supported by a verified claim: ${check.unsupported.map((f) => f.value).join(', ')}`};
	const label = tr.sentence.replace(/[.!?]+$/, '');
	switch (visual) {
		case 'counter': {
			const n = tr.number;
			if (!n || n.value == null || n.kind === 'identifier') return {claims};
			const scale = n.scale ?? 1;
			const to = r3(n.value / scale);
			return {params: {to, ...(n.currency ? {prefix: CURRENCY[n.currency] ?? ''} : {}), ...(SCALE_SUFFIX[scale] ? {suffix: SCALE_SUFFIX[scale]} : {}), label}, claims};
		}
		case 'date': {
			const d = tr.date;
			if (!d) return {claims};
			let date = d.raw;
			if (d.year && d.month && d.day) date = `${d.year}-${pad2(d.month)}-${pad2(d.day)}`;
			else if (d.month && d.day) {
				// Year from a supporting claim's historicalDate (same day and month) only.
				const iso = claims
					.map((id) => ctx.claimById.get(id)?.historicalDate)
					.find((h) => h && new RegExp(`^\\d{4}-${pad2(d.month!)}-${pad2(d.day!)}$`).test(h));
				if (iso) date = iso;
			}
			return {params: {date, label}, claims};
		}
		case 'timeline': {
			const clauses = tr.sentence.replace(/[.!?]+$/, '').split(/\s*(?:,|—|–|;|:)\s*/).filter(Boolean);
			const dates = all
				.filter((x) => x.date && x.sentence === tr.sentence)
				.map((x) => ({date: x.date!.raw, label: clauses.find((c) => c.includes(x.text)) ?? clauses[0]}));
			return dates.length ? {params: {events: dates}, claims} : {claims};
		}
		case 'map': {
			const places = tr.names?.length ? tr.names : [];
			return places.length ? {params: {highlight: places, title: label}, claims} : {params: {title: label}, claims};
		}
		case 'document':
			return {params: {lines: [{text: label, highlight: true}]}, claims};
		case 'verdict': {
			const m = /sentenced to ([^.,;]+)/i.exec(tr.sentence);
			const persons = extractNames(tr.sentence, ctx.knownNames).filter((n) => n.kind === 'person').map((n) => n.raw);
			return {params: {...(m ? {outcome: m[1].trim().toUpperCase()} : {}), ...(persons[0] ? {defendant: persons[0]} : {})}, claims};
		}
		case 'kinetic': {
			const lines = tr.sentence
				.split(/\s*(?:,|—|–|:|;)\s*/)
				.map((x) => x.trim())
				.filter(Boolean)
				.slice(0, 6);
			return {params: {lines, style: 'impact'}, claims};
		}
		case 'consequences':
			return {params: {items: [{label}]}, claims};
		case 'lineChart':
			return {params: {title: label}, claims, note: 'needs a sourced data file (sourceId) — no series is suggested'};
		case 'split':
		case 'comparison':
			return {params: {title: label}, claims};
		default:
			return {claims};
	}
}

interface Change {
	t: number;
	kind: 'shot' | 'beat';
}

/**
 * Plan in-scene visual changes for every narrated scene against `ctx.profile`.
 * Shot `start` is seconds from the scene's narration start (negative for the
 * cut that precedes the first word).
 */
export function planShots(ctx: StoryContext): ShotPlan {
	const P = ctx.profile;
	const {min, target, max} = P.changeInterval;
	const shots: Shot[] = [];
	const suggestions: ShotPlan['sceneSuggestions'] = [];
	const findings: FindingInput[] = [];

	ctx.scenes.forEach((s, i) => {
		if (!s.hasNarration) return;
		const scene = ctx.episode.scenes[i];
		const V = s.visualType as VisualType;
		const t = ctx.timeline.scenes[i];
		const next = ctx.scenes[i + 1];
		const visibleEnd = next ? next.start : s.end;
		const sceneShots: Shot[] = [];
		const rel = (abs: number) => r3(abs - s.narrationStart);
		const id = () => `${s.sceneId}-${sceneShots.length + 1}`;
		const recentTech = () => sceneShots.slice(-2).map((x) => x.technique).concat(shots.slice(-1).map((x) => x.technique));

		// 1) the scene's own entrance
		const trIn = t?.transitionIn.type ?? 'cut';
		sceneShots.push({
			id: id(),
			sceneId: s.sceneId,
			start: rel(s.start),
			duration: 0,
			technique: VISUAL_TECHNIQUE[V] ?? 'reveal',
			visualType: V,
			change: i === 0 || trIn === 'cut' ? 'cut' : 'transition',
			description: `Open on the ${V} visual${i > 0 ? ` (${trIn})` : ''}.`,
			rationale: i === 0 ? 'Opening frame of the hook.' : `New scene: ${s.role} beat.`,
			claims: [...s.claims],
			priority: 'core',
		});

		// 2) changes the visual and the renderer already make
		const existing: Change[] = [{t: s.start, kind: 'shot'}];
		for (const b of visualBeats(scene.visual, s.end - s.start, {narrationSeconds: s.narrationEnd - s.narrationStart, fps: ctx.fps})) {
			if (b.magnitude >= MEANINGFUL_MAGNITUDE && s.start + b.t < visibleEnd) existing.push({t: s.start + b.t, kind: 'beat'});
		}
		if (punchIntensity(ctx.episode, i) >= 0.5) for (const p of scenePunches(ctx.episode, ctx.timeline, ctx.manifest, i)) existing.push({t: s.start + p, kind: 'beat'});
		const lastBefore = (at: number) => Math.max(...existing.filter((c) => c.t <= at + 1e-6).map((c) => c.t));

		// 3) content triggers on the narration words
		const triggers = sceneTriggers(s, ctx.knownNames);
		for (const tr of triggers) {
			const gap = tr.t - lastBefore(tr.t);
			if (gap < min) continue;
			const shows = VISUAL_SHOWS[V] ?? [];
			const strong = FEATURE_PRIORITY[tr.feature] >= 6;
			const word = clean(tr.word.text);
			let change: VisualChange;
			let technique: ShotTechnique;
			let visualType: string = V;
			let description: string;
			let params: Record<string, unknown> | undefined;
			let claims: string[] = [...s.claims];
			const candidates = FEATURE_TECHNIQUES[tr.feature];
			const pick = (list: ShotTechnique[]) => list.find((x) => !recentTech().includes(x)) ?? (recentTech().includes('highlight') ? 'camera' : 'highlight');
			if (shows.includes(tr.feature)) {
				change = ['contrast', 'cause', 'structure'].includes(tr.feature) ? 'reveal' : 'highlight';
				technique = pick(candidates.includes(VISUAL_TECHNIQUE[V]) ? [VISUAL_TECHNIQUE[V], 'highlight', 'reveal'] : [...candidates.filter((c) => c === 'highlight'), 'highlight', 'reveal']);
				description = `${change === 'highlight' ? 'Highlight' : 'Reveal'} "${tr.text}" in the ${V} as it is spoken.`;
			} else if (strong && visibleEnd - tr.t >= P.sceneSeconds.min) {
				const target = FEATURE_VISUAL[tr.feature];
				change = 'cut';
				technique = pick(candidates);
				visualType = target;
				const d = deriveParams(ctx, s, tr, target, triggers);
				params = d.params;
				claims = d.claims.length ? d.claims : claims;
				description = `Cut to a ${target} insert on "${word}".${d.note ? ` (${d.note})` : ''}`;
			} else if (tr.feature === 'contrast' || tr.feature === 'emphasis') {
				change = 'typography';
				technique = pick(['kinetic', 'highlight', 'camera']);
				description = `Type-punch "${tr.text}" on screen.`;
			} else {
				change = 'camera';
				technique = 'camera';
				visualType = 'camera';
				description = `Camera push on "${word}".`;
			}
			const shot: Shot = {
				id: id(),
				sceneId: s.sceneId,
				start: rel(tr.t),
				duration: 0,
				technique,
				visualType,
				change,
				description,
				rationale: `${tr.feature} — "${tr.text}"; ${gap.toFixed(1)} s since the last change (${P.label} ${min}–${max} s).`,
				trigger: word,
				...(params ? {params} : {}),
				claims,
				priority: gap >= target ? 'core' : 'optional',
			};
			sceneShots.push(shot);
			existing.push({t: tr.t, kind: 'shot'});
		}

		// 4) fill gaps longer than the profile's max interval with camera / reveal moves
		const fill = () => {
			const times = [...new Set(existing.map((c) => r3(c.t)))].filter((x) => x < visibleEnd).sort((a, b) => a - b);
			const bounds = [...times, visibleEnd];
			for (let k = 1; k < bounds.length; k++) {
				if (bounds[k] - bounds[k - 1] > max) {
					const at = bounds[k - 1] + target;
					let near: SpanWord | null = null;
					for (const w of s.words) if (w.start < bounds[k] && (!near || Math.abs(w.start - at) < Math.abs(near.start - at))) near = w;
					const when = near && Math.abs(near.start - at) < 0.6 && near.start - bounds[k - 1] >= min ? near.start : at;
					const tech: ShotTechnique = recentTech()[0] === 'camera' ? 'reveal' : 'camera';
					sceneShots.push({
						id: id(),
						sceneId: s.sceneId,
						start: rel(when),
						duration: 0,
						technique: tech,
						visualType: tech === 'camera' ? 'camera' : V,
						change: tech === 'camera' ? 'camera' : 'reveal',
						description: tech === 'camera' ? `Slow push-in${near ? ` landing on "${clean(near.text)}"` : ''}.` : `Reveal the next element of the ${V}${near ? ` on "${clean(near.text)}"` : ''}.`,
						rationale: `Fills a ${(bounds[k] - bounds[k - 1]).toFixed(1)} s gap (${P.label} max ${max} s).`,
						...(near ? {trigger: clean(near.text)} : {}),
						claims: [...s.claims],
						priority: 'core',
					});
					existing.push({t: when, kind: 'shot'});
					return true;
				}
			}
			return false;
		};
		for (let guard = 0; guard < 40 && fill(); guard++);

		// durations: until the next shot of the scene or the scene's visible end
		sceneShots.sort((a, b) => a.start - b.start);
		sceneShots.forEach((sh, k) => {
			const endAbs = k + 1 < sceneShots.length ? s.narrationStart + sceneShots[k + 1].start : visibleEnd;
			sh.duration = r2(Math.max(0, endAbs - (s.narrationStart + sh.start)));
			sh.id = `${s.sceneId}-${k + 1}`;
		});
		shots.push(...sceneShots);

		// 5) scene-level suggestions
		const shows = VISUAL_SHOWS[V] ?? [];
		const dominant = [...triggers].sort((a, b) => FEATURE_PRIORITY[b.feature] - FEATURE_PRIORITY[a.feature] || a.t - b.t)[0];
		const strongShown = triggers.some((x) => FEATURE_PRIORITY[x.feature] >= 6 && shows.includes(x.feature));
		const prev = ctx.scenes[i - 1];
		const repeats = prev && prev.visualType === V;
		let reason: string | null = null;
		let suggested: VisualType | null = null;
		if (dominant && FEATURE_PRIORITY[dominant.feature] >= 6 && !strongShown) {
			const multiDate = dominant.feature === 'date' && triggers.filter((x) => x.feature === 'date' && x.sentence === dominant.sentence).length > 1;
			suggested = multiDate ? 'timeline' : FEATURE_VISUAL[dominant.feature];
			reason = `Narration states ${dominant.feature} "${dominant.text}" that the ${V} visual cannot show.`;
		} else if (repeats) {
			const alt = triggers.map((x) => FEATURE_VISUAL[x.feature]).find((x) => x !== V);
			suggested = alt ?? 'kinetic';
			reason = `Repeats the previous scene's ${V} visual.`;
		} else if (V === 'illustration' && i > 0) {
			suggested = dominant ? FEATURE_VISUAL[dominant.feature] : 'kinetic';
			reason = 'Information-free illustration mid-story.';
		}
		if (suggested && reason && suggested !== V) {
			const src = dominant ?? triggers[0];
			const d = src ? deriveParams(ctx, s, src, suggested, triggers) : {claims: []};
			if (d.note && !d.params) {
				findings.push({rule: 'shots.params-withheld', category: 'visual', severity: 'info', message: `Scene "${s.sceneId}": ${d.note}.`, sceneId: s.sceneId, at: [s.narrationStart, s.narrationEnd], subjective: false});
			}
			suggestions.push({
				sceneId: s.sceneId,
				current: V,
				suggested,
				reason: `${reason}${d.claims.length ? ` Supported by ${d.claims.join(', ')}.` : ''}${d.note ? ` Note: ${d.note}.` : ''}`,
				...(d.params ? {params: {type: suggested, ...d.params}} : {}),
			});
		}
	});

	let maxRepeat = 0;
	let run = 0;
	shots.forEach((sh, k) => {
		run = k > 0 && shots[k - 1].technique === sh.technique ? run + 1 : 1;
		maxRepeat = Math.max(maxRepeat, run);
	});
	const duration = ctx.duration || 1;
	return {
		version: 1,
		episodeId: ctx.episode.id,
		generatedAt: new Date().toISOString(),
		profile: P.id,
		shots,
		sceneSuggestions: suggestions,
		variety: {
			distinctTechniques: new Set(shots.map((x) => x.technique)).size,
			maxRepeat,
			avgShotSeconds: shots.length ? r2(shots.reduce((a, x) => a + x.duration, 0) / shots.length) : 0,
			changesPer10s: r2((shots.length / duration) * 10),
		},
		findings: findings.map((f) => Finding.parse(f)),
	};
}

/** Absolute episode time (seconds) of a shot. */
export function shotTime(ctx: StoryContext, shot: Pick<Shot, 'sceneId' | 'start'>): number {
	const s = ctx.scenes.find((x) => x.sceneId === shot.sceneId);
	return s ? r3(s.narrationStart + shot.start) : shot.start;
}
