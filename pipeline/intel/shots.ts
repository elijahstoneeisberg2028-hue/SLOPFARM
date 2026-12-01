/**
 * FEATURE: Shot planner + visual pacing (planned timeline and rendered video).
 * Owner: shots/visual-pacing workstream. Artefacts: episodes/<id>/lab/{shotplan.json,visual-pacing.json}.
 */
import fs from 'node:fs';
import {ShotPlan, VisualPacingReport} from '../../intel/schema';
import {planShots as planShotsFor} from '../../intel/shots';
import {analyzeVisualPacing as analyzePacingFor} from '../../intel/pacing';
import {loadStoryContext} from './load';
import {labPaths} from './paths';
import {readModel, writeModel} from './store';
import {analyzeRenderedVideo, type RenderAnalysis} from './render-analysis';

/** Plan in-scene visual changes for the episode. Writes lab/shotplan.json unless `write: false`. */
export function planShots(id: string, opts?: {profile?: string; write?: boolean}): ShotPlan {
	const ctx = loadStoryContext(id, {profile: opts?.profile ?? null});
	const plan = planShotsFor(ctx);
	return opts?.write === false ? ShotPlan.parse(plan) : writeModel(labPaths(id).shotPlan, ShotPlan, plan);
}

/** The last saved shot plan, or null. */
export function loadShotPlan(id: string): ShotPlan | null {
	const file = labPaths(id).shotPlan;
	return fs.existsSync(file) ? readModel(file, ShotPlan, {model: 'ShotPlan'}) : null;
}

/** Last rendered-video analysis per episode (kept in memory for the dashboard's stage curve). */
const lastRender = new Map<string, RenderAnalysis>();

/** The most recent rendered-video analysis of this process, or null. */
export function lastRenderAnalysis(id: string): RenderAnalysis | null {
	return lastRender.get(id) ?? null;
}

/** Measure visual pacing from the plan (and the rendered video with `render: true`). Writes lab/visual-pacing.json unless `write: false`. */
export async function analyzeVisualPacing(id: string, opts?: {render?: boolean; profile?: string; write?: boolean}): Promise<VisualPacingReport> {
	const ctx = loadStoryContext(id, {profile: opts?.profile ?? null});
	let render: RenderAnalysis | undefined;
	if (opts?.render) {
		render = await analyzeRenderedVideo(id);
		lastRender.set(id, render);
	}
	const report = analyzePacingFor(ctx, render ? {events: render.events, staticSpans: render.staticSpans, duration: render.duration} : undefined);
	return opts?.write === false ? VisualPacingReport.parse(report) : writeModel(labPaths(id).visualPacing, VisualPacingReport, report);
}

/** The last saved visual-pacing report, or null. */
export function loadVisualPacing(id: string): VisualPacingReport | null {
	const file = labPaths(id).visualPacing;
	return fs.existsSync(file) ? readModel(file, VisualPacingReport, {model: 'VisualPacingReport'}) : null;
}
