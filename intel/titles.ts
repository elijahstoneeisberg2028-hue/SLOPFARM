/**
 * Story Intelligence — title options and their evaluation.
 *
 * Titles are built ONLY from usable research claims (verified / interpretation)
 * and the episode's own names, via the hook fact sheet: a template is skipped
 * when a slot is empty, and every candidate is fact-checked with
 * checkTextSupport before it is returned.
 *
 * Evaluation scores curiosity, specificity, clarity, relevance, uniqueness,
 * length and accuracy, estimates the fit per discovery surface, and flags
 * misleading promises ("secret", "nobody", "billion" …) the script does not
 * deliver and legal wording stronger than the research's legal stage.
 *
 * Isomorphic and deterministic (apart from `createdAt`).
 */
import type {CriterionScore, Hook, HookStrategy, OptionEvaluation, RuleFlag, TitleOption, TitleStrategy} from './schema';
import {TitleStrategy as TitleStrategyEnum} from './schema';
import {MARKERS, contentWords, countWords, hasMarker, nowIso, overlap, shortHash, stripMarkup} from './text';
import {checkTextSupport, extractNames, extractNumbers, type ClaimLike} from './facts';
import {usableClaims, type StoryContext} from './context';
import {buildFactSheet} from './hooks';

/* ================================================================ constants */

/** Title length targets: 30–50 characters is ideal; YouTube truncates long titles in feeds; 70 is the hard maximum. */
export const TITLE_LENGTH = {idealMin: 30, idealMax: 50, max: 70} as const;

/** Criterion weights (sum 1). Accuracy is also a gate: an unsupported fact makes the title ineligible. */
export const TITLE_WEIGHTS = {curiosity: 0.2, specificity: 0.15, clarity: 0.15, relevance: 0.15, uniqueness: 0.1, length: 0.15, accuracy: 0.1} as const;

const FLAG_PENALTY: Record<RuleFlag['severity'], number> = {critical: 30, major: 10, minor: 3, info: 0};

/** Names that need no research support (the channel itself). */
export const CHANNEL_NAMES = ['Interesting Trades', 'INTERESTING TRADES'];

/** Human labels of the title strategies. */
export const TITLE_STRATEGY_LABEL: Record<TitleStrategy, string> = {
	'curiosity-gap': 'Curiosity gap',
	'specific-number': 'Specific number',
	contradiction: 'Contradiction',
	character: 'Character',
	consequence: 'Consequence',
	question: 'Question',
	how: 'How',
	label: 'Label',
};

const HOOK_TO_TITLE: Record<HookStrategy, TitleStrategy> = {
	consequence: 'consequence',
	mystery: 'curiosity-gap',
	contradiction: 'contradiction',
	money: 'specific-number',
	character: 'character',
	institutional: 'consequence',
	question: 'question',
	reveal: 'curiosity-gap',
	countdown: 'consequence',
	'in-medias-res': 'consequence',
};

/* ================================================================ promise & legal wording */

