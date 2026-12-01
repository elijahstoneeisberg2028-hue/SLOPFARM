/**
 * FEATURE: Packaging — title options, cover frames/thumbnail concepts, loop analysis and publish kit.
 * Owner: QC/packaging workstream. Artefacts: episodes/<id>/lab/{packaging.json,covers/,publish/}.
 *
 * Titles and thumbnail concepts are generated from usable research claims only
 * (intel/titles.ts, intel/covers.ts) and fact-checked; cover frames are
 * rendered as stills from the Episode composition into lab/covers/. Thumbnail
 * concepts are stored as overrides of episode.thumbnail and are NOT rendered:
 * pipeline/render.ts renders thumbnails only from the episode itself into
 * thumbnail/ (no override/output parameters), and episode.json is never written
 * here. Editor and AI options survive regeneration.
 */
import fs from 'node:fs';
import path from 'node:path';
import {z} from 'zod';
import {CoverOption, Packaging, TitleOption, TitleStrategy, type LoopAnalysis, type Provenance, type Selection} from '../../intel/schema';
import {analyzeLoop as analyzeLoopFor} from '../../intel/loop';
import {coverCandidates, evaluateCover, thumbnailConcepts} from '../../intel/covers';
import {evaluateTitle, generateTitles, normaliseTitle, recommendTitle, titlePrompt} from '../../intel/titles';
import {nowIso, shortHash, stripMarkup} from '../../intel/text';
import type {StoryContext} from '../../intel/context';
import {PipelineError, log} from '../log';
import {EPISODES, episodePaths, readJson, rel} from '../paths';
import {loadEpisode, loadResearch} from '../episodes';
import {descriptionText} from '../reports';
import {labPaths} from './paths';
import {readModelOr, writeFileAtomic, writeModel} from './store';
import {loadStoryContext} from './load';
import {loadHookSet} from './hooks';
import {briefMarkdown, generateStructured, writeBrief} from './ai';

/** The episode's packaging (empty when none has been prepared yet). */
export function loadPackaging(id: string): Packaging {
	return readModelOr(labPaths(id).packaging, Packaging, () => Packaging.parse({episodeId: id, updatedAt: new Date().toISOString()}), {model: 'Packaging'});
}

const savePackaging = (pkg: Packaging): Packaging => writeModel(labPaths(pkg.episodeId).packaging, Packaging, {...pkg, updatedAt: nowIso()});

/** AI response shape for titles (titlePrompt asks for exactly this). */
export const AiTitles = z.object({
	titles: z.array(z.object({text: z.string().min(1), strategy: TitleStrategy, claims: z.array(z.string()).default([]), rationale: z.string().optional()})),
});

/** Titles of the other episodes in the library (for uniqueness). */
export function otherEpisodeTitles(id: string): string[] {
	if (!fs.existsSync(EPISODES)) return [];
	const out: string[] = [];
	for (const d of fs.readdirSync(EPISODES, {withFileTypes: true})) {
		if (!d.isDirectory() || d.name === id) continue;
		try {
			const t = readJson<{meta?: {title?: string}}>(path.join(EPISODES, d.name, 'episode.json')).meta?.title;
			if (typeof t === 'string' && t.trim()) out.push(t.trim());
		} catch {
			/* not an episode */
		}
	}
	return out;
}

/** Text of the selected (else recommended, else first) hook, or the episode's opening line. */
function hookTextOf(id: string, ctx: StoryContext): string {
	try {
		const set = loadHookSet(id);
		const hid = set.selection?.id ?? set.recommendation?.hookId;
		const h = set.hooks.find((x) => x.id === hid);
		if (h) return stripMarkup(h.text);
	} catch {
		/* no hook set */
	}
	return ctx.scenes.find((s) => s.hasNarration)?.text ?? ctx.episode.meta.hook ?? '';
}

