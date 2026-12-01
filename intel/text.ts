/**
 * Story Intelligence — text primitives.
 *
 * Sentence splitting, tokenising, en-GB spoken forms (for duration estimates),
 * readability, passive-voice detection, curated marker lexicons and the
 * channel's banned openers / generic endings.
 *
 * Isomorphic and deterministic: no Node APIs, no randomness, no Date use
 * except `nowIso()`. Bundled into the dashboard client.
 */
import {parseMarkup} from '../src/lib/markup';
import type {Severity} from './schema';

/* ================================================================ constants */

/** Spoken words per second of the studio voice at speed 1.0 (estimates only). */
export const DEFAULT_WPS = 2.7;

/** Seconds added per sentence boundary in duration estimates. */
export const SENTENCE_PAUSE = 0.25;

/* ================================================================ markup & sentences */

/** Remove `*gold*` / `**crimson**` emphasis markers, keeping the text. */
export function stripMarkup(text: string): string {
	return parseMarkup(text ?? '').plain;
}

/** Abbreviations whose trailing full stop never ends a sentence (lowercase, without the final dot). */
const ABBREVIATIONS = new Set([
	'mr', 'mrs', 'ms', 'dr', 'st', 'no', 'nos', 'inc', 'ltd', 'co', 'corp', 'vs', 'v', 'etc', 'jr', 'sr', 'prof', 'gen', 'gov',
	'sen', 'rep', 'rev', 'hon', 'mt', 'ft', 'fig', 'approx', 'est', 'dept', 'univ', 'assn', 'bros', 'plc', 'cf', 'al', 'vol',
	'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
	'u.s', 'u.k', 'u.n', 'e.g', 'i.e', 'a.m', 'p.m', 'n.b', 'p.s',
]);

const CLOSERS = new Set(['"', '\'', '”', '’', ')', ']', '»']);

/**
 * Split text into sentences. Markup is stripped first.
 * Splits on `.`, `!`, `?` (plus any closing quotes/brackets) followed by
 * whitespace and a character that is not a lowercase letter. Never splits on
 * abbreviations (Mr. U.S. a.m. Inc. …), single-letter initials, decimals
 * (£1.2bn), ellipses (`...`, `…`) or dashes.
 */
export function splitSentences(text: string): string[] {
	const s = stripMarkup(text).replace(/\s+/g, ' ').trim();
	if (!s) return [];
	const out: string[] = [];
	let start = 0;
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (ch !== '.' && ch !== '!' && ch !== '?') continue;
		// Consume runs like "?!" or "..." — an ellipsis never splits.
		let j = i;
		while (j + 1 < s.length && (s[j + 1] === '.' || s[j + 1] === '!' || s[j + 1] === '?')) j++;
		const run = s.slice(i, j + 1);
		if (ch === '.' && run.length >= 2 && !run.includes('!') && !run.includes('?')) {
			i = j;
			continue;
		}
		let k = j;
		while (k + 1 < s.length && CLOSERS.has(s[k + 1])) k++;
		const atEnd = k + 1 >= s.length;
		if (!atEnd) {
			if (s[k + 1] !== ' ') {
				i = k;
				continue;
			}
			const next = s[k + 2] ?? '';
			if (/[a-z]/.test(next)) {
				i = k;
				continue;
			}
		}
		if (run === '.' && isAbbreviationBefore(s, i)) {
			i = k;
			continue;
		}
		out.push(s.slice(start, k + 1).trim());
		start = k + 1;
		i = k;
	}
	const rest = s.slice(start).trim();
	if (rest) out.push(rest);
	return out.filter((x) => /[\p{L}\p{N}]/u.test(x));
}

function isAbbreviationBefore(s: string, dotIndex: number): boolean {
	let b = dotIndex;
	while (b > 0 && /[A-Za-z.]/.test(s[b - 1])) b--;
	const word = s.slice(b, dotIndex);
	if (!word) return false;
	// Single-letter initial ("J. P. Morgan").
	if (/^[A-Z]$/.test(word)) return true;
	return ABBREVIATIONS.has(word.toLowerCase());
}

/* ================================================================ tokens */

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/**
 * Word-token pattern. Order matters: dotted acronyms, numbers (with currency,
 * thousands separators, decimals, vulgar fractions, %, scale suffixes, "+",
 * ordinal/decade suffixes and hyphenated tails like "28-year-old"), words
 * (with apostrophes and hyphens).
 */
const TOKEN_RE =
	/(?:[A-Za-z]\.){2,}|(?:US\$|[£$€¥])?\d+(?:,\d{3})*(?:\.\d+)?[½¼¾⅓⅔]?(?:%|(?:bn|tn|mn|[mMkKbB])(?![A-Za-z])|st\b|nd\b|rd\b|th\b|s\b)?\+?(?:-[A-Za-z]+)*|[£$€¥]?[½¼¾⅓⅔]|[\p{L}][\p{L}\p{M}]*(?:['’][\p{L}]+)*(?:-[\p{L}][\p{L}\p{M}]*(?:['’][\p{L}]+)*)*/gu;

