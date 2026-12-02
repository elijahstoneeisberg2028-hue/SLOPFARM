/**
 * Story Intelligence — hook generation and evaluation.
 *
 * Hooks are built ONLY from usable research claims (verified / interpretation)
 * and the episode's own names: a fact sheet is derived from the claims, then
 * strategy templates are filled from it (a template is skipped when a slot is
 * empty). Every candidate is fact-checked with checkTextSupport before it is
 * returned, so no generated hook can state an unsupported fact.
 *
 * Isomorphic and deterministic (apart from `createdAt`).
 */
import type {Hook, HookCriterion, HookEvaluation, HookStrategy, RuleFlag, CriterionScore} from './schema';
import {HookStrategy as HookStrategyEnum} from './schema';
import {
	BANNED_OPENERS,
	MARKERS,
	contentWords,
	countWords,
	estimateSeconds,
	fleschReadingEase,
	hasMarker,
	isPassive,
	matchRules,
	nowIso,
	numberToWords,
	shortHash,
	splitSentences,
	spokenWordCount,
	stripMarkup,
	syllables,
	tokenize,
} from './text';
import {USABLE_STATUSES, checkTextSupport, extractDates, extractNames, extractNumbers, type ClaimLike} from './facts';
import {episodeWps, usableClaims, type StoryContext} from './context';

/* ================================================================ labels & weights */

/** Human labels of the hook strategies. */
export const STRATEGY_LABEL: Record<HookStrategy, string> = {
	consequence: 'Consequence',
	mystery: 'Mystery',
	contradiction: 'Contradiction',
	money: 'Money',
	character: 'Character',
	institutional: 'Institutional',
	question: 'Question',
	reveal: 'Reveal',
	countdown: 'Countdown',
	'in-medias-res': 'In medias res',
};

/**
 * Criterion weights of the hook score (sum 1.0). Rationale:
 *  - intrigue 0.14 — the single strongest predictor of the swipe decision;
 *  - comprehension 0.12 and credibility 0.12 — a hook must be understood at
 *    first listen and every fact in it must be documented;
 *  - specificity 0.10, surprise 0.10, length 0.10 — concrete, unexpected and
 *    landing inside the profile's hook window;
 *  - visual, delivery, relevance, openLoop 0.08 each — supporting qualities.
 * Flags then subtract: critical 30, major 10, minor 3 points.
 */
export const HOOK_WEIGHTS: Record<HookCriterion, number> = {
	comprehension: 0.12,
	intrigue: 0.14,
	specificity: 0.1,
	surprise: 0.1,
	visual: 0.08,
	length: 0.1,
	delivery: 0.08,
	credibility: 0.12,
	relevance: 0.08,
	openLoop: 0.08,
};

const FLAG_PENALTY: Record<RuleFlag['severity'], number> = {critical: 30, major: 10, minor: 3, info: 0};

/** Hook word-count targets: 8–16 words is the sweet spot, 22 the hard maximum. */
export const HOOK_WORDS = {min: 8, target: 16, max: 22} as const;

/* ================================================================ fact sheet */

export interface MoneyFact {
	/** As written in the claim, with any qualifier ("more than £200 million"). */
	raw: string;
	value: number;
	claim: string;
	/** Compact on-screen form ("£827M"). */
	short: string;
}

export interface DatedEvent {
	claim: string;
	date: string;
	/** Short spoken phrase of the event ("Leeson left Singapore"). */
	phrase: string;
}

/** What the hook templates may say — every slot is backed by one or more claim ids. */
export interface FactSheet {
	institution: {name: string; claims: string[]} | null;
	actor: {name: string; surname: string; claims: string[]} | null;
	role: string | null;
	place: {name: string; claim: string} | null;
	biggestMoney: MoneyFact | null;
	loss: MoneyFact | null;
	hidden: MoneyFact | null;
	profit: MoneyFact | null;
	sale: (MoneyFact & {buyer: string | null}) | null;
	capitalRatio: {raw: string; claim: string} | null;
	collapse: {claim: string; date: string | null; year: number | null} | null;
	founded: {year: number; claim: string} | null;
	/** Institution age at the collapse (two verified dates — both claims cited). */
	age: {years: number; phrase: string; claims: string[]} | null;
	actorAge: {age: number; claims: string[]} | null;
	sentence: {phrase: string; claim: string} | null;
	mysteryObject: {ident: string; error: boolean; claim: string} | null;
	/** Short gaps (days) between a dated trigger event and the collapse. */
	deadlines: Array<{from: DatedEvent; to: DatedEvent; days: number}>;
	warning: {claim: string} | null;
	kept: {clause: string; claim: string} | null;
	undetected: {claim: string} | null;
	profitsSeen: {place: string; claim: string} | null;
	twoJobs: {claim: string} | null;
}

const ROLE_WORDS: Array<[RegExp, string]> = [
	[/\brogue trader\b/i, 'trader'],
	[/\btrader\b|\btrading\b/i, 'trader'],
	[/\bfund manager\b/i, 'fund manager'],
	[/\bbroker\b/i, 'broker'],
	[/\bbanker\b/i, 'banker'],
	[/\bchief executive\b|\bCEO\b/, 'chief executive'],
	[/\bchairman\b/i, 'chairman'],
	[/\baccountant\b/i, 'accountant'],
	[/\bfounder\b/i, 'founder'],
	[/\banalyst\b/i, 'analyst'],
	[/\bclerk\b/i, 'clerk'],
];
const COLLAPSE_STRONG = /\b(collaps\w*|unable to continue trading|administration|bankrupt\w*|insolven\w*|went under|liquidat\w*|wound up)\b/i;
const COLLAPSE_WEAK = /\bfailed\b|\bfailure of the (?:bank|firm|company)\b/i;
const SALE_RE = /\b(took control|bought|sold|acquired|sale|takeover|for a symbolic)\b/i;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LOSS_RE = /\blosse?s?\b|\blost\b/i;
const HIDDEN_RE = /\b(hidden|hid|hide|conceal\w*|secret\w*)\b/i;
const FULL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const plainOf = (c: ClaimLike) => stripMarkup(c.claim);
const dayNumber = (iso: string) => {
	const m = FULL_DATE.exec(iso);
	return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 : null;
};
const yearOf = (c: ClaimLike): number | null => {
	const m = /^(\d{4})/.exec(c.historicalDate ?? '');
	if (m) return +m[1];
	const d = extractDates(plainOf(c)).find((x) => x.year && !x.decade);
	return d?.year ?? null;
};

