/**
 * Subtitle segmentation. Converts word timings into short, readable caption
 * pages that never cross a scene boundary, prefer to break at punctuation and
 * pauses, and respect the per-page word/character limits.
 */
import type {Episode, Visual} from '../schema/episode';
import type {CaptionPage, CaptionWord, NarrationManifest} from './types';
import {narrationFor, type Timeline} from './timeline';

/** Caption placement each visual prefers when the scene says "auto". */
export const VISUAL_CAPTION_DEFAULT: Partial<Record<Visual['type'], 'top' | 'middle' | 'lower' | 'hidden'>> = {
	endCard: 'hidden',
};

export function resolveCaptionPosition(episode: Episode, sceneIndex: number): 'top' | 'middle' | 'lower' | 'hidden' {
	const scene = episode.scenes[sceneIndex];
	if (!episode.captions.enabled) return 'hidden';
	const p = scene.captions.position;
	if (p !== 'auto') return p;
	const byVisual = VISUAL_CAPTION_DEFAULT[scene.visual.type];
	if (byVisual) return byVisual;
	const g = episode.captions.position;
	return g === 'auto' ? 'lower' : g;
}

const BREAK_AFTER = /[.!?;:—–]$|,$/;
const WEAK_START = new Set(['down', 'up', 'out', 'off', 'it', 'them', 'him', 'us', 'away']);
const WEAK_END = new Set(['the', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'and', 'or', 'but', 'was', 'were', 'is', 'that', 'with', 'from', 'his', 'her', 'its', 'their', 'what']);

/** Split a phrase into contiguous pages: fewest pages within limits, then even lengths, avoiding weak final words. */
export function balance(texts: string[], maxWords: number, maxChars: number): Array<[number, number]> {
	const n = texts.length;
	if (!n) return [];
	const len = (a: number, b: number) => texts.slice(a, b).join(' ').length;
	const total = len(0, n);
	const k0 = Math.max(1, Math.ceil(n / (maxWords + 1)), Math.ceil(total / maxChars));
	for (let k = k0; k <= n; k++) {
		const target = total / k;
		// dp[j][i] = best cost splitting first i words into j pages
		const dp: number[][] = Array.from({length: k + 1}, () => new Array(n + 1).fill(Infinity));
		const cut: number[][] = Array.from({length: k + 1}, () => new Array(n + 1).fill(-1));
		dp[0][0] = 0;
		for (let j = 1; j <= k; j++)
			for (let i = 1; i <= n; i++)
				for (let s = j - 1; s < i; s++) {
					if (dp[j - 1][s] === Infinity) continue;
					const words = i - s;
					const chars = len(s, i);
					// One extra word is allowed when the page still fits the character budget.
					if (words > maxWords + 1 || (words > maxWords && chars > maxChars) || (chars > maxChars && words > 1)) continue;
					const last = texts[i - 1].toLowerCase().replace(/[^a-z]/g, '');
					const weak = i < n && WEAK_END.has(last) ? 62 : 0;
					const orphan = words === 1 && n >= 3 ? 60 : 0;
					const first = texts[s].toLowerCase().replace(/[^a-z]/g, '');
					const weakStart = s > 0 && WEAK_START.has(first) ? 50 : 0;
					const cost = dp[j - 1][s] + (chars - target) ** 2 + weak + orphan + weakStart;
					if (cost < dp[j][i]) {
						dp[j][i] = cost;
						cut[j][i] = s;
					}
				}
		if (dp[k][n] < Infinity) {
			const out: Array<[number, number]> = [];
			let i = n;
			for (let j = k; j > 0; j--) {
				const s = cut[j][i];
				out.unshift([s, i]);
				i = s;
			}
			return out;
		}
	}
	return texts.map((_, i) => [i, i + 1] as [number, number]);
}

