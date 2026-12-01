/**
 * FEATURE: YouTube upload with approval gates.
 *
 * Before anything is sent the episode must pass every gate (uploadGates): master video rendered,
 * the latest QC report passed (with categories — the current QC), every research claim the
 * episode cites approved by a human, a title selected (or the recommended one confirmed), and
 * the channel connected. Then:
 *  - videos.insert as a resumable upload (POST …/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status,
 *    then PUT 8 MiB chunks with Content-Range; 308 = continue; 5xx / network errors are retried after asking the
 *    session how much arrived). Quota (verified 2026-11-30, developers.google.com/youtube/v3/docs/videos/insert):
 *    1 unit in the separate "Video Uploads" bucket, 100 uploads per day by default (own bucket since 1 Jun 2026).
 *  - status: privacyStatus, publishAt (only allowed with privacyStatus "private"; YouTube publishes it then),
 *    selfDeclaredMadeForKids=false, containsSyntheticMedia (A/S disclosure; settings.youtube, default false).
 *  - snippet: title ≤ 100 chars, description ≤ 5000 bytes, no "<" or ">", tags ≤ 500 chars total, categoryId 27 (Education).
 *  - captions.insert with the episode .srt (multipart; 400 quota units; needs youtube.force-ssl) — failure is not fatal.
 *  - lab/publish/youtube.json is written as soon as the video exists (never re-uploaded unless `force`),
 *    and a VideoRecord linked to the episode is created for the analytics system.
 *
 * Private lock: from 28 Jul 2020 Google locked uploads from unverified API projects (created after that date) to
 * Private until a compliance audit. The YouTube Data API revision history (2 Nov 2026) says such uploads "are no
 * longer restricted to private viewing mode". If YouTube still returns "private" for a public/unlisted request we
 * record `privacyLocked` and explain it.
 */
import fs from 'node:fs';
import path from 'node:path';
import {z} from 'zod';
import {PipelineError, log} from '../../log';
import {episodePaths, readJson, rel} from '../../paths';
import {loadEpisode, loadResearch} from '../../episodes';
import {getVideo, upsertVideo} from '../analytics';
import {chosenTitle, loadPackaging, loadPublish, preparePublish} from '../packaging';
import {labPaths, workspacePaths} from '../paths';
import {loadSettings, writeFileAtomic} from '../store';
import {getAccessToken, googleEndpoint, googleError, googleFetch, youtubeStatus} from './auth';

export type Privacy = 'private' | 'unlisted' | 'public';
export const PRIVACY: Privacy[] = ['private', 'unlisted', 'public'];

/** One line of the pre-upload checklist. */
export interface UploadGate {
	id: 'video' | 'qc' | 'claims' | 'title' | 'connection';
	label: string;
	ok: boolean;
	detail: string;
	/** What to do when not ok, in plain English. */
	fix?: string;
}

/** lab/publish/youtube.json. */
export const YouTubeUpload = z.object({
	version: z.literal(1).default(1),
	episodeId: z.string(),
	videoId: z.string(),
	url: z.string(),
	title: z.string(),
	/** Privacy YouTube reports after the upload. */
	privacy: z.enum(['private', 'unlisted', 'public']),
	requestedPrivacy: z.enum(['private', 'unlisted', 'public']),
	publishAt: z.string().optional(),
	uploadedAt: z.string(),
	/** status.uploadStatus from YouTube (uploaded, processed, …). */
	status: z.string(),
	/** True when YouTube kept the video private although public/unlisted was requested. */
	privacyLocked: z.boolean().optional(),
	captions: z.object({status: z.enum(['uploaded', 'failed', 'skipped']), id: z.string().optional(), message: z.string().optional()}).optional(),
});
export type YouTubeUpload = z.infer<typeof YouTubeUpload>;

/** Options of uploadEpisode. */
export interface UploadOptions {
	privacy: Privacy;
	/** ISO date-time; schedules the video (forces privacy "private" until then). */
	publishAt?: string;
	dryRun?: boolean;
	/** Upload again even though lab/publish/youtube.json exists (creates a second video). */
	force?: boolean;
	/** Use the recommended title when none is selected (explicit confirmation). */
	useRecommendedTitle?: boolean;
	onProgress?: (p: {sent: number; total: number; fraction: number}) => void;
	/** Bytes per chunk (multiple of 256 KiB). Default 8 MiB. */
	chunkSize?: number;
	/** Base delay of the retry back-off (ms). Default 1000. */
	retryDelayMs?: number;
}

