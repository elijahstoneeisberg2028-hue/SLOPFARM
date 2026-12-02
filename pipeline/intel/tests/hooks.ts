/**
 * Hook Lab suite — generation, evaluation, ranking, selection (barings-leeson; mutations on a temp copy).
 * Run: npx tsx pipeline/intel/tests/run.ts hooks
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {Check} from './types';
import type {Hook} from '../../../intel/schema';
import {BANNED_OPENERS, countWords, matchRules} from '../../../intel/text';
import {checkTextSupport, extractNames} from '../../../intel/facts';
import {usableClaims} from '../../../intel/context';
import {HOOK_WEIGHTS, buildFactSheet, evaluateHook, generateHookCandidates, hookPrompt, rankHooks} from '../../../intel/hooks';
import {generateTitles} from '../../../intel/titles';
import {EPISODES} from '../../paths';
import {loadStoryContext} from '../load';
import {addHook, evaluateHookSet, generateHooks, importHooks, loadHookSet, selectHook, setHookStatus} from '../hooks';

const FIXTURE = 'barings-leeson';
const DATE_FIRST = 'In 1995, one trader brought down a bank that had stood since 1762.';

/** Copy the fixture's inputs (no renders) to a temp episode id. */
export function copyFixture(newId: string): string {
	const src = path.join(EPISODES, FIXTURE);
	const dst = path.join(EPISODES, newId);
	fs.rmSync(dst, {recursive: true, force: true});
	fs.mkdirSync(path.join(dst, 'audio'), {recursive: true});
	const ep = JSON.parse(fs.readFileSync(path.join(src, 'episode.json'), 'utf8'));
	ep.id = newId;
	fs.writeFileSync(path.join(dst, 'episode.json'), JSON.stringify(ep, null, 2));
	const r = JSON.parse(fs.readFileSync(path.join(src, 'research.json'), 'utf8'));
	r.episodeId = newId;
	fs.writeFileSync(path.join(dst, 'research.json'), JSON.stringify(r, null, 2));
	if (fs.existsSync(path.join(src, 'data'))) fs.cpSync(path.join(src, 'data'), path.join(dst, 'data'), {recursive: true});
	return dst;
}

const mk = (id: string, text: string, strategy: Hook['strategy'], claims: string[] = []): Hook => ({id, text, strategy, claims, source: 'editor', status: 'candidate', createdAt: '2026-01-01T00:00:00.000Z'});

