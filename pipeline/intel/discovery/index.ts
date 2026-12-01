/**
 * Story Radar — discovery orchestration (no persistence; pipeline/intel/radar.ts saves).
 *
 * Generator sources create candidates: `wikipedia`, `sec`.
 * Signal sources measure existing/new candidates: `newspapers` (alias `chronicling-america`),
 * `wikipedia` page views, `youtube` (saturation; only with an API key).
 */
import type {StoryCandidate, StoryCandidateInput} from '../../../intel/schema';
import {log} from '../../log';
import {slugify} from '../../../intel/text';
import {candidateFromSec, candidateFromWikipedia, cleanTitle, dedupeCandidates, producedMatch, rejectWikiPage} from './build';
import {mapLimit} from './http';
import {newspaperHits, newspaperPhrase} from './newspapers';
import {secReleases, secUserAgent} from './sec';
import {WIKI_CATEGORIES, categoryMembers, pageExtracts, pageviews, verifyCategories} from './wikipedia';
import {measureSaturation, youtubeKeyStatus} from './youtube';

export const DISCOVERY_SOURCES = ['wikipedia', 'newspapers', 'sec', 'youtube'] as const;
export type DiscoverySource = (typeof DISCOVERY_SOURCES)[number];

/** Normalise user-supplied source names (aliases, case); unknown names are returned separately. */
export function parseSources(list: string[]): {sources: DiscoverySource[]; unknown: string[]} {
	const alias: Record<string, DiscoverySource> = {wikipedia: 'wikipedia', wiki: 'wikipedia', newspapers: 'newspapers', 'chronicling-america': 'newspapers', loc: 'newspapers', sec: 'sec', youtube: 'youtube', saturation: 'youtube'};
	const sources: DiscoverySource[] = [];
	const unknown: string[] = [];
	for (const raw of list.flatMap((s) => s.split(',')).map((s) => s.trim().toLowerCase()).filter(Boolean)) {
		const s = alias[raw];
		if (!s) unknown.push(raw);
		else if (!sources.includes(s)) sources.push(s);
	}
	return {sources, unknown};
}

/** Progress callback payload. */
export type DiscoveryProgress = {phase: string; done?: number; total?: number; progress?: number; message?: string};

/** Inputs for generateCandidates. */
export interface GenerateOptions {
	sources: DiscoverySource[];
	limit: number;
	/** Wikipedia category names to use (default: every verified one in WIKI_CATEGORIES). */
	categories?: string[];
	existing: Array<Pick<StoryCandidate, 'id' | 'subject' | 'discovery'>>;
	episodes: Array<{id: string; title?: string; subject?: string}>;
	now?: Date;
	onProgress?: (p: DiscoveryProgress) => void;
}

/**
 * Create new candidate inputs from the generator sources (no signals measured yet,
 * no assessments). Duplicates, existing candidates and produced subjects are skipped.
 */
export async function generateCandidates(o: GenerateOptions): Promise<{fresh: StoryCandidateInput[]; skipped: string[]; errors: string[]}> {
	const at = (o.now ?? new Date()).toISOString();
	const fresh: StoryCandidateInput[] = [];
	const skipped: string[] = [];
	const errors: string[] = [];
	const existingIds = new Set(o.existing.map((e) => e.id));
	const existingRefs = new Set(o.existing.map((e) => e.discovery?.ref).filter(Boolean) as string[]);

	if (o.sources.includes('wikipedia')) {
		try {
			const wanted = o.categories?.length ? WIKI_CATEGORIES.filter((c) => o.categories!.some((n) => n.toLowerCase() === c.name.toLowerCase())) : WIKI_CATEGORIES;
			const unknownCats = (o.categories ?? []).filter((n) => !WIKI_CATEGORIES.some((c) => c.name.toLowerCase() === n.toLowerCase()));
			if (unknownCats.length) errors.push(`wikipedia: unknown categories ${unknownCats.join(', ')} (known: ${WIKI_CATEGORIES.map((c) => c.name).join(', ')})`);
			o.onProgress?.({phase: 'wikipedia: verifying categories'});
			const {existing: ok, missing} = await verifyCategories(wanted.map((c) => c.name));
			if (missing.length) log.warn(`wikipedia: categories not found or empty, skipped: ${missing.join(', ')}`);
			const cats = wanted.filter((c) => ok.some((e) => e.name === c.name));
			// Members per category, then a round-robin pool so every category is represented.
			const lists: Array<{cat: (typeof cats)[number]; titles: string[]}> = [];
			for (const [i, cat] of cats.entries()) {
				o.onProgress?.({phase: `wikipedia: ${cat.name}`, done: i, total: cats.length, progress: (i / Math.max(1, cats.length)) * 0.3});
				try {
					lists.push({cat, titles: await categoryMembers(cat.name, {depth: 1, maxSubcats: 2, limit: 80})});
				} catch (e) {
					errors.push(`wikipedia: ${cat.name} — ${(e as Error).message}`);
				}
			}
			const poolCap = Math.min(240, Math.max(o.limit * 4, 60)); // many intros are rejected (concepts, off-topic), so read a generous pool
			const pool: Array<{title: string; cat: (typeof cats)[number]}> = [];
			const seen = new Set<string>();
			for (let round = 0; pool.length < poolCap && lists.some((l) => l.titles.length > round); round++) {
				for (const l of lists) {
					const t = l.titles[round];
					if (!t || seen.has(t) || existingIds.has(slugify(cleanTitle(t), 48))) continue; // already a candidate: keep the pool for new titles
					seen.add(t);
					pool.push({title: t, cat: l.cat});
					if (pool.length >= poolCap) break;
				}
			}
			o.onProgress?.({phase: `wikipedia: reading ${pool.length} article intros`, progress: 0.35});
			const pages = await pageExtracts(pool.map((p) => p.title));
			const byTitle = new Map(pages.map((p) => [p.title, p]));
			const built: StoryCandidateInput[] = [];
			const catNames = WIKI_CATEGORIES.map((c) => c.name);
			for (const item of pool) {
				const page = byTitle.get(item.title) ?? pages.find((p) => p.title.toLowerCase() === item.title.toLowerCase());
				if (!page) continue;
				const why = rejectWikiPage(page, catNames);
				if (why) continue;
				const c = candidateFromWikipedia(page, {category: item.cat.category, categoryName: item.cat.name, at});
				if (existingIds.has(c.id) || existingRefs.has(c.discovery.ref!)) continue;
				const prod = producedMatch(c.subject, o.episodes);
				if (prod) {
					skipped.push(`${c.id} (already produced as episode ${prod})`);
					continue;
				}
				built.push(c);
			}
			const {kept, dropped} = dedupeCandidates(built, o.existing);
			for (const d of dropped) skipped.push(`${d.item.id} (duplicate of ${d.duplicateOf})`);
			// Round-robin by category so one large category does not crowd out the rest.
			const byCat = new Map<string, StoryCandidateInput[]>();
			for (const c of kept) {
				const k = c.discovery.query ?? '';
				byCat.set(k, [...(byCat.get(k) ?? []), c]);
			}
			const queues = [...byCat.values()];
			while (fresh.length < o.limit && queues.some((q) => q.length)) {
				for (const q of queues) {
					const c = q.shift();
					if (c && fresh.length < o.limit) fresh.push(c);
				}
			}
		} catch (e) {
			errors.push(`wikipedia: ${(e as Error).message}`);
		}
	}

	if (o.sources.includes('sec')) {
		const {ua, reason} = secUserAgent();
		if (!ua) {
			log.warn(reason);
			errors.push(`sec: not run — ${reason}`);
		} else {
			try {
				o.onProgress?.({phase: 'sec: litigation releases'});
				const rel = await secReleases(Math.max(5, o.limit));
				const built = rel.map((r) => candidateFromSec(r, at)).filter((c) => !existingIds.has(c.id) && !existingRefs.has(c.discovery.ref!));
				const {kept, dropped} = dedupeCandidates(built, [...o.existing, ...fresh]);
				for (const d of dropped) skipped.push(`${d.item.id} (duplicate of ${d.duplicateOf})`);
				for (const c of kept) if (fresh.length < o.limit + Math.max(5, o.limit)) fresh.push(c);
			} catch (e) {
				errors.push(`sec: ${(e as Error).message}`);
			}
		}
	}
	return {fresh, skipped, errors};
}

