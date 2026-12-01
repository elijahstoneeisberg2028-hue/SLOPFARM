/**
 * Story Intelligence — the visual-event model.
 *
 * Models WHEN the picture changes on the planned timeline: scene cuts and
 * transitions, each visual's internal animation beats (calibrated against the
 * components in src/visuals/*.tsx and src/components/WorldMap.tsx at 30 fps),
 * emphasis punch-ins (src/lib/captions.ts scenePunches — the same function the
 * renderer uses) and caption page changes. Isomorphic and deterministic.
 */
import type {Visual, VisualType} from '../src/schema/episode';
import {buildCaptionPages, punchIntensity, scenePunches, PUNCH} from '../src/lib/captions';
import type {StoryContext} from './context';
import type {VisualEvent} from './schema';

/** Events at or above this magnitude count as a meaningful visual change. */
export const MEANINGFUL_MAGNITUDE = 0.25;

export type VisualEventKind = VisualEvent['kind'];

/** One internal change of a visual, in seconds from the scene start. */
export interface VisualBeat {
	t: number;
	kind: VisualEventKind;
	magnitude: number;
	label: string;
}

/** Extra timing context some visuals use (kinetic lines follow the narration). */
export interface BeatOptions {
	/** Seconds of narration in the scene (kinetic staggers spread across it). */
	narrationSeconds?: number;
	/** Frames per second the component timings were written for (default 30). */
	fps?: number;
}

type BeatFn<T extends VisualType> = (visual: Extract<Visual, {type: T}>, sceneSeconds: number, opts?: BeatOptions) => VisualBeat[];

const r3 = (n: number) => Math.round(n * 1000) / 1000;
const F = (frames: number, fps = 30) => frames / fps;
/** Midpoint of an entrance that starts at `delay` frames and lasts `dur` frames — when it reads as a change. */
const mid = (delay: number, dur: number, fps = 30) => (delay + dur * 0.5) / fps;
const beat = (t: number, kind: VisualEventKind, magnitude: number, label: string): VisualBeat => ({t: r3(Math.max(0, t)), kind, magnitude: Math.max(0, Math.min(1, magnitude)), label});

/**
 * Internal change events of each visual type. Timings mirror the components:
 * rise() entrances last 22 frames, slideIn 22, stampIn 14; staggers are noted per visual.
 */
