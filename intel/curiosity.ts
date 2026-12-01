/**
 * Story Intelligence — curiosity loops.
 *
 * A storytelling analysis of the narration: which questions the script opens
 * (explicit questions, mystery markers, contradictions, withheld outcomes such
 * as "It never came.", promises, tension) and where a later sentence answers
 * them. It never inserts questions into a script. Isomorphic, deterministic.
 */
import type {CuriosityLoop, StoryRole} from './schema';
import {MARKERS, contentWords, hasMarker, splitSentences, stripMarkup} from './text';
import {extractDates, extractNames, extractNumbers} from './facts';
import type {StoryContext} from './context';

/** One narrated sentence with absolute timings. */
export interface TimedSentence {
	sceneId: string;
	sceneIndex: number;
	role: StoryRole;
	/** Index among all narrated sentences of the episode. */
	index: number;
	text: string;
	start: number;
	end: number;
}

const hasAlnum = (s: string) => /[\p{L}\p{N}]/u.test(s);

/**
 * Narrated sentences with absolute start/end seconds, from the scene word
 * timings (words are matched to sentences by their alphanumeric chunk count;
 * when counts disagree, time is shared in proportion to chunk counts).
 */
export function timedSentences(ctx: StoryContext): TimedSentence[] {
	const out: TimedSentence[] = [];
	for (const s of ctx.scenes) {
		if (!s.hasNarration || !s.text.trim()) continue;
		const sentences = splitSentences(s.text);
		const counts = sentences.map((x) => x.split(/\s+/).filter(hasAlnum).length);
		const words = s.words.filter((w) => hasAlnum(w.text));
		const total = counts.reduce((a, b) => a + b, 0);
		let k = 0;
		sentences.forEach((text, i) => {
			let start: number;
			let end: number;
			if (words.length === total && total > 0) {
				const first = words[k];
				const last = words[k + counts[i] - 1] ?? first;
				start = first?.start ?? s.narrationStart;
				end = last?.end ?? start;
			} else {
				const span = s.narrationEnd - s.narrationStart;
				const before = counts.slice(0, i).reduce((a, b) => a + b, 0);
				start = s.narrationStart + (span * before) / Math.max(1, total);
				end = s.narrationStart + (span * (before + counts[i])) / Math.max(1, total);
			}
			k += counts[i];
			out.push({sceneId: s.sceneId, sceneIndex: s.index, role: s.role, index: out.length, text, start: round3(start), end: round3(Math.max(start, end))});
		});
	}
	return out;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const clip = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const NEGATION = /\b(never|nothing|no one|nobody|didn't|did not|wasn't|was not|couldn't|could not|none)\b/i;
const PROMISE = /\b(here(?:'|’)s (?:how|why|what)|this is (?:how|why)|the reason|what happened next|would change|the answer|it all began|the truth)\b/i;
const TENSION = /\b(bet|betting|bets|gamble\w*|hop(?:e|ed|ing)|rebound|recover\w*|kept|waited|waiting|deadline|running out)\b/i;
const RESOLUTION = [...MARKERS.consequence, ...MARKERS.twist, ...MARKERS.certainty, 'because', 'so', 'which is why', 'the answer', 'that was', 'it was'];

/** Key content of a sentence used to match a resolution: content words, numbers, dates and names. */
function keysOf(text: string): Set<string> {
	const keys = new Set(contentWords(text).filter((w) => w.length > 3 || /\d/.test(w)));
	for (const n of extractNumbers(text)) keys.add(`#${n.value ?? n.raw}`);
	for (const d of extractDates(text)) if (d.year) keys.add(`@${d.year}`);
	for (const n of extractNames(text)) keys.add(`!${n.raw.toLowerCase().split(/\s+/).pop()}`);
	return keys;
}

/** Plain-words question for a loop. */
function questionFor(kind: CuriosityLoop['kind'], text: string, marker?: string): string {
	const plain = stripMarkup(text).replace(/[.!]+$/, '');
	switch (kind) {
		case 'explicit-question':
			return plain.endsWith('?') ? plain : `${plain}?`;
		case 'mystery': {
			const m = marker ? new RegExp(`\\b${marker.replace(/\s+/g, '\\s+')}\\b(\\s+(?:in|inside|behind|from|under|beneath|at)\\b[^,.;:—]*)`, 'i').exec(plain) : null;
			return m && /^(hidden|hid|buried|concealed|secret|secretly|missing|vanished|disappeared)$/i.test(marker ?? '') ? `What was ${marker}${m[1]}?`.replace(/\s+\?/, '?') : `What lies behind "${clip(plain, 60)}"?`;
		}
		case 'contradiction':
			return `How can both be true — "${clip(plain, 60)}"?`;
		case 'withheld-outcome':
			return `What happens after "${clip(plain, 50)}"?`;
		case 'promise':
			return `What is promised by "${clip(plain, 55)}"?`;
		case 'tension':
			return /\b(bet|betting|bets|gamble|hope|hoped|hoping|rebound|recover)/i.test(plain) ? `Will it pay off — "${clip(plain, 55)}"?` : `How did it come to this — "${clip(plain, 55)}"?`;
	}
}

/**
 * Curiosity loops opened and resolved by the narration. Detection is
 * per sentence, at most one loop per sentence; the first matching kind wins
 * (explicit question → withheld outcome → mystery → contradiction → promise →
 * tension, plus a "how?" loop for an outcome-first hook). A loop resolves at
 * the first later sentence with a resolution cue that shares key content
 * (content words, numbers, dates, names) — withheld outcomes, tension and the
 * hook's "how?" also resolve on the first consequence that follows.
 */
export function trackCuriosity(ctx: StoryContext): CuriosityLoop[] {
	const sentences = timedSentences(ctx);
	const loops: CuriosityLoop[] = [];
	const firstHookScene = sentences[0]?.sceneId;
	const timedIndex = (l: CuriosityLoop) => sentences.findIndex((x) => x.sceneId === l.opened.sceneId && x.start === l.opened.t);
	sentences.forEach((s, i) => {
		const text = s.text;
		const words = text.split(/\s+/).length;
		let kind: CuriosityLoop['kind'] | null = null;
		let marker: string | undefined;
		const evidence: string[] = [];
		const mystery = hasMarker(text, MARKERS.mystery);
		const contrast = hasMarker(text, ['but', 'yet', 'however', 'instead', 'on paper', 'in reality', 'only', 'nobody', 'never', 'while', 'whereas']);
		if (/\?\s*$/.test(text)) kind = 'explicit-question';
		else if (words <= 6 && NEGATION.test(text) && i > 0) {
			kind = 'withheld-outcome';
			evidence.push(`short negated beat: "${text}"`);
		} else if (mystery.length && s.role !== 'payoff' && !loops.some((l) => l.kind === 'mystery' && timedIndex(l) >= i - 2)) {
			kind = 'mystery';
			marker = mystery[0];
			evidence.push(`mystery marker: ${mystery.join(', ')}`);
		} else if (contrast.length && s.role !== 'payoff' && s.role !== 'consequence' && /[.;:—]|\bbut\b|\bonly\b/.test(text)) {
			kind = 'contradiction';
			evidence.push(`contrast marker: ${contrast.join(', ')}`);
		} else if (PROMISE.test(text)) {
			kind = 'promise';
			evidence.push(`promise: "${PROMISE.exec(text)![0]}"`);
		} else if (s.sceneId === firstHookScene && hasMarker(text, [...MARKERS.consequence, ...MARKERS.stakes]).length) {
			kind = 'tension';
			evidence.push(`outcome-first hook (${hasMarker(text, [...MARKERS.consequence, ...MARKERS.stakes]).join(', ')}) leaves "how?" open`);
		} else if (TENSION.test(text) && ['escalation', 'context'].includes(s.role)) {
			kind = 'tension';
			evidence.push(`tension cue: "${TENSION.exec(text)![0]}"`);
		}
		if (!kind) return;
		const keys = keysOf(text);
		const outcomeKind = kind === 'withheld-outcome' || kind === 'tension';
		// Concealment and contradiction resolve when the truth comes out: the turn or its consequence.
		const exposureKind = kind === 'mystery' || kind === 'contradiction';
		let resolved: CuriosityLoop['resolved'] = null;
		for (const later of sentences.slice(i + 1)) {
			const cues = hasMarker(later.text, RESOLUTION);
			if (!cues.length && !NEGATION.test(later.text)) continue;
			const shared = [...keysOf(later.text)].filter((k) => keys.has(k));
			const consequence = hasMarker(later.text, MARKERS.consequence).length > 0;
			const ok =
				(cues.length && shared.length >= 1 && (shared.some((k) => /^[#@!]/.test(k)) || shared.length >= 2)) ||
				(outcomeKind && consequence && ['turn', 'consequence', 'payoff', 'escalation'].includes(later.role)) ||
				(exposureKind && consequence && ['turn', 'consequence'].includes(later.role)) ||
				(kind === 'tension' && s.sceneId === firstHookScene && consequence && ['turn', 'consequence'].includes(later.role)) ||
				(kind === 'tension' && NEGATION.test(later.text) && later.index - s.index <= 2);
			if (ok) {
				resolved = {sceneId: later.sceneId, t: later.start, text: later.text};
				evidence.push(`resolved by ${shared.length ? `shared ${shared.slice(0, 4).map((k) => k.replace(/^[#@!]/, '')).join(', ')}` : 'the outcome that follows'}${cues.length ? ` + cue "${cues[0]}"` : ''}`);
				break;
			}
		}
		loops.push({id: `L${loops.length + 1}`, question: questionFor(kind, text, marker), kind, opened: {sceneId: s.sceneId, t: s.start, text}, resolved, evidence});
	});
	return loops;
}