/** What a dry run returns (exactly what would be sent). */
export interface UploadPreview {
	dryRun: true;
	wouldUpload: boolean;
	gates: UploadGate[];
	existing: YouTubeUpload | null;
	request: {
		method: 'POST';
		url: string;
		headers: Record<string, string>;
		body: {snippet: Record<string, unknown>; status: Record<string, unknown>};
		file: {path: string; bytes: number; mimeType: string};
		captions: {url: string; snippet: Record<string, unknown>; file: string} | null;
	};
	notes: string[];
}

/** Result of a real upload. */
export interface UploadResult {
	dryRun: false;
	record: YouTubeUpload;
	warnings: string[];
}

const ytPath = (id: string) => path.join(labPaths(id).publishDir, 'youtube.json');

/** The upload record (lab/publish/youtube.json), or null when the episode was never uploaded. */
export function loadUploadRecord(id: string): YouTubeUpload | null {
	const f = ytPath(id);
	if (!fs.existsSync(f)) return null;
	const r = YouTubeUpload.safeParse(readJson(f));
	return r.success ? r.data : null;
}

const saveUploadRecord = (rec: YouTubeUpload) => writeFileAtomic(ytPath(rec.episodeId), JSON.stringify(YouTubeUpload.parse(rec), null, 2) + '\n');

/* ================================================================ gates */

