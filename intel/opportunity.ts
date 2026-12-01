/**
 * Story Radar — opportunity scoring model (isomorphic: CLI, dashboard server and client).
 *
 * The opportunity score is DECISION SUPPORT for choosing which story to research next.
 * It is not a prediction of views or virality: it summarises transparent, inspectable
 * judgements (auto heuristics, AI suggestions or editor scores) per criterion.
 *
 * Model:
 *  - Each of the 12 criteria is assessed 0..5 (5 = strongest opportunity; for saturation
 *    5 = least saturated). Assessments carry their source (auto | ai | editor | imported),
 *    a confidence and evidence lines.
 *  - overall = weighted mean of the ASSESSED criteria, scaled to 0..100. Unassessed criteria
 *    are not guessed: they lower `coverage` (assessed share of the total weight) and the
 *    confidence instead of the score.
 *  - Editor and AI assessments always take precedence over auto heuristics
 *    (see mergeAssessments); auto never overwrites them.
 *  - Saturation is only ever assessed from a measured signal (signals.saturation.status
 *    'measured'); without one it stays unassessed.
 */
import {
	OpportunityCriterion,
	type CandidateSource,
	type Confidence,
	type CriterionAssessment,
	type OpportunityScore,
	type Provenance,
	type StoryCandidate,
	type StoryCategory,
} from './schema';
import {MARKERS, fleschReadingEase, hasMarker, nowIso, splitSentences, stripMarkup} from './text';

/** All criteria in display order. */
export const CRITERIA: OpportunityCriterion[] = [...OpportunityCriterion.options];

/**
 * Default criterion weights (relative; they need not sum to anything).
 *
 * Rationale — weights favour what decides whether a Short is watched to the end, and keep
 * money from dominating:
 *  - hook 1.4: the first second decides the swipe; a story without a one-line hook is hard to open.
 *  - curiosity 1.3: an open question ("how did nobody notice?") carries the middle of a Short.
 *  - twist 1.2 / sourceQuality 1.2: a reveal pays off the loop; documentation is what lets us
 *    tell the story at all without inventing anything (integrity rule).
 *  - stakes 1.1 / simplicity 1.1: who loses what, explainable in ~45 seconds.
 *  - emotion 1.0: human feeling (fear, greed, shame) is the default baseline.
 *  - visual 0.9 / uniqueness 0.9: archival material and novelty help, but can be designed around.
 *  - relevance 0.8: a modern echo is a bonus, not a requirement for history.
 *  - magnitude 0.6: deliberately low — a big number is NOT a story; it should never dominate.
 *  - saturation 0.6: low because it is only counted when measured (approximate search counts).
 */
export const DEFAULT_WEIGHTS: Record<OpportunityCriterion, number> = {
	hook: 1.4,
	stakes: 1.1,
	curiosity: 1.3,
	simplicity: 1.1,
	twist: 1.2,
	visual: 0.9,
	emotion: 1.0,
	magnitude: 0.6,
	uniqueness: 0.9,
	sourceQuality: 1.2,
	relevance: 0.8,
	saturation: 0.6,
};

/** Human labels and one-line definitions per criterion (UI + CLI). */
export const CRITERION_INFO: Record<OpportunityCriterion, {label: string; question: string}> = {
	hook: {label: 'Hook', question: 'Can the story open with one irresistible, factual line?'},
	stakes: {label: 'Stakes', question: 'Who stood to lose what — savings, jobs, freedom, an institution?'},
	curiosity: {label: 'Curiosity', question: 'Is there an open question that pulls the viewer through?'},
	simplicity: {label: 'Simplicity', question: 'Can it be explained clearly in under a minute?'},
	twist: {label: 'Twist', question: 'Is there a reveal or reversal that pays off the loop?'},
	visual: {label: 'Visual', question: 'Is there archival / documentary material to show?'},
	emotion: {label: 'Emotion', question: 'Does it carry human feeling: greed, fear, shame, betrayal?'},
	magnitude: {label: 'Magnitude', question: 'How large is the documented money involved (nominal)?'},
	uniqueness: {label: 'Uniqueness', question: 'Is it unusual — a first, a record, an odd mechanism?'},
	sourceQuality: {label: 'Source quality', question: 'How well documented is it (primary, court, regulator, press)?'},
	relevance: {label: 'Relevance', question: 'Does it echo something people care about today?'},
	saturation: {label: 'Saturation', question: 'How few Shorts already cover it (measured only; 5 = least covered)?'},
};

const CONF_VALUE: Record<Confidence, number> = {low: 0.25, medium: 0.6, high: 1};
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Effective weights: defaults overridden by `weights` (unknown keys ignored, negatives clamped to 0). */
export function resolveWeights(weights?: Record<string, number> | null): Record<OpportunityCriterion, number> {
	const out = {...DEFAULT_WEIGHTS};
	for (const c of CRITERIA) {
		const w = weights?.[c];
		if (typeof w === 'number' && Number.isFinite(w)) out[c] = Math.max(0, w);
	}
	return out;
}