export function buildCaptionPages(episode: Episode, timeline: Timeline, manifest: NarrationManifest | null): CaptionPage[] {
	if (!episode.captions.enabled || !manifest) return [];
	const cfg = episode.captions;
	const fps = timeline.fps;
	const pages: CaptionPage[] = [];

	timeline.scenes.forEach((t, idx) => {
		const pos = resolveCaptionPosition(episode, idx);
		if (pos === 'hidden') return;
		const narr = narrationFor(manifest, t.id);
		if (!narr || !narr.words.length) return;
		const base = t.narrationFrom / fps + cfg.offsetSeconds;
		const isWord = (x: string) => x.replace(/[^\p{L}\p{N}£$€¥%]/gu, '').length > 0;
		const auto = cfg.autoEmphasis ? autoEmphasisMask(narr.words.map((w) => w.text)) : null;
		const words: Array<CaptionWord & {breakAfter?: boolean}> = [];
		narr.words.forEach((w, i) => {
			// Markup emphasis wins; auto-emphasis only fills unmarked figures.
			const emphasis = w.emphasis ?? (auto?.[i] ? 'gold' : null);
			if (isWord(w.text)) words.push({text: w.text, start: base + w.start, end: base + w.end, emphasis});
			else if (words.length) words[words.length - 1].breakAfter = true; // a standalone dash or ellipsis
		});

		// 1) Split into phrases at sentence ends, commas, dashes and audible pauses.
		const phrases: Array<typeof words> = [];
		let cur: typeof words = [];
		words.forEach((w, i) => {
			const prev = cur[cur.length - 1];
			if (prev && (BREAK_AFTER.test(prev.text) || prev.breakAfter || w.start - prev.end > 0.32)) {
				phrases.push(cur);
				cur = [];
			}
			cur.push(w);
			if (i === words.length - 1) phrases.push(cur);
		});
		// 2) Balance each phrase across the fewest pages that respect the limits.
		const scenePages: CaptionPage[] = [];
		for (const ph of phrases) {
			for (const group of balance(ph.map((w) => w.text), cfg.maxWordsPerPage, cfg.maxCharsPerPage)) {
				const ws = ph.slice(group[0], group[1]).map(({breakAfter: _b, ...w}) => w);
				scenePages.push({sceneId: t.id, start: ws[0].start, end: ws[ws.length - 1].end, position: pos, words: ws});
			}
		}
		pages.push(...scenePages);
	});

	// Hold each page on screen until the next one (bounded), and enforce a minimum duration.
	for (let i = 0; i < pages.length; i++) {
		const p = pages[i];
		const next = pages[i + 1];
		const sceneEnd = (() => {
			const t = timeline.scenes.find((s) => s.id === p.sceneId)!;
			return (t.from + t.durationInFrames - t.transitionOut.frames) / fps;
		})();
		const limit = next && next.sceneId === p.sceneId ? next.start : Math.min(sceneEnd, next ? next.start : Infinity);
		const hold = Math.min(limit, p.end + 0.45);
		p.end = Math.max(hold, Math.min(limit, p.start + cfg.minPageSeconds));
	}
	return pages;
}

/* ---------------------------------------------------------------- auto-emphasis */

const CURRENCY_FIGURE = /^[£$€¥]\s?\d/;
const PERCENT = /^\d[\d.,½]*%$/;
const YEAR = /^(?:1[5-9]\d\d|20\d\d)s?$/;
const LARGE = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$|^\d{4,}(?:\.\d+)?$/;
const SCALE_WORD = /^(?:million|billion|trillion|thousand|bn|m|k)$/i;
const PERCENT_WORD = /^(?:per|percent)$/i;

/** Word text without surrounding punctuation ("1995," → "1995", "(£1)" → "£1"). */
const core = (w: string) => w.replace(/^[^\p{L}\p{N}£$€¥]+|[^\p{L}\p{N}%½]+$/gu, '');

/**
 * Which words auto-emphasis marks: money ("£827", "$1.3bn"), percentages ("12%",
 * "12 per cent"), years ("1762", "1990s"), large numbers ("4,000", "17473") and
 * identifier-like numbers ("88888"), plus the scale word that follows a money
 * figure ("£827 million"). Small spelled or one-to-three digit counts are left alone.
 */
