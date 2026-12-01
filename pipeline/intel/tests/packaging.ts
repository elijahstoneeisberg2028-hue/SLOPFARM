/**
 * Packaging suite — titles (intel/titles.ts), loop analysis (intel/loop.ts), cover
 * candidates / thumbnail concepts (intel/covers.ts) and the packaging pipeline
 * (pipeline/intel/packaging.ts). Library checks read the barings-leeson fixture;
 * everything that writes runs on a temp copy (covers not rendered), deleted afterwards.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {Check} from './types';
import {LoopStrategy, TitleStrategy} from '../../../intel/schema';
import {usableClaims} from '../../../intel/context';
import {checkTextSupport} from '../../../intel/facts';
import {stripMarkup} from '../../../intel/text';
import {CHANNEL_NAMES, TITLE_LENGTH, evaluateTitle, factCheckForm, generateTitles, promiseCheck, recommendTitle, titleLengthScore, titlePrompt} from '../../../intel/titles';
import {analyzeLoop} from '../../../intel/loop';
import {MAX_COVERS, coverCandidates, evaluateCover, inTransition, thumbnailConcepts} from '../../../intel/covers';
import {EPISODES} from '../../paths';
import {loadStoryContext} from '../load';
import {labPaths} from '../paths';
import {addTitle, loadPackaging, loadPublish, packagingRecommendations, preparePackaging, preparePublish, selectPackaging} from '../packaging';

const FIXTURE = 'barings-leeson';
const FAKE = 'Leeson Lost £9 Billion in 1999';

/** Copy episode.json, research.json and data/ of the fixture to a temp id. */
function copyFixture(newId: string): string {
	const src = path.join(EPISODES, FIXTURE);
	const dst = path.join(EPISODES, newId);
	fs.rmSync(dst, {recursive: true, force: true});
	fs.mkdirSync(dst, {recursive: true});
	for (const f of ['episode.json', 'research.json']) {
		const j = JSON.parse(fs.readFileSync(path.join(src, f), 'utf8'));
		if (f === 'episode.json') j.id = newId;
		else j.episodeId = newId;
		fs.writeFileSync(path.join(dst, f), JSON.stringify(j, null, 2));
	}
	if (fs.existsSync(path.join(src, 'data'))) fs.cpSync(path.join(src, 'data'), path.join(dst, 'data'), {recursive: true});
	return dst;
}

const sha = (f: string) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');

