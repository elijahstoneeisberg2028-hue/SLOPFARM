/**
 * QC suite — categorised quality control (pipeline/qc.ts) on the barings-leeson fixture.
 * In-memory checks use buildQcCategories with a story context built from the fixture
 * (optionally with injected text); the full runQc runs on a temp copy without a master
 * (no FFmpeg work), which is deleted afterwards. The fixture itself is never written.
 */
import fs from 'node:fs';
import path from 'node:path';
import type {Check} from './types';
import type {Episode} from '../../../src/schema/episode';
import type {CaptionPage} from '../../../src/lib/types';
import {Finding, QcCategory, type Packaging, type RetentionReport} from '../../../intel/schema';
import {buildContext} from '../../../intel/context';
import {legalWordingIssues} from '../../../intel/titles';
import {EPISODES, episodePaths} from '../../paths';
import {loadEpisode, loadResearch} from '../../episodes';
import {CAPTION_LIMITS, buildQcCategories, captionMetrics, isBlocking, qcPassed, runQc, type QcInputs} from '../../qc';
import {loadStoryContext} from '../load';
import {analyzeEpisode} from '../retention';

const FIXTURE = 'barings-leeson';

/** Copy the fixture (episode, research, data, audio, subtitles — not the render) to a temp id. */
function copyEpisode(newId: string): string {
	const src = path.join(EPISODES, FIXTURE);
	const dst = path.join(EPISODES, newId);
	fs.rmSync(dst, {recursive: true, force: true});
	fs.mkdirSync(dst, {recursive: true});
	const ep = JSON.parse(fs.readFileSync(path.join(src, 'episode.json'), 'utf8'));
	ep.id = newId;
	fs.writeFileSync(path.join(dst, 'episode.json'), JSON.stringify(ep, null, 2));
	const r = JSON.parse(fs.readFileSync(path.join(src, 'research.json'), 'utf8'));
	r.episodeId = newId;
	fs.writeFileSync(path.join(dst, 'research.json'), JSON.stringify(r, null, 2));
	for (const d of ['data', 'audio', 'subtitles', 'pronunciation.json']) if (fs.existsSync(path.join(src, d))) fs.cpSync(path.join(src, d), path.join(dst, d), {recursive: true});
	return dst;
}

