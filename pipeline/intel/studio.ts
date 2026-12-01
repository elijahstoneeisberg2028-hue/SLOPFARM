/**
 * FEATURE: Studio home — one overview of every episode's stage, next action and scores, plus story/analytics/experiment counts.
 * Owner: analytics/experiments/insights workstream (Studio home + Settings).
 *
 * Stages, in order: research → story → script → narration → render → qc → packaging → published.
 * An episode's stage is the first step whose artefact is missing (or, for QC, failing);
 * "published" means a video record is linked to the episode.
 */
import fs from 'node:fs';
import path from 'node:path';
import {HookSet, Packaging, RetentionReport} from '../../intel/schema';
import {listEpisodes} from '../episodes';
import {EPISODES, episodePaths, readJson} from '../paths';
import {listVideos} from './analytics';
import {listExperiments} from './experiments';
import {labPaths} from './paths';
import {listStories} from './radar';
import {readModel} from './store';

export const STAGES = ['research', 'story', 'script', 'narration', 'render', 'qc', 'packaging', 'published'] as const;
export type Stage = (typeof STAGES)[number];

const safe = <T>(fn: () => T, fallback: T): T => {
	try {
		return fn();
	} catch {
		return fallback;
	}
};

/** Stage and next action of one episode from the artefacts on disk. */
export function episodeStage(id: string, linkedVideos: Set<string> = new Set()): {stage: Stage; next: string; retentionScore: number | null; qc: boolean | null; done: Record<Stage, boolean>} {
	const p = episodePaths(id);
	const lab = labPaths(id);
	const ep = safe(() => readJson<{research?: {file?: string}}>(p.episode), {} as {research?: {file?: string}});
	const researchFile = path.join(EPISODES, id, ep.research?.file ?? 'research.json');
	const research = safe(() => readJson<{claims?: Array<{status?: string}>}>(researchFile), null);
	const verified = research?.claims?.filter((c) => c.status === 'verified').length ?? 0;
	const hooks = safe(() => (fs.existsSync(lab.hooks) ? readModel(lab.hooks, HookSet, {model: 'HookSet'}) : null), null);
	const retention = safe(() => (fs.existsSync(lab.retention) ? readModel(lab.retention, RetentionReport, {model: 'RetentionReport'}) : null), null);
	const packaging = safe(() => (fs.existsSync(lab.packaging) ? readModel(lab.packaging, Packaging, {model: 'Packaging'}) : null), null);
	const qcRep = safe(() => (fs.existsSync(p.qcJson) ? readJson<{passed?: boolean; summary?: {fail?: number}}>(p.qcJson) : null), null);
	const qc = qcRep ? !!qcRep.passed : null;
	const done: Record<Stage, boolean> = {
		research: verified > 0,
		story: !!hooks || fs.existsSync(lab.structure),
		script: !!retention || fs.existsSync(lab.scriptIndex),
		narration: fs.existsSync(p.manifest),
		render: fs.existsSync(p.video),
		qc: qc === true,
		packaging: !!packaging?.selection.title,
		published: linkedVideos.has(id),
	};
	const NEXT: Record<Stage, string> = {
		research: research ? 'Verify research claims (none verified yet)' : 'Write research.json with verified, sourced claims',
		story: 'Story Lab: classify structure and generate hooks',
		script: 'Story Lab: run the retention analysis on the script',
		narration: 'Generate narration (it narrate)',
		render: 'Render the video (it render)',
		qc: qc === false ? `Fix QC failures (${qcRep?.summary?.fail ?? '?'}) and re-run QC` : 'Run QC (it qc)',
		packaging: 'Packaging: choose a title and cover',
		published: 'Publish, then import analytics and link the video',
	};
	const stage = STAGES.find((s) => !done[s]);
	return {
		stage: stage ?? 'published',
		next: stage ? NEXT[stage] : 'Import fresh analytics and review performance',
		retentionScore: retention?.scores.overall ?? null,
		qc,
		done,
	};
}

/** Production overview across the studio. */
export function studioStatus(): {
	episodes: Array<{id: string; title: string; stage: string; next: string; retentionScore: number | null; qc: boolean | null}>;
	stories: {total: number; shortlisted: number; approved: number};
	analytics: {videos: number};
	experiments: {running: number};
} {
	const videos = safe(() => listVideos(), []);
	const linked = new Set(videos.map((v) => v.episodeId).filter((x): x is string => !!x));
	const episodes = listEpisodes().map((e) => {
		const s = episodeStage(e.id, linked);
		return {id: e.id, title: e.title, stage: s.stage, next: s.next, retentionScore: s.retentionScore, qc: s.qc};
	});
	const stories = safe(() => listStories(), []);
	return {
		episodes,
		stories: {total: stories.length, shortlisted: stories.filter((s) => s.status === 'shortlisted').length, approved: stories.filter((s) => s.status === 'approved').length},
		analytics: {videos: videos.length},
		experiments: {running: safe(() => listExperiments(), []).filter((x) => x.status === 'running').length},
	};
}
