/**
 * Retention-engine steps of the one-command produce workflow (pipeline/produce.ts):
 *   story     (after documents)  — estimated retention analysis + shot plan, before narration
 *   retention (after subtitles)  — retention analysis on real narration timings + episode features
 *   package   (after thumbnail)  — titles, cover frames, loop analysis and the publish kit
 *
 * Steps never block production on editorial findings (the factual gate stays in
 * validate). A feature that is still a stub ("not implemented yet") is reported
 * as a warning and skipped, so produce keeps working while features are built.
 */
import {PipelineError, log} from '../log';
import {rel} from '../paths';
import {analyzeEpisode} from './retention';
import {planShots} from './shots';
import {extractFeatures} from './features';
import {preparePackaging, preparePublish} from './packaging';

/** True for the PipelineError a stub feature throws ("not implemented yet: …"). */
export const isNotImplemented = (e: unknown): e is PipelineError => e instanceof PipelineError && e.message.startsWith('not implemented');

/** Run one feature call; a stub only warns, any other error propagates. */
const feature = async <T>(fn: () => Promise<T> | T): Promise<T | undefined> => {
	try {
		return await fn();
	} catch (e) {
		if (!isNotImplemented(e)) throw e;
		log.warn(`${e.message} — skipped`);
		return undefined;
	}
};

const fmt = (n: number) => String(Math.round(n));

const reportRetention = (r: ReturnType<typeof analyzeEpisode>) => {
	const s = r.scores;
	log.info(
		`Retention ${fmt(s.overall)} (${r.basis}) · opening ${fmt(s.opening)} · momentum ${fmt(s.momentum)} · clarity ${fmt(s.clarity)} · curiosity ${fmt(s.curiosity)} · payoff ${fmt(s.payoff)} · pacing ${fmt(s.pacing)}`,
	);
	log.info(`Hook ${r.hook.seconds.toFixed(1)} s · ${r.duration.toFixed(1)} s total · recommended length ${r.length.recommended} s`);
	const critical = r.findings.filter((f) => f.severity === 'critical');
	for (const f of critical) log.warn(`[${f.rule}] ${f.message}${f.sceneId ? ` (${f.sceneId})` : ''}`);
	const major = r.findings.filter((f) => f.severity === 'major').length;
	if (major) log.info(`${major} major recommendation(s) — run: npm run it -- analyze ${r.episodeId}`);
};

/** Pre-narration: estimated retention analysis and shot plan. Logs headline scores and critical findings; never throws on findings. */
export async function storyStep(id: string): Promise<void> {
	const report = await feature(() => analyzeEpisode(id, {basis: 'estimate'}));
	if (report) reportRetention(report);
	const plan = await feature(() => planShots(id));
	if (plan) {
		log.info(`Shot plan: ${plan.shots.length} shots · ${plan.variety.changesPer10s.toFixed(1)} changes/10 s · ${plan.variety.distinctTechniques} techniques`);
		for (const f of plan.findings.filter((x) => x.severity === 'critical')) log.warn(`[${f.rule}] ${f.message}`);
	}
}

/** Post-narration: retention analysis on actual narration timings, then episode features. */
export async function retentionStep(id: string): Promise<void> {
	const report = await feature(() => analyzeEpisode(id));
	if (report) reportRetention(report);
	const features = await feature(() => extractFeatures(id));
	if (features) log.info(`Features captured (${features.sceneCount} scenes${features.durationSeconds ? `, ${features.durationSeconds.toFixed(1)} s` : ''})`);
}

/** After thumbnails: packaging options with cover frames, then the publish kit. */
export async function packageStep(id: string): Promise<void> {
	const pkg = await feature(() => preparePackaging(id, {covers: true, thumbnails: false}));
	if (pkg) log.info(`Packaging: ${pkg.titles.length} titles · ${pkg.covers.length} covers${pkg.loop ? ` · loop ${fmt(pkg.loop.score)}` : ''}`);
	const pub = await feature(() => preparePublish(id));
	if (pub) log.info(`Publish kit: ${pub.files.length} file(s) in ${rel(pub.dir)}`);
}
