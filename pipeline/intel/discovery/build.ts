/**
 * Story Radar — turning discovery hits into StoryCandidate inputs.
 *
 * Only what the source states is copied: title, quoted summary, the event year found in it and
 * the largest money figure it states (nominal, flagged "verify"). Judgement fields
 * (centralConflict, coreTwist, potentialHook, potentialEnding) stay empty for an editor or AI.
 */
import type {CandidateSource, StoryCandidate, StoryCandidateInput, StoryCategory} from '../../../intel/schema';
import {VISUAL_HINTS, eventYear, headlineFigure} from '../../../intel/opportunity';
import {nowIso, slugify, splitSentences} from '../../../intel/text';
import type {SecRelease} from './sec';
import type {WikiPage} from './wikipedia';

/* ---------------------------------------------------------------- subject normalisation */

const GENERIC = new Set([
	'the', 'of', 'and', 'a', 'an', 'in', 'on', 'for', 'to', 'by', 'with', 'at',
	'bank', 'banks', 'banking', 'company', 'companies', 'corporation', 'corp', 'inc', 'ltd', 'plc', 'llc', 'group', 'holdings', 'brothers', 'co', 'sa', 'ag',
	'scandal', 'affair', 'collapse', 'crash', 'fraud', 'scheme', 'panic', 'bubble', 'crisis', 'case', 'failure', 'bankruptcy', 'trading', 'investment', 'investments', 'securities', 'financial', 'stock', 'market', 'of', 'story', 'controversy',
]);

const token = (w: string) => {
	const t = w.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]s$/, '').replace(/[^a-z0-9]/g, '');
	if (GENERIC.has(t)) return '';
	return t.length > 4 && t.endsWith('s') && !/(ss|is|us)$/.test(t) ? t.slice(0, -1) : t;
};

const yearsIn = (s: string) => new Set((s.match(/\b(1[6-9]\d\d|20\d\d)\b/g) ?? []).map(Number));

/** Distinctive tokens of a subject (generic words, punctuation and parentheticals removed). */
export function subjectTokens(s: string): string[] {
	const out: string[] = [];
	for (const w of (s ?? '').replace(/\(.*?\)/g, ' ').split(/[\s\-–—/,:;.]+/)) {
		const t = token(w);
		if (t && !GENERIC.has(t) && !/^\d+$/.test(t) && !out.includes(t)) out.push(t);
	}
	return out;
}

/** Normalised subject key used for deduplication. */
export const normaliseSubject = (s: string): string => subjectTokens(s).sort().join(' ');

/**
 * True when two subjects name the same story: one distinctive-token set contains the other
 * ("Enron scandal" ≡ "Enron", "Madoff investment scandal" ≡ "Bernie Madoff"). Subjects that
 * state different years are different stories; a single short token ("AI") must match exactly.
 */
export function sameSubject(a: string, b: string): boolean {
	const x = subjectTokens(a);
	const y = subjectTokens(b);
	if (!x.length || !y.length) return false;
	const ya = yearsIn(a);
	const yb = yearsIn(b);
	if (ya.size && yb.size && ![...ya].some((v) => yb.has(v))) return false;
	const [small, big] = x.length <= y.length ? [x, y] : [y, x];
	if (small.length === 1 && small[0].length < 4) return big.length === 1 && big[0] === small[0];
	return small.every((t) => big.includes(t));
}

/** Episode already produced (or in production) whose subject matches, if any. */
export function producedMatch(subject: string, episodes: Array<{id: string; title?: string; subject?: string}>): string | null {
	const s = subjectTokens(subject);
	if (!s.length) return null;
	for (const e of episodes) {
		const pool = subjectTokens(`${e.subject ?? ''} ${e.title ?? ''} ${e.id.replace(/-/g, ' ')}`);
		if (s.every((t) => pool.includes(t))) return e.id;
	}
	return null;
}

/** Remove duplicates (same normalised subject or nested token sets), keeping the first occurrence. */
export function dedupeCandidates<T extends {subject: string}>(items: T[], existing: Array<{subject: string}> = []): {kept: T[]; dropped: Array<{item: T; duplicateOf: string}>} {
	const kept: T[] = [];
	const dropped: Array<{item: T; duplicateOf: string}> = [];
	const key = (s: string) => normaliseSubject(s) || s.trim().toLowerCase();
	for (const it of items) {
		const dup = [...existing, ...kept].find((k) => key(k.subject) === key(it.subject) || sameSubject(k.subject, it.subject));
		if (dup) dropped.push({item: it, duplicateOf: dup.subject});
		else kept.push(it);
	}
	return {kept, dropped};
}

/* ---------------------------------------------------------------- classification */

