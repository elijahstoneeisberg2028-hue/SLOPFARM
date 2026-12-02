/**
 * Story Intelligence foundation tests: intel/text, facts, profiles, roles,
 * context and the Node loader, against the real barings-leeson fixture.
 */
import fs from 'node:fs';
import path from 'node:path';
import {Episode} from '../../../src/schema/episode';
import {Research} from '../../../src/schema/research';
import type {NarrationManifest} from '../../../src/lib/types';
import {computeTimeline} from '../../../src/lib/timeline';
import {PacingProfile} from '../../../intel/schema';
import * as T from '../../../intel/text';
import * as F from '../../../intel/facts';
import {DEFAULT_PROFILE, FORMATS, PACING_PROFILES, getProfile} from '../../../intel/profiles';
import {ROLE_BY_BEAT, ROLE_LABEL, ROLE_ORDER, roleForBeat} from '../../../intel/roles';
import {buildContext, estimateManifest, sceneAt, usableClaims} from '../../../intel/context';
import {loadStoryContext} from '../load';
import {episodePaths} from '../../paths';

type Check = (name: string, cond: boolean, detail?: string) => void;

const ID = 'barings-leeson';
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.abs(b);
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const show = (x: unknown) => JSON.stringify(x);

export const run = async (check: Check): Promise<void> => {
	const p = episodePaths(ID);
	const episode = Episode.parse(json(p.episode));
	const research = Research.parse(json(p.research));
	const manifest = json(p.manifest) as NarrationManifest;
	const claims = F.claimsFromResearch(research);
	const narration = Object.fromEntries(episode.scenes.map((s) => [s.id, s.narration]));
	const realDur = Object.fromEntries(manifest.scenes.map((s) => [s.id, s.duration]));

	/* ------------------------------------------------ text: sentences */
	const expectedSentences: Record<string, number> = {
		'cold-open': 1, 'the-bank': 1, 'the-trader': 1, 'two-jobs': 3, 'account-88888': 2, 'losses-grow': 1, kobe: 2,
		flight: 2, collapse: 1, 'one-pound': 1, verdict: 1, 'final-line': 1, 'end-card': 0,
	};
	for (const [id, n] of Object.entries(expectedSentences)) {
		const got = T.splitSentences(narration[id] ?? '');
		check(`splitSentences ${id} → ${n}`, got.length === n, show(got));
	}
	check(
		'splitSentences two-jobs exact',
		eq(T.splitSentences(narration['two-jobs']), ['He ran the trades — and the back office that checked them.', 'Auditors flagged it in 1994.', 'Nothing changed.']),
		show(T.splitSentences(narration['two-jobs'])),
	);
	check('splitSentences strips markup', eq(T.splitSentences(narration['account-88888']), ['His losses were buried in error account 88888.', 'London saw only profits.']));
	const tricky = T.splitSentences('Mr. Smith moved £1.2bn to the U.S. Inc. at 9 a.m. on Friday... Nobody noticed! Why? "Stop," he said. Done.');
	check('splitSentences abbreviations/decimals/ellipsis', eq(tricky, ['Mr. Smith moved £1.2bn to the U.S. Inc. at 9 a.m. on Friday... Nobody noticed!', 'Why?', '"Stop," he said.', 'Done.']), show(tricky));
	check('splitSentences empty', T.splitSentences('   ').length === 0);

	/* ------------------------------------------------ text: tokens, spoken form, estimates */
	check('tokenize keeps money/numbers whole', eq(T.tokenize('£827 million, 6½ years, account 88888, 4,000 staff, since 1762, the U.S. and a 28-year-old'), ['£827', 'million', '6½', 'years', 'account', '88888', '4,000', 'staff', 'since', '1762', 'the', 'U.S.', 'and', 'a', '28-year-old']));
	check('countWords cold-open', T.countWords(narration['cold-open']) === 13);
	const spoken: Array<[string, string]> = [
		['£827 million', 'eight hundred and twenty-seven million pounds'],
		['1762', 'seventeen sixty-two'],
		['1995', 'nineteen ninety-five'],
		['2001', 'two thousand and one'],
		['6½', 'six and a half'],
		['60%', 'sixty per cent'],
		['88888', 'eight eight eight eight eight'],
		['4,000', 'four thousand'],
		['£1', 'one pound'],
		['$1.4bn', 'one point four billion dollars'],
		['On 23 February', 'On the twenty-third of February'],
	];
	for (const [inp, out] of spoken) check(`spokenForm ${inp}`, T.spokenForm(inp) === out, T.spokenForm(inp));
	check('spokenWordCount £827 million = 6', T.spokenWordCount('£827 million') === 6);
	check('syllables', T.syllables('trader') === 2 && T.syllables('bank') === 1 && T.syllables('1762') === 6 && T.syllables('ING') === 3, show(['trader', 'bank', '1762', 'ING'].map(T.syllables)));
	const coldEst = T.estimateSeconds(narration['cold-open']);
	check('estimateSeconds cold-open within 25% of real narration', near(coldEst, realDur['cold-open'], 0.25), `${coldEst} vs ${realDur['cold-open']}`);
	check('estimateSeconds formula', T.estimateSeconds('One. Two.', 2) === 1.25 && T.estimateSeconds('') === 0);
	check('contentWords stems and drops stopwords', eq(T.contentWords('His losses were buried in error account 88888.'), ['loss', 'bury', 'error', 'account', '88888']), show(T.contentWords('His losses were buried in error account 88888.')));
	check('overlap Jaccard', T.overlap(['a', 'b'], ['b', 'c']) === 1 / 3 && T.overlap([], []) === 0 && T.overlap(['x'], ['x']) === 1);
	check('isPassive: "Losses were hidden in an error account"', T.isPassive('Losses were hidden in an error account'));
	check('isPassive: "He hid the losses" is active', !T.isPassive('He hid the losses'));
	check('isPassive: "Leeson was sentenced" / not "was born" / not "was one of"', T.isPassive(narration.verdict) && !T.isPassive('He was born in 1967.') && !T.isPassive(narration['the-bank']));
	const fre = T.fleschReadingEase(narration['the-bank']);
	check('fleschReadingEase in range', fre > 30 && fre < 100 && T.fleschReadingEase('') === 0, String(fre));

	/* ------------------------------------------------ text: channel rules & markers */
	const openerRules = (s: string) => T.BANNED_OPENERS.filter((r) => r.re.test(s)).map((r) => r.rule);
	check('BANNED_OPENERS: date-first', openerRules('In 1995, one trader brought down a bank that had stood since 1762.').includes('hook.date-first'));
	check('BANNED_OPENERS: On 23 February 1995', openerRules('On 23 February 1995, he fled.').includes('hook.date-first'));
	check('BANNED_OPENERS: generic intro', openerRules("Today we're going to talk about Enron").includes('hook.generic-intro'));
	check('BANNED_OPENERS: clean hook passes', openerRules('One trader brought down a bank that had stood since 1762.').length === 0);
	check('BANNED_OPENERS: question cliché + did-you-know', openerRules('Have you ever wondered how banks fail?').includes('hook.question-cliche') && openerRules('Did you know Barings was old?').includes('hook.did-you-know'));
	check('matchRules dedupes rule ids', T.matchRules('On 23 February 1995, he fled.', T.BANNED_OPENERS).length === 1);
	check('GENERIC_ENDINGS: Follow for more.', T.GENERIC_ENDINGS.some((r) => r.re.test('Follow for more.')));
	check('GENERIC_ENDINGS: real final line passes', !T.GENERIC_ENDINGS.some((r) => r.re.test(narration['final-line'])));
	check('hasMarker phrase/word aware', eq(T.hasMarker('His losses were *hidden*. Three days later, Barings collapsed.', T.MARKERS.time), ['later', 'days later']) && eq(T.hasMarker('the hideout', T.MARKERS.mystery), []));
	check('MARKERS lists are lowercase', Object.values(T.MARKERS).every((l) => l.length > 5 && l.every((m) => m === m.toLowerCase())));

	/* ------------------------------------------------ text: ids */
	check('shortHash FNV-1a', T.shortHash('') === '811c9dc5' && T.shortHash('a') === 'e40c292c' && T.shortHash('abc') === T.shortHash('abc'));
	check('slugify', T.slugify('The Trader Who Broke Barings — £827M!') === 'the-trader-who-broke-barings-827m' && T.slugify('') === 'untitled' && T.slugify('Ünïcode & Co', 48) === 'unicode-and-co');
	check('slugify max length on word boundary', T.slugify('one two three four five six', 12) === 'one-two' && /^[a-z0-9][a-z0-9-]*$/.test(T.slugify('---Hello---')));
	check('nowIso is ISO', /^\d{4}-\d{2}-\d{2}T/.test(T.nowIso()));

	/* ------------------------------------------------ facts: numbers */
	const num1 = (s: string) => F.extractNumbers(s)[0];
	const n827 = num1('£827 million');
	check('extractNumbers £827 million', n827?.kind === 'money' && n827.value === 827e6 && n827.currency === 'GBP' && n827.scale === 1e6, show(n827));
	check('extractNumbers £200 million', num1('£200 million')?.value === 200e6);
	check('extractNumbers £1', num1('for £1.')?.kind === 'money' && num1('for £1.')?.value === 1);
	check('extractNumbers 6½ years', num1('6½ years')?.kind === 'fraction' && num1('6½ years')?.value === 6.5);
	check('extractNumbers 88888 identifier', num1('error account 88888')?.kind === 'identifier' && num1('error account 88888')?.value === 88888);
	check('extractNumbers 4,000 count', num1('4,000 employees')?.kind === 'count' && num1('4,000 employees')?.value === 4000);
	const twice = num1('more than twice its capital');
	check('extractNumbers more than twice', twice?.kind === 'ratio' && twice.value === 2 && twice.qualifier === 'more-than', show(twice));
	check('extractNumbers £20M+ / $1.4bn / 60 per cent / 28-year-old', num1('£20M+')?.qualifier === 'more-than' && num1('$1.4bn')?.value === 1.4e9 && num1('$1.4bn')?.currency === 'USD' && num1('60 per cent')?.kind === 'percent' && num1('a 28-year-old')?.kind === 'age');
	check('extractNumbers skips years and day numbers', F.extractNumbers('In 1995, on 23 February, since 1762').length === 0);

	/* ------------------------------------------------ facts: dates */
	const d1 = (s: string) => F.extractDates(s)[0];
	check('extractDates 23 February', eq([d1('On 23 February, he fled')?.day, d1('On 23 February, he fled')?.month, d1('On 23 February, he fled')?.year], [23, 2, undefined]));
	check('extractDates 2 March 1995', d1('2 March 1995')?.year === 1995 && d1('2 March 1995')?.month === 3 && d1('2 March 1995')?.day === 2);
	check('extractDates 1762 / In 1995,', d1('since 1762')?.year === 1762 && d1('In 1995,')?.year === 1995 && d1('In 1995,')?.raw === '1995');
	check('extractDates decade / month-year / weekday', d1('the 1990s')?.year === 1990 && d1('the 1990s')?.decade === true && d1('February 1995')?.month === 2 && d1('Friday 24 February')?.raw === 'Friday 24 February');
	check('extractDates ignores money and counts', F.extractDates('£1995 million and 4,000 staff and 2001 employees').length === 0);

	/* ------------------------------------------------ facts: names */
	const allNarration = episode.scenes.map((s) => s.narration).join(' ');
	const names = F.extractNames(allNarration);
	const nameOf = (raw: string) => names.find((n) => n.raw === raw);
	check('extractNames Nick Leeson (person)', nameOf('Nick Leeson')?.kind === 'person');
	check('extractNames Barings (org)', nameOf('Barings')?.kind === 'org');
	check('extractNames Singapore / Kobe (place)', nameOf('Singapore')?.kind === 'place' && nameOf('Kobe')?.kind === 'place');
	check('extractNames ING (org)', nameOf('ING')?.kind === 'org');
	check('extractNames skips sentence-initial common words', !names.some((n) => ['Auditors', 'Nothing', 'Then', 'Three', 'Two', 'His', 'It'].includes(n.raw)), show(names.map((n) => n.raw)));
	const orgs = F.extractNames('The Bank of England said Mr Leeson flew to Kuala Lumpur.');
	check('extractNames org/person/place heuristics', eq(orgs.map((n) => [n.raw, n.kind]), [['Bank of England', 'org'], ['Mr Leeson', 'person'], ['Kuala Lumpur', 'place']]), show(orgs));
	check('extractNames known names classify surnames', F.extractNames('Leeson ran.', ['Nick Leeson']).some((n) => n.raw === 'Leeson' && n.kind === 'person'));
	const alnum = F.extractNames('A court ruled it was 1MDB money, not $1BN of gifts.').map((n) => n.raw);
	check('extractNames keeps "1MDB" whole and ignores "$1BN"', alnum.includes('1MDB') && !alnum.includes('MDB') && !alnum.some((r) => /BN/.test(r)), show(alnum));
	const myr = F.extractNumbers('It spent 42.5 billion ringgit; RM42.5 billion; RM 2.08 billion.');
	check('extractNumbers ringgit (word and RM symbol) → MYR money', myr.length === 3 && myr.every((n) => n.kind === 'money' && n.currency === 'MYR') && myr[0].value === 42.5e9, show(myr));

	/* ------------------------------------------------ facts: facts, keys, support */
	const facts = F.extractFacts(narration.collapse, 'collapse');
	check('extractFacts collapse', eq(facts.map((f) => [f.kind, f.value]), [['name', 'Barings'], ['number', '£827 million'], ['number', 'more than twice']]) && facts.every((f) => f.sceneId === 'collapse'), show(facts));
	check('extractFacts quotes (3+ words)', F.extractFacts('He wrote “we are all ruined now” in a "memo".').filter((f) => f.kind === 'quote').length === 1);
	check('factKey money/count/date/name', F.factKey({kind: 'number', value: '£827M'}) === 'money:GBP:827000000' && F.factKey({kind: 'number', value: '4,000'}) === 'num:4000' && F.factKey({kind: 'date', value: '23 February 1995'}) === 'date:1995-02-23' && F.factKey({kind: 'date', value: 'February 1995'}) === 'date:1995-02' && F.factKey({kind: 'name', value: 'Nick Leeson'}) === 'name:leeson');
	const sup = (kind: 'number' | 'date' | 'name' | 'quote', value: string) => F.findSupport({kind, value}, claims);
	const s827 = sup('number', '£827 million');
	check('findSupport £827 million ← C21', s827.supported && s827.claimIds.includes('C21'), show(s827));
	check('findSupport £827M (unit GBP million) ← C21', sup('number', '£827M').claimIds.includes('C21'));
	check('findSupport £900 million NOT supported', !sup('number', '£900 million').supported);
	const s23 = sup('date', '23 February');
	check('findSupport 23 February ← C18', s23.supported && s23.claimIds.includes('C18'), show(s23));
	const s20k = sup('number', '£20,000');
	check('findSupport £20,000 (C08 unverified) NOT supported under strict statuses', !s20k.supported && eq(s20k.claimIds, ['C08']) && eq(s20k.statuses, ['unverified']), show(s20k));
	check('findSupport £20,000 supported when unverified allowed', F.findSupport({kind: 'number', value: '£20,000'}, claims, {allowedStatuses: ['verified', 'unverified']}).supported);
	check('findSupport £200 million ← C10 (lower bound)', sup('number', '£200 million').claimIds.includes('C10'));
	check('findSupport more than twice ← C22', sup('number', 'more than twice').claimIds.includes('C22'));
	check('findSupport 6½ ← C28 ("six and a half")', sup('number', '6½').claimIds.includes('C28'));
	check('findSupport 4,000 ← C24 and 88888 ← C07', sup('number', '4,000').claimIds.includes('C24') && sup('number', '88888').claimIds.includes('C07'));
	check('findSupport names: Leeson, ING, Britain (demonym)', sup('name', 'Nick Leeson').supported && sup('name', 'ING').claimIds.includes('C26') && sup('name', 'Britain').supported);
	check('findSupport unknown name NOT supported', !sup('name', 'Jérôme Kerviel').supported);
	check('findSupport quotes need a quote claim', !sup('quote', 'the cumulative loss was a staggering').supported);
	const strict = F.checkTextSupport(allNarration, claims);
	check('checkTextSupport: whole barings narration fully supported', strict.unsupported.length === 0 && strict.facts.length >= 15, show(strict.unsupported));
	const bad = F.checkTextSupport('Leeson lost £900 million in Paris.', claims, {sceneId: 'x', ignoreNames: ['Paris']});
	check('checkTextSupport flags invented figure, honours ignoreNames', eq(bad.unsupported.map((f) => f.value), ['£900 million']) && bad.facts.every((f) => f.sceneId === 'x'), show(bad.unsupported));
	check('claimsFromResearch', claims.length === research.claims.length && F.claimsFromResearch(null).length === 0 && eq(F.USABLE_STATUSES, ['verified', 'interpretation']));

	/* ------------------------------------------------ profiles & roles */
	for (const [id, prof] of Object.entries(PACING_PROFILES)) {
		const r = PacingProfile.safeParse(prof);
		check(`PACING_PROFILES.${id} parses`, r.success && prof.id === id, r.success ? '' : r.error.message);
	}
	check('profile values', PACING_PROFILES.investigative.hookMaxSeconds === 3 && PACING_PROFILES['high-energy'].changeInterval.target === 1.8 && PACING_PROFILES.cinematic.camera.punchIns === false);
	check('getProfile default/unknown', DEFAULT_PROFILE === 'investigative' && getProfile().id === 'investigative' && getProfile('nope').id === 'investigative' && getProfile('cinematic').id === 'cinematic' && getProfile('toString').id === 'investigative');
	check('FORMATS', FORMATS['25-35'].maxEssentialBeats === 4 && FORMATS['55-60'].max === 60 && Object.keys(FORMATS).length === 4);
	check('ROLE_BY_BEAT legacy mapping', ROLE_BY_BEAT.cold_open === 'hook' && ROLE_BY_BEAT.operation === 'escalation' && ROLE_BY_BEAT.reveal === 'turn' && ROLE_BY_BEAT.consequences === 'consequence' && ROLE_BY_BEAT.final_line === 'payoff' && ROLE_BY_BEAT.end_card === 'endcard');
	check('roleForBeat other/unknown by position', roleForBeat('other', 0, 5) === 'hook' && roleForBeat('other', 4, 5) === 'payoff' && roleForBeat(undefined, 2, 5) === 'context' && roleForBeat('weird', 2, 5) === 'context' && roleForBeat('turn', 0, 5) === 'turn');
	check('ROLE_ORDER/ROLE_LABEL complete', ROLE_ORDER.length === 8 && ROLE_ORDER.every((r) => !!ROLE_LABEL[r]));

	/* ------------------------------------------------ context: real narration */
	const ctx = buildContext({episode, research, manifest});
	const tl = computeTimeline(episode, manifest);
	check('buildContext basis narration', ctx.basis === 'narration' && ctx.fps === 30 && ctx.profile.id === 'investigative');
	check('buildContext duration = totalFrames/fps', Math.abs(ctx.duration - tl.totalFrames / tl.fps) < 1e-3, `${ctx.duration} vs ${tl.totalFrames / tl.fps}`);
	let monotonic = true;
	let inside = true;
	for (const s of ctx.scenes) {
		let prev = -1;
		for (const w of s.words) {
			if (w.start < prev - 1e-9 || w.end < w.start) monotonic = false;
			prev = w.start;
			if (w.start < s.start - 1e-9 || w.end > s.end + 1e-9 || w.start < s.narrationStart - 1e-9) inside = false;
		}
	}
	check('context words monotonic', monotonic);
	check('context words inside their scene', inside);
	const cold = ctx.scenes[0];
	check('context cold-open span', cold.role === 'hook' && cold.text.endsWith('since 1762.') && cold.markup.includes('*1762*') && cold.words.at(-1)?.emphasis === 'gold' && eq(cold.claims, ['C01', 'C20', 'C21']));
	const endCard = ctx.scenes.at(-1)!;
	check('context end card silent', endCard.role === 'endcard' && !endCard.hasNarration && endCard.words.length === 0 && Math.abs(endCard.end - endCard.start - 2.2) < 0.05);
	check('context roles from beats', eq(ctx.scenes.map((s) => s.role), ['hook', 'context', 'context', 'escalation', 'escalation', 'escalation', 'escalation', 'turn', 'turn', 'consequence', 'consequence', 'payoff', 'endcard']));
	check('sceneAt', sceneAt(ctx, 0)?.sceneId === 'cold-open' && sceneAt(ctx, ctx.duration)?.sceneId === 'end-card' && sceneAt(ctx, -1) === undefined && sceneAt(ctx, ctx.scenes[3].start + 0.01)?.sceneId === 'two-jobs');
	check('usableClaims excludes unverified', usableClaims(ctx).length === claims.length - 1 && !usableClaims(ctx).some((c) => c.id === 'C08'));
	check('knownNames from visuals/subject', ['Barings', 'Nick Leeson', 'Singapore', 'Nicholas Leeson'].every((n) => ctx.knownNames.includes(n)), show(ctx.knownNames));

	/* ------------------------------------------------ context: estimate */
	const est = buildContext({episode, research: null, manifest: null, profile: 'documentary'});
	check('buildContext estimate basis', est.basis === 'estimate' && est.profile.id === 'documentary' && est.claims.length === 0 && est.research === null);
	check('estimate duration within 25% of real', near(est.duration, ctx.duration, 0.25), `${est.duration} vs ${ctx.duration}`);
	const em = estimateManifest(episode);
	const emCold = em.scenes[0];
	check('estimateManifest narrated scene', emCold.file === 'estimated' && emCold.timing === 'estimated' && emCold.source === 'chatterbox' && emCold.words.length === 13 && emCold.words[0].start === 0 && Math.abs(emCold.words.at(-1)!.end - emCold.duration) < 1e-3);
	check('estimateManifest char offsets and emphasis', emCold.words[12].text === '1762.' && emCold.text.slice(emCold.words[12].charStart, emCold.words[12].charEnd) === '1762.' && emCold.words[12].emphasis === 'gold');
	check('estimateManifest captions.emphasis phrases', em.scenes[3].words.some((w) => w.text === 'office' && w.emphasis === 'gold'));
	check('estimateManifest silent scene', em.scenes.at(-1)!.file === null && em.scenes.at(-1)!.duration === 0 && em.scenes.at(-1)!.source === 'silent');
	check('estimateManifest deterministic', JSON.stringify(estimateManifest(episode)) === JSON.stringify(em));
	check('estimateManifest wps override', estimateManifest(episode, 5.4).scenes[0].duration < emCold.duration * 0.6);

	/* ------------------------------------------------ context: edge cases */
	const raw = json(p.episode);
	const edge = Episode.parse({
		...raw,
		scenes: [
			{...raw.scenes[0], beat: 'other', narration: ''},
			{...raw.scenes[1], beat: 'other'},
			{...raw.scenes[2], beat: 'other', duration: {fixed: 3}},
			{...raw.scenes[12], beat: 'other'},
		],
	});
	const ectx = buildContext({episode: edge});
	check('edge: silent first scene, fixed duration, end card', ectx.scenes[0].hasNarration === false && ectx.scenes[0].words.length === 0 && Math.abs(ectx.scenes[2].end - ectx.scenes[2].start - 3) < 0.05 && ectx.scenes[3].role === 'endcard');
	check('edge: roles inferred among narrated scenes', ectx.scenes[1].role === 'hook' && ectx.scenes[2].role === 'payoff', show(ectx.scenes.map((s) => s.role)));
	check('edge: fixed scene words stay inside', ectx.scenes[2].words.every((w) => w.end <= ectx.scenes[2].end + 1e-9));

	/* ------------------------------------------------ loader */
	const loaded = loadStoryContext(ID, {profile: 'cinematic'});
	check('loadStoryContext', loaded.episode.id === ID && loaded.research !== null && loaded.profile.id === 'cinematic' && loaded.scenes.length === 13);
	const loadedEst = loadStoryContext(ID, {preferNarration: false});
	check('loadStoryContext preferNarration=false → estimate, default profile', loadedEst.basis === 'estimate' && loadedEst.profile.id === DEFAULT_PROFILE);
	let threw = false;
	try {
		loadStoryContext('no-such-episode-xyz');
	} catch {
		threw = true;
	}
	check('loadStoryContext throws for missing episode', threw);
	check('episode fixture exists', fs.existsSync(path.join(p.dir, 'episode.json')));

	/* ------------------------------------------------ determinism & performance */
	const a = buildContext({episode, research, manifest: null});
	const b = buildContext({episode, research, manifest: null});
	check('buildContext deterministic', JSON.stringify({s: a.scenes, d: a.duration}) === JSON.stringify({s: b.scenes, d: b.duration}));
	const t0 = performance.now();
	const pc = buildContext({episode, research, manifest});
	for (const s of pc.scenes) F.checkTextSupport(s.text, pc.claims, {sceneId: s.sceneId});
	const ms = performance.now() - t0;
	check('performance: context + full fact check < 50 ms', ms < 50, `${ms.toFixed(1)} ms`);
};
