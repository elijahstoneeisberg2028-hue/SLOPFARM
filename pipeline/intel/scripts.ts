/**
 * FEATURE: Script versions — snapshots, variants (compress/suspense/clarity/visual/drama), approval, apply, fact-diff.
 * Owner: script-versions workstream. Artefacts: episodes/<id>/lab/scripts/{index.json,<versionId>.json}.
 * Rules: approved versions are immutable; applying a version snapshots the current episode first.
 *
 * Version ids are "v001-<origin>", numbered sequentially per episode. Every
 * version carries metrics (words, estimated runtime, real runtime when the
 * narration manifest is current and the script is the episode's) and a
 * FactDiff against its parent (or against research when it has none). A
 * version whose fact check fails can never be applied.
 */
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {z} from 'zod';
import {ScriptIndex, ScriptVersion, type FactDiff, type Provenance, type ScriptOrigin, type ScriptScene, type StructureId} from '../../intel/schema';
import {ROOT, episodePaths} from '../paths';
import {PipelineError, log} from '../log';
import {loadEpisode, loadEpisodeRaw} from '../episodes';
import {validateEpisode} from '../validate';
import type {StoryContext} from '../../intel/context';
import {describeUnsupported, diffFacts} from '../../intel/factdiff';
import {
	clarityVariant,
	compressScript,
	dramaVariant,
	estimateRuntime,
	sameScenes,
	scriptFromEpisode,
	scriptWords,
	suspenseVariant,
	variantPrompt,
	visualVariant,
	type VariantMode,
} from '../../intel/compress';
import {nowIso} from '../../intel/text';
import {labPaths} from './paths';
import {readModel, readModelOr, writeFileAtomic, writeModel} from './store';
import {loadStoryContext} from './load';
import {briefMarkdown, generateStructured, writeBrief} from './ai';

/** The episode's script-version index (empty when no versions exist). */
export function listVersions(id: string): ScriptIndex {
	return readModelOr(labPaths(id).scriptIndex, ScriptIndex, () => ScriptIndex.parse({episodeId: id}), {model: 'ScriptIndex'});
}

/** One stored script version. Throws when it does not exist. */
export function getVersion(id: string, versionId: string): ScriptVersion {
	const file = labPaths(id).script(versionId);
	if (!fs.existsSync(file)) throw new PipelineError(`Script version "${versionId}" of "${id}" does not exist.`);
	return readModel(file, ScriptVersion, {model: 'ScriptVersion'});
}

/** Every stored version (index order). Unreadable entries are skipped. */
export function allVersions(id: string): ScriptVersion[] {
	const out: ScriptVersion[] = [];
	for (const v of listVersions(id).versions) {
		try {
			out.push(getVersion(id, v.id));
		} catch {
			/* listed but missing/invalid: skipped */
		}
	}
	return out;
}

/* ---------------------------------------------------------------- storage */

const indexEntry = (v: ScriptVersion): ScriptIndex['versions'][number] => ({
	id: v.id,
	label: v.label,
	origin: v.origin,
	status: v.status,
	createdAt: v.createdAt,
	parentId: v.parentId,
	...(v.metrics ? {estSeconds: v.metrics.estSeconds} : {}),
});

function writeIndex(id: string, fn: (ix: ScriptIndex) => ScriptIndex): ScriptIndex {
	return writeModel(labPaths(id).scriptIndex, ScriptIndex, fn(listVersions(id)));
}

/** Write a version file. Overwriting an approved version always throws (approved = immutable). */
function saveVersion(id: string, v: ScriptVersion): ScriptVersion {
	const file = labPaths(id).script(v.id);
	if (fs.existsSync(file)) {
		let existing: ScriptVersion | null = null;
		try {
			existing = readModel(file, ScriptVersion, {model: 'ScriptVersion'});
		} catch {
			existing = null;
		}
		if (existing?.status === 'approved') throw new PipelineError(`Script version "${v.id}" is approved and immutable — create a new draft instead.`);
	}
	const written = writeModel(file, ScriptVersion, v);
	writeIndex(id, (ix) => {
		const i = ix.versions.findIndex((x) => x.id === v.id);
		const versions = [...ix.versions];
		if (i >= 0) versions[i] = indexEntry(written);
		else versions.push(indexEntry(written));
		return {...ix, episodeId: id, versions};
	});
	return written;
}