/* ================================================================ text extraction */

/** One money figure found in a text. Amount is nominal in `currency` (never converted). */
export interface MoneyFigure {
	amount: number;
	currency: string;
	display: string;
	raw: string;
	/** Set when the text gives this figure as an inflation-adjusted equivalent ("(equivalent to $243 million in 2025)"). */
	adjustedTo?: number;
}

/** Year of an inflation-adjusted restatement right after a figure ("… in 2025)"), else undefined. */
const adjustedYear = (text: string, index: number, length: number): number | undefined => {
	const before = text.slice(Math.max(0, index - 40), index);
	const after = text.slice(index + length, index + length + 30);
	if (!/\((?:equivalent to|approximately|approx\.|about|roughly|around|c\.)?\s*$/i.test(before)) return undefined;
	const m = after.match(/^\s*(?:in\s+)?(\d{4})(?:\s+(?:US\s+)?dollars|\s+pounds)?\s*[),;]/i);
	return m ? Number(m[1]) : undefined;
};

const CURRENCY_SYMBOLS: Array<[RegExp, string]> = [
	[/^(US\$|\$US|USD|\$)$/i, 'USD'],
	[/^(£|GBP)$/i, 'GBP'],
	[/^(€|EUR)$/i, 'EUR'],
	[/^(¥|JPY|yen)$/i, 'JPY'],
	[/^(A\$|AUD)$/i, 'AUD'],
	[/^(C\$|CAD)$/i, 'CAD'],
	[/^(CHF|Fr\.)$/i, 'CHF'],
];
const CURRENCY_WORDS: Array<[RegExp, string]> = [
	[/^(us )?dollars?$/i, 'USD'],
	[/^pounds?( sterling)?$/i, 'GBP'],
	[/^euros?$/i, 'EUR'],
	[/^yen$/i, 'JPY'],
	[/^(swiss )?francs?$/i, 'CHF'],
];
const SCALE: Record<string, number> = {thousand: 1e3, k: 1e3, million: 1e6, m: 1e6, mn: 1e6, mln: 1e6, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12, tn: 1e12};

const currencyOf = (s: string, table: Array<[RegExp, string]>) => table.find(([re]) => re.test(s.trim()))?.[1];

/**
 * Money figures stated in a text ("$65 billion", "£827 million", "US$7.2bn", "50 million dollars").
 * Only explicit figures with a currency are returned; nothing is inferred or converted.
 */
export function extractMoneyFigures(text: string): MoneyFigure[] {
	const t = stripMarkup(text ?? '').replace(/ /g, ' ');
	const out: MoneyFigure[] = [];
	const pre = /(US\$|\$US|A\$|C\$|USD|GBP|EUR|JPY|CHF|\$|£|€|¥)\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?:\s?(thousand|million|billion|trillion|mn|mln|bn|tn|m|b|k)\b)?/gi;
	for (const m of t.matchAll(pre)) {
		const cur = currencyOf(m[1], CURRENCY_SYMBOLS);
		const num = Number(m[2].replace(/,/g, ''));
		if (!cur || !Number.isFinite(num)) continue;
		const amount = num * (m[3] ? SCALE[m[3].toLowerCase()] ?? 1 : 1);
		const adj = adjustedYear(t, m.index ?? 0, m[0].length);
		out.push({amount, currency: cur, display: m[0].trim(), raw: m[0], ...(adj ? {adjustedTo: adj} : {})});
	}
	const post = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(thousand|million|billion|trillion)?\s(US dollars|dollars|pounds sterling|pounds|euros|yen|Swiss francs|francs)\b/gi;
	for (const m of t.matchAll(post)) {
		const cur = currencyOf(m[3], CURRENCY_WORDS);
		const num = Number(m[1].replace(/,/g, ''));
		if (!cur || !Number.isFinite(num)) continue;
		const amount = num * (m[2] ? SCALE[m[2].toLowerCase()] : 1);
		if (out.some((f) => f.amount === amount && f.currency === cur)) continue;
		const adj = adjustedYear(t, m.index ?? 0, m[0].length);
		out.push({amount, currency: cur, display: m[0].trim(), raw: m[0], ...(adj ? {adjustedTo: adj} : {})});
	}
	return out;
}

/** Years 1500..2100 mentioned in a text, in order of appearance (unique). */
export function extractYears(text: string): number[] {
	const out: number[] = [];
	for (const m of (text ?? '').matchAll(/(?<![\d£$€.,])(1[5-9]\d\d|20\d\d)(?![\d])/g)) {
		const y = Number(m[1]);
		if (y >= 1500 && y <= 2100 && !out.includes(y)) out.push(y);
	}
	return out;
}

const EVENT_RE = /\b(collapse[ds]?|scandal|crash(ed)?|fraud|arrest(ed)?|discover(ed|y)|bankrupt(cy)?|uncovered|convict(ed|ion)|fail(ed|ure)|indict(ed|ment)|charged|sentenced|exposed|burst|panic|run on|lost|losses|insolven(t|cy)|liquidat(ed|ion)|seized|fled|plead(ed)?|pleaded|guilty|defrauded|manipulat(ed|ion))\b/i;