/** Compact money ("£827M", "£1", "$2.4B"). */
export function shortMoney(raw: string, value: number): string {
	const sym = /^[^\d]*?([£$€¥])/.exec(raw)?.[1] ?? (/\bUS\$/.test(raw) ? '$' : '£');
	const f = (n: number) => String(Math.round(n * 10) / 10);
	if (value >= 1e9) return `${sym}${f(value / 1e9)}B`;
	if (value >= 1e6) return `${sym}${f(value / 1e6)}M`;
	if (value >= 1e4) return `${sym}${f(value / 1e3)}K`;
	return `${sym}${f(value)}`;
}

/** Money figures stated in a claim (with qualifiers). */
function moneyIn(c: ClaimLike): MoneyFact[] {
	const plain = plainOf(c);
	return extractNumbers(plain)
		.filter((n) => n.kind === 'money' && n.value !== null && n.value > 0)
		.map((n) => {
			const q = n.qualifier === 'more-than' ? 'more than ' : n.qualifier === 'less-than' ? 'less than ' : n.qualifier === 'about' ? 'about ' : '';
			const raw = `${q}${n.raw}`;
			return {raw, value: n.value as number, claim: c.id, short: shortMoney(n.raw, n.value as number)};
		});
}

/** Words that make a figure a size of risk, not a loss (e.g. "$11.8bn peak exposure"). */
const EXPOSURE_RE = /\b(exposure|exposed|positions?|risk|limits?|notional|bets?|trading volume|capital)\b/i;

/**
 * Money figures the claim itself describes as a loss: "loss"/"lost" must sit in the same clause as the
 * number, and the clause must not describe exposure/positions/limits. A claim that merely mentions losses
 * somewhere does not turn every figure in it into a loss.
 */
function lossMoneyIn(c: ClaimLike): MoneyFact[] {
	const plain = plainOf(c);
	const nums = extractNumbers(plain).filter((n) => n.kind === 'money' && n.value !== null && n.value > 0);
	const keep = new Set<string>();
	for (const n of nums) {
		const start = Math.max(0, plain.lastIndexOf(';', n.index) + 1, plain.lastIndexOf('.', n.index - 2) + 1, n.index - 70);
		const endCandidates = [plain.indexOf(';', n.index), plain.indexOf('. ', n.index), n.index + n.raw.length + 70].filter((x) => x >= 0);
		const clause = plain.slice(start, Math.min(plain.length, ...endCandidates));
		if (LOSS_RE.test(clause) && !EXPOSURE_RE.test(clause)) keep.add(n.raw);
	}
	return moneyIn(c).filter((m) => [...keep].some((raw) => m.raw.endsWith(raw)));
}

const pickMax = (xs: MoneyFact[]) => xs.reduce<MoneyFact | null>((a, b) => (!a || b.value > a.value ? b : a), null);
const pickMin = (xs: MoneyFact[]) => xs.reduce<MoneyFact | null>((a, b) => (!a || b.value < a.value ? b : a), null);

/**
 * Derive the fact sheet from the episode's usable claims and names. Pure:
 * no slot is filled unless a usable claim states it.
 */
