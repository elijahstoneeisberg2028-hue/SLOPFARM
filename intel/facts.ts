/**
 * Story Intelligence — fact extraction and claim-support matching.
 *
 * This is the INTEGRITY core: hooks, titles, script versions and thumbnails
 * are checked against the research dossier with `checkTextSupport` /
 * `findSupport`. Every number, date, name and quotation stated on screen must
 * be contained in a research claim whose status is usable (`USABLE_STATUSES`).
 *
 * Positions (`index`, `end`) refer to the MARKUP-STRIPPED text.
 * Isomorphic and deterministic (no Node APIs, no randomness).
 */
import type {FactItem} from './schema';
import {COUNT_NOUN_AFTER, monthIndex, stripMarkup, tokenSpans} from './text';

/* ================================================================ types */

export interface ExtractedNumber {
	/** The number as written, without qualifier words ("£827 million", "twice", "6½"). */
	raw: string;
	/** Absolute value (scale applied: "£827 million" → 827000000); null when unparseable. */
	value: number | null;
	kind: 'money' | 'percent' | 'count' | 'ratio' | 'fraction' | 'ordinal' | 'age' | 'identifier' | 'other';
	/** ISO 4217 code for money (GBP, USD, EUR, JPY …). */
	currency?: string;
	/** Multiplier of a scale word/suffix ("million" → 1e6). */
	scale?: number;
	qualifier?: 'more-than' | 'less-than' | 'about' | 'exactly';
	/** Start offset of `raw` in the markup-stripped text. */
	index: number;
	/** End offset (exclusive) of `raw`. */
	end?: number;
	/** Offset where the qualifier phrase starts ("more than £200 million"), when there is one. */
	qualifierIndex?: number;
	/** Decimal places as written (precision for rounding tolerance). */
	decimals?: number;
}

export interface ExtractedDate {
	/** As written ("23 February", "the 1990s", "Friday 24 February"). */
	raw: string;
	year?: number;
	month?: number;
	day?: number;
	index: number;
	end?: number;
	/** true for decades ("the 1990s" → year 1990, decade true). */
	decade?: boolean;
}

export interface ExtractedName {
	raw: string;
	kind: 'person' | 'org' | 'place' | 'other';
	index: number;
	end?: number;
}

export interface ClaimLike {
	id: string;
	claim: string;
	evidence?: string;
	status: string;
	category?: string;
	value?: number;
	unit?: string;
	historicalDate?: string;
	context?: string;
	caveats?: string;
	discrepancy?: string;
	legalStage?: string;
}

export interface Support {
	/** true when at least one claim with an allowed status contains the fact. */
	supported: boolean;
	/**
	 * When supported: the ALLOWED claims that contain the fact (safe to cite).
	 * When not supported: claims that contain the fact but whose status is not
	 * allowed (diagnostics only — never cite these).
	 */
	claimIds: string[];
	/** Statuses of `claimIds`, index-aligned. */
	statuses: string[];
	reason: string;
}

/** Claim statuses whose content may be stated on screen under the strict research gate. */
export const USABLE_STATUSES: readonly string[] = Object.freeze(['verified', 'interpretation']);