/** Most likely event year of a summary: the first year in the first sentence that mentions an event; else the first year. Parentheticals (life dates, inflation restatements) are ignored. */
export function eventYear(text: string): number | undefined {
	const plain = stripMarkup(text ?? '').replace(/\([^)]*\)/g, ' ');
	for (const s of splitSentences(plain)) {
		if (!EVENT_RE.test(s)) continue;
		const ys = extractYears(s);
		if (ys.length) return ys[0];
	}
	return extractYears(plain)[0];
}

/** Largest nominal figure (inflation-adjusted restatements excluded), with the adjusted restatement that follows it if any. */
export function headlineFigure(text: string): {nominal: MoneyFigure; adjusted?: MoneyFigure} | null {
	const figs = extractMoneyFigures(text);
	const nominal = figs.filter((f) => !f.adjustedTo).sort((a, b) => b.amount - a.amount)[0];
	if (!nominal) return null;
	const i = figs.indexOf(nominal);
	const next = figs[i + 1];
	return {nominal, ...(next?.adjustedTo ? {adjusted: next} : {})};
}

/* ================================================================ auto assessment */

const JARGON = ['derivative', 'derivatives', 'collateralized', 'collateralised', 'tranche', 'swap', 'swaps', 'arbitrage', 'leverage', 'leveraged', 'hedge fund', 'futures', 'options', 'repo', 'securitization', 'securitisation', 'credit default', 'mark-to-market', 'special purpose', 'off-balance', 'liquidity', 'margin call', 'short selling', 'naked short'];
const HUMAN = ['investors', 'depositors', 'savers', 'customers', 'employees', 'workers', 'pensioners', 'families', 'retirees', 'clients', 'shareholders', 'victims', 'policyholders'];
const UNIQUE = ['first', 'only', 'largest', 'biggest', 'record', 'unprecedented', 'oldest', 'youngest', 'single', 'never before', 'history', 'notorious', 'infamous', 'famous'];
const MODERN = ['crypto', 'cryptocurrency', 'bitcoin', 'blockchain', 'token', 'nft', 'meme stock', 'social media', 'app', 'online', 'internet', 'bank run', 'inflation', 'interest rate', 'interest rates', 'housing', 'mortgage', 'pension', 'retail investors', 'ai', 'artificial intelligence', 'fintech', 'influencer', 'tech'];
const LEGAL = ['convicted', 'sentenced', 'pleaded guilty', 'jailed', 'imprisoned', 'charged', 'indicted', 'arrested', 'fined', 'settled', 'inquiry', 'investigation', 'court', 'trial'];

/** Visual-material hints per category (production suggestions, not facts). */
export const VISUAL_HINTS: Partial<Record<StoryCategory, string[]>> & {default: string[]} = {
	default: ['archival newspaper front pages (verify in archives)', 'timeline graphic of documented dates', 'documents/filings as on-screen evidence'],
	'rogue-trader': ['trading-floor archival photos', 'position/loss chart from documented figures', 'map of the offices involved'],
	'bank-collapse': ['photos of queues / closed branches', 'balance-sheet graphic', 'regulator statements'],
	ponzi: ['flow-of-money diagram', 'promotional material of the scheme (archival)', 'court documents'],
	bubble: ['price chart of the asset', 'period cartoons and adverts', 'newspaper headlines'],
	'market-panic': ['index chart of the crash days', 'trading-floor photos', 'headline collage'],
	'accounting-fraud': ['annual-report pages', 'reported vs real figures graphic', 'auditor/regulator documents'],
	'insider-trading': ['trade timeline vs announcement', 'court filings', 'charts around the trade dates'],
	'market-manipulation': ['price chart around the manipulation', 'regulator release', 'order-flow diagram'],
	'corporate-fraud': ['company logo/archival products', 'court filings', 'timeline of disclosures'],
	'corporate-deception': ['company archival material', 'timeline of disclosures', 'press coverage'],
	'economic-crisis': ['macro charts (index, unemployment)', 'period photos', 'headline collage'],
	'financial-crime': ['court documents', 'mugshot/press photos where public', 'flow-of-money diagram'],
};

type AutoInput = Pick<StoryCandidate, 'title' | 'subject' | 'summary' | 'sources' | 'signals' | 'visualMaterial' | 'category'> &
	Partial<Pick<StoryCandidate, 'centralConflict' | 'coreTwist' | 'potentialHook' | 'potentialEnding' | 'stakes' | 'humanSignificance' | 'magnitude' | 'year' | 'complexity'>>;

const corpus = (c: AutoInput) => [c.title, c.summary, c.centralConflict, c.coreTwist, c.potentialHook, c.potentialEnding, c.stakes, c.humanSignificance].filter(Boolean).join(' \n');

