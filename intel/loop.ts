/**
 * Story Intelligence — loop-ending analysis.
 *
 * Shorts replay automatically: when the final line flows back into the opening,
 * a second watch feels intentional. This module compares the final narrated
 * sentence and visual with the opening hook and visual — shared entities and
 * numbers, whether the ending recontextualises the opening's key term, how
 * naturally the last line runs into the first, and whether the story closes on
 * its own — and proposes loop strategies whose examples quote ONLY existing
 * sentences and claims. It never forces a loop: when the ending does not lead
 * back naturally the verdict says so.
 *
 * Isomorphic and deterministic.
 */
import type {LoopAnalysis, LoopStrategy} from './schema';
import {BANNED_OPENERS, MARKERS, contentWords, hasMarker, matchRules, splitSentences, stripMarkup} from './text';
import {extractDates, extractNames, extractNumbers} from './facts';
import {usableClaims, type SceneSpan, type StoryContext} from './context';
import {describeVisual} from './retention';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const r2 = (n: number) => Math.round(n * 100) / 100;
const uniq = <T,>(xs: T[]) => [...new Set(xs)];

/** Spoken-number words → value, so "two centuries" can echo "1762" only through a claim, never by guessing. */
const NUMBER_WORDS: Record<string, number> = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twice: 2};

/** Synonym groups used to detect that two lines talk about the same thing. */
const SYNONYMS: string[][] = [
	['bank', 'barings', 'firm', 'institution', 'house'],
	['trader', 'broker', 'dealer'],
	['century', 'centuries', 'year', 'years', 'history', 'stood', 'founded', 'since'],
	['collapse', 'collapsed', 'undone', 'broke', 'brought', 'down', 'sank', 'fell', 'fall', 'ruin', 'ruined', 'wiped'],
	['hid', 'hidden', 'buried', 'secret', 'concealed'],
	['check', 'checking', 'checked', 'audit', 'auditor', 'oversight', 'control'],
];

const groupOf = (w: string) => SYNONYMS.findIndex((g) => g.includes(w));

interface Line {
	scene: SceneSpan;
	text: string;
	words: string[];
	names: string[];
	numbers: string[];
}

const lineOf = (scene: SceneSpan, text: string, ctx: StoryContext): Line => ({
	scene,
	text,
	words: contentWords(text),
	names: extractNames(text, ctx.knownNames).map((n) => n.raw.toLowerCase().split(/\s+/).pop()!),
	numbers: [...extractNumbers(text).map((n) => String(n.value ?? n.raw)), ...extractDates(text).map((d) => String(d.year ?? d.raw))],
});

/** Opening (first narrated sentence) and ending (last narrated sentence) of the episode, or null. */
export function loopEnds(ctx: StoryContext): {opening: Line; ending: Line} | null {
	const narrated = ctx.scenes.filter((s) => s.hasNarration && s.text.trim());
	if (!narrated.length) return null;
	const first = narrated[0];
	const last = narrated[narrated.length - 1];
	const openSentence = splitSentences(first.text)[0] ?? first.text;
	const endSentences = splitSentences(last.text);
	const endSentence = endSentences[endSentences.length - 1] ?? last.text;
	return {opening: lineOf(first, openSentence, ctx), ending: lineOf(last, endSentence, ctx)};
}

/**
 * Judge whether the ending loops naturally into the opening. Scores are 0..1
 * (`score` 0..100); strategies quote only existing narration and claim text.
 */
