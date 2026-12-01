/** Suite "store": zod-validated JSON persistence (pipeline/intel/store.ts) and paths. */
import fs from 'node:fs';
import path from 'node:path';
import {z} from 'zod';
import {HookSet, StudioSettings} from '../../../intel/schema';
import {PipelineError} from '../../log';
import {CACHE} from '../../paths';
import {MIGRATIONS, listModels, loadSettings, readModel, readModelOr, removeModel, saveSettings, updateModel, writeModel} from '../store';
import {assertSafeId, labPaths, workspacePaths} from '../paths';
import type {Check} from './types';

const Thing = z.object({
	version: z.literal(1).default(1),
	id: z.string(),
	n: z.number().default(7),
	tags: z.array(z.string()).default([]),
});

const throws = (fn: () => unknown, match?: RegExp): {ok: boolean; message: string; details: string[]} => {
	try {
		fn();
		return {ok: false, message: 'did not throw', details: []};
	} catch (e) {
		const pe = e instanceof PipelineError;
		const message = (e as Error).message;
		return {ok: pe && (!match || match.test(message)), message, details: pe ? e.details : []};
	}
};

export async function run(check: Check): Promise<void> {
	const dir = path.join(CACHE, 'test-store');
	fs.rmSync(dir, {recursive: true, force: true});
	fs.mkdirSync(dir, {recursive: true});
	try {
		// write: defaults applied, formatting, atomic (no temp files left)
		const a = path.join(dir, 'nested', 'a.json');
		const written = writeModel(a, Thing, {id: 'a'});
		check('writeModel applies defaults', written.n === 7 && written.version === 1 && Array.isArray(written.tags));
		const text = fs.readFileSync(a, 'utf8');
		check('writeModel writes 2-space JSON + newline, no tabs', text.endsWith('}\n') && text.includes('\n  "id": "a"') && !text.includes('\t'), JSON.stringify(text));
		check('writeModel leaves no temp files', fs.readdirSync(path.dirname(a)).every((f) => !f.endsWith('.tmp')));
		writeModel(a, Thing, {id: 'a', n: 9});
		check('writeModel replaces an existing file', readModel(a, Thing).n === 9);

		const bad = throws(() => writeModel(a, Thing, {id: 3}), /Refusing to write invalid/);
		check('writeModel rejects invalid values', bad.ok && bad.details.some((d) => d.startsWith('id:')), bad.message);
		check('rejected write leaves the file untouched', readModel(a, Thing).n === 9);

		// read
		check('readModel round-trips', readModel(a, Thing).id === 'a');
		const missing = throws(() => readModel(path.join(dir, 'nope.json'), Thing), /^missing file/);
		check('readModel: missing file → PipelineError "missing file"', missing.ok, missing.message);
		const inv = path.join(dir, 'invalid.json');
		fs.writeFileSync(inv, JSON.stringify({id: 1, n: 'x'}));
		const invalid = throws(() => readModel(inv, Thing), /^Invalid/);
		check('readModel: invalid file lists zod issues with paths', invalid.ok && invalid.details.some((d) => d.startsWith('id:')) && invalid.details.some((d) => d.startsWith('n:')), invalid.details.join(' | '));
		const broken = path.join(dir, 'broken.json');
		fs.writeFileSync(broken, '{"id": ');
		check('readModel: malformed JSON → PipelineError', throws(() => readModel(broken, Thing), /not valid JSON/).ok);

		// readModelOr
		check('readModelOr: missing → fallback', readModelOr(path.join(dir, 'nope.json'), Thing, () => Thing.parse({id: 'fb'})).id === 'fb');
		check('readModelOr: invalid → throws', throws(() => readModelOr(inv, Thing, () => Thing.parse({id: 'fb'}))).ok);

		// updateModel
		const u = path.join(dir, 'u.json');
		const u1 = updateModel(u, Thing, () => Thing.parse({id: 'u'}), (c) => ({...c, tags: [...c.tags, 'one']}));
		const u2 = updateModel(u, Thing, () => Thing.parse({id: 'other'}), (c) => ({...c, tags: [...c.tags, 'two']}));
		check('updateModel creates from fallback, then updates', u1.tags.join() === 'one' && u2.id === 'u' && u2.tags.join() === 'one,two' && readModel(u, Thing).tags.length === 2);

		// listModels
		const ld = path.join(dir, 'list');
		writeModel(path.join(ld, 'b.json'), Thing, {id: 'b'});
		writeModel(path.join(ld, 'a.json'), Thing, {id: 'a'});
		fs.writeFileSync(path.join(ld, 'index.json'), '{"not": "a thing"}');
		fs.writeFileSync(path.join(ld, 'c.json'), '{"id": false}');
		fs.writeFileSync(path.join(ld, 'notes.txt'), 'ignored');
		const listed = listModels(ld, Thing);
		check('listModels: valid items sorted by file name, index.json skipped', listed.items.map((t) => t.id).join() === 'a,b', JSON.stringify(listed.items));
		check('listModels: invalid file reported with errors', listed.invalid.length === 1 && listed.invalid[0].file.endsWith('c.json') && listed.invalid[0].errors.length > 1);
		check('listModels: missing dir → empty', listModels(path.join(dir, 'none'), Thing).items.length === 0);

		// removeModel
		check('removeModel deletes, then reports missing', removeModel(path.join(ld, 'b.json')) === true && removeModel(path.join(ld, 'b.json')) === false);

		// migrations
		const V2 = z.object({version: z.literal(2), id: z.string(), label: z.string()});
		const mf = path.join(dir, 'migrate.json');
		fs.writeFileSync(mf, JSON.stringify({id: 'm', name: 'old name'}));
		MIGRATIONS.__test = [(raw) => ({...raw, label: raw.name, name: undefined})];
		try {
			const m = readModel(mf, V2, {model: '__test'});
			check('migrations upgrade version 1 → 2 on read', m.version === 2 && m.label === 'old name');
			fs.writeFileSync(mf, JSON.stringify({version: 3, id: 'm', label: 'x'}));
			check('migrations: newer-than-known version → PipelineError', throws(() => readModel(mf, V2, {model: '__test'}), /newer than this engine/).ok);
			check('migrations only run when a model is named', throws(() => readModel(path.join(dir, 'nested', 'a.json'), V2)).ok);
		} finally {
			delete MIGRATIONS.__test;
		}

		// settings
		const sf = path.join(dir, 'config', 'settings.json');
		const s0 = loadSettings(sf);
		check('loadSettings: defaults when missing', s0.pacingProfile === 'investigative' && s0.ai.provider === 'manual' && !fs.existsSync(sf));
		const s1 = saveSettings({pacingProfile: 'high-energy', ai: {effort: 'low'} as StudioSettings['ai']}, sf);
		const s2 = loadSettings(sf);
		check('saveSettings round-trips and merges nested objects', s2.pacingProfile === 'high-energy' && s2.ai.effort === 'low' && s2.ai.provider === 'manual' && s2.ai.model === s0.ai.model && !!s1.updatedAt);
		check('saveSettings validates', throws(() => saveSettings({pacingProfile: 'warp' as StudioSettings['pacingProfile']}, sf)).ok && loadSettings(sf).pacingProfile === 'high-energy');
		check('workspace settings file is valid', !fs.existsSync(workspacePaths.settings) || StudioSettings.safeParse(JSON.parse(fs.readFileSync(workspacePaths.settings, 'utf8'))).success);

		// paths
		const lp = labPaths('barings-leeson');
		check('labPaths layout', lp.hooks.endsWith(path.join('barings-leeson', 'lab', 'hooks.json')) && lp.script('v1').endsWith(path.join('lab', 'scripts', 'v1.json')));
		check('paths reject traversal ids', throws(() => labPaths('../x')).ok && throws(() => workspacePaths.story('a/b')).ok && throws(() => assertSafeId('..')).ok);
		check('video file names are sanitised', path.basename(workspacePaths.video('ab/c:d')) === 'ab_c_d.json');

		// a real model with nested defaults
		const hs = writeModel(path.join(dir, 'hooks.json'), HookSet, {episodeId: 'x', updatedAt: 'now'});
		check('HookSet defaults applied through the store', hs.hooks.length === 0 && hs.selection === null && hs.version === 1);
	} finally {
		fs.rmSync(dir, {recursive: true, force: true});
	}
}