/** Word tokens of the (markup-stripped) text, keeping "£827", "6½", "4,000", "U.S.", "28-year-old" whole. */
export function tokenize(text: string): string[] {
	return stripMarkup(text).match(TOKEN_RE) ?? [];
}

/** Tokens with their character offsets in the markup-stripped text. */
export function tokenSpans(text: string): Array<{text: string; start: number; end: number}> {
	const plain = stripMarkup(text);
	const out: Array<{text: string; start: number; end: number}> = [];
	for (const m of plain.matchAll(TOKEN_RE)) out.push({text: m[0], start: m.index!, end: m.index! + m[0].length});
	return out;
}

/** Number of word tokens (as written). */
export function countWords(text: string): number {
	return tokenize(text).length;
}

/* ================================================================ numbers → words (en-GB) */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

function under100(n: number): string {
	if (n < 20) return ONES[n];
	const t = TENS[Math.floor(n / 10)];
	return n % 10 ? `${t}-${ONES[n % 10]}` : t;
}

function under1000(n: number): string {
	const h = Math.floor(n / 100);
	const r = n % 100;
	if (!h) return under100(r);
	return r ? `${ONES[h]} hundred and ${under100(r)}` : `${ONES[h]} hundred`;
}

/** British cardinal: 827 → "eight hundred and twenty-seven", 2001 → "two thousand and one". */
export function numberToWords(n: number): string {
	if (!Number.isFinite(n)) return String(n);
	if (n < 0) return `minus ${numberToWords(-n)}`;
	if (!Number.isInteger(n)) {
		const [i, d] = String(n).split('.');
		return `${numberToWords(Number(i))} point ${d.split('').map((c) => ONES[Number(c)]).join(' ')}`;
	}
	if (n === 0) return 'zero';
	if (n >= 1e15) return String(n);
	const groups: number[] = [];
	let x = n;
	while (x > 0) {
		groups.push(x % 1000);
		x = Math.floor(x / 1000);
	}
	const parts: string[] = [];
	for (let g = groups.length - 1; g >= 0; g--) {
		const v = groups[g];
		if (!v) continue;
		let words = under1000(v);
		// "two thousand and one": a trailing group < 100 after a higher group takes "and".
		if (g === 0 && v < 100 && groups.length > 1) words = `and ${words}`;
		parts.push(SCALES[g] ? `${words} ${SCALES[g]}` : words);
	}
	return parts.join(' ');
}

