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
		const words: Array<CaptionWord & {breakAfter?: boolean}> = [];
		for (const w of narr.words) {
			if (isWord(w.text)) words.push({text: w.text, start: base + w.start, end: base + w.end, emphasis: w.emphasis ?? null});
			else if (words.length) words[words.length - 1].breakAfter = true; // a standalone dash or ellipsis
		}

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