/** Evaluate every pre-upload gate. `ready` = all gates ok (including the connection). */
export function uploadGates(id: string, opts: {useRecommendedTitle?: boolean} = {}): {gates: UploadGate[]; ready: boolean; title: {text: string; source: 'selected' | 'recommended' | 'episode'}} {
	const ep = loadEpisode(id);
	const p = episodePaths(id);
	const gates: UploadGate[] = [];

	// 1. master video
	const videoOk = fs.existsSync(p.video) && fs.statSync(p.video).size > 0;
	gates.push({id: 'video', label: 'Final video rendered', ok: videoOk, detail: videoOk ? `${rel(p.video).replace(/\\/g, '/')} (${(fs.statSync(p.video).size / 1048576).toFixed(1)} MB)` : 'No final video yet.', fix: `Render the episode first (Episode → Render, or \`npm run it -- render ${id}\`).`});

	// 2. latest QC report: passed, current format (categories), not older than the video
	let qcOk = false;
	let qcDetail = 'No quality-check report yet.';
	let qcFix = `Run the quality check (Episode → QC, or \`npm run it -- qc ${id}\`).`;
	if (fs.existsSync(p.qcJson)) {
		try {
			const qc = readJson<{passed?: boolean; checkedAt?: string; categories?: Record<string, unknown>; critical?: unknown[]}>(p.qcJson);
			const hasCats = !!qc.categories && typeof qc.categories === 'object' && Object.keys(qc.categories).length > 0;
			const stale = videoOk && qc.checkedAt && Date.parse(qc.checkedAt) + 1000 < fs.statSync(p.video).mtimeMs;
			if (!hasCats) qcDetail = 'The quality-check report is from an older version of the studio (no categories).';
			else if (stale) qcDetail = `The video was rendered again after the last quality check (${qc.checkedAt}).`;
			else if (!qc.passed) {
				qcDetail = `The last quality check failed${Array.isArray(qc.critical) ? ` with ${qc.critical.length} critical problem(s)` : ''}.`;
				qcFix = 'Open Episode → QC, fix every critical problem, then run the quality check again.';
			} else {
				qcOk = true;
				qcDetail = `Passed ${qc.checkedAt ?? ''}`.trim();
			}
			if (!hasCats || stale) qcFix = `Run the quality check again (Episode → QC, or \`npm run it -- qc ${id}\`).`;
		} catch {
			qcDetail = 'The quality-check report could not be read.';
		}
	}
	gates.push({id: 'qc', label: 'Quality check passed', ok: qcOk, detail: qcDetail, fix: qcFix});

	// 3. every cited claim approved by a human
	let research: ReturnType<typeof loadResearch> = null;
	try {
		research = loadResearch(id, ep.research.file);
	} catch {
		research = null;
	}
	const used = new Set(ep.scenes.flatMap((s) => s.claims));
	if (ep.thumbnail.figureClaim) used.add(ep.thumbnail.figureClaim);
	const cited = research?.claims.filter((c) => used.has(c.id)) ?? [];
	const pendingIds = cited.filter((c) => c.review.status !== 'approved').map((c) => c.id);
	const missingIds = [...used].filter((u) => !cited.some((c) => c.id === u));
	const claimsOk = !!research && pendingIds.length === 0 && missingIds.length === 0;
	gates.push({
		id: 'claims',
		label: 'Every fact approved by you',
		ok: claimsOk,
		detail: !research ? 'research.json is missing or invalid.' : claimsOk ? `${cited.length}/${cited.length} cited claims approved` : `${cited.length - pendingIds.length}/${cited.length} approved · waiting for approval: ${pendingIds.join(', ')}${missingIds.length ? ` · cited but not in research.json: ${missingIds.join(', ')}` : ''}`,
		fix: missingIds.length ? 'Every scene may only cite claims that exist in research.json — fix the script.' : `Approve them in the Sources tab: ${pendingIds.join(', ')}.`,
	});

	// 4. title
	const pkg = loadPackaging(id);
	const chosen = chosenTitle(pkg, ep.meta.title);
	const eligible = !chosen.option || !!chosen.option.evaluation?.eligible;
	let titleOk = false;
	let titleDetail = '';
	let source: 'selected' | 'recommended' | 'episode' = chosen.selected ? 'selected' : chosen.option ? 'recommended' : 'episode';
	if (chosen.selected && eligible) {
		titleOk = true;
		titleDetail = `"${chosen.text}" (selected)`;
	} else if (chosen.selected) titleDetail = `"${chosen.text}" is selected but no longer fully supported by the research.`;
	else if (chosen.option && opts.useRecommendedTitle && eligible) {
		titleOk = true;
		titleDetail = `"${chosen.text}" (recommended — you confirmed it)`;
	} else if (chosen.option) titleDetail = `No title selected. Recommended: "${chosen.text}".`;
	else {
		titleDetail = 'No title options yet.';
		source = 'episode';
	}
	gates.push({id: 'title', label: 'Title chosen', ok: titleOk, detail: titleDetail, fix: chosen.option ? `Pick a title in the Packaging tab (Titles → Select), or tick "Use the recommended title" (CLI: --use-recommended-title).` : 'Open the Packaging tab and click "Prepare packaging" to get title options, then select one.'});

	// 5. connection
	const st = youtubeStatus();
	gates.push({id: 'connection', label: 'YouTube channel connected', ok: st.connected, detail: st.connected ? (st.channel ? `${st.channel.title}${st.channel.handle ? ` (${st.channel.handle})` : ''}` : 'connected') : 'Not connected.', fix: st.reason});

	return {gates, ready: gates.every((g) => g.ok), title: {text: chosen.text, source}};
}

/* ================================================================ metadata */

const noAngles = (s: string) => s.replace(/</g, '‹').replace(/>/g, '›');

/** Truncate to `max` UTF-8 bytes without splitting a character. */
export function truncateBytes(s: string, max: number): string {
	if (Buffer.byteLength(s, 'utf8') <= max) return s;
	let out = '';
	let bytes = 0;
	for (const ch of s) {
		const b = Buffer.byteLength(ch, 'utf8');
		if (bytes + b > max - 3) break;
		out += ch;
		bytes += b;
	}
	return out + '…';
}

/** Tags within YouTube's 500-character budget (commas count; a tag with spaces counts its quotes). */
export function fitTags(tags: string[]): string[] {
	const out: string[] = [];
	let used = 0;
	const seen = new Set<string>();
	for (const raw of tags) {
		const t = noAngles(raw).replace(/,/g, ' ').trim();
		if (!t || seen.has(t.toLowerCase())) continue;
		const cost = t.length + (/\s/.test(t) ? 2 : 0) + (out.length ? 1 : 0);
		if (used + cost > 500) break;
		seen.add(t.toLowerCase());
		out.push(t);
		used += cost;
	}
	return out;
}