const ORDINAL_IRREGULAR: Record<string, string> = {one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth'};

/** 23 → "twenty-third". */
export function ordinalWords(n: number): string {
	const w = numberToWords(n);
	const m = /([a-z]+)$/.exec(w)!;
	const last = m[1];
	let ord: string;
	if (ORDINAL_IRREGULAR[last]) ord = ORDINAL_IRREGULAR[last];
	else if (last.endsWith('y')) ord = `${last.slice(0, -1)}ieth`;
	else ord = `${last}th`;
	return w.slice(0, m.index) + ord;
}

/** Year reading: 1762 → "seventeen sixty-two", 1905 → "nineteen oh five", 2001 → "two thousand and one". */
export function yearWords(y: number): string {
	if (y >= 2000 && y < 2010) return numberToWords(y);
	if (y < 1000 || y > 2099) return numberToWords(y);
	const hi = Math.floor(y / 100);
	const lo = y % 100;
	if (lo === 0) return `${numberToWords(hi)} hundred`;
	if (lo < 10) return `${numberToWords(hi)} oh ${ONES[lo]}`;
	return `${numberToWords(hi)} ${under100(lo)}`;
}

const FRACTION_WORDS: Record<string, [string, number]> = {'½': ['a half', 0.5], '¼': ['a quarter', 0.25], '¾': ['three quarters', 0.75], '⅓': ['a third', 1 / 3], '⅔': ['two thirds', 2 / 3]};
const CURRENCY_NAMES: Record<string, [string, string]> = {'£': ['pound', 'pounds'], $: ['dollar', 'dollars'], 'US$': ['dollar', 'dollars'], '€': ['euro', 'euros'], '¥': ['yen', 'yen']};
const SCALE_WORDS: Record<string, string> = {k: 'thousand', thousand: 'thousand', m: 'million', mn: 'million', million: 'million', b: 'billion', bn: 'billion', billion: 'billion', tn: 'trillion', trillion: 'trillion'};

const parseNum = (s: string) => Number(s.replace(/,/g, ''));
const MONTH_RE = '(January|February|March|April|May|June|July|August|September|October|November|December)';

/**
 * en-GB reading of a text for duration estimates (markup stripped).
 * "£827 million" → "eight hundred and twenty-seven million pounds"; "1995" → "nineteen ninety-five";
 * "6½" → "six and a half"; "60%" → "sixty per cent"; "88888" → "eight eight eight eight eight";
 * "23 February" → "the twenty-third of February". Pragmatic, not a full TTS normaliser.
 */
export function spokenForm(text: string): string {
	let s = stripMarkup(text);
	// Money with optional scale: £827 million, $1.4bn, £20M+, US$5.
	s = s.replace(/(US\$|[£$€¥])\s?(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s?(bn|tn|mn|[mMkKbB]|thousand|million|billion|trillion)(?![A-Za-z]))?(\+)?/g, (_m, cur: string, num: string, scale?: string, plus?: string) => {
		const value = parseNum(num);
		const names = CURRENCY_NAMES[cur] ?? ['', ''];
		const sw = scale ? SCALE_WORDS[scale.toLowerCase()] : '';
		const unit = !sw && value === 1 ? names[0] : names[1];
		return `${numberToWords(value)}${sw ? ' ' + sw : ''} ${unit}${plus ? ' plus' : ''}`;
	});
	// Percentages.
	s = s.replace(/(\d+(?:,\d{3})*(?:\.\d+)?)\s?(?:%|per cent|percent)/g, (_m, n: string) => `${numberToWords(parseNum(n))} per cent`);
	// Day + month (+ year): "23 February 1995" → "the twenty-third of February nineteen ninety-five".
	s = s.replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_RE}(?:,?\\s+(\\d{4}))?`, 'g'), (_m, d: string, mon: string, y?: string) =>
		`the ${ordinalWords(Number(d))} of ${mon}${y ? ' ' + yearWords(Number(y)) : ''}`,
	);
	// Month + day (US order): "February 23" → "February the twenty-third".
	s = s.replace(new RegExp(`${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!,?\\d)`, 'g'), (_m, mon: string, d: string) => `${mon} the ${ordinalWords(Number(d))}`);
	// Mixed fractions and bare fractions.
	s = s.replace(/(\d+)?([½¼¾⅓⅔])/g, (_m, whole: string | undefined, f: string) => (whole ? `${numberToWords(Number(whole))} and ${FRACTION_WORDS[f][0]}` : FRACTION_WORDS[f][0]));
	// Decades: "the 1990s" → "the nineteen nineties".
	s = s.replace(/\b(\d{2})(\d)0s\b/g, (_m, c: string, d: string) => {
		const dec = Number(d);
		const decWord = dec === 0 ? 'hundreds' : TENS[dec] ? TENS[dec].replace(/y$/, 'ies') : 'tens';
		return `${numberToWords(Number(c))} ${dec === 1 ? 'tens' : decWord}`;
	});
	// Ordinals: 3rd → third.
	s = s.replace(/\b(\d+)(?:st|nd|rd|th)\b/g, (_m, n: string) => ordinalWords(Number(n)));
	// Remaining numbers.
	s = s.replace(/(\d+(?:,\d{3})+|\d+)(\.\d+)?/g, (m, int: string, dec: string | undefined, offset: number, whole: string) => {
		if (dec) return numberToWords(parseNum(int + dec));
		if (int.includes(',')) return numberToWords(parseNum(int));
		const n = Number(int);
		const before = whole.slice(Math.max(0, offset - 12), offset).toLowerCase();
		const after = whole.slice(offset + m.length, offset + m.length + 16).toLowerCase();
		const accountLike = /(account|no\.|number|#)\s*$/.test(before) || int.length >= 5 || (int.length > 1 && int.startsWith('0'));
		if (accountLike) return int.split('').map((c) => ONES[Number(c)]).join(' ');
		if (int.length === 4 && n >= 1100 && n <= 2099 && !COUNT_NOUN_AFTER.test(after)) return yearWords(n);
		return numberToWords(n);
	});
	s = s.replace(/&/g, ' and ');
	// Dotted acronyms: "U.S." → "U S".
	s = s.replace(/\b((?:[A-Za-z]\.){2,})/g, (m) => m.replace(/\./g, ' ').trim());
	return s.replace(/\s+/g, ' ').trim();
}

/** Nouns that make a 4-digit number a count rather than a year ("1500 employees"). */
export const COUNT_NOUN_AFTER =
	/^\s*(?:employees|people|workers|staff|jobs|shares|contracts|troops|points|units|customers|investors|clients|accounts|banks|companies|firms|traders|times|years|days|metres|miles|tonnes|barrels|homes|members|lives|victims|pages|words)\b/;

/** Number of words a narrator actually says: whitespace-separated words of `spokenForm` ("twenty-seven" counts once). */
export function spokenWordCount(text: string): number {
	const spoken = spokenForm(text);
	if (!spoken) return 0;
	return spoken.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Estimated narration seconds: spokenWordCount / wps + SENTENCE_PAUSE × (sentences − 1). */
export function estimateSeconds(text: string, wps: number = DEFAULT_WPS): number {
	const words = spokenWordCount(text);
	if (!words) return 0;
	const sentences = splitSentences(text).length;
	const rate = wps > 0 ? wps : DEFAULT_WPS;
	return round3(words / rate + SENTENCE_PAUSE * Math.max(0, sentences - 1));
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/* ================================================================ syllables & readability */

const SYLLABLE_OVERRIDES: Record<string, number> = {
	the: 1, every: 3, business: 2, people: 2, area: 3, idea: 3, real: 1, being: 2, create: 2, created: 3, poem: 2, science: 2,
	quiet: 2, quite: 1, said: 1, says: 1, fire: 1, hour: 1, our: 1, naive: 2, nobody: 3, someone: 2, somebody: 3, anyone: 3,
	everyone: 3, sometimes: 2, centuries: 3, century: 3, collateral: 4, barings: 2, leeson: 2, singapore: 3, kobe: 2,
	earthquake: 2, interesting: 3, different: 3, evening: 2, family: 3, actually: 4, usually: 4, finally: 3, really: 2,
	auditors: 3, lose: 1, whose: 1, move: 1, more: 1, there: 1, where: 1, were: 1, here: 1, one: 1, once: 1, done: 1, gone: 1,
	none: 1, come: 1, some: 1, give: 1, have: 1, live: 1, love: 1, above: 2, sure: 1, used: 1, cause: 1, because: 2,
};

const LETTER_SYLLABLES: Record<string, number> = {w: 3};

/** English syllable heuristic; numbers/currency count via their spoken form; spelled acronyms count letters. */
export function syllables(word: string): number {
	const w0 = (word ?? '').trim();
	if (!w0) return 0;
	if (/\d|[½¼¾⅓⅔£$€¥%]/.test(w0)) {
		return spokenForm(w0)
			.split(/[\s\-]+/)
			.filter(Boolean)
			.reduce((a, p) => a + syllables(p), 0);
	}
	if (w0.includes('-')) return w0.split('-').filter(Boolean).reduce((a, p) => a + syllables(p), 0);
	const letters = w0.replace(/[^A-Za-z]/g, '');
	if (!letters) return 0;
	// Spelled acronyms: ING, SEC, FBI, U.S. → one syllable per letter (W = 3).
	if (/^[A-Z]{2,3}$/.test(letters) || /^(?:[A-Za-z]\.){2,}$/.test(w0) || (/^[A-Z]{2,5}$/.test(letters) && !/[AEIOUY]/.test(letters))) {
		return letters.toLowerCase().split('').reduce((a, c) => a + (LETTER_SYLLABLES[c] ?? 1), 0);
	}
	let w = letters.toLowerCase();
	if (SYLLABLE_OVERRIDES[w] !== undefined) return SYLLABLE_OVERRIDES[w];
	if (w.endsWith('\'s')) w = w.slice(0, -2);
	if (w.length <= 3) return 1;
	w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, (m) => m[0]).replace(/^y/, '');
	const groups = w.match(/[aeiouy]{1,2}/g);
	let n = groups ? groups.length : 1;
	// Hiatus vowels split into two syllables ("period", "radio", "Hyogo"), except -tion/-sion/-ious/-ion words ("million", "union").
	n += (w.match(/ia|eo|ua|io(?!n|u)/g) ?? []).filter(() => !/(?:tion|sion|cious|tious|geous)/.test(w)).length;
	return Math.max(1, n);
}

/** Flesch Reading Ease of the text (higher = easier; Shorts narration should sit around 70–90). 0 for empty text. */
export function fleschReadingEase(text: string): number {
	const words = tokenize(text);
	if (!words.length) return 0;
	const sentences = Math.max(1, splitSentences(text).length);
	const syl = words.reduce((a, w) => a + syllables(w), 0);
	const score = 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syl / words.length);
	return Math.round(score * 10) / 10;
}

/* ================================================================ content words & overlap */

/** Function words removed by `contentWords`. */
export const STOPWORDS = new Set(
	('a an the and or but nor so yet for of to in on at by from with without into onto over under about above below up down out off ' +
		'as than then that this these those there here it its it\'s he him his she her hers they them their theirs we us our ours you your yours i me my mine ' +
		'is are was were be been being am do does did done doing have has had having will would shall should can could may might must ' +
		'not no nor only just also very too more most much many some any all both each every either neither other another such own same ' +
		'what which who whom whose when where why how if while because until since though although after before again once ' +
		'one\'s s t d ll re ve m o y ever even still yes').split(/\s+/),
);

/** Light stemmer: plural, -ed and -ing endings. Deterministic, not linguistically perfect. */
export function stem(word: string): string {
	let w = word.toLowerCase().replace(/['’]s$/, '').replace(/['’]$/, '');
	if (/\d/.test(w)) return w;
	if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
	if (w.length > 4 && w.endsWith('sses')) return w.slice(0, -2);
	if (w.length > 3 && w.endsWith('s') && !/(?:ss|us|is)$/.test(w)) w = w.slice(0, -1);
	if (w.length > 5 && w.endsWith('ing')) {
		w = w.slice(0, -3);
		if (/([b-df-hj-np-tv-z])\1$/.test(w) && !/(?:ll|ss|ff|zz)$/.test(w)) w = w.slice(0, -1);
		return w;
	}
	if (w.length > 4 && w.endsWith('ied')) return w.slice(0, -3) + 'y';
	if (w.length > 4 && w.endsWith('ed') && !w.endsWith('eed')) {
		w = w.slice(0, -2);
		if (/([b-df-hj-np-tv-z])\1$/.test(w) && !/(?:ll|ss|ff|zz)$/.test(w)) w = w.slice(0, -1);
		return w;
	}
	return w;
}

/** Lowercased, stopword-free, lightly stemmed tokens (numbers kept). */
export function contentWords(text: string): string[] {
	return tokenize(text)
		.map((t) => t.toLowerCase())
		.filter((t) => !STOPWORDS.has(t.replace(/['’]s$/, '')))
		.map(stem)
		.filter((t) => t.length > 1 || /\d/.test(t));
}

/** Jaccard similarity of the two token sets (0..1; 0 when both are empty). */
export function overlap(a: string[], b: string[]): number {
	const A = new Set(a);
	const B = new Set(b);
	if (!A.size && !B.size) return 0;
	let inter = 0;
	for (const x of A) if (B.has(x)) inter++;
	return inter / (A.size + B.size - inter);
}

/* ================================================================ passive voice */

const BE_VERBS = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'isn\'t', 'wasn\'t', 'weren\'t', 'aren\'t']);
const PASSIVE_ADVERBS = new Set([
	'not', 'never', 'also', 'still', 'already', 'just', 'then', 'later', 'soon', 'even', 'almost', 'nearly', 'all', 'both', 'once', 'quickly',
	'eventually', 'finally', 'reportedly', 'allegedly', 'effectively', 'quietly', 'secretly', 'never', 'barely', 'only', 'being', 'been',
	'subsequently', 'formally', 'officially', 'publicly', 'rarely', 'often', 'always', 'repeatedly',
]);
const NOT_LY_ADVERBS = new Set(['ally', 'apply', 'supply', 'reply', 'italy', 'july', 'fly', 'family', 'early', 'only', 'holy', 'ugly', 'belly', 'jelly', 'rally', 'bully', 'monopoly', 'assembly', 'anomaly']);
const isLyAdverb = (w: string) => w.length > 4 && w.endsWith('ly') && !NOT_LY_ADVERBS.has(w);
const IRREGULAR_PARTICIPLES = new Set(
	('arisen awoken beaten become begun bent bet bid bitten bled blown broken bred brought built burnt burst bought cast caught chosen clung ' +
		'cut dealt dug done drawn dreamt driven drunk eaten fallen fed felt fought found fled flung flown forbidden forgotten forgiven frozen ' +
		'got gotten given ground grown hung heard hidden hit held hurt kept knelt known laid led leant learnt left lent let lit lost made meant ' +
		'met mislaid misled mistaken overcome overrun overseen overtaken overthrown paid proven put quit read rid ridden rung risen run said ' +
		'seen sought sold sent set sewn shaken shed shone shot shown shrunk shut sung sunk slain slid slung smitten sown spoken sped spent spilt ' +
		'spun spat split spoilt spread sprung stood stolen stuck stung stricken struck strung sworn swept swollen swum swung taken taught torn ' +
		'told thought thrown thrust trodden undergone understood undertaken undone upheld upset withdrawn withheld won wound woven written wrung').split(/\s+/),
);
/** -ed words that are adjectives (or not verbs) after a be-verb; and "born"/"gone" (see isPassive). */
const NOT_PARTICIPLES = new Set(
	('born gone bed red shed need seed feed speed greed breed bleed deed indeed hundred sacred naked wicked rugged ragged crooked ' +
		'tired interested worried concerned surprised scared excited bored pleased married supposed determined prepared aged learned ' +
		'beloved skilled talented qualified experienced detailed advanced complicated sophisticated limited unlimited related based ' +
		'ashamed afraid amazed annoyed confused convinced delighted depressed disappointed embarrassed exhausted frightened ' +
		'horrified impressed involved satisfied shocked stunned terrified thrilled unprecedented undisputed unexpected').split(/\s+/),
);

/**
 * True when the sentence contains a be-verb, optionally followed by adverbs,
 * then a past participle (regular -ed or irregular). Judgement calls:
 * "was born" and "was gone" are NOT flagged (idiomatic/adjectival), nor are
 * common adjectival -ed forms ("was worried", "was based", "was involved").
 * "was worth" is never flagged (not a participle).
 */
export function isPassive(sentence: string): boolean {
	const toks = tokenize(sentence).map((t) => t.toLowerCase());
	for (let i = 0; i < toks.length; i++) {
		if (!BE_VERBS.has(toks[i])) continue;
		let j = i + 1;
		while (j < toks.length && (PASSIVE_ADVERBS.has(toks[j]) || isLyAdverb(toks[j]))) j++;
		const w = toks[j];
		if (!w || NOT_PARTICIPLES.has(w)) continue;
		if (IRREGULAR_PARTICIPLES.has(w)) return true;
		if (/^[a-z]{3,}ed$/.test(w)) return true;
	}
	return false;
}

/* ================================================================ channel rules */

export interface TextRule {
	/** Stable dotted rule id, e.g. "hook.generic-intro". */
	rule: string;
	re: RegExp;
	message: string;
	/** Suggested severity for a Finding/RuleFlag (critical disqualifies a hook). */
	severity: Severity;
}

const MONTH_ALT = '(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\\.?';
const DAY_ALT = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)';

/**
 * Generic openings the channel forbids at the START of an episode/hook. Test
 * against the markup-stripped opening text (regexes are anchored at ^ and
 * case-insensitive). Rule ids: hook.generic-intro, hook.question-cliche,
 * hook.superlative-cliche, hook.date-first, hook.did-you-know.
 */
export const BANNED_OPENERS: TextRule[] = [
	{rule: 'hook.generic-intro', re: /^\W*today,?\s+(?:we(?:'|’)re|we\s+are|i(?:'|’)m|i\s+am)\s+(?:going\s+to\s+|gonna\s+)?(?:talk|look|dive|discuss|explore|tell|cover)/i, message: '"Today we\'re going to talk about…" is a generic intro — open on the story itself.', severity: 'critical'},
	{rule: 'hook.generic-intro', re: /^\W*in\s+(?:this|today(?:'|’)s)\s+(?:video|short|episode)\b/i, message: '"In this video…" is a generic intro — open on the story itself.', severity: 'critical'},
	{rule: 'hook.generic-intro', re: /^\W*this\s+is\s+the\s+(?:true\s+|incredible\s+|crazy\s+|untold\s+)?story\s+of\b/i, message: '"This is the story of…" announces instead of hooking — lead with the most striking fact.', severity: 'critical'},
	{rule: 'hook.generic-intro', re: /^\W*let\s+me\s+tell\s+you\b/i, message: '"Let me tell you…" is a generic intro — tell it.', severity: 'critical'},
	{rule: 'hook.generic-intro', re: /^\W*welcome\s+(?:back|to)\b/i, message: '"Welcome back/to…" wastes the first second of a Short.', severity: 'critical'},
	{rule: 'hook.generic-intro', re: /^\W*(?:hey|hi|hello)\s+(?:guys|everyone|everybody|folks|there)\b/i, message: 'Greeting openers ("Hey guys") waste the first second of a Short.', severity: 'critical'},
	{rule: 'hook.generic-intro', re: /^\W*once\s+upon\s+a\s+time\b/i, message: '"Once upon a time" frames documented history as a fairy tale.', severity: 'critical'},
	{rule: 'hook.question-cliche', re: /^\W*have\s+you\s+ever\s+(?:wondered|asked\s+yourself|thought\s+about)\b/i, message: '"Have you ever wondered…" is a clichéd question opener — state the surprising fact instead.', severity: 'critical'},
	{rule: 'hook.superlative-cliche', re: /^\W*(?:this\s+is\s+|it\s+(?:is|was)\s+)?one\s+of\s+the\s+(?:most\s+)?(?:famous|biggest|greatest|largest|craziest|wildest|notorious|infamous)\b/i, message: '"One of the most famous/biggest…" is a vague superlative — give the specific number or consequence.', severity: 'major'},
	{rule: 'hook.date-first', re: /^\W*back\s+in\s+(?:the\s+)?(?:\d|'\d|’\d|day\b)/i, message: '"Back in 19xx…" puts the date before the hook — lead with the consequence, place the date later.', severity: 'major'},
	{rule: 'hook.date-first', re: new RegExp(`^\\W*(?:in|on|by|during|throughout)\\s+(?:the\\s+)?(?:(?:early|mid|late)[\\s-]+)?(?:${DAY_ALT},?\\s+)?(?:(?:the\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_ALT}\\s*,?\\s*|${MONTH_ALT}\\s+(?:\\d{1,2}(?:st|nd|rd|th)?,?\\s+)?)?(?:\\d{4}s?|\\d{2}s)\\b`, 'i'), message: 'Date-first opener ("In 1995, …") delays the hook — lead with the consequence, place the date later.', severity: 'major'},
	{rule: 'hook.date-first', re: new RegExp(`^\\W*(?:on\\s+)?(?:${DAY_ALT},?\\s+)?(?:the\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_ALT}\\b`, 'i'), message: 'Date-first opener ("On 23 February, …") delays the hook — lead with the consequence, place the date later.', severity: 'major'},
	{rule: 'hook.date-first', re: /^\W*\d{4}\s*[,:.—–-]/, message: 'Date-first opener ("1995: …") delays the hook — lead with the consequence, place the date later.', severity: 'major'},
	{rule: 'hook.did-you-know', re: /^\W*did\s+you\s+know\b/i, message: '"Did you know…" is a weak, overused opener (minor) — state the fact directly.', severity: 'minor'},
];

/**
 * Generic endings the channel avoids (unanchored, case-insensitive; test the
 * final sentence(s)). Rule ids: ending.generic-recap, ending.engagement-bait,
 * ending.cta-bait, ending.sign-off.
 */
export const GENERIC_ENDINGS: TextRule[] = [
	{rule: 'ending.generic-recap', re: /\band\s+that(?:'|’)?s\s+(?:the\s+(?:story|tale)|how\s+it\s+(?:ended|happened)|what\s+happened)\b/i, message: '"And that\'s the story…" is a flat recap — end on the payoff line.', severity: 'major'},
	{rule: 'ending.engagement-bait', re: /\blet\s+(?:us|me)\s+know\b/i, message: '"Let us know…" is engagement bait — end on the story.', severity: 'major'},
	{rule: 'ending.engagement-bait', re: /\bcomment\s+(?:below|down\s+below)\b|\bin\s+the\s+comments\b/i, message: '"Comment below" is engagement bait — end on the story.', severity: 'major'},
	{rule: 'ending.engagement-bait', re: /\bwhat\s+do\s+you\s+think\b/i, message: '"What do you think?" is a generic ending question — end on the payoff line.', severity: 'major'},
	{rule: 'ending.cta-bait', re: /\bfollow\s+(?:us\s+|me\s+)?for\s+more\b/i, message: '"Follow for more" is a generic CTA — the end card handles calls to action.', severity: 'major'},
	{rule: 'ending.cta-bait', re: /\blike\s+and\s+subscribe\b|\bsmash\s+(?:that|the)\s+like\b|\bhit\s+(?:that|the)\s+subscribe\b|\bdon(?:'|’)t\s+forget\s+to\s+subscribe\b/i, message: '"Like and subscribe" is a generic CTA — the end card handles calls to action.', severity: 'major'},
	{rule: 'ending.sign-off', re: /\bthanks?\s+(?:you\s+)?for\s+watching\b/i, message: '"Thanks for watching" breaks the loop — end on the payoff line.', severity: 'major'},
	{rule: 'ending.sign-off', re: /\bsee\s+you\s+(?:next\s+time|in\s+the\s+next)\b/i, message: '"See you next time" breaks the loop — end on the payoff line.', severity: 'major'},
];

/* ================================================================ marker lexicons */

/**
 * Curated lowercase lexicons used by many analyzers. Phrases are matched
 * whole-word (see `hasMarker`).
 *  - contrast:    turns of direction ("but", "yet", "instead") — signal tension/twists inside a sentence.
 *  - mystery:     unknowns, concealment and secrecy ("hidden", "secret", "nobody knew") — open curiosity loops.
 *  - stakes:      what could be lost ("collapse", "bankrupt", "fortune", "prison") — raise consequence.
 *  - emotion:     affective words ("panic", "desperate", "shock") — human stakes.
 *  - twist:       reversal/revelation cues ("turned out", "in fact", "the truth") — payoffs and turns.
 *  - consequence: outcome words ("sentenced", "collapsed", "lost", "fined") — resolution/fallout.
 *  - time:        sequencing/urgency ("then", "three days later", "overnight", "by the end of").
 *  - question:    interrogatives and question frames ("why", "how did", "what happened") — explicit loops.
 *  - certainty:   documented/definitive language ("records show", "confirmed", "convicted").
 *  - hedge:       uncertainty language ("allegedly", "reportedly", "may have") — needed for allegations, weak in hooks.
 */
export const MARKERS: {
	contrast: string[];
	mystery: string[];
	stakes: string[];
	emotion: string[];
	twist: string[];
	consequence: string[];
	time: string[];
	question: string[];
	certainty: string[];
	hedge: string[];
} = {
	contrast: ['but', 'yet', 'however', 'instead', 'although', 'though', 'despite', 'while', 'whereas', 'only', 'except', 'rather than', 'on paper', 'in reality', 'actually', 'nobody', 'never', 'still'],
	mystery: ['hidden', 'hid', 'hide', 'secret', 'secretly', 'concealed', 'buried', 'unknown', 'nobody knew', 'no one knew', 'missing', 'vanished', 'disappeared', 'mystery', 'mysterious', 'unexplained', 'behind the scenes', 'cover-up', 'covered up', 'unnoticed', 'undetected', 'fake', 'fictitious', 'error account'],
	stakes: ['collapse', 'collapsed', 'bankrupt', 'bankruptcy', 'ruin', 'ruined', 'fortune', 'billion', 'billions', 'million', 'millions', 'savings', 'lose everything', 'everything', 'prison', 'jail', 'survive', 'brought down', 'wiped out', 'life savings', 'jobs', 'livelihoods', 'capital', 'insolvent', 'default'],
	emotion: ['panic', 'panicked', 'desperate', 'desperately', 'fear', 'afraid', 'terrified', 'shock', 'shocked', 'stunned', 'anger', 'furious', 'betrayed', 'betrayal', 'greed', 'shame', 'humiliation', 'pride', 'hope', 'devastated', 'staggering', 'reckless', 'fled'],
	twist: ['turned out', 'in fact', 'the truth', 'it was all', 'there was no', 'never existed', 'the real', 'except', 'little did', 'what nobody', 'only then', 'it emerged', 'revealed', 'it was a lie', 'fake', 'all along', 'not what it seemed'],
	consequence: ['sentenced', 'jailed', 'convicted', 'fined', 'banned', 'collapsed', 'lost', 'wiped out', 'bankrupt', 'arrested', 'charged', 'resigned', 'fired', 'sold', 'bought', 'failed', 'closed', 'liquidated', 'nationalised', 'bailed out', 'undone', 'ended'],
	time: ['then', 'later', 'days later', 'weeks later', 'months later', 'years later', 'hours later', 'overnight', 'by the end of', 'within', 'in just', 'suddenly', 'that night', 'that morning', 'the next day', 'the next morning', 'until', 'before', 'after', 'eventually', 'finally', 'meanwhile', 'at the same time', 'deadline'],
	question: ['why', 'how', 'what', 'who', 'where', 'when', 'how did', 'how could', 'what happened', 'why did', 'why would', 'what if', 'was it', 'could'],
	certainty: ['records show', 'according to', 'documented', 'confirmed', 'convicted', 'pleaded guilty', 'the inquiry found', 'court found', 'officially', 'on record', 'admitted', 'proved', 'proven', 'verified'],
	hedge: ['allegedly', 'reportedly', 'apparently', 'may have', 'might have', 'could have', 'possibly', 'perhaps', 'some say', 'rumoured', 'it is said', 'believed to', 'thought to', 'suspected', 'probably', 'likely', 'around', 'roughly', 'about', 'nearly', 'almost'],
};

const markerCache = new Map<string, RegExp>();
function markerRe(marker: string): RegExp {
	let re = markerCache.get(marker);
	if (!re) {
		const body = marker
			.trim()
			.toLowerCase()
			.split(/\s+/)
			.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
			.join('\\s+');
		re = new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'u');
		markerCache.set(marker, re);
	}
	return re;
}

/** Markers from `list` present in the text (whole-word, phrase-aware, case-insensitive), in list order, unique. */
export function hasMarker(text: string, list: string[]): string[] {
	const t = stripMarkup(text).toLowerCase().replace(/[’]/g, '\'');
	const out: string[] = [];
	for (const m of list) if (!out.includes(m) && markerRe(m).test(t)) out.push(m);
	return out;
}

/* ================================================================ ids & time */

/** FNV-1a 32-bit hash of the UTF-8 bytes, as 8 lowercase hex characters. */
export function shortHash(s: string): string {
	const bytes = new TextEncoder().encode(s ?? '');
	let h = 0x811c9dc5;
	for (let i = 0; i < bytes.length; i++) {
		h ^= bytes[i];
		h = Math.imul(h, 0x01000193) >>> 0;
	}
	return h.toString(16).padStart(8, '0');
}

/** Lowercase hyphenated id matching /^[a-z0-9][a-z0-9-]*$/ (diacritics folded, & → and). Empty → "untitled". */
export function slugify(s: string, max = 48): string {
	let out = (s ?? '')
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/['’]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	const limit = Math.max(1, Math.floor(max));
	if (out.length > limit) {
		out = out.slice(0, limit);
		const cut = out.lastIndexOf('-');
		if (cut >= Math.floor(limit / 2)) out = out.slice(0, cut);
		out = out.replace(/-+$/g, '');
	}
	return out || 'untitled';
}

/** Current time as an ISO string — the only clock access in intel/. */
export function nowIso(): string {
	return new Date().toISOString();
}

/** Month name/abbreviation → 1..12 (undefined when not a month). */
export function monthIndex(name: string): number | undefined {
	const n = name.toLowerCase().replace(/\.$/, '');
	const i = MONTHS.findIndex((m) => m === n || (n.length >= 3 && m.startsWith(n) && (n.length === 3 || n === 'sept')));
	return i >= 0 ? i + 1 : undefined;
}

/** Distinct rules from `rules` whose pattern matches the (markup-stripped) text, in declaration order. */
export function matchRules(text: string, rules: TextRule[]): TextRule[] {
	const plain = stripMarkup(text).trim();
	const seen = new Set<string>();
	const out: TextRule[] = [];
	for (const r of rules) {
		if (seen.has(r.rule) || !r.re.test(plain)) continue;
		seen.add(r.rule);
		out.push(r);
	}
	return out;
}
