/**
 * The full episode workflow, one step after another:
 * validate → documents → narration → subtitles → render → thumbnails → QC.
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

export const STEPS = ['validate', 'documents', 'narrate', 'subtitles', 'render', 'thumbnail', 'qc'] as const;
export type Step = (typeof STEPS)[number];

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
		const r = await fn();
		opts.onStep?.(name, 'done');
		return r;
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
	const manifest = await step('narrate', () => narrate(ep, {force: opts.force, onProgress: opts.onNarrationProgress}));
	await step('subtitles', () => {
		if (!manifest) throw new PipelineError('Subtitles need narration.');
		buildSubtitles(ep, manifest);
	});
	if (!skip.has('documents')) writeReports(ep, loadResearch(id, ep.research.file)); // refresh timings in script.md
	await step('render', () => renderEpisode(ep, {preview: opts.preview, onProgress: opts.onRenderProgress}));
	await step('thumbnail', () => renderThumbnails(ep));
	const qc = opts.preview ? undefined : await step('qc', () => runQc(ep));
	log.ok(`Finished "${ep.meta.title}" in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
	return {episode: ep, qc};
};