const auto = (score: number, rationale: string, evidence: string[], confidence: Confidence = 'low', at = nowIso()): CriterionAssessment => ({
	score: round(clamp(score, 0, 5), 1),
	rationale,
	evidence: evidence.length ? evidence : ['no supporting markers found in the material'],
	source: 'auto',
	confidence,
	updatedAt: at,
});

const ev = (label: string, items: string[]) => (items.length ? [`${label}: ${items.join(', ')}`] : []);

/** Score 0..5 for a nominal amount by order of magnitude (currency not converted). */
export function magnitudeScore(amount: number): number {
	if (!(amount > 0)) return 0;
	const l = Math.log10(amount);
	return clamp(l - 5, 0, 5); // 1e6 → 1 … 1e10 → 5
}

/** Saturation score 0..5 from an approximate count of recent Shorts (5 = almost none). */
export function saturationScore(count: number): number {
	if (count <= 20) return 5;
	if (count <= 100) return 4;
	if (count <= 500) return 3;
	if (count <= 2000) return 2;
	if (count <= 10000) return 1;
	return 0;
}

/**
 * Transparent heuristic assessments for every criterion except saturation, which is
 * assessed only from a measured signal. Every entry has source 'auto', confidence
 * low/medium and evidence lines (matched markers, extracted figures, source counts, page views).
 */
