/**
 * FEATURE: Hook Lab — hook generation, evaluation, selection and import.
 * Owner: hooks/structure/retention workstream. Artefact: episodes/<id>/lab/hooks.json (HookSet).
 */
import fs from 'node:fs';
import path from 'node:path';
import {z} from 'zod';
import {HookSet, HookStrategy, type Hook, type Provenance, type ScriptScene} from '../../intel/schema';
import {generateHookCandidates, hookPrompt, normaliseHookText, rankHooks} from '../../intel/hooks';
import {checkTextSupport} from '../../intel/facts';
import {usableClaims, type StoryContext} from '../../intel/context';
import {nowIso, shortHash, stripMarkup} from '../../intel/text';
import {PipelineError, log} from '../log';
import {loadEpisode} from '../episodes';
import {loadStoryContext} from './load';
import {labPaths} from './paths';
import {readModelOr, writeModel} from './store';
import {aiStatus, generateStructured, writeBrief} from './ai';
import {createVersion} from './scripts';

/** The episode's hook set (an empty set when none has been generated yet). */
export function loadHookSet(id: string): HookSet {
	return readModelOr(labPaths(id).hooks, HookSet, () => HookSet.parse({episodeId: id, updatedAt: new Date().toISOString()}), {model: 'HookSet'});
}

/** Validate and persist a hook set (stamps updatedAt). */
export function saveHookSet(set: HookSet): HookSet {
	return writeModel(labPaths(set.episodeId).hooks, HookSet, {...set, updatedAt: new Date().toISOString()});
}

/** Re-evaluate every hook against the context and refresh ranks + recommendation (in memory). */
function rescore(set: HookSet, ctx: StoryContext): HookSet {
	const {evaluations, recommendation} = rankHooks(set.hooks, ctx);
	return {...set, evaluations, recommendation};
}

/** AI response shape (hookPrompt asks for exactly this). */
export const AiHooks = z.object({
	hooks: z.array(z.object({text: z.string().min(1), strategy: HookStrategy, claims: z.array(z.string()).default([]), visual: z.string().optional()})).min(1),
});

/** Import command printed next to a written brief. */
export const importCommand = (id: string, file = '<response.json>') => `npm run it -- hooks ${id} import ${file}`;

/** Write the manual AI brief for hooks and return its path. */
export function writeHookBrief(id: string, ctx: StoryContext = loadStoryContext(id, {preferNarration: false})): string {
	const {system, prompt} = hookPrompt(ctx);
	const md = [`# Hook brief — ${ctx.episode.meta.title}`, '', '## System', '', system, '', '## Task', '', prompt, '', '## Import', '', `Save the JSON reply to a file, then run \`${importCommand(id)}\`.`, ''].join('\n');
	return writeBrief({episodeId: id}, 'hooks', md);
}

/** Make a Hook from loose input (claims derived from the text when not given). */
function makeHook(ctx: StoryContext, input: {text: string; strategy: HookStrategy; claims?: string[]; source?: Provenance; note?: string; visual?: string}): Hook {
	const text = stripMarkup(input.text).replace(/\s+/g, ' ').trim();
	if (!text) throw new PipelineError('Hook text is empty.');
	const strategy = HookStrategy.safeParse(input.strategy);
	if (!strategy.success) throw new PipelineError(`Unknown hook strategy "${input.strategy}".`, [`Use one of: ${HookStrategy.options.join(', ')}`]);
	let claims = [...new Set((input.claims ?? []).map((c) => c.trim()).filter(Boolean))];
	const unknown = claims.filter((c) => !ctx.claimById.has(c));
	if (unknown.length) throw new PipelineError(`Unknown claim id(s): ${unknown.join(', ')}`, [`Claims in research.json: ${[...ctx.claimById.keys()].join(', ')}`]);
	if (!claims.length) {
		for (const f of checkTextSupport(text, usableClaims(ctx)).facts) if (f.kind !== 'name' && f.support.supported && !f.support.claimIds.some((x) => claims.includes(x))) claims.push(f.support.claimIds[0]);
	}
	const source = input.source ?? 'editor';
	return {
		id: `hk-${source === 'auto' ? '' : `${source[0]}-`}${shortHash(`${strategy.data}|${normaliseHookText(text)}`)}`,
		text,
		strategy: strategy.data,
		claims,
		...(input.visual ? {visual: input.visual} : {}),
		source,
		...(input.note ? {note: input.note} : {}),
		status: 'candidate',
		createdAt: nowIso(),
	};
}