export const VISUAL_BEATS: {[K in VisualType]: BeatFn<K>} = {
	title: (v) => [
		beat(mid(8, 22), 'reveal', 0.55, 'title'),
		...(v.subtitle ? [beat(mid(18, 22), 'reveal', 0.2, 'subtitle')] : []),
		...(v.date ? [beat(mid(24, 22), 'reveal', 0.15, 'date')] : []),
		...(v.illustration ? [beat(F(30), 'reveal', 0.2, `illustration ${v.illustration}`)] : []),
	],
	headlines: (v) => v.items.map((it, i) => beat(mid(4 + i * 14, 18), 'reveal', i === 0 ? 0.5 : 0.35, `clipping ${i + 1}`)),
	newspaper: (v) => [
		beat(mid(0, 22), 'reveal', 0.6, 'front page'),
		beat(mid(8, 22), 'reveal', 0.25, 'headline'),
		...(v.stamp ? [beat(mid(26, 14), 'highlight', 0.35, `stamp ${v.stamp}`)] : []),
	],
	document: (v) => {
		const out = [beat(mid(0, 20), 'reveal', 0.55, 'document')];
		v.lines.forEach((ln, i) => {
			const d = 10 + i * 9;
			if (ln.redact) out.push(beat(mid(d, 10), 'highlight', 0.25, `redaction ${i + 1}`));
			else if (ln.highlight) out.push(beat(F(d + 6 + 7), 'highlight', 0.3, `highlight line ${i + 1}`));
			else out.push(beat(F(d + 4), 'reveal', ln.accent === 'crimson' ? 0.25 : 0.12, `line ${i + 1}`));
		});
		if (v.stamp) out.push(beat(mid(14 + v.lines.length * 9, 14), 'highlight', 0.4, `stamp ${v.stamp}`));
		return out;
	},
	evidence: (v) => [
		beat(mid(0, 18), 'reveal', 0.5, 'exhibit card'),
		beat(mid(6, 22), 'reveal', 0.25, 'title'),
		...(v.body ? [beat(mid(12, 22), 'reveal', 0.15, 'body')] : []),
		...v.items.map((_, i) => beat(mid(16 + i * 5, 22), 'reveal', 0.12, `item ${i + 1}`)),
		...(v.stamp ? [beat(mid(28, 14), 'highlight', 0.4, `stamp ${v.stamp}`)] : []),
	],
	person: (v) => [
		beat(mid(0, 22), 'reveal', 0.45, 'subject file'),
		beat(mid(8, 22), 'reveal', 0.3, 'name'),
		beat(mid(14, 22), 'reveal', 0.12, 'role'),
		...(v.detail ? [beat(mid(18, 22), 'reveal', 0.1, 'detail')] : []),
		...v.facts.map((_, i) => beat(mid(22 + i * 5, 22), 'reveal', 0.12, `fact ${i + 1}`)),
	],
	company: (v) => [
		beat(F(14), 'reveal', 0.45, 'facade'),
		beat(mid(14, 22), 'reveal', 0.3, 'name'),
		...(v.tagline ? [beat(mid(20, 22), 'reveal', 0.12, 'tagline')] : []),
		...v.facts.map((_, i) => beat(mid(24 + i * 5, 22), 'reveal', 0.12, `fact ${i + 1}`)),
	],
	date: (v) => {
		const main = v.style === 'stamp' ? beat(mid(8, 14), 'highlight', 0.6, 'date stamp') : v.style === 'typewriter' ? beat(F(6 + 12), 'reveal', 0.45, 'typed date') : beat(mid(4, 20), 'reveal', 0.55, 'calendar page');
		return [main, ...(v.sublabel ? [beat(mid(20, 22), 'reveal', 0.15, 'sublabel')] : [])];
	},
	map: (v, sceneSeconds) => {
		const out = [beat(mid(0, 24), 'reveal', 0.5, 'map')];
		v.highlight.forEach((h, i) => out.push(beat(mid(10 + i * 8, 20), 'highlight', 0.25, `highlight ${h}`)));
		for (const m of v.markers) out.push(beat(m.delay + F(6 + 8), 'reveal', 0.25, `marker ${m.label}`));
		for (const r of v.routes) {
			out.push(beat(r.delay + 0.8, 'reveal', 0.35, `route${r.label ? ` ${r.label}` : ''}`));
			if (r.label) out.push(beat(r.delay + 1.6 + F(5), 'reveal', 0.12, `route label ${r.label}`));
		}
		if (v.zoomTo && Math.abs(v.zoomTo / v.zoom - 1) >= 0.08) out.push(beat(sceneSeconds * 0.5, 'camera', Math.min(0.45, 0.15 + Math.abs(v.zoomTo / v.zoom - 1)), 'map zoom'));
		return out;
	},
	lineChart: (v, sceneSeconds) => {
		const rev = v.revealSeconds ?? Math.max(1.5, sceneSeconds * 0.62);
		const start = F(12);
		const n = v.annotations.length;
		return [
			beat(F(10), 'reveal', 0.4, 'chart frame'),
			beat(start + rev * 0.5, 'reveal', 0.3, 'line draws'),
			...v.annotations.map((a, i) => beat(start + (rev * (i + 1)) / (n + 1), 'highlight', 0.3, `annotation ${a.label}`)),
			...(v.showChange ? [beat(start + rev, 'highlight', 0.25, 'change badge')] : []),
		];
	},
	barChart: (v, sceneSeconds) => {
		const frames = sceneSeconds * 30;
		const span = Math.max(10, Math.min(26, frames / (v.bars.length + 2)));
		return [beat(mid(0, 22), 'reveal', 0.3, 'chart title'), ...v.bars.map((b, i) => beat(mid(10 + i * span, span + 10), 'reveal', b.accent === 'crimson' ? 0.45 : 0.3, `bar ${b.label}`))];
	},
	pie: () => [beat(F(10), 'reveal', 0.35, 'donut'), beat(mid(10, 40), 'reveal', 0.35, 'sweep')],
	counter: (v) => {
		const start = F(10);
		return [
			beat(start, 'reveal', 0.35, 'counter'),
			beat(start + v.rollSeconds * 0.5, 'reveal', 0.3, 'digits roll'),
			beat(start + v.rollSeconds, 'highlight', 0.5, 'counter lands'),
			...(v.sublabel ? [beat(F(18 + v.rollSeconds * 30 * 0.6 + 11), 'reveal', 0.15, 'sublabel')] : []),
		];
	},
	ticker: () => [beat(mid(0, 22), 'reveal', 0.35, 'headline'), beat(mid(6, 22), 'reveal', 0.35, 'quote panel')],
	timeline: (v, sceneSeconds) => {
		const per = Math.max(8, Math.min(22, (sceneSeconds * 30 - 30) / v.events.length));
		return v.events.map((e, i) => beat(mid(6 + i * per, 22), 'reveal', e.accent === 'crimson' ? 0.35 : 0.3, `event ${e.date}`));
	},
	balanceSheet: (v) => [
		beat(mid(0, 22), 'reveal', 0.35, 'title'),
		...v.rows.map((r, i) => beat(mid(8 + i * 6, 22), 'reveal', r.accent === 'crimson' ? 0.25 : 0.15, `row ${r.label}`)),
		...(v.total ? [beat(mid(12 + v.rows.length * 6, 22), 'highlight', 0.35, `total ${v.total.label}`)] : []),
	],
	quote: () => [beat(F(7), 'reveal', 0.3, 'quote mark'), beat(mid(6, 22), 'reveal', 0.4, 'quote text'), beat(mid(20, 22), 'reveal', 0.15, 'attribution')],
	verdict: (v) => [
		beat(mid(0, 22), 'reveal', 0.35, 'court header'),
		beat(F(22 + 8), 'highlight', 0.65, `outcome ${v.outcome}`),
		...v.charges.map((c, i) => beat(mid(34 + i * 6, 22), 'reveal', 0.15, `charge ${i + 1}`)),
		...(v.note ? [beat(mid(46, 22), 'reveal', 0.1, 'note')] : []),
	],
	consequences: (v, sceneSeconds) => {
		const per = Math.max(8, Math.min(24, (sceneSeconds * 30 - 40) / v.items.length));
		return v.items.map((it, i) => beat(mid(6 + i * per, 22), 'reveal', it.accent === 'crimson' ? 0.35 : 0.3, `item ${it.label}`));
	},
	kinetic: (v, sceneSeconds, opts) => {
		const fps = opts?.fps ?? 30;
		const span = Math.max((opts?.narrationSeconds ?? sceneSeconds * 0.8) * fps, sceneSeconds * fps * 0.6);
		const per = Math.max(6, Math.min(40, span / v.lines.length));
		const mag = v.style === 'impact' ? 0.45 : 0.35;
		const dur = v.style === 'impact' ? 10 : 18;
		return v.lines.map((ln, i) => beat(mid(4 + i * per, dur, fps), 'reveal', mag, `line ${i + 1}`));
	},
	illustration: (v, sceneSeconds) => [
		beat(F(22), 'reveal', 0.4, `illustration ${v.name}`),
		...(v.headline ? [beat(mid(12, 22), 'reveal', 0.25, 'headline')] : []),
		...(v.name === 'seismograph' ? [beat(Math.max(0.4, sceneSeconds * 0.3), 'camera', 0.35, 'shock')] : []),
	],
	split: (v) => [
		...(v.title ? [beat(mid(0, 22), 'reveal', 0.3, 'title')] : []),
		beat(mid(6, 22), 'reveal', 0.3, `left ${v.left.title}`),
		beat(mid(14, 22), 'reveal', 0.3, `right ${v.right.title}`),
		...(v.center ? [beat(mid(24, 22), 'reveal', 0.3, `centre ${v.center}`)] : []),
		beat(mid(30, 20), 'reveal', 0.2, 'links'),
		...(v.verdict ? [beat(mid(44, 14), 'highlight', 0.4, `stamp ${v.verdict}`)] : []),
	],
	comparison: (v) => [beat(mid(0, 22), 'reveal', 0.3, 'title'), beat(mid(12, 30), 'reveal', 0.35, `bar ${v.a.label}`), beat(mid(30, 30), 'reveal', 0.4, `bar ${v.b.label}`)],
	image: (v, sceneSeconds) => [
		beat(mid(0, 18), 'reveal', 0.5, 'photograph'),
		...(v.caption ? [beat(mid(12, 22), 'reveal', 0.15, 'caption')] : []),
		...(v.kenBurns !== 'none' ? [beat(sceneSeconds * 0.5, 'camera', 0.15, `ken burns ${v.kenBurns}`)] : []),
	],
	endCard: () => [beat(F(15), 'reveal', 0.45, 'logo draws'), beat(mid(18, 22), 'reveal', 0.2, 'wordmark'), beat(mid(26, 22), 'reveal', 0.2, 'headline'), beat(mid(36, 22), 'reveal', 0.15, 'cta')],
};

