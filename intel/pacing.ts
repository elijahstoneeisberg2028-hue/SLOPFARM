/**
 * Story Intelligence — visual pacing analysis.
 *
 * Measures how often the picture meaningfully changes against the pacing
 * profile, from the planned timeline (intel/visual-events.ts) and, when given,
 * the rendered video (pipeline/intel/render-analysis.ts), which confirms or
 * overrides the planned static spans (basis "both"). Isomorphic.
 *
 * Rule ids (category "visual"): visual.static-span, visual.repeat-adjacent,
 * visual.repeat-overall, visual.slow-scene, visual.text-heavy,
 * visual.transition-overuse, visual.transition-monotony,
 * visual.narration-mismatch, visual.decorative, visual.hook-frame.
 */
import type {Visual} from '../src/schema/episode';
import {stripMarkup} from './text';
import {extractNames, extractNumbers} from './facts';
import {sceneAt, type SceneSpan, type StoryContext} from './context';
import {isMeaningful, MEANINGFUL_MAGNITUDE, planEvents, visualBeats} from './visual-events';
import type {FindingInput, StaticSpan, VisualEvent, VisualPacingReport} from './schema';
import {Finding} from './schema';

/** Rendered-video measurements handed to the analyzer. */
export interface RenderInput {
	events: VisualEvent[];
	staticSpans: StaticSpan[];
	duration: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Visual types that carry no information of their own (atmosphere only). */
const DECORATIVE = new Set(['illustration']);
/** Visual types that can display a figure. */
const FIGURE_VISUALS = new Set(['counter', 'barChart', 'comparison', 'pie', 'lineChart', 'ticker', 'balanceSheet', 'consequences', 'evidence', 'document', 'verdict', 'company', 'person', 'timeline']);
/** Visual types that can show a place. */
const PLACE_VISUALS = new Set(['map', 'company', 'person', 'headlines', 'newspaper', 'timeline', 'consequences']);
/** Visual types that can show a document / account. */
const DOCUMENT_VISUALS = new Set(['document', 'evidence', 'balanceSheet', 'newspaper', 'headlines']);
const DOCUMENT_WORDS = /\b(?:account|accounts|audit|audits|auditors?|ledger|books|memo|report|records?|filings?|statement|minutes|letter|contract|invoice)\b/i;

/** Keys of a visual whose values are not on-screen text. */
const NON_TEXT_KEYS = new Set(['type', 'accent', 'style', 'align', 'docType', 'silhouette', 'illustration', 'src', 'treatment', 'kenBurns', 'frame', 'sourceId', 'claimId', 'direction', 'data', 'points']);

/** All on-screen text strings of a visual (labels, titles, items …). */
export function visualText(v: Visual): string[] {
	const out: string[] = [];
	const walk = (x: unknown, key?: string) => {
		if (key && NON_TEXT_KEYS.has(key)) return;
		if (typeof x === 'string') out.push(stripMarkup(x));
		else if (Array.isArray(x)) x.forEach((y) => walk(y));
		else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, k);
	};
	walk(v);
	if (v.type === 'map') out.push(...v.highlight, ...v.markers.map((m) => m.label));
	if (v.type === 'illustration') out.push(v.name);
	return out.filter((s) => s.trim());
}

const wordCount = (texts: string[]) => texts.reduce((a, t) => a + (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,½-]*/gu)?.length ?? 0), 0);

/** Words of on-screen text a visual carries (captions excluded). */
export const visualWordCount = (v: Visual) => wordCount(visualText(v));

/** True when a scene's visual carries too much text to read alongside captions in the time it is on screen. */
export function isTextHeavy(v: Visual, onScreenSeconds: number): boolean {
	if (v.type === 'endCard' || v.type === 'kinetic') return false;
	const words = visualWordCount(v);
	return words > 40 || (words > 22 && words / Math.max(0.5, onScreenSeconds) > 6);
}

/** On-screen seconds of a scene excluding the overlap with the next scene. */
const onScreen = (ctx: StoryContext, s: SceneSpan) => {
	const next = ctx.scenes[s.index + 1];
	return (next ? next.start : s.end) - s.start;
};

/** Gaps between meaningful events longer than `max` seconds over [0, duration]. */
export function staticSpansOf(events: VisualEvent[], duration: number, max: number, ctx?: StoryContext): StaticSpan[] {
	const times = [...new Set(events.filter(isMeaningful).map((e) => r3(e.t)))].filter((t) => t >= 0 && t <= duration).sort((a, b) => a - b);
	const bounds = [0, ...times, duration];
	const out: StaticSpan[] = [];
	for (let i = 1; i < bounds.length; i++) {
		const a = bounds[i - 1];
		const b = bounds[i];
		if (b - a > max) out.push({start: r3(a), end: r3(b), seconds: r2(b - a), ...(ctx ? {sceneId: sceneAt(ctx, (a + b) / 2)?.sceneId} : {})});
	}
	return out;
}