/* ================================================================ shared lexicon */

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_ABBR = ['Sept', 'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Capture group: a month name (Title or UPPER case), or an abbreviation with an optional dot. */
const MONTH_GROUP = `((?:${[...MONTH_NAMES, ...MONTH_NAMES.map((m) => m.toUpperCase())].join('|')})\\b|(?:${[...MONTH_ABBR, ...MONTH_ABBR.map((m) => m.toUpperCase())].join('|')})\\b\\.?)`;
const WEEKDAY = '(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|(?:MON|TUES|WEDNES|THURS|FRI|SATUR|SUN)DAY),?';
const MONTH_SET = new Set(MONTH_NAMES.map((m) => m.toLowerCase()));
const WEEKDAY_SET = new Set(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

const SMALL_NUMBERS: Record<string, number> = {
	one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
	thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
	thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};
const SMALL_NUMBER_ALT = Object.keys(SMALL_NUMBERS).join('|');

const CURRENCY_SYMBOL: Record<string, string> = {'£': 'GBP', $: 'USD', 'US$': 'USD', '€': 'EUR', '¥': 'JPY', RM: 'MYR'};
const CURRENCY_WORD: Record<string, string> = {
	pound: 'GBP', pounds: 'GBP', sterling: 'GBP', dollar: 'USD', dollars: 'USD', euro: 'EUR', euros: 'EUR', yen: 'JPY',
	francs: 'CHF', marks: 'DEM', ringgit: 'MYR', 'deutsche marks': 'DEM', 'pounds sterling': 'GBP',
};
const SCALE: Record<string, number> = {k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, tn: 1e12, trillion: 1e12};
const FRACTION_CHAR: Record<string, number> = {'½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3};

const parseNum = (s: string) => Number(s.replace(/,/g, ''));
const decimalsOf = (s: string) => {
	const m = /\.(\d+)/.exec(s);
	return m ? m[1].length : 0;
};

interface Span {
	start: number;
	end: number;
}
const overlaps = (spans: Span[], start: number, end: number) => spans.some((s) => start < s.end && end > s.start);

/* ================================================================ dates */

/**
 * Dates in the text: "23 February", "2 March 1995", "February 1995", "Feb. 23, 1995",
 * "1995", "1762", "the 1990s" (decade → year 1990), "Friday 24 February", ISO "1995-02-23".
 * Money, counts with separators ("4,000"), percentages and identifiers are never years.
 */
export function extractDates(text: string): ExtractedDate[] {
	const plain = stripMarkup(text);
	const out: ExtractedDate[] = [];
	const taken: Span[] = [];
	const add = (start: number, end: number, d: Omit<ExtractedDate, 'raw' | 'index' | 'end'>) => {
		if (overlaps(taken, start, end)) return;
		taken.push({start, end});
		out.push({raw: plain.slice(start, end), ...d, index: start, end});
	};
	const validDay = (d: number) => d >= 1 && d <= 31;

	// ISO dates.
	for (const m of plain.matchAll(/(?<![\d.])\b(\d{4})-(\d{2})(?:-(\d{2}))?\b(?!-?\d)/g)) {
		const month = Number(m[2]);
		const day = m[3] ? Number(m[3]) : undefined;
		if (month < 1 || month > 12 || (day !== undefined && !validDay(day))) continue;
		add(m.index!, m.index! + m[0].length, {year: Number(m[1]), month, ...(day ? {day} : {})});
	}
	// Day Month [Year]: "23 February", "Friday 24 February 1995", "the 23rd of February".
	const dm = new RegExp(`(?:${WEEKDAY}\\s+)?(?:the\\s+)?(?<![\\d.,£$€¥])\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_GROUP}(?:,?\\s+(\\d{4})\\b)?`, 'g');
	for (const m of plain.matchAll(dm)) {
		const day = Number(m[1]);
		const month = monthIndex(m[2]);
		if (!month || !validDay(day)) continue;
		add(m.index!, m.index! + m[0].length, {day, month, ...(m[3] ? {year: Number(m[3])} : {})});
	}
	// Month Day[, Year]: "February 23", "Feb. 23, 1995".
	const md = new RegExp(`(?:${WEEKDAY}\\s+)?${MONTH_GROUP}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d|,\\d{3})\\b(?:,?\\s+(\\d{4})\\b)?`, 'g');
	for (const m of plain.matchAll(md)) {
		const day = Number(m[2]);
		const month = monthIndex(m[1]);
		if (!month || !validDay(day)) continue;
		add(m.index!, m.index! + m[0].length, {day, month, ...(m[3] ? {year: Number(m[3])} : {})});
	}
	// Month Year: "February 1995".
	for (const m of plain.matchAll(new RegExp(`${MONTH_GROUP},?\\s+(\\d{4})\\b`, 'g'))) {
		const month = monthIndex(m[1]);
		if (!month) continue;
		add(m.index!, m.index! + m[0].length, {month, year: Number(m[2])});
	}
	// Decades: "the 1990s", "the early 1990s".
	for (const m of plain.matchAll(/\b(?:the\s+)?(?:(?:early|mid|late)[\s-]+)?(1[1-9]|20)(\d)0s\b/gi)) {
		add(m.index!, m.index! + m[0].length, {year: Number(m[1]) * 100 + Number(m[2]) * 10, decade: true});
	}
	// Bare years.
	const yr = /(?<![\d£$€¥.,/:\-])\b(1[1-9]\d{2}|20\d{2})\b(?!\d|,\d|\.\d|-\d|\s?%|\s?(?:per\s?cent|percent|million|billion|thousand|trillion|bn|tn|mn)\b|[mkMK]\b|-year)/g;
	for (const m of plain.matchAll(yr)) {
		const start = m.index!;
		const end = start + m[0].length;
		const before = plain.slice(Math.max(0, start - 12), start).toLowerCase();
		if (/(?:account|no\.?|number|#)\s*$/.test(before)) continue;
		if (/(?:nikkei|ftse|dax|s&p|index)\s*$/.test(before)) continue;
		if (COUNT_NOUN_AFTER.test(plain.slice(end, end + 16).toLowerCase())) continue;
		add(start, end, {year: Number(m[1])});
	}
	return out.sort((a, b) => a.index - b.index);
}

/* ================================================================ numbers */

const QUALIFIER_BEFORE =
	/(?:^|[^\p{L}])(more than|over|in excess of|upwards of|at least|exceeded|exceeding|exceeds|above|less than|under|fewer than|below|up to|at most|about|around|approximately|approx\.?|roughly|nearly|almost|some|close to|an estimated|estimated|exactly|precisely|≈|~)\s*$/iu;

function qualifierFor(phrase: string): ExtractedNumber['qualifier'] {
	const p = phrase.toLowerCase();
	if (/^(?:more than|over|in excess of|upwards of|at least|exceeded|exceeding|exceeds|above)$/.test(p)) return 'more-than';
	if (/^(?:less than|under|fewer than|below|up to|at most)$/.test(p)) return 'less-than';
	if (/^(?:exactly|precisely)$/.test(p)) return 'exactly';
	return 'about';
}

/**
 * Numbers in the text, typed. Years and day numbers belong to dates and are
 * excluded. "£827 million" → money 827e6 GBP (scale 1e6); "£20M+" → money,
 * qualifier more-than; "6½ years" → fraction 6.5; "88888" → identifier;
 * "4,000" → count; "60 per cent" → percent; "more than twice" → ratio 2
 * (more-than); "28-year-old" → age 28.
 */
export function extractNumbers(text: string): ExtractedNumber[] {
	const plain = stripMarkup(text);
	const taken: Span[] = extractDates(plain).map((d) => ({start: d.index, end: d.end ?? d.index + d.raw.length}));
	const out: ExtractedNumber[] = [];
	const add = (start: number, end: number, n: Omit<ExtractedNumber, 'raw' | 'index' | 'end'>) => {
		if (overlaps(taken, start, end)) return;
		taken.push({start, end});
		const q = /([≈~])\s*$/.exec(plain.slice(Math.max(0, start - 3), start));
		const before = QUALIFIER_BEFORE.exec(plain.slice(Math.max(0, start - 24), start));
		const after = plain.slice(end, end + 12);
		const rec: ExtractedNumber = {raw: plain.slice(start, end), ...n, index: start, end};
		if (!rec.qualifier) {
			if (before) {
				rec.qualifier = qualifierFor(before[1]);
				rec.qualifierIndex = Math.max(0, start - before[0].length + before[0].indexOf(before[1]));
			} else if (q) {
				rec.qualifier = 'about';
				rec.qualifierIndex = start - (plain.slice(Math.max(0, start - 3), start).length - q.index!);
			} else if (/^\s*(?:or more|plus)\b/i.test(after)) rec.qualifier = 'more-than';
		}
		out.push(rec);
	};

	// Money with a symbol: £827 million, £1, $1.4bn, $2.3BN (thumbnails use capitals), £20M+, US$5, RM42.5 billion (ringgit).
	for (const m of plain.matchAll(/(US\$|(?<!\p{L})RM(?=\s?\d)|[£$€¥])\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?:\s?([bB][nN]|[tT][nN]|[mM][nN]|[mMkKbB]|thousand|million|billion|trillion)(?![\p{L}\d]))?(\+)?/gu)) {
		const mant = parseNum(m[2] + (m[3] ?? ''));
		const scale = m[4] ? SCALE[m[4].toLowerCase()] : undefined;
		add(m.index!, m.index! + m[0].length, {
			value: mant * (scale ?? 1),
			kind: 'money',
			currency: CURRENCY_SYMBOL[m[1]],
			...(scale ? {scale} : {}),
			...(m[5] ? {qualifier: 'more-than' as const} : {}),
			decimals: decimalsOf(m[3] ?? ''),
		});
	}
	// Money with a currency word: "660 million pounds".
	for (const m of plain.matchAll(/(?<![\p{L}\d.,])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?:\s?(thousand|million|billion|trillion|bn|mn|m)\b)?\s+(pounds sterling|deutsche marks|pounds?|sterling|dollars?|euros?|yen|francs|marks|ringgit)\b/giu)) {
		const scale = m[3] ? SCALE[m[3].toLowerCase()] : undefined;
		add(m.index!, m.index! + m[0].length, {
			value: parseNum(m[1] + (m[2] ?? '')) * (scale ?? 1),
			kind: 'money',
			currency: CURRENCY_WORD[m[4].toLowerCase()],
			...(scale ? {scale} : {}),
			decimals: decimalsOf(m[2] ?? ''),
		});
	}
	// Percentages.
	for (const m of plain.matchAll(/(?<![\p{L}\d.,])(\d+(?:\.\d+)?)\s?(?:%|per\s?cent\b|percent\b)/gu)) {
		add(m.index!, m.index! + m[0].length, {value: Number(m[1]), kind: 'percent', decimals: decimalsOf(m[1])});
	}
	// Ages.
	for (const m of plain.matchAll(/(?<![\p{L}\d.,])(\d{1,3})-year-old\b|\baged\s+(\d{1,3})\b|(?<![\p{L}\d.,])(\d{1,3})\s+years?\s+old\b/gu)) {
		const n = Number(m[1] ?? m[2] ?? m[3]);
		const numStart = m[2] ? m.index! + m[0].indexOf(m[2]) : m.index!;
		add(m[2] ? numStart : m.index!, m.index! + m[0].length, {value: n, kind: 'age'});
	}
	// Fractions: "6½", "½", "six and a half", "6 and a half".
	for (const m of plain.matchAll(/(?<![\p{L}\d.,])(\d+)?\s?([½¼¾⅓⅔])/gu)) {
		const start = m[1] ? m.index! : m.index! + m[0].indexOf(m[2]);
		add(start, m.index! + m[0].length, {value: (m[1] ? Number(m[1]) : 0) + FRACTION_CHAR[m[2]], kind: 'fraction', decimals: 1});
	}
	const spelledFraction = new RegExp(`\\b(${SMALL_NUMBER_ALT}|\\d+)[\\s-]+and[\\s-]+a[\\s-]+(half|quarter)\\b`, 'giu');
	for (const m of plain.matchAll(spelledFraction)) {
		const whole = /\d/.test(m[1]) ? Number(m[1]) : SMALL_NUMBERS[m[1].toLowerCase()];
		add(m.index!, m.index! + m[0].length, {value: whole + (m[2].toLowerCase() === 'half' ? 0.5 : 0.25), kind: 'fraction', decimals: 1});
	}
	// Ratios: twice, double(d), triple(d), "three times", "2.4 times", "3x", "tenfold".
	const ratio = new RegExp(
		`\\b(?:(twice|doubled?|tripled?|quadrupled?)|(${SMALL_NUMBER_ALT}|\\d+(?:\\.\\d+)?)\\s*(?:times\\b|x(?![\\p{L}\\d]))|(\\d+(?:\\.\\d+)?|${SMALL_NUMBER_ALT})-?fold\\b)`,
		'giu',
	);
	for (const m of plain.matchAll(ratio)) {
		let value: number;
		if (m[1]) value = /^twice|^doubl/i.test(m[1]) ? 2 : /^tripl/i.test(m[1]) ? 3 : 4;
		else {
			const w = (m[2] ?? m[3]).toLowerCase();
			value = /\d/.test(w) ? Number(w) : SMALL_NUMBERS[w];
		}
		add(m.index!, m.index! + m[0].length, {value, kind: 'ratio', decimals: decimalsOf(m[2] ?? m[3] ?? '')});
	}
	// Ordinals: 3rd, 21st.
	for (const m of plain.matchAll(/(?<![\p{L}\d.,])(\d+)(?:st|nd|rd|th)\b/gu)) {
		add(m.index!, m.index! + m[0].length, {value: Number(m[1]), kind: 'ordinal'});
	}
	// Identifiers: "account 88888", "No. 5", and bare 5+ digit runs without separators.
	for (const m of plain.matchAll(/\b(?:account|no\.|number|#)\s*(\d+)\b(?![.,]\d)/giu)) {
		const s = m.index! + m[0].lastIndexOf(m[1]);
		add(s, s + m[1].length, {value: Number(m[1]), kind: 'identifier'});
	}
	for (const m of plain.matchAll(/(?<![\p{L}\d.,£$€¥])\d{5,}(?![\d.,]\d|\p{L})/gu)) {
		add(m.index!, m.index! + m[0].length, {value: Number(m[0]), kind: 'identifier'});
	}
	// Counts (with optional scale): "4,000", "19,684", "1.5 million", "11".
	for (const m of plain.matchAll(/(?<![\p{L}\d.,£$€¥])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?:\s?(thousand|million|billion|trillion|bn|tn|mn|[mk])(?![\p{L}\d]))?(\+)?(?![\p{L}\d])/gu)) {
		const scale = m[3] ? SCALE[m[3].toLowerCase()] : undefined;
		add(m.index!, m.index! + m[0].length, {
			value: parseNum(m[1] + (m[2] ?? '')) * (scale ?? 1),
			kind: 'count',
			...(scale ? {scale} : {}),
			...(m[4] ? {qualifier: 'more-than' as const} : {}),
			decimals: decimalsOf(m[2] ?? ''),
		});
	}
	return out.sort((a, b) => a.index - b.index);
}

/* ================================================================ names */

/** Words that make a capitalised sequence an organisation. */
const ORG_WORDS = new Set(
	('Bank Banks Barings Inc Inc. Ltd Ltd. Group Exchange Corporation Corp Corp. Brothers Securities Capital Fund Funds Trust Commission Court ' +
		'Treasury Parliament Reserve Futures Holdings Partners PLC Plc plc Company Co Co. LLC LLP Associates Ministry Agency Authority Board ' +
		'Bureau Department Institute University Investments Management Insurance Markets Bancorp Airlines Motors Industries Enterprises ' +
		'Times Journal Post News Gazette Telegraph Party Congress Senate Government Police Office Council Society Federal Bourse SIMEX ING').split(/\s+/),
);
/** Words that make a capitalised sequence a non-person, non-org thing (events, works, indices). */
const OTHER_WORDS = new Set(
	('Purchase Earthquake Crisis Crash War Act Panic Bubble Affair Scandal Index Average Accord Agreement Treaty Report Inquiry Prize ' +
		'Award Plan Fire Revolution Depression Recession Monday Tuesday Wednesday Thursday Friday Saturday Sunday Christmas Easter').split(/\s+/),
);
const PERSON_TITLES = new Set(
	('Mr Mr. Mrs Mrs. Ms Ms. Dr Dr. Sir Lord Lady Dame Judge Justice President Chancellor Governor Senator Chairman Prof Prof. Professor ' +
		'King Queen Prince Princess Baron Baroness Count Countess Captain General').split(/\s+/),
);
/** Small gazetteer: countries, regions and major financial cities. */
const PLACES = new Set(
	(
		'Afghanistan|Argentina|Australia|Austria|Bahamas|Belgium|Bermuda|Brazil|Britain|Great Britain|Canada|Cayman Islands|Chile|China|Colombia|Cyprus|' +
		'Denmark|Egypt|England|Estonia|Europe|Finland|France|Germany|Greece|Hong Kong|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Israel|Italy|' +
		'Japan|Kenya|Korea|South Korea|North Korea|Kuwait|Lebanon|Liechtenstein|Luxembourg|Malaysia|Malta|Mexico|Monaco|Netherlands|Holland|New Zealand|' +
		'Nigeria|Norway|Pakistan|Panama|Peru|Philippines|Poland|Portugal|Qatar|Romania|Russia|Saudi Arabia|Scotland|Singapore|South Africa|Spain|' +
		'Sweden|Switzerland|Taiwan|Thailand|Turkey|Ukraine|United Arab Emirates|UAE|United Kingdom|UK|U.K.|United States|US|U.S.|USA|U.S.A.|America|' +
		'Venezuela|Vietnam|Wales|Zimbabwe|Asia|Africa|Latin America|Middle East|Scandinavia|' +
		'London|New York|Tokyo|Osaka|Kobe|Hyogo|Frankfurt|Paris|Zurich|Geneva|Chicago|Boston|Shanghai|Beijing|Shenzhen|Sydney|Melbourne|Toronto|' +
		'Amsterdam|Kuala Lumpur|Mumbai|Dubai|Edinburgh|Washington|Los Angeles|San Francisco|Milan|Madrid|Brussels|Seoul|Moscow|Vienna|Stockholm|' +
		'Copenhagen|Oslo|Dublin|Lisbon|Rome|Berlin|Munich|Bangkok|Jakarta|Manila|Taipei|Mexico City|Buenos Aires|Sao Paulo|Johannesburg|Lagos|' +
		'Nairobi|Cairo|Istanbul|Athens|Reykjavik|Las Vegas|Miami|Houston|Dallas|Atlanta|Detroit|Philadelphia|Manhattan|Wall Street|Silicon Valley|' +
		'Watford|Kent|Surrey|City of London|Canary Wharf|Mayfair|Westminster'
	).split('|'),
);
/** Demonyms, so "Britain" is supported by a claim saying "British". */
const DEMONYMS: Record<string, string[]> = {
	britain: ['british'], 'great britain': ['british'], 'united kingdom': ['british', 'uk', 'britain'], uk: ['british', 'united kingdom', 'britain'],
	england: ['english'], scotland: ['scottish'], wales: ['welsh'], ireland: ['irish'], japan: ['japanese'], singapore: ['singaporean'],
	germany: ['german'], france: ['french'], america: ['american', 'united states', 'us'], 'united states': ['american', 'us', 'america'],
	us: ['american', 'united states', 'america'], china: ['chinese'], switzerland: ['swiss'], netherlands: ['dutch'], holland: ['dutch'],
	italy: ['italian'], spain: ['spanish'], russia: ['russian'], malaysia: ['malaysian'], iceland: ['icelandic'], india: ['indian'],
};
/** Capitalised words that are not names when they start a sentence (or anywhere, for the first group). */
const NEVER_NAMES = new Set(['I', 'OK', 'TV', 'CEO', 'CFO', 'AM', 'PM', 'A.M.', 'P.M.']);
const CONNECTORS = new Set(['of', 'de', 'von', 'van', 'der', 'den', 'du', 'la', 'le', 'da', 'di', 'del', '&', 'and']);

const SENTENCE_STOP = new Set(
	('a an the and or but nor so yet for of to in on at by from with into over under about after before then when while as if it its he she they ' +
		'we you i his her their our your this that these those there here what which who why how where nothing everything nobody everyone ' +
		'someone something no not one two three four five six seven eight nine ten first last next once later now today yesterday ' +
		'by during until since because although though however meanwhile still even just only also instead within inside outside').split(/\s+/),
);

interface Tok {
	text: string;
	start: number;
	end: number;
	/** Position in the token list. */
	index: number;
}

const cleanName = (s: string) => s.replace(/['’]s$/i, '').replace(/['’]$/, '').trim();
/** Capitalised: starts with a capital, or digits then a capital ("1MDB"). */
const isCap = (t: string) => /^\d*\p{Lu}/u.test(t);
const isAcronym = (t: string) => /^(?:\p{Lu}{2,6}|(?:\p{Lu}\.){2,})$/u.test(t);

/** Classify one candidate name without context. */
function classify(name: string, knownKinds: Map<string, ExtractedName['kind']>): ExtractedName['kind'] {
	const n = cleanName(name);
	const lower = n.toLowerCase();
	const k = knownKinds.get(lower);
	if (k) return k;
	const toks = n.split(/\s+/);
	if (PLACES.has(n) || PLACES.has(n.replace(/^The\s+/i, ''))) return 'place';
	if (toks.some((t) => ORG_WORDS.has(t) || ORG_WORDS.has(cleanName(t)))) return 'org';
	if (PERSON_TITLES.has(toks[0])) return 'person';
	if (toks.some((t) => OTHER_WORDS.has(t))) return 'other';
	if (toks.length === 1 && isAcronym(toks[0])) return 'org';
	if (toks.length >= 2 && toks.length <= 4 && toks.every((t) => /^\p{Lu}[\p{Ll}'’-]+\.?$/u.test(t) || /^\p{Lu}\.$/u.test(t))) {
		if (toks.every((t) => PLACES.has(t))) return 'place';
		return 'person';
	}
	return 'other';
}

/** Parse "kind:Name" hints in `known` (kinds person/org/place/other); plain strings are names without a kind. */
function knownIndex(known: string[] | undefined): {names: string[]; kinds: Map<string, ExtractedName['kind']>; tokens: Set<string>} {
	const names: string[] = [];
	const kinds = new Map<string, ExtractedName['kind']>();
	const tokens = new Set<string>();
	for (const raw of known ?? []) {
		const m = /^(person|org|place|other):(.*)$/.exec(raw);
		const name = cleanName((m ? m[2] : raw).trim());
		if (!name) continue;
		names.push(name);
		const kind = (m?.[1] as ExtractedName['kind'] | undefined) ?? classify(name, new Map());
		kinds.set(name.toLowerCase(), kind);
		const toks = name.split(/\s+/).filter((t) => isCap(t) && !CONNECTORS.has(t.toLowerCase()));
		for (const t of toks) tokens.add(t.toLowerCase());
		// Surname and first name of a known person are the same person.
		if (kind === 'person' && toks.length >= 2) {
			const last = toks[toks.length - 1].toLowerCase();
			if (!kinds.has(last)) kinds.set(last, 'person');
		}
	}
	return {names, kinds, tokens};
}

/**
 * Proper names in the text: capitalised sequences (sentence-initial common
 * words skipped), organisations (suffix heuristics + acronyms), places
 * (built-in gazetteer) and persons (titles, two+ capitalised tokens, surnames
 * of persons seen earlier). `known` names (e.g. visuals' person.name /
 * company.name, optionally prefixed "person:", "org:", "place:") are always
 * recognised and improve classification.
 */
export function extractNames(text: string, known?: string[]): ExtractedName[] {
	const plain = stripMarkup(text);
	const hasLower = /\p{Ll}/u.test(plain);
	const K = knownIndex(known);
	const toks: Tok[] = tokenSpans(plain)
		// Re-join a digit prefix the tokenizer split off: "1MDB" is one name, not "1" + "MDB".
		.map((t, k, all) => {
			const prev = all[k - 1];
			const afterDigit = !!prev && prev.end === t.start && /\d$/.test(prev.text);
			// A scale suffix glued to a number ("$1BN", "£20M") is part of the number, not a name.
			if (afterDigit && /^(?:BN|MN|TN|[MKB])$/i.test(t.text)) return null;
			return afterDigit && /^\d+$/.test(prev.text) && /^\p{Lu}/u.test(t.text) ? {text: prev.text + t.text, start: prev.start, end: t.end} : t;
		})
		.filter((t): t is {text: string; start: number; end: number} => !!t && /\p{L}/u.test(t.text))
		.map((t, k) => ({...t, index: k}));
	// Words that appear capitalised somewhere not at a sentence start (proper-noun evidence).
	const sentenceInitial = (i: number) => {
		const before = plain.slice(0, toks[i].start).replace(/["'“‘(\[\s]+$/u, '');
		return before.length === 0 || /[.!?:\n]$/.test(before);
	};
	const midCaps = new Set<string>();
	toks.forEach((t, i) => {
		if (isCap(t.text) && !sentenceInitial(i)) midCaps.add(cleanName(t.text).toLowerCase());
	});
	const joinable = (a: {end: number}, b: {start: number}) => /^\s+$|^\s*&\s*$/.test(plain.slice(a.end, b.start)) || a.end === b.start;

	// Group consecutive capitalised tokens (with internal connectors).
	const groups: Tok[][] = [];
	for (let i = 0; i < toks.length; i++) {
		if (!isCap(toks[i].text)) continue;
		const g: Tok[] = [toks[i]];
		let j = i + 1;
		while (j < toks.length && joinable(toks[j - 1], toks[j])) {
			const t = toks[j];
			if (isCap(t.text)) {
				g.push(t);
				j++;
				continue;
			}
			const lc = t.text.toLowerCase();
			if (CONNECTORS.has(lc) && lc !== 'and' && j + 1 < toks.length && isCap(toks[j + 1].text) && joinable(t, toks[j + 1])) {
				g.push(t);
				j++;
				continue;
			}
			// "the" inside an org name: "Bank of the Philippine Islands".
			if (lc === 'the' && g.length && CONNECTORS.has(g[g.length - 1].text.toLowerCase()) && j + 1 < toks.length && isCap(toks[j + 1].text)) {
				g.push(t);
				j++;
				continue;
			}
			break;
		}
		// A possessive ends the name ("Britain's oldest").
		const cut = g.findIndex((t) => /['’]s?$/.test(t.text) && /['’]/.test(t.text));
		const group = cut >= 0 ? g.slice(0, cut + 1) : g;
		groups.push(group);
		i += group.length - 1;
	}

	const out: ExtractedName[] = [];
	const persons = new Set<string>();
	for (const g0 of groups) {
		let g = g0;
		// Drop leading sentence-initial common words ("The", "In", "Then").
		while (g.length && sentenceInitial(g[0].index) && SENTENCE_STOP.has(g[0].text.toLowerCase())) g = g.slice(1);
		while (g.length && (SENTENCE_STOP.has(g[0].text.toLowerCase()) || NEVER_NAMES.has(g[0].text)) && !PERSON_TITLES.has(g[0].text)) g = g.slice(1);
		while (g.length && CONNECTORS.has(g[g.length - 1].text.toLowerCase())) g = g.slice(0, -1);
		g = g.filter((t, k) => k > 0 || !MONTH_SET.has(t.text.toLowerCase()));
		if (!g.length) continue;
		const words = g.map((t) => t.text);
		if (words.length === 1) {
			const w = cleanName(words[0]);
			const lw = w.toLowerCase();
			if (MONTH_SET.has(lw) || WEEKDAY_SET.has(lw) || NEVER_NAMES.has(w) || SENTENCE_STOP.has(lw)) continue;
			if (!hasLower && !K.tokens.has(lw) && !PLACES.has(w)) continue;
			if (sentenceInitial(g[0].index)) {
				const evidence = K.tokens.has(lw) || K.kinds.has(lw) || PLACES.has(w) || ORG_WORDS.has(w) || midCaps.has(lw) || (isAcronym(w) && hasLower);
				if (!evidence) continue;
			}
		}
		if (!hasLower && !words.some((w) => K.tokens.has(cleanName(w).toLowerCase()) || PLACES.has(cleanName(w)))) continue;
		const start = g[0].start;
		const end = g[g.length - 1].end;
		const raw = cleanName(plain.slice(start, end));
		let kind = classify(raw, K.kinds);
		const lraw = raw.toLowerCase();
		if (kind === 'other' && words.length === 1 && persons.has(lraw)) kind = 'person';
		if (kind === 'other' && words.length === 1) {
			// Surname/first name of a known multi-token name inherits its kind.
			for (const kn of K.names) {
				const parts = kn.toLowerCase().split(/\s+/);
				if (parts.length > 1 && parts.includes(lraw)) {
					kind = K.kinds.get(kn.toLowerCase()) ?? kind;
					break;
				}
			}
		}
		// A title directly before the name marks a person ("Mr Leeson").
		if (kind === 'other' && /\b(?:Mr|Mrs|Ms|Dr|Sir|Lord|Lady|Judge)\.?\s+$/.test(plain.slice(Math.max(0, start - 8), start))) kind = 'person';
		if (kind === 'person') {
			const parts = raw.split(/\s+/).filter((t) => !PERSON_TITLES.has(t));
			if (parts.length) persons.add(parts[parts.length - 1].toLowerCase());
		}
		out.push({raw, kind, index: start, end: start + raw.length});
	}
	return out;
}

/* ================================================================ facts */

const QUOTE_RE = /“([^”]+)”|"([^"\n]+)"/g;

/**
 * Facts stated in a text, as FactItems (intel/schema.ts): numbers (never years;
 * value includes any qualifier, e.g. "more than twice"), dates, names and
 * quotations (text inside “…” or "…" of three or more words — one- and
 * two-word scare quotes are terms, not quotations). Deduplicated by `factKey`,
 * in order of first appearance.
 */
export function extractFacts(text: string, sceneId?: string, known?: string[]): FactItem[] {
	const plain = stripMarkup(text);
	const items: Array<{at: number; item: FactItem}> = [];
	const scene = sceneId ? {sceneId} : {};
	for (const n of extractNumbers(plain)) {
		const start = n.qualifierIndex ?? n.index;
		items.push({at: n.index, item: {kind: 'number', value: plain.slice(start, n.end ?? n.index + n.raw.length), ...scene}});
	}
	for (const d of extractDates(plain)) items.push({at: d.index, item: {kind: 'date', value: d.raw, ...scene}});
	for (const nm of extractNames(plain, known)) items.push({at: nm.index, item: {kind: 'name', value: nm.raw, ...scene}});
	for (const m of plain.matchAll(QUOTE_RE)) {
		const q = (m[1] ?? m[2]).trim();
		if (q.split(/\s+/).length >= 3) items.push({at: m.index!, item: {kind: 'quote', value: q, ...scene}});
	}
	items.sort((a, b) => a.at - b.at || kindOrder(a.item.kind) - kindOrder(b.item.kind));
	const seen = new Set<string>();
	const out: FactItem[] = [];
	for (const {item} of items) {
		const key = factKey(item);
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(item);
	}
	return out;
}

const kindOrder = (k: FactItem['kind']) => ['quote', 'date', 'number', 'name'].indexOf(k);

const fmt = (n: number) => String(Math.round(n * 1e6) / 1e6);
const pad2 = (n: number) => String(n).padStart(2, '0');

/** Normalised key of a date: "date:1995-02-23", "date:1995-02", "date:1995", "date:--02-23", "date:1990s". */
function dateKey(d: ExtractedDate): string {
	if (d.decade && d.year !== undefined) return `date:${d.year}s`;
	if (d.year === undefined) return d.month ? `date:--${pad2(d.month)}${d.day ? '-' + pad2(d.day) : ''}` : `date:?`;
	return `date:${d.year}${d.month ? '-' + pad2(d.month) : ''}${d.month && d.day ? '-' + pad2(d.day) : ''}`;
}

function numberKey(n: ExtractedNumber): string {
	const v = n.value === null ? 'nan' : fmt(n.value);
	switch (n.kind) {
		case 'money':
			return `money:${n.currency ?? 'XXX'}:${v}`;
		case 'percent':
			return `pct:${v}`;
		case 'ratio':
			return `ratio:${v}`;
		case 'age':
			return `age:${v}`;
		case 'identifier':
			return `id:${v}`;
		case 'ordinal':
			return `ord:${v}`;
		default:
			return `num:${v}`;
	}
}

const normaliseQuote = (s: string) =>
	s
		.toLowerCase()
		.replace(/[‘’]/g, '\'')
		.replace(/[^\p{L}\p{N}' ]+/gu, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Name comparison key: persons → surname, others → full lowercase name (possessive and leading "the" removed). */
function nameKey(raw: string): string {
	const clean = cleanName(raw).replace(/^the\s+/i, '');
	const kind = classify(clean, new Map());
	const parts = clean.split(/\s+/).filter((t) => !PERSON_TITLES.has(t));
	if (kind === 'person' && parts.length) return parts[parts.length - 1].toLowerCase();
	return clean.toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Normalised comparison key of a fact: money → "money:GBP:827000000",
 * count → "num:4000", percent → "pct:60", ratio → "ratio:2", age → "age:28",
 * identifier → "id:88888", date → "date:1995-02-23" / "date:1995-02" / "date:1995"
 * (no year: "date:--02-23"), name → "name:leeson" (surname for persons),
 * quote → "quote:<normalised text>". Qualifiers are not part of the key.
 */
export function factKey(item: FactItem): string {
	switch (item.kind) {
		case 'number': {
			const n = extractNumbers(item.value)[0];
			return n ? numberKey(n) : `num:${item.value.trim().toLowerCase()}`;
		}
		case 'date': {
			const d = extractDates(item.value)[0];
			return d ? dateKey(d) : `date:${item.value.trim().toLowerCase()}`;
		}
		case 'name':
			return `name:${nameKey(item.value)}`;
		case 'quote':
			return `quote:${normaliseQuote(item.value)}`;
	}
}

/* ================================================================ claim support */

interface ParsedClaim {
	numbers: ExtractedNumber[];
	dates: ExtractedDate[];
	haystack: string;
	quoteText: string | null;
}

const parsedCache = new WeakMap<ClaimLike, ParsedClaim>();

/** Parse a claim's value/unit into a number candidate ("GBP million (lower bound)" → money ×1e6 more-than). */
function numberFromValue(value: number, unit: string | undefined): ExtractedNumber {
	const u = (unit ?? '').toLowerCase();
	const code = /\b(gbp|usd|eur|jpy|chf|dem|frf|hkd|sgd|cny|inr|aud|cad|myr)\b/.exec(u)?.[1]?.toUpperCase();
	const word = /\b(pounds?|sterling|dollars?|euros?|yen|ringgit)\b/.exec(u)?.[1];
	const sym = /us\$|[£$€¥]/.exec(unit ?? '')?.[0];
	const currency = code ?? (word ? CURRENCY_WORD[word] : sym ? CURRENCY_SYMBOL[sym.toUpperCase() === 'US$' ? 'US$' : sym] : undefined);
	const scaleWord = /\b(thousand|million|billion|trillion|bn|mn|tn|k|m)\b/.exec(u)?.[1];
	const scale = scaleWord ? SCALE[scaleWord] : undefined;
	let kind: ExtractedNumber['kind'] = 'count';
	if (currency) kind = 'money';
	else if (/%|per ?cent|percent/.test(u)) kind = 'percent';
	else if (/\btimes\b|\bx\b|\bratio\b|\bmultiple\b|fold\b/.test(u)) kind = 'ratio';
	else if (/\byears? old\b|\bage\b/.test(u)) kind = 'age';
	let qualifier: ExtractedNumber['qualifier'];
	if (/lower bound|at least|more than|minimum|\bover\b|exceed/.test(u)) qualifier = 'more-than';
	else if (/upper bound|at most|less than|maximum|\bunder\b/.test(u)) qualifier = 'less-than';
	else if (/approx|about|around|roughly|estimate|~|≈/.test(u)) qualifier = 'about';
	return {
		raw: `${value} ${unit ?? ''}`.trim(),
		value: value * (scale ?? 1),
		kind,
		...(currency ? {currency} : {}),
		...(scale ? {scale} : {}),
		...(qualifier ? {qualifier} : {}),
		index: -1,
		decimals: decimalsOf(String(value)),
	};
}

function parseClaim(c: ClaimLike): ParsedClaim {
	let p = parsedCache.get(c);
	if (p) return p;
	const fields = [c.claim, c.evidence, c.context].filter((x): x is string => !!x);
	const numbers = fields.flatMap((f) => extractNumbers(f));
	if (typeof c.value === 'number' && Number.isFinite(c.value)) numbers.push(numberFromValue(c.value, c.unit));
	const dates = fields.flatMap((f) => extractDates(f));
	if (c.historicalDate) {
		for (const part of c.historicalDate.split(/\s*(?:\/|–|—|\.\.)\s*/)) {
			const iso = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(part.trim());
			if (iso) dates.push({raw: part, year: Number(iso[1]), ...(iso[2] ? {month: Number(iso[2])} : {}), ...(iso[3] ? {day: Number(iso[3])} : {}), index: -1});
			else dates.push(...extractDates(part));
		}
	}
	const haystack = ` ${fields.join(' \n ').toLowerCase().replace(/[’]/g, '\'')} `;
	const quoteText = c.category === 'quote' ? normaliseQuote([c.claim, c.evidence ?? ''].join(' ')) : null;
	p = {numbers, dates, haystack, quoteText};
	parsedCache.set(c, p);
	return p;
}

const NUMERIC_KINDS = new Set(['count', 'fraction', 'age', 'ordinal', 'identifier', 'other']);

function kindsCompatible(f: ExtractedNumber, c: ExtractedNumber): boolean {
	if (f.kind === 'money' || c.kind === 'money') {
		if (f.kind !== c.kind) return false;
		return !f.currency || !c.currency || f.currency === c.currency;
	}
	if (f.kind === 'percent' || f.kind === 'ratio' || c.kind === 'percent' || c.kind === 'ratio') return f.kind === c.kind;
	return NUMERIC_KINDS.has(f.kind) && NUMERIC_KINDS.has(c.kind);
}

const relDiff = (a: number, b: number) => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-9));

/** Equal within ±0.6 %, or equal at the fact's displayed precision (when within 5 %). */
function approxEqual(f: ExtractedNumber, cv: number): boolean {
	const fv = f.value!;
	const d = relDiff(fv, cv);
	if (d <= 0.006) return true;
	const scale = f.scale ?? 1;
	const p = Math.pow(10, f.decimals ?? 0);
	return d <= 0.05 && Math.round((cv / scale) * p) === Math.round((fv / scale) * p);
}

function numberMatches(f: ExtractedNumber, c: ExtractedNumber): boolean {
	if (f.value === null || c.value === null || !kindsCompatible(f, c)) return false;
	switch (f.qualifier) {
		case 'more-than':
			return c.qualifier !== 'less-than' && (approxEqual(f, c.value) || c.value > f.value);
		case 'less-than':
			return c.qualifier !== 'more-than' && (approxEqual(f, c.value) || c.value < f.value);
		case 'about':
			return relDiff(f.value, c.value) <= 0.05;
		default:
			return approxEqual(f, c.value);
	}
}

function dateMatches(f: ExtractedDate, c: ExtractedDate): boolean {
	if (f.decade) return c.year !== undefined && c.year >= f.year! && c.year < f.year! + 10;
	if (c.decade) return false;
	if (f.year !== undefined && c.year !== f.year) return false;
	if (f.month !== undefined && c.month !== f.month) return false;
	if (f.day !== undefined && c.day !== f.day) return false;
	return f.year !== undefined || f.month !== undefined;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const containsWord = (hay: string, needle: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(needle).replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'u').test(hay);

/** Search terms for a name: surname for persons, full name otherwise, plus demonyms and a distinctive org core ("Barings Bank" → "barings"). */
function nameNeedles(raw: string): string[] {
	const clean = cleanName(raw).replace(/^the\s+/i, '');
	const kind = classify(clean, new Map());
	const lower = clean.toLowerCase();
	const parts = clean.split(/\s+/).filter((t) => !PERSON_TITLES.has(t));
	const needles = new Set<string>();
	if (kind === 'person' && parts.length) needles.add(parts[parts.length - 1].toLowerCase());
	else needles.add(lower);
	for (const d of DEMONYMS[lower] ?? []) needles.add(d);
	if (kind === 'org' && parts.length > 1) {
		const core = parts.filter((t) => !ORG_WORDS.has(t) || t === 'Barings');
		if (core.length === 1 && !PLACES.has(core[0]) && !CONNECTORS.has(core[0].toLowerCase())) needles.add(core[0].toLowerCase());
	}
	return [...needles];
}

/** Does this claim contain the fact? */
function claimContains(fact: FactItem, claim: ClaimLike): boolean {
	const p = parseClaim(claim);
	switch (fact.kind) {
		case 'number': {
			const fs = extractNumbers(fact.value);
			if (!fs.length) return false;
			return fs.every((f) => p.numbers.some((c) => numberMatches(f, c)));
		}
		case 'date': {
			const f = extractDates(fact.value)[0];
			if (!f) return false;
			return p.dates.some((c) => dateMatches(f, c));
		}
		case 'name':
			return nameNeedles(fact.value).some((n) => containsWord(p.haystack, n));
		case 'quote': {
			if (p.quoteText === null) return false;
			const q = normaliseQuote(fact.value);
			return !!q && p.quoteText.includes(q);
		}
	}
}

/**
 * Find research claims that support a fact. A fact is supported when a claim
 * with an allowed status (default `USABLE_STATUSES`) contains it:
 *  - numbers by normalised value (claim text, evidence, context, value/unit),
 *    ±0.6 % or equal at displayed precision; "more than £200 million" in a
 *    claim supports "£200 million"; a "more than X" fact is supported by any
 *    value ≥ X; ratios ("twice") by ratio words or a value/unit in "times";
 *  - dates by year/month/day against historicalDate, claim text, evidence
 *    (a date without a year matches that day/month in any year);
 *  - names by case-insensitive surname/organisation match (word-bounded);
 *  - quotes only by a claim of category "quote" whose text/evidence contains it.
 */
export function findSupport(fact: FactItem, claims: ClaimLike[], opts?: {allowedStatuses?: readonly string[]}): Support {
	const allowed = new Set(opts?.allowedStatuses ?? USABLE_STATUSES);
	const ok: ClaimLike[] = [];
	const blocked: ClaimLike[] = [];
	for (const c of claims ?? []) {
		if (!claimContains(fact, c)) continue;
		(allowed.has(c.status) ? ok : blocked).push(c);
	}
	const label = `${fact.kind} "${fact.value}"`;
	if (ok.length) {
		return {supported: true, claimIds: ok.map((c) => c.id), statuses: ok.map((c) => c.status), reason: `${label} is supported by ${ok.map((c) => c.id).join(', ')}.`};
	}
	if (blocked.length) {
		return {
			supported: false,
			claimIds: blocked.map((c) => c.id),
			statuses: blocked.map((c) => c.status),
			reason: `${label} appears only in ${blocked.map((c) => `${c.id} (${c.status})`).join(', ')} — not an allowed status (${[...allowed].join(', ')}).`,
		};
	}
	return {supported: false, claimIds: [], statuses: [], reason: `${label} is not found in any research claim.`};
}

/**
 * Check every fact in a text against the claims. `ignoreNames` (case-insensitive,
 * matched on full name or surname key) skips names that need no support, such
 * as the channel's own name.
 */
export function checkTextSupport(
	text: string,
	claims: ClaimLike[],
	opts?: {allowedStatuses?: readonly string[]; sceneId?: string; ignoreNames?: string[]},
): {facts: Array<FactItem & {support: Support}>; unsupported: FactItem[]} {
	const ignore = new Set<string>();
	for (const n of opts?.ignoreNames ?? []) {
		ignore.add(cleanName(n).toLowerCase());
		ignore.add(nameKey(n));
	}
	const facts: Array<FactItem & {support: Support}> = [];
	const unsupported: FactItem[] = [];
	for (const f of extractFacts(text, opts?.sceneId)) {
		if (f.kind === 'name' && (ignore.has(cleanName(f.value).toLowerCase()) || ignore.has(nameKey(f.value)))) continue;
		const support = findSupport(f, claims, {allowedStatuses: opts?.allowedStatuses});
		facts.push({...f, support});
		if (!support.supported) unsupported.push(f);
	}
	return {facts, unsupported};
}

/** Research dossier → ClaimLike[] (null/undefined/malformed → []). */
export function claimsFromResearch(research: {claims: any[]} | null | undefined): ClaimLike[] {
	if (!research || !Array.isArray(research.claims)) return [];
	return research.claims
		.filter((c) => c && typeof c.id === 'string' && typeof c.claim === 'string')
		.map((c) => ({
			id: c.id,
			claim: c.claim,
			status: String(c.status ?? 'unverified'),
			...(c.evidence !== undefined ? {evidence: c.evidence} : {}),
			...(c.category !== undefined ? {category: c.category} : {}),
			...(typeof c.value === 'number' ? {value: c.value} : {}),
			...(c.unit !== undefined ? {unit: c.unit} : {}),
			...(c.historicalDate !== undefined ? {historicalDate: c.historicalDate} : {}),
			...(c.context !== undefined ? {context: c.context} : {}),
			...(c.caveats !== undefined ? {caveats: c.caveats} : {}),
			...(c.discrepancy !== undefined ? {discrepancy: c.discrepancy} : {}),
			...(c.legalStage !== undefined ? {legalStage: c.legalStage} : {}),
		}));
}