/** Re-evaluate every title (against the others and other episodes' titles). */
function evaluateAllTitles(titles: TitleOption[], ctx: StoryContext, episodeTitles: string[]): TitleOption[] {
	return titles.map((t) => ({...t, evaluation: evaluateTitle(t, ctx, {options: titles, episodeTitles})}));
}

/** Recommended title, cover frame and thumbnail concept (best eligible by total), or null each. */
export function packagingRecommendations(pkg: Packaging): {title: TitleOption | null; cover: CoverOption | null; thumbnail: CoverOption | null} {
	const best = (kind: 'frame' | 'thumbnail') =>
		pkg.covers
			.filter((c) => c.kind === kind && c.evaluation?.eligible && c.status !== 'rejected')
			.sort((a, b) => b.evaluation!.total - a.evaluation!.total || (a.time ?? 0) - (b.time ?? 0))[0] ?? null;
	return {title: recommendTitle(pkg.titles), cover: best('frame'), thumbnail: best('thumbnail')};
}

/** Title an upload would use: the selected one, else the recommended one, else episode.meta.title. */
export function chosenTitle(pkg: Packaging, fallback: string): {text: string; option: TitleOption | null; selected: boolean} {
	const sel = pkg.selection.title ? pkg.titles.find((t) => t.id === pkg.selection.title!.id) : undefined;
	if (sel) return {text: sel.text, option: sel, selected: true};
	const rec = recommendTitle(pkg.titles);
	return rec ? {text: rec.text, option: rec, selected: false} : {text: fallback, option: null, selected: false};
}

const coverFile = (time: number) => `cover-${time.toFixed(2)}.jpg`;