/** Meaningful change moments: meaningful events closer than `window` seconds merge into one. */
export function changeMoments(events: VisualEvent[], window = 0.5): number[] {
	const out: number[] = [];
	for (const t of events.filter(isMeaningful).map((e) => e.t).sort((a, b) => a - b)) {
		if (!out.length || t - out[out.length - 1] >= window) out.push(t);
	}
	return out;
}

/** Longest gap between meaningful events (seconds). */
const longestGap = (events: VisualEvent[], duration: number) => {
	const times = [0, ...events.filter(isMeaningful).map((e) => e.t), duration].filter((t) => t >= 0 && t <= duration).sort((a, b) => a - b);
	let g = 0;
	for (let i = 1; i < times.length; i++) g = Math.max(g, times[i] - times[i - 1]);
	return r2(g);
};

/** Runs of consecutive scenes sharing a visual type (end cards excluded). */
function repeatRuns(ctx: StoryContext): Array<{type: string; from: number; to: number}> {
	const runs: Array<{type: string; from: number; to: number}> = [];
	ctx.scenes.forEach((s, i) => {
		const last = runs[runs.length - 1];
		if (last && last.type === s.visualType) last.to = i;
		else runs.push({type: s.visualType, from: i, to: i});
	});
	return runs.filter((r) => r.type !== 'endCard');
}

/** Narration features the visual should be able to show. */
function narrationFeatures(s: SceneSpan, known: string[]): {figures: string[]; places: string[]; documents: string[]} {
	const text = s.text;
	const figures = extractNumbers(text)
		.filter((n) => n.kind === 'money' || n.kind === 'percent' || (n.kind === 'count' && (n.value ?? 0) >= 100) || n.kind === 'identifier')
		.map((n) => n.raw);
	const places = extractNames(text, known)
		.filter((n) => n.kind === 'place')
		.map((n) => n.raw);
	const documents = [...text.matchAll(new RegExp(DOCUMENT_WORDS.source, 'gi'))].map((m) => m[0]);
	return {figures, places, documents};
}

const digits = (s: string) => s.replace(/[^\d]/g, '');

/**
 * Visual-pacing report of the episode against `ctx.profile`. With `render`,
 * static spans and change rates come from the rendered video (basis "both").
 */
