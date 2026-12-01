/**
 * Narration markup.
 *   *phrase*    → gold emphasis in subtitles
 *   **phrase**  → crimson (alarm) emphasis
 * The markup is stripped before speech synthesis.
 */
import type {Emphasis} from './types';

export interface MarkupSpan {
	start: number;
	end: number;
	kind: Exclude<Emphasis, null>;
}

export interface ParsedMarkup {
	plain: string;
	spans: MarkupSpan[];
}

export function parseMarkup(input: string): ParsedMarkup {
	let plain = '';
	const spans: MarkupSpan[] = [];
	let i = 0;
	while (i < input.length) {
		if (input.startsWith('**', i)) {
			const close = input.indexOf('**', i + 2);
			if (close > i + 2) {
				const inner = input.slice(i + 2, close);
				spans.push({start: plain.length, end: plain.length + inner.length, kind: 'crimson'});
				plain += inner;
				i = close + 2;
				continue;
			}
		}
		if (input[i] === '*') {
			const close = input.indexOf('*', i + 1);
			if (close > i + 1 && input[close + 1] !== '*') {
				const inner = input.slice(i + 1, close);
				spans.push({start: plain.length, end: plain.length + inner.length, kind: 'gold'});
				plain += inner;
				i = close + 1;
				continue;
			}
		}
		plain += input[i];
		i++;
	}
	return {plain, spans};
}

/** Add spans for extra emphasis phrases (case-insensitive, whole-word). */
export function addPhraseSpans(plain: string, phrases: string[], spans: MarkupSpan[]): MarkupSpan[] {
	const out = [...spans];
	const lower = plain.toLowerCase();
	for (const phrase of phrases) {
		const p = phrase.toLowerCase().trim();
		if (!p) continue;
		let from = 0;
		while (true) {
			const idx = lower.indexOf(p, from);
			if (idx < 0) break;
			const before = idx === 0 ? ' ' : lower[idx - 1];
			const after = idx + p.length >= lower.length ? ' ' : lower[idx + p.length];
			if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) {
				out.push({start: idx, end: idx + p.length, kind: 'gold'});
			}
			from = idx + p.length;
		}
	}
	return out;
}

export function emphasisFor(charStart: number, charEnd: number, spans: MarkupSpan[]): Emphasis {
	let best: Emphasis = null;
	for (const s of spans) {
		if (charStart < s.end && charEnd > s.start) {
			if (s.kind === 'crimson') return 'crimson';
			best = 'gold';
		}
	}
	return best;
}

/** Split inline markup into segments for rendering kinetic text. */
export function markupSegments(input: string): Array<{text: string; kind: Emphasis}> {
	const {plain, spans} = parseMarkup(input);
	const sorted = [...spans].sort((a, b) => a.start - b.start);
	const segs: Array<{text: string; kind: Emphasis}> = [];
	let cursor = 0;
	for (const s of sorted) {
		if (s.start > cursor) segs.push({text: plain.slice(cursor, s.start), kind: null});
		segs.push({text: plain.slice(s.start, s.end), kind: s.kind});
		cursor = s.end;
	}
	if (cursor < plain.length) segs.push({text: plain.slice(cursor), kind: null});
	return segs;
}