/** Add hooks to a set, skipping texts already present. Returns how many were added. */
function merge(set: HookSet, hooks: Hook[]): number {
	const seen = new Set(set.hooks.map((h) => normaliseHookText(h.text)));
	let n = 0;
	for (const h of hooks) {
		const key = normaliseHookText(h.text);
		if (seen.has(key)) continue;
		seen.add(key);
		set.hooks.push(h);
		n++;
	}
	return n;
}

/**
 * Generate hook candidates grounded in the episode's research claims, then
 * evaluate and rank them. Editor, AI and imported hooks are always kept;
 * `replace` drops auto hooks that are still plain candidates (shortlisted,
 * selected or rejected ones keep their status). With `ai`, the configured
 * model is asked for more hooks when available; otherwise (or on any error) a
 * manual brief is written and generation continues deterministically.
 */
export async function generateHooks(id: string, opts?: {ai?: boolean; replace?: boolean}): Promise<HookSet> {
	const ctx = loadStoryContext(id, {preferNarration: false});
	const set = loadHookSet(id);
	if (opts?.replace) set.hooks = set.hooks.filter((h) => h.source !== 'auto' || h.status !== 'candidate');
	const added = merge(set, generateHookCandidates(ctx));
	log.ok(`${added} new deterministic hook(s) from ${usableClaims(ctx).length} usable claims.`);
	if (opts?.ai) {
		let available = false;
		let reason = '';
		try {
			const st = aiStatus();
			// The manual provider is served by a brief, not an API call.
			available = st.available && st.provider !== 'manual';
			reason = st.reason;
		} catch (e) {
			reason = (e as Error).message;
		}
		if (available) {
			try {
				const {system, prompt} = hookPrompt(ctx);
				const {data, model} = await generateStructured({task: 'hooks', system, prompt, schema: AiHooks, maxTokens: 2000, effort: 'medium'});
				const hooks: Hook[] = [];
				for (const h of data.hooks) {
					try {
						hooks.push(makeHook(ctx, {...h, source: 'ai', note: `AI (${model})`}));
					} catch (e) {
						log.warn(`Skipped AI hook "${h.text}": ${(e as Error).message}`);
					}
				}
				log.ok(`${merge(set, hooks)} AI hook(s) from ${model}.`);
			} catch (e) {
				log.warn(`AI hook generation failed: ${(e as Error).message}`);
				available = false;
			}
		}
		if (!available) {
			try {
				const file = writeHookBrief(id, ctx);
				log.info(`AI not available${reason ? ` (${reason})` : ''} — brief written: ${file}`);
				log.info(`Import the reply with: ${importCommand(id)}`);
			} catch (e) {
				log.warn(`Could not write the AI brief: ${(e as Error).message}`);
			}
		}
	}
	return saveHookSet(rescore(set, ctx));
}

/** Re-score every hook in the set and refresh the recommendation. */
export function evaluateHookSet(id: string): HookSet {
	const ctx = loadStoryContext(id, {preferNarration: false});
	return saveHookSet(rescore(loadHookSet(id), ctx));
}

/** Add an editor/AI/imported hook to the set and re-evaluate. Unknown claim ids and duplicate texts are refused. */
export function addHook(id: string, input: {text: string; strategy: HookStrategy; claims?: string[]; source?: Provenance; note?: string; visual?: string}): HookSet {
	const ctx = loadStoryContext(id, {preferNarration: false});
	const set = loadHookSet(id);
	const hook = makeHook(ctx, input);
	if (!merge(set, [hook])) throw new PipelineError('That hook is already in the set.', [hook.text]);
	return saveHookSet(rescore(set, ctx));
}

/** Change a hook's status (candidate / shortlisted / rejected). Use selectHook to select. */
export function setHookStatus(id: string, hookId: string, status: 'candidate' | 'shortlisted' | 'rejected'): HookSet {
	const set = loadHookSet(id);
	const hook = set.hooks.find((h) => h.id === hookId);
	if (!hook) throw new PipelineError(`No hook "${hookId}" in ${id}.`);
	hook.status = status;
	if (set.selection?.id === hookId) set.selection = null;
	return saveHookSet(set);
}

/**
 * Select a hook (records an override when it differs from the recommendation);
 * optionally create a script version that opens with it — the first narrated
 * scene's narration becomes the hook text (claims merged). The selection is
 * saved before the version is created.
 */