export const run = async (check: Check): Promise<void> => {
	const ctx = loadStoryContext(FIXTURE, {preferNarration: false});
	const usable = usableClaims(ctx);
	const usableIds = new Set(usable.map((c) => c.id));

	// ---- weights & fact sheet
	const wsum = Object.values(HOOK_WEIGHTS).reduce((a, b) => a + b, 0);
	check('hooks: HOOK_WEIGHTS cover all 10 criteria and sum to 1', Object.keys(HOOK_WEIGHTS).length === 10 && Math.abs(wsum - 1) < 1e-9, String(wsum));
	const sheet = buildFactSheet(ctx);
	check('hooks: fact sheet finds the £827 million loss (C21)', sheet.loss?.claim === 'C21' && sheet.loss.value === 827e6, JSON.stringify(sheet.loss));
	check('hooks: fact sheet takes the terminal collapse, not the 1890 near-collapse', sheet.collapse?.claim === 'C20', JSON.stringify(sheet.collapse));
	check('hooks: institution age from two verified dates cites both claims', sheet.age?.years === 233 && sheet.age.claims.includes('C01') && sheet.age.claims.includes('C20'), JSON.stringify(sheet.age));
	check('hooks: fact sheet finds account 88888 and the £1 sale', sheet.mysteryObject?.ident === '88888' && sheet.sale?.value === 1, JSON.stringify([sheet.mysteryObject, sheet.sale]));
	check('hooks: deadline Leeson left → collapse is 3 days', sheet.deadlines[0]?.days === 3 && sheet.deadlines[0].from.claim === 'C18', JSON.stringify(sheet.deadlines[0]));

	// ---- generation
	const hooks = generateHookCandidates(ctx);
	const strategies = new Set(hooks.map((h) => h.strategy));
	check('hooks: at least 10 candidates', hooks.length >= 10, String(hooks.length));
	check('hooks: candidates span at least 8 strategies', strategies.size >= 8, [...strategies].join(', '));
	check('hooks: candidate texts are unique', new Set(hooks.map((h) => h.text.toLowerCase())).size === hooks.length);
	const unsupported = hooks.filter((h) => checkTextSupport(h.text, usable).unsupported.length);
	check('hooks: no generated hook states an unsupported fact', !unsupported.length, unsupported.map((h) => h.text).join(' | '));
	const banned = hooks.filter((h) => matchRules(h.text, BANNED_OPENERS).length);
	check('hooks: no generated hook has a banned opener', !banned.length, banned.map((h) => h.text).join(' | '));
	check('hooks: every hook is ≤ 22 words', hooks.every((h) => countWords(h.text) <= 22), hooks.map((h) => countWords(h.text)).join(','));
	check('hooks: every hook has ≤ 2 proper nouns', hooks.every((h) => new Set(extractNames(h.text, ctx.knownNames).map((n) => n.raw.toLowerCase())).size <= 2));
	check('hooks: every hook cites existing usable claims', hooks.every((h) => h.claims.length > 0 && h.claims.every((c) => usableIds.has(c))), hooks.filter((h) => !h.claims.length).map((h) => h.text).join(' | '));
	check('hooks: every hook suggests a first visual', hooks.every((h) => !!h.visual));
	check('hooks: a money hook leads with the counter visual', hooks.some((h) => h.strategy === 'money' && /counter £827M/.test(h.visual ?? '')));

	// ---- evaluation
	const withBad = [...hooks, mk('t-date', DATE_FIRST, 'consequence', ['C01', 'C20', 'C21']), mk('t-9bn', 'One trader lost £9 billion and broke a bank.', 'money')];
	const ranked = rankHooks(withBad, ctx);
	const evDate = ranked.evaluations.find((e) => e.hookId === 't-date')!;
	const ev9 = ranked.evaluations.find((e) => e.hookId === 't-9bn')!;
	check('hooks: date-first hook flagged hook.date-first', evDate.flags.some((f) => f.rule === 'hook.date-first'), JSON.stringify(evDate.flags));
	check('hooks: date-first hook is not recommended', ranked.recommendation?.hookId !== 't-date');
	check('hooks: "£9 billion" hook is ineligible with hook.unsupported-fact', !ev9.eligible && ev9.flags.some((f) => f.rule === 'hook.unsupported-fact' && f.severity === 'critical'));
	check('hooks: ineligible hooks rank after eligible ones', ranked.evaluations.findIndex((e) => !e.eligible) > ranked.evaluations.filter((e) => e.eligible).length - 1);
	check('hooks: totals within 0–100 and ranks 1..n', ranked.evaluations.every((e, i) => e.total >= 0 && e.total <= 100 && e.rank === i + 1));
	check('hooks: every evaluation explains itself', ranked.evaluations.every((e) => e.explanation.length > 20 && e.criteria.length === 10));
	const again = rankHooks(withBad, ctx);
	check('hooks: ranking is deterministic', JSON.stringify(again.evaluations.map((e) => [e.hookId, e.total])) === JSON.stringify(ranked.evaluations.map((e) => [e.hookId, e.total])) && again.recommendation?.hookId === ranked.recommendation?.hookId);
	const unknown = evaluateHook(mk('t-unk', 'One trader lost £827 million.', 'money', ['C99']), ctx);
	check('hooks: unknown claim id → hook.unknown-claim, ineligible', !unknown.eligible && unknown.flags.some((f) => f.rule === 'hook.unknown-claim'));
	const unverified = evaluateHook(mk('t-unv', 'One trader lost £827 million.', 'money', ['C08']), ctx);
	check('hooks: citing an unverified claim → hook.unknown-claim', unverified.flags.some((f) => f.rule === 'hook.unknown-claim'));
	const generic = evaluateHook(mk('t-gen', "Today we're going to talk about a bank called Barings.", 'consequence'), ctx);
	check('hooks: generic intro → hook.banned-opener critical', !generic.eligible && generic.flags.some((f) => f.rule === 'hook.banned-opener'));
	const fraud = evaluateHook(mk('t-fr', 'The fraudster at Barings lost £827 million.', 'character', ['C21']), ctx);
	check('hooks: unproven wrongdoing wording → hook.allegation', fraud.flags.some((f) => f.rule === 'hook.allegation'));
	const long = evaluateHook(mk('t-long', 'One trader in Singapore working for Barings, the bank founded in 1762, lost £827 million on Nikkei futures and options while London watched the profits roll in.', 'money'), ctx);
	check('hooks: >22 words → hook.too-long and hook.number-overload/too-many-names', long.flags.some((f) => f.rule === 'hook.too-long' && f.severity === 'major') && long.flags.some((f) => f.rule === 'hook.too-many-names' || f.rule === 'hook.number-overload'));
	const passive = evaluateHook(mk('t-pas', 'The losses were hidden in account 88888.', 'mystery', ['C07']), ctx);
	check('hooks: passive hook → hook.passive', passive.flags.some((f) => f.rule === 'hook.passive'));
	const prompt = hookPrompt(ctx);
	check('hooks: hookPrompt lists usable claims, strategies and the JSON shape', prompt.prompt.includes('C21') && !prompt.prompt.includes('— The error account was first used') && prompt.prompt.includes('in-medias-res') && prompt.prompt.includes('"hooks"') && /Never invent/.test(prompt.system));

	// ---- pipeline (temp copy)
	const tmp = `zz-test-hooks-${process.pid}`;
	copyFixture(tmp);
	try {
		const set = await generateHooks(tmp, {});
		check('hooks: generateHooks saves a ranked set with a recommendation', set.hooks.length >= 10 && set.evaluations.length === set.hooks.length && !!set.recommendation && fs.existsSync(path.join(EPISODES, tmp, 'lab', 'hooks.json')));
		const again2 = await generateHooks(tmp, {});
		check('hooks: regenerating does not duplicate hooks', again2.hooks.length === set.hooks.length, `${again2.hooks.length} vs ${set.hooks.length}`);
		const added = addHook(tmp, {text: DATE_FIRST, strategy: 'consequence'});
		const dateHook = added.hooks.find((h) => h.text === DATE_FIRST)!;
		check('hooks: addHook derives claims from the text', !!dateHook && dateHook.claims.includes('C01') && dateHook.source === 'editor', JSON.stringify(dateHook?.claims));
		check('hooks: added date-first hook is not the recommendation', added.recommendation?.hookId !== dateHook.id);
		let threw = false;
		try {
			addHook(tmp, {text: DATE_FIRST, strategy: 'consequence'});
		} catch {
			threw = true;
		}
		check('hooks: addHook refuses a duplicate text', threw);
		threw = false;
		try {
			addHook(tmp, {text: 'Something new.', strategy: 'reveal', claims: ['C404']});
		} catch {
			threw = true;
		}
		check('hooks: addHook refuses unknown claim ids', threw);
		const bad = addHook(tmp, {text: 'One trader lost £9 billion in a single afternoon.', strategy: 'money'});
		const badHook = bad.hooks.find((h) => h.text.includes('£9 billion'))!;
		check('hooks: stored "£9 billion" hook evaluates ineligible', bad.evaluations.find((e) => e.hookId === badHook.id)?.eligible === false);
		threw = false;
		try {
			selectHook(tmp, badHook.id, {by: 'test'});
		} catch {
			threw = true;
		}
		check('hooks: selecting an ineligible hook is refused', threw);
		const sel = selectHook(tmp, dateHook.id, {by: 'tester', reason: 'testing an override'});
		check('hooks: override recorded when selecting a non-recommended hook', sel.set.selection?.id === dateHook.id && sel.set.selection.override === true && sel.set.selection.by === 'tester' && sel.set.selection.reason === 'testing an override');
		check('hooks: selected hook status is "selected"', loadHookSet(tmp).hooks.find((h) => h.id === dateHook.id)?.status === 'selected');
		const recId = sel.set.recommendation!.hookId;
		const sel2 = selectHook(tmp, recId, {by: 'tester'});
		check('hooks: selecting the recommendation is not an override; previous selection shortlisted', sel2.set.selection?.override === false && sel2.set.hooks.find((h) => h.id === dateHook.id)?.status === 'shortlisted');
		const st = setHookStatus(tmp, badHook.id, 'rejected');
		check('hooks: setHookStatus rejects a hook', st.hooks.find((h) => h.id === badHook.id)?.status === 'rejected');
		const file = path.join(os.tmpdir(), `zz-hooks-import-${process.pid}.json`);
		fs.writeFileSync(file, JSON.stringify({hooks: [{text: 'Barings lost £827 million, then sold itself for £1.', strategy: 'money', claims: ['C21', 'C26']}, {text: 'Bad', strategy: 'nonsense'}]}));
		const imp = importHooks(tmp, file);
		fs.rmSync(file, {force: true});
		check('hooks: importHooks adds valid hooks as "imported" and skips invalid ones', imp.hooks.some((h) => h.source === 'imported' && h.text.startsWith('Barings lost')) && !imp.hooks.some((h) => h.text === 'Bad'));
		const re = await generateHooks(tmp, {replace: true});
		check('hooks: replace keeps editor/imported hooks and the selection', re.hooks.some((h) => h.source === 'editor') && re.hooks.some((h) => h.source === 'imported') && re.selection?.id === recId);
		check('hooks: evaluateHookSet refreshes evaluations', evaluateHookSet(tmp).evaluations.length === re.hooks.length);
		try {
			const v = selectHook(tmp, recId, {by: 'tester', createVersion: true});
			check('hooks: select with createVersion returns a script version id', typeof v.versionId === 'string' && v.versionId.length > 0);
		} catch (e) {
			check('hooks: select with createVersion returns a script version id', false, (e as Error).message);
		}
	} finally {
		fs.rmSync(path.join(EPISODES, tmp), {recursive: true, force: true});
	}

	/* Regressions found on ubs-adoboli: exposure figures must never be called losses, and background
	   claims the script does not cite must not be stitched into hooks about the protagonist. */
	if (fs.existsSync(path.join(EPISODES, 'ubs-adoboli', 'episode.json'))) {
		const uctx = loadStoryContext('ubs-adoboli');
		const uf = buildFactSheet(uctx);
		check('hooks: exposure figure ($11.8bn) is not treated as the loss', !uf.loss || !/11\.8/.test(uf.loss.raw), uf.loss?.raw ?? 'no loss');
		const uh = generateHookCandidates(uctx);
		check('hooks: no hook calls the $11.8bn exposure a loss', !uh.some((h) => /11\.8/.test(h.text) && /\blos(s|ses|t)\b/i.test(h.text)), uh.map((h) => h.text).join(' | '));
		check('hooks: no hook pins UBS 2008 losses (>$50bn) or a collapse on the trader', !uh.some((h) => /\$?50 ?(bn|billion)|did not survive|collapsed/i.test(h.text)), uh.map((h) => h.text).join(' | '));
	}

	/* Regressions found on malaysia-1mdb: another person's prison sentence (Najib) must never be pinned on the
	   protagonist (Jho Low, never tried), and a yacht's sale price is not a sale of the fund. */
	if (fs.existsSync(path.join(EPISODES, 'malaysia-1mdb', 'episode.json'))) {
		const mctx = loadStoryContext('malaysia-1mdb');
		const mf = buildFactSheet(mctx);
		check('hooks: someone else\'s sentence is not the protagonist\'s', mf.sentence === null, JSON.stringify(mf.sentence));
		check('hooks: a sale of something bought with the money is not a sale of the institution', mf.sale === null, JSON.stringify(mf.sale));
		const mt = generateTitles(mctx).map((t) => t.text);
		check('titles: no title gives Jho Low a prison term or "sells" the fund', !mt.some((t) => /Low.*Prison|Sold for/i.test(t)), mt.join(' | '));
	}
	if (fs.existsSync(path.join(EPISODES, 'barings-leeson-v2', 'episode.json'))) {
		const bf = buildFactSheet(loadStoryContext('barings-leeson-v2'));
		check('hooks: active-voice sentence ("a court sentenced Leeson to …") still belongs to Leeson', bf.sentence?.claim === 'C28', JSON.stringify(bf.sentence));
		check('hooks: "ING took control of Barings for £1" is still the institution\'s sale', bf.sale?.claim === 'C26', JSON.stringify(bf.sale));
	}
	if (fs.existsSync(path.join(EPISODES, 'stratton-oakmont', 'episode.json'))) {
		const st = generateTitles(loadStoryContext('stratton-oakmont')).map((t) => t.text);
		check('titles: sentence title is balanced and says "Sentenced to", never "in Prison"', st.some((t) => t === 'Jordan Belfort: Sentenced to 42 Months') && !st.some((t) => /in Prison|\([^)]*$/.test(t)), st.join(' | '));
	}
};
