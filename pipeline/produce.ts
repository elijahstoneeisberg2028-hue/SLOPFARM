/**
 * The full episode workflow, one step after another:
 * validate → documents → story → narrate → subtitles → retention → render → thumbnail → package → QC.
 *
 * story / retention / package are the retention-engine steps (pipeline/intel/steps.ts).
 * A step whose feature is still a stub ("not implemented yet") logs a warning and
 * the run continues; any other error fails the run.
 */
import type {Episode} from '../src/schema/episode';
import {loadEpisode, loadResearch} from './episodes';
import {validateEpisode} from './validate';
import {writeReports} from './reports';
import {narrate} from './narrate';
import {buildSubtitles} from './subtitles';
import {renderEpisode, renderThumbnails, type RenderProgress} from './render';
import {runQc, type QcReport} from './qc';
import {PipelineError, log} from './log';
import {isNotImplemented, packageStep, retentionStep, storyStep} from './intel/steps';

export const STEPS = ['validate', 'documents', 'story', 'narrate', 'subtitles', 'retention', 'render', 'thumbnail', 'package', 'qc'] as const;
export type Step = (typeof STEPS)[number];

/** Steps a preview run never performs. */
export const PREVIEW_SKIPS: readonly Step[] = ['package', 'qc'];

export interface ProduceEvents {
	onStep?: (step: Step, state: 'start' | 'done' | 'skip', detail?: string) => void;
	onRenderProgress?: (p: RenderProgress) => void;
	onNarrationProgress?: (p: {scene: string; index: number; total: number}) => void;
}

export const produce = async (id: string, opts: {preview?: boolean; skip?: Step[]; force?: boolean} & ProduceEvents = {}): Promise<{episode: Episode; qc?: QcReport}> => {
	const t0 = Date.now();
	const skip = new Set(opts.skip ?? []);
	const step = async <T>(name: Step, fn: () => Promise<T> | T): Promise<T | undefined> => {
		if (skip.has(name)) {
			opts.onStep?.(name, 'skip');
			return undefined;
		}
		log.step(`${STEPS.indexOf(name) + 1}/${STEPS.length} ${name}`);
		opts.onStep?.(name, 'start');
		try {
			const r = await fn();
			opts.onStep?.(name, 'done');
			return r;
		} catch (e) {
			if (!isNotImplemented(e)) throw e;
			log.warn(`${name}: ${e.message} — continuing`);
			opts.onStep?.(name, 'skip', e.message);
			return undefined;
		}
	};

	await step('validate', () => {
		const v = validateEpisode(id);
		for (const i of v.info) log.info(i);
		for (const w of v.warnings) log.warn(w);
		if (!v.ok) throw new PipelineError(`Validation failed for "${id}"`, v.errors);
		log.ok('Episode is valid');
	});
	const ep = loadEpisode(id);
	await step('documents', () => writeReports(ep, loadResearch(id, ep.research.file)));
	await step('story', () => storyStep(id));
	const manifest = await step('narrate', () => narrate(ep, {force: opts.force, onProgress: opts.onNarrationProgress}));
	await step('subtitles', () => {
		if (!manifest) throw new PipelineError('Subtitles need narration.');
		buildSubtitles(ep, manifest);
	});
	if (!skip.has('documents')) writeReports(ep, loadResearch(id, ep.research.file)); // refresh timings in script.md
	await step('retention', () => retentionStep(id));
	await step('render', () => renderEpisode(ep, {preview: opts.preview, onProgress: opts.onRenderProgress}));
	await step('thumbnail', () => renderThumbnails(ep));
	if (!opts.preview) await step('package', () => packageStep(id));
	const qc = opts.preview ? undefined : await step('qc', () => runQc(ep));
	log.ok(`Finished "${ep.meta.title}" in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
	return {episode: ep, qc};
};
