/**
 * Zod-validated JSON persistence for every retention-engine artefact.
 *
 * - Reads validate against the model's schema (defaults applied); problems are
 *   reported as PipelineErrors listing each zod issue with its path.
 * - Writes validate first, then replace the file atomically (temp file + rename,
 *   retried on Windows sharing violations), as 2-space JSON with a trailing newline.
 *
 * Migrations: every model carries `version` (1 today, see intel/schema.ts).
 * When a model's shape changes incompatibly, bump its `version` literal in the
 * schema and append a function to `MIGRATIONS[<model name>]`: entry `i` upgrades
 * raw data from version `i + 1` to `i + 2`. Pass `{model: '<name>'}` to
 * readModel/readModelOr/updateModel and stored files are upgraded on read
 * (and rewritten in the new shape on the next write). Data without a `version`
 * field is treated as version 1. Model names are the schema export names
 * (`HookSet`, `ScriptVersion`, `StoryCandidate`, …).
 */
import fs from 'node:fs';
import path from 'node:path';
import type {z} from 'zod';
import {StudioSettings} from '../../intel/schema';
import {PipelineError} from '../log';
import {ensureDir, rel} from '../paths';
import {formatZodError} from '../validate';
import {workspacePaths} from './paths';

/** Options shared by the read helpers. */
export interface ReadOptions {
	/** Model name in MIGRATIONS; enables version upgrades on read. */
	model?: string;
}

/** Upgrade functions per model name; entry i migrates version i+1 → i+2. Empty while every model is version 1. */
export const MIGRATIONS: Record<string, Array<(raw: any) => any>> = {};

/** Apply MIGRATIONS[model] to raw data according to its `version` field. */
export function migrate(raw: unknown, model: string | undefined, file = '(data)'): unknown {
	if (!model || !raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
	const steps = MIGRATIONS[model] ?? [];
	const latest = steps.length + 1;
	const v = (raw as {version?: unknown}).version;
	let version = typeof v === 'number' && Number.isInteger(v) ? v : 1;
	if (version > latest) throw new PipelineError(`${rel(file)} is ${model} version ${version}, newer than this engine understands (${latest}). Update the code.`);
	let data: any = raw;
	while (version < latest) {
		data = steps[version - 1](data);
		version++;
		if (data && typeof data === 'object') data.version = version;
	}
	return data;
}

const readRaw = (file: string): unknown => {
	let text: string;
	try {
		text = fs.readFileSync(file, 'utf8');
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code === 'ENOENT') throw new PipelineError(`missing file: ${rel(file)}`);
		throw e;
	}
	try {
		return JSON.parse(text.replace(/^﻿/, ''));
	} catch (e) {
		throw new PipelineError(`${rel(file)} is not valid JSON`, [(e as Error).message]);
	}
};

const parseOrThrow = <T>(file: string, schema: z.ZodType<T, any, any>, raw: unknown, verb: string): T => {
	const r = schema.safeParse(raw);
	if (!r.success) throw new PipelineError(`${verb} ${rel(file)}: ${r.error.issues.length} problem(s)`, formatZodError(r.error));
	return r.data;
};

/** Read and validate a model file. Throws a PipelineError for a missing file, invalid JSON or schema problems. */
export function readModel<T>(file: string, schema: z.ZodType<T, any, any>, opts: ReadOptions = {}): T {
	return parseOrThrow(file, schema, migrate(readRaw(file), opts.model, file), 'Invalid');
}

/** Like readModel, but a missing file yields `fallback()`. An invalid file still throws. */
export function readModelOr<T>(file: string, schema: z.ZodType<T, any, any>, fallback: () => T, opts: ReadOptions = {}): T {
	if (!fs.existsSync(file)) return fallback();
	return readModel(file, schema, opts);
}

const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
let tmpCounter = 0;

/** Atomically replace `file` with `text` (temp file in the same folder + rename; retries Windows sharing violations). */
export function writeFileAtomic(file: string, text: string): void {
	ensureDir(path.dirname(file));
	const tmp = `${file}.${process.pid}.${Date.now()}.${tmpCounter++}.tmp`;
	fs.writeFileSync(tmp, text);
	for (let attempt = 0; ; attempt++) {
		try {
			fs.renameSync(tmp, file);
			return;
		} catch (e) {
			const code = (e as NodeJS.ErrnoException).code;
			if ((code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') && attempt < 6) {
				sleep(25 * 2 ** attempt);
				continue;
			}
			try {
				fs.unlinkSync(tmp);
			} catch {
				/* already gone */
			}
			throw e;
		}
	}
}

/** Validate `value` (applying defaults) and write it atomically. Returns the parsed value. Nothing is written when invalid. */
export function writeModel<T>(file: string, schema: z.ZodType<T, any, any>, value: unknown): T {
	const parsed = parseOrThrow(file, schema, value, 'Refusing to write invalid');
	writeFileAtomic(file, JSON.stringify(parsed, null, 2) + '\n');
	return parsed;
}

/** Read (or start from `fallback()`), transform with `fn`, validate and write. Returns the written value. */
export function updateModel<T>(file: string, schema: z.ZodType<T, any, any>, fallback: () => T, fn: (current: T) => T, opts: ReadOptions = {}): T {
	return writeModel(file, schema, fn(readModelOr(file, schema, fallback, opts)));
}

/** Every `*.json` in `dir` (except index.json), sorted by file name. Invalid files are reported, not thrown. */
export function listModels<T>(dir: string, schema: z.ZodType<T, any, any>, opts: ReadOptions = {}): {items: T[]; invalid: Array<{file: string; errors: string[]}>} {
	const items: T[] = [];
	const invalid: Array<{file: string; errors: string[]}> = [];
	if (!fs.existsSync(dir)) return {items, invalid};
	const files = fs
		.readdirSync(dir)
		.filter((f) => f.endsWith('.json') && f !== 'index.json')
		.sort();
	for (const f of files) {
		const file = path.join(dir, f);
		try {
			items.push(readModel(file, schema, opts));
		} catch (e) {
			if (!(e instanceof PipelineError)) throw e;
			invalid.push({file, errors: [e.message, ...e.details]});
		}
	}
	return {items, invalid};
}

/** Delete a model file. Returns false when it did not exist. */
export function removeModel(file: string): boolean {
	try {
		fs.unlinkSync(file);
		return true;
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code === 'ENOENT') return false;
		throw e;
	}
}

/* ---------------------------------------------------------------- settings */

const defaultSettings = (): StudioSettings => StudioSettings.parse({});

/** Studio settings (workspace/config/settings.json); defaults when the file does not exist. */
export function loadSettings(file: string = workspacePaths.settings): StudioSettings {
	return readModelOr(file, StudioSettings, defaultSettings, {model: 'StudioSettings'});
}

const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Merge `patch` into the settings (nested objects such as `ai` merge one level deep), validate, save and return. */
export function saveSettings(patch: Partial<StudioSettings>, file: string = workspacePaths.settings): StudioSettings {
	return updateModel(file, StudioSettings, defaultSettings, (current) => {
		const next: Record<string, unknown> = {...current};
		for (const [k, v] of Object.entries(patch)) {
			if (v === undefined) continue;
			const cur = (current as Record<string, unknown>)[k];
			next[k] = isPlain(v) && isPlain(cur) ? {...cur, ...v} : v;
		}
		next.updatedAt = new Date().toISOString();
		return next as StudioSettings;
	}, {model: 'StudioSettings'});
}
