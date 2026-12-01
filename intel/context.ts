/**
 * Story Intelligence — the shared analysis context.
 *
 * `buildContext` turns an episode (+ research, + narration manifest or a
 * deterministic estimate) into absolute-time scene spans with word timings,
 * roles, claims and the active pacing profile. Every analyzer (hooks,
 * retention, compression, shot planning, packaging, QC) starts from this.
 *
 * Isomorphic and deterministic. All times are absolute seconds on the episode
 * timeline (src/lib/timeline computeTimeline).
 */
import type {Episode, Scene} from '../src/schema/episode';
import type {Research} from '../src/schema/research';
import type {NarrationManifest, NarrationScene, WordTiming} from '../src/lib/types';
import {addPhraseSpans, emphasisFor, parseMarkup} from '../src/lib/markup';
import {computeTimeline, type Timeline} from '../src/lib/timeline';
import type {PacingProfile, StoryRole} from './schema';
import {DEFAULT_WPS, SENTENCE_PAUSE, estimateSeconds, shortHash, splitSentences, syllables, tokenize} from './text';
import {USABLE_STATUSES, claimsFromResearch, extractNames, type ClaimLike} from './facts';
import {getProfile} from './profiles';
import {roleForBeat} from './roles';

export interface SpanWord {
	text: string;
	/** Absolute seconds. */
	start: number;
	end: number;
	emphasis: 'gold' | 'crimson' | null;
}

export interface SceneSpan {
	sceneId: string;
	index: number;
	visualType: string;
	beat: string;
	role: StoryRole;
	/** Scene start/end (absolute seconds; neighbouring scenes overlap during transitions). */
	start: number;
	end: number;
	/** Narration audio start/end (absolute seconds); equal to each other for silent scenes. */
	narrationStart: number;
	narrationEnd: number;
	/** Plain narration (markup stripped). */
	text: string;
	/** Raw narration string with *gold* / **crimson** markup. */
	markup: string;
	words: SpanWord[];
	claims: string[];
	hasNarration: boolean;
}

export interface StoryContext {
	episode: Episode;
	research: Research | null;
	manifest: NarrationManifest;
	/** narration = real generated audio timings; estimate = deterministic words-per-second estimate. */
	basis: 'narration' | 'estimate';
	timeline: Timeline;
	fps: number;
	/** Total episode seconds (timeline.totalFrames / fps). */
	duration: number;
	scenes: SceneSpan[];
	profile: PacingProfile;
	claims: ClaimLike[];
	claimById: Map<string, ClaimLike>;
	/** Proper names from the visuals and meta.subject (for name extraction/classification). */
	knownNames: string[];
}

/** `generatedAt` of estimated manifests: a fixed instant, so estimates stay deterministic. */
export const ESTIMATED_AT = '1970-01-01T00:00:00.000Z';

/** Voice tempo of the episode (chatterbox/import default 1.0, kokoro 1.1 — mirrors pipeline voiceSettings). */
export function voiceSpeed(episode: Episode): number {
	return episode.voice.speed ?? (episode.voice.engine === 'kokoro' ? 1.1 : 1);
}

/** Speed-adjusted words per second used for the episode's estimates. */
export function episodeWps(episode: Episode): number {
	return DEFAULT_WPS * voiceSpeed(episode);
}

