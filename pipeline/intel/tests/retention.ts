/**
 * Retention suite — retention report, structure, curiosity loops and length advice (barings-leeson).
 * Run: npx tsx pipeline/intel/tests/run.ts retention
 */
import type {Check} from './types';
import {RetentionReport} from '../../../intel/schema';
import {buildContext} from '../../../intel/context';
import {analyzeRetention, RETENTION_WEIGHTS} from '../../../intel/retention';
import {STRUCTURES, beatSheet, classifyStructure, detectRoles, recommendStructure} from '../../../intel/structure';
import {timedSentences, trackCuriosity} from '../../../intel/curiosity';
import {adviseLength} from '../../../intel/length';
import {FORMATS} from '../../../intel/profiles';
import {loadEpisode, loadResearch} from '../../episodes';
import {loadStoryContext} from '../load';
import {analyzeEpisode, structurePlan} from '../retention';

const FIXTURE = 'barings-leeson';

export const run = async (check: Check): Promise<void> => {
	// ---- narration basis
	const ctx = loadStoryContext(FIXTURE);
	const r = analyzeRetention(ctx);
	check('retention: report validates against RetentionReport', RetentionReport.safeParse(r).success);
	check('retention: fixture analysed on narration timings', r.basis === 'narration', r.basis);
	const timelineSeconds = ctx.timeline.totalFrames / ctx.timeline.fps;
	check('retention: duration within 0.2 s of the timeline', Math.abs(r.duration - timelineSeconds) <= 0.2, `${r.duration} vs ${timelineSeconds}`);
	check('retention: duration matches the 59.9 s render', Math.abs(r.duration - 59.9) <= 0.2, String(r.duration));
	check('retention: hook.date-first finding present', r.findings.some((f) => f.rule === 'hook.date-first'));
	check('retention: hook.slow — the hook ends after the 3 s window', r.findings.some((f) => f.rule === 'hook.slow') && r.hook.seconds > 3);
	const mono = r.sentences.every((s, i) => s.end >= s.start && (i === 0 || s.start >= r.sentences[i - 1].start));
	check('retention: sentence timings are monotonic', mono);
	check('retention: one metric per narrated sentence', r.sentences.length === timedSentences(ctx).length && r.sentences.length >= 12, String(r.sentences.length));
	const scores = Object.entries(r.scores);
	check('retention: every score within 0–100', scores.length === 7 && scores.every(([, v]) => v >= 0 && v <= 100 && Number.isInteger(v)), JSON.stringify(r.scores));
	const W = RETENTION_WEIGHTS;
	const expected = Math.round(W.opening * r.scores.opening + W.momentum * r.scores.momentum + W.clarity * r.scores.clarity + W.curiosity * r.scores.curiosity + W.payoff * r.scores.payoff + W.pacing * r.scores.pacing);
	check('retention: overall is the documented weighted mean', Math.abs(r.scores.overall - expected) <= 1, `${r.scores.overall} vs ${expected}`);
	check('retention: findings carry rule ids, story/retention categories and valid severities', r.findings.every((f) => /^[a-z]+(\.[a-z-]+)?$/.test(f.rule) && ['story', 'retention'].includes(f.category) && ['critical', 'major', 'minor', 'info'].includes(f.severity)));
	check('retention: passive sentences flagged (e.g. "were buried")', r.findings.some((f) => f.rule === 'sentence.passive'));
	check('retention: density windows of 5 s cover the timeline', r.density.length === Math.ceil(r.duration / 5) && r.density[0].t0 === 0 && Math.abs(r.density[r.density.length - 1].t1 - r.duration) < 0.01);
	check('retention: words and speech rate measured', r.words > 100 && r.wps > 2 && r.wps < 3.5, `${r.words} words, ${r.wps} w/s`);
	check('retention: hook block describes the first visual', r.hook.firstVisual.startsWith('title') && r.hook.text.startsWith('In 1995'));
	check('retention: analysis is deterministic', JSON.stringify({...analyzeRetention(ctx), generatedAt: ''}) === JSON.stringify({...r, generatedAt: ''}));
	check('retention: hookStrategy option is reported', analyzeRetention(ctx, {hookStrategy: 'consequence'}).hook.strategy === 'consequence');

	// ---- structure
	const roles = detectRoles(ctx);
	const roleOf = (id: string) => roles.find((x) => x.sceneId === id)?.role;
	check('retention: legacy beats mapped (cold_open→hook, operation→escalation, reveal→turn, consequences→consequence, final_line→payoff, end_card→endcard)', roleOf('cold-open') === 'hook' && roleOf('two-jobs') === 'escalation' && roleOf('flight') === 'turn' && roleOf('verdict') === 'consequence' && roleOf('final-line') === 'payoff' && roleOf('end-card') === 'endcard');
	check('retention: legacy roles are not marked inferred', roles.filter((x) => x.sceneId !== 'end-card').every((x) => !x.inferred));
	const cls = classifyStructure(ctx);
	check('retention: script classified as investigation', cls.template === 'investigation' && cls.notes.length > 0, JSON.stringify(cls));
	const rec = recommendStructure(ctx);
	check('retention: deadline material recommends countdown with alternatives', rec.structure === 'countdown' && rec.alternatives.some((a) => a.structure === 'two-truths') && rec.alternatives.every((a) => a.structure !== 'countdown'));
	check('retention: STRUCTURES define six templates with timing windows', Object.keys(STRUCTURES).length === 6 && Object.values(STRUCTURES).every((s) => s.roles.length >= 6 && s.timing.hook && s.timing.payoff?.[1] === 1));
	const bs = beatSheet(ctx, 'investigation', '45-55');
	check('retention: beat sheet targets the format midpoint with ordered windows', bs.targetSeconds === 50 && bs.beats.every((b, i) => b.end > b.start && (i === 0 || b.start >= bs.beats[i - 1].start - 1e-9)) && Math.abs(bs.beats[bs.beats.length - 1].end - 50) < 0.11);
	const assigned = bs.beats.flatMap((b) => b.claims.map((c) => c.id));
	check('retention: beat sheet assigns only usable claims and lists cuts', assigned.length > 0 && !assigned.includes('C08') && bs.cut.length > 0 && bs.sceneOrder.length === ctx.scenes.length);
	const cd = beatSheet(ctx, 'countdown', '55-60');
	check('retention: countdown beat sheet keeps the deadline claims (C18, C20)', cd.beats.find((b) => b.role === 'turn')!.claims.some((c) => c.id === 'C18') && cd.beats.find((b) => b.role === 'turn')!.claims.some((c) => c.id === 'C20'));
	const imr = beatSheet(ctx, 'in-medias-res', '55-60');
	check('retention: in-medias-res opens on the climax scene', imr.sceneOrder[0] === 'flight', imr.sceneOrder.join(','));

	// ---- curiosity
	const loops = trackCuriosity(ctx);
	check('retention: at least one curiosity loop detected and resolved', loops.length >= 1 && loops.some((l) => l.resolved), JSON.stringify(loops.map((l) => [l.kind, !!l.resolved])));
	check('retention: "It never came." opens a withheld-outcome loop', loops.some((l) => l.kind === 'withheld-outcome' && l.opened.text === 'It never came.' && !!l.resolved));
	check('retention: a loop opens in the first 8 s (no curiosity.none)', loops.some((l) => l.opened.t < 8) && !r.findings.some((f) => f.rule === 'curiosity.none'));
	check('retention: resolutions come after the opening', loops.every((l) => !l.resolved || l.resolved.t > l.opened.t));

	// ---- length
	const len = adviseLength(ctx);
	check('retention: length advice returns a known format', len.recommended in FORMATS && len.recommendedSeconds[0] === FORMATS[len.recommended].min && len.essentialBeats >= 1 && len.rationale.length >= 2);
	check('retention: length advice compares actual vs estimated', len.actualSeconds !== null && Math.abs(len.actualSeconds - 59.9) < 0.2 && len.estimatedSeconds > 40);

	// ---- estimate basis
	const est = loadStoryContext(FIXTURE, {preferNarration: false});
	check('retention: estimate basis builds with manifest null', est.basis === 'estimate');
	const re = analyzeRetention(est);
	check('retention: estimate-basis report is valid with scores in range', re.basis === 'estimate' && RetentionReport.safeParse(re).success && Object.values(re.scores).every((v) => v >= 0 && v <= 100));
	check('retention: estimate length advice has no actual seconds', adviseLength(est).actualSeconds === null);
	const viaPipeline = analyzeEpisode(FIXTURE, {basis: 'estimate', write: false});
	check('retention: analyzeEpisode(basis estimate) forces the estimate', viaPipeline.basis === 'estimate');
	const plan = structurePlan(FIXTURE, {structure: 'mystery', format: '35-45', write: false});
	check('retention: structurePlan honours structure/format overrides', plan.beatSheet.structure === 'mystery' && plan.beatSheet.format === '35-45' && plan.recommendation.structure === 'countdown');

	// ---- synthetic episodes
	const episode = loadEpisode(FIXTURE);
	const research = loadResearch(FIXTURE);
	const clone = structuredClone(episode);
	const last = clone.scenes.find((s) => s.id === 'final-line')!;
	last.narration = 'Follow for more.';
	const cta = analyzeRetention(buildContext({episode: clone, research}));
	check('retention: synthetic ending "Follow for more." → ending.cta', cta.findings.some((f) => f.rule === 'ending.cta' && f.severity === 'major'));
	check('retention: CTA ending lowers the payoff score', cta.scores.payoff < r.scores.payoff, `${cta.scores.payoff} vs ${r.scores.payoff}`);
	const flat = structuredClone(episode);
	flat.scenes[0].narration = 'Barings was a bank in London.';
	flat.scenes[0].claims = ['C01'];
	const none = analyzeRetention(buildContext({episode: flat, research}));
	check('retention: a flat opening with no open question → curiosity.none', none.findings.some((f) => f.rule === 'curiosity.none'));
	const back = structuredClone(episode);
	back.scenes.find((s) => s.id === 'losses-grow')!.narration = 'In 1993, the hidden hole was £20 million.';
	const chrono = analyzeRetention(buildContext({episode: back, research}));
	check('retention: a jump back to 1993 after 1994 → chronology', chrono.findings.some((f) => f.rule === 'chronology'));
	const generic = structuredClone(episode);
	generic.scenes[0].narration = "Today we're going to talk about Barings.";
	const gen = analyzeRetention(buildContext({episode: generic, research}));
	check('retention: generic intro → hook.banned-opener', gen.findings.some((f) => f.rule === 'hook.banned-opener' && f.severity === 'critical') && gen.scores.opening < r.scores.opening);
};