export function autoAssess(c: AutoInput, at: string = nowIso()): Partial<Record<OpportunityCriterion, CriterionAssessment>> {
	const text = corpus(c);
	const summary = stripMarkup(c.summary ?? '');
	const out: Partial<Record<OpportunityCriterion, CriterionAssessment>> = {};
	const figures = extractMoneyFigures(text).filter((f) => !f.adjustedTo);
	const top = [...figures].sort((a, b) => b.amount - a.amount)[0];
	const m = {
		contrast: hasMarker(text, MARKERS.contrast),
		mystery: hasMarker(text, MARKERS.mystery),
		stakes: hasMarker(text, MARKERS.stakes),
		emotion: hasMarker(text, MARKERS.emotion),
		twist: hasMarker(text, MARKERS.twist),
		consequence: hasMarker(text, MARKERS.consequence),
		question: hasMarker(text, ['why', 'how did', 'how could', 'what happened', 'nobody knew', 'no one knew']),
		human: hasMarker(text, HUMAN),
		jargon: hasMarker(text, JARGON),
		unique: hasMarker(text, UNIQUE),
		modern: hasMarker(text, MODERN),
		legal: hasMarker(text, LEGAL),
	};
	const pv = c.signals?.wikipediaPageviews;
	const hits = c.signals?.newspaperHits;

	// hook — a written hook is judged on its own; otherwise the raw material in the summary.
	if (c.potentialHook) {
		const h = c.potentialHook;
		const hm = [...hasMarker(h, MARKERS.contrast), ...hasMarker(h, MARKERS.mystery), ...hasMarker(h, MARKERS.stakes)];
		const words = h.split(/\s+/).filter(Boolean).length;
		const score = 2 + Math.min(2, hm.length * 0.7) + (words <= 16 ? 1 : words <= 24 ? 0.5 : 0);
		out.hook = auto(score, `Written hook: ${hm.length} pull marker(s), ${words} words.`, [...ev('markers', hm), `hook: "${h}"`], 'medium', at);
	} else {
		const pulls = [...m.contrast.slice(0, 3), ...m.mystery.slice(0, 3)];
		const score = 1 + (top ? 1 : 0) + Math.min(1.5, pulls.length * 0.5) + (m.consequence.length ? 0.5 : 0);
		out.hook = auto(score, 'No hook written yet; raw hook material in the summary (figure, contrast, secrecy, consequence).', [...ev('pull markers', pulls), ...(top ? [`figure: ${top.display}`] : []), ...ev('consequence', m.consequence.slice(0, 3))], 'low', at);
	}

	// stakes
	{
		const score = 0.5 + Math.min(2, m.stakes.length * 0.5) + Math.min(1.5, m.human.length * 0.75) + (top ? 1 : 0);
		out.stakes = auto(score, 'Loss/ruin language, affected people and documented money in the text.', [...ev('stakes markers', m.stakes.slice(0, 5)), ...ev('affected', m.human), ...(top ? [`figure: ${top.display}`] : [])], m.stakes.length + m.human.length >= 3 ? 'medium' : 'low', at);
	}

	// curiosity
	{
		const score = 1.5 + Math.min(2, m.mystery.length * 0.6) + Math.min(1, m.contrast.length * 0.3) + Math.min(1, m.question.length * 0.5);
		out.curiosity = auto(score, 'Secrecy, contradiction and open-question language.', [...ev('mystery', m.mystery), ...ev('contrast', m.contrast.slice(0, 4)), ...ev('question', m.question)], 'low', at);
	}

	// simplicity
	{
		const fre = summary ? fleschReadingEase(summary) : 50;
		const names = new Set((summary.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*/g) ?? []).filter((w) => w.length > 2)).size;
		let score = 2.5 + (fre - 40) / 25 - m.jargon.length * 0.5 - Math.max(0, names - 8) * 0.1;
		if (c.complexity) score = c.complexity === 'low' ? Math.max(score, 4) : c.complexity === 'high' ? Math.min(score, 2) : score;
		out.simplicity = auto(score, 'Readability of the summary, financial jargon and number of named entities.', [`Flesch reading ease ${round(fre, 0)}`, ...ev('jargon', m.jargon), `capitalised names: ${names}`], 'low', at);
	}

	// twist
	{
		const score = (c.coreTwist ? 3 : 1.5) + Math.min(2, m.twist.length * 0.7) + (m.contrast.includes('in reality') || m.contrast.includes('on paper') ? 0.5 : 0);
		out.twist = auto(score, c.coreTwist ? 'A core twist is written; reveal language present.' : 'No twist written yet; reveal language in the summary.', [...ev('twist markers', m.twist), ...(c.coreTwist ? [`twist: "${c.coreTwist}"`] : [])], c.coreTwist ? 'medium' : 'low', at);
	}

	// visual
	{
		const vm = c.visualMaterial?.length ?? 0;
		const old = c.year && c.year < 1930;
		const score = 1.5 + Math.min(1.5, vm * 0.5) + (hits && hits.count > 0 ? Math.min(1.5, Math.log10(hits.count + 1) * 0.6) : 0) + (old ? 0 : 0.5);
		out.visual = auto(score, 'Listed visual material plus archival newspaper coverage (measured).', [`visual hints: ${vm}`, ...(hits ? [`${hits.archive}: ${hits.count} page hit(s) for ${hits.query}`] : ['newspaper archive not measured']), ...(c.year ? [`year ${c.year}`] : [])], hits ? 'medium' : 'low', at);
	}

	// emotion
	{
		const score = 1.5 + Math.min(2.5, m.emotion.length * 0.8) + Math.min(1, m.human.length * 0.5) + (m.legal.length ? 0.5 : 0);
		out.emotion = auto(score, 'Emotional vocabulary, human victims and personal consequences.', [...ev('emotion', m.emotion), ...ev('people', m.human), ...ev('legal', m.legal.slice(0, 3))], 'low', at);
	}

	// magnitude — documented figure only; never inferred.
	{
		const amt = c.magnitude?.amount ?? top?.amount;
		const cur = c.magnitude?.currency ?? top?.currency;
		if (amt) {
			const nonMajor = cur && !['USD', 'GBP', 'EUR', 'CHF'].includes(cur);
			const basis = c.magnitude?.basis ?? 'nominal';
			out.magnitude = auto(
				nonMajor ? magnitudeScore(amt) - 1.5 : magnitudeScore(amt),
				`Largest documented figure, ${basis}, currency not converted${nonMajor ? ' (minor-unit currency discounted)' : ''}.`,
				[`figure: ${c.magnitude?.display ?? top?.display} (${cur ?? '?'})`, ...(figures.length > 1 ? [`${figures.length} figures found`] : []), ...(c.magnitude?.note ? [c.magnitude.note] : [])],
				'medium',
				at,
			);
		} else {
			out.magnitude = auto(0.5, 'No money figure stated in the material yet.', ['no figure found'], 'low', at);
		}
	}

	// uniqueness
	{
		const views = pv?.monthlyAvg;
		const obscure = views != null ? (views < 1000 ? 1 : views < 5000 ? 0.5 : views > 50000 ? -0.5 : 0) : 0;
		const score = 2 + Math.min(1.5, m.unique.length * 0.5) + obscure;
		out.uniqueness = auto(score, 'Firsts/records in the text; lesser-known stories (fewer page views) score as fresher.', [...ev('markers', m.unique), ...(views != null ? [`Wikipedia ~${Math.round(views)} views/month`] : ['page views not measured'])], 'low', at);
	}

	// sourceQuality
	{
		const srcs: CandidateSource[] = c.sources ?? [];
		const strong = srcs.filter((s) => ['primary', 'official', 'court', 'regulator', 'academic'].includes(s.type));
		const press = srcs.filter((s) => s.type === 'news' || s.type === 'book');
		const refOnly = srcs.length > 0 && srcs.every((s) => s.type === 'reference');
		let score = srcs.length ? 1 : 0;
		score += Math.min(2.5, strong.length * 0.8) + Math.min(1, press.length * 0.4) + (srcs.some((s) => s.reliability === 'high') ? 0.5 : 0);
		if (hits && hits.count > 0) score += Math.min(1, Math.log10(hits.count + 1) * 0.4);
		if (m.legal.length) score += 0.3;
		if (refOnly) score = Math.min(score, 2);
		const types = Object.entries(srcs.reduce<Record<string, number>>((a, s) => ((a[s.type] = (a[s.type] ?? 0) + 1), a), {})).map(([k, v]) => `${k}×${v}`);
		out.sourceQuality = auto(
			score,
			refOnly ? 'Only a reference (discovery) source so far — needs primary/press documentation.' : 'Source count and types, archive coverage and legal record.',
			[`sources: ${srcs.length}${types.length ? ` (${types.join(', ')})` : ''}`, ...(hits ? [`${hits.count} newspaper page hit(s)`] : []), ...ev('legal record terms', m.legal.slice(0, 4))],
			strong.length ? 'medium' : 'low',
			at,
		);
	}

	// relevance
	{
		const views = pv?.monthlyAvg;
		const recency = c.year ? (c.year >= 2005 ? 1 : c.year >= 1980 ? 0.5 : 0) : 0;
		const interest = views != null ? clamp(Math.log10(views + 1) - 2.5, 0, 1.5) : 0;
		const score = 1 + Math.min(1.5, m.modern.length * 0.75) + recency + interest;
		out.relevance = auto(score, 'Modern echoes in the text, recency and current public interest (page views).', [...ev('modern echoes', m.modern), ...(c.year ? [`year ${c.year}`] : []), ...(views != null ? [`Wikipedia ~${Math.round(views)} views/month over ${pv!.months} months`] : ['page views not measured'])], views != null ? 'medium' : 'low', at);
	}

	// saturation — measured signal only.
	const sat = c.signals?.saturation;
	if (sat?.status === 'measured' && typeof sat.value === 'number') {
		out.saturation = auto(saturationScore(sat.value), 'Measured count of recent Shorts on the subject (approximate).', [`~${sat.value} result(s)${sat.query ? ` for ${sat.query}` : ''}`, ...(sat.method ? [sat.method] : []), ...(sat.at ? [`measured ${sat.at.slice(0, 10)}`] : [])], 'low', at);
	}
	return out;
}

