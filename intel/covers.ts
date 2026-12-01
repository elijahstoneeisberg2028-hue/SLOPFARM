/**
 * Story Intelligence — cover-frame candidates.
 *
 * The cover (the frame shown on the channel page, in search and in browse
 * surfaces) should be a moment where a key visual is fully revealed, outside
 * any transition, with little or no caption on screen — preferably showing the
 * story's key figure. Candidates come from the planned visual events
 * (planEvents / VISUAL_BEATS): the frame just after a scene's last reveal has
 * settled and before its outgoing transition starts.
 *
 * Isomorphic and deterministic.
 */
import {buildCaptionPages} from '../src/lib/captions';
import type {CriterionScore, OptionEvaluation, RuleFlag, VisualEvent} from './schema';
import {checkTextSupport, extractNumbers} from './facts';
import {contentWords, stripMarkup} from './text';
import {usableClaims, type SceneSpan, type StoryContext} from './context';
import {planEvents} from './visual-events';
import {describeVisual} from './retention';
import {visualText} from './pacing';

export interface CoverCandidate {
	/** Seconds on the episode timeline. */
	time: number;
	sceneId: string;
	centralVisual: string;
	/** Main on-screen text of the visual at that moment. */
	text?: string;
	strategy: 'key-figure' | 'evidence' | 'character' | 'title-card' | 'consequence' | 'scene';
	rationale: string;
	claims: string[];
	/** Caption words on screen at `time` (0 = clean frame). */
	captionWords: number;
	/** Internal ranking score 0..1. */
	score: number;
}

/** Seconds a reveal needs to settle (entrance easing) before the frame reads as "fully revealed". */
export const SETTLE_SECONDS = 0.45;
/** Margin kept clear of incoming/outgoing transitions. */
export const TRANSITION_MARGIN = 0.25;
/** Maximum candidates returned. */
export const MAX_COVERS = 6;

const FOCAL: Record<string, number> = {counter: 1, title: 0.9, document: 0.9, verdict: 0.9, person: 0.85, newspaper: 0.8, company: 0.75, quote: 0.7, consequences: 0.6, kinetic: 0.6, barChart: 0.65, lineChart: 0.6, map: 0.55, split: 0.5, headlines: 0.5, timeline: 0.45};
const STRATEGY_BY_TYPE: Record<string, CoverCandidate['strategy']> = {counter: 'key-figure', barChart: 'key-figure', lineChart: 'key-figure', document: 'evidence', newspaper: 'evidence', headlines: 'evidence', person: 'character', verdict: 'consequence', consequences: 'consequence', title: 'title-card'};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Transition windows [start, end] of every scene (incoming and outgoing), in seconds. */
export function transitionWindows(ctx: StoryContext): Array<[number, number]> {
	const out: Array<[number, number]> = [];
	ctx.scenes.forEach((s, i) => {
		const t = ctx.timeline.scenes[i];
		if (!t) return;
		if (i > 0 && t.transitionIn.frames > 0) out.push([s.start, s.start + t.transitionIn.frames / ctx.fps]);
		if (t.transitionOut.frames > 0) out.push([s.end - t.transitionOut.frames / ctx.fps, s.end]);
	});
	return out;
}

/** True when `t` lies inside (or within `margin` of) a transition. */
export function inTransition(ctx: StoryContext, t: number, margin = 0): boolean {
	return transitionWindows(ctx).some(([a, b]) => t >= a - margin && t <= b + margin);
}

/**
 * Cover-frame candidates: at most 6, at most one per scene, spread across the
 * story, sorted by time. `events` defaults to planEvents(ctx).
 */
