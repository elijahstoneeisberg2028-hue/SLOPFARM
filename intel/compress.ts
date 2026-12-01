/**
 * Story Intelligence — script compression and deterministic script variants.
 *
 *  - `scriptFromEpisode` turns episode.json scenes into ScriptScene[].
 *  - `TIGHTEN_RULES` are safe phrase rewrites ("in order to" → "to") that never
 *    touch numbers, names, dates or quotations.
 *  - `compressScript` tightens, then drops the lowest-value sentences until an
 *    estimated runtime target is met (hook / turn / payoff key sentences and
 *    sentences a visual depends on are never dropped).
 *  - `suspenseVariant`, `clarityVariant`, `visualVariant`, `dramaVariant`
 *    rearrange or trim existing words only: they never add facts, adjectives
 *    or claims, and every transform is checked with `diffFacts` (a scene whose
 *    rewrite would state an unsupported fact is reverted).
 *  - `variantPrompt` builds the system/user prompt for the AI or brief path.
 *
 * All edits keep the `*gold*` / `**crimson**` narration markup.
 * Isomorphic and deterministic (no Node APIs, no randomness).
 */
import type {Episode} from '../src/schema/episode';
import type {ScriptScene, StoryRole} from './schema';
import type {StoryContext} from './context';
import {episodeWps} from './context';
import {USABLE_STATUSES, extractDates, extractFacts, extractNames, factKey, findSupport, type ClaimLike} from './facts';
import {diffFacts} from './factdiff';
import {roleForBeat} from './roles';
import {contentWords, countWords, estimateSeconds, isPassive, overlap, splitSentences, stripMarkup, tokenize} from './text';

export type VariantMode = 'compress' | 'suspense' | 'clarity' | 'visual' | 'drama';
export const VARIANT_MODES: VariantMode[] = ['compress', 'suspense', 'clarity', 'visual', 'drama'];

/** Result of every transform: the new scenes and a human-readable change log. */
export interface VariantResult {
	scenes: ScriptScene[];
	changes: string[];
}

/* ================================================================ episode → script */

/**
 * Episode scenes as script scenes: narration with its markup, cited claims, the
 * story role (beats via roleForBeat; `other` inferred from the position among
 * narrated scenes; a silent end card → endcard) and the visual type. Silent
 * scenes are kept (narration "") so applying a version preserves them.
 */
export function scriptFromEpisode(episode: Episode): ScriptScene[] {
	const narrated = episode.scenes.map((s) => !!stripMarkup(s.narration ?? '').trim());
	const total = narrated.filter(Boolean).length;
	let k = 0;
	return episode.scenes.map((s, i) => {
		const beat = s.beat ?? 'other';
		let role: StoryRole;
		if (narrated[i]) role = roleForBeat(beat, k++, total);
		else if (beat === 'other' && s.visual.type === 'endCard') role = 'endcard';
		else role = roleForBeat(beat, i, episode.scenes.length);
		return {sceneId: s.id, role, narration: s.narration ?? '', claims: [...(s.claims ?? [])], visualType: s.visual.type};
	});
}

/** Two scripts state the same thing (scene order, ids, narration and claims). */
export function sameScenes(a: ScriptScene[], b: ScriptScene[]): boolean {
	if (a.length !== b.length) return false;
	return a.every((s, i) => {
		const t = b[i];
		const ca = [...(s.claims ?? [])].sort().join(',');
		const cb = [...(t.claims ?? [])].sort().join(',');
		return s.sceneId === t.sceneId && norm(s.narration) === norm(t.narration) && ca === cb;
	});
}

const norm = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/* ================================================================ markup-aware sentences */

/**
 * Split narration (with markup) into sentences, keeping each sentence's markup.
 * Uses the same boundaries as `splitSentences` (which works on stripped text).
 */
export function splitMarkupSentences(raw: string): string[] {
	const text = norm(raw);
	if (!text) return [];
	const map: number[] = [];
	let plain = '';
	let i = 0;
	while (i < text.length) {
		if (text.startsWith('**', i)) {
			const close = text.indexOf('**', i + 2);
			if (close > i + 2) {
				for (let k = i + 2; k < close; k++) map.push(k), (plain += text[k]);
				i = close + 2;
				continue;
			}
		}
		if (text[i] === '*') {
			const close = text.indexOf('*', i + 1);
			if (close > i + 1 && text[close + 1] !== '*') {
				for (let k = i + 1; k < close; k++) map.push(k), (plain += text[k]);
				i = close + 1;
				continue;
			}
		}
		map.push(i);
		plain += text[i];
		i++;
	}
	const sents = splitSentences(text);
	const starts: number[] = [];
	let cursor = 0;
	for (const s of sents) {
		const idx = plain.indexOf(s, cursor);
		if (idx < 0) return [text];
		let r = map[idx];
		while (r > 0 && text[r - 1] === '*') r--;
		starts.push(r);
		cursor = idx + s.length;
	}
	if (!starts.length) return [text];
	starts[0] = 0;
	return starts.map((s, j) => text.slice(s, j + 1 < starts.length ? starts[j + 1] : text.length).trim()).filter(Boolean);
}

/** Join sentences back into narration. */
const joinSentences = (s: string[]) => s.map((x) => x.trim()).filter(Boolean).join(' ');