/**
 * Merge fresh auto assessments into existing ones. Editor, AI and imported assessments
 * always win; only missing or previous auto entries are replaced. A previous auto
 * saturation entry is dropped when the signal is no longer measured.
 */
export function mergeAssessments(existing: Record<string, CriterionAssessment>, fresh: Partial<Record<OpportunityCriterion, CriterionAssessment>>): Record<string, CriterionAssessment> {
	const out: Record<string, CriterionAssessment> = {};
	for (const [k, a] of Object.entries(existing ?? {})) if (a.source !== 'auto') out[k] = a;
	for (const c of CRITERIA) {
		if (out[c]) continue;
		const f = fresh[c];
		if (f) out[c] = f;
	}
	return out;
}

/* ================================================================ scoring */

const SOURCE_RANK: Record<Provenance, number> = {editor: 3, imported: 2, ai: 1, auto: 0};
/** True when assessment `a` may replace `b` (editor > imported > ai > auto). */
export const outranks = (a: Provenance, b: Provenance) => SOURCE_RANK[a] >= SOURCE_RANK[b];

type Scorable = Pick<StoryCandidate, 'assessments' | 'sources'> & Partial<Pick<StoryCandidate, 'signals' | 'potentialHook' | 'coreTwist' | 'magnitude' | 'id'>>;

const SUGGEST: Record<OpportunityCriterion, string> = {
	hook: 'Write a one-line factual hook (it story enrich <id>) and score it as editor.',
	stakes: 'Spell out who lost what (people, savings, jobs, an institution) from the sources.',
	curiosity: 'Name the open question the Short answers ("how did nobody notice?").',
	simplicity: 'Reduce it to one mechanism a viewer can follow in 45 seconds, or drop it.',
	twist: 'Identify the documented reveal or reversal (coreTwist).',
	visual: 'List concrete visual material (archive photos, documents, charts) and check archives.',
	emotion: 'Find the human angle in the sources (victims, perpetrator, whistleblower).',
	magnitude: 'Verify the headline figure in a primary source and note its year/basis.',
	uniqueness: 'State what makes it different from stories already produced.',
	sourceQuality: 'Find a primary source (court filing, regulator report, official inquiry or contemporaneous newspaper).',
	relevance: 'Find a documented modern parallel, or accept it as pure history.',
	saturation: 'Measure saturation: set the YouTube API key env var and refresh signals (it story discover --sources youtube).',
};