export function coverCandidates(ctx: StoryContext, events?: VisualEvent[]): CoverCandidate[] {
	const evs = events ?? planEvents(ctx);
	const pages = buildCaptionPages(ctx.episode, ctx.timeline, ctx.manifest);
	const captionAt = (t: number) => pages.find((p) => t >= p.start - 0.04 && t < p.end)?.words.length ?? 0;
	const usable = usableClaims(ctx);
	const usableIds = new Set(usable.map((c) => c.id));
	const thumbFigure = ctx.episode.thumbnail.figure ? stripMarkup(ctx.episode.thumbnail.figure) : null;
	const thumbValue = thumbFigure ? (extractNumbers(thumbFigure).find((n) => n.value !== null)?.value ?? null) : null;
	const out: CoverCandidate[] = [];

	for (const s of ctx.scenes) {
		if (s.visualType === 'endCard') continue;
		const t = ctx.timeline.scenes[s.index];
		if (!t) continue;
		const inEnd = s.start + (s.index > 0 ? t.transitionIn.frames / ctx.fps : 0) + TRANSITION_MARGIN;
		const outStart = s.end - t.transitionOut.frames / ctx.fps - TRANSITION_MARGIN;
		const reveals = evs.filter((e) => e.sceneId === s.sceneId && e.source === 'plan' && (e.kind === 'reveal' || e.kind === 'highlight') && e.t < outStart);
		const settled = Math.max(inEnd, (reveals.length ? reveals[reveals.length - 1].t : s.start) + SETTLE_SECONDS);
		if (settled >= outStart) continue;
		// Prefer the cleanest frame (fewest caption words) in the settled window; earliest wins ties.
		const steps = Math.max(1, Math.floor((outStart - settled) / 0.1));
		let best = settled;
		let bestWords = captionAt(settled);
		for (let k = 1; k <= steps && bestWords > 0; k++) {
			const tt = settled + ((outStart - settled) * k) / steps;
			const w = captionAt(tt);
			if (w < bestWords) {
				best = tt;
				bestWords = w;
			}
		}
		const time = r2(best);
		if (inTransition(ctx, time)) continue;
		const visual = ctx.episode.scenes[s.index].visual;
		const texts = visualText(visual);
		if (visual.type === 'counter') texts.unshift(`${visual.prefix ?? ''}${visual.to}${visual.suffix ?? ''}`);
		const onScreen = texts.join(' ');
		const figures = extractNumbers(onScreen).filter((n) => n.kind === 'money' || n.kind === 'percent' || n.kind === 'count');
		const figureSupported = figures.length ? checkTextSupport(figures.map((f) => f.raw).join(' '), usable).unsupported.length === 0 : false;
		const keyFigure = !!thumbValue && figures.some((f) => f.value !== null && Math.abs(f.value - thumbValue) / thumbValue < 0.01);
		const focal = FOCAL[s.visualType] ?? 0.5;
		const textLoad = Math.min(1, texts.reduce((a, x) => a + x.split(/\s+/).length, 0) / 30);
		const score = r2(0.35 * focal + (bestWords === 0 ? 0.25 : 0.25 * Math.max(0, 1 - bestWords / 5)) + (figureSupported ? 0.15 : 0) + (keyFigure ? 0.15 : 0) + 0.1 * (1 - textLoad));
		const strategy = keyFigure || (figureSupported && STRATEGY_BY_TYPE[s.visualType] === 'key-figure') ? 'key-figure' : (STRATEGY_BY_TYPE[s.visualType] ?? 'scene');
		const parts = [
			reveals.length ? `after the last reveal (${reveals[reveals.length - 1].label ?? 'reveal'}) has settled` : 'once the scene has settled',
			'clear of transitions',
			bestWords === 0 ? 'no caption on screen' : `${bestWords}-word caption on screen`,
			...(keyFigure ? [`shows the key figure ${thumbFigure}`] : figureSupported ? [`shows ${figures.map((f) => f.raw).join(', ')} (supported)`] : []),
		];
		out.push({
			time,
			sceneId: s.sceneId,
			centralVisual: describeVisual(s, ctx),
			text: texts[0] ? texts[0].slice(0, 80) : undefined,
			strategy,
			rationale: `${capFirst(parts.join(', '))}.`,
			claims: s.claims.filter((c) => usableIds.has(c)),
			captionWords: bestWords,
			score,
		});
	}

	// Spread: greedy by score, at least duration/8 apart.
	const minGap = ctx.duration / 8;
	const picked: CoverCandidate[] = [];
	for (const c of [...out].sort((a, b) => b.score - a.score || a.time - b.time)) {
		if (picked.length >= MAX_COVERS) break;
		if (picked.some((p) => Math.abs(p.time - c.time) < minGap)) continue;
		picked.push(c);
	}
	return picked.sort((a, b) => a.time - b.time);
}

const capFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** The scene span at a candidate (helper for callers that need its words). */
export const coverScene = (ctx: StoryContext, c: Pick<CoverCandidate, 'sceneId'>): SceneSpan | undefined => ctx.scenes.find((s) => s.sceneId === c.sceneId);

/** 0..1 — how clearly a visual type presents a single focal point at feed size. */
export const focalScore = (visualType: string): number => FOCAL[visualType] ?? 0.5;

/* ================================================================ thumbnail concepts & evaluation */

/** A thumbnail concept: overrides applied to episode.thumbnail (never written to episode.json). */
export interface ThumbnailConcept {
	id: string;
	overrides: {layout: 'dossier' | 'chart' | 'portrait' | 'headline'; kicker?: string; headline: string; figure?: string; figureLabel?: string; figureClaim?: string; subject?: string};
	strategy: string;
	rationale: string;
	claims: string[];
}

const hashOf = (s: string) => {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
	return h.toString(16).padStart(8, '0');
};