function nextVersionId(id: string, origin: ScriptOrigin): string {
	const ix = listVersions(id);
	let max = 0;
	for (const v of ix.versions) {
		const m = /^v(\d+)-/.exec(v.id);
		if (m) max = Math.max(max, Number(m[1]));
	}
	const dir = labPaths(id).scriptsDir;
	if (fs.existsSync(dir)) {
		for (const f of fs.readdirSync(dir)) {
			const m = /^v(\d+)-.*\.json$/.exec(f);
			if (m) max = Math.max(max, Number(m[1]));
		}
	}
	return `v${String(max + 1).padStart(3, '0')}-${origin}`;
}

/* ---------------------------------------------------------------- scene archive */

/**
 * Raw episode.json scene objects seen by snapshots and applies, by scene id
 * (lab/scripts/archive/scenes.json). Applying a version that re-adds a scene an
 * earlier apply removed takes the scene's visual and settings from here.
 */
const archiveFile = (id: string) => path.join(labPaths(id).scriptsDir, 'archive', 'scenes.json');

function readArchive(id: string): Record<string, unknown> {
	try {
		const raw = JSON.parse(fs.readFileSync(archiveFile(id), 'utf8'));
		return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
	} catch {
		return {};
	}
}

function archiveScenes(id: string, rawScenes: unknown[]): void {
	const archive = readArchive(id);
	let changed = false;
	for (const s of rawScenes) {
		const sid = (s as {id?: unknown})?.id;
		if (typeof sid !== 'string') continue;
		if (JSON.stringify(archive[sid]) !== JSON.stringify(s)) {
			archive[sid] = s;
			changed = true;
		}
	}
	if (changed) writeFileAtomic(archiveFile(id), JSON.stringify(archive, null, 2) + '\n');
}

/* ---------------------------------------------------------------- metrics & checks */

/** Context for metrics/fact checks (never throws for missing research). */
function contextOf(id: string): StoryContext {
	return loadStoryContext(id);
}

function metricsOf(ctx: StoryContext, scenes: ScriptScene[]): NonNullable<ScriptVersion['metrics']> {
	const episodeScript = scriptFromEpisode(ctx.episode);
	const actual = ctx.basis === 'narration' && sameScenes(scenes, episodeScript) ? ctx.duration : undefined;
	return {words: scriptWords(scenes), estSeconds: estimateRuntime(ctx, scenes), ...(actual !== undefined ? {actualSeconds: actual} : {})};
}

function factCheckOf(ctx: StoryContext, parent: ScriptScene[] | null, scenes: ScriptScene[]): FactDiff {
	const diff = diffFacts(parent, scenes, ctx.claims, {known: ctx.knownNames});
	const known = new Set([...ctx.episode.scenes.map((s) => s.id), ...Object.keys(readArchive(ctx.episode.id))]);
	const unknown = scenes.filter((s) => !known.has(s.sceneId)).map((s) => s.sceneId);
	if (unknown.length) diff.notes.push(`Scene id(s) not in episode.json or its scene archive: ${unknown.join(', ')} — this version cannot be applied as is.`);
	if (!ctx.research) diff.notes.push('No research.json: nothing can be supported.');
	return diff;
}