const CATEGORY_RULES: Array<[RegExp, StoryCategory]> = [
	[/rogue trader|unauthori[sz]ed trad/i, 'rogue-trader'],
	[/ponzi|pyramid scheme/i, 'ponzi'],
	[/insider trading|insider dealing/i, 'insider-trading'],
	[/accounting (fraud|scandal|irregularit)|false accounting|overstat(ed|ing) (its |the )?(earnings|revenue|profits|assets)|cooked the books/i, 'accounting-fraud'],
	[/market manipulation|manipulat(ed|ing) the (market|price)|pump and dump|corner(ed)? the market|short squeeze/i, 'market-manipulation'],
	[/\bbubble\b|\bmania\b/i, 'bubble'],
	[/bank run|run on the bank|bank (failure|collapse)|(collapse|failure) of the bank|failed bank/i, 'bank-collapse'],
	[/stock market crash|crash of \d{4}|black (monday|tuesday|thursday|friday)|\bpanic of\b/i, 'market-panic'],
	[/embezzl/i, 'financial-crime'],
	[/securities fraud|wire fraud|investment fraud/i, 'corporate-fraud'],
	[/bankrupt/i, 'bankruptcy'],
	[/financial crisis|economic crisis|depression|recession/i, 'economic-crisis'],
];

/** Primary category (title rules first, then text rules, then the source category) and secondary ones. */
export function inferCategory(title: string, text: string, fallback: StoryCategory): {category: StoryCategory; secondary: StoryCategory[]} {
	const inTitle = CATEGORY_RULES.filter(([re]) => re.test(title)).map(([, c]) => c);
	const inText = CATEGORY_RULES.filter(([re]) => re.test(text)).map(([, c]) => c);
	const category = inTitle[0] ?? (inText.includes(fallback) ? fallback : inText[0]) ?? fallback;
	const secondary = [...new Set([...inTitle, ...inText, fallback])].filter((c) => c !== category).slice(0, 3);
	return {category, secondary};
}

/* ---------------------------------------------------------------- wikipedia pages */

const NOT_A_STORY = /^(list|lists|timeline|outline|index|glossary) of\b/i;
const INDEFINITE = /^(an?)\s+[\w\s-]{1,40}\b(is|are)\s+(a|an|the)\b/i;
const PERSON_ROLE = /\b(is|was) an? [\w\s-]{0,60}\b(attorney|lawyer|prosecutor|judge|regulator|journalist|politician|economist|academic|professor|author|investigator)\b/i;
const WRONGDOER = /\b(convicted|pleaded guilty|sentenced|fraudster|trader|banker|financier|swindler|embezzl|con artist)/i;

/** Finance vocabulary; a page must use at least two distinct terms to count as a finance story. */
export const FINANCE_TERMS = [
	'bank', 'fraud', 'investor', 'stock', 'shares', 'shareholder', 'ponzi', 'pyramid scheme', 'embezzl', 'trader', 'trading', 'securities', 'accounting',
	'financial', 'loan', 'debt', 'bankrupt', 'insider', 'hedge fund', 'pension', 'deposit', 'money laundering', 'bribe', 'audit', 'market', 'investment',
	'speculat', 'bubble', 'crash', 'currency', 'bond', 'scheme', 'funds',
];

/** Distinct FINANCE_TERMS found in a text. */
export function financeTerms(text: string): string[] {
	const t = text.toLowerCase();
	return FINANCE_TERMS.filter((k) => new RegExp(`\\b${k}`).test(t));
}
const DEFINITION = /^(an?|the)?\s*[\w\s-]{0,40}\b(is|are|was) (a|an|the) (form|type|kind|term|practice|method|category|class|situation|phenomenon|process|illegal|fraudulent operation|financial crime|economic)\b/i;