export function analyzeLoop(ctx: StoryContext): LoopAnalysis {
	const ends = loopEnds(ctx);
	if (!ends) {
		return {score: 0, closure: 0, recontextualization: 0, transition: 0, irritationRisk: 'high', natural: false, strategies: [{kind: 'none', description: 'The episode has no narration to loop.'}], verdict: 'No narration — nothing to loop.', evidence: []};
	}
	const {opening, ending} = ends;
	const evidence: string[] = [`Opening (${opening.scene.sceneId}): "${opening.text}"`, `Ending (${ending.scene.sceneId}): "${ending.text}"`];

	// ---- shared terms
	const sharedWords = opening.words.filter((w) => ending.words.includes(w));
	const sharedGroups = uniq(opening.words.map(groupOf).filter((g) => g >= 0 && ending.words.some((w) => groupOf(w) === g)));
	const sharedNames = opening.names.filter((n) => ending.names.includes(n));
	const sharedNumbers = opening.numbers.filter((n) => ending.numbers.includes(n));
	const openNum = (t: string) => tokensOf(t).map((w) => NUMBER_WORDS[w]).filter((x) => x !== undefined);
	const spokenShared = openNum(opening.text).filter((n) => openNum(ending.text).includes(n)).map(String);
	const shared = uniq([...sharedWords, ...sharedNames, ...sharedNumbers, ...spokenShared]);
	if (shared.length) evidence.push(`Shared terms: ${shared.join(', ')}.`);
	if (sharedGroups.length) evidence.push(`Shared ideas: ${sharedGroups.map((g) => SYNONYMS[g][0]).join(', ')}.`);

	// ---- key term of the opening: its most specific shared content word (name > number > word)
	const keyTerm = sharedNames[0] ?? sharedNumbers[0] ?? sharedWords.find((w) => w.length > 3) ?? sharedWords[0] ?? null;

	// ---- recontextualisation: the ending repeats an opening idea AND adds information that reframes it
	const newInEnding = ending.words.filter((w) => !opening.words.includes(w) && groupOf(w) < 0);
	const reframing = hasMarker(ending.text, [...MARKERS.contrast, ...MARKERS.twist, ...MARKERS.mystery]).length + (/\b(nobody|no one|never|only|undone|all along)\b/i.test(ending.text) ? 1 : 0);
	const overlapStrength = Math.min(1, (shared.length + sharedGroups.length) / 3);
	const recontextualization = clamp01(overlapStrength * (0.35 + 0.15 * Math.min(3, newInEnding.length) + 0.2 * Math.min(1, reframing)));
	if (newInEnding.length && overlapStrength) evidence.push(`The ending adds: ${newInEnding.slice(0, 5).join(', ')}.`);

	// ---- transition naturalness: last line → first line
	const endsClean = /[.!]["'”’)]*$/.test(ending.text);
	const endsQuestion = /\?["'”’)]*$/.test(ending.text);
	const openingRestarts = /^\W*(in|on|by|at)\s+\d/i.test(opening.text) || matchRules(opening.text, BANNED_OPENERS).length > 0;
	const shortEnding = contentWords(ending.text).length <= 10;
	const transition = clamp01(0.2 + 0.3 * overlapStrength + (shortEnding ? 0.15 : 0) + (endsClean || endsQuestion ? 0.1 : 0) + (openingRestarts ? 0 : 0.15) + (endsQuestion && /\b(how|why|what|one|this)\b/i.test(opening.text) ? 0.1 : 0));
	if (openingRestarts) evidence.push('The opening starts on a date/intro, which reads as a fresh start rather than a continuation.');

	// ---- closure: does the story resolve on its own?
	const lastThree = ctx.scenes.filter((s) => s.hasNarration).slice(-3);
	const consequences = lastThree.reduce((a, s) => a + hasMarker(s.text, MARKERS.consequence).length, 0);
	const payoffRole = ['payoff', 'consequence'].includes(ending.scene.role) || ['final_line', 'consequences', 'reveal'].includes(ending.scene.beat);
	const closure = clamp01((payoffRole ? 0.45 : 0.2) + 0.15 * Math.min(2, consequences) + (endsClean ? 0.15 : 0) + (endsQuestion ? -0.1 : 0.1));

	const natural = transition >= 0.55 && overlapStrength > 0 && recontextualization >= 0.3;
	const irritationRisk: LoopAnalysis['irritationRisk'] = natural ? 'low' : transition < 0.4 || overlapStrength === 0 ? 'high' : 'medium';
	const score = Math.round(100 * (0.3 * closure + 0.35 * recontextualization + 0.35 * transition));

	// ---- strategies (examples quote existing text only)
	const strategies: LoopStrategy[] = [];
	const firstWords = opening.text.split(/\s+/).slice(0, 6).join(' ');
	const lastWords = ending.text.split(/\s+/).slice(-6).join(' ');
	if (overlapStrength > 0 && keyTerm) {
		strategies.push({kind: 'echo', description: `The ending already repeats "${keyTerm}" from the opening — keep that word in the final line so the replay lands on it.`, example: `"…${lastWords}" → "${firstWords}…"`});
	}
	const openFacts = [...extractNumbers(opening.text).map((n) => n.raw), ...extractDates(opening.text).map((d) => d.raw)];
	const callbackClaim = usableClaims(ctx).find((c) => opening.scene.claims.includes(c.id) && openFacts.some((f) => stripMarkup(c.claim).includes(f)) && !ending.scene.claims.includes(c.id));
	if (callbackClaim && !sharedNumbers.length) {
		const f = openFacts.find((x) => stripMarkup(callbackClaim.claim).includes(x))!;
		strategies.push({kind: 'callback', description: `The ending does not restate "${f}"; the opening's documented fact can be called back visually (on-screen figure), without adding a spoken fact.`, example: `${callbackClaim.id}: ${stripMarkup(callbackClaim.claim)}`});
	}
	if (endsQuestion || /\?/.test(opening.text)) {
		strategies.push({kind: 'question-return', description: 'One end holds a question; the replay answers or re-asks it.', example: `"${ending.text}" → "${opening.text}"`});
	}
	const firstVisual = describeVisual(opening.scene, ctx);
	const lastVisual = describeVisual(ending.scene, ctx);
	const endCard = ctx.scenes[ctx.scenes.length - 1];
	strategies.push({
		kind: 'visual-match',
		description: opening.scene.visualType === ending.scene.visualType ? `Opening and ending share a ${opening.scene.visualType} visual — match their framing so the replay cut is invisible.` : `End on a frame that echoes the opening visual (${firstVisual}) instead of ${lastVisual}.`,
		example: `${lastVisual} → ${firstVisual}`,
	});
	if (endCard && endCard.visualType === 'endCard' && !endCard.hasNarration) {
		strategies.push({kind: 'cut-to-open', description: 'A silent end card sits between the last line and the replay; a loop cut drops it (or shortens it) so the final line runs straight into the first frame.', example: `"…${lastWords}" | "${firstWords}…"`});
	}
	if (!natural) {
		strategies.unshift({kind: 'none', description: irritationRisk === 'high' ? 'Do not force a loop: the ending and opening share too little, and a forced bridge line would irritate on replay.' : 'A loop is possible but not natural yet; the story closes on its own — only loop if the edit makes the bridge invisible.'});
	}

	const verdict = natural
		? `Natural loop (${score}/100): the ending returns to "${keyTerm}" and reframes it${reframing ? ' with new meaning' : ''}; closure ${Math.round(closure * 100)}%.`
		: closure >= 0.6
			? `No natural loop (${score}/100), and none is needed — the story closes on its own (closure ${Math.round(closure * 100)}%). Do not force one.`
			: `Weak loop and weak closure (${score}/100): strengthen the final line from existing claims before considering a loop.`;
	return {score, closure: r2(closure), recontextualization: r2(recontextualization), transition: r2(transition), irritationRisk, natural, strategies, verdict, evidence};
}

const tokensOf = (t: string) => stripMarkup(t).toLowerCase().match(/[a-z]+/g) ?? [];
