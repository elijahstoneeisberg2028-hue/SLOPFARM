/**
 * Story Radar suite — candidate building, dedupe, opportunity scoring maths, saturation rules,
 * assessment precedence, weight suggestions and story → episode creation.
 *
 * Runs OFFLINE: discovery requests are replayed from recorded responses in
 * tests/fixtures/radar (http replay mode, fixed clock). To re-record them against the live
 * APIs (Wikipedia, Wikimedia page views, loc.gov), run with RADAR_RECORD=1:
 *   RADAR_RECORD=1 npx tsx pipeline/intel/tests/run.ts radar
 * Uses a temporary workspace (workspacePaths redirected) and a temporary episode
 * (episodes/zz-test-radar-<pid>); both are removed afterwards.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CRITERIA, DEFAULT_WEIGHTS, MIN_SUGGEST_N, autoAssess, compareCandidates, extractMoneyFigures, mergeAssessments, scoreCandidate, suggestWeights} from '../../../intel/opportunity';
import {StoryCandidate, type CriterionAssessment, type OpportunityCriterion} from '../../../intel/schema';
import {PipelineError} from '../../log';
import {EPISODES, episodePaths, readJson} from '../../paths';
import {candidateFromWikipedia, dedupeCandidates, inferCategory, producedMatch, rejectWikiPage, sameSubject} from '../discovery/build';
import {httpMode, setHttpMode, RADAR_USER_AGENT} from '../discovery/http';
import {generateCandidates, measureSignals, parseSources} from '../discovery/index';
import {newspaperPhrase} from '../discovery/newspapers';
import {secUserAgent} from '../discovery/sec';
import {measureSaturation, youtubeKeyStatus} from '../discovery/youtube';
import {verifyCategories, type WikiPage} from '../discovery/wikipedia';
import {assertSafeId, workspacePaths} from '../paths';
import {addStory, assessStory, autoAssessStory, createEpisodeFromStory, getStory, loadWeights, saveStory, saveWeights, setStoryStatus, storyFromEpisode} from '../radar';
import type {Check} from './types';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'radar');
/** Fixed clock: the recorded page-view window (Nov 2025 – Oct 2026) depends on it. */
const NOW = new Date('2026-11-30T12:00:00.000Z');
const AT = NOW.toISOString();
const CATS = ['Rogue traders', 'Pyramid and Ponzi schemes'];
const near = (a: number, b: number, tol = 0.05) => Math.abs(a - b) <= tol;
const throws = async (fn: () => unknown, re?: RegExp): Promise<boolean> => {
	try {
		await fn();
		return false;
	} catch (e) {
		return e instanceof PipelineError && (!re || re.test(`${e.message} ${e.details.join(' ')}`));
	}
};

const ed = (score: number, source: CriterionAssessment['source'] = 'editor', confidence: CriterionAssessment['confidence'] = 'medium'): CriterionAssessment => ({score, rationale: `${source} ${score}`, evidence: [], source, confidence, updatedAt: AT});

const synthetic = (id: string, assessments: Record<string, CriterionAssessment>, extra: Partial<StoryCandidate> = {}): StoryCandidate =>
	StoryCandidate.parse({id, title: id, subject: id, category: 'ponzi', summary: '', discovery: {source: 'manual', at: AT}, assessments, createdAt: AT, updatedAt: AT, ...extra});

/** Redirect the story/scoring/settings paths into a temp workspace; returns a restore function. */
function redirectWorkspace(root: string): () => void {
	const saved = {...workspacePaths};
	const stories = path.join(root, 'stories');
	Object.assign(workspacePaths, {
		root,
		config: path.join(root, 'config'),
		settings: path.join(root, 'config', 'settings.json'),
		scoring: path.join(root, 'config', 'scoring.json'),
		stories,
		story: (id: string) => path.join(stories, `${assertSafeId(id, 'story id')}.json`),
		briefs: path.join(root, 'briefs'),
	});
	return () => Object.assign(workspacePaths, saved);
}