/**
 * Thumbnail concepts from the top title options: headlines come from eligible
 * titles (short ones first); a figure is used only with a usable claim that
 * supports it (the episode's own figure/figureClaim, else the largest
 * documented money figure).
 */
export function thumbnailConcepts(ctx: StoryContext, titles: Array<{text: string; claims: string[]; eligible: boolean; total: number}>): ThumbnailConcept[] {
	const usable = usableClaims(ctx);
	const usableIds = new Set(usable.map((c) => c.id));
	const th = ctx.episode.thumbnail;
	const headlines = titles
		.filter((t) => t.eligible && t.text.length <= 40)
		.sort((a, b) => b.total - a.total || a.text.length - b.text.length)
		.slice(0, 3);
	if (!headlines.length) headlines.push({text: stripMarkup(th.headline), claims: [], eligible: true, total: 0});
	let figure: {text: string; claim: string; label?: string} | null = null;
	if (th.figure && th.figureClaim && usableIds.has(th.figureClaim)) {
		const ok = checkTextSupport(stripMarkup(th.figure), usable.filter((c) => c.id === th.figureClaim)).unsupported.length === 0;
		if (ok) figure = {text: stripMarkup(th.figure), claim: th.figureClaim, label: th.figureLabel};
	}
	if (!figure) {
		let best: {value: number; raw: string; claim: string} | null = null;
		for (const c of usable) for (const n of extractNumbers(stripMarkup(c.claim))) if (n.kind === 'money' && n.value && (!best || n.value > best.value)) best = {value: n.value, raw: n.raw, claim: c.id};
		if (best) figure = {text: best.raw, claim: best.claim};
	}
	const actor = ctx.knownNames.find((n) => /\s/.test(n) && ctx.claims.some((c) => c.claim.includes(n.split(/\s+/).pop()!))) ?? null;
	const out: ThumbnailConcept[] = [];
	const push = (overrides: ThumbnailConcept['overrides'], strategy: string, rationale: string, claims: string[]) => {
		const id = `th-${hashOf(JSON.stringify(overrides))}`;
		if (out.some((o) => o.id === id)) return;
		out.push({id, overrides, strategy, rationale, claims: [...new Set(claims)].filter((c) => usableIds.has(c))});
	};
	const [h1, h2, h3] = headlines;
	const kicker = th.kicker ? {kicker: th.kicker} : {};
	if (figure) {
		push(
			{layout: 'dossier', ...kicker, headline: h1.text, figure: figure.text, ...(figure.label ? {figureLabel: figure.label} : {}), figureClaim: figure.claim},
			'figure-dossier',
			`Dossier card: the documented figure ${figure.text} (${figure.claim}) as the single focal point under the top title.`,
			[...h1.claims, figure.claim],
		);
	}
	push({layout: 'headline', ...kicker, headline: (h2 ?? h1).text}, 'headline-only', 'Headline card without a figure: one idea, largest type, best legibility at feed size.', (h2 ?? h1).claims);
	if (actor) push({layout: 'portrait', ...kicker, headline: (h3 ?? h2 ?? h1).text, subject: actor}, 'character', `Portrait layout around ${actor} (silhouette, never a likeness).`, (h3 ?? h2 ?? h1).claims);
	return out;
}

const COVER_WEIGHTS = {legibility: 0.3, focus: 0.25, figure: 0.25, hook: 0.2} as const;
const COVER_PENALTY = {critical: 30, major: 10, minor: 3, info: 0} as const;

/** On-screen text of a scene's visual (counter values included). */
function frameText(ctx: StoryContext, sceneId?: string): {text: string; visualType: string} {
	const scene = ctx.scenes.find((s) => s.sceneId === sceneId);
	const visual = scene ? ctx.episode.scenes[scene.index].visual : null;
	if (!visual) return {text: '', visualType: ''};
	const texts = visualText(visual);
	if (visual.type === 'counter') texts.unshift(`${visual.prefix ?? ''}${visual.to}${visual.suffix ?? ''}`);
	// "Case 001" is the channel's episode label (branding), not a figure to fact-check.
	return {text: texts.join(' ').replace(/\bcase\s+\d+\b/gi, ' ').replace(/\s+/g, ' ').trim(), visualType: visual.type};
}

/**
 * Evaluate a cover frame or thumbnail concept: legibility at feed size, single
 * focal point, figure supported by a usable claim (an unsupported figure makes
 * it ineligible) and match with the hook. Surfaces: the cover matters on the
 * channel page, in search and in browse — not in the Shorts feed, which shows
 * the video's first frames.
 */