/** Generate/evaluate title options, cover frames (`covers`) and thumbnail concepts (`thumbnails`), plus loop analysis. */
export async function preparePackaging(id: string, opts?: {ai?: boolean; covers?: boolean; thumbnails?: boolean}): Promise<Packaging> {
	const ctx = loadStoryContext(id);
	const existing = loadPackaging(id);
	const notes: string[] = [];
	let hooks: ReturnType<typeof loadHookSet>['hooks'] = [];
	try {
		hooks = loadHookSet(id).hooks;
	} catch {
		hooks = [];
	}

	// ---- titles: fresh auto options + kept editor/AI/imported/selected ones
	const selectedIds = new Set([existing.selection.title?.id, existing.selection.cover?.id, existing.selection.thumbnail?.id].filter((x): x is string => !!x));
	const fresh = generateTitles(ctx, {hooks});
	const prevById = new Map(existing.titles.map((t) => [t.id, t]));
	let titles: TitleOption[] = fresh.map((t) => ({...t, status: prevById.get(t.id)?.status ?? t.status, createdAt: prevById.get(t.id)?.createdAt ?? t.createdAt}));
	const keys = new Set(titles.map((t) => normaliseTitle(t.text)));
	for (const t of existing.titles) {
		if (t.source === 'auto' && !selectedIds.has(t.id)) continue;
		if (keys.has(normaliseTitle(t.text)) && t.source === 'auto') continue;
		if (titles.some((x) => x.id === t.id)) continue;
		titles.push(t);
		keys.add(normaliseTitle(t.text));
	}

	if (opts?.ai) {
		const {system, prompt} = titlePrompt(ctx);
		const importHint = `Save the reply as JSON and import it with:\n\n    npm run it -- package ${id} import-titles <response.json>\n\nEvery title is fact-checked against research.json; unsupported ones are kept but marked ineligible.`;
		try {
			const res = await generateStructured({task: `titles-${id}`, system, prompt, schema: AiTitles, episodeId: id, importHint, maxTokens: 4000});
			const added = mergeImported(titles, res.data.titles, 'ai', ctx);
			titles = added.titles;
			notes.push(`AI (${res.model}) proposed ${res.data.titles.length} title(s); ${added.added} new.`);
		} catch (e) {
			const msg = (e as Error).message;
			if (/^manual provider/.test(msg)) notes.push(msg);
			else {
				const file = writeBrief({episodeId: id}, `titles-${id}`, briefMarkdown({task: `titles-${id}`, system, prompt, schema: AiTitles, importHint}));
				notes.push(`AI unavailable (${msg}) — brief written to ${rel(file)}.`);
			}
			log.warn(notes[notes.length - 1]);
		}
	}
	titles = evaluateAllTitles(titles, ctx, otherEpisodeTitles(id));

	// ---- covers: frame candidates (+ stills) and thumbnail concepts
	const hookText = hookTextOf(id, ctx);
	const createdAt = nowIso();
	const covers: CoverOption[] = [];
	const candidates = coverCandidates(ctx);
	let renderOk = opts?.covers !== false;
	if (!renderOk) notes.push('Cover stills not rendered (--no-covers).');
	const lp = labPaths(id);
	for (const c of candidates) {
		const cid = `cv-${c.time.toFixed(2).replace('.', '_')}`;
		let file: string | undefined;
		const out = path.join(lp.coversDir, coverFile(c.time));
		if (renderOk) {
			try {
				const {renderEpisodeFrame} = await import('../render');
				log.info(`Cover still @ ${c.time.toFixed(2)} s (${c.sceneId})…`);
				await renderEpisodeFrame(ctx.episode, Math.round(c.time * ctx.fps), out, 0.5);
				file = path.relative(episodePaths(id).dir, out).split(path.sep).join('/');
			} catch (e) {
				renderOk = false;
				notes.push(`Cover stills skipped: the Remotion bundle could not render (${(e as Error).message.split('\n')[0]}).`);
				log.warn(notes[notes.length - 1]);
			}
		} else if (fs.existsSync(out)) file = path.relative(episodePaths(id).dir, out).split(path.sep).join('/');
		const opt: CoverOption = {
			id: cid,
			kind: 'frame',
			time: c.time,
			sceneId: c.sceneId,
			...(file ? {file} : {}),
			centralVisual: c.centralVisual,
			...(c.text ? {text: c.text} : {}),
			strategy: c.strategy,
			rationale: c.rationale,
			claims: c.claims,
			status: 'candidate',
			createdAt,
		};
		covers.push({...opt, evaluation: evaluateCover(opt, ctx, {hookText, captionWords: c.captionWords})});
	}
	if (opts?.thumbnails !== false) {
		const tin = titles.filter((t) => t.evaluation).map((t) => ({text: t.text, claims: t.claims, eligible: t.evaluation!.eligible, total: t.evaluation!.total}));
		for (const tc of thumbnailConcepts(ctx, tin)) {
			const opt: CoverOption = {id: tc.id, kind: 'thumbnail', thumbnail: tc.overrides, centralVisual: `${tc.overrides.layout} layout${tc.overrides.figure ? ` · ${tc.overrides.figure}` : ''}`, text: tc.overrides.headline, strategy: tc.strategy, rationale: tc.rationale, claims: tc.claims, status: 'candidate', createdAt};
			covers.push({...opt, evaluation: evaluateCover(opt, ctx, {hookText})});
		}
		notes.push('Thumbnail concepts are stored as overrides (not rendered): pipeline/render.ts renders thumbnails only from episode.json.');
	}
	const prevCovers = new Map(existing.covers.map((c) => [c.id, c]));
	for (const c of covers) {
		const prev = prevCovers.get(c.id);
		if (prev) {
			c.status = prev.status;
			c.createdAt = prev.createdAt;
		}
	}
	for (const c of existing.covers) {
		if (covers.some((x) => x.id === c.id)) continue;
		if (c.status === 'selected' || selectedIds.has(c.id) || c.status === 'shortlisted') covers.push(c);
	}

	const pkg = savePackaging({...existing, titles, covers, loop: analyzeLoopFor(ctx), notes: notes.join('\n') || undefined});
	const rec = packagingRecommendations(pkg);
	log.ok(`Packaging · ${titles.length} titles (${titles.filter((t) => t.evaluation?.eligible).length} eligible) · ${covers.filter((c) => c.kind === 'frame').length} cover frames · ${covers.filter((c) => c.kind === 'thumbnail').length} thumbnail concepts · loop ${pkg.loop?.score ?? '—'}/100`);
	if (rec.title) log.info(`Recommended title: "${rec.title.text}" (${rec.title.evaluation?.total}/100)`);
	return pkg;
}