/** Promise words a title (or hook) makes that the script must deliver. */
const PROMISES: Array<{rule: string; re: RegExp; delivers: RegExp; label: string; claimOnly?: boolean}> = [
	{rule: 'secret', re: /\b(secret\w*|hidden|hid|concealed)\b/i, delivers: /\b(secret\w*|hid|hidden|hide|hiding|conceal\w*|buried|error account)\b/i, label: 'a secret'},
	{rule: 'nobody', re: /\b(nobody|no one|no-one)\b/i, delivers: /\b(nobody|no one|no-one)\b/i, label: '"nobody"'},
	{rule: 'never', re: /\bnever\b/i, delivers: /\b(never|nobody|no one|did not|didn't|nothing)\b/i, label: '"never"'},
	{rule: 'billion', re: /\bbillions?\b/i, delivers: /\bbillions?\b|\b\d+(?:\.\d+)?\s*(?:bn|b)\b/i, label: 'a billion-scale figure'},
	{rule: 'truth', re: /\b(truth|real reason|untold|exposed|revealed)\b/i, delivers: /\b(found|inquiry|revealed|report|investigation|truth)\b/i, label: 'a revelation'},
	{rule: 'superlative', re: /\b(biggest|largest|worst|richest|first|only|greatest|most)\b/i, delivers: /$^/, label: 'a superlative', claimOnly: true},
];
/** Hype words that promise nothing checkable (editorial flag only). */
const HYPE = /\b(shocking|insane|crazy|unbelievable|mind-?blowing|you won't believe|jaw-?dropping)\b/i;

/** Rank of each research legalStage (higher = further along the legal process). */
export const LEGAL_RANK: Record<string, number> = {none: 0, accusation: 1, charge: 2, finding: 3, settlement: 3, appeal: 4, conviction: 4, sentence: 5};

/** Legal wording and the minimum legal stage a supporting claim must have. */
const LEGAL_WORDS: Array<{re: RegExp; min: number; label: string}> = [
	{re: /\b(convicted|guilty|jailed|imprisoned|prison|jail|sentenced|criminal|convict)\b/i, min: 4, label: 'conviction'},
	{re: /\b(fraud\w*|scam\w*|stole|stolen|steal\w*|theft|thief|embezzl\w*|swindl\w*|crook\w*|con artist|ponzi)\b/i, min: 3, label: 'a finding of wrongdoing'},
	{re: /\b(charged|indicted|prosecuted)\b/i, min: 2, label: 'a charge'},
	{re: /\b(arrested|caught)\b/i, min: 1, label: 'an arrest or accusation'},
];
const HEDGE = /\b(allegedly|accused|alleged|accusation|suspected|charged with|indicted for)\b/i;
/** A legal word preceded by a negation ("never charged", "was not convicted") asserts no legal step, so it needs no legal stage. */
const NEGATED = /\b(?:never|not|no|wasn't|weren't|isn't|aren't|hasn't|haven't|hadn't|without)\s+(?:(?:been|being|ever|once|formally|criminally|publicly)\s+)*$/i;
const isNegated = (text: string, index: number) => NEGATED.test(text.slice(Math.max(0, index - 40), index));

export interface PromiseResult {
	word: string;
	rule: string;
	delivered: boolean;
	evidence: string;
}

/** Promise words in `text` and whether the narration (or, for superlatives, a usable claim) delivers each. */
export function promiseCheck(text: string, ctx: StoryContext): PromiseResult[] {
	const plain = stripMarkup(text);
	const narration = ctx.scenes.map((s) => s.text).join(' ');
	const claims = usableClaims(ctx);
	const out: PromiseResult[] = [];
	for (const p of PROMISES) {
		const m = p.re.exec(plain);
		if (!m) continue;
		const word = m[0];
		if (p.claimOnly) {
			const wre = new RegExp(`\\b${word}\\b`, 'i');
			const c = claims.find((x) => wre.test(stripMarkup(x.claim)));
			out.push({word, rule: p.rule, delivered: !!c, evidence: c ? `${c.id}: ${stripMarkup(c.claim)}` : `no usable claim states "${word}"`});
			continue;
		}
		const nm = p.delivers.exec(narration);
		const c = nm ? undefined : claims.find((x) => p.delivers.test(stripMarkup(x.claim)) && ctx.scenes.some((s) => s.claims.includes(x.id)));
		out.push({word, rule: p.rule, delivered: !!nm || !!c, evidence: nm ? `narration: "…${nm[0]}…"` : c ? `${c.id} (cited on screen): ${stripMarkup(c.claim)}` : `the script never delivers ${p.label}`});
	}
	return out;
}

export interface LegalWordingIssue {
	word: string;
	required: string;
	/** Highest legal stage among the supporting claims ('none' when no legal claim). */
	stage: string;
	claims: string[];
}

/**
 * Legal words in `text` ("convicted", "fraud", "charged" …) whose required legal
 * stage is not reached by any of `claims` (e.g. "convicted" when the cited claim
 * is only an accusation). Hedged wording ("allegedly", "accused of") only needs
 * an accusation.
 */
export function legalWordingIssues(text: string, claims: ClaimLike[]): LegalWordingIssue[] {
	const plain = stripMarkup(text);
	const best = claims.reduce((a, c) => Math.max(a, LEGAL_RANK[c.legalStage ?? 'none'] ?? 0), 0);
	const stage = Object.entries(LEGAL_RANK).find(([, r]) => r === best)?.[0] ?? 'none';
	const out: LegalWordingIssue[] = [];
	for (const l of LEGAL_WORDS) {
		const m = [...plain.matchAll(new RegExp(l.re.source, 'gi'))].find((x) => !isNegated(plain, x.index ?? 0));
		if (!m) continue;
		const sentence = plain.split(/(?<=[.!?])\s+/).find((s) => l.re.test(s)) ?? plain;
		const min = HEDGE.test(sentence) ? 1 : l.min;
		if (best >= min) continue;
		out.push({word: m[0], required: l.label, stage, claims: claims.filter((c) => (c.legalStage ?? 'none') !== 'none').map((c) => `${c.id} (${c.legalStage})`)});
	}
	return out;
}

/* ================================================================ generation */

const SMALL = new Set(['a', 'an', 'the', 'and', 'or', 'in', 'of', 'for', 'to', 'on', 'at', 'by']);
/** Title case that keeps short function words lowercase (except the first word). */
const titleCase = (s: string) => s.split(/\s+/).map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
const cap = (s: string) => s.replace(/\b([a-z])/g, (_m, c: string) => c.toUpperCase());
const uniq = <T,>(xs: T[]) => [...new Set(xs)];
/** Normalised text for de-duplication. */
export const normaliseTitle = (t: string) => stripMarkup(t).toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}£$€¥]+/gu, ' ').trim();

/** Common headline words that Title Case capitalises but that are never names. */
const TITLE_VOCAB = new Set(
	('a an the and or but of in on at by for to from with into inside behind who what why how when where which that this these those was were is are did does do had has have ' +
		'broke break breaks sank sink sunk fall fell falls rise rose lost lose loses loss losses hole hid hide hides hiding hidden account accounts error errors profit profits ' +
		'bank banks banker trader traders trade trades trading prison jail sold sell bought buy founded founder one two three man woman men deal deals bet bets money crash ' +
		'collapse collapsed ruin ruined end ended last first fortune million billion years year old day days nobody checking checked check secret story inside behind ' +
		'became become nearly almost only just still never ever every all half years-old year-old sentence sentenced court ' +
		'about after against before over under out up down off again told tell tells telling knew know knows known truth real reason untold happened happens ' +
		'really mystery scandal gamble gambled rogue biggest largest worst greatest richest most more less than nothing everything everyone anyone someone ' +
		'it its it’s he his she her they their them you your we our i my me not no yes can could would should will might must be been being go went gone ' +
		'make made get got take took way ways time times stories game plan').split(/\s+/),
);

/**
 * Sentence-case form of a title for fact checking: Title Case capitalises
 * ordinary words ("The Fall of Barings"), which the name extractor would read as
 * names. A capitalised word is lowered only when it is a known headline word or
 * appears in lowercase in the research/narration — unknown capitalised words
 * (a fabricated "John Smith") stay names and must be supported.
 */
export function factCheckForm(text: string, ctx: StoryContext): string {
	const corpus = new Set<string>();
	for (const t of [...ctx.claims.map((c) => c.claim), ...ctx.scenes.map((s) => s.text)]) for (const w of stripMarkup(t).match(/\b[a-z][a-z'’-]*\b/g) ?? []) corpus.add(w);
	const known = new Set(ctx.knownNames.flatMap((n) => n.split(/\s+/)));
	return stripMarkup(text).replace(/\b[A-Z][a-z'’-]+\b/g, (w: string, offset: number, all: string) => {
		const lower = w.toLowerCase();
		const sentenceStart = offset === 0 || /[.!?:]\s*$/.test(all.slice(0, offset));
		if (sentenceStart || known.has(w.replace(/['’]s$/, ''))) return w;
		const base = lower.replace(/['’]s$/, '');
		return TITLE_VOCAB.has(base) || corpus.has(base) || base.split('-').every((p) => TITLE_VOCAB.has(p) || /^\d+$/.test(p)) ? lower : w;
	});
}

/** Claims that support every fact of `text` (null when any fact is unsupported). */
function supportOf(text: string, ctx: StoryContext): string[] | null {
	const r = checkTextSupport(factCheckForm(text, ctx), usableClaims(ctx), {ignoreNames: CHANNEL_NAMES});
	if (r.unsupported.length) return null;
	return uniq(r.facts.flatMap((f) => f.support.claimIds.slice(0, 1)));
}

/**
 * Generate title options (≥ 8 when the research allows) across the title
 * strategies. Every option lists the claims it relies on and states no fact a
 * usable claim does not support. `opts.hooks` adds short eligible hooks as
 * title candidates.
 */
export function generateTitles(ctx: StoryContext, opts?: {hooks?: Hook[]}): TitleOption[] {
	const fs = buildFactSheet(ctx);
	const usable = usableClaims(ctx);
	const role = fs.role ? cap(fs.role) : null;
	const inst = fs.institution?.name ?? null;
	const actor = fs.actor;
	const collapseClaim = fs.collapse?.claim ?? null;
	const drafts: Array<{text: string; strategy: TitleStrategy; claims: Array<string | null | undefined>; rationale: string}> = [];
	const add = (ok: unknown, text: string, strategy: TitleStrategy, claims: Array<string | null | undefined>, rationale: string) => {
		if (ok) drafts.push({text, strategy, claims, rationale});
	};

	add(fs.loss && role, `${fs.loss?.short} Lost by One ${role}`, 'specific-number', [fs.loss?.claim, ...(actor?.claims.slice(0, 1) ?? [])], 'Leads with the documented loss in compact feed form.');
	add(fs.loss && inst, `How ${inst} Lost ${fs.loss?.short}`, 'how', [fs.loss?.claim, ...(fs.institution?.claims.slice(0, 1) ?? [])], 'Promises the mechanism behind the documented loss.');
	add(fs.profit && fs.hidden, `A ${fs.profit?.short} Profit Hiding a ${fs.hidden?.short} Hole`, 'contradiction', [fs.profit?.claim, fs.hidden?.claim], 'Two documented figures that contradict each other.');
	add(fs.founded && fs.sale, `Founded in ${fs.founded?.year}. Sold for ${fs.sale?.short}.`, 'contradiction', [fs.founded?.claim, fs.sale?.claim], 'Two centuries of history against a one-pound sale — both documented.');
	add(fs.actorAge && inst && collapseClaim, `The ${fs.actorAge?.age}-Year-Old Who Broke ${inst}`, 'character', [...(fs.actorAge?.claims ?? []), collapseClaim], 'Puts the person first: age and outcome are both documented.');
	add(actor && inst && collapseClaim, `${actor?.name} and the Fall of ${inst}`, 'label', [actor?.claims[0], collapseClaim], 'Plain label: the search terms people actually type.');
	add(fs.sale && inst, `Sold for ${fs.sale?.short}: The Fall of ${inst}`, 'consequence', [fs.sale?.claim, collapseClaim], 'Leads with the documented consequence.');
	add(fs.mysteryObject && inst && collapseClaim, `The ${fs.mysteryObject?.error ? 'Error Account' : 'Account'} That Sank ${inst}`, 'curiosity-gap', [fs.mysteryObject?.claim, collapseClaim], 'Withholds the account number — the video reveals it.');
	add(fs.mysteryObject && fs.hidden, `How Account ${fs.mysteryObject?.ident} Hid ${fs.hidden?.short}`, 'how', [fs.mysteryObject?.claim, fs.hidden?.claim], 'A concrete, checkable mechanism with a number.');
	add(role && fs.age && fs.loss, `How Did One ${role} Sink a ${fs.age?.years}-Year-Old Bank?`, 'question', [...(fs.age?.claims ?? []), fs.loss?.claim], 'A question the video answers, backed by two dated claims.');
	add(fs.loss && role, `${fs.loss?.short} in Losses. One ${role}.`, 'specific-number', [fs.loss?.claim], 'Number first, then the human scale.');
	add(role && inst && collapseClaim, `The ${role} Who Broke ${inst}`, 'consequence', [collapseClaim, ...(actor?.claims.slice(0, 1) ?? [])], 'Consequence label in the channel style.');
	const nobody = actor ? usable.find((c) => /\b(nobody|no one)\b/i.test(c.claim) && new RegExp(`\\b${actor.surname}\\b`, 'i').test(c.claim)) : undefined;
	add(nobody && actor, `Why Was Nobody Checking ${actor?.surname}?`, 'question', [nobody?.id], 'Question built on a documented interpretation claim.');
	// "Sentenced to", not "… in Prison": the sentence is documented, time actually served often differs.
	add(fs.sentence && actor, `${actor?.name}: Sentenced to ${titleCase(fs.sentence?.phrase ?? '')}`, 'character', [fs.sentence?.claim], 'Character outcome; the sentence is a documented court outcome.');

	// The episode's own title and short eligible hooks are candidates too.
	const meta = stripMarkup(ctx.episode.meta.title ?? '').trim();
	if (meta) drafts.push({text: meta, strategy: 'label', claims: [], rationale: 'The episode title as written in episode.json.'});
	for (const h of opts?.hooks ?? []) {
		const text = stripMarkup(h.text).replace(/[.]\s*$/, '').trim();
		if (h.status === 'rejected' || text.length > TITLE_LENGTH.idealMax + 5 || text.length < 15) continue;
		drafts.push({text, strategy: HOOK_TO_TITLE[h.strategy] ?? 'consequence', claims: h.claims, rationale: `From hook ${h.id} (${h.strategy}).`});
	}

	const seen = new Set<string>();
	const createdAt = nowIso();
	const out: TitleOption[] = [];
	for (const d of drafts) {
		const key = normaliseTitle(d.text);
		if (!key || seen.has(key)) continue;
		const support = supportOf(d.text, ctx);
		if (!support) continue;
		const claimIds = uniq([...d.claims.filter((c): c is string => !!c && ctx.claimById.has(c)), ...support]).filter((c) => usable.some((u) => u.id === c));
		if (legalWordingIssues(d.text, usable).length) continue;
		seen.add(key);
		out.push({id: `ti-${shortHash(key)}`, text: d.text, strategy: d.strategy, claims: claimIds, source: 'auto', rationale: d.rationale, status: 'candidate', createdAt});
	}
	return out;
}

/* ================================================================ evaluation */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Key entities of the episode for search: institution, actor surname and the subject's names. */
function keyEntities(ctx: StoryContext): string[] {
	const fs = buildFactSheet(ctx);
	const names = [fs.institution?.name, fs.actor?.surname, ...extractNames(ctx.episode.meta.subject ?? '', ctx.knownNames).map((n) => n.raw.split(/\s+/).pop())];
	return uniq(names.filter((n): n is string => !!n && n.length > 1).map((n) => n.toLowerCase()));
}

/** Length score: 1 inside 30–50 chars, falling off below and above; 0 beyond the 70-char hard maximum. */
export function titleLengthScore(chars: number): number {
	if (chars > TITLE_LENGTH.max) return 0;
	if (chars >= TITLE_LENGTH.idealMin && chars <= TITLE_LENGTH.idealMax) return 1;
	if (chars < TITLE_LENGTH.idealMin) return clamp01(0.4 + (0.6 * chars) / TITLE_LENGTH.idealMin);
	return clamp01(1 - (0.6 * (chars - TITLE_LENGTH.idealMax)) / (TITLE_LENGTH.max - TITLE_LENGTH.idealMax));
}

/**
 * Evaluate a title option: weighted criteria (0..100), discovery-surface fit
 * (0..1 per surface), rule flags and a one-line explanation. Unknown or
 * unusable claim ids, an unsupported fact, legal wording beyond the research's
 * legal stage or more than 70 characters make it ineligible.
 */
export function evaluateTitle(option: Pick<TitleOption, 'id' | 'text' | 'claims'> & {strategy?: TitleStrategy}, ctx: StoryContext, others?: {options?: Array<{id?: string; text: string}>; episodeTitles?: string[]}): OptionEvaluation {
	const text = stripMarkup(option.text).trim();
	const chars = text.length;
	const words = countWords(text);
	const usable = usableClaims(ctx);
	const usableIds = new Set(usable.map((c) => c.id));
	const flags: RuleFlag[] = [];

	// accuracy
	const support = checkTextSupport(factCheckForm(text, ctx), usable, {ignoreNames: CHANNEL_NAMES});
	for (const f of support.unsupported) flags.push({rule: 'title.unsupported-fact', severity: 'critical', message: `${f.kind} "${f.value}" is not supported by any verified or interpretation claim.`});
	const unknown = option.claims.filter((c) => !ctx.claimById.has(c));
	if (unknown.length) flags.push({rule: 'title.unknown-claim', severity: 'critical', message: `Unknown claim id(s): ${unknown.join(', ')}.`});
	const unusable = option.claims.filter((c) => ctx.claimById.has(c) && !usableIds.has(c));
	if (unusable.length) flags.push({rule: 'title.unusable-claim', severity: 'critical', message: `Cites claim(s) that are not verified/interpretation: ${unusable.map((c) => `${c} (${ctx.claimById.get(c)!.status})`).join(', ')}.`});
	for (const l of legalWordingIssues(text, usable)) flags.push({rule: 'title.legal-stage', severity: 'critical', message: `"${l.word}" implies ${l.required}, but the research only reaches "${l.stage}".`});
	const promises = promiseCheck(text, ctx);
	for (const p of promises.filter((x) => !x.delivered)) flags.push({rule: 'title.promise-unsupported', severity: 'major', message: `Misleading clickbait: the title promises "${p.word}" but ${p.evidence}.`});
	if (HYPE.test(text)) flags.push({rule: 'title.hype', severity: 'minor', message: 'Hype word without a checkable promise — let the documented fact carry the title.'});
	if (chars > TITLE_LENGTH.max) flags.push({rule: 'title.too-long', severity: 'critical', message: `${chars} characters — over the ${TITLE_LENGTH.max}-character hard maximum.`});
	else if (chars > TITLE_LENGTH.idealMax) flags.push({rule: 'title.long', severity: 'minor', message: `${chars} characters — feeds truncate after about ${TITLE_LENGTH.idealMax}.`});
	if (/[A-Z]{5,}/.test(text.replace(/\b(?:INTERESTING|TRADES)\b/g, ''))) flags.push({rule: 'title.all-caps', severity: 'minor', message: 'All-caps words read as shouting.'});
	const accuracy = support.unsupported.length || unknown.length || unusable.length ? 0 : 1;

	// curiosity
	const lower = text.toLowerCase();
	const nums = extractNumbers(text).filter((n) => n.kind !== 'ordinal');
	const intrigue = [hasMarker(text, MARKERS.mystery).length, hasMarker(text, MARKERS.contrast).length, hasMarker(text, MARKERS.twist).length].reduce((a, b) => a + b, 0);
	const question = /\?\s*$/.test(text) || /^(how|why|what|who)\b/i.test(text);
	const stakes = hasMarker(text, MARKERS.stakes).length + hasMarker(text, MARKERS.consequence).length + (/\b(broke|sank|fall|lost|undone|collapse\w*)\b/i.test(text) ? 1 : 0);
	const contrast = /\.\s+\S/.test(text) && nums.length >= 2;
	const curiosity = clamp01(0.25 + 0.2 * Math.min(2, intrigue) + (question ? 0.2 : 0) + 0.12 * Math.min(2, stakes) + (contrast ? 0.2 : 0) + (nums.length ? 0.08 : 0) - (option.strategy === 'label' ? 0.15 : 0));

	// specificity
	const names = extractNames(text, ctx.knownNames).length;
	const specificity = clamp01(0.2 + 0.25 * Math.min(2, nums.length) + 0.2 * Math.min(2, names));

	// clarity
	const properNouns = (text.match(/\b[A-Z][a-z]+/g) ?? []).length - (text.match(/(?:^|[.?!:]\s+)[A-Z][a-z]+/g) ?? []).length;
	const clarity = clamp01(1 - (words > 9 ? 0.08 * (words - 9) : 0) - (names > 2 ? 0.15 * (names - 2) : 0) - (/[;—]/.test(text) ? 0.05 : 0) - (properNouns > 4 ? 0.1 : 0));

	// relevance
	const entities = keyEntities(ctx);
	const present = entities.filter((e) => new RegExp(`\\b${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower));
	const subjectWords = contentWords(`${ctx.episode.meta.subject ?? ''} ${ctx.episode.meta.title} ${ctx.episode.meta.hook ?? ''}`);
	const ownWords = contentWords(text);
	const topical = ownWords.filter((w) => subjectWords.includes(w)).length;
	const relevance = clamp01(0.3 + 0.25 * Math.min(2, present.length) + 0.1 * Math.min(2, topical) + (option.claims.length ? 0.1 : 0));

	// uniqueness
	const peers = [...(others?.options ?? []).filter((o) => o.id !== option.id && normaliseTitle(o.text) !== normaliseTitle(text)).map((o) => o.text), ...(others?.episodeTitles ?? [])];
	const maxSim = peers.reduce((a, p) => Math.max(a, overlap(ownWords, contentWords(p))), 0);
	const dupEpisode = (others?.episodeTitles ?? []).some((t) => normaliseTitle(t) === normaliseTitle(text));
	if (dupEpisode) flags.push({rule: 'title.duplicate-episode', severity: 'major', message: 'Another episode already uses this title.'});
	const uniqueness = dupEpisode ? 0 : clamp01(1 - maxSim);

	const length = titleLengthScore(chars);
	const vals = {curiosity, specificity, clarity, relevance, uniqueness, length, accuracy};
	const reasons: Record<keyof typeof vals, string> = {
		curiosity: `${intrigue ? `${intrigue} mystery/contrast marker(s)` : 'no mystery marker'}${question ? ', open question' : ''}${contrast ? ', two figures in tension' : ''}${stakes ? ', clear stakes' : ''}.`,
		specificity: `${nums.length} number(s), ${names} name(s).`,
		clarity: `${words} words${names > 2 ? `, ${names} names` : ''}.`,
		relevance: present.length ? `Names ${present.join(', ')}.` : 'Names none of the episode\'s key entities.',
		uniqueness: peers.length ? `Max word overlap with other titles ${Math.round(maxSim * 100)}%.` : 'No other titles to compare.',
		length: `${chars} characters (ideal ${TITLE_LENGTH.idealMin}–${TITLE_LENGTH.idealMax}, max ${TITLE_LENGTH.max}).`,
		accuracy: accuracy ? `Every fact is supported${support.facts.length ? ` (${uniq(support.facts.flatMap((f) => f.support.claimIds.slice(0, 1))).join(', ')})` : ''}.` : 'States facts the research does not support.',
	};
	const criteria: CriterionScore[] = (Object.keys(TITLE_WEIGHTS) as Array<keyof typeof TITLE_WEIGHTS>).map((k) => ({criterion: k, value: r2(vals[k]), weight: TITLE_WEIGHTS[k], reason: reasons[k]}));
	const weighted = criteria.reduce((a, c) => a + c.value * c.weight, 0) * 100;
	const total = Math.max(0, Math.round(weighted - flags.reduce((a, f) => a + FLAG_PENALTY[f.severity], 0)));
	const eligible = !flags.some((f) => f.severity === 'critical');

	const shortness = chars <= 40 ? 1 : clamp01(1 - (chars - 40) / 40);
	const surfaces = {
		shortsFeed: r2(clamp01(0.5 * shortness + 0.5 * curiosity)),
		search: r2(clamp01(0.6 * (entities.length ? present.length / Math.min(2, entities.length) : 0.5) + 0.4 * specificity)),
		browse: r2(clamp01(0.5 * clarity + 0.5 * curiosity)),
		channelPage: r2(clamp01(0.45 * clarity + 0.35 * curiosity + 0.2 * length)),
	};
	const best = (Object.entries(surfaces) as Array<[string, number]>).sort((a, b) => b[1] - a[1])[0];
	const SURFACE_NOTE: Record<string, string> = {
		shortsFeed: 'short and curious, but in the Shorts feed the first frame sells the video, not the title',
		search: present.length ? `carries the search terms ${present.join(', ')}` : 'lacks the names people search for',
		browse: 'clear with some intrigue for browse surfaces',
		channelPage: 'reads well next to the cover on the channel page',
	};
	const explanation = eligible
		? `${total}/100 · best on ${best[0]} (${best[1].toFixed(2)}): ${SURFACE_NOTE[best[0]]}.${flags.length ? ` ${flags.length} flag(s).` : ''}`
		: `Ineligible: ${flags.filter((f) => f.severity === 'critical').map((f) => f.message).join(' ')}`;
	return {criteria, total, flags, explanation, eligible, surfaces};
}

/** Evaluate every option against the others; returns the options with `evaluation` set (input order). */
export function evaluateTitles(options: TitleOption[], ctx: StoryContext, episodeTitles: string[] = []): TitleOption[] {
	return options.map((o) => ({...o, evaluation: evaluateTitle(o, ctx, {options, episodeTitles})}));
}

/** Best eligible option (highest total, then fewer flags, then shorter), or null. */
export function recommendTitle(options: TitleOption[]): TitleOption | null {
	const ok = options.filter((o) => o.evaluation?.eligible && o.status !== 'rejected');
	ok.sort((a, b) => b.evaluation!.total - a.evaluation!.total || a.evaluation!.flags.length - b.evaluation!.flags.length || a.text.length - b.text.length);
	return ok[0] ?? null;
}

/** Brief for an AI assistant: title strategies, length rules, usable claims and the required JSON shape. */
export function titlePrompt(ctx: StoryContext): {system: string; prompt: string} {
	const usable = usableClaims(ctx);
	const system = [
		'You write YouTube titles for INTERESTING TRADES, a faceless YouTube Shorts channel of documented financial-history stories (documentary, not investment advice).',
		'Integrity rules (non-negotiable): use ONLY facts stated in the research claims provided. Never invent figures, dates, names, quotes or outcomes. Distinguish allegation, charge and conviction.',
		'Every title lists the ids of the claims that support each fact it states. Never promise something the story does not deliver (no "secret", "nobody", "billion" unless the claims say so). No hype words, no all-caps.',
		`Length: ideally ${TITLE_LENGTH.idealMin}–${TITLE_LENGTH.idealMax} characters, never more than ${TITLE_LENGTH.max}.`,
		'Reply with JSON only.',
	].join('\n');
	const prompt = [
		`Episode: ${ctx.episode.meta.title}`,
		`Subject: ${ctx.episode.meta.subject ?? ''}`,
		`Opening line: ${ctx.scenes.find((s) => s.hasNarration)?.text ?? ''}`,
		'',
		'Write 10 genuinely different titles across these strategies:',
		...TitleStrategyEnum.options.map((s) => `- ${s}: ${TITLE_STRATEGY_LABEL[s]}`),
		'',
		'Remember the surfaces: in the Shorts feed the first frames sell the video and the title is secondary; search needs the subject\'s names; browse and the channel page need clarity plus intrigue.',
		'',
		'Usable research claims (id — text):',
		...usable.map((c) => `- ${c.id} — ${stripMarkup(c.claim)}${c.legalStage && c.legalStage !== 'none' ? ` [legal stage: ${c.legalStage}]` : ''}`),
		'',
		'Return exactly this JSON shape:',
		'{"titles": [{"text": "…", "strategy": "specific-number", "claims": ["C21"], "rationale": "…"}]}',
		`strategy must be one of: ${TitleStrategyEnum.options.join(', ')}.`,
	].join('\n');
	return {system, prompt};
}
