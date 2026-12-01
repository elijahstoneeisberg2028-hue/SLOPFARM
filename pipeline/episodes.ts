/** Episode library: listing, loading, creating, duplicating, archiving, importing. */
import fs from 'node:fs';
import path from 'node:path';
import {Episode, type EpisodeInput} from '../src/schema/episode';
import {Research} from '../src/schema/research';
import {ARCHIVE, EPISODES, TEMPLATES, ensureDir, episodePaths, readJson, writeJson} from './paths';
import {PipelineError} from './log';
import {formatZodError} from './validate';

export interface EpisodeSummary {
	id: string;
	title: string;
	caseNumber: string;
	scenes: number;
	valid: boolean;
	error?: string;
	hasNarration: boolean;
	hasVideo: boolean;
	hasThumbnail: boolean;
	updated: string;
	qc?: {passed: boolean; failures: number; warnings: number} | null;
}

export const listEpisodes = (): EpisodeSummary[] => {
	if (!fs.existsSync(EPISODES)) return [];
	return fs
		.readdirSync(EPISODES, {withFileTypes: true})
		.filter((d) => d.isDirectory() && fs.existsSync(path.join(EPISODES, d.name, 'episode.json')))
		.map((d) => {
			const p = episodePaths(d.name);
			const st = fs.statSync(p.episode);
			let raw: Partial<EpisodeInput> = {};
			let valid = true;
			let error: string | undefined;
			try {
				raw = readJson(p.episode);
				const r = Episode.safeParse(raw);
				valid = r.success;
				if (!r.success) error = formatZodError(r.error)[0];
			} catch (e) {
				valid = false;
				error = (e as Error).message;
			}
			let qc: EpisodeSummary['qc'] = null;
			if (fs.existsSync(p.qcJson)) {
				try {
					const q = readJson<{passed: boolean; summary: {fail: number; warn: number}}>(p.qcJson);
					qc = {passed: q.passed, failures: q.summary.fail, warnings: q.summary.warn};
				} catch {
					qc = null;
				}
			}
			return {
				id: d.name,
				title: raw.meta?.title ?? d.name,
				caseNumber: raw.caseNumber ?? '000',
				scenes: raw.scenes?.length ?? 0,
				valid,
				error,
				hasNarration: fs.existsSync(p.manifest),
				hasVideo: fs.existsSync(p.video),
				hasThumbnail: fs.existsSync(path.join(p.thumbnail, 'thumbnail.jpg')),
				updated: st.mtime.toISOString(),
				qc,
			};
		})
		.sort((a, b) => a.caseNumber.localeCompare(b.caseNumber));
};

export const loadEpisodeRaw = (id: string): unknown => {
	const p = episodePaths(id);
	if (!fs.existsSync(p.episode)) throw new PipelineError(`Episode "${id}" not found (expected ${p.episode}).`);
	try {
		return readJson(p.episode);
	} catch (e) {
		throw new PipelineError(`episode.json for "${id}" is not valid JSON: ${(e as Error).message}`);
	}
};

export const loadEpisode = (id: string): Episode => {
	const r = Episode.safeParse(loadEpisodeRaw(id));
	if (!r.success) throw new PipelineError(`episode.json for "${id}" does not match the schema.`, formatZodError(r.error));
	if (r.data.id !== id) throw new PipelineError(`episode.json id "${r.data.id}" does not match its folder name "${id}".`);
	return r.data;
};

export const loadResearch = (id: string, file = 'research.json'): Research | null => {
	const fp = path.join(episodePaths(id).dir, file);
	if (!fs.existsSync(fp)) return null;
	const r = Research.safeParse(readJson(fp));
	if (!r.success) throw new PipelineError(`${file} for "${id}" does not match the research schema.`, formatZodError(r.error));
	return r.data;
};

const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

