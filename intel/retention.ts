/**
 * Story Intelligence — retention analysis.
 *
 * Reads the script on its real (or estimated) timeline and reports what
 * costs viewers: slow or generic hooks, exposition, density spikes, dead
 * zones, weak transitions, payoff placement, generic endings, unresolved or
 * missing curiosity loops, chronology slips, length and speech rate. Every
 * finding carries a stable rule id. Isomorphic and deterministic (apart from
 * `generatedAt`).
 */
import type {Finding, HookStrategy, RetentionReport, SentenceMetrics, Severity} from './schema';
import {
	BANNED_OPENERS,
	GENERIC_ENDINGS,
	MARKERS,
	contentWords,
	countWords,
	fleschReadingEase,
	hasMarker,
	isPassive,
	matchRules,
	nowIso,
	stripMarkup,
	syllables,
	tokenize,
} from './text';
import {extractDates, extractFacts, extractNames, extractNumbers, factKey} from './facts';
import type {SceneSpan, StoryContext} from './context';
import {evaluateHook} from './hooks';
import {STRUCTURES, classifyStructure, detectRoles} from './structure';
import {timedSentences, trackCuriosity, type TimedSentence} from './curiosity';
import {adviseLength} from './length';

/**
 * Weights of the overall retention score (sum 1.0): the opening decides
 * whether anyone stays (0.25); momentum, clarity, curiosity, payoff and
 * pacing share the rest equally (0.15 each).
 */
export const RETENTION_WEIGHTS = {opening: 0.25, momentum: 0.15, clarity: 0.15, curiosity: 0.15, payoff: 0.15, pacing: 0.15} as const;

/** Density thresholds per 5-second window. */
export const DENSITY_LIMITS = {numbers: 2, dates: 2, names: 3, orgs: 2} as const;

const WINDOW = 5;
const r2 = (n: number) => Math.round(n * 100) / 100;
const r1 = (n: number) => Math.round(n * 10) / 10;
const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const SEV_ORDER: Severity[] = ['critical', 'major', 'minor', 'info'];
const STORY_RULES = /^(hook|context|payoff|ending|curiosity|chronology)\b/;
const FLASHBACK = /\b(earlier|before (?:that|this|then)|back in|years? (?:before|earlier)|had been|had (?:already )?\w+ed|since|founded|originally|at first|in the beginning|once)\b/i;
const WEAK_START = /^(?:and so|and then|also|anyway|next|moving on|so,|besides)\b/i;
const REFERENCE = /^(?:he|she|it|they|his|her|its|their|this|that|these|those|then|but|yet|so|still|by|within|three|two|days?|weeks?)\b/i;

/** Every string leaf of a visual (on-screen text), markup stripped. */
function visualStrings(v: unknown, out: string[] = []): string[] {
	if (typeof v === 'string') out.push(stripMarkup(v));
	// Displayed numbers (counter targets, chart values) count as on-screen text too.
	else if (typeof v === 'number' && Number.isFinite(v)) out.push(String(v));
	else if (Array.isArray(v)) v.forEach((x) => visualStrings(x, out));
	else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['type', 'file', 'accent', 'illustration', 'silhouette', 'style', 'x', 'y', 'from', 'src'].includes(k)) visualStrings(x, out);
	return out;
}

/** One-line description of a scene's opening visual ("title: The Trader Who Broke Barings"). */
export function describeVisual(scene: SceneSpan | undefined, ctx: StoryContext): string {
	if (!scene) return 'none';
	const v = ctx.episode.scenes[scene.index]?.visual as unknown as Record<string, unknown> | undefined;
	if (!v) return scene.visualType;
	const main = ['title', 'headline', 'name', 'label', 'defendant', 'docType'].map((k) => v[k]).find((x) => typeof x === 'string') as string | undefined;
	return main ? `${scene.visualType}: ${stripMarkup(main)}` : scene.visualType;
}

const normalise = (s: string) => stripMarkup(s).toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}£$€¥ ]+/gu, ' ').replace(/\s+/g, ' ').trim();

/**
 * Analyse the episode's script for retention. `opts.hookStrategy` labels the
 * opening (e.g. the selected Hook Lab strategy) and steers its evaluation.
 */