export const run = async (check: Check): Promise<void> => {
	const base = loadStoryContext(FIXTURE);
	const ep = base.episode;
	const research = loadResearch(FIXTURE, ep.research.file);
	let retention: RetentionReport | null = null;
	try {
		retention = analyzeEpisode(FIXTURE, {write: false});
	} catch {
		retention = null;
	}
	const inputs = (over: Partial<QcInputs> = {}): QcInputs => ({
		ep,
		ctx: base,
		checks: [],
		validation: {ok: true, errors: [], warnings: []},
		research,
		retention,
		pacing: null,
		captions: null,
		overflow: [],
		packaging: null,
		hookText: null,
		thumbnails: ['thumbnail.jpg', 'thumbnail-wide.jpg'],
		...over,
	});
	const all = (r: ReturnType<typeof buildQcCategories>) => QcCategory.options.flatMap((k) => r.categories[k].findings);

	// ---- baseline
	const b = buildQcCategories(inputs());
	check('qc: six categories', QcCategory.options.every((k) => !!b.categories[k]) && Object.keys(b.categories).length === 6, Object.keys(b.categories).join(','));
	check('qc: each category has status, checks and findings', QcCategory.options.every((k) => ['pass', 'warn', 'fail'].includes(b.categories[k].status) && Array.isArray(b.categories[k].checks) && Array.isArray(b.categories[k].findings)));
	const baseUnsupported = all(b).filter((f) => f.rule === 'research.unsupported-fact');
	check('qc: fixture narration has no unsupported facts', baseUnsupported.length === 0, baseUnsupported.map((f) => f.message).join(' | '));
	check('qc: fixture passes the blocking rule in memory', b.passed && b.critical.length === 0, b.critical.map((f) => `${f.rule}: ${f.message}`).join(' | '));
	check('qc: retention feeds story/retention categories', !retention || (b.categories.story.checks.some((c) => c.name === 'Opening') && b.categories.retention.checks.some((c) => c.name === 'Dead zones')));
	check('qc: pending human review is a non-blocking recommendation', all(b).filter((f) => f.rule === 'research.review-pending').every((f) => !isBlocking(f)));

	// ---- injected unsupported figure → blocking research finding
	const scIdx = ep.scenes.findIndex((s) => s.narration.trim().length > 0 && s.claims.length > 0);
	const injected: Episode = JSON.parse(JSON.stringify(ep));
	injected.scenes[scIdx].narration = `${injected.scenes[scIdx].narration} He also lost £9.4 billion in 1987.`;
	const ctxBad = buildContext({episode: injected, research, manifest: null});
	const bad = buildQcCategories(inputs({ep: injected, ctx: ctxBad}));
	const unsup = bad.categories.research.findings.filter((f) => f.rule === 'research.unsupported-fact');
	check('qc: injected figure → research.unsupported-fact', unsup.some((f) => /9\.4|billion/i.test(f.message)), unsup.map((f) => f.message).join(' | '));
	check('qc: unsupported fact is critical and objective', unsup.length > 0 && unsup.every((f) => f.severity === 'critical' && f.subjective === false));
	check('qc: unsupported fact carries scene and time', unsup.every((f) => f.sceneId === ep.scenes[scIdx].id && Array.isArray(f.at)));
	check('qc: injected figure flips passed and lands in critical', !bad.passed && bad.critical.some((f) => f.rule === 'research.unsupported-fact') && bad.categories.research.status === 'fail');

	// ---- legal stage
	const legal = legalWordingIssues('He was convicted of fraud.', [{id: 'X1', claim: 'He was accused of hiding losses.', status: 'verified', legalStage: 'accusation'}]);
	check('qc: "convicted" over an accusation-only claim is a legal-stage issue', legal.some((l) => l.word.toLowerCase() === 'convicted'), JSON.stringify(legal));
	const none = [{id: 'X2', claim: 'Prosecutors closed the case without charges.', status: 'verified', legalStage: 'none'}];
	check(
		'qc: negated legal words ("never charged") need no legal stage; un-negated ones still do',
		legalWordingIssues('The outcome? He was never charged.', none).length === 0 &&
			legalWordingIssues('He was not charged, and was never convicted.', none).length === 0 &&
			legalWordingIssues('He was charged months later.', none).length === 1 &&
			legalWordingIssues('Never charged? He was later convicted.', none).length === 1,
	);
	check('qc: hedged "accused of" wording is fine over an accusation', legalWordingIssues('He was accused of fraud.', [{id: 'X1', claim: 'Accused of fraud.', status: 'verified', legalStage: 'accusation'}]).length === 0);

	// ---- subjective findings never block
	const subjective = Finding.parse({rule: 'story.test-judgement', category: 'story', severity: 'critical', message: 'Editorial: the ending feels flat.', subjective: true});
	const withJudgement = buildQcCategories(inputs({retention: retention ? {...retention, findings: [...retention.findings, subjective]} : null}));
	check('qc: a critical but subjective finding does not flip passed', withJudgement.passed === b.passed && (!retention || withJudgement.recommendations.some((f) => f.rule === 'story.test-judgement')));
	check('qc: isBlocking / qcPassed follow the rule', isBlocking({severity: 'critical', subjective: false}) && !isBlocking({severity: 'critical', subjective: true}) && !isBlocking({severity: 'major', subjective: false}) && qcPassed([{severity: 'critical', subjective: true}, {severity: 'major', subjective: false}]));

	// ---- legacy technical checks → findings
	const tech = buildQcCategories(inputs({checks: [{group: 'Video', name: 'Resolution', status: 'fail', detail: '720×1280'}, {group: 'Audio', name: 'True peak', status: 'warn', detail: '-0.5 dBFS'}]}));
	check('qc: failed technical check → blocking technical finding', !tech.passed && tech.critical.some((f) => f.category === 'technical' && /resolution/.test(f.rule)) && tech.categories.technical.status === 'fail');
	check('qc: warned technical check → non-blocking major', tech.recommendations.some((f) => f.category === 'technical' && f.severity === 'major' && /true-peak/.test(f.rule)));

	// ---- captions, overflow
	const mkPage = (text: string, start: number, end: number): CaptionPage => ({sceneId: ep.scenes[0].id, start, end, position: 'lower', words: text.split(' ').map((w, i, a) => ({text: w, start: start + ((end - start) * i) / a.length, end: start + ((end - start) * (i + 1)) / a.length}))}) as unknown as CaptionPage;
	const pages = [mkPage('Barings collapsed in February', 1, 1.4), mkPage('one', 2, 2.3), mkPage('two', 3, 3.5), mkPage('three words here', 4, 6)];
	const m = captionMetrics(ep, pages);
	check('qc: captionMetrics flags a page above the reading-speed limit', m.fast.length === 1 && m.maxCps > CAPTION_LIMITS.charsPerSecond, `max ${m.maxCps}`);
	check('qc: captionMetrics flags short pages and one-word share', m.short.length >= 2 && m.oneWordShare === 0.5);
	const vis = buildQcCategories(inputs({captions: pages, overflow: ['[QC:overflow] headline box overflowed by 40px']}));
	check('qc: caption speed and overflow appear in the visual category', vis.categories.visual.findings.some((f) => f.rule === 'visual.caption-speed') && vis.categories.visual.findings.some((f) => f.rule === 'visual.text-overflow'));
	check('qc: one-word-page share is a judgement (non-blocking)', vis.categories.visual.findings.filter((f) => f.rule === 'visual.caption-one-word').every((f) => f.subjective && !isBlocking(f)) && vis.passed === b.passed);

	// ---- packaging + thumbnail figure
	const fakePkg = {
		version: 1,
		episodeId: FIXTURE,
		updatedAt: new Date().toISOString(),
		titles: [{id: 'ti-fake', text: 'The £9 Billion Secret of 1987', strategy: 'specific-number', claims: [], source: 'editor', status: 'selected', createdAt: new Date().toISOString()}],
		covers: [],
		selection: {title: {id: 'ti-fake', by: 'test', at: new Date().toISOString(), override: true}, cover: null, thumbnail: null},
		loop: null,
	} as unknown as Packaging;
	const pk = buildQcCategories(inputs({packaging: fakePkg}));
	check('qc: a fabricated selected title → blocking packaging finding', pk.critical.some((f) => f.rule === 'packaging.title-unsupported') && !pk.passed);
	check('qc: an undelivered promise word is flagged', pk.categories.packaging.findings.some((f) => f.rule === 'packaging.title-promise'));
	const noCover = buildQcCategories(inputs({thumbnails: []}));
	check('qc: missing cover/thumbnail is a packaging finding', noCover.categories.packaging.findings.some((f) => f.rule === 'packaging.no-cover'));
	const thumbBad: Episode = JSON.parse(JSON.stringify(ep));
	thumbBad.thumbnail = {...thumbBad.thumbnail, figure: '£5 billion', figureClaim: ep.thumbnail.figureClaim ?? ep.scenes.flatMap((s) => s.claims)[0]};
	const tb = buildQcCategories(inputs({ep: thumbBad}));
	check('qc: thumbnail figure not stated by its figureClaim is blocking', tb.critical.some((f) => f.rule === 'research.thumbnail-figure'), tb.critical.map((f) => f.message).join(' | '));

	// ---- full runQc on a temp copy (no master → technical failure, but a complete report)
	const tmp = `zz-test-qc-${process.pid}`;
	copyEpisode(tmp);
	try {
		const r = await runQc(loadEpisode(tmp));
		const legacy = ['episodeId', 'checkedAt', 'passed', 'summary', 'checks', 'frames', 'contactSheet', 'target'];
		check('qc: runQc keeps every legacy field', legacy.every((k) => k in r) && typeof r.summary.pass === 'number' && Array.isArray(r.checks) && r.checks.length > 5);
		check('qc: runQc adds categories, critical and recommendations', QcCategory.options.every((k) => !!r.categories[k]) && Array.isArray(r.critical) && Array.isArray(r.recommendations));
		check('qc: missing master is blocking', !r.passed && r.critical.some((f) => /master-video/.test(f.rule)), r.critical.map((f) => f.rule).join(','));
		const p = episodePaths(tmp);
		const saved = JSON.parse(fs.readFileSync(p.qcJson, 'utf8'));
		check('qc: qc-report.json written with categories', !!saved.categories && saved.passed === r.passed);
		const md = fs.readFileSync(p.qcMd, 'utf8');
		const order = ['## Summary by category', '## CRITICAL', '## RECOMMENDATIONS', '## Technical detail'].map((h) => md.indexOf(h));
		check('qc: qc-report.md has summary → critical → recommendations → technical detail', order.every((i) => i >= 0) && order.every((v, i) => i === 0 || v > order[i - 1]), order.join(','));
		check('qc: markdown summary table lists all six categories', ['Technical', 'Research', 'Story', 'Retention', 'Visual', 'Packaging'].every((c) => md.includes(`| ${c} |`)));
	} finally {
		fs.rmSync(path.join(EPISODES, tmp), {recursive: true, force: true});
	}
};