export const createEpisode = (id: string, title: string): string => {
	if (!ID_RE.test(id)) throw new PipelineError('Episode ids use lowercase letters, digits and hyphens, e.g. "enron-collapse".');
	const p = episodePaths(id);
	if (fs.existsSync(p.dir)) throw new PipelineError(`Episode "${id}" already exists.`);
	const tpl = path.join(TEMPLATES, 'episode');
	copyDir(tpl, p.dir);
	const ep = readJson<Record<string, unknown> & {meta: Record<string, unknown>; caseNumber: string}>(p.episode);
	ep.id = id;
	ep.meta.title = title;
	const nums = listEpisodes()
		.map((e) => Number(e.caseNumber))
		.filter((n) => Number.isFinite(n));
	ep.caseNumber = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
	writeJson(p.episode, ep);
	const res = readJson<Record<string, unknown>>(p.research);
	res.episodeId = id;
	res.title = title;
	writeJson(p.research, res);
	return p.dir;
};

const SKIP_ON_COPY = new Set(['render', 'cache']);

const copyDir = (src: string, dst: string, skipGenerated = false) => {
	ensureDir(dst);
	for (const e of fs.readdirSync(src, {withFileTypes: true})) {
		if (skipGenerated && SKIP_ON_COPY.has(e.name)) continue;
		const s = path.join(src, e.name);
		const d = path.join(dst, e.name);
		if (e.isDirectory()) copyDir(s, d, skipGenerated);
		else fs.copyFileSync(s, d);
	}
};

export const duplicateEpisode = (id: string, newId: string): string => {
	if (!ID_RE.test(newId)) throw new PipelineError('Invalid new episode id.');
	const src = episodePaths(id);
	const dst = episodePaths(newId);
	if (!fs.existsSync(src.dir)) throw new PipelineError(`Episode "${id}" not found.`);
	if (fs.existsSync(dst.dir)) throw new PipelineError(`Episode "${newId}" already exists.`);
	copyDir(src.dir, dst.dir, true);
	const ep = readJson<Record<string, unknown>>(dst.episode);
	ep.id = newId;
	writeJson(dst.episode, ep);
	if (fs.existsSync(dst.research)) {
		const r = readJson<Record<string, unknown>>(dst.research);
		r.episodeId = newId;
		writeJson(dst.research, r);
	}
	return dst.dir;
};

export const archiveEpisode = (id: string): string => {
	const src = episodePaths(id).dir;
	if (!fs.existsSync(src)) throw new PipelineError(`Episode "${id}" not found.`);
	ensureDir(ARCHIVE);
	const stamp = new Date().toISOString().slice(0, 10);
	const dst = path.join(ARCHIVE, `${id}-${stamp}`);
	if (fs.existsSync(dst)) throw new PipelineError(`Archive ${dst} already exists.`);
	fs.renameSync(src, dst);
	return dst;
};

/** Import an episode JSON (and optional research JSON) produced elsewhere, e.g. by another AI model. */
export const importEpisode = (episodeFile: string, researchFile?: string, overwrite = false): string => {
	let raw: {id?: string};
	try {
		raw = readJson(episodeFile);
	} catch (e) {
		throw new PipelineError(`Cannot read ${episodeFile}: ${(e as Error).message}`);
	}
	const r = Episode.safeParse(raw);
	if (!r.success) throw new PipelineError(`${path.basename(episodeFile)} is not a valid episode.`, formatZodError(r.error));
	const id = r.data.id;
	const p = episodePaths(id);
	if (fs.existsSync(p.episode) && !overwrite) throw new PipelineError(`Episode "${id}" already exists. Use --overwrite to replace its episode.json.`);
	if (!fs.existsSync(p.dir)) copyDir(path.join(TEMPLATES, 'episode'), p.dir);
	writeJson(p.episode, raw);
	if (researchFile) {
		const rr = Research.safeParse(readJson(researchFile));
		if (!rr.success) throw new PipelineError(`${path.basename(researchFile)} is not a valid research file.`, formatZodError(rr.error));
		writeJson(p.research, readJson(researchFile));
	}
	return p.dir;
};