export function buildFactSheet(ctx: StoryContext): FactSheet {
	// Build hooks from the story's core: the claims the script actually cites. Research dossiers also hold
	// background claims (e.g. a bank's unrelated earlier losses); each figure is individually supported, but
	// stitching them into a sentence about the protagonist produces a false hook. Fall back to every usable
	// claim only when the script does not cite enough yet (e.g. a fresh template).
	const usable = usableClaims(ctx);
	const cited = new Set(ctx.scenes.flatMap((s) => s.claims));
	const core = usable.filter((c) => cited.has(c.id));
	const claims = core.length >= 5 ? core : usable;
	const known = ctx.knownNames;
	const kindOf = (name: string) => extractNames(name, known)[0]?.kind ?? 'other';
	const mentions = (c: ClaimLike, name: string) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(plainOf(c));

	const instName = known.find((n) => kindOf(n) === 'org') ?? null;
	const institution = instName ? {name: instName, claims: claims.filter((c) => mentions(c, instName)).map((c) => c.id)} : null;
	const actorName = known.find((n) => kindOf(n) === 'person') ?? null;
	const surname = actorName ? actorName.split(/\s+/).pop()! : '';
	const actorClaims = actorName ? claims.filter((c) => mentions(c, surname)) : [];
	const actor = actorName && actorClaims.length ? {name: actorName, surname, claims: actorClaims.map((c) => c.id)} : null;

	let role: string | null = null;
	for (const c of actorClaims) {
		for (const [re, word] of ROLE_WORDS) if (!role && re.test(plainOf(c))) role = word;
	}

	let place: FactSheet['place'] = null;
	for (const c of actorClaims) {
		const p = extractNames(plainOf(c), known).find((n) => n.kind === 'place');
		if (p) {
			place = {name: p.raw, claim: c.id};
			break;
		}
	}

	const money = claims.flatMap(moneyIn);
	const biggestMoney = pickMax(money);
	const loss = pickMax(claims.filter((c) => !HIDDEN_RE.test(plainOf(c))).flatMap(lossMoneyIn)) ?? pickMax(claims.flatMap(lossMoneyIn));
	const hidden = pickMax(claims.filter((c) => HIDDEN_RE.test(plainOf(c))).flatMap(lossMoneyIn));
	const profit = pickMax(claims.filter((c) => /\bprofits?\b/i.test(plainOf(c))).flatMap(moneyIn));
	// The sale must be OF the institution ("ING took control of Barings for £1"), not of something bought
	// with its money ("a superyacht bought with money taken from 1MDB … sold for $126 million").
	const instCore = instName ? escapeRe(instName.split(/\s+/)[0]) : null;
	const SALE_OF_INST = instCore
		? new RegExp(`\\b(?:took control of|bought|acquired|takeover of|sold)\\s+(?:the\\s+)?${instCore}\\b|\\b${instCore}(?:\\s+\\w+){0,3}\\s+(?:was|were)\\s+(?:sold|bought|acquired|taken over)\\b`, 'i')
		: null;
	let sale: FactSheet['sale'] = null;
	for (const c of claims.filter((x) => SALE_RE.test(plainOf(x)) && !!SALE_OF_INST?.test(plainOf(x)))) {
		const m = pickMin(moneyIn(c));
		if (m && (!sale || m.value < sale.value)) {
			const buyer = extractNames(plainOf(c), known).find((n) => n.kind === 'org' && n.raw !== instName)?.raw ?? null;
			sale = {...m, buyer};
		}
	}
	let capitalRatio: FactSheet['capitalRatio'] = null;
	for (const c of claims.filter((x) => /\bcapital\b/i.test(plainOf(x)))) {
		const plain = plainOf(c);
		const r = extractNumbers(plain).find((n) => n.kind === 'ratio');
		if (r) {
			capitalRatio = {raw: plain.slice(r.qualifierIndex ?? r.index, r.end ?? r.index + r.raw.length), claim: c.id};
			break;
		}
	}

	// The terminal collapse: strong wording first, never a survived near-collapse, latest date first.
	const collapseCands = claims
		.filter((c) => (COLLAPSE_STRONG.test(plainOf(c)) || COLLAPSE_WEAK.test(plainOf(c))) && !/near[- ]collapse|survived|rescued|rescue failed/i.test(plainOf(c)))
		.sort((a, b) => Number(COLLAPSE_STRONG.test(plainOf(b))) - Number(COLLAPSE_STRONG.test(plainOf(a))) || (b.historicalDate ?? '').localeCompare(a.historicalDate ?? '') || a.id.localeCompare(b.id));
	const collapseClaim = collapseCands[0];
	const collapse = collapseClaim ? {claim: collapseClaim.id, date: collapseClaim.historicalDate ?? null, year: yearOf(collapseClaim)} : null;

	const foundedClaim = claims.find((c) => /\b(founded|established|incorporated|set up)\b/i.test(plainOf(c)) && yearOf(c) !== null);
	const founded = foundedClaim ? {year: yearOf(foundedClaim)!, claim: foundedClaim.id} : null;
	let age: FactSheet['age'] = null;
	if (founded && collapse?.year && collapse.year > founded.year) {
		const years = collapse.year - founded.year;
		age = {years, phrase: `${years} years`, claims: [founded.claim, collapse.claim]};
	}

	let actorAge: FactSheet['actorAge'] = null;
	for (const c of actorClaims) {
		const born = /\bborn (?:in )?(\d{4})\b/i.exec(plainOf(c));
		if (born && collapse?.year) {
			const a = collapse.year - +born[1];
			if (a > 12 && a < 100) actorAge = {age: a, claims: [c.id, collapse.claim]};
			break;
		}
	}

	let sentence: FactSheet['sentence'] = null;
	for (const c of claims.filter((x) => x.legalStage === 'sentence' || /\bsentenced\b/i.test(plainOf(x)))) {
		const plain = plainOf(c);
		// "to 42 months (3½ years)" → "42 months": stop at brackets so a title never gets half a parenthesis.
		const m = /\bsentenced\b(?:\s+\w+){0,3}?\s+to\s+([^,.;()]+?\b(?:years?|months?))\b/i.exec(plain);
		// The sentence must belong to the protagonist: the nearest person named before "sentenced", in the
		// same sentence, is the actor (never "Najib … sentenced" attached to Jho Low, or Leissner's term to Ng).
		if (m && actor) {
			const isActor = (s: string) => new RegExp(`\\b${escapeRe(actor.surname)}\\b`, 'i').test(s);
			// Active voice names the person after the verb: "a court sentenced Leeson to …".
			const object = m[0].slice('sentenced'.length, m[0].search(/\s+to\s+/i)).trim();
			if (object && /\p{Lu}/u.test(object)) {
				if (!isActor(object)) continue;
			} else {
				// Passive voice or a pronoun ("Ng was sentenced", "sentenced him"): the nearest person before it.
				const sentStart = Math.max(plain.lastIndexOf('. ', m.index), plain.lastIndexOf('; ', m.index)) + 1;
				const persons = extractNames(plain.slice(sentStart, m.index), known).filter((n) => n.kind === 'person');
				if (!isActor(persons[persons.length - 1]?.raw ?? '')) continue;
			}
		}
		if (m && actor) {
			sentence = {phrase: m[1], claim: c.id};
			break;
		}
	}

	let mysteryObject: FactSheet['mysteryObject'] = null;
	for (const c of claims) {
		const m = /\b(error\s+)?account\s+(?:numbered\s+|number\s+|no\.?\s+)?(\d{3,})\b/i.exec(plainOf(c));
		if (m) {
			mysteryObject = {ident: m[2], error: !!m[1], claim: c.id};
			break;
		}
	}

	const deadlines: FactSheet['deadlines'] = [];
	if (collapseClaim && collapse?.date && dayNumber(collapse.date) !== null) {
		const end = dayNumber(collapse.date)!;
		const instRef = 'the bank';
		const to: DatedEvent = {claim: collapseClaim.id, date: collapse.date, phrase: instName ? `${instName} collapsed` : `${instRef} collapsed`};
		for (const c of claims) {
			if (c.id === collapseClaim.id || !c.historicalDate) continue;
			const d = dayNumber(c.historicalDate);
			if (d === null || d >= end || end - d > 14) continue;
			const plain = plainOf(c);
			let phrase: string | null = null;
			const exit = /\b(left|fled|escaped)\s+([A-Z][\p{L}-]+)/u.exec(plain);
			if (exit && actor && mentions(c, surname)) phrase = `${surname} ${exit[1]} ${exit[2]}`;
			else if (/\blearn(?:ed|t) of\b|\bdiscovered\b|\bfound out\b/i.test(plain)) {
				const org = extractNames(plain, known).find((n) => n.kind === 'org' && n.raw !== instName);
				if (org) phrase = `the ${org.raw.replace(/^the\s+/i, '')} found out`;
			}
			if (phrase) deadlines.push({from: {claim: c.id, date: c.historicalDate, phrase}, to, days: end - d});
		}
		deadlines.sort((a, b) => (a.from.phrase.startsWith(surname || '\u0000') ? 0 : 1) - (b.from.phrase.startsWith(surname || '\u0000') ? 0 : 1) || b.days - a.days || a.from.claim.localeCompare(b.from.claim));
	}

	const warningClaim = claims.find((c) => /\b(recommended|warned|flagged|advised)\b/i.test(plainOf(c)) && /\b(did not|didn't|never|ignored|failed to|not implement)\w*/i.test(plainOf(c)));
	const keptClaim = claims.find((c) => /\bkept\s+\w+ing\b/i.test(plainOf(c)) && /\b(hope|recover\w*|rebound|bets?)\b/i.test(plainOf(c)));
	const keptMatch = keptClaim ? /\bkept\s+(\w+ing(?:\s+[\p{L}']+){0,4}?)(?=\s+in the hope|\s+hoping|[.,;]|$)/iu.exec(plainOf(keptClaim)) : null;
	const undetectedClaim = claims.find((c) => /\bnot detected\b|\bhad not detected\b|\bnobody was\b|\bno one was\b|\bwithout challenge\b|\bundetected\b/i.test(plainOf(c)));
	let profitsSeen: FactSheet['profitsSeen'] = null;
	for (const c of claims.filter((x) => /\bprofits\b/i.test(plainOf(x)) && /\b(accepted|saw|reported|without challenge)\b/i.test(plainOf(x)))) {
		const p = extractNames(plainOf(c), known).find((n) => n.kind === 'place');
		if (p) {
			profitsSeen = {place: p.raw, claim: c.id};
			break;
		}
	}
	const twoJobs = claims.find((c) => /\bboth (?:the )?trading and the back office\b/i.test(plainOf(c)));

	return {
		institution,
		actor,
		role,
		place,
		biggestMoney,
		loss,
		hidden,
		profit,
		sale,
		capitalRatio,
		collapse,
		founded,
		age,
		actorAge,
		sentence,
		mysteryObject,
		deadlines,
		warning: warningClaim ? {claim: warningClaim.id} : null,
		kept: keptClaim && keptMatch ? {clause: keptMatch[1], claim: keptClaim.id} : null,
		undetected: undetectedClaim ? {claim: undetectedClaim.id} : null,
		profitsSeen,
		twoJobs: twoJobs ? {claim: twoJobs.id} : null,
	};
}

/* ================================================================ templates */

type Draft = {text: string; claims: string[]; visual: string};
type Template = (f: FactSheet) => Draft | null;

const ids = (...xs: Array<string | string[] | null | undefined>) => [...new Set(xs.flat().filter((x): x is string => !!x))];

/** Strategy → templates, best first. A template returns null when a slot it needs is empty. */
const TEMPLATES: Record<HookStrategy, Template[]> = {
	consequence: [
		(f) => (f.collapse && f.age && f.loss ? {text: `One ${f.role ?? 'insider'} brought down a bank that had stood for ${f.age.phrase}.`, claims: ids(f.age.claims, f.loss.claim), visual: `company: ${f.institution?.name ?? 'the bank'} · ${f.founded?.year ?? ''}`.trim()} : null),
		(f) => (f.collapse && f.founded && f.loss ? {text: `One ${f.role ?? 'insider'} brought down a bank founded in ${f.founded.year}.`, claims: ids(f.founded.claim, f.collapse.claim, f.loss.claim), visual: `company: ${f.institution?.name ?? 'the bank'} · founded ${f.founded.year}`} : null),
		(f) => (f.loss && f.collapse && f.institution ? {text: `One ${f.role ?? 'insider'} lost ${f.loss.raw}, and ${f.institution.name} did not survive it.`, claims: ids(f.loss.claim, f.collapse.claim), visual: `counter ${f.loss.short}`} : null),
		(f) => (f.loss && f.capitalRatio ? {text: `The losses reached ${f.loss.raw}: ${f.capitalRatio.raw} the bank's entire capital.`, claims: ids(f.loss.claim, f.capitalRatio.claim), visual: `counter ${f.loss.short} vs capital`} : null),
	],
	money: [
		(f) => (f.loss && f.place ? {text: `${cap(f.loss.raw)} in losses, run up by a single ${f.role ?? 'employee'} in ${f.place.name}.`, claims: ids(f.loss.claim, f.place.claim), visual: `counter ${f.loss.short}`} : null),
		(f) => (f.loss && f.sale && f.institution && f.sale.buyer ? {text: `${f.institution.name} lost ${f.loss.raw}. Then ${f.sale.buyer} bought it for ${f.sale.raw}.`, claims: ids(f.loss.claim, f.sale.claim), visual: `counter ${f.loss.short} → ${f.sale.short}`} : null),
		(f) => (f.biggestMoney && f.biggestMoney !== f.loss ? {text: `${cap(f.biggestMoney.raw)}. That is the number this whole story turns on.`, claims: ids(f.biggestMoney.claim), visual: `counter ${f.biggestMoney.short}`} : null),
	],
	mystery: [
		(f) => (f.mysteryObject && f.institution && f.collapse ? {text: `One account, number ${f.mysteryObject.ident}, hid the losses that sank ${f.institution.name}.`, claims: ids(f.mysteryObject.claim, f.collapse.claim), visual: `document: account ${f.mysteryObject.ident}`} : null),
		(f) => (f.mysteryObject && f.actor ? {text: `Nobody looked closely at account ${f.mysteryObject.ident}. ${f.actor.surname} was counting on that.`, claims: ids(f.mysteryObject.claim, f.undetected?.claim), visual: `document: account ${f.mysteryObject.ident}`} : null),
	],
	contradiction: [
		(f) => (f.profit && f.hidden && f.institution ? {text: `On paper, ${f.institution.name} made a ${f.profit.raw} profit. Underneath, it was hiding ${f.hidden.raw}.`, claims: ids(f.profit.claim, f.hidden.claim), visual: `split: profit ${f.profit.short} | hidden ${f.hidden.short}`} : null),
		(f) => (f.profitsSeen && f.loss ? {text: `${f.profitsSeen.place} saw only profits. The real figure was a ${f.loss.raw} loss.`, claims: ids(f.profitsSeen.claim, f.loss.claim), visual: `split: profits | counter ${f.loss.short}`} : null),
	],
	character: [
		(f) => (f.actorAge && f.place && f.institution && f.collapse ? {text: `A ${f.actorAge.age}-year-old ${f.role ?? 'employee'} in ${f.place.name} brought down ${f.institution.name}.`, claims: ids(f.actorAge.claims, f.place.claim, f.collapse.claim), visual: `person: ${f.actor?.name ?? ''}`.trim()} : null),
		(f) => (f.twoJobs && f.actor ? {text: `${f.actor.name} ran the trading desk, and the back office that settled his trades.`, claims: ids(f.twoJobs.claim), visual: `split: front office | back office`} : null),
	],
	institutional: [
		(f) => (f.warning && f.institution && f.actor ? {text: `An internal audit warned ${f.institution.name} about ${f.actor.surname}. Nothing changed.`, claims: ids(f.warning.claim), visual: `document: internal audit`} : null),
		(f) => (f.age && f.institution && f.undetected ? {text: `${f.institution.name} survived ${f.age.phrase}, but nobody was checking one ${f.role ?? 'employee'}.`, claims: ids(f.age.claims, f.undetected.claim), visual: `company: ${f.institution.name}`} : null),
	],
	question: [
		(f) => (f.loss && f.undetected ? {text: `How does one ${f.role ?? 'employee'} lose ${f.loss.raw} without anyone noticing?`, claims: ids(f.loss.claim, f.undetected.claim), visual: `counter ${f.loss.short}`} : null),
		(f) => (f.age && f.sale ? {text: `How does a bank that survived ${f.age.phrase} end up sold for ${f.sale.raw}?`, claims: ids(f.age.claims, f.sale.claim), visual: `counter ${f.sale.short}`} : null),
		(f) => (f.mysteryObject && f.institution ? {text: `What was hiding inside ${possessive(f.institution.name)} account ${f.mysteryObject.ident}?`, claims: ids(f.mysteryObject.claim), visual: `document: account ${f.mysteryObject.ident}`} : null),
	],
	reveal: [
		(f) => (f.mysteryObject && f.actor ? {text: `${possessive(f.actor.surname)} losses sat in ${f.mysteryObject.error ? 'an error account' : 'an account'} numbered ${f.mysteryObject.ident}.`, claims: ids(f.mysteryObject.claim), visual: `document: account ${f.mysteryObject.ident}`} : null),
		(f) => (f.sale && f.sale.buyer && f.institution && f.founded ? {text: `${f.sale.buyer} bought ${f.institution.name}, a bank founded in ${f.founded.year}, for ${f.sale.raw}.`, claims: ids(f.sale.claim, f.founded.claim), visual: `counter ${f.sale.short}`} : null),
	],
	countdown: [
		(f) => {
			const d = f.deadlines[0];
			return d ? {text: `${cap(d.from.phrase.replace(/^the /, 'The '))}. ${cap(numberToWords(d.days))} ${d.days === 1 ? 'day' : 'days'} later, ${d.to.phrase.replace(/^[A-Z][\p{L}-]+ collapsed$/u, 'the bank collapsed')}.`, claims: ids(d.from.claim, d.to.claim), visual: `calendar: ${d.from.date} → ${d.to.date}`} : null;
		},
		(f) => {
			const d = f.deadlines[1];
			return d ? {text: `${cap(d.from.phrase)}. ${cap(numberToWords(d.days))} ${d.days === 1 ? 'day' : 'days'} later, the bank was gone.`, claims: ids(d.from.claim, d.to.claim), visual: `calendar: ${d.from.date} → ${d.to.date}`} : null;
		},
	],
	'in-medias-res': [
		(f) => (f.loss && f.actor && f.place && f.deadlines.some((d) => d.from.phrase.startsWith(f.actor!.surname)) ? {text: `The losses had reached ${f.loss.raw}, and ${f.actor.surname} had already left ${f.place.name}.`, claims: ids(f.loss.claim, f.deadlines.find((d) => d.from.phrase.startsWith(f.actor!.surname))!.from.claim), visual: `map: ${f.place.name}`} : null),
		(f) => (f.kept && f.actor ? {text: `The market was falling, and ${f.actor.surname} kept ${f.kept.clause}.`, claims: ids(f.kept.claim), visual: `lineChart: market falling`} : null),
	],
};

/** Normalised text for de-duplication (lowercase letters/digits, single spaces). */
export function normaliseHookText(text: string): string {
	return stripMarkup(text)
		.toLowerCase()
		.replace(/[’']/g, '')
		.replace(/[^\p{L}\p{N}£$€¥]+/gu, ' ')
		.trim();
}

const distinctNames = (text: string, known: string[]) => [...new Set(extractNames(stripMarkup(text), known).map((n) => n.raw.toLowerCase()))];

/** Claims that support the facts of `text` (first supporting claim per fact), plus the given ones. */
function citedClaims(text: string, given: string[], usable: ClaimLike[]): string[] {
	const out = [...given];
	for (const f of checkTextSupport(text, usable).facts) {
		if (f.kind === 'name' || !f.support.supported) continue;
		if (!f.support.claimIds.some((id) => out.includes(id))) out.push(f.support.claimIds[0]);
	}
	return [...new Set(out)];
}

/**
 * At least 10 genuinely different openings across the ten strategies, built
 * only from usable claims and the episode's names. Candidates with an
 * unsupported fact, a banned opener, more than two proper nouns or more than
 * 22 words are dropped. Order: one per strategy first, then second variants.
 */
export function generateHookCandidates(ctx: StoryContext): Hook[] {
	const sheet = buildFactSheet(ctx);
	const usable = usableClaims(ctx);
	const usableIds = new Set(usable.map((c) => c.id));
	const createdAt = nowIso();
	const byStrategy = new Map<HookStrategy, Hook[]>();
	const seen = new Set<string>();
	for (const strategy of HookStrategyEnum.options) {
		const list: Hook[] = [];
		for (const t of TEMPLATES[strategy]) {
			const d = t(sheet);
			if (!d) continue;
			const text = d.text.replace(/\s+/g, ' ').replace(/\s+([.,:;?!])/g, '$1').trim();
			const key = normaliseHookText(text);
			if (seen.has(key)) continue;
			const words = countWords(text);
			if (words < 5 || words > HOOK_WORDS.max) continue;
			if (distinctNames(text, ctx.knownNames).length > 2) continue;
			if (matchRules(text, BANNED_OPENERS).length) continue;
			if (checkTextSupport(text, usable).unsupported.length) continue;
			const claims = citedClaims(text, d.claims, usable).filter((id) => usableIds.has(id));
			seen.add(key);
			list.push({id: `hk-${shortHash(`${strategy}|${key}`)}`, text, strategy, claims, visual: d.visual, source: 'auto', status: 'candidate', createdAt});
		}
		byStrategy.set(strategy, list);
	}
	const out: Hook[] = [];
	const maxLen = Math.max(0, ...[...byStrategy.values()].map((l) => l.length));
	for (let i = 0; i < maxLen; i++) for (const s of HookStrategyEnum.options) {
		const h = byStrategy.get(s)?.[i];
		if (h) out.push(h);
	}
	return out;
}

/* ================================================================ evaluation */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const r2 = (n: number) => Math.round(n * 100) / 100;
const CRIME_RE = /\b(fraud\w*|stole|stolen|theft|thief|criminal|crook|convicted|guilty|embezzl\w*|launder\w*|scam\w*|con man|swindl\w*)\b/i;
const CONVICTION_RE = /\bpleaded guilty\b|\bconvicted\b|\bsentenced\b|\bfound guilty\b/i;

/** Seconds until the hook's first concrete fact (number, date or name) has been spoken. */
function landingSeconds(text: string, wps: number): number {
	const plain = stripMarkup(text);
	const ends = [
		...extractNumbers(plain).map((n) => n.end ?? n.index + n.raw.length),
		...extractDates(plain).map((d) => d.end ?? d.index + d.raw.length),
		...extractNames(plain).map((n) => n.end ?? n.index + n.raw.length),
	];
	const firstMarker = [...MARKERS.mystery, ...MARKERS.stakes]
		.map((m) => new RegExp(`\\b${m.replace(/\s+/g, '\\s+')}\\b`, 'i').exec(plain))
		.filter((m): m is RegExpExecArray => !!m)
		.map((m) => m.index + m[0].length);
	const end = Math.min(...ends, ...firstMarker, plain.length);
	return estimateSeconds(plain.slice(0, end), wps);
}

/**
 * Score one hook on the ten criteria (HOOK_WEIGHTS), flag rule breaches and
 * explain the result in plain English. A critical flag (unsupported fact,
 * unknown claim, generic intro) makes the hook ineligible.
 */
export function evaluateHook(hook: Hook, ctx: StoryContext): HookEvaluation {
	const text = stripMarkup(hook.text).trim();
	const wps = episodeWps(ctx.episode);
	const words = countWords(text);
	const est = estimateSeconds(text, wps);
	const sentences = splitSentences(text);
	const maxSentenceWords = Math.max(0, ...sentences.map(countWords));
	const usable = usableClaims(ctx);
	const support = checkTextSupport(text, usable);
	const names = distinctNames(text, ctx.knownNames);
	const numbers = extractNumbers(text);
	const dates = extractDates(text);
	const flags: RuleFlag[] = [];
	const add = (rule: string, severity: RuleFlag['severity'], message: string) => flags.push({rule, severity, message});

	for (const r of matchRules(text, BANNED_OPENERS)) {
		if (r.rule === 'hook.date-first') add('hook.date-first', r.severity, r.message);
		else add('hook.banned-opener', r.severity, r.message);
	}
	const dateFirst = flags.some((f) => f.rule === 'hook.date-first');
	for (const f of support.unsupported) add('hook.unsupported-fact', 'critical', `"${f.value}" (${f.kind}) is not supported by any verified or interpretation claim.`);
	const unknown = hook.claims.filter((id) => !ctx.claimById.has(id));
	const unusable = hook.claims.filter((id) => ctx.claimById.has(id) && !USABLE_STATUSES.includes(ctx.claimById.get(id)!.status));
	if (unknown.length) add('hook.unknown-claim', 'critical', `Cited claim id(s) not in the research dossier: ${unknown.join(', ')}.`);
	if (unusable.length) add('hook.unknown-claim', 'critical', `Cited claim(s) are not verified or interpretation: ${unusable.map((id) => `${id} (${ctx.claimById.get(id)!.status})`).join(', ')}.`);
	if (words > HOOK_WORDS.max) add('hook.too-long', 'major', `${words} words — a hook must stay within ${HOOK_WORDS.max} (aim for ${HOOK_WORDS.min}–${HOOK_WORDS.target}).`);
	else if (est > ctx.profile.hookMaxSeconds * 2) add('hook.too-long', 'minor', `About ${est.toFixed(1)} s to say — more than twice the ${ctx.profile.label} hook window (${ctx.profile.hookMaxSeconds} s).`);
	if (names.length > 2) add('hook.too-many-names', names.length > 3 ? 'major' : 'minor', `${names.length} proper nouns (${names.join(', ')}) — keep a hook to two at most.`);
	if (isPassive(text)) add('hook.passive', 'minor', 'Passive voice softens the opening — name who did what.');
	if (numbers.length + dates.length > 2) add('hook.number-overload', numbers.length + dates.length > 3 ? 'major' : 'minor', `${numbers.length + dates.length} numbers/dates in one breath — keep one or two.`);
	if (CRIME_RE.test(text)) {
		const scope = hook.claims.length ? hook.claims.map((id) => ctx.claimById.get(id)).filter((c): c is ClaimLike => !!c) : usable;
		const proven = scope.some((c) => ['conviction', 'sentence', 'plea'].includes(c.legalStage ?? '') || CONVICTION_RE.test(c.claim));
		if (!proven) add('hook.allegation', 'major', 'States wrongdoing as fact, but no cited claim records a conviction, plea or sentence — say "accused of" or "charged with".');
	}

	// ---- criteria
	const crit: Record<HookCriterion, {value: number; reason: string}> = {} as never;
	const fre = fleschReadingEase(text);
	{
		let v = 0.3 + 0.7 * clamp01((fre - 30) / 60);
		if (maxSentenceWords > 14) v -= 0.15;
		if (names.length > 2) v -= 0.2;
		if (numbers.length + dates.length > 2) v -= 0.15;
		if (dateFirst) v -= 0.1;
		crit.comprehension = {value: clamp01(v), reason: `Reading ease ${fre}; longest sentence ${maxSentenceWords} words; ${names.length} proper noun(s).`};
	}
	const markerHits = (['mystery', 'contrast', 'twist', 'stakes', 'emotion'] as const).filter((k) => hasMarker(text, MARKERS[k]).length);
	const singular = /\bone\s+(?:[\p{L}-]+\s+)?(?:man|woman|person|trader|account|banker|broker|employee|insider|clerk|\p{L}+er)\b/iu.test(text);
	const singularPerson = /\b(?:one|a single|a \d+-year-old)\s+(?:[\p{L}-]+\s+)?(?:man|woman|person|trader|banker|broker|employee|insider|clerk|manager)\b/iu.test(text);
	const question = /\?\s*$/.test(text);
	{
		let v = 0.25 + 0.12 * markerHits.length + (question ? 0.15 : 0) + (['mystery', 'contradiction', 'question', 'reveal'].includes(hook.strategy) ? 0.1 : 0) + (singular ? 0.1 : 0);
		if (dateFirst) v -= 0.15;
		crit.intrigue = {value: clamp01(v), reason: markerHits.length ? `Tension cues: ${markerHits.join(', ')}${question ? '; ends on a question' : ''}.` : question ? 'Ends on a question.' : 'Few tension cues — states rather than teases.'};
	}
	const supportedNums = support.facts.filter((f) => f.kind === 'number' && f.support.supported).length;
	const supportedDates = support.facts.filter((f) => f.kind === 'date' && f.support.supported).length;
	const hedges = hasMarker(text, MARKERS.hedge).filter((h) => !['about', 'around'].includes(h));
	{
		let v = 0.2 + (supportedNums ? 0.4 : 0) + (supportedDates ? 0.15 : 0) + (names.length ? 0.15 : 0) + (numbers.some((n) => n.kind === 'identifier') ? 0.1 : 0);
		if (hedges.length) v -= 0.15;
		crit.specificity = {value: clamp01(v), reason: `${supportedNums} documented number(s), ${supportedDates} date(s), ${names.length} name(s)${hedges.length ? `; hedges: ${hedges.join(', ')}` : ''}.`};
	}
	const moneyVals = numbers.filter((n) => n.kind === 'money' && n.value !== null).map((n) => n.value as number);
	const maxMoney = Math.max(0, ...moneyVals);
	const yearsSpan = numbers.some((n) => (n.value ?? 0) >= 100 && /years?\b/i.test(text.slice(n.end ?? n.index, (n.end ?? n.index) + 7))) || dates.some((d) => d.year !== undefined && d.year < 1900);
	{
		let v = 0.15 + (maxMoney >= 1e9 ? 0.35 : maxMoney >= 1e8 ? 0.3 : maxMoney >= 1e6 ? 0.15 : 0) + (moneyVals.some((m) => m <= 10) ? 0.25 : 0) + (yearsSpan ? 0.15 : 0) + (hasMarker(text, [...MARKERS.twist, ...MARKERS.contrast]).length ? 0.15 : 0) + (singularPerson ? 0.1 : 0);
		crit.surprise = {value: clamp01(v), reason: [maxMoney ? `money at scale (${numbers.find((n) => n.value === maxMoney)?.raw})` : '', moneyVals.some((m) => m <= 10) ? 'a tiny price against a huge loss' : '', yearsSpan ? 'centuries of history at stake' : '', singularPerson ? 'one person against an institution' : ''].filter(Boolean).join('; ') || 'no unexpected contrast or magnitude.'};
	}
	{
		const visual = (hook.visual ?? '').toLowerCase();
		const digits = (s: string) => s.match(/\d+/g) ?? [];
		const shared = visual && (digits(text).some((d) => visual.includes(d)) || names.some((n) => visual.includes(n)) || contentWords(text).some((w) => w.length > 3 && visual.includes(w)));
		const concrete = numbers.length > 0 || /\b(account|ledger|document|map|chart|audit|counter)\b/i.test(text) || names.length > 0;
		const v = 0.2 + (visual ? 0.3 : 0) + (shared ? 0.3 : 0) + (concrete ? 0.2 : 0);
		crit.visual = {value: clamp01(v), reason: visual ? `Opening visual "${hook.visual}"${shared ? ' shows the hook\'s key fact' : ' does not echo the hook\'s fact'}.` : 'No suggested opening visual.'};
	}
	const landing = landingSeconds(text, wps);
	{
		const hookMax = ctx.profile.hookMaxSeconds;
		const land = landing <= hookMax ? 1 : clamp01(1 - (landing - hookMax) / hookMax);
		const total = words < 6 ? 0.6 : words <= HOOK_WORDS.target ? 1 : words <= HOOK_WORDS.max ? 1 - (0.6 * (words - HOOK_WORDS.target)) / (HOOK_WORDS.max - HOOK_WORDS.target) : 0.1;
		crit.length = {value: clamp01(0.5 * land + 0.5 * total), reason: `${words} words, ~${est.toFixed(1)} s; first fact lands at ~${landing.toFixed(1)} s (window ${hookMax} s).`};
	}
	{
		const sylPerWord = tokenize(text).reduce((a, t) => a + syllables(t), 0) / Math.max(1, words);
		const spokenRatio = spokenWordCount(text) / Math.max(1, words);
		let v = 1;
		const notes: string[] = [];
		if (isPassive(text)) (v -= 0.25), notes.push('passive');
		if (sylPerWord > 1.7) (v -= 0.15), notes.push(`${sylPerWord.toFixed(2)} syllables/word`);
		if (spokenRatio > 1.5) (v -= 0.15), notes.push('numbers expand when spoken');
		if (sentences.length > 2) (v -= 0.2), notes.push(`${sentences.length} sentences`);
		if (words < 5) (v -= 0.2), notes.push('too short to carry a thought');
		crit.delivery = {value: clamp01(v), reason: notes.length ? `Harder to say: ${notes.join(', ')}.` : 'Speaks cleanly in one breath.'};
	}
	{
		let v: number;
		let reason: string;
		if (support.unsupported.length || unknown.length || unusable.length) {
			v = 0;
			reason = 'Contains a fact or citation the research does not support.';
		} else {
			const checkable = support.facts.filter((f) => f.kind !== 'name');
			const uncited = checkable.filter((f) => !f.support.claimIds.some((id) => hook.claims.includes(id)));
			v = checkable.length ? 1 - Math.min(0.3, 0.1 * uncited.length) : 0.7;
			reason = checkable.length ? `Every fact is documented${uncited.length ? ` (${uncited.length} not cited by the hook's claim list)` : ` (${hook.claims.join(', ')})`}.` : 'States no checkable fact.';
		}
		if (flags.some((f) => f.rule === 'hook.allegation')) v -= 0.4;
		crit.credibility = {value: clamp01(v), reason};
	}
	const payoffClaims = new Set(ctx.scenes.filter((s) => ['turn', 'consequence', 'payoff'].includes(s.role)).flatMap((s) => s.claims));
	{
		const subj = new Set(contentWords(`${ctx.episode.meta.subject ?? ''} ${ctx.episode.meta.title ?? ''}`));
		const hits = [...new Set(contentWords(text))].filter((w) => subj.has(w)).length;
		const keyNames = ctx.knownNames.slice(0, 3).map((n) => n.toLowerCase());
		const nameHit = names.some((n) => keyNames.some((k) => k.includes(n) || n.includes(k.split(' ').pop()!)));
		const payoffHit = hook.claims.some((id) => payoffClaims.has(id));
		const v = 0.2 + Math.min(0.4, 0.2 * hits) + (nameHit ? 0.2 : 0) + (payoffHit ? 0.2 : 0);
		crit.relevance = {value: clamp01(v), reason: `${hits} subject word(s)${nameHit ? ', names a central figure' : ''}${payoffHit ? ', points at the payoff' : ''}.`};
	}
	{
		const later = ctx.scenes.filter((s) => s.hasNarration && ['turn', 'consequence', 'payoff', 'escalation'].includes(s.role)).map((s) => s.text).join(' ');
		const laterWords = new Set(contentWords(later));
		const answered = contentWords(text).some((w) => w.length > 3 && laterWords.has(w)) || hook.claims.some((id) => payoffClaims.has(id));
		const resolvesItself = /\bbecause\b|\bso that\b/i.test(text);
		let v = question ? 0.9 : hasMarker(text, MARKERS.mystery).length ? 0.8 : hasMarker(text, MARKERS.contrast).length || hook.strategy === 'contradiction' ? 0.75 : hook.strategy === 'countdown' ? 0.7 : singular ? 0.65 : 0.4;
		if (resolvesItself) v -= 0.2;
		if (answered) v += 0.1;
		crit.openLoop = {value: clamp01(v), reason: `${question ? 'Asks a question' : v >= 0.65 ? 'Leaves a "how?" open' : 'Little left unanswered'}${answered ? ' that the rest of the video answers' : '; the script may not answer it'}.`};
	}

	const criteria: CriterionScore[] = (Object.keys(HOOK_WEIGHTS) as HookCriterion[]).map((c) => ({criterion: c, value: r2(crit[c].value), weight: HOOK_WEIGHTS[c], reason: crit[c].reason}));
	const raw = criteria.reduce((a, c) => a + c.value * c.weight, 0) * 100;
	const penalty = flags.reduce((a, f) => a + FLAG_PENALTY[f.severity], 0);
	const total = Math.max(0, Math.min(100, Math.round(raw - penalty)));
	const eligible = !flags.some((f) => f.severity === 'critical');
	const strengths = criteria.filter((c) => c.value >= 0.75).sort((a, b) => b.value * b.weight - a.value * a.weight).map((c) => `${c.criterion}: ${c.reason}`);
	const weaknesses = [...flags.map((f) => f.message), ...criteria.filter((c) => c.value <= 0.45).map((c) => `${c.criterion}: ${c.reason}`)];
	const best = criteria.filter((c) => c.value >= 0.75).sort((a, b) => b.value * b.weight - a.value * a.weight).slice(0, 2).map((c) => c.criterion);
	const worst = [...criteria].sort((a, b) => a.value - b.value)[0];
	const explanation = [
		`${STRATEGY_LABEL[hook.strategy]} hook, ${words} words (~${est.toFixed(1)} s), scoring ${total}/100.`,
		best.length ? `Strongest on ${best.join(' and ')}.` : '',
		worst && worst.value < 0.6 ? `Weakest on ${worst.criterion} — ${worst.reason.replace(/\.$/, '')}.` : '',
		eligible ? '' : `Not eligible: ${flags.filter((f) => f.severity === 'critical').map((f) => f.message).join(' ')}`,
		eligible && flags.some((f) => f.severity === 'major') ? `Held back by: ${flags.filter((f) => f.severity === 'major').map((f) => f.rule).join(', ')}.` : '',
	]
		.filter(Boolean)
		.join(' ');
	return {hookId: hook.id, criteria, total, rank: 0, flags, strengths, weaknesses, explanation, words, estSeconds: est, eligible};
}

/**
 * Evaluate and rank: eligible first, then total (desc), then fewer words,
 * then text. The recommendation is the best eligible hook without a major
 * flag (else the best eligible hook); null when none is eligible.
 */
export function rankHooks(hooks: Hook[], ctx: StoryContext): {evaluations: HookEvaluation[]; recommendation: {hookId: string; reason: string} | null} {
	const byId = new Map(hooks.map((h) => [h.id, h]));
	const evals = hooks.map((h) => evaluateHook(h, ctx));
	evals.sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.total - a.total || a.words - b.words || byId.get(a.hookId)!.text.localeCompare(byId.get(b.hookId)!.text) || a.hookId.localeCompare(b.hookId));
	evals.forEach((e, i) => (e.rank = i + 1));
	const pick = evals.find((e) => e.eligible && !e.flags.some((f) => f.severity === 'major' || f.severity === 'critical')) ?? evals.find((e) => e.eligible);
	if (!pick) return {evaluations: evals, recommendation: null};
	const h = byId.get(pick.hookId)!;
	const top = pick.criteria.filter((c) => c.value >= 0.75).sort((a, b) => b.value * b.weight - a.value * a.weight).slice(0, 3).map((c) => c.criterion);
	const reason = `Best eligible hook (${pick.total}/100, ${STRATEGY_LABEL[h.strategy].toLowerCase()}): ${top.length ? `strong ${top.join(', ')}` : 'the most balanced scores'}; every fact is backed by ${h.claims.join(', ') || 'the research'}.${pick.flags.length ? ` Watch: ${pick.flags.map((f) => f.rule).join(', ')}.` : ''}`;
	return {evaluations: evals, recommendation: {hookId: pick.hookId, reason}};
}

/** Brief for an AI assistant: strategies, banned openers, usable claims and the required JSON shape. */
export function hookPrompt(ctx: StoryContext): {system: string; prompt: string} {
	const usable = usableClaims(ctx);
	const system = [
		'You write opening lines (hooks) for INTERESTING TRADES, a faceless YouTube Shorts channel of documented financial-history stories (documentary, not investment advice).',
		'Integrity rules (non-negotiable): use ONLY facts stated in the research claims provided. Never invent figures, dates, names, quotes or outcomes. Distinguish allegation, charge and conviction.',
		'Every hook lists the ids of the claims that support each fact it states. Neutral glue words are fine; new facts are not.',
		'Style: natural spoken British English, 8–16 words (22 maximum), one idea, at most two proper nouns, active voice, no hedging.',
		'Reply with JSON only.',
	].join('\n');
	const banned = ['"Today we\'re going to talk about…"', '"In this video…"', '"This is the story of…"', '"Have you ever wondered…"', '"Did you know…"', '"One of the most famous…"', 'any date-first opening such as "In 1995, …" or "On 23 February, …"'];
	const prompt = [
		`Episode: ${ctx.episode.meta.title}`,
		`Subject: ${ctx.episode.meta.subject ?? ''}`,
		'',
		'Write 10 genuinely different hooks, one per strategy:',
		...HookStrategyEnum.options.map((s) => `- ${s}: ${STRATEGY_HINT[s]}`),
		'',
		`Never open with: ${banned.join('; ')}.`,
		'',
		'Usable research claims (id — text):',
		...usable.map((c) => `- ${c.id} — ${stripMarkup(c.claim)}${c.legalStage ? ` [legal stage: ${c.legalStage}]` : ''}`),
		'',
		'Return exactly this JSON shape:',
		'{"hooks": [{"text": "…", "strategy": "consequence", "claims": ["C01"], "visual": "counter £827M"}]}',
		`strategy must be one of: ${HookStrategyEnum.options.join(', ')}. visual is a short suggested first shot (e.g. "counter £827M", "document: account 88888").`,
	].join('\n');
	return {system, prompt};
}

const STRATEGY_HINT: Record<HookStrategy, string> = {
	consequence: 'lead with the extraordinary consequence',
	mystery: 'something that does not initially make sense',
	contradiction: 'two documented facts that appear incompatible',
	money: 'the financial magnitude first',
	character: 'an extraordinary person or decision',
	institutional: 'how an organisation failed',
	question: 'a genuinely compelling question the video answers',
	reveal: 'a surprising documented fact',
	countdown: 'an impending event or deadline',
	'in-medias-res': 'start at the most dramatic moment',
};