/** Upper-case the first letter (skipping markup asterisks and opening quotes). */
export function capitalizeFirst(s: string): string {
	const m = /^([*"“‘'(\s]*)(\p{Ll})/u.exec(s);
	return m ? m[1] + m[2].toUpperCase() + s.slice(m[0].length) : s;
}

const startsUpper = (s: string) => /^[*"“‘'(\s]*\p{Lu}/u.test(s);

/** Tidy spacing and punctuation after an edit; ensure terminal punctuation. */
function tidy(s: string): string {
	let out = s
		.replace(/\s{2,}/g, ' ')
		.replace(/\s+([,.;:!?])/g, '$1')
		.replace(/([,;:])\s*([.!?])/g, '$2')
		.replace(/^[\s,;:—–-]+/, '')
		.replace(/,\s*,/g, ',')
		.trim();
	if (out && !/[.!?]["'”’)\]*]*$/.test(out)) out += '.';
	return out;
}

const FACT_KEYS = (raw: string, known?: string[]) => new Set(extractFacts(raw, undefined, known).map(factKey));
const sameKeys = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((k) => b.has(k));

/** Apply `fn` to the parts of `text` outside quotations (quotes are never edited). */
function outsideQuotes(text: string, fn: (part: string) => string): string {
	return text
		.split(/(“[^”]*”|"[^"]*")/)
		.map((part, i) => (i % 2 === 1 ? part : fn(part)))
		.join('');
}

/* ================================================================ tighten rules */

export interface TightenRule {
	id: string;
	/** Matched case-insensitively at word boundaries. */
	from: string;
	/** Replacement ('' = delete). A function receives the regex match. */
	to: string | ((m: RegExpExecArray) => string | null);
	/** Also consume a following comma (sentence adverbs such as "Basically,"). */
	comma?: boolean;
	pattern: RegExp;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function rule(id: string, from: string, to: TightenRule['to'], opts: {comma?: boolean; tail?: string} = {}): TightenRule {
	const body = from
		.trim()
		.split(/\s+/)
		.map(esc)
		.join('\\s+');
	const src = `(?<![\\p{L}\\p{N}'’*-])${body}${opts.tail ?? ''}(?![\\p{L}\\p{N}])${opts.comma ? ',?' : ''}${to === '' ? '\\s*' : ''}`;
	return {id, from, to, comma: opts.comma, pattern: new RegExp(src, 'giu')};
}

const IRREGULAR_PAST: Record<string, string> = {
	lose: 'lost', fall: 'fell', sell: 'sold', buy: 'bought', take: 'took', make: 'made', grow: 'grew', run: 'ran', hide: 'hid',
	bet: 'bet', go: 'went', come: 'came', see: 'saw', spend: 'spent', build: 'built', break: 'broke', sink: 'sank', rise: 'rose',
	think: 'thought', feel: 'felt', give: 'gave', get: 'got', find: 'found', tell: 'told', pay: 'paid', lend: 'lent', steal: 'stole',
	bleed: 'bled', fly: 'flew', speak: 'spoke', write: 'wrote', leave: 'left', keep: 'kept', win: 'won', shake: 'shook',
};

/** Simple past of a verb, or null when unsure (consonant doubling etc.). */
export function pastTense(verb: string): string | null {
	const v = verb.toLowerCase();
	if (IRREGULAR_PAST[v]) return IRREGULAR_PAST[v];
	if (/e$/.test(v)) return v + 'd';
	if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
	if (/[aeiou]{2}[^aeiou]$/.test(v) || /[^aeiou]{2}$/.test(v) || /[aeiou]w$/.test(v)) return v + 'ed';
	return null;
}

const startedTo = (m: RegExpExecArray): string | null => pastTense(m[1]);

/** Safe phrase rewrites. Order matters (longer phrases first). */
export const TIGHTEN_RULES: TightenRule[] = [
	rule('due-to-the-fact-that', 'due to the fact that', 'because'),
	rule('in-spite-of-the-fact-that', 'in spite of the fact that', 'although'),
	rule('despite-the-fact-that', 'despite the fact that', 'although'),
	rule('the-fact-that', 'the fact that', 'that'),
	rule('it-is-worth-noting-that', 'it is worth noting that', '', {comma: true}),
	rule('it-should-be-noted-that', 'it should be noted that', '', {comma: true}),
	rule('there-is-no-doubt-that', 'there is no doubt that', '', {comma: true}),
	rule('needless-to-say', 'needless to say', '', {comma: true}),
	rule('in-order-to', 'in order to', 'to'),
	rule('in-an-effort-to', 'in an effort to', 'to'),
	rule('so-as-to', 'so as to', 'to'),
	rule('was-able-to', 'was able to', 'could'),
	rule('were-able-to', 'were able to', 'could'),
	rule('has-the-ability-to', 'has the ability to', 'can'),
	rule('had-the-ability-to', 'had the ability to', 'could'),
	rule('at-that-point-in-time', 'at that point in time', 'then'),
	rule('at-this-point-in-time', 'at this point in time', 'now'),
	rule('at-that-point', 'at that point', 'then'),
	rule('a-total-of', 'a total of', ''),
	rule('in-the-process-of', 'in the process of', ''),
	rule('for-the-purpose-of', 'for the purpose of', 'for'),
	rule('with-regard-to', 'with regard to', 'about'),
	rule('in-regard-to', 'in regard to', 'about'),
	rule('the-majority-of', 'the majority of', 'most'),
	rule('in-the-event-that', 'in the event that', 'if'),
	rule('prior-to', 'prior to', 'before'),
	rule('subsequent-to', 'subsequent to', 'after'),
	rule('as-a-result-of', 'as a result of', 'because of'),
	rule('each-and-every', 'each and every', 'every'),
	rule('first-and-foremost', 'first and foremost', 'first'),
	rule('made-a-decision-to', 'made a decision to', 'decided to'),
	rule('make-a-decision-to', 'make a decision to', 'decide to'),
	rule('began-to', 'began to', startedTo, {tail: '\\s+(\\p{L}+)'}),
	rule('started-to', 'started to', startedTo, {tail: '\\s+(\\p{L}+)'}),
	rule('in-fact', 'in fact', '', {comma: true}),
	rule('very', 'very', ''),
	rule('really', 'really', ''),
	rule('actually', 'actually', '', {comma: true}),
	rule('basically', 'basically', '', {comma: true}),
	rule('just', 'just', ''),
	rule('quite', 'quite', ''),
];

/** Apply the tighten rules to one sentence. Returns the new text and the rule ids that fired. */
export function tightenSentence(raw: string, rules: TightenRule[] = TIGHTEN_RULES): {text: string; fired: string[]} {
	const fired: string[] = [];
	const upper = startsUpper(raw);
	let text = outsideQuotes(raw, (part) => {
		let p = part;
		for (const r of rules) {
			r.pattern.lastIndex = 0;
			p = p.replace(r.pattern, (...args: any[]) => {
				const match = args[0] as string;
				const groups = args.slice(1, -2);
				let rep: string | null;
				if (typeof r.to === 'function') {
					const m = Object.assign([match, ...groups], {index: 0, input: match}) as unknown as RegExpExecArray;
					rep = r.to(m);
					if (rep == null) return match;
				} else rep = r.to;
				fired.push(r.id);
				if (rep && /^\p{Lu}/u.test(match)) rep = rep[0].toUpperCase() + rep.slice(1);
				return rep;
			});
		}
		return p;
	});
	if (!fired.length) return {text: raw, fired};
	text = tidy(text).replace(/([.!?]["'”’)]*\s+\**)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
	if (upper) text = capitalizeFirst(text);
	return {text, fired};
}

/** Tighten every sentence of every scene; a rewrite that would change a fact is reverted. */
export function tightenScenes(scenes: ScriptScene[], known?: string[]): VariantResult {
	const changes: string[] = [];
	const out = scenes.map((s) => {
		const sents = splitMarkupSentences(s.narration);
		let changed = false;
		const next = sents.map((sent) => {
			const {text, fired} = tightenSentence(sent);
			if (!fired.length || text === sent) return sent;
			if (!sameKeys(FACT_KEYS(sent, known), FACT_KEYS(text, known)) || countWords(text) < 2) return sent;
			changed = true;
			changes.push(`Tightened ${s.sceneId} (${[...new Set(fired)].join(', ')}): "${stripMarkup(sent)}" → "${stripMarkup(text)}"`);
			return text;
		});
		return changed ? {...s, narration: joinSentences(next)} : s;
	});
	return {scenes: out, changes};
}

/* ================================================================ timing */

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Spoken seconds of a scene's narration: the real narration duration from the
 * context (narration basis) scaled by the estimate ratio when the text changed,
 * otherwise the words-per-second estimate.
 */
export function narrationSeconds(ctx: StoryContext, sceneId: string, raw: string): number {
	const wps = episodeWps(ctx.episode);
	const est = estimateSeconds(stripMarkup(raw), wps);
	if (!est) return 0;
	const span = ctx.scenes.find((s) => s.sceneId === sceneId);
	if (!span || !span.hasNarration) return est;
	const actual = span.narrationEnd - span.narrationStart;
	const baseEst = estimateSeconds(span.text, wps);
	if (norm(raw) === norm(span.markup)) return actual;
	return baseEst > 0 ? (actual * est) / baseEst : est;
}

/** Per-scene non-speech time on the timeline (gap to the next narration start; the last scene runs to the end). */
function sceneGaps(ctx: StoryContext): {lead: number; gaps: Map<string, number>; median: number} {
	const gaps = new Map<string, number>();
	const sc = ctx.scenes;
	sc.forEach((s, i) => {
		const nextStart = i + 1 < sc.length ? sc[i + 1].narrationStart : ctx.duration;
		gaps.set(s.sceneId, Math.max(0, nextStart - s.narrationEnd));
	});
	const narratedGaps = sc.filter((s) => s.hasNarration).map((s) => gaps.get(s.sceneId)!).sort((a, b) => a - b);
	const median = narratedGaps.length ? narratedGaps[Math.floor(narratedGaps.length / 2)] : 0.5;
	return {lead: sc[0]?.narrationStart ?? 0, gaps, median};
}

/**
 * Estimated runtime (seconds) of the episode if it used `scenes`: lead-in +
 * each kept scene's narration seconds + its gap to the next narration. With an
 * unchanged script on the narration basis this equals the real duration.
 */
export function estimateRuntime(ctx: StoryContext, scenes: ScriptScene[]): number {
	const {lead, gaps, median} = sceneGaps(ctx);
	let t = lead;
	for (const s of scenes) t += narrationSeconds(ctx, s.sceneId, s.narration) + (gaps.get(s.sceneId) ?? median);
	return round2(t);
}

/* ================================================================ compression */

const ROLE_WEIGHT: Record<StoryRole, number> = {hook: 3, payoff: 3, turn: 2.5, consequence: 1.5, escalation: 1.4, context: 1, cta: 0.3, endcard: 0};

/** Sentence openers that refer back to the previous sentence. */
const REFERENTIAL = /^[*"“]*(it|this|that|these|those|he|she|they|his|her|their|its|then|but|and|so|nothing|there)\b/i;

/** Strings shown on screen by a visual (labels, text, figures). */
export function visualText(visual: unknown): string[] {
	const out: string[] = [];
	const skip = new Set(['type', 'accent', 'style', 'align', 'illustration', 'silhouette', 'docType', 'file', 'x', 'y', 'sourceId', 'transition', 'from', 'to', 'zoom', 'zoomTo', 'center', 'at']);
	const walk = (v: unknown, key?: string) => {
		if (key && skip.has(key)) return;
		if (typeof v === 'string') out.push(stripMarkup(v));
		else if (Array.isArray(v)) v.forEach((x) => walk(x));
		else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
	};
	walk(visual);
	const vis = visual as {type?: string; prefix?: string; to?: number; suffix?: string};
	if (vis?.type === 'counter' && typeof vis.to === 'number') out.push(`${vis.prefix ?? ''}${vis.to}${vis.suffix ?? ''}`);
	return out.filter((s) => s.trim());
}

interface Sent {
	si: number;
	sj: number;
	sceneId: string;
	role: StoryRole;
	raw: string;
	keys: Set<string>;
	support: Set<string>;
	cost: number;
	protectedBy: string | null;
	words: string[];
	kept: boolean;
}

/** Claim ids (cited by the scene, or any usable claim when the scene cites none) that support the sentence's facts. */
function supportOf(raw: string, sceneClaims: ClaimLike[], known?: string[]): Set<string> {
	const out = new Set<string>();
	for (const f of extractFacts(raw, undefined, known)) {
		const sup = findSupport(f, sceneClaims);
		if (sup.supported) for (const id of sup.claimIds) out.add(id);
	}
	return out;
}

function sentencesOf(ctx: StoryContext, scenes: ScriptScene[]): Sent[] {
	const out: Sent[] = [];
	const visualOf = new Map(ctx.episode.scenes.map((s) => [s.id, s.visual]));
	scenes.forEach((s, si) => {
		const sents = splitMarkupSentences(s.narration);
		if (!sents.length) return;
		const total = narrationSeconds(ctx, s.sceneId, s.narration);
		const ests = sents.map((x) => Math.max(0.1, estimateSeconds(stripMarkup(x))));
		const estSum = ests.reduce((a, b) => a + b, 0);
		const sceneClaims = (s.claims ?? []).map((id) => ctx.claimById.get(id)).filter((c): c is ClaimLike => !!c);
		const role = s.role ?? 'context';
		const visual = visualOf.get(s.sceneId) as {type?: string; text?: string} | undefined;
		const vText = visual ? visualText(visual) : [];
		const vKeys = new Set(vText.flatMap((t) => extractFacts(t, undefined, ctx.knownNames).filter((f) => f.kind === 'number' || f.kind === 'quote').map(factKey)));
		const factCounts = sents.map((x) => extractFacts(x, undefined, ctx.knownNames).length);
		let turnKey = -1;
		if (role === 'turn') {
			let best = -1;
			factCounts.forEach((n, j) => {
				if (n >= best) (best = n), (turnKey = j);
			});
		}
		sents.forEach((raw, sj) => {
			const keys = FACT_KEYS(raw, ctx.knownNames);
			let protectedBy: string | null = null;
			if (role === 'hook' && sj === 0) protectedBy = 'hook sentence';
			else if (role === 'payoff' && sj === sents.length - 1) protectedBy = 'payoff sentence';
			else if (role === 'turn' && sj === turnKey) protectedBy = 'turn sentence';
			else if ([...keys].some((k) => vKeys.has(k))) protectedBy = `${visual?.type} visual shows its figure`;
			else if (visual?.type === 'quote' && (/[“"]/.test(raw) || overlap(contentWords(raw), contentWords(visual.text ?? '')) >= 0.3)) protectedBy = 'quote visual depends on it';
			out.push({
				si,
				sj,
				sceneId: s.sceneId,
				role,
				raw,
				keys,
				support: supportOf(raw, sceneClaims.length ? sceneClaims : ctx.claims.filter((c) => USABLE_STATUSES.includes(c.status)), ctx.knownNames),
				cost: (total * ests[sj]) / estSum,
				protectedBy,
				words: contentWords(raw),
				kept: true,
			});
		});
	});
	return out;
}

/** Value of keeping a sentence given the other kept sentences, with its reasons. */
function sentenceValue(x: Sent, all: Sent[]): {value: number; why: string[]} {
	const kept = all.filter((s) => s.kept && s !== x);
	const before = kept.filter((s) => s.si < x.si || (s.si === x.si && s.sj < x.sj));
	const seen = new Set(before.flatMap((s) => [...s.keys]));
	const newInfo = [...x.keys].filter((k) => !seen.has(k)).length;
	const otherSupport = new Set(kept.flatMap((s) => [...s.support]));
	const unique = [...x.support].filter((id) => !otherSupport.has(id)).length;
	const redundancy = kept.reduce((m, s) => Math.max(m, overlap(x.words, s.words)), 0);
	const next = all.find((s) => s.kept && s !== x && (s.si > x.si || (s.si === x.si && s.sj > x.sj)));
	const relied = next && REFERENTIAL.test(stripMarkup(next.raw)) ? 1 : 0;
	const emphasis = /\*/.test(x.raw) ? 0.3 : 0;
	const value = ROLE_WEIGHT[x.role] + 0.6 * newInfo + 0.8 * unique - 1.2 * redundancy + relied + emphasis;
	const why = [`role ${x.role}`, `${newInfo} new fact(s)`, `${unique} unique claim(s)`];
	if (redundancy > 0.2) why.push(`redundancy ${redundancy.toFixed(2)}`);
	if (relied) why.push('next sentence refers back to it');
	return {value, why};
}

/**
 * Compress a script to `targetSeconds` of estimated runtime: tighten phrases,
 * then repeatedly drop the kept sentence of lowest value (role importance +
 * new information + unique claim coverage − redundancy; ties → the longer
 * one). Protected sentences (hook / turn / payoff key sentences, sentences a
 * visual depends on) are never dropped. A scene whose every sentence goes is
 * dropped; claims needed only by dropped sentences are removed.
 */
export function compressScript(ctx: StoryContext, opts: {targetSeconds: number; scenes?: ScriptScene[]}): {scenes: ScriptScene[]; changes: string[]; estSeconds: number} {
	const base = opts.scenes ?? scriptFromEpisode(ctx.episode);
	const before = estimateRuntime(ctx, base);
	const tight = tightenScenes(base, ctx.knownNames);
	const changes = [...tight.changes];
	const sents = sentencesOf(ctx, tight.scenes);
	const runtimeOf = () => estimateRuntime(ctx, assemble(tight.scenes, sents, ctx).scenes);
	let est = runtimeOf();
	while (est > opts.targetSeconds) {
		const cands = sents.filter((s) => s.kept && !s.protectedBy);
		if (!cands.length) break;
		let best: {s: Sent; value: number; why: string[]} | null = null;
		for (const s of cands) {
			const v = sentenceValue(s, sents);
			if (!best || v.value < best.value - 1e-9 || (Math.abs(v.value - best.value) < 1e-9 && s.cost > best.s.cost)) best = {s, ...v};
		}
		best!.s.kept = false;
		changes.push(`Dropped from ${best!.s.sceneId} (−${best!.s.cost.toFixed(1)} s, value ${best!.value.toFixed(2)}: ${best!.why.join(', ')}): "${stripMarkup(best!.s.raw)}"`);
		est = runtimeOf();
	}
	const {scenes, dropped, claimChanges} = assemble(tight.scenes, sents, ctx);
	for (const id of dropped) changes.push(`Dropped scene ${id}: none of its sentences survived.`);
	changes.push(...claimChanges);
	const after = estimateRuntime(ctx, scenes);
	if (after > opts.targetSeconds) changes.push(`Target ${opts.targetSeconds} s not reached (${after} s): the remaining sentences are protected (hook, turn, payoff or visual figures).`);
	changes.unshift(`Compressed ${before} s → ${after} s (target ${opts.targetSeconds} s, ${ctx.basis === 'narration' ? 'real narration timings' : 'estimated timings'}).`);
	return {scenes, changes, estSeconds: after};
}

/** Rebuild scenes from kept sentences; drop empty scenes; prune claims only the dropped sentences needed. */
function assemble(scenes: ScriptScene[], sents: Sent[], ctx: StoryContext): {scenes: ScriptScene[]; dropped: string[]; claimChanges: string[]} {
	const out: ScriptScene[] = [];
	const dropped: string[] = [];
	const claimChanges: string[] = [];
	scenes.forEach((s, si) => {
		const mine = sents.filter((x) => x.si === si);
		if (!mine.length) return void out.push(s);
		const kept = mine.filter((x) => x.kept);
		if (!kept.length) return void dropped.push(s.sceneId);
		if (kept.length === mine.length) return void out.push(s);
		const needed = new Set(kept.flatMap((x) => [...x.support]));
		const droppedNeeds = new Set(mine.filter((x) => !x.kept).flatMap((x) => [...x.support]));
		const claims = (s.claims ?? []).filter((id) => needed.has(id) || !droppedNeeds.has(id));
		const removed = (s.claims ?? []).filter((id) => !claims.includes(id));
		if (removed.length) claimChanges.push(`${s.sceneId}: removed claim(s) ${removed.join(', ')} (only the dropped sentences needed them).`);
		void ctx;
		out.push({...s, narration: joinSentences(kept.map((x) => x.raw)), claims});
	});
	return {scenes: out, dropped, claimChanges};
}

/* ================================================================ fact guard */

/** Revert any scene of `out` that states a fact no usable claim supports. */
export function guardFacts(base: ScriptScene[], out: ScriptScene[], ctx: StoryContext, changes: string[]): ScriptScene[] {
	const byId = new Map(base.map((s) => [s.sceneId, s]));
	return out.map((s) => {
		const d = diffFacts(null, [s], ctx.claims, {known: ctx.knownNames});
		if (d.ok) return s;
		const orig = byId.get(s.sceneId);
		changes.push(`Reverted ${s.sceneId}: the rewrite stated unsupported ${d.unsupported.map((f) => `"${f.value}"`).join(', ')}.`);
		return orig ?? s;
	});
}

/* ================================================================ sentence surgery */

const SUBJECT_START = /^[*"“]*(?:he|she|it|they|we|nobody|no one|nothing|everyone|everything|london|\p{Lu}[\p{L}'’-]+|[£$€¥]?\d)/u;
const CONJ = /^(and|so|yet|but)\s+/i;

/**
 * Split a sentence at a semicolon or spaced dash (or ", but" / ", and" before
 * an independent clause). Returns null when no safe split exists.
 * A leading "and" on the second part is dropped; "but/so/yet" are kept.
 */
export function splitSentence(raw: string): [string, string] | null {
	const body = raw.replace(/([.!?]["'”’)\]*]*)$/, '');
	const end = raw.slice(body.length) || '.';
	const seps = [/;\s+/g, /\s+[—–]\s+/g, /\s+-\s+/g, /,\s+(?=(?:and|but|so|yet)\s)/gi];
	for (const sep of seps) {
		let best: {i: number; len: number} | null = null;
		const mid = body.length / 2;
		for (const m of body.matchAll(sep)) {
			const left = body.slice(0, m.index!);
			const rightCore = body.slice(m.index! + m[0].length).replace(CONJ, '');
			if (countWords(stripMarkup(left)) < 3 || countWords(stripMarkup(rightCore)) < 3) continue;
			if (!sep.source.startsWith(';') && !SUBJECT_START.test(rightCore)) continue;
			if (/[“"][^”"]*$/.test(left)) continue;
			if (!best || Math.abs(m.index! - mid) < Math.abs(best.i - mid)) best = {i: m.index!, len: m[0].length};
		}
		if (best) {
			const left = body.slice(0, best.i);
			let right = body.slice(best.i + best.len);
			right = right.replace(/^(\**)and\s+/i, '$1');
			return [tidy(left + '.'), tidy(capitalizeFirst(right) + end)];
		}
	}
	return null;
}

/* ================================================================ suspense */

const OUTCOME_WORDS = /\b(collaps\w*|brought down|bring down|bankrupt\w*|went bust|went under|ruin\w*|destroy\w*|wiped out|fail(?:ed|ure)|sentenced|jailed|convicted|imprisoned)\b/i;

/**
 * Withhold the outcome until the turn: in context/escalation scenes before the
 * first turn scene, a sentence that states an outcome figure or outcome word
 * loses the spoiling clause, or is removed when the scene has other sentences.
 * Within turn/escalation/consequence scenes, the reveal sentence (crimson
 * emphasis or a figure) moves to the end of its scene when nothing after it
 * refers back to it. The hook is never touched.
 */
export function suspenseVariant(ctx: StoryContext, scenes?: ScriptScene[]): VariantResult {
	const base = scenes ?? scriptFromEpisode(ctx.episode);
	const changes: string[] = [];
	const firstTurn = base.findIndex((s) => s.role === 'turn');
	const outcomeKeys = new Set(
		base
			.filter((s) => s.role === 'turn' || s.role === 'consequence' || s.role === 'payoff')
			.flatMap((s) => extractFacts(s.narration, undefined, ctx.knownNames).filter((f) => f.kind === 'number').map(factKey)),
	);
	const spoils = (raw: string) => OUTCOME_WORDS.test(stripMarkup(raw)) || [...FACT_KEYS(raw, ctx.knownNames)].some((k) => outcomeKeys.has(k));
	let out = base.map((s, i) => {
		if (firstTurn < 0 || i >= firstTurn || (s.role !== 'context' && s.role !== 'escalation')) return s;
		const sents = splitMarkupSentences(s.narration);
		const next: string[] = [];
		sents.forEach((raw, j) => {
			if (!spoils(raw)) return void next.push(raw);
			const parts = raw.split(/(,\s+|\s+[—–]\s+|:\s+)/);
			const clauses: string[] = [];
			for (let k = 0; k < parts.length; k += 2) clauses.push(parts[k]);
			const keep = clauses.filter((c) => !spoils(c));
			const softened = keep.length && keep.length < clauses.length ? tidy(keep.join(', ')) : null;
			if (softened && countWords(stripMarkup(softened)) >= 4) {
				changes.push(`Softened early spoiler in ${s.sceneId}: "${stripMarkup(raw)}" → "${stripMarkup(softened)}"`);
				next.push(capitalizeFirst(softened));
			} else if (sents.length > 1) {
				changes.push(`Removed early spoiler from ${s.sceneId}: "${stripMarkup(raw)}"`);
			} else {
				next.push(raw);
				changes.push(`Note: ${s.sceneId} gives away the outcome ("${stripMarkup(raw)}") but is its only sentence — kept.`);
			}
			void j;
		});
		return next.length === sents.length && next.every((x, k) => x === sents[k]) ? s : {...s, narration: joinSentences(next)};
	});
	out = out.map((s) => {
		if (!['turn', 'escalation', 'consequence'].includes(s.role ?? '')) return s;
		const sents = splitMarkupSentences(s.narration);
		if (sents.length < 2) return s;
		let reveal = sents.findIndex((x) => /\*\*[^*]+\*\*/.test(x));
		if (reveal < 0) {
			const counts = sents.map((x) => extractFacts(x, undefined, ctx.knownNames).filter((f) => f.kind === 'number').length);
			const max = Math.max(...counts);
			if (max > 0) reveal = counts.lastIndexOf(max);
		}
		if (reveal < 0 || reveal === sents.length - 1) return s;
		const after = sents.slice(reveal + 1);
		if (after.some((x) => REFERENTIAL.test(stripMarkup(x)))) return s;
		const next = [...sents.slice(0, reveal), ...after, sents[reveal]];
		changes.push(`Moved the reveal to the end of ${s.sceneId}: "${stripMarkup(sents[reveal])}"`);
		return {...s, narration: joinSentences(next)};
	});
	out = guardFacts(base, out, ctx, changes);
	if (!changes.length) changes.push('No early spoilers or misplaced reveals found — the script already withholds its outcome.');
	return {scenes: out, changes};
}

/* ================================================================ clarity */

/**
 * Clarity pass: split sentences longer than 18 words at semicolons, dashes or
 * clause conjunctions; refer to a person by surname after the first full-name
 * mention; keep at most one date per scene unless the date is the point
 * (emphasised, or a short sentence); passive voice is reported as a note.
 */
export function clarityVariant(ctx: StoryContext, scenes?: ScriptScene[]): VariantResult {
	const base = scenes ?? scriptFromEpisode(ctx.episode);
	const changes: string[] = [];
	const persons = new Map<string, string>();
	for (const s of base) {
		for (const n of extractNames(stripMarkup(s.narration), ctx.knownNames)) {
			const parts = n.raw.trim().split(/\s+/);
			if (n.kind === 'person' && parts.length >= 2 && !persons.has(n.raw)) persons.set(n.raw, parts[parts.length - 1]);
		}
	}
	const mentioned = new Set<string>();
	let out = base.map((s) => {
		let sents = splitMarkupSentences(s.narration);
		if (!sents.length) return s;
		let changed = false;
		// long sentences
		sents = sents.flatMap((raw) => {
			if (countWords(stripMarkup(raw)) <= 18) return [raw];
			const parts = splitSentence(raw);
			if (!parts) {
				changes.push(`Note: ${s.sceneId} has a ${countWords(stripMarkup(raw))}-word sentence with no safe split point.`);
				return [raw];
			}
			changed = true;
			changes.push(`Split a long sentence in ${s.sceneId}: "${stripMarkup(parts[0])}" / "${stripMarkup(parts[1])}"`);
			return parts;
		});
		// surnames after the first full mention
		sents = sents.map((raw) => {
			let text = raw;
			for (const [full, surname] of persons) {
				const re = new RegExp(`(?<![\\p{L}])${full.split(/\s+/).map(esc).join('\\s+')}(?![\\p{L}])`, 'gu');
				let first = !mentioned.has(full);
				text = text.replace(re, (m) => {
					if (first) {
						first = false;
						mentioned.add(full);
						return m;
					}
					return surname;
				});
			}
			if (text !== raw) {
				changed = true;
				changes.push(`${s.sceneId}: surname after the first full-name mention — "${stripMarkup(text)}"`);
			}
			return text;
		});
		// one date per scene
		const dated = sents.map((raw) => extractDates(stripMarkup(raw)));
		const totalDates = dated.reduce((a, d) => a + d.length, 0);
		if (totalDates > 1) {
			let keptOne = false;
			sents = sents.map((raw, j) => {
				let text = raw;
				for (const d of dated[j]) {
					const point = new RegExp(`\\*+[^*]*${esc(d.raw)}[^*]*\\*+`).test(raw) || countWords(stripMarkup(raw)) <= 6;
					if (point || !keptOne) {
						keptOne = true;
						continue;
					}
					const lead = new RegExp(`^(\\**)(?:in|on|by)\\s+\\**${esc(d.raw)}\\**,\\s*`, 'i');
					const trail = new RegExp(`\\s+(?:in|on|by)\\s+\\**${esc(d.raw)}\\**(?=[.!?]?["'”’)*]*$)`, 'i');
					const next = lead.test(text) ? capitalizeFirst(text.replace(lead, '$1')) : trail.test(text) ? text.replace(trail, '') : text;
					if (next !== text) {
						changes.push(`${s.sceneId}: removed the extra date "${d.raw}" (one date per scene).`);
						text = tidy(next);
						changed = true;
					} else changes.push(`Note: ${s.sceneId} states more than one date ("${d.raw}" could not be removed safely).`);
				}
				return text;
			});
		}
		const passive = sents.filter((x) => isPassive(stripMarkup(x)));
		let note = s.note;
		if (passive.length) {
			const msg = `Passive voice: ${passive.map((x) => `"${stripMarkup(x)}"`).join('; ')} — consider naming who acted (only if research says who).`;
			changes.push(`Note: ${s.sceneId}: ${msg}`);
			note = msg;
		}
		return changed || note !== s.note ? {...s, narration: changed ? joinSentences(sents) : s.narration, note} : s;
	});
	out = guardFacts(base, out, ctx, changes);
	if (!changes.length) changes.push('Already clear: no long sentences, repeated full names, stacked dates or passive voice.');
	return {scenes: out, changes};
}

/* ================================================================ visual */

const TEXT_VISUALS = new Set(['title', 'kinetic', 'headlines', 'document']);

/** One-line visual cue for a scene. */
function visualCue(visual: any): string {
	const type = visual?.type ?? 'unknown';
	const text = visualText(visual);
	const first = text[0] ? `"${text[0].slice(0, 60)}"` : '';
	switch (type) {
		case 'counter':
			return `counter rolls to ${visual.prefix ?? ''}${visual.to}${visual.suffix ?? ''} — say the figure once and let the roll land on it.`;
		case 'title':
		case 'kinetic':
		case 'headlines':
		case 'document':
			return `on-screen text ${first} — narration should add to it, not read it aloud.`;
		case 'map':
			return `map highlights ${(visual.highlight ?? []).join(', ') || 'a place'} — name the place only when it matters.`;
		case 'person':
		case 'company':
			return `introduces ${stripMarkup(visual.name ?? '')} — the card carries the biography; narrate the action.`;
		case 'barChart':
		case 'lineChart':
			return `chart carries the trend — narrate what it means, not each data point.`;
		case 'quote':
			return `quotation on screen — read it verbatim or not at all.`;
		case 'split':
			return `split screen contrasts two sides — name the conflict once and let the panels show the detail.`;
		case 'consequences':
			return `consequence list on screen — narrate the most important item only.`;
		case 'verdict':
			return `verdict card shows the sentence — one clear line of narration is enough.`;
		case 'endCard':
			return 'end card — silence or the call to action.';
		default:
			return `${type} visual ${first}`.trim();
	}
}

/**
 * Visual pass: remove narration clauses that merely repeat the on-screen text
 * of title / kinetic / headlines / document visuals (never the hook or payoff
 * key sentence, never a scene's only sentence), and add a visual-cue note to
 * every scene.
 */
export function visualVariant(ctx: StoryContext, scenes?: ScriptScene[]): VariantResult {
	const base = scenes ?? scriptFromEpisode(ctx.episode);
	const changes: string[] = [];
	const visualOf = new Map(ctx.episode.scenes.map((s) => [s.id, s.visual as any]));
	let out = base.map((s) => {
		const visual = visualOf.get(s.sceneId);
		const cue = visual ? visualCue(visual) : null;
		let next = s;
		if (visual && TEXT_VISUALS.has(visual.type)) {
			const screen = new Set(contentWords(visualText(visual).join(' ')));
			const sents = splitMarkupSentences(s.narration);
			const kept: string[] = [];
			sents.forEach((raw, j) => {
				const isKey = (s.role === 'hook' && j === 0) || (s.role === 'payoff' && j === sents.length - 1);
				const repeats = (t: string) => {
					const w = contentWords(t);
					return w.length >= 3 && w.filter((x) => screen.has(x)).length / w.length >= 0.8;
				};
				if (isKey) return void kept.push(raw);
				if (repeats(raw) && sents.length > 1) {
					changes.push(`${s.sceneId}: removed "${stripMarkup(raw)}" — it repeats the on-screen text.`);
					return;
				}
				const parts = raw.split(/(,\s+|\s+[—–]\s+|:\s+|;\s+)/);
				const clauses: string[] = [];
				for (let k = 0; k < parts.length; k += 2) clauses.push(parts[k]);
				if (clauses.length > 1) {
					const keep = clauses.filter((c) => !repeats(c));
					if (keep.length && keep.length < clauses.length) {
						const text = tidy(capitalizeFirst(keep.join(', ')));
						if (countWords(stripMarkup(text)) >= 4) {
							changes.push(`${s.sceneId}: cut a clause that repeats the screen — "${stripMarkup(raw)}" → "${stripMarkup(text)}"`);
							return void kept.push(text);
						}
					}
				}
				kept.push(raw);
			});
			if (kept.length !== sents.length || kept.some((x, k) => x !== sents[k])) next = {...next, narration: joinSentences(kept)};
		}
		if (cue && s.narration.trim()) {
			changes.push(`Visual cue ${s.sceneId}: ${cue}`);
			next = {...next, note: `Visual cue: ${cue}`};
		}
		return next;
	});
	out = guardFacts(base, out, ctx, changes);
	return {scenes: out, changes};
}

/* ================================================================ drama */

const TAIL_PREPS = /^(in|on|at|by|after|within|over|for)$/i;

/** Move a short trailing prepositional phrase after the last figure to the front, so the sentence ends on the figure. */
function endOnFigure(raw: string, known?: string[]): string | null {
	const body = raw.replace(/([.!?]["'”’)\]*]*)$/, '');
	const end = raw.slice(body.length) || '.';
	const facts = extractFacts(body, undefined, known).filter((f) => f.kind === 'number');
	if (!facts.length) return null;
	const last = facts[facts.length - 1];
	const plainBody = stripMarkup(body);
	const at = plainBody.lastIndexOf(last.value);
	if (at < 0) return null;
	const tail = plainBody.slice(at + last.value.length).trim();
	const toks = tail.split(/\s+/).filter(Boolean);
	if (!toks.length || toks.length > 6 || !TAIL_PREPS.test(toks[0]) || /[,;:—–]/.test(tail) || extractFacts(tail, undefined, known).length) return null;
	const tailRe = new RegExp(`\\s+${toks.map(esc).join('\\s+')}\\s*$`);
	if (!tailRe.test(body)) return null;
	const head = body.replace(tailRe, '');
	const lowerHead = /^\**(?:[A-Z][a-z]+)\b/.test(head) && !extractNames(stripMarkup(head).split(/\s+/)[0] ?? '', known).length ? head.replace(/^(\**)(\p{Lu})/u, (_m, a, b) => a + b.toLowerCase()) : head;
	return `${capitalizeFirst(tail)}, ${lowerHead}${end}`;
}

/**
 * Drama pass: split "X, which <verb> Y" into "X. That <verb> Y", break
 * sentences over 12 words at semicolons/dashes, and move a short trailing
 * phrase so a sentence ends on its key figure. Adds no adjectives and no facts.
 */
export function dramaVariant(ctx: StoryContext, scenes?: ScriptScene[]): VariantResult {
	const base = scenes ?? scriptFromEpisode(ctx.episode);
	const changes: string[] = [];
	let out = base.map((s) => {
		const sents = splitMarkupSentences(s.narration);
		if (!sents.length) return s;
		let changed = false;
		const next = sents.flatMap((raw0) => {
			let raw = raw0;
			const which = /^(.{12,}?),\s+which\s+((?:was|were|is|are|had|has|meant|made|left|cost|became|took|gave|\p{L}+ed)\b.*)$/u.exec(raw);
			if (which) {
				const parts = [tidy(which[1] + '.'), tidy(`That ${which[2]}`)];
				changes.push(`${s.sceneId}: split "…, which …" — "${stripMarkup(parts[0])}" / "${stripMarkup(parts[1])}"`);
				changed = true;
				return parts;
			}
			let parts: string[] = [raw];
			if (countWords(stripMarkup(raw)) > 12) {
				const sp = splitSentence(raw);
				if (sp) {
					changes.push(`${s.sceneId}: shorter sentences — "${stripMarkup(sp[0])}" / "${stripMarkup(sp[1])}"`);
					parts = sp;
					changed = true;
				}
			}
			return parts.map((p) => {
				const moved = endOnFigure(p, ctx.knownNames);
				if (!moved || !sameKeys(FACT_KEYS(p, ctx.knownNames), FACT_KEYS(moved, ctx.knownNames))) return p;
				changes.push(`${s.sceneId}: ends on the figure — "${stripMarkup(moved)}"`);
				changed = true;
				return moved;
			});
		});
		return changed ? {...s, narration: joinSentences(next)} : s;
	});
	out = guardFacts(base, out, ctx, changes);
	if (!changes.length) changes.push('No dramatic restructuring needed: sentences are short and already end on their figures.');
	return {scenes: out, changes};
}

/* ================================================================ AI / brief prompt */

const MODE_BRIEF: Record<VariantMode, string> = {
	compress: 'Shorten the script to the target runtime. Cut whole sentences or redundant clauses with the least information first; never cut the hook, the turn or the payoff line. Prefer cutting repeated context over cutting figures.',
	suspense: 'Withhold the final outcome until the turn: remove or soften early spoilers in the context scenes and end each scene on its reveal. Do not move facts between scenes in a way that changes what each scene claims.',
	clarity: 'Make every sentence easy to follow on first listen: at most ~18 words per sentence, surname after the first full-name mention, at most one date per scene unless the date is the point, active voice where the research names who acted.',
	visual: 'Let the visuals carry what they already show: remove narration that reads on-screen text aloud, and make each line add something the picture does not.',
	drama: 'Increase tension with rhythm only: shorter sentences, sentences that end on the key figure or word. Never add adjectives, intensifiers or facts.',
};

/**
 * System + user prompt for an AI rewrite (or a manual brief). The response
 * must be JSON {scenes: [{sceneId, narration, claims}]} using only the given
 * scene ids and claim ids.
 */
export function variantPrompt(ctx: StoryContext, mode: VariantMode, targetSeconds?: number, scenes?: ScriptScene[]): {system: string; prompt: string} {
	const base = scenes ?? scriptFromEpisode(ctx.episode);
	const usable = ctx.claims.filter((c) => USABLE_STATUSES.includes(c.status));
	const system = [
		'You are the script editor of INTERESTING TRADES, a faceless YouTube Shorts channel telling true financial-history stories as documentary (not investment advice).',
		'Integrity rules (non-negotiable):',
		'- Never invent facts, figures, dates, names, quotes or outcomes. Every number, date, name and quotation must already appear in the research claims provided, and each scene must cite (in "claims") the claim ids that support what it states.',
		'- Use only the claim ids listed. Claims marked as interpretation may be stated as interpretation only.',
		'- Distinguish allegation, charge, conviction and settlement exactly as the claims do.',
		'- You may use neutral glue words and rearrange or cut existing wording; do not add adjectives or intensifiers.',
		'- Keep the narration markup: *gold* for emphasis, **crimson** for alarm/loss. Keep scene ids; you may drop or reorder scenes but must not invent new ones.',
		'Respond with JSON only: {"scenes": [{"sceneId": string, "narration": string, "claims": string[]}]}.',
	].join('\n');
	const lines: string[] = [];
	lines.push(`Task: ${mode} variant of the script for episode "${ctx.episode.meta.title}" (${ctx.episode.id}).`);
	lines.push(MODE_BRIEF[mode]);
	const runtime = estimateRuntime(ctx, base);
	lines.push(`Current estimated runtime: ${runtime} s (${ctx.basis === 'narration' ? 'from real narration timings' : 'estimated'}).${targetSeconds ? ` Target runtime: ${targetSeconds} s.` : ''}`);
	lines.push('', 'Current script (scene id · role · visual · cited claims):');
	for (const s of base) {
		if (!s.narration.trim()) continue;
		lines.push(`- ${s.sceneId} · ${s.role ?? 'context'} · ${s.visualType ?? '?'} · [${(s.claims ?? []).join(', ')}]: ${s.narration}`);
	}
	const silent = base.filter((s) => !s.narration.trim()).map((s) => s.sceneId);
	if (silent.length) lines.push(`Silent scenes (keep them, narration ""): ${silent.join(', ')}`);
	lines.push('', 'Research claims you may use (id · status · claim):');
	for (const c of usable) lines.push(`- ${c.id} · ${c.status} · ${c.claim}${c.legalStage ? ` (legal stage: ${c.legalStage})` : ''}`);
	return {system, prompt: lines.join('\n')};
}

/** Number of words a script narrates (written tokens). */
export function scriptWords(scenes: ScriptScene[]): number {
	return scenes.reduce((a, s) => a + tokenize(stripMarkup(s.narration)).length, 0);
}
