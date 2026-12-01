/**
 * FEATURE: Retention analysis — hook, structure, curiosity loops, density, length and pacing scores.
 * Owner: hooks/structure/retention workstream. Artefacts: episodes/<id>/lab/retention.json (RetentionReport),
 * episodes/<id>/lab/structure.json (structure plan).
 */
import fs from 'node:fs';
import {RetentionReport, type DurationFormat, type RoleSpan, type StructureId} from '../../intel/schema';
import {analyzeRetention} from '../../intel/retention';
import {beatSheet, classifyStructure, detectRoles, recommendStructure, type BeatSheet} from '../../intel/structure';
import {adviseLength} from '../../intel/length';
import {nowIso} from '../../intel/text';
import {labPaths} from './paths';
import {readModel, writeFileAtomic, writeModel} from './store';
import {loadStoryContext} from './load';
import {loadHookSet} from './hooks';

/**
 * Analyse the episode script. basis 'auto' uses narration timings when the
 * narration is current, otherwise a words-per-second estimate; 'estimate' forces the estimate.
 * Writes lab/retention.json unless `write: false`.
 */
export function analyzeEpisode(id: string, opts?: {basis?: 'auto' | 'estimate'; profile?: string; write?: boolean}): RetentionReport {
	const ctx = loadStoryContext(id, {profile: opts?.profile || null, preferNarration: opts?.basis !== 'estimate'});
	let hookStrategy = null;
	try {
		const set = loadHookSet(id);
		hookStrategy = set.selection ? (set.hooks.find((h) => h.id === set.selection!.id)?.strategy ?? null) : null;
	} catch {
		hookStrategy = null;
	}
	const report = analyzeRetention(ctx, {hookStrategy});
	return opts?.write === false ? RetentionReport.parse(report) : writeModel(labPaths(id).retention, RetentionReport, report);
}

/** The last saved retention report, or null. */
export function loadRetentionReport(id: string): RetentionReport | null {
	const file = labPaths(id).retention;
	return fs.existsSync(file) ? readModel(file, RetentionReport, {model: 'RetentionReport'}) : null;
}

/** Structure plan of an episode (lab/structure.json). */
export interface StructurePlan {
	episodeId: string;
	generatedAt: string;
	basis: 'narration' | 'estimate';
	duration: number;
	recommendation: ReturnType<typeof recommendStructure>;
	classification: ReturnType<typeof classifyStructure>;
	roles: RoleSpan[];
	beatSheet: BeatSheet;
	length: ReturnType<typeof adviseLength>;
}

/**
 * Recommended structure, the current script's classification and roles, a
 * beat sheet (for `structure` or the recommendation, at `format` or the
 * length advice's format) and the length advice. Writes lab/structure.json
 * unless `write: false`.
 */
export function structurePlan(id: string, opts?: {structure?: StructureId; format?: DurationFormat; write?: boolean}): StructurePlan {
	const ctx = loadStoryContext(id);
	const recommendation = recommendStructure(ctx);
	const length = adviseLength(ctx);
	const plan: StructurePlan = {
		episodeId: id,
		generatedAt: nowIso(),
		basis: ctx.basis,
		duration: ctx.duration,
		recommendation,
		classification: classifyStructure(ctx),
		roles: detectRoles(ctx),
		beatSheet: beatSheet(ctx, opts?.structure ?? recommendation.structure, opts?.format ?? length.recommended),
		length,
	};
	if (opts?.write !== false) writeFileAtomic(labPaths(id).structure, JSON.stringify(plan, null, 2) + '\n');
	return plan;
}