/** Internal beats of any visual (dispatches on `visual.type`). Unknown types yield []. */
export function visualBeats(visual: Visual, sceneSeconds: number, opts?: BeatOptions): VisualBeat[] {
	const fn = (VISUAL_BEATS as Record<string, BeatFn<VisualType> | undefined>)[visual.type];
	return fn ? fn(visual as never, sceneSeconds, opts).sort((a, b) => a.t - b.t) : [];
}

/** Scene-start magnitude by incoming transition (how much of the frame changes). */
const TRANSITION_MAGNITUDE: Record<string, number> = {cut: 1, fade: 0.8, dip: 0.85, flash: 1, shutter: 0.95, iris: 0.9, wipe: 0.9, ledger: 0.9, push: 0.95, slideUp: 0.9, slideLeft: 0.9};

/** Punch-in magnitude at a given intensity (a +2.7 % push at investigative 0.6 is a meaningful change). */
export const punchMagnitude = (intensity: number) => Math.min(0.6, 0.45 * intensity);

/** True when the event is a meaningful visual change. */
export const isMeaningful = (e: Pick<VisualEvent, 'magnitude' | 'kind'>) => e.kind !== 'caption-page' && e.magnitude >= MEANINGFUL_MAGNITUDE;

/**
 * All planned visual events of the episode, sorted by time (absolute seconds):
 * scene cuts/transitions (at the start of the incoming scene), internal beats of
 * each visual (clipped to the scene), emphasis punch-ins (exactly as rendered)
 * and caption page changes (magnitude 0.1 — not meaningful on their own).
 */