export const run = async (check: Check): Promise<void> => {
	/* ------------------------------------------------------------ pure model */
	check('weights: 12 criteria with defaults; magnitude deliberately below hook/curiosity/twist', CRITERIA.length === 12 && CRITERIA.every((k) => DEFAULT_WEIGHTS[k] > 0) && DEFAULT_WEIGHTS.magnitude <= 0.6 && DEFAULT_WEIGHTS.hook >= 1.4 && DEFAULT_WEIGHTS.curiosity > DEFAULT_WEIGHTS.magnitude && DEFAULT_WEIGHTS.twist > DEFAULT_WEIGHTS.magnitude);

	const all5 = Object.fromEntries(CRITERIA.map((k) => [k, ed(5)]));
	const all0 = Object.fromEntries(CRITERIA.map((k) => [k, ed(0)]));
	const s5 = scoreCandidate(synthetic('all-five', all5));
	const s0 = scoreCandidate(synthetic('all-zero', all0));
	check('score: all 5 → 100, all 0 → 0, full coverage', s5.overall === 100 && s0.overall === 0 && s5.coverage === 1, `${s5.overall}/${s0.overall}/${s5.coverage}`);

	// hook 5 (w 1.4) + magnitude 0 (w 0.6): weighted mean = 1.4 / 2.0 = 70%.
	const two = scoreCandidate(synthetic('two', {hook: ed(5), magnitude: ed(0)}));
	const totalW = CRITERIA.reduce((s, k) => s + DEFAULT_WEIGHTS[k], 0);
	check('score: weighted mean over ASSESSED criteria only (hook 5 + magnitude 0 → 70)', two.overall === 70, String(two.overall));
	check('score: coverage = assessed share of total weight', near(two.coverage, 2.0 / totalW, 0.001), `${two.coverage} vs ${(2 / totalW).toFixed(3)}`);
	check('score: low coverage → low confidence and an "assess the remaining" suggestion', two.confidence === 'low' && two.suggestions.some((s) => /remaining criteria/.test(s)));
	check('score: unassessed criteria listed as weaknesses (saturation "not measured")', two.weaknesses.some((w) => /Saturation not measured/.test(w)) && two.weaknesses.some((w) => /Stakes not assessed/.test(w)));
	check('score: suggestions include "find a primary source" and "measure saturation"', two.suggestions.some((s) => /primary source/i.test(s)) && two.suggestions.some((s) => /Measure saturation/i.test(s)));
	const heavyMag = scoreCandidate(synthetic('mag', {hook: ed(5), magnitude: ed(0)}), {magnitude: 1.4, hook: 0.6});
	check('score: custom weights change the result (magnitude 1.4 / hook 0.6 → 30)', heavyMag.overall === 30, String(heavyMag.overall));
	const highConf = scoreCandidate(synthetic('hc', Object.fromEntries(CRITERIA.map((k) => [k, ed(4, 'editor', 'high')])), {sources: [{title: 'Inquiry report', type: 'official', reliability: 'high'}]}));
	const autoConf = scoreCandidate(synthetic('ac', Object.fromEntries(CRITERIA.map((k) => [k, ed(4, 'auto', 'high')])), {sources: [{title: 'Inquiry report', type: 'official', reliability: 'high'}]}));
	check('score: full editor coverage + high-reliability source → high confidence; all-auto capped at medium', highConf.confidence === 'high' && autoConf.confidence === 'medium', `${highConf.confidence}/${autoConf.confidence}`);
	check('score: reasons name the top contributors', highConf.reasons.length === 3 && /Hook|Curiosity|Twist|Source quality/.test(highConf.reasons[0]));

	const cmp = compareCandidates(synthetic('a', {hook: ed(2), twist: ed(4)}), synthetic('b', {hook: ed(5), twist: ed(3), stakes: ed(4)}));
	const hookRow = cmp.criteria.find((x) => x.criterion === 'hook')!;
	check('compare: per-criterion delta (b − a) and weighted delta', hookRow.delta === 3 && near(hookRow.weightedDelta!, 3 * DEFAULT_WEIGHTS.hook, 0.01) && cmp.criteria.find((x) => x.criterion === 'stakes')!.delta === null);
	check('compare: winner + summary (incl. unassessed-on-one-side note)', cmp.winner === 'b' && cmp.summary.some((s) => /Not comparable on: .*Stakes/.test(s)), cmp.summary.join(' | '));

	/* ------------------------------------------------------------ auto assessment */
	const text = 'In 1920 Charles Ponzi promised investors 50% returns in 45 days; the scheme collapsed, investors lost about $20 million and Ponzi was convicted of mail fraud. Six banks failed.';
	const figs = extractMoneyFigures(text);
	check('auto: money figure extracted from text ($20 million)', figs.some((f) => f.amount === 20_000_000 && f.currency === 'USD'), JSON.stringify(figs.map((f) => f.display)));
	const base = synthetic('ponzi-test', {}, {summary: text, year: 1920, sources: [{title: 'Wikipedia: Charles Ponzi', type: 'reference', reliability: 'medium'}]});
	const auto = autoAssess(base, AT);
	const autoKeys = Object.keys(auto) as OpportunityCriterion[];
	check('auto: every criterion except saturation is assessed, all source auto with evidence', autoKeys.length === 11 && !('saturation' in auto) && autoKeys.every((k) => auto[k]!.source === 'auto' && auto[k]!.evidence.length > 0 && ['low', 'medium'].includes(auto[k]!.confidence)));
	check('auto: reference-only sources cap sourceQuality at 2', auto.sourceQuality!.score <= 2 && /reference/.test(auto.sourceQuality!.rationale));
	const measured = autoAssess({...base, signals: {saturation: {status: 'measured', value: 40, method: 'test', query: '"x"'}}}, AT);
	check('auto: saturation assessed ONLY from a measured signal (40 Shorts → 4/5)', measured.saturation?.score === 4 && measured.saturation.source === 'auto');

	const merged = mergeAssessments({hook: ed(1, 'editor'), twist: ed(5, 'ai'), stakes: ed(0.5, 'auto')}, auto);
	check('precedence: editor and AI assessments survive auto re-assessment; old auto replaced', merged.hook.source === 'editor' && merged.hook.score === 1 && merged.twist.source === 'ai' && merged.stakes.source === 'auto' && merged.stakes.score === auto.stakes!.score);

	/* ------------------------------------------------------------ weight suggestions */
	const few = suggestWeights(Array.from({length: MIN_SUGGEST_N - 1}, (_, i) => ({scores: {hook: i % 5}, outcome: 50 + i})));
	check('suggestWeights: insufficient-data below n = 8, no suggestions', few.status === 'insufficient-data' && few.n === 7 && few.suggestions.length === 0);
	let seed = 7;
	const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
	const rows = Array.from({length: 30}, () => {
		const hook = Math.round(rnd() * 50) / 10;
		const emotion = Math.round(rnd() * 50) / 10;
		return {scores: {hook, emotion} as Partial<Record<OpportunityCriterion, number>>, outcome: 40 + 8 * hook + (rnd() - 0.5) * 6};
	});
	const sug = suggestWeights(rows);
	const sh = sug.suggestions.find((x) => x.criterion === 'hook')!;
	const se = sug.suggestions.find((x) => x.criterion === 'emotion')!;
	const sm = sug.suggestions.find((x) => x.criterion === 'magnitude')!;
	check('suggestWeights: strong correlate raised (≤ +50%) with a CI excluding zero', sug.status === 'ok' && sh.correlation! > 0.8 && sh.ci![0] > 0 && sh.suggested > sh.current && sh.suggested <= sh.current * 1.5 + 1e-9, JSON.stringify(sh));
	check('suggestWeights: noise criterion kept; unscored criterion has no correlation', (se.ci === null || (se.ci[0] <= 0 && se.ci[1] >= 0) ? se.suggested === se.current : true) && sm.correlation === null && sm.suggested === sm.current, JSON.stringify(se));

	/* ------------------------------------------------------------ candidate building (pure) */
	const page: WikiPage = {
		title: 'Example Bank collapse (1999)',
		pageid: 424242,
		url: 'https://en.wikipedia.org/wiki/Example_Bank_collapse_(1999)',
		disambiguation: false,
		extract: 'The Example Bank collapse was the failure of a regional bank in 1999 after a rogue trader concealed losses of $1.2 billion in unauthorised trading. Depositors queued for days and the bank was sold for £1. ' + 'An inquiry later criticised the board.'.repeat(1),
	};
	const cand = candidateFromWikipedia(page, {category: 'bank-collapse', categoryName: 'Bank failures', at: AT});
	check('build: title cleaned, year parsed, category from title rule (text rule kept as secondary)', cand.title === 'Example Bank collapse' && cand.year === 1999 && cand.category === 'bank-collapse' && (cand.secondaryCategories ?? []).includes('rogue-trader'), `${cand.title}/${cand.year}/${cand.category}`);
	const titled = candidateFromWikipedia({...page, title: '2008 Example financial crisis', extract: `Housing prices began falling in 2007. ${page.extract}`}, {category: 'economic-crisis', categoryName: 'Financial crises', at: AT});
	check('build: a year in the article title wins over the first year in the intro', titled.year === 2008, String(titled.year));
	check('build: Wikipedia recorded as a reference source (reliability medium) and summary quoted', cand.sources![0].type === 'reference' && cand.sources![0].reliability === 'medium' && /^“.*” — Wikipedia/.test(cand.summary));
	check('build: magnitude = largest stated figure, nominal, flagged "verify"', cand.magnitude?.amount === 1.2e9 && cand.magnitude.basis === 'nominal' && /verify/.test(cand.magnitude.note ?? ''), JSON.stringify(cand.magnitude));
	check('build: judgement fields left empty; saturation unknown; visual hints present', !cand.potentialHook && !cand.coreTwist && !cand.centralConflict && cand.signals?.saturation?.status === 'unknown' && (cand.visualMaterial?.length ?? 0) > 0);
	check('build: list/disambiguation/undated pages rejected', rejectWikiPage({...page, title: 'List of Ponzi schemes'}) === 'list/timeline page' && rejectWikiPage({...page, disambiguation: true}) === 'disambiguation page' && rejectWikiPage({...page, extract: 'x '.repeat(150)}) !== null);
	check('build: category inference prefers title rules', inferCategory('Charles Ponzi', 'a Ponzi scheme', 'financial-crime').category === 'ponzi');
	const d = dedupeCandidates([{subject: 'Enron scandal'}, {subject: 'Enron'}, {subject: 'Bernie Madoff'}, {subject: 'Madoff investment scandal'}, {subject: 'WorldCom'}], [{subject: 'Barings Bank'}]);
	check('dedupe: normalised subjects collapse (Enron scandal ≡ Enron; Madoff variants)', d.kept.length === 3 && d.dropped.length === 2 && sameSubject('The Enron scandal', 'Enron'), JSON.stringify(d.kept));
	check('dedupe: different years or a lone short token are NOT the same story', !sameSubject('Chinese stock bubble of 2007', '2015–2016 Chinese stock market turbulence') && !sameSubject('AI winter', 'AI bubble') && !sameSubject('2008 financial crisis', '2000s energy crisis') && sameSubject('Anglo Irish Bank hidden loans controversy', 'Anglo Irish Bank'));
	const offTopic = {...page, title: '2005 Example garment factory fire', extract: 'The 2005 Example garment factory fire broke out on the night of 6 January 2005 in a knitting factory. An electrical short circuit on the first floor started the fire, and dozens of workers died. '.repeat(2)};
	const concept = {...page, title: 'Agflation', extract: 'Agflation is an economic phenomenon of an advanced increase in the price for food when compared with the general rise in prices. The term was used by Merrill Lynch analysts in 2007 to describe investment in commodities and bank lending. '.repeat(2)};
	check('build: off-topic (non-finance) and concept pages rejected; named schemes kept', /not a finance story/.test(rejectWikiPage(offTopic) ?? '') && rejectWikiPage(concept) === 'general concept article' && rejectWikiPage({...page, title: '1040 Sunshine Project', extract: '1040 Sunshine Project is an illegal pyramid scheme in China. It is a variation of a Ponzi scheme that drew investors from 2005 onwards and was banned by the government after billions of yuan were lost by participants. '.repeat(2)}) === null);
	check('dedupe: subjects already produced as episodes are detected (Barings)', producedMatch('Nick Leeson', [{id: 'barings-leeson', subject: 'Nick Leeson and the collapse of Barings Bank'}]) === 'barings-leeson' && producedMatch('Kweku Adoboli', [{id: 'barings-leeson', subject: 'Nick Leeson and the collapse of Barings Bank'}]) === null);
	check('sources: aliases parsed, unknown reported', JSON.stringify(parseSources(['wiki,chronicling-america', 'YouTube', 'nope'])) === JSON.stringify({sources: ['wikipedia', 'newspapers', 'youtube'], unknown: ['nope']}));
	check('newspapers: phrase drops year prefix and generic tail', newspaperPhrase('2011 UBS rogue trader scandal') === 'UBS rogue trader' && newspaperPhrase('Charles Ponzi') === 'Charles Ponzi');
	check('http: descriptive User-Agent without personal data', /^InterestingTradesStoryRadar\/1\.0 \(local editorial research tool\)$/.test(RADAR_USER_AGENT));

	/* ------------------------------------------------------------ recorded discovery (offline) */
	const record = process.env.RADAR_RECORD === '1';
	const prevMode = httpMode();
	const prevKey = {env: youtubeKeyStatus().env, value: process.env[youtubeKeyStatus().env]};
	delete process.env[prevKey.env];
	const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'it-radar-'));
	const restore = redirectWorkspace(wsRoot);
	const epId = `zz-test-radar-${process.pid}`;
	try {
		if (record) fs.rmSync(FIX, {recursive: true, force: true});
		setHttpMode(record ? 'record' : 'replay', FIX);

		const cats = await verifyCategories([...CATS, 'Zz radar nonexistent category']);
		check('wikipedia: categories verified via the API (nonexistent one reported missing)', cats.existing.length === 2 && cats.missing.includes('Zz radar nonexistent category'), JSON.stringify(cats));

		const episodes = [{id: 'barings-leeson', title: 'The Trader Who Broke Barings', subject: 'Nick Leeson and the collapse of Barings Bank'}];
		const gen = await generateCandidates({sources: ['wikipedia'], limit: 4, categories: CATS, existing: [], episodes, now: NOW});
		check('discovery: candidates generated from recorded Wikipedia responses', gen.fresh.length === 4 && gen.errors.length === 0, `${gen.fresh.length} · ${gen.errors.join('; ')}`);
		check('discovery: every candidate parses, is a wikipedia/reference candidate with a year', gen.fresh.every((c) => StoryCandidate.safeParse(c).success && c.discovery.source === 'wikipedia' && c.sources![0].type === 'reference' && typeof c.year === 'number'));
		check('discovery: both categories represented (round-robin)', new Set(gen.fresh.map((c) => c.discovery.query)).size === 2, gen.fresh.map((c) => c.discovery.query).join(', '));
		check('discovery: no list/concept pages; ids unique', gen.fresh.every((c) => !/^(list|timeline) of/i.test(c.title) && c.title.toLowerCase() !== 'ponzi scheme' && c.title.toLowerCase() !== 'rogue trader') && new Set(gen.fresh.map((c) => c.id)).size === gen.fresh.length, gen.fresh.map((c) => c.title).join(', '));
		const again = await generateCandidates({sources: ['wikipedia'], limit: 4, categories: CATS, existing: gen.fresh.map((c) => StoryCandidate.parse(c)), episodes, now: NOW});
		check('discovery: re-run skips existing candidates and finds new ones', again.errors.length === 0 && again.fresh.length > 0 && again.fresh.every((c) => !gen.fresh.some((g) => g.id === c.id || g.subject === c.subject)), again.fresh.map((c) => c.id).join(', '));

		const sigs = await measureSignals(gen.fresh as StoryCandidate[], ['wikipedia', 'newspapers', 'youtube'], {now: NOW});
		const vals = [...sigs.values()];
		check('signals: page views (≤ 12 complete months) and newspaper hits measured with the archive name', vals.every((v) => (v.signals.wikipediaPageviews?.months ?? 0) >= 1 && v.signals.wikipediaPageviews!.months <= 12 && v.signals.newspaperHits?.archive.includes('Chronicling America') && v.errors.length === 0), JSON.stringify(vals.map((v) => v.errors)));
		check('signals: saturation stays unknown without a YouTube key (never estimated)', vals.every((v) => v.signals.saturation?.status === 'unknown' && v.signals.saturation.value === undefined));
		check('youtube: measureSaturation makes no request without a key', (await measureSaturation('Charles Ponzi', NOW)).status === 'unknown');
		check('sec: skipped with a clear message without a declared contact', secUserAgent().ua === null && /declared contact/.test(secUserAgent().reason));

		/* ------------------------------------------------------------ persistence (temp workspace) */
		const first = {...gen.fresh[0], signals: {...gen.fresh[0].signals, ...sigs.get(gen.fresh[0].id)!.signals}};
		const saved = saveStory(autoAssessStory(first));
		const sc = scoreCandidate(saved);
		check('radar: saved candidate auto-assessed on 11 criteria, saturation unassessed', Object.keys(saved.assessments).length === 11 && !saved.assessments.saturation && sc.overall > 0 && sc.overall < 100);
		check('radar: auto evidence cites measured page views / archive hits', saved.assessments.relevance.evidence.some((e) => /views\/month/.test(e)) && saved.assessments.visual.evidence.some((e) => /Chronicling America/.test(e)));
		assessStory(saved.id, 'hook', {score: 4.5, rationale: 'Editor: strong documented opening line.'});
		const reauto = saveStory(autoAssessStory(getStory(saved.id)));
		check('radar: editor assessment wins over auto on re-assessment', reauto.assessments.hook.source === 'editor' && reauto.assessments.hook.score === 4.5);
		check('radar: AI cannot overwrite an editor assessment; saturation cannot be auto-assessed unmeasured', (await throws(() => assessStory(saved.id, 'hook', {score: 1, rationale: 'x', source: 'ai'}), /cannot replace/)) && (await throws(() => assessStory(saved.id, 'saturation', {score: 3, rationale: 'x', source: 'auto'}), /measured signal/)));
		check('weights: defaults without scoring.json', JSON.stringify(loadWeights().weights) === JSON.stringify(DEFAULT_WEIGHTS) && !fs.existsSync(workspacePaths.scoring));
		const w2 = saveWeights({magnitude: 0.4}, 'test: lower magnitude');
		check('weights: saving keeps history with the reason; reason required', w2.weights.magnitude === 0.4 && w2.history.length === 1 && w2.history[0].reason === 'test: lower magnitude' && w2.history[0].weights.magnitude === 0.6 && (await throws(() => saveWeights({hook: 2}, ''), /reason/)));

		const bar = storyFromEpisode('barings-leeson');
		check('radar: candidate for the existing barings-leeson episode (produced, linked, auto-assessed)', bar.status === 'produced' && bar.episodeId === 'barings-leeson' && Object.keys(bar.assessments).length >= 11 && bar.sources.length > 0);

		/* ------------------------------------------------------------ story → episode */
		const manual = addStory({title: 'ZZ Radar Test Story', subject: 'ZZ radar test subject', category: 'ponzi', summary: 'A test candidate.', year: 1920});
		const hooked = saveStory({...manual, potentialHook: 'A test hook line.', status: 'approved'});
		check('produce: refuses a rejected story', (setStoryStatus(hooked.id, 'rejected'), await throws(() => createEpisodeFromStory(hooked.id, epId), /approve it first/)) && !fs.existsSync(path.join(EPISODES, epId)));
		setStoryStatus(hooked.id, 'approved');
		createEpisodeFromStory(hooked.id, epId);
		const ep = readJson<{story?: {storyId?: string}; meta: {subject?: string; hook?: string; title?: string}}>(episodePaths(epId).episode);
		const after = getStory(hooked.id);
		check('produce: episode created with story.storyId, meta.subject and meta.hook from the candidate', ep.story?.storyId === hooked.id && ep.meta.subject === 'ZZ radar test subject' && ep.meta.hook === 'A test hook line.' && ep.meta.title === 'ZZ Radar Test Story');
		check('produce: candidate marked in-production with the episode id; second produce refused', after.status === 'in-production' && after.episodeId === epId && (await throws(() => createEpisodeFromStory(hooked.id, `${epId}-b`), /already linked/)));
	} finally {
		setHttpMode(prevMode.mode, prevMode.dir ?? undefined);
		if (prevKey.value !== undefined) process.env[prevKey.env] = prevKey.value;
		restore();
		fs.rmSync(wsRoot, {recursive: true, force: true});
		fs.rmSync(path.join(EPISODES, epId), {recursive: true, force: true});
	}
};