/** Why a Wikipedia page is not usable as a story candidate (null = usable). */
export function rejectWikiPage(p: WikiPage, categoryNames: string[] = []): string | null {
	if (p.disambiguation) return 'disambiguation page';
	if (NOT_A_STORY.test(p.title)) return 'list/timeline page';
	if (/\bAct,? (1[6-9]|20)\d\d$|\s(v|vs)\.?\s/.test(p.title)) return 'legislation or court-case article';
	if (categoryNames.some((c) => c.toLowerCase().replace(/s$/, '') === p.title.toLowerCase().replace(/s$/, ''))) return 'concept page (same as category)';
	if (p.extract.length < 200) return 'intro too short';
	const first = (splitSentences(p.extract)[0] ?? '').replace(/\s*\([^)]*\)/g, '');
	const named = /\d/.test(p.title) || (p.title.match(/\b[A-Z][\w'’.-]*/g) ?? []).length >= 2; // "1040 Sunshine Project", "Charles Ponzi" vs "Agflation", "Ponzi scheme"
	if ((INDEFINITE.test(first) || (DEFINITION.test(first) && !named && !/^the\s/i.test(first))) && !/\b(1[6-9]\d\d|20\d\d)\b/.test(first)) return 'general concept article';
	if (PERSON_ROLE.test(first) && !WRONGDOER.test(first)) return 'person not central to a finance story (official or commentator)';
	if (financeTerms(p.extract).length < 2) return 'not a finance story (fewer than two finance terms)';
	if (!/\b(1[6-9]\d\d|20\d\d)\b/.test(p.extract)) return 'no date in the intro';
	return null;
}

/** Article title without a trailing disambiguator ("Enron (company)" → "Enron"). */
export const cleanTitle = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, '').trim();

/** Quote the first sentences of an extract (≤ maxChars) with its attribution. */
export function quoteSummary(text: string, attribution: string, maxChars = 700): string {
	let out = '';
	for (const s of splitSentences(text.replace(/\s+/g, ' ').trim())) {
		if (out && (out + ' ' + s).length > maxChars) break;
		out = out ? `${out} ${s}` : s;
		if (out.length > maxChars * 0.6) break;
	}
	if (!out) out = text.slice(0, maxChars);
	return `“${out}” — ${attribution}`;
}

const magnitudeFrom = (text: string, note: string): StoryCandidate['magnitude'] | undefined => {
	const h = headlineFigure(text);
	if (!h) return undefined;
	const adj = h.adjusted ? `; the source restates it as ${h.adjusted.display} in ${h.adjusted.adjustedTo} terms` : '';
	return {amount: h.nominal.amount, currency: h.nominal.currency, display: h.nominal.display, basis: 'nominal', note: `${note}${adj}`};
};

/** Build a candidate from a Wikipedia article intro. Wikipedia is recorded as a 'reference' (discovery) source. */
export function candidateFromWikipedia(p: WikiPage, ctx: {category: StoryCategory; categoryName: string; at?: string}): StoryCandidateInput {
	const at = ctx.at ?? nowIso();
	const title = cleanTitle(p.title);
	const {category, secondary} = inferCategory(p.title, p.extract, ctx.category);
	const titleYear = p.title.match(/\b(1[6-9]\d\d|20\d\d)\b/)?.[1]; // "2008 financial crisis": the title names the event year
	const year = titleYear ? Number(titleYear) : eventYear(p.extract);
	const source: CandidateSource = {
		title: `Wikipedia: ${p.title}`,
		url: p.url,
		publisher: 'Wikipedia',
		type: 'reference',
		reliability: 'medium',
		note: 'Discovery source only — the summary is quoted from the article intro; verify every fact in primary sources before use.',
	};
	return {
		id: slugify(title, 48),
		title,
		subject: title,
		...(year ? {year, date: String(year)} : {}),
		category,
		secondaryCategories: secondary,
		summary: quoteSummary(p.extract, `Wikipedia, “${p.title}” (intro, quoted for discovery; unverified)`),
		magnitude: magnitudeFrom(p.extract, 'from Wikipedia summary — verify'),
		sources: [source],
		visualMaterial: [...(VISUAL_HINTS[category] ?? VISUAL_HINTS.default)],
		discovery: {source: 'wikipedia', ref: `enwiki:${p.pageid}`, url: p.url, query: `Category:${ctx.categoryName}`, at},
		signals: {saturation: {status: 'unknown'}},
		assessments: {},
		status: 'candidate',
		tags: ['wikipedia', `wiki-category:${ctx.categoryName}`],
		createdAt: at,
		updatedAt: at,
	};
}

/** Build a candidate from an SEC litigation release (allegations unless the release states otherwise). */
export function candidateFromSec(r: SecRelease, at: string = nowIso()): StoryCandidateInput {
	const title = r.title.replace(/\s+/g, ' ').trim();
	const {category, secondary} = inferCategory(title, r.description, 'financial-crime');
	const year = r.date ? new Date(r.date).getUTCFullYear() : undefined;
	return {
		id: slugify(`sec-${title}`, 48),
		title,
		subject: title,
		...(year && Number.isFinite(year) ? {year, date: r.date} : {}),
		category,
		secondaryCategories: secondary,
		summary: quoteSummary(r.description || title, 'SEC litigation release (civil action / charges — allegations unless a judgment or settlement is stated)'),
		magnitude: magnitudeFrom(r.description, 'from SEC release summary — verify; amounts in complaints are alleged'),
		sources: [{title, url: r.link, publisher: 'U.S. Securities and Exchange Commission', type: 'regulator', reliability: 'high', note: 'Litigation release: describes allegations unless it reports a judgment or settlement.'}],
		visualMaterial: [...(VISUAL_HINTS[category] ?? VISUAL_HINTS.default)],
		discovery: {source: 'sec', ref: r.link, url: r.link, query: 'SEC litigation releases RSS', at},
		signals: {saturation: {status: 'unknown'}},
		assessments: {},
		status: 'candidate',
		tags: ['sec', 'allegation'],
		createdAt: at,
		updatedAt: at,
	};
}