export function autoEmphasisMask(words: string[]): boolean[] {
	const out = words.map(() => false);
	words.forEach((raw, i) => {
		const w = core(raw);
		if (!w) return;
		if (CURRENCY_FIGURE.test(w) || PERCENT.test(w) || YEAR.test(w) || LARGE.test(w)) out[i] = true;
		else if (/^\d[\d.,½]*$/.test(w) && i + 1 < words.length && PERCENT_WORD.test(core(words[i + 1]))) out[i] = true;
		if (!out[i] && i > 0 && out[i - 1]) {
			const prev = core(words[i - 1]);
			if (SCALE_WORD.test(w) && /\d/.test(prev)) out[i] = true;
			else if (PERCENT_WORD.test(w)) out[i] = true;
			else if (/^cent$/i.test(w) && /^per$/i.test(prev)) out[i] = true;
		}
	});
	return out;
}

/* ---------------------------------------------------------------- caption safe zone */

/** Caption block limits inside the YouTube Shorts UI-safe area (x 84–960, bottom ≤ 1480). */
export const CAPTION_SAFE = {left: 84, right: 960, bottom: 1480} as const;

/** Rough rendered width of a caption word in px (condensed sans ≈ 0.5 em per char, serif italics a little wider). */
const wordWidth = (text: string, size: number, serif: boolean) => text.length * size * (serif ? 0.5 : 0.48) + size * 0.26;

/**
 * Estimated block height (px) and line count of a caption page set in `maxWidth`.
 * Mirrors Captions.tsx: lineHeight 1.14, emphasised words at 1.08× size.
 */
export function estimateCaptionBlock(words: Array<{text: string; emphasis: CaptionWord['emphasis']}>, size: number, maxWidth: number, opts: {uppercase?: boolean; padding?: number} = {}): {lines: number; height: number} {
	let lines = 1;
	let x = 0;
	for (const w of words) {
		const serif = w.emphasis === 'gold' || w.emphasis === 'crimson';
		const text = opts.uppercase ? w.text.toUpperCase() : w.text;
		const ww = wordWidth(text, serif ? size * 1.08 : size, serif) * (opts.uppercase ? 1.12 : 1);
		if (x > 0 && x + ww > maxWidth) {
			lines++;
			x = ww;
		} else x += ww;
	}
	return {lines, height: lines * size * 1.14 * 1.08 + (opts.padding ?? 0)};
}

/**
 * Vertical centre for a caption block so that its bottom stays at or above
 * CAPTION_SAFE.bottom (safeZone "shorts"). safeZone "none" returns `y` unchanged.
 */
export function safeCaptionY(y: number, blockHeight: number, safeZone: 'shorts' | 'none'): number {
	if (safeZone === 'none') return y;
	const bottom = y + blockHeight / 2;
	return bottom > CAPTION_SAFE.bottom ? y - (bottom - CAPTION_SAFE.bottom) : y;
}

/* ---------------------------------------------------------------- emphasis punch-ins */

/**
 * Punch-in timing constants. The pacing intensities mirror intel/profiles.ts
 * (`camera.intensity`; cinematic has punch-ins off) — keep both in sync.
 * src/ must not import intel/, so the values are duplicated here.
 */
export const PUNCH = {
	/** Max extra scale at intensity 1 (+4.5 %). */
	amount: 0.045,
	/** Ease-in seconds. */
	rise: 0.18,
	/** Decay seconds after the peak. */
	decay: 0.9,
	/** Minimum seconds between punches. */
	gap: 0.9,
	/** Cap on drift × punch scale. */
	maxScale: 1.08,
	profile: {cinematic: 0, documentary: 0.4, investigative: 0.6, 'high-energy': 0.85} as Record<string, number>,
	level: {off: 0, subtle: 0.35, strong: 0.9} as Record<string, number>,
} as const;