export function analyzeVisualPacing(ctx: StoryContext, render?: RenderInput): VisualPacingReport {
	const P = ctx.profile;
	const plan = planEvents(ctx);
	const duration = render ? r3(render.duration) : ctx.duration;
	const basis: VisualPacingReport['basis'] = render ? 'both' : 'plan';
	const events = render ? [...plan, ...render.events.map((e) => ({...e, source: 'render' as const}))].sort((a, b) => a.t - b.t) : plan;
	const measured = changeMoments(render ? render.events.filter((e) => e.magnitude >= MEANINGFUL_MAGNITUDE) : plan);
	const staticSpans: StaticSpan[] = render
		? render.staticSpans
				.filter((s) => s.seconds > P.maxStaticSeconds)
				.map((s) => ({...s, sceneId: s.sceneId ?? sceneAt(ctx, (s.start + s.end) / 2)?.sceneId}))
		: staticSpansOf(plan, duration, P.maxStaticSeconds, ctx);
	const findings: FindingInput[] = [];
	const narrated = ctx.scenes.filter((s) => s.hasNarration);

	// ---- static spans
	for (const sp of staticSpans) {
		findings.push({
			rule: 'visual.static-span',
			category: 'visual',
			severity: sp.seconds > P.maxStaticSeconds * 1.5 ? 'major' : 'minor',
			message: `${sp.seconds.toFixed(1)} s without a meaningful visual change (${P.label} allows ${P.maxStaticSeconds} s).`,
			sceneId: sp.sceneId,
			at: [sp.start, sp.end],
			evidence: [render ? 'measured on the rendered video (stage area, captions and branding excluded)' : 'planned timeline: cuts, visual beats and punch-ins'],
			suggestion: 'Add an in-scene change on a key narration word — a highlight, a reveal or a camera punch — or cut to a new visual.',
			subjective: !render,
		});
	}

	// ---- repetition
	let maxAdjacentRepeat = 0;
	for (const run of repeatRuns(ctx)) {
		const n = run.to - run.from + 1;
		maxAdjacentRepeat = Math.max(maxAdjacentRepeat, n);
		if (n > P.maxRepeatVisual) {
			const a = ctx.scenes[run.from];
			const b = ctx.scenes[run.to];
			findings.push({
				rule: 'visual.repeat-adjacent',
				category: 'visual',
				severity: n > P.maxRepeatVisual + 1 ? 'major' : 'minor',
				message: `${n} consecutive scenes use the "${run.type}" visual (${P.label} allows ${P.maxRepeatVisual}).`,
				sceneId: a.sceneId,
				at: [a.start, b.end],
				evidence: ctx.scenes.slice(run.from, run.to + 1).map((s) => s.sceneId),
				suggestion: 'Change the visual type of the middle scene, or merge the scenes into one visual with in-scene reveals.',
				subjective: false,
			});
		}
	}
	const counts = new Map<string, string[]>();
	for (const s of ctx.scenes) if (s.visualType !== 'endCard') counts.set(s.visualType, [...(counts.get(s.visualType) ?? []), s.sceneId]);
	const overallLimit = Math.max(2, Math.ceil(ctx.scenes.length * 0.3));
	for (const [type, ids] of counts) {
		if (ids.length > overallLimit) {
			findings.push({
				rule: 'visual.repeat-overall',
				category: 'visual',
				severity: 'minor',
				message: `The "${type}" visual is used in ${ids.length} of ${ctx.scenes.length} scenes.`,
				evidence: ids,
				suggestion: 'Vary the visual vocabulary: charts, documents, maps, timelines and kinetic type each tell a different part of the story.',
			});
		}
	}

	// ---- per-scene checks
	let textHeavyScenes = 0;
	const sceneSeconds: number[] = [];
	ctx.scenes.forEach((s, i) => {
		const sec = onScreen(ctx, s);
		sceneSeconds.push(sec);
		const visual = ctx.episode.scenes[i].visual;
		if (s.visualType !== 'endCard' && sec > P.sceneSeconds.max) {
			const beats = visualBeats(visual, s.end - s.start).filter((b) => b.magnitude >= MEANINGFUL_MAGNITUDE);
			const lastBeat = beats.length ? beats[beats.length - 1].t : 0;
			findings.push({
				rule: 'visual.slow-scene',
				category: 'visual',
				severity: sec > P.sceneSeconds.max * 1.5 ? 'major' : 'minor',
				message: `Scene "${s.sceneId}" holds for ${sec.toFixed(1)} s (${P.label} max ${P.sceneSeconds.max} s); its own animation settles after ${lastBeat.toFixed(1)} s.`,
				sceneId: s.sceneId,
				at: [s.start, s.start + sec],
				suggestion: 'Split the narration across two visuals, or schedule in-scene changes (see the shot plan).',
			});
		}
		if (isTextHeavy(visual, sec)) {
			textHeavyScenes++;
			findings.push({
				rule: 'visual.text-heavy',
				category: 'visual',
				severity: 'minor',
				message: `Scene "${s.sceneId}" shows ${visualWordCount(visual)} words of on-screen text in ${sec.toFixed(1)} s, on top of the captions.`,
				sceneId: s.sceneId,
				at: [s.start, s.start + sec],
				suggestion: 'Cut on-screen text to the figure or phrase the narration lands on; let captions carry the rest.',
			});
		}
		if (s.hasNarration) {
			const shown = visualText(visual).join(' ').toLowerCase();
			const shownDigits = digits(shown);
			const f = narrationFeatures(s, ctx.knownNames);
			const missing: string[] = [];
			for (const fig of f.figures) if (!FIGURE_VISUALS.has(s.visualType) && !(digits(fig) && shownDigits.includes(digits(fig)))) missing.push(`figure "${fig}"`);
			for (const pl of f.places) if (!PLACE_VISUALS.has(s.visualType) && !shown.includes(pl.toLowerCase())) missing.push(`place "${pl}"`);
			if (f.documents.length && !DOCUMENT_VISUALS.has(s.visualType) && !f.documents.some((d) => shown.includes(d.toLowerCase()))) missing.push(`document "${f.documents[0]}"`);
			if (missing.length) {
				findings.push({
					rule: 'visual.narration-mismatch',
					category: 'visual',
					severity: 'minor',
					message: `Narration in "${s.sceneId}" states ${missing.join(', ')} that the ${s.visualType} visual cannot show.`,
					sceneId: s.sceneId,
					at: [s.narrationStart, s.narrationEnd],
					evidence: [s.text],
					suggestion: 'Show what is said when it is said — see the shot plan’s scene suggestions.',
					subjective: true,
				});
			}
			const pos = narrated.indexOf(s);
			const decorative = DECORATIVE.has(s.visualType) || (s.visualType === 'title' && pos > 0);
			if (decorative && pos > 0 && pos < narrated.length - 1) {
				findings.push({
					rule: 'visual.decorative',
					category: 'visual',
					severity: 'minor',
					message: `Scene "${s.sceneId}" uses an information-free ${s.visualType} visual mid-story.`,
					sceneId: s.sceneId,
					at: [s.start, s.start + sec],
					suggestion: 'Replace it with a visual that carries the scene’s fact (figure, date, place, document).',
				});
			}
		}
	});

	// ---- hook frame: informative content within the first 0.5 s
	const first = ctx.scenes[0];
	if (first) {
		const v = ctx.episode.scenes[0].visual;
		const beats = visualBeats(v, first.end - first.start).filter((b) => b.magnitude >= MEANINGFUL_MAGNITUDE && b.kind !== 'camera');
		const firstInfo = beats.length ? beats[0].t : Infinity;
		const informative = !DECORATIVE.has(first.visualType) && first.visualType !== 'endCard';
		// Beats are entrance midpoints; an ease-out entrance is ~75 % visible a third of the way in,
		// so a midpoint at ≤ 0.75 s means the element already reads at 0.5 s.
		if (!informative || firstInfo > 0.75) {
			findings.push({
				rule: 'visual.hook-frame',
				category: 'visual',
				severity: 'major',
				message: informative ? `The first informative element appears at ${firstInfo.toFixed(2)} s — the opening frame is empty.` : `The opening visual (${first.visualType}) carries no information.`,
				sceneId: first.sceneId,
				at: [0, 0.5],
				suggestion: 'Open on the key figure, document or face of the story so the first frame already says something.',
			});
		}
	}

	// ---- transitions
	const trans = ctx.timeline.scenes.slice(1).map((t) => t.transitionIn.type).filter((t) => t !== 'cut');
	const per30 = duration > 0 ? (trans.length / duration) * 30 : 0;
	if (per30 > P.transitions.perThirtySeconds * 1.25) {
		findings.push({
			rule: 'visual.transition-overuse',
			category: 'visual',
			severity: 'minor',
			message: `${trans.length} designed transitions (${per30.toFixed(1)} per 30 s; ${P.label} target ${P.transitions.perThirtySeconds}).`,
			suggestion: 'Use hard cuts between closely related scenes; keep designed transitions for chapter turns.',
		});
	}
	if (trans.length >= 4) {
		const tally = new Map<string, number>();
		for (const t of trans) tally.set(t, (tally.get(t) ?? 0) + 1);
		const [top, n] = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
		let run = 1;
		let maxRun = 1;
		for (let i = 1; i < trans.length; i++) maxRun = Math.max(maxRun, (run = trans[i] === trans[i - 1] ? run + 1 : 1));
		if (n / trans.length > 0.5 || maxRun >= 3) {
			findings.push({
				rule: 'visual.transition-monotony',
				category: 'visual',
				severity: 'minor',
				message: maxRun >= 3 ? `${maxRun} identical transitions in a row.` : `"${top}" is ${n} of ${trans.length} transitions.`,
				evidence: trans,
				suggestion: `Vary transitions; ${P.label} prefers ${P.transitions.preferred.join(', ')}.`,
			});
		}
	}

	const distinct = new Set(ctx.scenes.filter((s) => s.visualType !== 'endCard').map((s) => s.visualType)).size;
	return {
		version: 1,
		episodeId: ctx.episode.id,
		generatedAt: new Date().toISOString(),
		basis,
		profile: P.id,
		duration,
		events,
		staticSpans,
		metrics: {
			meaningfulChangesPer10s: duration > 0 ? r2((measured.length / duration) * 10) : 0,
			longestStaticSeconds: render ? r2(Math.max(0, ...render.staticSpans.map((s) => s.seconds))) : longestGap(plan, duration),
			avgSceneSeconds: sceneSeconds.length ? r2(sceneSeconds.reduce((a, b) => a + b, 0) / sceneSeconds.length) : 0,
			distinctVisualTypes: distinct,
			maxAdjacentRepeat,
			transitions: trans.length,
			textHeavyScenes,
		},
		findings: findings.map((f) => Finding.parse(f)),
	};
}