export function planEvents(ctx: StoryContext): VisualEvent[] {
	const out: VisualEvent[] = [];
	const {episode, timeline, manifest} = ctx;
	ctx.scenes.forEach((s, i) => {
		const t = timeline.scenes[i];
		const scene = episode.scenes[i];
		const trType = t?.transitionIn.type ?? 'cut';
		const kind: VisualEventKind = i === 0 || trType === 'cut' ? 'scene' : 'transition';
		out.push({t: r3(s.start), kind, source: 'plan', magnitude: TRANSITION_MAGNITUDE[trType] ?? 0.9, sceneId: s.sceneId, label: i === 0 ? `open · ${s.visualType}` : `${trType} → ${s.visualType}`});
		const seconds = s.end - s.start;
		const outStart = t ? s.start + (t.durationInFrames - t.transitionOut.frames) / ctx.fps : s.end;
		for (const b of visualBeats(scene.visual, seconds, {narrationSeconds: s.narrationEnd - s.narrationStart, fps: ctx.fps})) {
			const at = s.start + b.t;
			if (at >= outStart) continue;
			out.push({t: r3(at), kind: b.kind, source: 'plan', magnitude: b.magnitude, sceneId: s.sceneId, label: b.label});
		}
		const intensity = punchIntensity(episode, i);
		if (intensity > 0 && t) {
			for (const p of scenePunches(episode, timeline, manifest, i)) {
				const word = s.words.find((w) => Math.abs(w.start - (s.start + p)) < 0.02);
				out.push({t: r3(s.start + p + PUNCH.rise), kind: 'camera', source: 'plan', magnitude: punchMagnitude(intensity), sceneId: s.sceneId, label: `punch-in${word ? ` "${word.text.replace(/[^\p{L}\p{N}£$€¥%½]/gu, '')}"` : ''}`});
			}
		}
	});
	for (const p of buildCaptionPages(episode, timeline, manifest)) {
		out.push({t: r3(p.start), kind: 'caption-page', source: 'plan', magnitude: 0.1, sceneId: p.sceneId, label: p.words.map((w) => w.text).join(' ')});
	}
	return out.sort((a, b) => a.t - b.t);
}