/** Punch-in intensity (0..1) of one scene from episode.pacing and scene.camera. */
export function punchIntensity(episode: Episode, sceneIndex: number): number {
	const pacing = episode.pacing ?? {profile: 'investigative', punchIns: 'auto'};
	const mode = pacing.punchIns ?? 'auto';
	let k = mode === 'auto' ? (PUNCH.profile[pacing.profile ?? 'investigative'] ?? PUNCH.profile.investigative) : (PUNCH.level[mode] ?? 0);
	const punch = episode.scenes[sceneIndex]?.camera?.punch ?? 'auto';
	if (punch === 'off') k = 0;
	else if (punch === 'on') k = Math.max(0.5, k);
	return k;
}

/**
 * Punch-in times of one scene, in seconds from the scene start: the start of
 * every gold/crimson emphasised word (plus figures marked by auto-emphasis when
 * captions.autoEmphasis is on), at least PUNCH.gap apart, never starting inside
 * the incoming transition and peaking before the outgoing one begins.
 */
export function scenePunches(episode: Episode, timeline: Timeline, manifest: NarrationManifest | null, sceneIndex: number): number[] {
	if (punchIntensity(episode, sceneIndex) <= 0) return [];
	const t = timeline.scenes[sceneIndex];
	const narr = t ? narrationFor(manifest, t.id) : undefined;
	if (!t || !narr || !narr.words.length || !t.narrationFile) return [];
	const fps = timeline.fps;
	const offset = (t.narrationFrom - t.from) / fps;
	const inEnd = t.transitionIn.frames / fps;
	const outStart = (t.durationInFrames - t.transitionOut.frames) / fps;
	const auto = episode.captions.autoEmphasis ? autoEmphasisMask(narr.words.map((w) => w.text)) : null;
	const out: number[] = [];
	let prevEmph = false;
	narr.words.forEach((w, i) => {
		const emph = !!w.emphasis || !!auto?.[i];
		// One punch per emphasised phrase: only its first word.
		if (emph && !prevEmph) {
			const at = offset + w.start;
			const last = out[out.length - 1];
			if (at >= inEnd && at + PUNCH.rise <= outStart && (last === undefined || at - last >= PUNCH.gap)) out.push(Math.round(at * 1000) / 1000);
		}
		prevEmph = emph;
	});
	return out;
}

/** Extra scale (≥ 0) of the punch envelope at time `t` (seconds from scene start). */
export function punchAmount(t: number, punches: number[], intensity: number): number {
	if (intensity <= 0) return 0;
	let k = 0;
	for (const p of punches) {
		const dt = t - p;
		if (dt < 0 || dt > PUNCH.rise + PUNCH.decay) continue;
		const v = dt < PUNCH.rise ? 1 - (1 - dt / PUNCH.rise) ** 3 : 0.5 + 0.5 * Math.cos((Math.PI * (dt - PUNCH.rise)) / PUNCH.decay);
		k = Math.max(k, v);
	}
	return PUNCH.amount * Math.min(1, intensity) * k;
}

const ts = (s: number, sep: ',' | '.') => {
	const ms = Math.max(0, Math.round(s * 1000));
	const h = Math.floor(ms / 3600000);
	const m = Math.floor((ms % 3600000) / 60000);
	const sec = Math.floor((ms % 60000) / 1000);
	const milli = ms % 1000;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}${sep}${String(milli).padStart(3, '0')}`;
};

export function toSrt(pages: CaptionPage[]): string {
	return pages
		.map((p, i) => `${i + 1}\n${ts(p.start, ',')} --> ${ts(p.end, ',')}\n${p.words.map((w) => w.text).join(' ')}\n`)
		.join('\n');
}

export function toVtt(pages: CaptionPage[]): string {
	return 'WEBVTT\n\n' + pages.map((p) => `${ts(p.start, '.')} --> ${ts(p.end, '.')}\n${p.words.map((w) => w.text).join(' ')}\n`).join('\n');
}
