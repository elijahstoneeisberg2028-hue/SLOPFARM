/**
 * Episode validation: JSON schema first, then editorial and factual rules
 * (claims must exist and be verified, charts must cite data, quotes must be
 * verified, assets must exist).
 */
import fs from 'node:fs';
import path from 'node:path';
import type {ZodError} from 'zod';
import {Episode} from '../src/schema/episode';
import type {Research} from '../src/schema/research';
import {parseMarkup} from '../src/lib/markup';
import {knownCountry} from '../src/components/WorldMap';
import {episodePaths, readJson} from './paths';
import {loadCsv} from './data';
import {Research as ResearchSchema} from '../src/schema/research';

export const formatZodError = (err: ZodError): string[] =>
	err.issues.map((i) => {
		const where = i.path.length ? i.path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${p}`)).join('').replace(/^\./, '') : '(root)';
		let msg = i.message;
		if (i.code === 'invalid_union_discriminator') msg = `Unknown type. Expected one of: ${(i.options as string[]).join(', ')}`;
		if (i.code === 'invalid_type' && i.received === 'undefined') msg = `Missing required field (expected ${i.expected})`;
		if (i.code === 'unrecognized_keys') msg = `Unknown field(s): ${i.keys.join(', ')}`;
		return `${where}: ${msg}`;
	});

export interface ValidationReport {
	ok: boolean;
	errors: string[];
	warnings: string[];
	info: string[];
	estimatedSeconds?: number;
}

const NO_CLAIMS_NEEDED = new Set(['endCard', 'title']);

export const validateEpisode = (id: string, opts: {raw?: unknown} = {}): ValidationReport => {
	const errors: string[] = [];
	const warnings: string[] = [];
	const info: string[] = [];
	const p = episodePaths(id);

	let raw: unknown = opts.raw;
	if (raw === undefined) {
		if (!fs.existsSync(p.episode)) return {ok: false, errors: [`episode.json not found at ${p.episode}`], warnings, info};
		try {
			raw = JSON.parse(fs.readFileSync(p.episode, 'utf8'));
		} catch (e) {
			return {ok: false, errors: [`episode.json is not valid JSON: ${(e as Error).message}`], warnings, info};
		}
	}
	const parsed = Episode.safeParse(raw);
	if (!parsed.success) return {ok: false, errors: formatZodError(parsed.error), warnings, info};
	const ep = parsed.data;
	if (ep.id !== id) errors.push(`id "${ep.id}" must match the folder name "${id}".`);

	// Research dossier
	let research: Research | null = null;
	const rpath = path.join(p.dir, ep.research.file);
	if (fs.existsSync(rpath)) {
		try {
			const rr = ResearchSchema.safeParse(readJson(rpath));
			if (rr.success) research = rr.data;
			else errors.push(...formatZodError(rr.error).map((e) => `${ep.research.file} → ${e}`));
		} catch (e) {
			errors.push(`${ep.research.file} is not valid JSON: ${(e as Error).message}`);
		}
	} else errors.push(`Research file ${ep.research.file} is missing. Every episode needs a research dossier.`);

	const strict = ep.research.gate === 'strict';
	const gate = (msg: string) => (strict ? errors : warnings).push(msg);
	const claims = new Map(research?.claims.map((c) => [c.id, c]) ?? []);
	const sources = new Set(research?.sources.map((s) => s.id) ?? []);
	if (research) {
		for (const c of research.claims) for (const s of c.sourceIds) if (!sources.has(s)) errors.push(`research claim ${c.id} cites unknown source ${s}.`);
		const pending = research.claims.filter((c) => c.review.status !== 'approved').length;
		if (pending) info.push(`${pending} research claim(s) are awaiting human review (dashboard → Sources).`);
		const rejected = research.claims.filter((c) => c.review.status === 'rejected').map((c) => c.id);
		if (rejected.length) info.push(`Rejected claims: ${rejected.join(', ')}`);
	}

	const seen = new Set<string>();
	let words = 0;
	ep.scenes.forEach((s, i) => {
		const tag = `scene ${i + 1} "${s.id}"`;
		if (seen.has(s.id)) errors.push(`${tag}: duplicate scene id.`);
		seen.add(s.id);

		const {plain} = parseMarkup(s.narration);
		const stars = (s.narration.match(/\*/g) ?? []).length;
		if (stars % 2) warnings.push(`${tag}: unbalanced * emphasis markup in narration.`);
		words += plain.replace(/\[pause[^\]]*\]/g, '').split(/\s+/).filter(Boolean).length;
		if (!plain.trim() && !s.audioFile && s.duration.fixed === undefined && s.duration.min === undefined)
			warnings.push(`${tag}: no narration and no fixed duration — defaults to 2.6 s.`);
		for (const e of s.captions.emphasis) if (!plain.toLowerCase().includes(e.toLowerCase())) warnings.push(`${tag}: emphasis "${e}" does not appear in the narration.`);
		if (s.audioFile && !fs.existsSync(path.join(p.dir, s.audioFile))) errors.push(`${tag}: audioFile ${s.audioFile} not found.`);

		// Claims
		const narrated = plain.trim().length > 0;
		if (narrated && !s.claims.length && !NO_CLAIMS_NEEDED.has(s.visual.type)) gate(`${tag}: narration makes statements but cites no research claims.`);
		for (const cid of s.claims) {
			const c = claims.get(cid);
			if (!c) {
				errors.push(`${tag}: claim ${cid} not found in research.`);
				continue;
			}
			if (c.review.status === 'rejected') errors.push(`${tag}: claim ${cid} was REJECTED in source review.`);
			if (c.status === 'unverified') gate(`${tag}: claim ${cid} is UNVERIFIED ("${c.claim.slice(0, 70)}…").`);
			if (c.status === 'disputed') warnings.push(`${tag}: claim ${cid} is DISPUTED — make sure the narration reflects the uncertainty.`);
			if (c.status === 'allegation') warnings.push(`${tag}: claim ${cid} is an ALLEGATION — narration must not present it as proven.`);
		}

		// Visual-specific rules
		const v = s.visual;
		if (v.type === 'quote') {
			const c = claims.get(v.claimId);
			if (!c) errors.push(`${tag}: quote cites claim ${v.claimId} which does not exist.`);
			else if (c.category !== 'quote' || c.status !== 'verified') errors.push(`${tag}: quotes must cite a VERIFIED claim of category "quote" (got ${c.category}/${c.status}).`);
		}
		if (v.type === 'lineChart' || v.type === 'barChart' || v.type === 'pie' || v.type === 'counter' || v.type === 'comparison' || v.type === 'ticker' || v.type === 'balanceSheet') {
			if (!v.illustrative) {
				if (!v.sourceId) errors.push(`${tag}: ${v.type} shows real figures but has no sourceId. Add one, or set "illustrative": true.`);
				else if (research && !sources.has(v.sourceId)) errors.push(`${tag}: sourceId ${v.sourceId} not found in research sources.`);
				if (v.sourceId && !v.sourceLabel && v.type !== 'ticker' && v.type !== 'balanceSheet') warnings.push(`${tag}: consider a sourceLabel for the on-screen credit.`);
			} else info.push(`${tag}: ${v.type} is ILLUSTRATIVE and will be labelled as such.`);
		}
		if (v.type === 'lineChart') {
			if (!v.data && !v.points?.length) errors.push(`${tag}: lineChart needs "data" (a CSV) or "points".`);
			if (v.points?.length && !v.illustrative && !v.data) warnings.push(`${tag}: inline points on a non-illustrative chart — prefer a CSV in data/ with a cited source.`);
			if (v.data) {
				const fp = path.join(p.dir, v.data.file);
				if (!fs.existsSync(fp)) errors.push(`${tag}: data file ${v.data.file} not found.`);
				else {
					try {
						const rows = loadCsv(fp, v.data.x, v.data.y).filter((r) => (!v.data!.from || String(r.x) >= v.data!.from) && (!v.data!.to || String(r.x) <= v.data!.to));
						if (rows.length < 2) errors.push(`${tag}: data file ${v.data.file} yields fewer than 2 points in range.`);
						for (const a of v.annotations) if (typeof a.x === 'string' && !rows.some((r) => String(r.x) >= a.x)) warnings.push(`${tag}: annotation "${a.label}" (${a.x}) is outside the data range.`);
					} catch (e) {
						errors.push(`${tag}: ${(e as Error).message}`);
					}
				}
			}
		}
		if (v.type === 'image' && !fs.existsSync(path.join(p.dir, v.src))) errors.push(`${tag}: image ${v.src} not found in the episode folder.`);
		if (v.type === 'map') for (const c of v.highlight) if (!knownCountry(c)) warnings.push(`${tag}: map country "${c}" is not a Natural Earth name and will not highlight.`);
		if (v.type === 'headlines' && !v.reconstruction) warnings.push(`${tag}: headlines are not marked as reconstructions — only do this for verbatim, sourced headlines.`);
		if ((v.type === 'newspaper' || v.type === 'document') && !v.reconstruction) warnings.push(`${tag}: ${v.type} is not marked as a reconstruction.`);
	});

	// Thumbnail honesty
	const th = ep.thumbnail;
	if (th.figure) {
		if (!th.figureClaim) gate('thumbnail: "figure" must be backed by "figureClaim" so the thumbnail cannot mislead.');
		else {
			const c = claims.get(th.figureClaim);
			if (!c) errors.push(`thumbnail: figureClaim ${th.figureClaim} not found in research.`);
			else if (c.status !== 'verified') gate(`thumbnail: figureClaim ${th.figureClaim} is ${c.status}, not verified.`);
		}
	}
	if (th.image && !fs.existsSync(path.join(p.dir, th.image))) errors.push(`thumbnail: image ${th.image} not found.`);

	const est = words / 2.55 + ep.scenes.length * 0.55;
	if (est < 35) warnings.push(`Estimated runtime ${est.toFixed(0)} s is short for the 40–65 s target.`);
	if (est > 70) warnings.push(`Estimated runtime ${est.toFixed(0)} s exceeds the 40–65 s target.`);
	info.push(`${ep.scenes.length} scenes · ~${words} words · estimated ${est.toFixed(0)} s`);

	return {ok: errors.length === 0, errors, warnings, info, estimatedSeconds: est};
};
