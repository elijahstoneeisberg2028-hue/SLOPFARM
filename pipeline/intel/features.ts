/**
 * FEATURE: Episode production features — the decisions (hook strategy, length, pacing, captions …) captured per episode
 * so analytics can relate performance to them.
 * Owner: analytics/experiments/insights workstream. Artefact: episodes/<id>/lab/features.json (EpisodeFeatures).
 *
 * Every feature is read from what the episode actually contains (episode.json + lab reports);
 * a feature whose source artefact is missing stays absent — nothing is guessed.
 */
import fs from 'node:fs';
import path from 'node:path';
import type {z} from 'zod';
import {EpisodeFeatures, HookSet, Packaging, RetentionReport, VisualPacingReport, type DurationFormat} from '../../intel/schema';
import {FORMATS} from '../../intel/profiles';
import {countWords, stripMarkup} from '../../intel/text';
import {loadEpisode} from '../episodes';
import {PipelineError} from '../log';
import {EPISODES} from '../paths';
import {labPaths} from './paths';
import {listStories, scoreStory} from './radar';
import {readModel, writeModel} from './store';

/** Read a lab artefact; null when missing or invalid (features are best-effort per source). */
function tryRead<T>(file: string, schema: z.ZodType<T, any, any>, model: string): T | null {
	if (!fs.existsSync(file)) return null;
	try {
		return readModel(file, schema, {model});
	} catch (e) {
		if (e instanceof PipelineError) return null;
		throw e;
	}
}

/** Duration bucket for a length in seconds; undefined outside 25–60 s. */
export function durationFormatOf(seconds: number | undefined): DurationFormat | undefined {
	if (seconds == null || !Number.isFinite(seconds)) return undefined;
	const s = Math.round(seconds * 10) / 10;
	for (const [k, f] of Object.entries(FORMATS) as Array<[DurationFormat, (typeof FORMATS)[DurationFormat]]>) if (s >= f.min && s < f.max + (k === '55-60' ? 0.5 : 0)) return k;
	return undefined;
}

/** Story Radar link (story id, category, opportunity score). Empty when no story points at the episode or radar is unavailable. */
export function storyFor(episodeId: string): {storyId?: string; category?: EpisodeFeatures['category']; opportunityScore?: number} {
	let story;
	try {
		story = listStories().find((s) => s.episodeId === episodeId);
	} catch {
		return {};
	}
	if (!story) return {};
	let score: number | undefined;
	try {
		score = scoreStory(story).overall;
	} catch {
		score = undefined;
	}
	return {storyId: story.id, category: story.category, opportunityScore: score};
}

/** Extract the episode's features. Writes lab/features.json unless `write: false`. */
export function extractFeatures(id: string, opts?: {write?: boolean}): EpisodeFeatures {
	const ep = loadEpisode(id);
	const lab = labPaths(id);
	const hooks = tryRead(lab.hooks, HookSet, 'HookSet');
	const retention = tryRead(lab.retention, RetentionReport, 'RetentionReport');
	const visual = tryRead(lab.visualPacing, VisualPacingReport, 'VisualPacingReport');
	const packaging = tryRead(lab.packaging, Packaging, 'Packaging');

	const selectedHook = hooks?.selection ? hooks.hooks.find((h) => h.id === hooks.selection!.id) : undefined;
	const hookText = selectedHook?.text ?? retention?.hook.text;
	const duration = retention?.duration ?? visual?.duration;
	const visualTypes: Record<string, number> = {};
	for (const s of ep.scenes) {
		const t = (s as {visual?: {type?: string}}).visual?.type;
		if (t) visualTypes[t] = (visualTypes[t] ?? 0) + 1;
	}
	const pacing = (ep as unknown as {pacing?: {profile?: string}}).pacing;
	const voice = ep.voice as {engine?: string; speed?: number};
	const captions = ep.captions as {enabled?: boolean; style?: string};
	const titleSel = packaging?.selection.title?.id;
	const title = titleSel ? packaging!.titles.find((t) => t.id === titleSel) : undefined;
	const loop = packaging?.loop;
	const story = storyFor(id);

	const f: Record<string, unknown> = {
		episodeId: id,
		extractedAt: new Date().toISOString(),
		title: title?.text ?? ep.meta.title,
		category: story.category,
		hookStrategy: selectedHook?.strategy ?? retention?.hook.strategy ?? undefined,
		hookText: hookText ? stripMarkup(hookText) : undefined,
		hookWords: hookText ? countWords(stripMarkup(hookText)) : undefined,
		hookSeconds: retention?.hook.seconds,
		structure: retention?.structure.template ?? undefined,
		durationSeconds: duration,
		durationFormat: durationFormatOf(duration),
		words: retention?.words,
		wps: retention?.wps,
		sceneCount: ep.scenes.length,
		avgSceneSeconds: visual?.metrics.avgSceneSeconds,
		visualChangesPer10s: visual?.metrics.meaningfulChangesPer10s,
		visualTypes,
		subtitleStyle: captions?.enabled === false ? 'none' : captions?.style,
		pacingProfile: pacing?.profile ?? retention?.profile ?? visual?.profile,
		titleStrategy: title?.strategy,
		loopStrategy: loop ? (loop.natural && loop.strategies[0] ? loop.strategies[0].kind : 'none') : undefined,
		narrationEngine: voice?.engine,
		narrationSpeed: voice?.speed,
		retentionScore: retention?.scores.overall,
		opportunityScore: story.opportunityScore,
		storyId: story.storyId,
	};
	for (const k of Object.keys(f)) if (f[k] === undefined) delete f[k];
	const parsed = EpisodeFeatures.parse(f);
	return opts?.write === false ? parsed : writeModel(lab.features, EpisodeFeatures, parsed);
}

/** Saved features of one episode, or null. */
export function loadFeatures(id: string): EpisodeFeatures | null {
	const file = labPaths(id).features;
	return fs.existsSync(file) ? readModel(file, EpisodeFeatures, {model: 'EpisodeFeatures'}) : null;
}

/** Saved features of every episode that has them (invalid files are skipped). */
export function allFeatures(): EpisodeFeatures[] {
	if (!fs.existsSync(EPISODES)) return [];
	const out: EpisodeFeatures[] = [];
	for (const d of fs.readdirSync(EPISODES, {withFileTypes: true}).filter((x) => x.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
		if (!fs.existsSync(path.join(EPISODES, d.name, 'lab', 'features.json'))) continue;
		try {
			const f = loadFeatures(d.name);
			if (f) out.push(f);
		} catch (e) {
			if (!(e instanceof PipelineError)) throw e;
		}
	}
	return out;
}

/** Saved features, else freshly extracted (not written); null when the episode cannot be loaded. */
export function featuresFor(id: string): EpisodeFeatures | null {
	try {
		return loadFeatures(id) ?? extractFeatures(id, {write: false});
	} catch (e) {
		if (e instanceof PipelineError) return null;
		throw e;
	}
}