/** Weighted opportunity score (0..100) over the assessed criteria, with coverage, confidence and explanations. */
export function scoreCandidate(c: Scorable, weights?: Record<string, number> | null): OpportunityScore {
	const w = resolveWeights(weights);
	const totalW = CRITERIA.reduce((s, k) => s + w[k], 0) || 1;
	let assessedW = 0;
	let sum = 0;
	for (const k of CRITERIA) {
		const a = c.assessments?.[k];
		if (!a) continue;
		assessedW += w[k];
		sum += w[k] * (a.score / 5);
	}
	const overall = assessedW > 0 ? round((sum / assessedW) * 100, 1) : 0;
	const coverage = round(assessedW / totalW, 3);
	const criteria = CRITERIA.map((k) => {
		const a = c.assessments?.[k];
		return {
			criterion: k,
			score: a ? a.score : null,
			weight: w[k],
			contribution: a && assessedW > 0 ? round(((w[k] * (a.score / 5)) / assessedW) * 100, 2) : 0,
			source: a ? a.source : null,
			confidence: a ? a.confidence : null,
			rationale: a ? a.rationale : k === 'saturation' ? 'Not measured — stays unknown until a measured signal exists.' : 'Not assessed.',
		};
	});

	// confidence: coverage + assessment confidences + documentation.
	const assessed = criteria.filter((x) => x.score !== null && x.weight > 0);
	const confMean = assessed.length ? assessed.reduce((s, x) => s + CONF_VALUE[x.confidence!] * x.weight, 0) / assessed.reduce((s, x) => s + x.weight, 0) : 0;
	const srcs = c.sources ?? [];
	const srcVal = srcs.some((s) => s.reliability === 'high' && s.type !== 'reference') ? 1 : srcs.length ? 0.4 : 0;
	const allAuto = assessed.length > 0 && assessed.every((x) => x.source === 'auto');
	const conf = 0.4 * coverage + 0.4 * confMean + 0.2 * srcVal;
	let confidence: Confidence = conf >= 0.75 ? 'high' : conf >= 0.45 ? 'medium' : 'low';
	if (allAuto && confidence === 'high') confidence = 'medium';

	const label = (k: OpportunityCriterion) => CRITERION_INFO[k].label;
	const sorted = [...assessed].sort((a, b) => b.contribution - a.contribution);
	const reasons = sorted
		.filter((x) => (x.score ?? 0) >= 3)
		.slice(0, 3)
		.map((x) => `${label(x.criterion)} ${x.score!.toFixed(1)}/5 (${x.source}${x.confidence ? `, ${x.confidence}` : ''}): ${x.rationale}`);
	const low = [...assessed].filter((x) => (x.score ?? 0) < 2.5).sort((a, b) => a.score! - b.score! || b.weight - a.weight);
	const unassessed = criteria.filter((x) => x.score === null);
	const weaknesses = [
		...low.slice(0, 4).map((x) => `${label(x.criterion)} ${x.score!.toFixed(1)}/5: ${x.rationale}`),
		...unassessed.map((x) => `${label(x.criterion)} not ${x.criterion === 'saturation' ? 'measured' : 'assessed'} (weight ${x.weight}).`),
	];
	const suggestions: string[] = [];
	const push = (s: string) => {
		const t = c.id ? s.replace('<id>', c.id) : s;
		if (!suggestions.includes(t)) suggestions.push(t);
	};
	const srcScore = c.assessments?.sourceQuality?.score;
	if (!srcs.some((s) => ['primary', 'official', 'court', 'regulator'].includes(s.type)) || (srcScore != null && srcScore < 3)) push(SUGGEST.sourceQuality);
	if (coverage < 0.7) push('Assess the remaining criteria; the score covers under 70% of the weight.');
	if (allAuto) push('All scores are automatic heuristics — review and score the key criteria as editor before deciding.');
	if (!c.assessments?.saturation) push(SUGGEST.saturation);
	for (const x of low.slice(0, 3)) push(SUGGEST[x.criterion]);
	if (!c.potentialHook) push(SUGGEST.hook);
	if (c.magnitude?.amount && c.magnitude.basis !== 'inflation-adjusted') push('Verify the money figure in a primary source; it is nominal and taken from the discovery summary.');
	for (const x of [...unassessed].sort((p, q) => q.weight - p.weight)) push(SUGGEST[x.criterion]);

	return {overall, criteria, coverage, confidence, reasons, weaknesses, suggestions: suggestions.slice(0, 8)};
}

/* ================================================================ comparison */

/** Per-criterion comparison of two candidates. */
export interface CandidateComparison {
	a: {id: string; title: string; overall: number; coverage: number; confidence: Confidence};
	b: {id: string; title: string; overall: number; coverage: number; confidence: Confidence};
	criteria: Array<{criterion: OpportunityCriterion; label: string; weight: number; a: number | null; b: number | null; delta: number | null; weightedDelta: number | null; aSource: Provenance | null; bSource: Provenance | null}>;
	winner: 'a' | 'b' | 'tie';
	summary: string[];
}