const round4 = (n: number) => Math.round(n * 10000) / 10000;
const SENTENCE_END = /[.!?]["'”’)\]]*$/;

/** Deterministic word timings for one scene's narration (relative to its audio start). */
function estimateScene(scene: Scene, wps: number, source: NarrationScene['source']): NarrationScene {
	const {plain, spans} = parseMarkup(scene.narration ?? '');
	const text = plain.trim() ? plain : '';
	const duration = text ? estimateSeconds(text, wps) : 0;
	if (!text || duration <= 0) {
		return {id: scene.id, file: null, duration: 0, hash: shortHash(text), source: 'silent', text, words: [], timing: 'none'};
	}
	const allSpans = addPhraseSpans(plain, scene.captions?.emphasis ?? [], spans);
	const chunks = [...plain.matchAll(/\S+/g)].map((m) => ({text: m[0], charStart: m.index!, charEnd: m.index! + m[0].length}));
	const weights = chunks.map((c) => {
		if (!/[\p{L}\p{N}]/u.test(c.text)) return 0;
		return Math.max(1, tokenize(c.text).reduce((a, t) => a + syllables(t), 0));
	});
	const pauseAfter = chunks.map((c, i) => i < chunks.length - 1 && SENTENCE_END.test(c.text) && !/^\p{Ll}/u.test(chunks[i + 1].text));
	const sentenceCount = splitSentences(text).length;
	const pauses = Math.min(pauseAfter.filter(Boolean).length, Math.max(0, sentenceCount - 1));
	let pauseBudget = pauses;
	const totalW = weights.reduce((a, b) => a + b, 0) || 1;
	const speech = Math.max(duration - pauses * SENTENCE_PAUSE, duration * 0.5);
	const pause = pauses ? (duration - speech) / pauses : 0;
	const words: WordTiming[] = [];
	let t = 0;
	chunks.forEach((c, i) => {
		const d = (speech * weights[i]) / totalW;
		words.push({text: c.text, start: round4(t), end: round4(t + d), charStart: c.charStart, charEnd: c.charEnd, emphasis: emphasisFor(c.charStart, c.charEnd, allSpans)});
		t += d;
		if (pauseAfter[i] && pauseBudget > 0) {
			t += pause;
			pauseBudget--;
		}
	});
	const last = words[words.length - 1];
	if (last) last.end = Math.min(round4(duration), Math.max(last.start, last.end));
	return {id: scene.id, file: 'estimated', duration, hash: shortHash(text), source, text, words, timing: 'estimated'};
}

/**
 * Synthetic narration manifest from word-rate estimates. Narrated scenes get
 * `file: "estimated"` (so computeTimeline treats them as narrated), duration =
 * estimateSeconds(plain narration, wps ?? speed-adjusted DEFAULT_WPS), word
 * timings proportional to syllables with sentence pauses, and emphasis from
 * the markup and `captions.emphasis` like real narration. Silent scenes get
 * `file: null`, duration 0, source "silent".
 */
export function estimateManifest(episode: Episode, wps?: number): NarrationManifest {
	const rate = wps && wps > 0 ? wps : episodeWps(episode);
	return {
		version: 1,
		episodeId: episode.id,
		engine: episode.voice.engine,
		voice: episode.voice.voice ?? 'default',
		speed: voiceSpeed(episode),
		generatedAt: ESTIMATED_AT,
		scenes: episode.scenes.map((s) => estimateScene(s, rate, s.audioFile || episode.voice.engine === 'import' ? 'import' : episode.voice.engine)),
	};
}

/** Proper names in the visuals and meta.subject, deduplicated case-insensitively, in episode order. */
export function knownNamesOf(episode: Episode): string[] {
	const out: string[] = [];
	const seen = new Set<string>();
	const add = (s: string | undefined) => {
		const name = parseMarkup((s ?? '').split(/\s+[·|]\s+|\s+—\s+/)[0]).plain.trim();
		if (!name || name.length < 2 || seen.has(name.toLowerCase())) return;
		seen.add(name.toLowerCase());
		out.push(name);
	};
	for (const s of episode.scenes) {
		const v = s.visual;
		switch (v.type) {
			case 'person':
				add(v.name);
				break;
			case 'company':
				add(v.name);
				break;
			case 'verdict':
				add(v.defendant);
				break;
			case 'quote':
				add(v.attribution);
				break;
			case 'split':
				add(v.center);
				break;
			case 'map':
				for (const h of v.highlight) add(h);
				for (const m of v.markers) add(m.label);
				break;
			default:
				break;
		}
	}
	for (const n of extractNames(episode.meta.subject ?? '')) add(n.raw);
	return out;
}

/** Role of each scene: beats map directly; `other` is inferred from the position among narrated scenes. */
function rolesOf(episode: Episode, narrated: boolean[]): StoryRole[] {
	const total = narrated.filter(Boolean).length;
	let k = 0;
	return episode.scenes.map((s, i) => {
		const beat = s.beat ?? 'other';
		if (narrated[i]) return roleForBeat(beat, k++, total);
		if (beat === 'other' && s.visual.type === 'endCard') return 'endcard';
		return roleForBeat(beat, i, episode.scenes.length);
	});
}

/**
 * Build the analysis context. `manifest` null/undefined → basis "estimate"
 * (estimateManifest with `wps`). `profile` unknown/empty → default profile.
 */
export function buildContext(input: {episode: Episode; research?: Research | null; manifest?: NarrationManifest | null; profile?: string | null; wps?: number}): StoryContext {
	const {episode} = input;
	const research = input.research ?? null;
	const basis: StoryContext['basis'] = input.manifest ? 'narration' : 'estimate';
	const manifest = input.manifest ?? estimateManifest(episode, input.wps);
	const timeline = computeTimeline(episode, manifest);
	const fps = timeline.fps;
	const byId = new Map(manifest.scenes.map((s) => [s.id, s]));
	const narrated = timeline.scenes.map((t) => t.narrationFile !== null);
	const roles = rolesOf(episode, narrated);

	const scenes: SceneSpan[] = episode.scenes.map((s, i) => {
		const t = timeline.scenes[i];
		const start = round4(t.from / fps);
		const end = round4((t.from + t.durationInFrames) / fps);
		const narr = byId.get(s.id);
		const hasNarration = narrated[i] && !!narr;
		const narrationStart = round4(t.narrationFrom / fps);
		const narrationEnd = hasNarration ? Math.min(end, round4(narrationStart + narr!.duration)) : narrationStart;
		const clamp = (x: number) => Math.min(end, Math.max(narrationStart, round4(narrationStart + x)));
		const words: SpanWord[] = hasNarration
			? narr!.words.map((w) => ({text: w.text, start: clamp(w.start), end: clamp(Math.max(w.start, w.end)), emphasis: w.emphasis ?? null}))
			: [];
		return {
			sceneId: s.id,
			index: i,
			visualType: s.visual.type,
			beat: s.beat ?? 'other',
			role: roles[i],
			start,
			end,
			narrationStart,
			narrationEnd,
			text: parseMarkup(s.narration ?? '').plain.trim(),
			markup: s.narration ?? '',
			words,
			claims: [...(s.claims ?? [])],
			hasNarration,
		};
	});

	const claims = claimsFromResearch(research);
	return {
		episode,
		research,
		manifest,
		basis,
		timeline,
		fps,
		duration: round4(timeline.totalFrames / fps),
		scenes,
		profile: getProfile(input.profile),
		claims,
		claimById: new Map(claims.map((c) => [c.id, c])),
		knownNames: knownNamesOf(episode),
	};
}

/** The scene on screen at time t (seconds). During a transition overlap the incoming scene wins. Outside [0, duration] → undefined. */
export function sceneAt(ctx: StoryContext, t: number): SceneSpan | undefined {
	if (!Number.isFinite(t) || t < 0 || t > ctx.duration) return undefined;
	let current: SceneSpan | undefined;
	for (const s of ctx.scenes) if (t >= s.start) current = s;
	return current;
}

/** Claims whose status may be stated on screen (USABLE_STATUSES). */
export function usableClaims(ctx: StoryContext): ClaimLike[] {
	return ctx.claims.filter((c) => USABLE_STATUSES.includes(c.status));
}
