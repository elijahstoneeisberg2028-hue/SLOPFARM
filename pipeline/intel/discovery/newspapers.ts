/**
 * Story Radar — historic newspaper coverage from the Library of Congress
 * "Chronicling America" collection (digitised US newspapers, roughly 1756–1963).
 *
 * Endpoint: https://www.loc.gov/collections/chronicling-america/?q=<phrase>&fo=json
 * (the legacy chroniclingamerica.loc.gov search API was retired; loc.gov now serves the
 * collection). We read `pagination.of` = number of matching newspaper pages for the exact phrase.
 * The loc.gov collection search is slow (often 30–40 s per query), so timeouts are generous.
 * Coverage ends in 1963: modern stories legitimately measure 0.
 */
import {nowIso} from '../../../intel/text';
import {httpJson} from './http';

/** Archive name recorded with every measurement. */
export const NEWSPAPER_ARCHIVE = 'Library of Congress — Chronicling America (loc.gov)';

/** Search URL for an exact-phrase query (one result per page; only the count is used). */
export const newspaperSearchUrl = (phrase: string) => `https://www.loc.gov/collections/chronicling-america/?${new URLSearchParams({q: `"${phrase}"`, fo: 'json', c: '1', at: 'pagination'}).toString()}`;

/** Number of digitised newspaper pages matching the exact phrase. */
export async function newspaperHits(phrase: string, now = nowIso()): Promise<{count: number; query: string; archive: string; at: string}> {
	const data = await httpJson<{pagination?: {of?: number; total?: number}}>(newspaperSearchUrl(phrase), {timeoutMs: 90000});
	const count = Number(data.pagination?.of ?? 0);
	return {count: Number.isFinite(count) ? Math.round(count) : 0, query: `"${phrase}"`, archive: NEWSPAPER_ARCHIVE, at: now};
}

/** Best phrase to search for a subject: drop parentheticals and trailing generic words. */
export function newspaperPhrase(subject: string): string {
	return subject
		.replace(/\s*\(.*?\)\s*/g, ' ')
		.replace(/\b(scandal|affair|collapse|crash|fraud|case|bubble|panic|crisis|scheme)\b\s*$/i, '')
		.replace(/^(the\s+)?((1[6-9]|20)\d\d(–\d{2,4})?\s+)?/i, '')
		.trim();
}