/** Merge imported titles (AI/imported/editor) into the list; unknown claim ids are dropped from the claims (the evaluation flags the facts). */
function mergeImported(titles: TitleOption[], items: Array<{text: string; strategy: TitleStrategy; claims?: string[]; rationale?: string}>, source: Provenance, ctx: StoryContext): {titles: TitleOption[]; added: number} {
	const out = [...titles];
	const keys = new Set(out.map((t) => normaliseTitle(t.text)));
	let added = 0;
	for (const it of items) {
		const text = stripMarkup(it.text).trim();
		const key = normaliseTitle(text);
		if (!key || keys.has(key)) continue;
		keys.add(key);
		out.push(TitleOption.parse({id: `ti-${source}-${shortHash(key)}`, text, strategy: it.strategy, claims: it.claims ?? [], source, rationale: it.rationale, createdAt: nowIso()}));
		added++;
	}
	void ctx;
	return {titles: out, added};
}

/** Import titles from a JSON file ({titles: [...]} or an array; e.g. an AI brief response) and evaluate them. */
export function importTitles(id: string, file: string): Packaging {
	if (!fs.existsSync(file)) throw new PipelineError(`File not found: ${file}`);
	let raw: unknown;
	try {
		raw = JSON.parse(fs.readFileSync(file, 'utf8'));
	} catch (e) {
		throw new PipelineError(`Invalid JSON in ${file}`, [(e as Error).message]);
	}
	const parsed = AiTitles.safeParse(Array.isArray(raw) ? {titles: raw} : raw);
	if (!parsed.success) throw new PipelineError('Titles file does not match {titles: [{text, strategy, claims}]}', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
	const ctx = loadStoryContext(id);
	const pkg = loadPackaging(id);
	const merged = mergeImported(pkg.titles, parsed.data.titles, 'imported', ctx);
	return savePackaging({...pkg, titles: evaluateAllTitles(merged.titles, ctx, otherEpisodeTitles(id))});
}

/** Add a title option and evaluate it. */
export function addTitle(id: string, input: {text: string; strategy: TitleStrategy; claims?: string[]; source?: Provenance; rationale?: string}): Packaging {
	const text = stripMarkup(input.text ?? '').trim();
	if (!text) throw new PipelineError('Title text is empty.');
	const strategy = TitleStrategy.safeParse(input.strategy);
	if (!strategy.success) throw new PipelineError(`Unknown title strategy "${input.strategy}".`, [`Use one of: ${TitleStrategy.options.join(', ')}`]);
	const ctx = loadStoryContext(id);
	const unknown = (input.claims ?? []).filter((c) => !ctx.claimById.has(c));
	if (unknown.length) throw new PipelineError(`Unknown claim id(s): ${unknown.join(', ')}`);
	const pkg = loadPackaging(id);
	const key = normaliseTitle(text);
	if (pkg.titles.some((t) => normaliseTitle(t.text) === key)) throw new PipelineError(`A title "${text}" already exists.`);
	const source = input.source ?? 'editor';
	const option = TitleOption.parse({id: `ti-${source}-${shortHash(key)}`, text, strategy: strategy.data, claims: input.claims ?? [], source, rationale: input.rationale, createdAt: nowIso()});
	const titles = evaluateAllTitles([...pkg.titles, option], ctx, otherEpisodeTitles(id));
	const saved = savePackaging({...pkg, titles});
	const ev = saved.titles.find((t) => t.id === option.id)?.evaluation;
	(ev?.eligible ? log.ok : log.warn)(`Title added: "${text}" — ${ev?.explanation ?? ''}`);
	return saved;
}

/** Select a title, cover frame or thumbnail concept. */
export function selectPackaging(id: string, what: 'title' | 'cover' | 'thumbnail', optionId: string, opts?: {by?: string; reason?: string}): Packaging {
	if (!['title', 'cover', 'thumbnail'].includes(what)) throw new PipelineError(`Select "title", "cover" or "thumbnail" (got "${what}").`);
	const pkg = loadPackaging(id);
	const rec = packagingRecommendations(pkg);
	const selection: Selection = {id: optionId, by: opts?.by ?? 'editor', at: nowIso(), ...(opts?.reason ? {reason: opts.reason} : {}), override: false};
	if (what === 'title') {
		const t = pkg.titles.find((x) => x.id === optionId);
		if (!t) throw new PipelineError(`No title option "${optionId}".`, pkg.titles.slice(0, 12).map((x) => `${x.id}  ${x.text}`));
		if (t.evaluation && !t.evaluation.eligible) throw new PipelineError(`Title "${t.text}" is ineligible and cannot be selected.`, t.evaluation.flags.filter((f) => f.severity === 'critical').map((f) => f.message));
		selection.override = !!rec.title && rec.title.id !== optionId;
		const titles = pkg.titles.map((x) => ({...x, status: x.id === optionId ? ('selected' as const) : x.status === 'selected' ? ('candidate' as const) : x.status}));
		return savePackaging({...pkg, titles, selection: {...pkg.selection, title: selection}});
	}
	const kind = what === 'cover' ? 'frame' : 'thumbnail';
	const c = pkg.covers.find((x) => x.id === optionId && x.kind === kind);
	if (!c) throw new PipelineError(`No ${what} option "${optionId}".`, pkg.covers.filter((x) => x.kind === kind).map((x) => `${x.id}  ${x.centralVisual}`));
	if (c.evaluation && !c.evaluation.eligible) throw new PipelineError(`This ${what} is ineligible and cannot be selected.`, c.evaluation.flags.filter((f) => f.severity === 'critical').map((f) => f.message));
	const recId = (what === 'cover' ? rec.cover : rec.thumbnail)?.id;
	selection.override = !!recId && recId !== optionId;
	const covers = pkg.covers.map((x) => (x.kind !== kind ? x : {...x, status: x.id === optionId ? ('selected' as const) : x.status === 'selected' ? ('candidate' as const) : x.status}));
	return savePackaging({...pkg, covers, selection: {...pkg.selection, [what]: selection}});
}

/** Judge whether the ending loops naturally into the opening (also stored in lab/packaging.json). */
export function analyzeLoop(id: string): LoopAnalysis {
	const loop = analyzeLoopFor(loadStoryContext(id));
	if (fs.existsSync(labPaths(id).packaging)) savePackaging({...loadPackaging(id), loop});
	return loop;
}

/** One publish-checklist line. */
export interface ChecklistItem {
	id: string;
	label: string;
	ok: boolean;
	detail: string;
	/** How to fix it when not ok. */
	fix?: string;
}

/** lab/publish/metadata.json. */
export interface PublishMetadata {
	episodeId: string;
	preparedAt: string;
	title: string;
	titleSource: 'selected' | 'recommended' | 'episode';
	description: string;
	tags: string[];
	language: string;
	video: string | null;
	captions: string | null;
	cover: {time: number; file: string | null; optionId: string; selected: boolean} | null;
	thumbnail: {file: string | null; optionId: string | null; overrides: Record<string, unknown> | null};
	checklist: ChecklistItem[];
	ready: boolean;
}

const relTo = (dir: string, f: string) => path.relative(dir, f).split(path.sep).join('/');

/** Assemble the upload kit (video, cover, title, description with sources, tags) in lab/publish/. */
export async function preparePublish(id: string): Promise<{dir: string; files: string[]}> {
	const ep = loadEpisode(id);
	const p = episodePaths(id);
	const lp = labPaths(id);
	let research: ReturnType<typeof loadResearch> | null = null;
	try {
		research = loadResearch(id, ep.research.file);
	} catch {
		research = null;
	}
	const pkg = loadPackaging(id);
	const rec = packagingRecommendations(pkg);
	const chosen = chosenTitle(pkg, ep.meta.title);
	const description = descriptionText({...ep, meta: {...ep.meta, title: chosen.text}}, research);
	const video = fs.existsSync(p.video) ? relTo(p.dir, p.video) : null;
	const srt = path.join(p.subtitles, `${id}.srt`);
	const captions = fs.existsSync(srt) ? relTo(p.dir, srt) : null;
	const selCover = pkg.selection.cover ? pkg.covers.find((c) => c.id === pkg.selection.cover!.id) : undefined;
	const cover = selCover ?? rec.cover;
	const selThumb = pkg.selection.thumbnail ? pkg.covers.find((c) => c.id === pkg.selection.thumbnail!.id) : undefined;
	const thumbFile = path.join(p.thumbnail, 'thumbnail.jpg');

	const checklist: ChecklistItem[] = [];
	const add = (item: ChecklistItem) => checklist.push(item);
	let qc: {passed?: boolean; checkedAt?: string; critical?: unknown[]} | null = null;
	try {
		qc = fs.existsSync(p.qcJson) ? readJson(p.qcJson) : null;
	} catch {
		qc = null;
	}
	add({id: 'qc', label: 'QC passed', ok: !!qc?.passed, detail: qc ? `${qc.passed ? 'passed' : 'failed'} · ${qc.checkedAt ?? ''}${Array.isArray(qc.critical) ? ` · ${qc.critical.length} critical` : ''}` : 'no QC report', fix: `Run \`npm run it -- qc ${id}\` and resolve every critical finding.`});
	const used = new Set(ep.scenes.flatMap((s) => s.claims));
	if (ep.thumbnail.figureClaim) used.add(ep.thumbnail.figureClaim);
	const cited = research?.claims.filter((c) => used.has(c.id)) ?? [];
	const pending = cited.filter((c) => c.review.status !== 'approved');
	add({id: 'claims', label: 'Cited claims approved by a human', ok: !!research && pending.length === 0, detail: research ? `${cited.length - pending.length}/${cited.length} approved${pending.length ? ` · pending: ${pending.slice(0, 8).map((c) => c.id).join(', ')}${pending.length > 8 ? '…' : ''}` : ''}` : 'research.json missing', fix: 'Approve sources in Dashboard → Sources (research.json review.status).'});
	add({id: 'title', label: 'Title selected', ok: chosen.selected, detail: chosen.selected ? `"${chosen.text}"` : chosen.option ? `not selected — recommended "${chosen.text}"` : `no options — falls back to "${ep.meta.title}"`, fix: `npm run it -- package ${id} select title <optionId>`});
	add({id: 'title-accurate', label: 'Title fully supported by research', ok: !chosen.option || !!chosen.option.evaluation?.eligible, detail: chosen.option?.evaluation?.explanation ?? 'episode title (not evaluated — run package)', fix: 'Pick an eligible title; every fact must be backed by a verified claim.'});
	add({id: 'cover', label: 'Cover frame selected', ok: !!selCover, detail: selCover ? `${selCover.time?.toFixed(2)} s · ${selCover.centralVisual}` : rec.cover ? `not selected — recommended ${rec.cover.time?.toFixed(2)} s (${rec.cover.centralVisual})` : 'no cover candidates', fix: `npm run it -- package ${id} select cover <optionId>`});
	add({id: 'thumbnail', label: 'Thumbnail ready', ok: fs.existsSync(thumbFile) || !!selThumb, detail: selThumb ? `concept ${selThumb.id} (${selThumb.centralVisual}) — apply it to episode.thumbnail and run thumbnail` : fs.existsSync(thumbFile) ? relTo(p.dir, thumbFile) : 'thumbnail/thumbnail.jpg missing', fix: `npm run it -- thumbnail ${id}`});
	const loop = pkg.loop ?? analyzeLoopFor(loadStoryContext(id));
	add({id: 'loop', label: 'Loop ending checked', ok: loop.natural || loop.closure >= 0.6, detail: loop.verdict, fix: 'Strengthen the final line from existing claims (see Packaging → Loop).'});
	add({id: 'video', label: 'Master video rendered', ok: !!video, detail: video ?? 'not rendered', fix: `npm run it -- render ${id}`});
	add({id: 'captions', label: 'Caption file (SRT)', ok: !!captions, detail: captions ?? 'subtitles missing', fix: `npm run it -- subtitles ${id}`});

	const meta: PublishMetadata = {
		episodeId: id,
		preparedAt: nowIso(),
		title: chosen.text,
		titleSource: chosen.selected ? 'selected' : chosen.option ? 'recommended' : 'episode',
		description,
		tags: ep.meta.tags,
		language: ep.meta.language,
		video,
		captions,
		cover: cover && cover.time !== undefined ? {time: cover.time, file: cover.file ?? null, optionId: cover.id, selected: !!selCover} : null,
		thumbnail: {file: fs.existsSync(thumbFile) ? relTo(p.dir, thumbFile) : null, optionId: selThumb?.id ?? null, overrides: (selThumb?.thumbnail as Record<string, unknown> | undefined) ?? null},
		checklist,
		ready: checklist.every((c) => c.ok),
	};
	const dir = lp.publishDir;
	const files = [path.join(dir, 'metadata.json'), path.join(dir, 'checklist.md'), path.join(dir, 'description.txt')];
	writeFileAtomic(files[0], JSON.stringify(meta, null, 2) + '\n');
	writeFileAtomic(files[1], checklistMarkdown(ep.meta.title, meta));
	writeFileAtomic(files[2], description);
	(meta.ready ? log.ok : log.warn)(`Publish kit → ${rel(dir)} · ${checklist.filter((c) => c.ok).length}/${checklist.length} checks ✓`);
	return {dir, files};
}

/** lab/publish/checklist.md. */
export function checklistMarkdown(episodeTitle: string, m: PublishMetadata): string {
	return [
		`# Publish checklist — ${episodeTitle}`,
		'',
		`- Prepared: ${m.preparedAt}`,
		`- Title (${m.titleSource}): **${m.title}**`,
		`- Video: ${m.video ?? '—'} · Captions: ${m.captions ?? '—'}`,
		`- Cover frame: ${m.cover ? `${m.cover.time.toFixed(2)} s${m.cover.file ? ` → ${m.cover.file}` : ''}${m.cover.selected ? '' : ' (recommended, not selected)'}` : '—'}`,
		`- Status: **${m.ready ? 'READY' : 'NOT READY'}**`,
		'',
		...m.checklist.map((c) => `- ${c.ok ? '✓' : '✗'} **${c.label}** — ${c.detail}${c.ok || !c.fix ? '' : `\n  - Fix: ${c.fix}`}`),
		'',
		'Discovery surfaces: the Shorts feed shows the video\'s first frames (not the thumbnail); the channel page, search and browse show the title and cover.',
		'',
	].join('\n');
}

/** The prepared publish kit (metadata + checklist markdown), or null when not prepared. */
export function loadPublish(id: string): {metadata: PublishMetadata; checklist: string} | null {
	const dir = labPaths(id).publishDir;
	const mf = path.join(dir, 'metadata.json');
	if (!fs.existsSync(mf)) return null;
	const cf = path.join(dir, 'checklist.md');
	return {metadata: readJson<PublishMetadata>(mf), checklist: fs.existsSync(cf) ? fs.readFileSync(cf, 'utf8') : ''};
}