export function selectHook(id: string, hookId: string, opts?: {by?: string; reason?: string; createVersion?: boolean}): {set: HookSet; versionId?: string} {
	const ctx = loadStoryContext(id, {preferNarration: false});
	let set = rescore(loadHookSet(id), ctx);
	const hook = set.hooks.find((h) => h.id === hookId);
	if (!hook) throw new PipelineError(`No hook "${hookId}" in ${id}.`, [`Hooks: ${set.hooks.map((h) => h.id).join(', ') || 'none — run `it hooks ' + id + ' generate`'}`]);
	const ev = set.evaluations.find((e) => e.hookId === hookId);
	if (ev && !ev.eligible) throw new PipelineError('This hook is not eligible — fix its critical flags first.', ev.flags.filter((f) => f.severity === 'critical').map((f) => f.message));
	for (const h of set.hooks) if (h.status === 'selected' && h.id !== hookId) h.status = 'shortlisted';
	hook.status = 'selected';
	const override = !!set.recommendation && set.recommendation.hookId !== hookId;
	set.selection = {id: hookId, by: opts?.by?.trim() || 'editor', at: nowIso(), ...(opts?.reason?.trim() ? {reason: opts.reason.trim()} : {}), override};
	set = saveHookSet(set);
	if (!opts?.createVersion) return {set};
	const episode = loadEpisode(id);
	const firstNarrated = episode.scenes.findIndex((s) => (s.narration ?? '').trim());
	if (firstNarrated < 0) throw new PipelineError('The episode has no narrated scene to open with the hook.');
	const scenes: ScriptScene[] = episode.scenes.map((s, i) => ({
		sceneId: s.id,
		role: ctx.scenes[i]?.role,
		narration: i === firstNarrated ? hook.text : (s.narration ?? ''),
		claims: i === firstNarrated ? [...new Set([...(s.claims ?? []), ...hook.claims])] : [...(s.claims ?? [])],
		visualType: s.visual.type,
	}));
	const version = createVersion(id, {scenes, origin: 'hook', label: `Hook: ${hook.strategy}`, createdBy: 'editor', hookId, notes: opts?.reason ? `Selected: ${opts.reason}` : undefined, changes: [`Opening line replaced with the ${hook.strategy} hook "${hook.text}".`]});
	return {set, versionId: version.id};
}

/** Import hooks from a JSON file ({hooks: [...]} or an array; e.g. an AI brief response). */
export function importHooks(id: string, file: string): HookSet {
	const abs = path.resolve(file);
	if (!fs.existsSync(abs)) throw new PipelineError(`File not found: ${file}`);
	let raw: unknown;
	try {
		const text = fs.readFileSync(abs, 'utf8').replace(/^﻿/, '');
		const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
		raw = JSON.parse(fenced ? fenced[1] : text);
	} catch (e) {
		throw new PipelineError(`Could not parse ${file} as JSON: ${(e as Error).message}`);
	}
	const items = Array.isArray(raw) ? raw : (raw as {hooks?: unknown})?.hooks;
	if (!Array.isArray(items)) throw new PipelineError('Expected {"hooks": [...]} or an array of hooks.');
	const ctx = loadStoryContext(id, {preferNarration: false});
	const set = loadHookSet(id);
	const errors: string[] = [];
	let added = 0;
	items.forEach((it, i) => {
		const item = it as {text?: string; strategy?: string; claims?: string[] | string; visual?: string; note?: string; source?: string};
		try {
			const claims = Array.isArray(item.claims) ? item.claims : typeof item.claims === 'string' ? item.claims.split(/[,\s]+/) : [];
			const hook = makeHook(ctx, {text: item.text ?? '', strategy: (item.strategy ?? '') as HookStrategy, claims, visual: item.visual, note: item.note, source: item.source === 'ai' ? 'ai' : 'imported'});
			if (merge(set, [hook])) added++;
			else errors.push(`#${i + 1}: duplicate of an existing hook`);
		} catch (e) {
			errors.push(`#${i + 1}: ${(e as Error).message}`);
		}
	});
	if (!added) throw new PipelineError(`No hooks imported from ${file}.`, errors);
	for (const e of errors) log.warn(`Skipped ${e}`);
	log.ok(`Imported ${added} hook(s).`);
	return saveHookSet(rescore(set, ctx));
}