const normaliseScenes = (scenes: unknown): ScriptScene[] => {
	const r = z.array(z.any()).min(1).safeParse(scenes);
	if (!r.success) throw new PipelineError('A script needs at least one scene.');
	const parsed = ScriptVersion.shape.scenes.safeParse(scenes);
	if (!parsed.success) throw new PipelineError('Invalid script scenes.', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
	return parsed.data;
};

/* ---------------------------------------------------------------- create / snapshot */

/** Store a new draft version (fact-checked against research and its parent). */
export function createVersion(
	id: string,
	input: {
		scenes: ScriptScene[];
		origin: ScriptOrigin;
		label: string;
		parentId?: string | null;
		createdBy?: Provenance;
		hookId?: string;
		structure?: StructureId;
		targetSeconds?: number;
		notes?: string;
		changes?: string[];
	},
): ScriptVersion {
	const scenes = normaliseScenes(input.scenes);
	const ids = scenes.map((s) => s.sceneId);
	const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
	if (dup.length) throw new PipelineError(`Duplicate scene id(s) in script: ${[...new Set(dup)].join(', ')}`);
	const ctx = contextOf(id);
	const parent = input.parentId ? getVersion(id, input.parentId) : null;
	// Fill roles/visual types from the episode when missing.
	const ref = new Map(scriptFromEpisode(ctx.episode).map((s) => [s.sceneId, s]));
	const filled = scenes.map((s) => ({...s, role: s.role ?? ref.get(s.sceneId)?.role, visualType: s.visualType ?? ref.get(s.sceneId)?.visualType}));
	const v: ScriptVersion = ScriptVersion.parse({
		id: nextVersionId(id, input.origin),
		episodeId: id,
		label: input.label || input.origin,
		createdAt: nowIso(),
		createdBy: input.createdBy ?? 'auto',
		origin: input.origin,
		parentId: parent?.id ?? null,
		status: 'draft',
		...(input.hookId ? {hookId: input.hookId} : {}),
		...(input.structure ? {structure: input.structure} : {}),
		...(input.targetSeconds ? {targetSeconds: input.targetSeconds} : {}),
		scenes: filled,
		...(input.notes ? {notes: input.notes} : {}),
		metrics: metricsOf(ctx, filled),
		factCheck: factCheckOf(ctx, parent?.scenes ?? null, filled),
		changes: input.changes ?? [],
	});
	return saveVersion(id, v);
}

/** The stored version whose scenes equal `scenes`, if any (newest first). */
export function findIdentical(id: string, scenes: ScriptScene[]): ScriptVersion | null {
	const same = allVersions(id).filter((v) => sameScenes(v.scenes, scenes));
	return same.find((v) => v.status === 'approved') ?? same.find((v) => v.origin === 'snapshot') ?? same[0] ?? null;
}

/** Capture the current episode.json narration as a new version (identical to an existing version → that version). */
export function snapshotEpisode(id: string, opts?: {label?: string; origin?: ScriptOrigin; createdBy?: Provenance}): ScriptVersion {
	const episode = loadEpisode(id);
	const scenes = scriptFromEpisode(episode);
	const rawEp = loadEpisodeRaw(id) as {scenes?: unknown[]};
	if (Array.isArray(rawEp.scenes)) archiveScenes(id, rawEp.scenes);
	const existing = findIdentical(id, scenes);
	if (existing) {
		writeIndex(id, (ix) => ({...ix, activeId: existing.id}));
		return existing;
	}
	const v = createVersion(id, {
		scenes,
		origin: opts?.origin ?? 'snapshot',
		label: opts?.label ?? `Snapshot of episode.json (${nowIso().slice(0, 16).replace('T', ' ')})`,
		parentId: null,
		createdBy: opts?.createdBy ?? 'auto',
		...(episode.story?.hookId ? {hookId: episode.story.hookId} : {}),
		changes: ['Captured from episode.json.'],
	});
	writeIndex(id, (ix) => ({...ix, activeId: v.id}));
	return v;
}

/** The stored version identical to the current episode.json script, or null. */
export function currentVersionId(id: string): string | null {
	try {
		return findIdentical(id, scriptFromEpisode(loadEpisode(id)))?.id ?? null;
	} catch {
		return null;
	}
}

/* ---------------------------------------------------------------- approve / edit */

/** Approve a version (immutable afterwards). */
export function approveVersion(id: string, versionId: string, by: string, note?: string): ScriptVersion {
	const v = getVersion(id, versionId);
	if (v.status === 'approved') throw new PipelineError(`Script version "${versionId}" is already approved (by ${v.approval?.by ?? '?'}).`);
	if (!by?.trim()) throw new PipelineError('Approval needs a name (who approves).');
	const fc = factCheckOf(contextOf(id), null, v.scenes);
	if (!fc.ok) throw new PipelineError(`Cannot approve "${versionId}": ${fc.unsupported.length} unsupported fact(s).`, describeUnsupported(fc));
	return saveVersion(id, {...v, status: 'approved', approval: {by: by.trim(), at: nowIso(), ...(note ? {note} : {})}});
}

/** Replace the scenes of a draft (approved or archived versions are immutable → error). */
export function updateDraft(id: string, versionId: string, scenes: ScriptScene[], opts?: {label?: string; notes?: string}): ScriptVersion {
	const v = getVersion(id, versionId);
	if (v.status !== 'draft') throw new PipelineError(`Script version "${versionId}" is ${v.status} and immutable — use "Edit as new draft".`);
	const next = normaliseScenes(scenes);
	const ctx = contextOf(id);
	const parent = v.parentId ? (() => {
		try {
			return getVersion(id, v.parentId!).scenes;
		} catch {
			return null;
		}
	})() : null;
	return saveVersion(id, {
		...v,
		label: opts?.label ?? v.label,
		...(opts?.notes !== undefined ? {notes: opts.notes} : {}),
		scenes: next,
		metrics: metricsOf(ctx, next),
		factCheck: factCheckOf(ctx, parent, next),
		changes: [...v.changes, `Edited by editor (${nowIso().slice(0, 16).replace('T', ' ')}).`],
	});
}

/* ---------------------------------------------------------------- apply */

/** Write a version's narration into episode.json after snapshotting the current script. */
export function applyVersion(id: string, versionId: string, opts?: {by?: string}): {backupVersionId: string | null; applied: string} {
	const v = getVersion(id, versionId);
	const ctx = contextOf(id);
	const fc = diffFacts(null, v.scenes, ctx.claims, {known: ctx.knownNames});
	if (!fc.ok) {
		const unsupported = describeUnsupported(fc);
		throw new PipelineError(`Refusing to apply "${versionId}": its fact check failed (${unsupported.length} unsupported fact(s)).`, unsupported);
	}
	const file = episodePaths(id).episode;
	const before = fs.readFileSync(file, 'utf8');
	const raw = loadEpisodeRaw(id) as Record<string, any>;
	const rawScenes: any[] = Array.isArray(raw.scenes) ? raw.scenes : [];
	const archive = readArchive(id);
	const byId = new Map<string, any>(Object.entries(archive));
	for (const s of rawScenes) byId.set(s?.id, s);
	const unknown = v.scenes.filter((s) => !byId.has(s.sceneId)).map((s) => s.sceneId);
	if (unknown.length) throw new PipelineError(`Cannot apply "${versionId}": scene id(s) not in episode.json (nor in its scene archive): ${unknown.join(', ')}.`);
	const restored = v.scenes.filter((s) => !rawScenes.some((r) => r?.id === s.sceneId)).map((s) => s.sceneId);

	const backup = snapshotEpisode(id, {label: `Backup before applying ${versionId}`});
	raw.scenes = v.scenes.map((s) => {
		const orig = {...byId.get(s.sceneId)};
		if ('narration' in orig || s.narration) orig.narration = s.narration;
		if ('claims' in orig || s.claims.length) orig.claims = [...s.claims];
		return orig;
	});
	raw.story = {...(raw.story ?? {}), scriptVersion: versionId, ...(v.hookId ? {hookId: v.hookId} : {})};

	const indent = /\n(\t+)"/.exec(before)?.[1] ?? /\n( +)"/.exec(before)?.[1] ?? '  ';
	const eol = before.includes('\r\n') ? '\r\n' : '\n';
	let text = JSON.stringify(raw, null, indent);
	if (eol === '\r\n') text = text.replace(/\n/g, '\r\n');
	if (/\r?\n$/.test(before)) text += eol;
	writeFileAtomic(file, text);
	const report = validateEpisode(id);
	if (!report.ok) {
		writeFileAtomic(file, before);
		throw new PipelineError(`Applying "${versionId}" produced an invalid episode — episode.json was restored.`, report.errors);
	}
	writeIndex(id, (ix) => ({...ix, activeId: versionId}));
	log.ok(`Applied script ${versionId} to ${id}/episode.json${opts?.by ? ` (by ${opts.by})` : ''}; backup ${backup.id}.${restored.length ? ` Restored scene(s) from the archive: ${restored.join(', ')}.` : ''} Narration must be regenerated.`);
	return {backupVersionId: backup.id, applied: versionId};
}

/* ---------------------------------------------------------------- variants */

/** Response shape of an AI rewrite. */
export const AiScript = z.object({
	scenes: z.array(z.object({sceneId: z.string(), narration: z.string(), claims: z.array(z.string())})).min(1),
});
export type AiScript = z.infer<typeof AiScript>;

/** Recommended target runtime: midpoint of intel/length.ts adviseLength (another workstream) or 45 s. */
async function defaultTarget(ctx: StoryContext): Promise<number> {
	const file = path.join(ROOT, 'intel', 'length.ts');
	if (fs.existsSync(file)) {
		try {
			const mod = (await import(pathToFileURL(file).href)) as {adviseLength?: (...a: any[]) => {recommendedSeconds?: [number, number]}};
			const advice = mod.adviseLength?.(ctx);
			const r = advice?.recommendedSeconds;
			if (r && Number.isFinite(r[0]) && Number.isFinite(r[1])) return Math.round((r[0] + r[1]) / 2);
		} catch {
			/* fall through */
		}
	}
	return 45;
}

function baseFor(id: string, baseVersionId?: string | null): ScriptVersion {
	return baseVersionId ? getVersion(id, baseVersionId) : snapshotEpisode(id);
}

const MODE_LABEL: Record<VariantMode, string> = {compress: 'Compressed', suspense: 'Suspense', clarity: 'Clarity', visual: 'Visual-first', drama: 'Drama'};

const importHint = (id: string, mode: VariantMode) =>
	`Save the assistant's JSON reply as a file and run \`npm run it -- script ${id} import <file> --label "${mode} (assistant)"\`. The import is fact-checked against research.json; unsupported facts are rejected.`;

/** Write the manual AI brief for a variant and return its path. */
export function writeVariantBrief(id: string, mode: VariantMode, opts?: {targetSeconds?: number; baseVersionId?: string | null}): string {
	const ctx = contextOf(id);
	const base = opts?.baseVersionId ? getVersion(id, opts.baseVersionId).scenes : scriptFromEpisode(ctx.episode);
	const {system, prompt} = variantPrompt(ctx, mode, opts?.targetSeconds, base);
	return writeBrief({episodeId: id}, `script-${mode}`, briefMarkdown({task: `script-${mode}`, system, prompt, schema: AiScript, importHint: importHint(id, mode)}));
}

/** AI/imported scenes → script scenes; unknown scene ids or unsupported facts are rejected. */
function acceptAiScenes(id: string, ctx: StoryContext, base: ScriptScene[], data: AiScript): {scenes: ScriptScene[]; diff: FactDiff} {
	const ref = new Map([...scriptFromEpisode(ctx.episode), ...base].map((s) => [s.sceneId, s]));
	const unknown = data.scenes.filter((s) => !ref.has(s.sceneId)).map((s) => s.sceneId);
	if (unknown.length) throw new PipelineError(`Rejected: unknown scene id(s) ${unknown.join(', ')} for "${id}".`);
	const scenes: ScriptScene[] = data.scenes.map((s) => {
		const r = ref.get(s.sceneId)!;
		return {sceneId: s.sceneId, narration: s.narration, claims: s.claims, ...(r.role ? {role: r.role} : {}), ...(r.visualType ? {visualType: r.visualType} : {})};
	});
	const badClaims = scenes.flatMap((s) => s.claims.filter((c) => !ctx.claimById.has(c)).map((c) => `${s.sceneId}: ${c}`));
	if (badClaims.length) throw new PipelineError('Rejected: the reply cites claim ids that are not in research.json.', badClaims);
	const diff = diffFacts(base, scenes, ctx.claims, {known: ctx.knownNames});
	if (!diff.ok) throw new PipelineError(`Rejected: the reply states ${diff.unsupported.length} fact(s) no verified claim supports.`, describeUnsupported(diff));
	return {scenes, diff};
}

/** Import an assistant's JSON reply ({scenes:[{sceneId, narration, claims}]}) as a fact-checked draft. */
export function importVersion(id: string, data: unknown, opts?: {label?: string; parentId?: string | null}): ScriptVersion {
	const parsed = AiScript.safeParse(data);
	if (!parsed.success) throw new PipelineError('The file is not a script reply ({scenes: [{sceneId, narration, claims}]}).', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
	const ctx = contextOf(id);
	const base = baseFor(id, opts?.parentId ?? null);
	const {scenes, diff} = acceptAiScenes(id, ctx, base.scenes, parsed.data);
	return createVersion(id, {scenes, origin: 'import', label: opts?.label ?? 'Imported script', parentId: base.id, createdBy: 'imported', changes: [`Imported; ${diff.added.length} fact(s) added, ${diff.removed.length} removed relative to ${base.id}.`]});
}

/** Derive a variant from a base version (default: the active one). */
export async function makeVariant(
	id: string,
	mode: 'compress' | 'suspense' | 'clarity' | 'visual' | 'drama',
	opts?: {baseVersionId?: string | null; targetSeconds?: number; ai?: boolean},
): Promise<ScriptVersion> {
	if (!['compress', 'suspense', 'clarity', 'visual', 'drama'].includes(mode)) throw new PipelineError(`Unknown variant mode "${mode}" — use compress, suspense, clarity, visual or drama.`);
	const base = baseFor(id, opts?.baseVersionId);
	const ctx = contextOf(id);
	const target = mode === 'compress' ? (opts?.targetSeconds && opts.targetSeconds > 0 ? opts.targetSeconds : await defaultTarget(ctx)) : opts?.targetSeconds;
	const common = {parentId: base.id, ...(base.hookId ? {hookId: base.hookId} : {}), ...(base.structure ? {structure: base.structure} : {}), ...(target ? {targetSeconds: target} : {})};

	if (opts?.ai) {
		const {system, prompt} = variantPrompt(ctx, mode, target, base.scenes);
		let data: AiScript;
		let model: string;
		try {
			({data, model} = await generateStructured({task: `script-${mode}`, system, prompt, schema: AiScript, episodeId: id, importHint: importHint(id, mode)}));
		} catch (e) {
			if (e instanceof PipelineError && /^manual provider: brief written/.test(e.message)) throw e;
			const file = writeVariantBrief(id, mode, {targetSeconds: target, baseVersionId: base.id});
			const err = e as PipelineError;
			throw new PipelineError(`AI ${mode} variant not generated: ${err.message} A manual brief was written to ${path.relative(ROOT, file)}.`, err.details ?? []);
		}
		const {scenes, diff} = acceptAiScenes(id, ctx, base.scenes, data);
		return createVersion(id, {
			...common,
			scenes,
			origin: 'ai',
			label: `${MODE_LABEL[mode]} (AI · ${model})`,
			createdBy: 'ai',
			changes: [`AI ${mode} rewrite of ${base.id} by ${model}.`, `${diff.added.length} fact(s) added, ${diff.removed.length} removed, ${diff.droppedClaims.length} claim(s) no longer cited.`],
		});
	}

	let result: {scenes: ScriptScene[]; changes: string[]};
	if (mode === 'compress') result = compressScript(ctx, {targetSeconds: target!, scenes: base.scenes});
	else if (mode === 'suspense') result = suspenseVariant(ctx, base.scenes);
	else if (mode === 'clarity') result = clarityVariant(ctx, base.scenes);
	else if (mode === 'visual') result = visualVariant(ctx, base.scenes);
	else result = dramaVariant(ctx, base.scenes);
	const diff = diffFacts(base.scenes, result.scenes, ctx.claims, {known: ctx.knownNames});
	if (!diff.ok) throw new PipelineError(`The ${mode} transform produced unsupported facts — not stored.`, describeUnsupported(diff));
	return createVersion(id, {
		...common,
		scenes: result.scenes,
		origin: mode,
		label: `${MODE_LABEL[mode]}${mode === 'compress' ? ` → ${target} s` : ''} (from ${base.id})`,
		createdBy: 'auto',
		changes: result.changes,
	});
}

/* ---------------------------------------------------------------- diff */

export interface VersionDiff {
	a: {id: string; label: string; status: string; origin: string; metrics: ScriptVersion['metrics'] | null};
	b: {id: string; label: string; status: string; origin: string; metrics: ScriptVersion['metrics'] | null};
	scenes: Array<{sceneId: string; role: string | null; a: string | null; b: string | null; claimsA: string[]; claimsB: string[]; changed: boolean}>;
	metrics: {words: number; estSeconds: number};
	factDiff: FactDiff;
}

/** Compare two versions: per-scene narration (b's order, then scenes only in a), metric deltas (b − a) and the fact diff a → b. */
export function diffVersions(id: string, a: string, b: string): VersionDiff {
	const va = getVersion(id, a);
	const vb = getVersion(id, b);
	const ctx = contextOf(id);
	const am = new Map(va.scenes.map((s) => [s.sceneId, s]));
	const bm = new Map(vb.scenes.map((s) => [s.sceneId, s]));
	const order = [...vb.scenes.map((s) => s.sceneId), ...va.scenes.map((s) => s.sceneId).filter((x) => !bm.has(x))];
	const scenes = order.map((sceneId) => {
		const sa = am.get(sceneId);
		const sb = bm.get(sceneId);
		return {
			sceneId,
			role: sb?.role ?? sa?.role ?? null,
			a: sa ? sa.narration : null,
			b: sb ? sb.narration : null,
			claimsA: sa?.claims ?? [],
			claimsB: sb?.claims ?? [],
			changed: !sa || !sb || sa.narration.trim() !== sb.narration.trim() || [...sa.claims].sort().join() !== [...sb.claims].sort().join(),
		};
	});
	const ma = va.metrics ?? metricsOf(ctx, va.scenes);
	const mb = vb.metrics ?? metricsOf(ctx, vb.scenes);
	const sum = (v: ScriptVersion, m: ScriptVersion['metrics']) => ({id: v.id, label: v.label, status: v.status, origin: v.origin, metrics: m ?? null});
	return {
		a: sum(va, ma),
		b: sum(vb, mb),
		scenes,
		metrics: {words: (mb?.words ?? 0) - (ma?.words ?? 0), estSeconds: Math.round(((mb?.estSeconds ?? 0) - (ma?.estSeconds ?? 0)) * 100) / 100},
		factDiff: diffFacts(va.scenes, vb.scenes, ctx.claims, {known: ctx.knownNames}),
	};
}