export function evaluateCover(
	option: {kind: 'frame' | 'thumbnail'; sceneId?: string; text?: string; thumbnail?: Record<string, unknown>; claims: string[]},
	ctx: StoryContext,
	opts?: {hookText?: string; captionWords?: number},
): OptionEvaluation {
	const usable = usableClaims(ctx);
	const flags: RuleFlag[] = [];
	let legibility: number;
	let focus: number;
	let onScreen: string;
	let legibilityReason: string;
	if (option.kind === 'frame') {
		const f = frameText(ctx, option.sceneId);
		onScreen = f.text;
		const words = onScreen.split(/\s+/).filter(Boolean).length;
		const cw = opts?.captionWords ?? 0;
		legibility = (cw === 0 ? 1 : Math.max(0.3, 1 - cw / 6)) * (words <= 8 ? 1 : Math.max(0.4, 1 - (words - 8) / 30));
		focus = focalScore(f.visualType);
		legibilityReason = `${cw} caption word(s), ${words} on-screen word(s).`;
		if (cw > 3) flags.push({rule: 'cover.caption', severity: 'minor', message: `${cw} caption words on the frame compete with the visual.`});
	} else {
		const o = option.thumbnail ?? {};
		const headline = String(o.headline ?? '');
		onScreen = `${headline} ${typeof o.figure === 'string' ? o.figure : ''}`.trim();
		const words = headline.split(/\s+/).filter(Boolean).length;
		legibility = (headline.length <= 24 ? 1 : headline.length <= 36 ? 0.78 : 0.5) - (words > 7 ? 0.15 : 0);
		focus = o.figure ? (words <= 5 ? 0.95 : 0.7) : words <= 6 ? 0.9 : 0.75;
		legibilityReason = `Headline ${headline.length} characters, ${words} words.`;
		if (o.figure && !(typeof o.figureClaim === 'string' && usable.some((c) => c.id === o.figureClaim))) {
			flags.push({rule: 'cover.figure-unsupported', severity: 'critical', message: `Figure "${String(o.figure)}" has no usable figureClaim.`});
		}
	}
	const figures = extractNumbers(onScreen).filter((n) => n.kind === 'money' || n.kind === 'percent' || n.kind === 'count');
	let figure = 0.6;
	if (figures.length) {
		const unsupported = checkTextSupport(figures.map((f) => f.raw).join(' '), usable).unsupported;
		if (unsupported.length) flags.push({rule: 'cover.figure-unsupported', severity: 'critical', message: `On-cover figure(s) not supported by a usable claim: ${unsupported.map((u) => u.value).join(', ')}.`});
		figure = unsupported.length ? 0 : 1;
	}
	if (flags.some((f) => f.rule === 'cover.figure-unsupported')) figure = 0;
	const hookWords = contentWords(opts?.hookText ?? '');
	const scene = option.sceneId ? ctx.scenes.find((s) => s.sceneId === option.sceneId) : undefined;
	const mine = contentWords(`${onScreen} ${option.text ?? ''} ${scene?.text ?? ''}`);
	const sharedHook = hookWords.filter((w) => mine.includes(w)).length;
	const hook = hookWords.length ? Math.min(1, sharedHook / 2) : 0.5;
	const v = {legibility: Math.max(0, Math.min(1, legibility)), focus, figure, hook};
	const reasons: Record<keyof typeof v, string> = {
		legibility: legibilityReason,
		focus: `Single focal point ${Math.round(focus * 100)}%.`,
		figure: figures.length ? (figure ? `Figure(s) ${figures.map((f) => f.raw).join(', ')} supported.` : 'Figure not supported.') : 'No figure on the cover.',
		hook: hookWords.length ? `${sharedHook} word(s) shared with the hook.` : 'No hook to compare.',
	};
	const criteria: CriterionScore[] = (Object.keys(COVER_WEIGHTS) as Array<keyof typeof COVER_WEIGHTS>).map((k) => ({criterion: k, value: r2(v[k]), weight: COVER_WEIGHTS[k], reason: reasons[k]}));
	const total = Math.max(0, Math.round(criteria.reduce((a, c) => a + c.value * c.weight, 0) * 100 - flags.reduce((a, f) => a + COVER_PENALTY[f.severity], 0)));
	const eligible = !flags.some((f) => f.severity === 'critical');
	const c01 = (n: number) => r2(Math.max(0, Math.min(1, n)));
	const surfaces = {channelPage: c01(0.4 * v.legibility + 0.3 * focus + 0.3 * hook), search: c01(0.5 * v.legibility + 0.5 * figure), browse: c01(0.5 * focus + 0.5 * v.legibility)};
	const explanation = eligible
		? `${total}/100 · ${option.kind === 'frame' ? 'cover frame' : 'thumbnail concept'} for the channel page, search and browse (the Shorts feed shows the video's first frames instead).`
		: `Ineligible: ${flags.filter((f) => f.severity === 'critical').map((f) => f.message).join(' ')}`;
	return {criteria, total, flags, explanation, eligible, surfaces};
}
