/**
 * FEATURE: Experiments — hypotheses with control/treatment episode groups and honest statistics.
 * Owner: analytics/experiments/insights workstream. Data: workspace/experiments/<id>.json.
 * The statistics live in intel/experiments.ts (pure); this module persists and joins data.
 */
import fs from 'node:fs';
import {Experiment, type ExperimentResult} from '../../intel/schema';
import {canTransition, evaluate, type ArmData} from '../../intel/experiments';
import {slugify} from '../../intel/text';
import {PipelineError} from '../log';
import {featuresFor} from './features';
import {episodeMetrics} from './insights';
import {workspacePaths} from './paths';
import {listModels, readModel, writeModel} from './store';

/** Every valid experiment. */
export function listExperiments(): Experiment[] {
	return listModels(workspacePaths.experiments, Experiment, {model: 'Experiment'}).items;
}

/** One experiment. Throws when missing or invalid. */
export function getExperiment(id: string): Experiment {
	return readModel(workspacePaths.experiment(id), Experiment, {model: 'Experiment'});
}

/** Validate and create/replace an experiment (stamps createdAt on create and updatedAt always). */
export function saveExperiment(e: unknown): Experiment {
	if (!e || typeof e !== 'object') throw new PipelineError('Experiment must be an object.');
	const raw = e as Record<string, unknown>;
	if (typeof raw.id !== 'string') throw new PipelineError('Experiment needs an id.');
	const file = workspacePaths.experiment(raw.id);
	const prev = fs.existsSync(file) ? getExperiment(raw.id) : null;
	const now = new Date().toISOString();
	const next = {...raw, createdAt: prev?.createdAt ?? (typeof raw.createdAt === 'string' ? raw.createdAt : now), updatedAt: now};
	const parsed = Experiment.safeParse(next);
	if (!parsed.success) throw new PipelineError('Invalid experiment', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
	const x = parsed.data;
	const overlap = x.control.episodeIds.filter((id) => x.treatment.episodeIds.includes(id));
	if (overlap.length) throw new PipelineError(`An episode cannot be in both arms: ${overlap.join(', ')}.`);
	if (prev && !canTransition(prev.status, x.status)) throw new PipelineError(`Status cannot change from "${prev.status}" to "${x.status}".`);
	if (x.status === 'concluded' && !x.decision) throw new PipelineError('A concluded experiment needs a decision (adopt, reject, inconclusive or extend).');
	return writeModel(file, Experiment, x);
}

/** Create an experiment; the id is derived from the title when absent (made unique). */
export function createExperiment(input: Record<string, unknown>): Experiment {
	const title = String(input.title ?? '').trim();
	if (!title) throw new PipelineError('An experiment needs a title.');
	let id = typeof input.id === 'string' && input.id ? input.id : slugify(title, 40) || 'experiment';
	if (fs.existsSync(workspacePaths.experiment(id))) {
		let i = 2;
		while (fs.existsSync(workspacePaths.experiment(`${id}-${i}`))) i++;
		id = `${id}-${i}`;
	}
	return saveExperiment({status: 'planned', ...input, id, title});
}

/** Merge a patch (arms merge one level deep) and save, enforcing status transitions. */
export function updateExperiment(id: string, patch: Record<string, unknown>): Experiment {
	const cur = getExperiment(id);
	const next: Record<string, unknown> = {...cur};
	for (const [k, v] of Object.entries(patch)) {
		if (v === undefined || k === 'id' || k === 'createdAt' || k === 'version') continue;
		next[k] = (k === 'control' || k === 'treatment') && v && typeof v === 'object' ? {...(cur[k] as object), ...(v as object)} : v;
	}
	return saveExperiment(next);
}

/** Conclude with a decision. */
export function concludeExperiment(id: string, c: {decision: Experiment['decision']; interpretation?: string; nextAction?: string}): Experiment {
	return updateExperiment(id, {status: 'concluded', decision: c.decision, interpretation: c.interpretation, nextAction: c.nextAction});
}

/** Compare control vs treatment on every metric of the experiment. */
export function evaluateExperiment(id: string): ExperimentResult[] {
	const exp = getExperiment(id);
	const metrics = episodeMetrics();
	const data = new Map<string, ArmData>();
	for (const eid of [...exp.control.episodeIds, ...exp.treatment.episodeIds]) {
		data.set(eid, {episodeId: eid, metrics: metrics.get(eid) ?? {}, features: featuresFor(eid)});
	}
	return evaluate(exp, data);
}