export function analyzeRetention(ctx: StoryContext, opts?: {hookStrategy?: HookStrategy | null}): RetentionReport {
	const profile = ctx.profile;
	const timed = timedSentences(ctx);
	const findings: Finding[] = [];
	const add = (rule: string, severity: Severity, message: string, extra: Partial<Finding> = {}) =>
		findings.push({rule, category: STORY_RULES.test(rule) ? 'story' : 'retention', severity, message, evidence: [], subjective: true, ...extra});

	// ---------------------------------------------------------------- sentences
	const seenFacts = new Set<string>();
	const seenWords = new Set<string>();
	const sentences: SentenceMetrics[] = timed.map((s) => {
		const words = countWords(s.text);
		const syl = tokenize(s.text).reduce((a, t) => a + syllables(t), 0);
		const names = extractNames(s.text, ctx.knownNames);
		const facts = extractFacts(s.text, s.sceneId, ctx.knownNames);
		let fresh = 0;
		for (const f of facts) {
			const k = factKey(f);
			if (!seenFacts.has(k)) {
				seenFacts.add(k);
				fresh++;
			}
		}
		const cw = contentWords(s.text);
		const repeated = cw.filter((w) => seenWords.has(w)).length;
		const newWords = new Set(cw.filter((w) => !seenWords.has(w))).size;
		cw.forEach((w) => seenWords.add(w));
		const dur = Math.max(0.1, s.end - s.start);
		return {
			sceneId: s.sceneId,
			index: s.index,
			text: s.text,
			start: s.start,
			end: s.end,
			words,
			syllables: syl,
			wps: r2(words / dur),
			numbers: extractNumbers(s.text).map((n) => n.raw),
			dates: extractDates(s.text).map((d) => d.raw),
			names: names.filter((n) => n.kind !== 'org').map((n) => n.raw),
			orgs: names.filter((n) => n.kind === 'org').map((n) => n.raw),
			passive: isPassive(s.text),
			// New facts (numbers, dates, names, quotes) + one unit for ≥3 new content words.
			newInfo: fresh + (newWords >= 3 ? 1 : 0),
			repetition: cw.length ? r2(repeated / cw.length) : 0,
		};
	});
	const narrated = ctx.scenes.filter((s) => s.hasNarration);
	const totalWords = sentences.reduce((a, s) => a + s.words, 0);
	const speechTime = sentences.reduce((a, s) => a + Math.max(0, s.end - s.start), 0);
	const wps = speechTime > 0 ? r2(totalWords / speechTime) : 0;
	const roles = detectRoles(ctx);
	const roleOf = new Map(roles.map((r) => [r.sceneId, r.role]));

	// ---------------------------------------------------------------- hook
	const hookSentence = timed[0] as TimedSentence | undefined;
	const hookScene = narrated[0];
	const hookText = hookSentence?.text ?? '';
	const firstVisual = describeVisual(ctx.scenes[0], ctx);
	let hookScore = 0;
	let dateFirst = false;
	if (hookSentence) {
		for (const r of matchRules(hookText, BANNED_OPENERS)) {
			const at: [number, number] = [hookSentence.start, hookSentence.end];
			if (r.rule === 'hook.date-first') {
				dateFirst = true;
				add('hook.date-first', r.severity, r.message, {sceneId: hookSentence.sceneId, at, evidence: [hookText], suggestion: 'Open on the consequence or the money; move the year into the context beat.'});
			} else add('hook.banned-opener', r.severity, r.message, {sceneId: hookSentence.sceneId, at, evidence: [hookText, r.rule], subjective: false, suggestion: 'Open on the most striking documented fact.'});
		}
		if (hookSentence.end > profile.hookMaxSeconds) {
			add('hook.slow', hookSentence.end > profile.hookMaxSeconds * 1.5 ? 'major' : 'minor', `The hook sentence ends at ${r1(hookSentence.end)} s — after the ${profile.label} hook window of ${profile.hookMaxSeconds} s.`, {
				sceneId: hookSentence.sceneId,
				at: [0, hookSentence.end],
				evidence: [hookText],
				subjective: false,
				suggestion: `Cut the hook to land its key fact within ${profile.hookMaxSeconds} s (try the Hook Lab).`,
			});
		}
		const nums = extractNumbers(hookText).filter((n) => n.kind !== 'ordinal');
		const money = nums.filter((n) => n.kind === 'money');
		const dates = extractDates(hookText);
		const names = extractNames(hookText, ctx.knownNames);
		const key = money[0]?.raw ?? nums[0]?.raw ?? (dates.length ? (dateFirst ? dates[dates.length - 1] : dates[0]).raw : undefined) ?? names[0]?.raw;
		if (key) {
			const screen = normalise(visualStrings(ctx.episode.scenes[ctx.scenes[0]?.index ?? 0]?.visual).join(' '));
			const digits = key.match(/\d+/g);
			const shown = digits ? digits.every((d) => screen.includes(d)) : screen.includes(normalise(key));
			if (!shown) add('hook.first-visual', 'minor', `The opening visual (${firstVisual}) does not show the hook's key fact "${key}".`, {sceneId: ctx.scenes[0]?.sceneId, at: [0, hookSentence.end], evidence: [hookText], suggestion: `Put "${key}" on screen in the first frame (counter, headline or document).`});
		}
		const evalHook = evaluateHook(
			{id: 'opening', text: hookText, strategy: opts?.hookStrategy ?? 'consequence', claims: (hookScene?.claims ?? []).filter((id) => ctx.claimById.has(id)), visual: firstVisual, source: 'auto', status: 'candidate', createdAt: ''},
			ctx,
		);
		hookScore = evalHook.total;
	}

	// ---------------------------------------------------------------- context exposition
	const hookEnd = hookScene?.narrationEnd ?? 0;
	const firstEsc = narrated.find((s) => ['escalation', 'turn'].includes(roleOf.get(s.sceneId) ?? s.role));
	if (!firstEsc && narrated.length > 2) add('context.exposition', 'major', 'No scene escalates — the story never raises its stakes.', {suggestion: 'Turn a context beat into an escalation: a number that grows, a risk that compounds.'});
	else if (firstEsc && hookScene) {
		const [c0, c1] = STRUCTURES.investigation.timing.context!;
		const allowed = (c1 - c0) * ctx.duration;
		const spent = firstEsc.start - hookEnd;
		if (spent > allowed * 1.4) add('context.exposition', spent > allowed * 2 ? 'major' : 'minor', `${r1(spent)} s of context before the first escalation (about ${r1(allowed)} s is the share).`, {at: [r2(hookEnd), firstEsc.start], sceneId: firstEsc.sceneId, evidence: narrated.filter((s) => s.start >= hookEnd - 0.01 && s.start < firstEsc.start).map((s) => s.text), suggestion: 'Merge the context scenes into one line, or weave the background into the escalation.'});
	}

	// ---------------------------------------------------------------- density windows
	const density: RetentionReport['density'] = [];
	for (let t0 = 0; t0 < ctx.duration - 1e-6; t0 += WINDOW) {
		const t1 = Math.min(ctx.duration, t0 + WINDOW);
		const inWin = sentences.filter((s) => s.start >= t0 && s.start < t1);
		density.push({t0: r2(t0), t1: r2(t1), newInfo: inWin.reduce((a, s) => a + s.newInfo, 0), numbers: inWin.reduce((a, s) => a + s.numbers.length, 0), names: inWin.reduce((a, s) => a + s.names.length + s.orgs.length, 0)});
	}
	const densityRule = (rule: string, label: string, limit: number, count: (s: SentenceMetrics) => number) => {
		let run: {t0: number; t1: number; n: number; ev: string[]} | null = null;
		const flush = () => {
			if (run) add(rule, 'minor', `${run.n} ${label} within ${r1(run.t1 - run.t0)} s — more than ${limit} per ${WINDOW} s is hard to follow.`, {at: [run.t0, run.t1], evidence: run.ev, suggestion: `Keep one ${label.replace(/s$/, '')} per beat; move the rest on screen or cut them.`});
			run = null;
		};
		for (let t0 = 0; t0 < ctx.duration - 1e-6; t0 += WINDOW) {
			const t1 = Math.min(ctx.duration, t0 + WINDOW);
			const inWin = sentences.filter((s) => s.start >= t0 && s.start < t1);
			const n = inWin.reduce((a, s) => a + count(s), 0);
			if (n > limit) {
				if (run) {
					run.t1 = t1;
					run.n += n;
					run.ev.push(...inWin.map((s) => s.text));
				} else run = {t0, t1, n, ev: inWin.map((s) => s.text)};
			} else flush();
		}
		flush();
	};
	densityRule('density.numbers', 'numbers', DENSITY_LIMITS.numbers, (s) => s.numbers.length);
	densityRule('density.dates', 'dates', DENSITY_LIMITS.dates, (s) => s.dates.length);
	densityRule('density.names', 'names', DENSITY_LIMITS.names, (s) => s.names.length);
	densityRule('density.orgs', 'organisations', DENSITY_LIMITS.orgs, (s) => s.orgs.length);

	// ---------------------------------------------------------------- sentences
	sentences.forEach((s, i) => {
		const dur = s.end - s.start;
		if (s.words > 20 || dur > 6) add('sentence.long', 'minor', `${s.words} words / ${r1(dur)} s in one sentence — split it (limit 20 words or 6 s).`, {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text], subjective: false});
		if (s.passive) add('sentence.passive', 'minor', 'Passive voice — say who did what.', {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text]});
		const isLast = i === sentences.length - 1;
		if (!isLast && s.repetition >= 0.6 && contentWords(s.text).length >= 3) add('repetition', 'minor', `${Math.round(s.repetition * 100)}% of this sentence's key words were already said.`, {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text], suggestion: 'Replace the repeated idea with a new fact or cut it.'});
		const dup = sentences.slice(0, i).find((p) => normalise(p.text) === normalise(s.text));
		if (dup) add('repetition', 'major', 'This sentence repeats an earlier one word for word.', {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text], subjective: false});
	});

	// ---------------------------------------------------------------- dead zones
	const deadzoneLimit = 1.5 * profile.maxStaticSeconds;
	const narrationEnd = sentences.length ? sentences[sentences.length - 1].end : 0;
	// A dead zone runs from the end of one informative sentence to the start of the next.
	const info = sentences.filter((s) => s.newInfo > 0);
	const infoTimes = info.map((s) => s.start);
	const gaps: Array<[number, number]> = [];
	let cursor = 0;
	for (const s of info) {
		gaps.push([cursor, s.start]);
		cursor = Math.max(cursor, s.end);
	}
	gaps.push([cursor, narrationEnd]);
	for (const [a, b] of gaps) {
		const gap = b - a;
		if (gap >= deadzoneLimit) add('deadzone', gap >= 2.5 * profile.maxStaticSeconds ? 'major' : 'minor', `${r1(gap)} s without new information (limit ${r1(deadzoneLimit)} s for ${profile.label}).`, {at: [r2(a), r2(b)], subjective: false, suggestion: 'Add a new fact, number or reveal inside this stretch, or cut it.'});
	}

	// ---------------------------------------------------------------- transitions
	for (const s of narrated.slice(1)) {
		const first = sentences.find((x) => x.sceneId === s.sceneId);
		const prev = first ? sentences[first.index - 1] : undefined;
		if (!first || !prev) continue;
		const shared = contentWords(first.text).some((w) => contentWords(prev.text).includes(w));
		const cue = hasMarker(first.text, [...MARKERS.time, ...MARKERS.contrast, ...MARKERS.consequence, ...MARKERS.twist]).length > 0;
		if (WEAK_START.test(first.text)) add('transition.weak', 'minor', `"${first.text.split(/\s+/).slice(0, 3).join(' ')}…" is a filler link — let the new fact pull the viewer forward.`, {sceneId: s.sceneId, at: [first.start, first.end], evidence: [prev.text, first.text]});
		else if (!shared && !cue && !REFERENCE.test(first.text) && first.newInfo === 0) add('transition.weak', 'minor', 'The scene starts without a link to the previous one or anything new.', {sceneId: s.sceneId, at: [first.start, first.end], evidence: [prev.text, first.text], suggestion: 'Open with a time cue, a contrast or a consequence of the previous beat.'});
	}

	// ---------------------------------------------------------------- payoff & ending
	const payoffScenes = narrated.filter((s) => roleOf.get(s.sceneId) === 'payoff');
	const turnScene = narrated.find((s) => roleOf.get(s.sceneId) === 'turn');
	if (!payoffScenes.length) add('payoff.missing', 'major', 'No scene delivers a payoff line.', {suggestion: 'End on a line that reframes the hook with the outcome.'});
	else {
		const p = payoffScenes[0];
		if (p.start < 0.7 * ctx.duration) add('payoff.early', 'minor', `The payoff arrives at ${r1(p.start)} s (${Math.round((p.start / ctx.duration) * 100)}% in) — the rest plays after the answer.`, {sceneId: p.sceneId, at: [p.start, p.end], evidence: [p.text]});
		if (p.narrationStart > ctx.duration - 2) add('payoff.late', 'minor', 'The payoff starts in the final two seconds — too little time to land.', {sceneId: p.sceneId, at: [p.start, p.end], evidence: [p.text]});
	}
	if (turnScene && turnScene.start > 0.85 * ctx.duration) add('payoff.late', 'minor', `The turn arrives at ${r1(turnScene.start)} s — too late for the consequence to land.`, {sceneId: turnScene.sceneId, at: [turnScene.start, turnScene.end], evidence: [turnScene.text]});
	const last = sentences[sentences.length - 1];
	if (last) {
		const tail = sentences.slice(-2).map((s) => s.text).join(' ');
		const rules = matchRules(tail, GENERIC_ENDINGS);
		for (const r of rules) {
			const rule = r.rule === 'ending.cta-bait' || r.rule === 'ending.engagement-bait' ? 'ending.cta' : 'ending.generic';
			add(rule, r.severity, r.message, {sceneId: last.sceneId, at: [last.start, last.end], evidence: [last.text, r.rule], subjective: false, suggestion: 'End on the payoff line; the end card carries the call to action.'});
		}
		if (!rules.length && sentences.length > 2 && last.newInfo === 0 && last.repetition >= 0.7 && !hasMarker(last.text, [...MARKERS.contrast, ...MARKERS.twist]).length) add('ending.predictable', 'minor', 'The last line only repeats what was already said.', {sceneId: last.sceneId, at: [last.start, last.end], evidence: [last.text], suggestion: 'Reframe the hook with a twist or a documented consequence.'});
	}

	// ---------------------------------------------------------------- curiosity
	const loops = trackCuriosity(ctx);
	if (!loops.some((l) => l.opened.t < 8)) add('curiosity.none', 'major', 'No open question in the first 8 s — nothing makes the viewer wait for an answer.', {at: [0, Math.min(8, ctx.duration)], suggestion: 'Withhold the how/why: state the outcome, not the mechanism.'});
	for (const l of loops.filter((x) => !x.resolved)) add('curiosity.unresolved', l.opened.t > 0.85 * ctx.duration ? 'info' : 'minor', `Loop never closed: ${l.question}`, {sceneId: l.opened.sceneId, at: [l.opened.t, l.opened.t], evidence: [l.opened.text], suggestion: 'Answer it later in the script, or drop the tease.'});

	// ---------------------------------------------------------------- chronology
	let maxYear = -Infinity;
	for (const s of sentences) {
		if (s.sceneId === hookScene?.sceneId) continue;
		const years = extractDates(s.text).filter((d) => d.year && !d.decade).map((d) => d.year!);
		for (const y of years) {
			if (y < maxYear && !FLASHBACK.test(s.text)) add('chronology', 'minor', `Jumps back to ${y} after ${maxYear} without a flashback cue.`, {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text], suggestion: 'Signal the rewind ("Two years earlier…") or reorder the beats.'});
			maxYear = Math.max(maxYear, y);
		}
	}

	// ---------------------------------------------------------------- visual redundancy
	for (const s of sentences) {
		const scene = ctx.scenes.find((x) => x.sceneId === s.sceneId);
		if (!scene) continue;
		const ns = normalise(s.text);
		for (const str of visualStrings(ctx.episode.scenes[scene.index]?.visual)) {
			const nv = normalise(str);
			if (nv.split(' ').length >= 4 && ns.includes(nv)) {
				add('redundancy.visual', 'minor', `Narration repeats the on-screen text "${str}" word for word.`, {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text], suggestion: 'Let the screen show it and the voice add something new.'});
				break;
			}
		}
	}

	// ---------------------------------------------------------------- length & pacing
	const length = adviseLength(ctx);
	const [lmin, lmax] = length.recommendedSeconds;
	if (ctx.duration > lmax + 2 || ctx.duration < lmin - 2) add('length.mismatch', 'minor', `${r1(ctx.duration)} s against a recommended ${lmin}–${lmax} s for ${length.essentialBeats} essential beat(s).`, {evidence: length.rationale, suggestion: ctx.duration > lmax ? 'Compress: cut the lowest-priority beats.' : 'There is room for one more documented beat.'});
	if (totalWords >= 20 && (wps < profile.wps.min - 0.15 || wps > profile.wps.max + 0.15)) add('pacing.wps', 'minor', `Speech rate ${wps} words/s is outside the ${profile.label} range ${profile.wps.min}–${profile.wps.max}.`, {subjective: false, suggestion: wps > profile.wps.max ? 'Slow the delivery or cut words.' : 'Tighten the script or raise the voice tempo.'});
	for (const s of sentences) if (s.words >= 5 && s.wps > profile.wps.max + 0.8) add('pacing.wps', 'minor', `Rushed sentence: ${s.wps} words/s.`, {sceneId: s.sceneId, at: [s.start, s.end], evidence: [s.text], subjective: false});

	// ---------------------------------------------------------------- scores
	const count = (rule: string | RegExp, sev?: Severity) => findings.filter((f) => (typeof rule === 'string' ? f.rule === rule : rule.test(f.rule)) && (!sev || f.severity === sev)).length;
	const hookSlowBy = hookSentence ? Math.max(0, hookSentence.end - profile.hookMaxSeconds) : 0;
	const openingRules = 100 - 60 * count('hook.banned-opener', 'critical') - 30 * count('hook.banned-opener', 'major') - 10 * count('hook.banned-opener', 'minor') - 25 * count('hook.date-first') - Math.min(30, 10 * hookSlowBy) - 10 * count('hook.first-visual') - 20 * count('curiosity.none');
	const opening = clampScore(0.5 * hookScore + 0.5 * Math.max(0, openingRules));
	const narratedSpan = Math.max(1, narrationEnd - (sentences[0]?.start ?? 0));
	const infoRate = (infoTimes.length / narratedSpan) * 10;
	const momentum = clampScore(100 - 20 * count('deadzone', 'major') - 10 * count('deadzone', 'minor') - 15 * count('context.exposition') - 5 * count('transition.weak') - (infoRate < 1.5 ? 15 : 0));
	const fre = sentences.length ? fleschReadingEase(sentences.map((s) => s.text).join(' ')) : 100;
	const clarity = clampScore(100 - 6 * count('sentence.long') - 4 * count('sentence.passive') - 6 * count(/^density\./) - 4 * count('repetition') - 3 * count('redundancy.visual') - (fre < 50 ? 10 : 0));
	const resolved = loops.filter((l) => l.resolved).length;
	const curiosity = clampScore(loops.length ? 40 + (loops.some((l) => l.opened.t < 8) ? 20 : 0) + 30 * (resolved / loops.length) + Math.min(10, 3 * loops.length) - Math.min(15, 5 * (loops.length - resolved)) : 20);
	const payoff = clampScore(100 - 50 * count('payoff.missing') - 20 * count('payoff.early') - 15 * count('payoff.late') - 30 * count('ending.cta') - 25 * count('ending.generic') - 10 * count('ending.predictable') - 5 * count('chronology'));
	const pacing = clampScore(100 - 15 * findings.filter((f) => f.rule === 'pacing.wps' && !f.at).length - 5 * findings.filter((f) => f.rule === 'pacing.wps' && f.at).length - 15 * count('length.mismatch') - (hookSlowBy > 0 ? 10 : 0));
	const W = RETENTION_WEIGHTS;
	const overall = clampScore(W.opening * opening + W.momentum * momentum + W.clarity * clarity + W.curiosity * curiosity + W.payoff * payoff + W.pacing * pacing);

	findings.sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity) || (a.at?.[0] ?? -1) - (b.at?.[0] ?? -1) || a.rule.localeCompare(b.rule));
	const cls = classifyStructure(ctx);
	return {
		version: 1,
		episodeId: ctx.episode.id,
		generatedAt: nowIso(),
		basis: ctx.basis,
		profile: profile.id,
		duration: ctx.duration,
		words: totalWords,
		wps,
		hook: {text: hookText, seconds: hookSentence ? r2(hookSentence.end) : 0, firstVisual, strategy: opts?.hookStrategy ?? null, score: hookScore},
		structure: {template: cls.template, roles, notes: cls.notes},
		sentences,
		curiosity: {loops, openAtEnd: loops.length - resolved},
		density,
		length,
		scores: {overall, opening, momentum, clarity, curiosity, payoff, pacing},
		findings,
	};
}
