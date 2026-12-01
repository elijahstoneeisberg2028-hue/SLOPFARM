/** Suite "shots": visual-event model, visual pacing, shot planner, caption/punch helpers and lab persistence. */
import fs from 'node:fs';
import path from 'node:path';
import {Episode, type EpisodeInput} from '../../../src/schema/episode';
import {SHOWCASE} from '../../../src/library/showcase';
import {autoEmphasisMask, estimateCaptionBlock, PUNCH, punchAmount, punchIntensity, safeCaptionY, scenePunches} from '../../../src/lib/captions';
import {buildContext} from '../../../intel/context';
import {ShotPlan, VisualPacingReport} from '../../../intel/schema';
import {isMeaningful, MEANINGFUL_MAGNITUDE, planEvents, VISUAL_BEATS, visualBeats} from '../../../intel/visual-events';
import {analyzeVisualPacing} from '../../../intel/pacing';
import {deriveParams, planShots, sceneTriggers} from '../../../intel/shots';
import {loadStoryContext} from '../load';
import {labPaths} from '../paths';
import {EPISODES} from '../../paths';
import {analyzeVisualPacing as analyzeEpisode, loadShotPlan, loadVisualPacing, planShots as planEpisode} from '../shots';
import type {Check} from './types';

const ID = 'barings-leeson';

/** Every number token in a value's JSON (normalised: "02" → "2", "6½" → "6"). */
const numbersIn = (v: unknown): string[] => (JSON.stringify(v ?? null).match(/\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n)));

/** An in-memory variant of the Barings episode (estimated timings). */
const variant = (edit: (e: EpisodeInput) => void) => {
	const raw = JSON.parse(fs.readFileSync(path.join(EPISODES, ID, 'episode.json'), 'utf8')) as EpisodeInput;
	edit(raw);
	const research = JSON.parse(fs.readFileSync(path.join(EPISODES, ID, 'research.json'), 'utf8'));
	return buildContext({episode: Episode.parse(raw), research, manifest: null});
};

