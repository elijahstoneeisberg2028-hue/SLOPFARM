/**
 * Story Intelligence — length advice.
 *
 * Counts the essential story beats the narration carries and recommends the
 * SHORTEST duration format that still delivers the story. Isomorphic,
 * deterministic.
 */
import type {DurationFormat, LengthAdvice, StoryRole} from './schema';
import {DurationFormat as DurationFormatEnum} from './schema';
import {estimateSeconds} from './text';
import {USABLE_STATUSES, extractNames} from './facts';
import {episodeWps, type StoryContext} from './context';
import {FORMATS} from './profiles';

/**
 * Weight of a narrated scene that carries at least one new usable claim, by
 * role: the hook, turn and payoff are always essential (1); escalation and
 * consequence beats 0.75 (the second consequence 0.5); the first context scene
 * 1, later context scenes 0.5. CTA/end cards carry no story.
 */
const ROLE_WEIGHT: Record<StoryRole, number> = {hook: 1, context: 0.5, escalation: 0.75, turn: 1, consequence: 0.75, payoff: 1, cta: 0, endcard: 0};

/** Distinct proper names above which the audience needs an extra beat to keep track (+0.5 per extra name, max +2). */
const ENTITY_COMFORT = 5;

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Essential beats, recommended format and a comparison of estimated vs actual
 * seconds. The recommendation is the shortest format whose
 * `maxEssentialBeats` holds the beats (the longest format when none does).
 */
export function adviseLength(ctx: StoryContext): LengthAdvice {
	const usable = new Set(ctx.claims.filter((c) => USABLE_STATUSES.includes(c.status)).map((c) => c.id));
	const seen = new Set<string>();
	const roleCount = new Map<StoryRole, number>();
	let weighted = 0;
	let carriers = 0;
	const rationale: string[] = [];
	for (const s of ctx.scenes) {
		if (!s.hasNarration) continue;
		const fresh = s.claims.filter((id) => usable.has(id) && !seen.has(id));
		s.claims.forEach((id) => seen.add(id));
		if (!fresh.length) continue;
		const n = (roleCount.get(s.role) ?? 0) + 1;
		roleCount.set(s.role, n);
		let w = ROLE_WEIGHT[s.role] ?? 0.5;
		if (s.role === 'context' && n === 1) w = 1;
		if (s.role === 'consequence' && n > 1) w = 0.5;
		weighted += w;
		carriers++;
	}
	const names = new Set<string>();
	for (const s of ctx.scenes) for (const n of extractNames(s.text, ctx.knownNames)) names.add(n.raw.toLowerCase().split(/\s+/).pop()!);
	const entityLoad = Math.min(2, Math.max(0, names.size - ENTITY_COMFORT) * 0.5);
	const essentialBeats = Math.max(1, Math.round(weighted + entityLoad));
	const formats = DurationFormatEnum.options;
	const fit = formats.find((f) => FORMATS[f].maxEssentialBeats >= essentialBeats);
	const recommended: DurationFormat = fit ?? formats[formats.length - 1];
	const fmt = FORMATS[recommended];

	const wps = episodeWps(ctx.episode);
	let estimated = ctx.duration;
	if (ctx.basis === 'narration') {
		let narr = 0;
		let est = 0;
		for (const s of ctx.scenes) {
			if (!s.hasNarration) continue;
			narr += s.narrationEnd - s.narrationStart;
			est += estimateSeconds(s.text, wps);
		}
		estimated = ctx.duration - narr + est;
	}
	const actual = ctx.basis === 'narration' ? r1(ctx.duration) : null;

	rationale.push(`${carriers} narrated scene(s) introduce new verified claims → ${r1(weighted)} weighted beats (hook/turn/payoff 1, escalation 0.75, extra context 0.5).`);
	if (entityLoad) rationale.push(`${names.size} distinct names exceed the comfortable ${ENTITY_COMFORT} → +${entityLoad} beat(s) of orientation.`);
	rationale.push(
		fit
			? `${essentialBeats} essential beat(s) fit ${fmt.label} (up to ${fmt.maxEssentialBeats}) — the shortest format that delivers the story: ${fmt.description}`
			: `${essentialBeats} essential beats exceed every format (max ${fmt.maxEssentialBeats} at ${fmt.label}) — compress: merge context beats or cut the lowest-priority claims.`,
	);
	const measure = actual ?? r1(estimated);
	const label = actual !== null ? 'Actual' : 'Estimated';
	if (measure > fmt.max) rationale.push(`${label} length ${measure} s is ${r1(measure - fmt.max)} s over ${fmt.label} — trim to the essentials.`);
	else if (measure < fmt.min) rationale.push(`${label} length ${measure} s is under ${fmt.label} — room for one more beat or slower delivery.`);
	else rationale.push(`${label} length ${measure} s sits inside ${fmt.label}.`);
	if (actual !== null) rationale.push(`Word-rate estimate ${r1(estimated)} s vs narration ${actual} s (${actual >= estimated ? '+' : ''}${r1(actual - estimated)} s).`);
	return {recommended, recommendedSeconds: [fmt.min, fmt.max], actualSeconds: actual, estimatedSeconds: r1(estimated), essentialBeats, rationale};
}