export const run = async (check: Check): Promise<void> => {
	const ctx = loadStoryContext(FIXTURE);
	const usable = usableClaims(ctx);

	// ---- titles
	const titles = generateTitles(ctx);
	const evals = titles.map((t) => ({...t, evaluation: evaluateTitle(t, ctx, {options: titles})}));
	check('packaging: ≥8 title options', titles.length >= 8, `${titles.length}`);
	check('packaging: titles span ≥5 strategies', new Set(titles.map((t) => t.strategy)).size >= 5, [...new Set(titles.map((t) => t.strategy))].join(','));
	check('packaging: every title lists known claims', titles.every((t) => t.claims.length > 0 && t.claims.every((c) => ctx.claimById.has(c))));
	const eligible = evals.filter((t) => t.evaluation.eligible);
	check('packaging: most generated titles are eligible', eligible.length >= 8, `${eligible.length}/${evals.length}`);
	const unsupportedEligible = eligible.filter((t) => checkTextSupport(factCheckForm(t.text, ctx), usable, {ignoreNames: CHANNEL_NAMES}).unsupported.length > 0);
	check('packaging: every eligible title is fully supported by usable claims', unsupportedEligible.length === 0, unsupportedEligible.map((t) => t.text).join(' | '));
	check('packaging: no title exceeds the hard maximum', titles.every((t) => t.text.length <= TITLE_LENGTH.max));
	const ev0 = evals[0].evaluation;
	check('packaging: evaluation has all title criteria', ['curiosity', 'specificity', 'clarity', 'relevance', 'uniqueness', 'length', 'accuracy'].every((k) => ev0.criteria.some((c) => c.criterion === k)), ev0.criteria.map((c) => c.criterion).join(','));
	check('packaging: surface fit for all four surfaces (0..1)', ['shortsFeed', 'search', 'browse', 'channelPage'].every((k) => typeof ev0.surfaces[k] === 'number' && ev0.surfaces[k] >= 0 && ev0.surfaces[k] <= 1) && ev0.explanation.length > 0);
	const fake = evaluateTitle({id: 'x', text: FAKE, claims: []}, ctx);
	check('packaging: injected fabricated title is ineligible', !fake.eligible && fake.flags.some((f) => f.severity === 'critical'), fake.flags.map((f) => f.rule).join(','));
	const billion = promiseCheck('How Barings Hid a Billion', ctx);
	check('packaging: promise words checked against the script ("hid" delivered, "billion" not)', billion.some((p) => p.rule === 'secret' && p.delivered) && billion.some((p) => p.rule === 'billion' && !p.delivered), JSON.stringify(billion));
	const clickbait = evaluateTitle({id: 'y', text: 'How Barings Hid a Billion', claims: ['C01']}, ctx);
	check('packaging: misleading-clickbait flag on the evaluation', clickbait.flags.some((f) => /promise|clickbait/.test(f.rule)) && !clickbait.flags.some((f) => f.rule === 'title.unsupported-fact'), clickbait.flags.map((f) => f.rule).join(','));
	const plain = evaluateTitle({id: 'w', text: 'The Truth Nobody Told About Barings', claims: ['C01']}, ctx);
	check('packaging: Title Case headline words are not read as names', !plain.flags.some((f) => f.rule === 'title.unsupported-fact'), plain.flags.map((f) => f.message).join(' | '));
	const dupe = evaluateTitle({id: 'z', text: titles[0].text, claims: titles[0].claims}, ctx, {episodeTitles: [titles[0].text]});
	const uniq = (e: typeof dupe) => e.criteria.find((c) => c.criterion === 'uniqueness')!.value;
	check('packaging: uniqueness drops for a title another episode already uses', uniq(dupe) < uniq(evaluateTitle({id: 'z', text: titles[0].text, claims: titles[0].claims}, ctx)));
	check('packaging: length score favours 30–50 chars', titleLengthScore(40) === 1 && titleLengthScore(20) < 1 && titleLengthScore(65) < 1 && titleLengthScore(75) === 0);
	const rec = recommendTitle(evals);
	check('packaging: recommendTitle picks an eligible option', !!rec && !!rec.evaluation?.eligible);
	const tp = titlePrompt(ctx);
	check('packaging: titlePrompt lists usable claims and the JSON shape', usable.slice(0, 3).every((c) => tp.prompt.includes(c.id)) && tp.prompt.includes('"titles"') && /invent/i.test(tp.system));

	// ---- loop
	const loop = analyzeLoop(ctx);
	check('packaging: loop analysis returns bounded scores', loop.score >= 0 && loop.score <= 100 && [loop.closure, loop.recontextualization, loop.transition].every((v) => v >= 0 && v <= 1) && loop.verdict.length > 0);
	check('packaging: loop strategies are valid kinds', loop.strategies.length > 0 && loop.strategies.every((s) => LoopStrategy.safeParse(s).success));
	const examples = loop.strategies.map((s) => s.example).filter((x): x is string => !!x);
	// quotation marks only delimit existing lines; anything unsupported must already be on screen/in the script
	const existing = JSON.stringify(ctx.episode);
	const novel = examples.flatMap((e) =>
		checkTextSupport(stripMarkup(e.replace(/["“”]/g, '').replace(/\bC\d{2,}:?\s*/g, '')), usable, {ignoreNames: CHANNEL_NAMES})
			.unsupported.filter((f) => !existing.includes(f.value))
			.map((f) => `${f.kind} ${f.value}`),
	);
	check('packaging: loop examples introduce no new facts', novel.length === 0, novel.join(' | '));
	const narration = ctx.scenes.map((s) => s.text).join(' ');
	check('packaging: echo/cut-to-open examples quote existing sentences', loop.strategies.filter((s) => (s.kind === 'echo' || s.kind === 'cut-to-open') && s.example).every((s) => [...s.example!.matchAll(/"…?([^"…]+)…?"/g)].every((m) => narration.includes(m[1].trim()))));

	// ---- covers
	const covers = coverCandidates(ctx);
	check('packaging: 3–6 cover candidates', covers.length >= 3 && covers.length <= MAX_COVERS, `${covers.length}`);
	check('packaging: cover candidates avoid transitions', covers.every((c) => !inTransition(ctx, c.time)), covers.map((c) => c.time).join(','));
	check('packaging: cover candidates are spread (one per scene, sorted)', new Set(covers.map((c) => c.sceneId)).size === covers.length && covers.every((c, i) => i === 0 || c.time > covers[i - 1].time));
	check('packaging: cover claims exist', covers.every((c) => c.claims.every((id) => ctx.claimById.has(id))));
	const concepts = thumbnailConcepts(ctx, eligible.map((t) => ({text: t.text, claims: t.claims, eligible: true, total: t.evaluation.total})));
	check('packaging: thumbnail concepts generated', concepts.length >= 2);
	check('packaging: thumbnail figures only with a supporting usable claim', concepts.filter((c) => c.overrides.figure).every((c) => !!c.overrides.figureClaim && usable.some((u) => u.id === c.overrides.figureClaim) && checkTextSupport(c.overrides.figure!, usable.filter((u) => u.id === c.overrides.figureClaim)).unsupported.length === 0));
	const fakeThumb = evaluateCover({kind: 'thumbnail', thumbnail: {layout: 'dossier', headline: 'Barings', figure: '£9 billion'}, claims: []}, ctx);
	check('packaging: thumbnail with an unsupported figure is ineligible', !fakeThumb.eligible);

	// ---- pipeline on a temp copy
	const tmp = `zz-test-packaging-${process.pid}`;
	const dir = copyFixture(tmp);
	const epFile = path.join(dir, 'episode.json');
	const before = sha(epFile);
	try {
		const pkg = await preparePackaging(tmp, {covers: false});
		check('packaging: preparePackaging saves lab/packaging.json', fs.existsSync(labPaths(tmp).packaging) && pkg.titles.length >= 8 && !!pkg.loop);
		check('packaging: cover frames + thumbnail concepts stored, frames not rendered with --no-covers', pkg.covers.some((c) => c.kind === 'frame') && pkg.covers.some((c) => c.kind === 'thumbnail') && pkg.covers.filter((c) => c.kind === 'frame').every((c) => !c.file));
		check('packaging: every option is evaluated', pkg.titles.every((t) => !!t.evaluation) && pkg.covers.every((c) => !!c.evaluation));
		const added = addTitle(tmp, {text: FAKE, strategy: 'specific-number'});
		const fakeOpt = added.titles.find((t) => t.text === FAKE)!;
		check('packaging: addTitle stores a fabricated title as ineligible', !!fakeOpt && fakeOpt.source === 'editor' && !fakeOpt.evaluation?.eligible);
		let threw = false;
		try {
			selectPackaging(tmp, 'title', fakeOpt.id);
		} catch {
			threw = true;
		}
		check('packaging: an ineligible title cannot be selected', threw);
		const recs = packagingRecommendations(added);
		const s1 = selectPackaging(tmp, 'title', recs.title!.id);
		check('packaging: selecting the recommendation is not an override', s1.selection.title?.id === recs.title!.id && s1.selection.title?.override === false);
		const other = s1.titles.find((t) => t.evaluation?.eligible && t.id !== recs.title!.id)!;
		const s2 = selectPackaging(tmp, 'title', other.id, {reason: 'test'});
		check('packaging: selecting another title records an override', s2.selection.title?.override === true && s2.selection.title?.reason === 'test' && s2.titles.filter((t) => t.status === 'selected').length === 1);
		if (recs.cover) selectPackaging(tmp, 'cover', recs.cover.id);
		const again = await preparePackaging(tmp, {covers: false});
		check('packaging: regenerating keeps editor titles and the selection', again.titles.some((t) => t.text === FAKE) && again.selection.title?.id === other.id && again.titles.filter((t) => t.text === again.titles[0].text).length === 1);
		const pub = await preparePublish(tmp);
		const kit = loadPublish(tmp);
		check('packaging: publish metadata.json + checklist.md written', pub.files.every((f) => fs.existsSync(f)) && !!kit && kit.metadata.title === other.text && kit.metadata.titleSource === 'selected');
		check('packaging: metadata has description, tags, language and cover', !!kit && kit.metadata.description.length > 50 && kit.metadata.tags.length > 0 && !!kit.metadata.language && (!recs.cover || kit.metadata.cover?.optionId === recs.cover.id));
		const ids = kit?.metadata.checklist.map((c) => c.id) ?? [];
		check('packaging: checklist covers QC, claims, title, cover, loop', ['qc', 'claims', 'title', 'cover', 'loop'].every((k) => ids.includes(k)) && kit!.metadata.checklist.find((c) => c.id === 'title')!.ok);
		check('packaging: checklist.md uses ✓/✗ lines with fixes', !!kit && /^- ✓ /m.test(kit.checklist) && /^- ✗ /m.test(kit.checklist) && /Fix: /.test(kit.checklist) && !kit.metadata.ready);
		check('packaging: episode.json never modified', sha(epFile) === before);
		check('packaging: loadPackaging round-trips', loadPackaging(tmp).titles.length === again.titles.length);
	} finally {
		fs.rmSync(dir, {recursive: true, force: true});
	}
	check('packaging: TitleStrategy has 8 values', TitleStrategy.options.length === 8);
};