export async function run(check: Check): Promise<void> {
	const ctx = loadStoryContext(ID);
	const plan = planShots(ctx);

	// ---- shot plan on the fixture
	check('shot plan parses as ShotPlan', ShotPlan.safeParse(plan).success);
	const narrated = ctx.scenes.filter((s) => s.hasNarration);
	const uncovered = narrated.filter((s) => !plan.shots.some((sh) => sh.sceneId === s.sceneId)).map((s) => s.sceneId);
	check('plan covers every narrated scene', uncovered.length === 0, uncovered.join(', '));
	check('plan uses ≥ 6 distinct techniques', plan.variety.distinctTechniques >= 6, String(plan.variety.distinctTechniques));
	check('no shot for the silent end card', !plan.shots.some((s) => s.sceneId === 'end-card'));
	const corpus = new Set([...ctx.scenes.flatMap((s) => numbersIn(s.text)), ...ctx.claims.flatMap((c) => [...numbersIn(c.claim), ...numbersIn(c.historicalDate), ...numbersIn(c.value), ...numbersIn(c.evidence)])]);
	const paramNums = [...plan.sceneSuggestions.flatMap((s) => numbersIn(s.params)), ...plan.shots.flatMap((s) => numbersIn(s.params))];
	const invented = paramNums.filter((n) => !corpus.has(n));
	check('no suggested param contains a number absent from narration/claims', invented.length === 0, invented.join(', '));
	const claimIds = new Set(ctx.claims.map((c) => c.id));
	check('shot claims reference research claims', plan.shots.every((s) => s.claims.every((c) => claimIds.has(c))));
	check('shot durations ≥ 0 and in scene order', plan.shots.every((s, i, a) => s.duration >= 0 && (i === 0 || a[i - 1].sceneId !== s.sceneId || a[i - 1].start <= s.start)));
	check('shots never repeat a technique back to back more than twice', plan.variety.maxRepeat <= 2, String(plan.variety.maxRepeat));
	const shotInScene = plan.shots.every((sh) => {
		const s = ctx.scenes.find((x) => x.sceneId === sh.sceneId)!;
		const at = s.narrationStart + sh.start;
		return at >= s.start - 1e-6 && at <= s.end + 1e-6;
	});
	check('every shot lands inside its scene', shotInScene);

	const fast = planShots(loadStoryContext(ID, {profile: 'high-energy'}));
	const slow = planShots(loadStoryContext(ID, {profile: 'cinematic'}));
	check('a faster profile plans more changes', fast.shots.length > slow.shots.length, `${fast.shots.length} vs ${slow.shots.length}`);
	check('plan records its profile', fast.profile === 'high-energy' && slow.profile === 'cinematic');

	// ---- params derivation (integrity)
	const collapse = ctx.scenes.find((s) => s.sceneId === 'collapse')!;
	const ct = sceneTriggers(collapse, ctx.knownNames);
	const money = ct.find((t) => t.feature === 'money');
	const cp = money ? deriveParams(ctx, collapse, money, 'counter', ct) : {claims: [] as string[]};
	check('counter params come from narration (£827 million → to 827, £, M)', cp.params?.to === 827 && cp.params?.prefix === '£' && cp.params?.suffix === 'M', JSON.stringify(cp.params));
	check('counter params cite the supporting claim C21', cp.claims.includes('C21'), cp.claims.join(','));
	const flight = ctx.scenes.find((s) => s.sceneId === 'flight')!;
	const ft = sceneTriggers(flight, ctx.knownNames);
	const day = ft.find((t) => t.feature === 'date');
	const dp = day ? deriveParams(ctx, flight, day, 'date', ft) : {claims: [] as string[]};
	check('date params take the year only from a supporting claim (23 February → 1995-02-23)', dp.params?.date === '1995-02-23' && dp.claims.includes('C18'), JSON.stringify(dp));
	const bad = variant((e) => {
		e.scenes[1].narration = 'Barings lost £999 million.';
	});
	const badPlan = planShots(bad);
	const badSug = badPlan.sceneSuggestions.find((s) => s.sceneId === 'the-bank');
	check('unsupported figure → suggestion without params', !!badSug && !badSug.params, JSON.stringify(badSug));
	check('unsupported figure → shots.params-withheld finding', badPlan.findings.some((f) => f.rule === 'shots.params-withheld' && f.sceneId === 'the-bank'));
	check('withheld figure appears in no param', !numbersIn(badPlan.sceneSuggestions.map((s) => s.params)).includes('999') && !numbersIn(badPlan.shots.map((s) => s.params)).includes('999'));

	// ---- visual-event model
	const types = Object.keys(VISUAL_BEATS);
	const showcaseTypes = new Set(SHOWCASE.scenes.map((s) => s.visual.type));
	check('VISUAL_BEATS covers every visual type', [...showcaseTypes].every((t) => types.includes(t)) && types.length === 25, String(types.length));
	const beatsOk = SHOWCASE.scenes.every((s) => visualBeats(s.visual, s.duration.fixed ?? 3).every((b) => b.t >= 0 && b.t < 6 && b.magnitude >= 0 && b.magnitude <= 1));
	check('beats are in-scene with magnitudes 0..1 for every showcase visual', beatsOk);
	check('every informative visual has a meaningful beat', SHOWCASE.scenes.filter((s) => s.visual.type !== 'endCard').every((s) => visualBeats(s.visual, 3.4).some((b) => b.magnitude >= MEANINGFUL_MAGNITUDE)));
	const events = planEvents(ctx);
	check('planned events are sorted', events.every((e, i) => i === 0 || events[i - 1].t <= e.t));
	check('one scene/transition event per scene', events.filter((e) => e.kind === 'scene' || e.kind === 'transition').length === ctx.scenes.length);
	const pages = events.filter((e) => e.kind === 'caption-page');
	check('caption pages are events but not meaningful', pages.length > 10 && pages.every((e) => e.magnitude === 0.1 && !isMeaningful(e)));
	check('punch-ins appear as camera events (investigative)', events.some((e) => e.kind === 'camera' && (e.label ?? '').startsWith('punch-in')));

	// ---- pacing (plan basis)
	const rep = analyzeVisualPacing(ctx);
	const m = rep.metrics;
	check('pacing report parses', VisualPacingReport.safeParse(rep).success);
	check('plan-basis metrics are sane', rep.basis === 'plan' && Math.abs(rep.duration - ctx.duration) < 0.01 && m.meaningfulChangesPer10s > 1 && m.meaningfulChangesPer10s < 20 && m.longestStaticSeconds > 0 && m.longestStaticSeconds <= rep.duration, JSON.stringify(m));
	check('barings: 12 visual types, 12 transitions, no adjacent repeat', m.distinctVisualTypes === 12 && m.transitions === 12 && m.maxAdjacentRepeat === 1, JSON.stringify(m));
	check('avg scene seconds within 2–8 s', m.avgSceneSeconds > 2 && m.avgSceneSeconds < 8, String(m.avgSceneSeconds));
	check('every finding is category visual', rep.findings.every((f) => f.category === 'visual'));

	const triple = variant((e) => {
		for (const i of [4, 5, 6]) e.scenes[i].visual = {type: 'kinetic', lines: [String(e.scenes[i].narration).replace(/\*/g, '')]};
	});
	const tr = analyzeVisualPacing(triple);
	check('three consecutive identical visuals → visual.repeat-adjacent', tr.findings.some((f) => f.rule === 'visual.repeat-adjacent' && f.sceneId === 'account-88888'));
	check('maxAdjacentRepeat counts the run', tr.metrics.maxAdjacentRepeat === 3);

	const deco = variant((e) => {
		e.scenes[0].visual = {type: 'illustration', name: 'skyline'};
		e.scenes[6].visual = {type: 'illustration', name: 'seismograph'};
	});
	const dr = analyzeVisualPacing(deco);
	check('decorative opening → visual.hook-frame', dr.findings.some((f) => f.rule === 'visual.hook-frame'));
	check('illustration mid-story → visual.decorative', dr.findings.some((f) => f.rule === 'visual.decorative' && f.sceneId === 'kobe'));

	const slowEp = variant((e) => {
		e.scenes[3].duration = {fixed: 14};
	});
	const sr = analyzeVisualPacing(slowEp);
	check('14 s scene → visual.static-span and visual.slow-scene', sr.findings.some((f) => f.rule === 'visual.static-span') && sr.findings.some((f) => f.rule === 'visual.slow-scene' && f.sceneId === 'two-jobs'));
	const rr = analyzeVisualPacing(ctx, {events: [{t: 1, kind: 'frame-change', source: 'render', magnitude: 0.5}], staticSpans: [{start: 2, end: 9.5, seconds: 7.5}, {start: 20, end: 22.5, seconds: 2.5}], duration: 59.9});
	check('render data overrides static spans (basis both, measured)', rr.basis === 'both' && rr.staticSpans.length === 1 && rr.findings.some((f) => f.rule === 'visual.static-span' && f.subjective === false && f.severity === 'major'));

	// ---- caption auto-emphasis, safe zone and punch-ins (src/lib/captions.ts)
	const mask = autoEmphasisMask(['In', '1995,', 'Barings', 'lost', '£827', 'million', '—', 'account', '88888.', 'up', '12%', 'or', '4,000', 'jobs', 'in', 'three', 'days']);
	check('auto-emphasis marks money, scale word, years, ids, percentages, large numbers', [1, 4, 5, 8, 10, 12].every((i) => mask[i]) && [0, 2, 3, 6, 7, 9, 13, 15, 16].every((i) => !mask[i]), JSON.stringify(mask));
	check('safe zone lifts a low caption block', safeCaptionY(1400, 200, 'shorts') === 1380 && safeCaptionY(1400, 200, 'none') === 1400 && safeCaptionY(1335, 100, 'shorts') === 1335);
	const one = estimateCaptionBlock([{text: 'Two', emphasis: null}], 68, 856);
	const many = estimateCaptionBlock('one trader brought down a bank that had stood since 1762 and nobody noticed at all'.split(' ').map((t) => ({text: t, emphasis: null})), 68, 856);
	check('caption block estimate grows with text', one.lines === 1 && many.lines >= 2 && many.height > one.height);
	check('punch intensity follows profile and overrides', punchIntensity(ctx.episode, 1) === 0.6 && punchIntensity({...ctx.episode, pacing: {profile: 'cinematic', punchIns: 'auto'}}, 1) === 0 && punchIntensity({...ctx.episode, pacing: {profile: 'investigative', punchIns: 'strong'}}, 1) === 0.9);
	const forced = {...ctx.episode, pacing: {profile: 'cinematic' as const, punchIns: 'auto' as const}, scenes: ctx.episode.scenes.map((s, i) => (i === 1 ? {...s, camera: {punch: 'on' as const}} : i === 2 ? {...s, camera: {punch: 'off' as const}} : s))};
	check('scene camera.punch on/off override the episode', punchIntensity(forced, 1) === 0.5 && punchIntensity({...ctx.episode, scenes: forced.scenes}, 2) === 0);
	let spaced = true;
	let outside = true;
	ctx.timeline.scenes.forEach((t, i) => {
		const p = scenePunches(ctx.episode, ctx.timeline, ctx.manifest, i);
		for (let k = 1; k < p.length; k++) if (p[k] - p[k - 1] < PUNCH.gap - 1e-6) spaced = false;
		for (const x of p) if (x < t.transitionIn.frames / ctx.fps || x + PUNCH.rise > (t.durationInFrames - t.transitionOut.frames) / ctx.fps) outside = false;
	});
	check('punches are ≥ 0.9 s apart', spaced);
	check('no punch during transitions', outside);
	check('punch envelope: 0 before, peak 4.5 % × intensity, gone after decay', punchAmount(0.9, [1], 0.6) === 0 && Math.abs(punchAmount(1 + PUNCH.rise, [1], 0.6) - 0.045 * 0.6) < 1e-9 && punchAmount(1 + PUNCH.rise + PUNCH.decay + 0.01, [1], 0.6) === 0);

	// ---- lab persistence on a temporary copy
	const tmp = `zz-test-shots-${process.pid}`;
	const dst = path.join(EPISODES, tmp);
	fs.cpSync(path.join(EPISODES, ID), dst, {recursive: true, filter: (src) => !src.includes(`${path.sep}render`) && !src.includes(`${path.sep}lab`)});
	try {
		const ep = JSON.parse(fs.readFileSync(path.join(dst, 'episode.json'), 'utf8'));
		ep.id = tmp;
		fs.writeFileSync(path.join(dst, 'episode.json'), JSON.stringify(ep, null, 2));
		check('no saved plan before planning', loadShotPlan(tmp) === null && loadVisualPacing(tmp) === null);
		const saved = planEpisode(tmp, {profile: 'documentary'});
		check('planShots writes lab/shotplan.json', fs.existsSync(labPaths(tmp).shotPlan) && loadShotPlan(tmp)?.profile === 'documentary' && saved.shots.length === loadShotPlan(tmp)?.shots.length);
		const notWritten = planEpisode(tmp, {profile: 'high-energy', write: false});
		check('write: false leaves the saved plan alone', notWritten.profile === 'high-energy' && loadShotPlan(tmp)?.profile === 'documentary');
		const pr = await analyzeEpisode(tmp);
		check('analyzeVisualPacing writes lab/visual-pacing.json (plan basis)', pr.basis === 'plan' && loadVisualPacing(tmp)?.basis === 'plan');
	} finally {
		fs.rmSync(dst, {recursive: true, force: true});
	}
}