/** Compare two candidates criterion by criterion (delta = b − a on the 0..5 scale). */
export function compareCandidates(a: StoryCandidate, b: StoryCandidate, weights?: Record<string, number> | null): CandidateComparison {
	const w = resolveWeights(weights);
	const sa = scoreCandidate(a, w);
	const sb = scoreCandidate(b, w);
	const criteria = CRITERIA.map((k) => {
		const x = a.assessments[k]?.score ?? null;
		const y = b.assessments[k]?.score ?? null;
		const delta = x !== null && y !== null ? round(y - x, 2) : null;
		return {criterion: k, label: CRITERION_INFO[k].label, weight: w[k], a: x, b: y, delta, weightedDelta: delta !== null ? round(delta * w[k], 2) : null, aSource: a.assessments[k]?.source ?? null, bSource: b.assessments[k]?.source ?? null};
	});
	const diff = sb.overall - sa.overall;
	const winner: 'a' | 'b' | 'tie' = Math.abs(diff) < 2 ? 'tie' : diff > 0 ? 'b' : 'a';
	const both = criteria.filter((x) => x.weightedDelta !== null);
	const favB = [...both].filter((x) => x.weightedDelta! > 0).sort((p, q) => q.weightedDelta! - p.weightedDelta!).slice(0, 3);
	const favA = [...both].filter((x) => x.weightedDelta! < 0).sort((p, q) => p.weightedDelta! - q.weightedDelta!).slice(0, 3);
	const summary = [
		winner === 'tie' ? `Effectively tied (${sa.overall} vs ${sb.overall}).` : `${winner === 'a' ? a.title : b.title} leads by ${Math.abs(round(diff, 1))} points (${sa.overall} vs ${sb.overall}).`,
		...(favA.length ? [`${a.title} is stronger on ${favA.map((x) => `${x.label} (${x.a} vs ${x.b})`).join(', ')}.`] : []),
		...(favB.length ? [`${b.title} is stronger on ${favB.map((x) => `${x.label} (${x.b} vs ${x.a})`).join(', ')}.`] : []),
	];
	const missing = criteria.filter((x) => x.a === null || x.b === null).map((x) => x.label);
	if (missing.length) summary.push(`Not comparable on: ${missing.join(', ')} (unassessed on at least one side).`);
	if (Math.abs(sa.coverage - sb.coverage) > 0.15) summary.push(`Coverage differs (${Math.round(sa.coverage * 100)}% vs ${Math.round(sb.coverage * 100)}%) — compare with care.`);
	return {
		a: {id: a.id, title: a.title, overall: sa.overall, coverage: sa.coverage, confidence: sa.confidence},
		b: {id: b.id, title: b.title, overall: sb.overall, coverage: sb.coverage, confidence: sb.confidence},
		criteria,
		winner,
		summary,
	};
}

/* ================================================================ weight suggestions */

/** Result of suggestWeights. Suggestions are advisory and never applied automatically. */
export interface WeightSuggestion {
	status: 'insufficient-data' | 'ok';
	n: number;
	suggestions: Array<{criterion: OpportunityCriterion; current: number; suggested: number; correlation: number | null; ci: [number, number] | null; n: number}>;
	note: string;
}

/** Pearson correlation of two equal-length series (null when undefined). */
export function pearson(x: number[], y: number[]): number | null {
	const n = x.length;
	if (n < 3 || y.length !== n) return null;
	const mx = x.reduce((s, v) => s + v, 0) / n;
	const my = y.reduce((s, v) => s + v, 0) / n;
	let sxy = 0;
	let sxx = 0;
	let syy = 0;
	for (let i = 0; i < n; i++) {
		sxy += (x[i] - mx) * (y[i] - my);
		sxx += (x[i] - mx) ** 2;
		syy += (y[i] - my) ** 2;
	}
	if (sxx === 0 || syy === 0) return null;
	return sxy / Math.sqrt(sxx * syy);
}

/** Minimum number of produced stories with an outcome before any weight suggestion is made. */
export const MIN_SUGGEST_N = 8;

/**
 * Suggest weight changes from produced stories' outcomes (e.g. "viewed" %), using the
 * Pearson correlation between each criterion score and the outcome with a 95% Fisher-z
 * interval. Weights only move when the interval excludes zero, by at most ±50%.
 * Needs n ≥ 8; it is advisory and never applied automatically.
 */
export function suggestWeights(rows: Array<{scores: Partial<Record<OpportunityCriterion, number>>; outcome: number}>, weights?: Record<string, number> | null): WeightSuggestion {
	const w = resolveWeights(weights);
	const valid = rows.filter((r) => Number.isFinite(r.outcome));
	const n = valid.length;
	if (n < MIN_SUGGEST_N) {
		return {status: 'insufficient-data', n, suggestions: [], note: `Needs at least ${MIN_SUGGEST_N} produced stories with a measured outcome (have ${n}). Keep the current weights.`};
	}
	const suggestions = CRITERIA.map((k) => {
		const pairs = valid.filter((r) => typeof r.scores[k] === 'number');
		const r = pairs.length >= MIN_SUGGEST_N ? pearson(pairs.map((p) => p.scores[k]!), pairs.map((p) => p.outcome)) : null;
		let ci: [number, number] | null = null;
		let suggested = w[k];
		if (r !== null) {
			const z = Math.atanh(clamp(r, -0.999999, 0.999999));
			const se = 1 / Math.sqrt(Math.max(1, pairs.length - 3));
			ci = [round(Math.tanh(z - 1.96 * se), 3), round(Math.tanh(z + 1.96 * se), 3)];
			if (ci[0] > 0 || ci[1] < 0) suggested = round(clamp(w[k] * (1 + 0.5 * r), 0, 3) * 20, 0) / 20;
		}
		return {criterion: k, current: w[k], suggested, correlation: r === null ? null : round(r, 3), ci, n: pairs.length};
	});
	return {
		status: 'ok',
		n,
		suggestions,
		note: 'Correlation over a small sample, not causation. Weights change only where the 95% interval excludes zero, by at most ±50%. Review before applying; nothing is applied automatically.',
	};
}