/** Signals measured for one candidate; `errors` lists what could not be measured. */
export interface SignalUpdate {
	signals: Partial<StoryCandidate['signals']>;
	errors: string[];
}

/** Wikipedia article title of a candidate (from its discovery URL or a Wikipedia source), if any. */
export function wikiArticleOf(c: Pick<StoryCandidate, 'discovery' | 'sources'>): string | null {
	const url = c.discovery.source === 'wikipedia' ? c.discovery.url : c.sources.find((s) => /wikipedia\.org\/wiki\//.test(s.url ?? ''))?.url;
	const m = url?.match(/wikipedia\.org\/wiki\/([^?#]+)/);
	return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null;
}

/** Measure the requested signals for many candidates (newspaper queries run up to 4 at a time; starts stay ≤ 1/s). */
export async function measureSignals(
	cands: Array<Pick<StoryCandidate, 'id' | 'subject' | 'discovery' | 'sources'>>,
	sources: DiscoverySource[],
	opts: {now?: Date; onProgress?: (p: DiscoveryProgress) => void} = {},
): Promise<Map<string, SignalUpdate>> {
	const now = opts.now ?? new Date();
	const out = new Map<string, SignalUpdate>(cands.map((c) => [c.id, {signals: {}, errors: []}]));
	const total = cands.length;
	if (sources.includes('wikipedia')) {
		let done = 0;
		for (const c of cands) {
			const art = wikiArticleOf(c);
			if (art) {
				try {
					const pv = await pageviews(art, now);
					if (pv) out.get(c.id)!.signals.wikipediaPageviews = pv;
				} catch (e) {
					out.get(c.id)!.errors.push(`pageviews: ${(e as Error).message}`);
				}
			}
			opts.onProgress?.({phase: 'wikipedia page views', done: ++done, total, progress: 0.4 + 0.2 * (done / Math.max(1, total))});
		}
	}
	if (sources.includes('newspapers')) {
		let done = 0;
		await mapLimit(cands, 4, async (c) => {
			try {
				out.get(c.id)!.signals.newspaperHits = await newspaperHits(newspaperPhrase(c.subject), now.toISOString());
			} catch (e) {
				out.get(c.id)!.errors.push(`newspapers: ${(e as Error).message}`);
			}
			opts.onProgress?.({phase: 'newspaper archive hits', done: ++done, total, progress: 0.6 + 0.3 * (done / Math.max(1, total))});
		});
	}
	if (sources.includes('youtube')) {
		const {env, present} = youtubeKeyStatus();
		if (!present) log.warn(`youtube: ${env} is not set — saturation stays unknown (never estimated).`);
		for (const c of cands) {
			if (!present) {
				out.get(c.id)!.signals.saturation = {status: 'unknown', notes: `Not measured — set ${env} to measure saturation.`};
				continue;
			}
			try {
				out.get(c.id)!.signals.saturation = await measureSaturation(c.subject, now);
			} catch (e) {
				out.get(c.id)!.errors.push(`youtube: ${(e as Error).message}`);
			}
		}
	}
	return out;
}