/** Validate a schedule time: ISO date-time in the future. */
export function checkPublishAt(publishAt: string): string {
	const ms = Date.parse(publishAt);
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(publishAt) || !Number.isFinite(ms)) throw new PipelineError(`"${publishAt}" is not a date and time YouTube understands. Use the form 2026-12-24T18:00:00Z (or pick a time in the dashboard).`);
	if (ms < Date.now() + 15 * 60_000) throw new PipelineError('The scheduled time must be at least 15 minutes in the future. (YouTube publishes a past time immediately.)');
	return new Date(ms).toISOString();
}

async function buildRequest(id: string, opts: UploadOptions, title: string) {
	const ep = loadEpisode(id);
	const p = episodePaths(id);
	let pub = loadPublish(id);
	if (!pub || pub.metadata.title !== title) {
		await preparePublish(id);
		pub = loadPublish(id);
	}
	if (!pub) throw new PipelineError('Could not prepare the publish kit (lab/publish/metadata.json).');
	const m = pub.metadata;
	const settings = loadSettings();
	const publishAt = opts.publishAt ? checkPublishAt(opts.publishAt) : undefined;
	const privacy: Privacy = publishAt ? 'private' : opts.privacy;
	const snippet: Record<string, unknown> = {
		title: noAngles(title).slice(0, 100),
		description: truncateBytes(noAngles(m.description), 5000),
		tags: fitTags(m.tags),
		categoryId: settings.youtube?.categoryId ?? '27',
		defaultLanguage: m.language || ep.meta.language,
		defaultAudioLanguage: m.language || ep.meta.language,
	};
	const status: Record<string, unknown> = {privacyStatus: privacy, selfDeclaredMadeForKids: false, containsSyntheticMedia: settings.youtube?.containsSyntheticMedia ?? false, ...(publishAt ? {publishAt} : {})};
	const bytes = fs.existsSync(p.video) ? fs.statSync(p.video).size : 0;
	const srt = path.join(p.subtitles, `${id}.srt`);
	const captions = fs.existsSync(srt) ? {url: `${googleEndpoint('upload')}/captions?part=snippet&uploadType=multipart`, snippet: {videoId: '(the new video id)', language: m.language || ep.meta.language, name: 'Captions', isDraft: false}, file: rel(srt).replace(/\\/g, '/')} : null;
	const notes: string[] = [];
	if (publishAt) notes.push(`Scheduled: the video stays Private until ${publishAt}, then YouTube makes it Public by itself.${opts.privacy !== 'private' ? ` (YouTube only allows a schedule on Private videos, so "${opts.privacy}" was changed to "private".)` : ''}`);
	if (Buffer.byteLength(noAngles(m.description), 'utf8') > 5000) notes.push('The description was shortened to YouTube\'s 5000-byte limit.');
	if (fitTags(m.tags).length < m.tags.length) notes.push('Some tags were dropped to stay within YouTube\'s 500-character tag limit.');
	if (!captions) notes.push('No .srt caption file — captions will not be uploaded.');
	return {
		request: {
			method: 'POST' as const,
			url: `${googleEndpoint('upload')}/videos?uploadType=resumable&part=snippet,status`,
			headers: {'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(bytes)},
			body: {snippet, status},
			file: {path: rel(p.video).replace(/\\/g, '/'), bytes, mimeType: 'video/mp4'},
			captions,
		},
		privacy,
		publishAt,
		srt: captions ? srt : null,
		notes,
	};
}

/* ================================================================ resumable upload */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const nextOffset = (res: Response): number => {
	const m = /bytes=(\d+)-(\d+)/.exec(res.headers.get('range') ?? '');
	return m ? Number(m[2]) + 1 : 0;
};

async function startSession(url: string, headers: Record<string, string>, body: unknown): Promise<string> {
	const res = await googleFetch(url, {method: 'POST', headers, body: JSON.stringify(body)});
	if (!res.ok) throw googleError(res.status, await res.json().catch(() => ({})), 'start the upload');
	const loc = res.headers.get('location');
	if (!loc) throw new PipelineError('YouTube did not return an upload address. Try again in a few minutes.');
	return loc;
}

async function sendFile(session: string, file: string, total: number, opts: UploadOptions): Promise<any> {
	const chunk = Math.max(262144, Math.floor((opts.chunkSize ?? 8 * 1048576) / 262144) * 262144);
	const baseDelay = opts.retryDelayMs ?? 1000;
	const fd = fs.openSync(file, 'r');
	let offset = 0;
	let failures = 0;
	const put = async (headers: Record<string, string>, body: Uint8Array) => {
		const token = await getAccessToken();
		return fetch(session, {method: 'PUT', headers: {Authorization: `Bearer ${token}`, ...headers}, body: body as unknown as BodyInit});
	};
	try {
		while (true) {
			const len = Math.min(chunk, total - offset);
			const buf = Buffer.alloc(len);
			if (len > 0) fs.readSync(fd, buf, 0, len, offset);
			let res: Response | null = null;
			try {
				res = await put({'Content-Type': 'video/mp4', 'Content-Range': len > 0 ? `bytes ${offset}-${offset + len - 1}/${total}` : `bytes */${total}`}, buf);
			} catch {
				res = null;
			}
			if (res && (res.status === 200 || res.status === 201)) {
				opts.onProgress?.({sent: total, total, fraction: 1});
				return res.json();
			}
			if (res && res.status === 308) {
				offset = nextOffset(res);
				failures = 0;
				opts.onProgress?.({sent: offset, total, fraction: total ? offset / total : 1});
				continue;
			}
			if (res && res.status < 500 && res.status !== 429) {
				if (res.status === 404 || res.status === 410) throw new PipelineError('The upload session expired before it finished. Start the upload again.');
				throw googleError(res.status, await res.json().catch(() => ({})), 'upload the video');
			}
			// 5xx, 429 or network error: back off, then ask the session how much arrived.
			failures++;
			if (failures > 5) throw new PipelineError('The upload kept failing because YouTube or the network had problems. Nothing is lost — start the upload again later.', [res ? `last HTTP status ${res.status}` : 'network error']);
			log.warn(`Upload interrupted (${res ? `HTTP ${res.status}` : 'network error'}) — retrying (${failures}/5)…`);
			await sleep(baseDelay * 2 ** (failures - 1));
			try {
				const q = await put({'Content-Range': `bytes */${total}`}, new Uint8Array(0));
				if (q.status === 200 || q.status === 201) {
					opts.onProgress?.({sent: total, total, fraction: 1});
					return q.json();
				}
				if (q.status === 308) offset = nextOffset(q);
			} catch {
				/* keep the offset; next loop retries the chunk */
			}
		}
	} finally {
		fs.closeSync(fd);
	}
}

async function uploadCaptions(videoId: string, language: string, srt: string): Promise<{status: 'uploaded' | 'failed'; id?: string; message?: string}> {
	const boundary = `it-${Date.now().toString(36)}`;
	const meta = JSON.stringify({snippet: {videoId, language, name: 'Captions', isDraft: false}});
	const body = Buffer.concat([
		Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`),
		fs.readFileSync(srt),
		Buffer.from(`\r\n--${boundary}--\r\n`),
	]);
	try {
		const res = await googleFetch(`${googleEndpoint('upload')}/captions?part=snippet&uploadType=multipart`, {method: 'POST', headers: {'Content-Type': `multipart/related; boundary=${boundary}`}, body});
		const json = await res.json().catch(() => ({}));
		if (!res.ok) return {status: 'failed', message: googleError(res.status, json, 'add the captions').message};
		return {status: 'uploaded', id: String(json.id ?? '')};
	} catch (e) {
		return {status: 'failed', message: (e as Error).message};
	}
}

/* ================================================================ main */

/**
 * Upload an episode to the connected channel (or, with dryRun, show exactly what would be sent).
 * Throws a plain-English PipelineError listing what to fix when a gate fails, or when the episode
 * was already uploaded (unless `force`).
 */
export async function uploadEpisode(id: string, opts: UploadOptions & {dryRun: true}): Promise<UploadPreview>;
export async function uploadEpisode(id: string, opts: UploadOptions): Promise<UploadPreview | UploadResult>;
export async function uploadEpisode(id: string, opts: UploadOptions): Promise<UploadPreview | UploadResult> {
	if (!PRIVACY.includes(opts.privacy)) throw new PipelineError(`Privacy must be private, unlisted or public (got "${opts.privacy}").`);
	const existing = loadUploadRecord(id);
	const g = uploadGates(id, {useRecommendedTitle: opts.useRecommendedTitle});
	if (opts.dryRun) {
		const b = await buildRequest(id, opts, g.title.text);
		const notes = [...b.notes];
		if (existing && !opts.force) notes.unshift(`Already uploaded: ${existing.url} — a real upload would be refused unless you force it.`);
		const preview: UploadPreview = {dryRun: true, wouldUpload: g.ready && (!existing || !!opts.force), gates: g.gates, existing, request: b.request, notes};
		log.step('Dry run — nothing is sent to YouTube');
		for (const gate of g.gates) (gate.ok ? log.ok : log.warn)(`${gate.label}: ${gate.detail}`);
		log.raw(JSON.stringify(b.request, null, 2));
		for (const n of notes) log.info(n);
		return preview;
	}
	if (existing && !opts.force) throw new PipelineError(`This episode is already on YouTube: ${existing.url}. Nothing was uploaded. To upload a second copy anyway use --force (dashboard: "Upload again").`);
	const blocked = g.gates.filter((x) => !x.ok);
	if (blocked.length) throw new PipelineError(`Not ready to upload yet — ${blocked.length} thing(s) to do first:`, blocked.map((x) => `${x.label}: ${x.detail} → ${x.fix ?? ''}`));

	const b = await buildRequest(id, opts, g.title.text);
	const p = episodePaths(id);
	log.step(`Uploading "${b.request.body.snippet.title}" (${(b.request.file.bytes / 1048576).toFixed(1)} MB) as ${b.privacy}${b.publishAt ? `, scheduled for ${b.publishAt}` : ''}`);
	const session = await startSession(b.request.url, b.request.headers, b.request.body);
	const video = await sendFile(session, p.video, b.request.file.bytes, opts);
	const videoId = String(video?.id ?? '');
	if (!videoId) throw new PipelineError('YouTube finished the upload but did not return a video id. Check YouTube Studio → Content before trying again (to avoid a duplicate).');
	const gotPrivacy = (PRIVACY as string[]).includes(video?.status?.privacyStatus) ? (video.status.privacyStatus as Privacy) : b.privacy;
	const privacyLocked = !b.publishAt && b.privacy !== 'private' && gotPrivacy === 'private';
	const warnings: string[] = [];
	const record: YouTubeUpload = {
		version: 1,
		episodeId: id,
		videoId,
		url: `https://www.youtube.com/shorts/${videoId}`,
		title: String(b.request.body.snippet.title),
		privacy: gotPrivacy,
		requestedPrivacy: opts.privacy,
		...(b.publishAt ? {publishAt: b.publishAt} : {}),
		uploadedAt: new Date().toISOString(),
		status: String(video?.status?.uploadStatus ?? 'uploaded'),
		...(privacyLocked ? {privacyLocked: true} : {}),
	};
	saveUploadRecord(record);
	log.ok(`Uploaded: ${record.url}`);
	if (privacyLocked) {
		const w = `YouTube saved the video as Private although you asked for "${opts.privacy}". Until 2 November 2026 Google kept every upload from an unverified Google Cloud project Private until the project passed a YouTube API compliance audit; Google says it lifted that rule on 2 November 2026, so this is probably a setting or restriction on the channel. Open YouTube Studio → Content, read the note next to the video and change its visibility there.`;
		warnings.push(w);
		log.warn(w);
	}

	// analytics: the video belongs to this episode
	try {
		let prev: ReturnType<typeof getVideo> | null = null;
		try {
			prev = fs.existsSync(workspacePaths.video(videoId)) ? getVideo(videoId) : null;
		} catch {
			prev = null;
		}
		upsertVideo({...(prev ?? {videoId, snapshots: []}), title: record.title, episodeId: id, url: record.url});
	} catch (e) {
		warnings.push(`The analytics record could not be written: ${(e as Error).message}`);
	}

	// captions (non-fatal)
	if (b.srt) {
		const c = await uploadCaptions(videoId, String(b.request.captions?.snippet.language ?? 'en'), b.srt);
		record.captions = c;
		if (c.status === 'failed') {
			const w = `The video is up, but the captions could not be added (${c.message}). YouTube's automatic captions will be used; you can upload ${b.request.captions?.file} in YouTube Studio → Subtitles.`;
			warnings.push(w);
			log.warn(w);
		} else log.ok('Captions added.');
	} else record.captions = {status: 'skipped', message: 'no .srt file'};
	saveUploadRecord(record);
	return {dryRun: false, record, warnings};
}
