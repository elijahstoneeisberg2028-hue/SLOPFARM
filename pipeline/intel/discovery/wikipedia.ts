/**
 * Story Radar — Wikipedia discovery (MediaWiki Action API + Wikimedia pageviews REST API).
 *
 * Wikipedia is a DISCOVERY source only: it tells us which stories exist and how much public
 * interest they have. Its text is quoted as a summary to verify, never treated as research.
 */
import type {StoryCategory} from '../../../intel/schema';
import {log} from '../../log';
import {httpJson} from './http';

const API = 'https://en.wikipedia.org/w/api.php';
const REST = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user';

/** Finance-scandal categories tried by discovery (each is verified against the API first), with the story category they imply. */
export const WIKI_CATEGORIES: Array<{name: string; category: StoryCategory}> = [
	{name: 'Rogue traders', category: 'rogue-trader'},
	{name: 'Pyramid and Ponzi schemes', category: 'ponzi'},
	{name: 'Ponzi schemes', category: 'ponzi'},
	{name: 'Accounting scandals', category: 'accounting-fraud'},
	{name: 'Bank failures', category: 'bank-collapse'},
	{name: 'Stock market crashes', category: 'market-panic'},
	{name: 'Economic bubbles', category: 'bubble'},
	{name: 'Insider trading', category: 'insider-trading'},
	{name: 'Market manipulation', category: 'market-manipulation'},
	{name: 'Securities fraud', category: 'corporate-fraud'},
	{name: 'Financial scandals', category: 'financial-crime'},
	{name: 'Corporate scandals', category: 'corporate-deception'},
	{name: 'Embezzlement', category: 'financial-crime'},
];

const q = (params: Record<string, string | number>) => `${API}?${new URLSearchParams({format: 'json', formatversion: '2', ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))}).toString()}`;

/** Which of the given category names exist and are non-empty. Missing/empty ones are reported. */
export async function verifyCategories(names: string[]): Promise<{existing: Array<{name: string; pages: number; subcats: number}>; missing: string[]}> {
	const existing: Array<{name: string; pages: number; subcats: number}> = [];
	const missing: string[] = [];
	for (let i = 0; i < names.length; i += 40) {
		const batch = names.slice(i, i + 40);
		const data = await httpJson<{query?: {pages?: Array<{title: string; missing?: boolean; categoryinfo?: {pages: number; subcats: number; size: number}}>}}>(
			q({action: 'query', prop: 'categoryinfo', titles: batch.map((n) => `Category:${n}`).join('|')}),
		);
		const pages = data.query?.pages ?? [];
		for (const n of batch) {
			const p = pages.find((x) => x.title === `Category:${n}`);
			if (!p || p.missing || !p.categoryinfo || p.categoryinfo.size === 0) missing.push(n);
			else existing.push({name: n, pages: p.categoryinfo.pages, subcats: p.categoryinfo.subcats});
		}
	}
	return {existing, missing};
}

/** Article titles (namespace 0) in a category, recursing into up to `maxSubcats` sub-categories `depth` levels deep. */
export async function categoryMembers(name: string, opts: {depth?: number; maxSubcats?: number; limit?: number} = {}): Promise<string[]> {
	const depth = opts.depth ?? 1;
	const limit = opts.limit ?? 200;
	const data = await httpJson<{query?: {categorymembers?: Array<{ns: number; title: string}>}}>(q({action: 'query', list: 'categorymembers', cmtitle: `Category:${name}`, cmnamespace: '0|14', cmtype: 'page|subcat', cmlimit: Math.min(500, limit)}));
	const members = data.query?.categorymembers ?? [];
	const pages = members.filter((m) => m.ns === 0).map((m) => m.title);
	if (depth > 0) {
		const subs = members.filter((m) => m.ns === 14).slice(0, opts.maxSubcats ?? 3);
		for (const s of subs) {
			try {
				const more = await categoryMembers(s.title.replace(/^Category:/, ''), {depth: depth - 1, maxSubcats: opts.maxSubcats, limit});
				for (const t of more) if (!pages.includes(t)) pages.push(t);
			} catch (e) {
				log.warn(`wikipedia: sub-category ${s.title} skipped — ${(e as Error).message}`);
			}
		}
	}
	return pages.slice(0, limit);
}

/** Intro extract of one article. */
export interface WikiPage {
	title: string;
	pageid: number;
	extract: string;
	url: string;
	disambiguation: boolean;
	description?: string;
}

/** Plain-text intro extracts for up to 20 titles per request (redirects resolved). */
export async function pageExtracts(titles: string[]): Promise<WikiPage[]> {
	const out: WikiPage[] = [];
	for (let i = 0; i < titles.length; i += 20) {
		const batch = titles.slice(i, i + 20);
		const data = await httpJson<{query?: {pages?: Array<{pageid?: number; title: string; missing?: boolean; extract?: string; fullurl?: string; pageprops?: Record<string, string>; description?: string}>}}>(
			q({action: 'query', prop: 'extracts|info|pageprops|description', exintro: 1, explaintext: 1, exlimit: 20, inprop: 'url', ppprop: 'disambiguation', redirects: 1, titles: batch.join('|')}),
		);
		for (const p of data.query?.pages ?? []) {
			if (p.missing || !p.pageid) continue;
			out.push({
				title: p.title,
				pageid: p.pageid,
				extract: (p.extract ?? '').trim(),
				url: p.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
				disambiguation: !!p.pageprops && 'disambiguation' in p.pageprops,
				description: p.description,
			});
		}
	}
	return out;
}

/** The last `months` complete calendar months before `now`, as REST timestamps (YYYYMMDD00). */
export function pageviewWindow(now: Date, months = 12): {start: string; end: string} {
	const endMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)); // last day of previous month
	const startMonth = new Date(Date.UTC(endMonth.getUTCFullYear(), endMonth.getUTCMonth() - (months - 1), 1));
	const f = (d: Date) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}00`;
	return {start: f(startMonth), end: f(endMonth)};
}

/** Average monthly user page views of an article over the last 12 complete months (null when unavailable). */
export async function pageviews(title: string, now: Date = new Date()): Promise<{monthlyAvg: number; months: number; article: string; at: string} | null> {
	const {start, end} = pageviewWindow(now);
	const article = encodeURIComponent(title.replace(/ /g, '_'));
	const data = await httpJson<{items?: Array<{views: number}>}>(`${REST}/${article}/monthly/${start}/${end}`);
	const items = data.items ?? [];
	if (!items.length) return null;
	const avg = items.reduce((s, it) => s + it.views, 0) / items.length;
	return {monthlyAvg: Math.round(avg), months: items.length, article: title, at: now.toISOString()};
}
