/**
 * FEATURE: Analytics — YouTube Studio CSV import, video records, metric snapshots, episode links.
 * Owner: analytics/experiments/insights workstream. Data: workspace/analytics/videos/<videoId>.json,
 * raw imports copied to workspace/analytics/imports/<timestamp>-<hash>-<name>.
 *
 * Nothing here estimates or fills in a number: a metric is stored only when the export (or the
 * editor, or the YouTube Data API) states it. See docs/ANALYTICS.md.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {MetricSnapshot, Packaging, VideoRecord, type MetricKey, type RetentionPoint} from '../../intel/schema';
import {PipelineError} from '../log';
import {EPISODES, ensureDir, rel} from '../paths';
import {labPaths, workspacePaths} from './paths';
import {listModels, loadSettings, readModel, readModelOr, writeModel} from './store';

export interface ImportResult {
	file: string;
	kind: 'table' | 'retention' | 'unknown';
	videos: string[];
	snapshots: number;
	warnings: string[];
	/** Copy of the raw file under workspace/analytics/imports (repo-relative). */
	stored?: string;
	/** Videos linked to an episode by this import. */
	linked?: Array<{videoId: string; episodeId: string; by: 'option' | 'title'}>;
	/** Videos that remain without an episode. */
	unlinked?: string[];
	/** Rows whose metrics were identical to an existing CSV snapshot (not added again). */
	duplicates?: number;
	/** Retention points stored (retention imports). */
	retentionPoints?: number;
}

/* ================================================================ CSV */

/** RFC-4180-ish CSV parser: BOM, quoted fields, doubled quotes, CRLF, embedded newlines; delimiter auto-detected (, ; tab). */
export function parseCsv(text: string): string[][] {
	const src = text.replace(/^﻿/, '');
	const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
	const counts = {',': 0, ';': 0, '\t': 0} as Record<string, number>;
	let inQ = false;
	for (const ch of firstLine) {
		if (ch === '"') inQ = !inQ;
		else if (!inQ && ch in counts) counts[ch]++;
	}
	const delim = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0 ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] : ',';
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let quoted = false;
	for (let i = 0; i < src.length; i++) {
		const c = src[i];
		if (quoted) {
			if (c === '"') {
				if (src[i + 1] === '"') {
					field += '"';
					i++;
				} else quoted = false;
			} else field += c;
		} else if (c === '"' && field === '') quoted = true;
		else if (c === delim) {
			row.push(field);
			field = '';
		} else if (c === '\n' || c === '\r') {
			if (c === '\r' && src[i + 1] === '\n') i++;
			row.push(field);
			field = '';
			if (row.some((f) => f.trim() !== '')) rows.push(row);
			row = [];
		} else field += c;
	}
	row.push(field);
	if (row.some((f) => f.trim() !== '')) rows.push(row);
	return rows.map((r) => r.map((f) => f.trim()));
}

/** Header normalisation: lower case, punctuation (including "%" and parentheses) → spaces. */
export const normHeader = (h: string): string =>
	h
		.replace(/^﻿/, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();

type TableField = 'id' | 'title' | 'publishedAt' | 'duration' | MetricKey | 'subscribersNet';

/** Column aliases (normalised) for YouTube Studio "Table data.csv" exports. */
export const TABLE_ALIASES: Record<TableField, string[]> = {
	id: ['content', 'video', 'video id', 'content id', 'id'],
	title: ['video title', 'title', 'content title'],
	publishedAt: ['video publish time', 'publish time', 'published', 'video publish date', 'publish date', 'published at'],
	duration: ['duration', 'video duration', 'length'],
	views: ['views'],
	engagedViews: ['engaged views'],
	watchTimeHours: ['watch time hours', 'watch time'],
	avgViewDuration: ['average view duration', 'avg view duration', 'avg duration'],
	avgPctViewed: ['average percentage viewed', 'avg percentage viewed', 'average viewed'],
	viewedPct: ['stayed to watch', 'viewed', 'viewed vs swiped away', 'stayed to watch rate'],
	swipedAwayPct: ['swiped away', 'swiped away rate'],
	likes: ['likes'],
	shares: ['shares'],
	comments: ['comments added', 'comments'],
	subscribersGained: ['subscribers gained'],
	subscribersLost: ['subscribers lost'],
	subscribersNet: ['subscribers'],
	impressions: ['impressions'],
	impressionsCtr: ['impressions click through rate', 'impressions ctr', 'click through rate'],
};

/** Column aliases (normalised) for audience-retention exports. */
export const RETENTION_ALIASES = {
	position: ['video position', 'elapsed video time', 'elapsed video position', 'video position percent', 'elapsed video time ratio', 'position'],
	absolute: ['audience retention', 'absolute audience retention', 'audience watch ratio', 'absolute retention', 'retention'],
	relative: ['relative audience retention', 'relative retention performance', 'relative retention'],
	id: ['content', 'video', 'video id', 'content id'],
};

const findCol = (headers: string[], aliases: string[]): number => {
	const norm = headers.map(normHeader);
	for (const a of aliases) {
		const i = norm.indexOf(a);
		if (i >= 0) return i;
	}
	return -1;
};

/** Parse a number from an export cell ("1,234", "72.5%", "—" → undefined). */
export function parseNumber(s: string | undefined): number | undefined {
	if (s == null) return undefined;
	const t = s.replace(/[\s,%]/g, '').replace(/^\+/, '');
	if (!t || t === '-' || t === '—' || /^n\/?a$/i.test(t)) return undefined;
	const v = Number(t);
	return Number.isFinite(v) ? v : undefined;
}

/** Parse a duration: "H:MM:SS", "M:SS", "PT1M5S" or plain seconds. undefined when unparseable. */
export function parseDuration(s: string | undefined): number | undefined {
	if (s == null) return undefined;
	const t = s.trim();
	if (!t) return undefined;
	const iso = /^P(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)$/i.exec(t);
	if (iso && (iso[1] || iso[2] || iso[3])) return (Number(iso[1] ?? 0) * 3600 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0));
	if (/^\d+(?::\d{1,2}){1,2}(?:\.\d+)?$/.test(t)) return t.split(':').reduce((acc, p) => acc * 60 + Number(p), 0);
	return parseNumber(t);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Publish time → ISO date (YYYY-MM-DD) or full ISO when given; undefined when unparseable. */
export function parseDate(s: string | undefined): string | undefined {
	if (!s?.trim()) return undefined;
	const t = s.trim();
	if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t;
	const ms = Date.parse(t);
	if (!Number.isFinite(ms)) return undefined;
	const d = new Date(ms);
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* ================================================================ titles → episodes */

/** Normalised title for matching: accents, case, hashtags, punctuation and spacing ignored; "&" = "and". */
export const normTitle = (s: string): string =>
	s
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/#[\p{L}\p{N}_]+/gu, ' ')
		.replace(/&/g, ' and ')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

/** Every episode's candidate titles: meta.title and the selected packaging title. */
export function episodeTitles(): Array<{id: string; titles: string[]}> {
	if (!fs.existsSync(EPISODES)) return [];
	const out: Array<{id: string; titles: string[]}> = [];
	for (const d of fs.readdirSync(EPISODES, {withFileTypes: true})) {
		if (!d.isDirectory()) continue;
		const ep = path.join(EPISODES, d.name, 'episode.json');
		if (!fs.existsSync(ep)) continue;
		const titles: string[] = [];
		try {
			const raw = JSON.parse(fs.readFileSync(ep, 'utf8').replace(/^﻿/, '')) as {meta?: {title?: string}};
			if (raw.meta?.title) titles.push(raw.meta.title);
		} catch {
			/* invalid episode.json: no title */
		}
		try {
			const pk = readModelOr(labPaths(d.name).packaging, Packaging, () => null as unknown as Packaging);
			const sel = pk?.selection?.title?.id;
			const t = sel ? pk.titles.find((x) => x.id === sel)?.text : undefined;
			if (t) titles.push(t);
		} catch {
			/* invalid packaging or unsafe id: ignore */
		}
		out.push({id: d.name, titles});
	}
	return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** Episode whose title matches exactly, else after normalisation. null when none or ambiguous. */
export function matchEpisodeByTitle(title: string, index = episodeTitles()): string | null {
	const exact = index.filter((e) => e.titles.some((t) => t.trim() === title.trim()));
	if (exact.length === 1) return exact[0].id;
	const n = normTitle(title);
	if (!n) return null;
	const norm = index.filter((e) => e.titles.some((t) => normTitle(t) === n));
	return norm.length === 1 ? norm[0].id : null;
}

/* ================================================================ records */

/** Every valid video record. */
export function listVideos(): VideoRecord[] {
	return listModels(workspacePaths.videos, VideoRecord, {model: 'VideoRecord'}).items;
}

/** One video record. Throws when missing or invalid. */
export function getVideo(videoId: string): VideoRecord {
	return readModel(workspacePaths.video(videoId), VideoRecord, {model: 'VideoRecord'});
}

const findVideo = (videoId: string): VideoRecord | null => (fs.existsSync(workspacePaths.video(videoId)) ? getVideo(videoId) : null);

/** Validate and create/replace a video record. */
export function upsertVideo(rec: unknown): VideoRecord {
	if (!rec || typeof rec !== 'object') throw new PipelineError('Video record must be an object.');
	const r = rec as {videoId?: unknown};
	if (typeof r.videoId !== 'string' || !r.videoId.trim()) throw new PipelineError('Video record needs a videoId.');
	return writeModel(workspacePaths.video(r.videoId), VideoRecord, {...(rec as object), updatedAt: new Date().toISOString()});
}

const METRIC_KEYS: MetricKey[] = ['views', 'engagedViews', 'viewedPct', 'swipedAwayPct', 'avgViewDuration', 'avgPctViewed', 'likes', 'comments', 'shares', 'subscribersGained', 'subscribersLost', 'impressions', 'impressionsCtr', 'watchTimeHours'];
const PCT_KEYS: MetricKey[] = ['viewedPct', 'swipedAwayPct', 'impressionsCtr'];

const sameMetrics = (a: MetricSnapshot, b: MetricSnapshot) => METRIC_KEYS.every((k) => (a[k] ?? null) === (b[k] ?? null));

/** Problems with a snapshot's values (negative counts, shares outside 0..100). */
export function snapshotProblems(s: MetricSnapshot): string[] {
	const out: string[] = [];
	for (const k of METRIC_KEYS) {
		const v = s[k];
		if (v == null) continue;
		if (v < 0) out.push(`${k} cannot be negative (${v}).`);
		if (PCT_KEYS.includes(k) && v > 100) out.push(`${k} is a percentage 0..100 (${v}).`);
	}
	if (!METRIC_KEYS.some((k) => s[k] != null)) out.push('A snapshot needs at least one metric.');
	return out;
}

/** Append a metric snapshot to a video. Creates the record when it does not exist and `snapshot.title` is given. */
export function addSnapshot(videoId: string, snapshot: unknown): VideoRecord {
	if (!snapshot || typeof snapshot !== 'object') throw new PipelineError('Snapshot must be an object.');
	const {title, ...rest} = snapshot as {title?: unknown};
	const parsed = MetricSnapshot.safeParse({capturedAt: new Date().toISOString(), source: 'manual', ...rest});
	if (!parsed.success) throw new PipelineError('Invalid snapshot', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
	const problems = snapshotProblems(parsed.data);
	if (problems.length) throw new PipelineError('Invalid snapshot', problems);
	const existing = findVideo(videoId);
	if (!existing && (typeof title !== 'string' || !title.trim())) throw new PipelineError(`Unknown video "${videoId}". Import it first, or pass a title to create it.`);
	const base = existing ?? {videoId, title: String(title).trim(), snapshots: []};
	return upsertVideo({...base, snapshots: [...(base.snapshots ?? []), parsed.data]});
}

/** Link a video to the episode it was produced from. */
export function linkVideo(videoId: string, episodeId: string): VideoRecord {
	labPaths(episodeId); // validates the id
	if (!fs.existsSync(path.join(EPISODES, episodeId, 'episode.json'))) throw new PipelineError(`Episode "${episodeId}" not found.`);
	const v = findVideo(videoId);
	if (!v) throw new PipelineError(`Unknown video "${videoId}".`);
	return upsertVideo({...v, episodeId});
}

/** Remove a video's episode link. */
export function unlinkVideo(videoId: string): VideoRecord {
	const v = findVideo(videoId);
	if (!v) throw new PipelineError(`Unknown video "${videoId}".`);
	const {episodeId: _drop, ...rest} = v;
	return upsertVideo(rest);
}

/* ================================================================ import */

const stamp = (d = new Date()) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;

/** Copy the raw export into workspace/analytics/imports (once per distinct content). Returns the stored path. */
function storeRaw(file: string, text: string): string {
	ensureDir(workspacePaths.imports);
	const hash = crypto.createHash('sha1').update(text).digest('hex').slice(0, 10);
	const base = path.basename(file).replace(/[^A-Za-z0-9._ -]/g, '_');
	const existing = fs.readdirSync(workspacePaths.imports).find((f) => f.endsWith(`-${hash}-${base}`));
	if (existing) return path.join(workspacePaths.imports, existing);
	const dest = path.join(workspacePaths.imports, `${stamp()}-${hash}-${base}`);
	fs.writeFileSync(dest, text);
	return dest;
}

const detectKind = (headers: string[]): 'table' | 'retention' | 'unknown' => {
	if (findCol(headers, RETENTION_ALIASES.position) >= 0 && (findCol(headers, RETENTION_ALIASES.absolute) >= 0 || findCol(headers, RETENTION_ALIASES.relative) >= 0)) return 'retention';
	if (findCol(headers, TABLE_ALIASES.id) >= 0 || findCol(headers, TABLE_ALIASES.views) >= 0) return 'table';
	return 'unknown';
};

const isTotalRow = (cells: string[], idCol: number, titleCol: number): boolean => {
	const first = (cells[0] ?? '').toLowerCase();
	if (first === 'total' || first === 'totals') return true;
	if (idCol >= 0 && (cells[idCol] ?? '').toLowerCase() === 'total') return true;
	return idCol >= 0 && !cells[idCol] && (titleCol < 0 || !cells[titleCol]);
};

/** Import a YouTube Studio export (table or audience-retention CSV). */
export function importAnalyticsCsv(file: string, opts?: {kind?: 'auto' | 'table' | 'retention'; videoId?: string; episodeId?: string}): ImportResult {
	if (!fs.existsSync(file)) throw new PipelineError(`File not found: ${file}`);
	const text = fs.readFileSync(file, 'utf8');
	return importAnalyticsText(path.basename(file), text, opts);
}

/** Import export content already in memory (dashboard upload). `name` is the original file name. */
export function importAnalyticsText(name: string, text: string, opts?: {kind?: 'auto' | 'table' | 'retention'; videoId?: string; episodeId?: string}): ImportResult {
	const rows = parseCsv(text);
	if (rows.length < 2) throw new PipelineError(`${name}: no data rows found.`);
	const headers = rows[0];
	const kind = !opts?.kind || opts.kind === 'auto' ? detectKind(headers) : opts.kind;
	if (kind === 'unknown') throw new PipelineError(`${name}: unrecognised export — expected a YouTube Studio table (Content, Views, …) or an audience-retention curve.`, [`Columns: ${headers.join(', ')}`]);
	if (opts?.episodeId) {
		labPaths(opts.episodeId);
		if (!fs.existsSync(path.join(EPISODES, opts.episodeId, 'episode.json'))) throw new PipelineError(`Episode "${opts.episodeId}" not found.`);
	}
	const stored = storeRaw(name, text);
	const storedRel = rel(stored).replace(/\\/g, '/');
	return kind === 'retention' ? importRetention(name, rows, storedRel, opts) : importTable(name, rows, storedRel, opts);
}

function importTable(name: string, rows: string[][], stored: string, opts?: {videoId?: string; episodeId?: string}): ImportResult {
	const headers = rows[0];
	const col = Object.fromEntries(Object.entries(TABLE_ALIASES).map(([k, a]) => [k, findCol(headers, a)])) as Record<TableField, number>;
	const warnings: string[] = [];
	if (col.subscribersNet >= 0 && col.subscribersGained < 0) warnings.push('Net "Subscribers" column ignored — export "Subscribers gained" and "Subscribers lost" instead.');
	const data = rows.slice(1).filter((r) => !isTotalRow(r, col.id, col.title));
	if (col.id < 0 && !(opts?.videoId && data.length === 1)) throw new PipelineError(`${name}: no video id column (Content / Video). Pass --video for a single-row export.`);
	const index = episodeTitles();
	const now = new Date().toISOString();
	const result: ImportResult = {file: stored, kind: 'table', videos: [], snapshots: 0, warnings, stored, linked: [], unlinked: [], duplicates: 0};
	for (const cells of data) {
		const videoId = col.id >= 0 ? cells[col.id] : opts!.videoId!;
		if (!videoId) {
			warnings.push(`Row skipped (no video id): ${cells.join(' | ').slice(0, 80)}`);
			continue;
		}
		const snap: Record<string, unknown> = {capturedAt: now, source: 'csv', file: stored};
		for (const k of METRIC_KEYS) {
			if (col[k] < 0) continue;
			const v = k === 'avgViewDuration' ? parseDuration(cells[col[k]]) : parseNumber(cells[col[k]]);
			if (v != null) snap[k] = v;
		}
		const parsed = MetricSnapshot.parse(snap);
		const problems = snapshotProblems(parsed);
		const existing = findVideo(videoId);
		const title = (col.title >= 0 && cells[col.title]) || existing?.title || '';
		if (!title) {
			warnings.push(`${videoId}: skipped — no title in the export and no existing record.`);
			continue;
		}
		const rec: Record<string, unknown> = {...(existing ?? {videoId, snapshots: []}), title};
		const pub = col.publishedAt >= 0 ? parseDate(cells[col.publishedAt]) : undefined;
		if (pub) rec.publishedAt = pub;
		const dur = col.duration >= 0 ? parseDuration(cells[col.duration]) : undefined;
		if (dur != null) rec.durationSeconds = dur;
		if (!rec.url && /^[A-Za-z0-9_-]{11}$/.test(videoId)) rec.url = `https://www.youtube.com/shorts/${videoId}`;
		const snaps = (existing?.snapshots ?? []) as MetricSnapshot[];
		if (problems.length) warnings.push(`${videoId}: no snapshot added — ${problems.join(' ')}`);
		else if (snaps.some((s) => s.source === 'csv' && sameMetrics(s, parsed))) result.duplicates!++;
		else {
			rec.snapshots = [...snaps, parsed];
			result.snapshots++;
		}
		if (!rec.episodeId) {
			if (opts?.episodeId && data.length === 1) {
				rec.episodeId = opts.episodeId;
				result.linked!.push({videoId, episodeId: opts.episodeId, by: 'option'});
			} else {
				const ep = matchEpisodeByTitle(title, index);
				if (ep) {
					rec.episodeId = ep;
					result.linked!.push({videoId, episodeId: ep, by: 'title'});
				}
			}
		}
		if (!rec.episodeId) result.unlinked!.push(videoId);
		upsertVideo(rec);
		result.videos.push(videoId);
	}
	if (opts?.episodeId && data.length > 1) warnings.push('--episode ignored: the export has several videos; link them with `it analytics link`.');
	if (result.unlinked!.length) warnings.push(`Not linked to an episode (no title match): ${result.unlinked!.join(', ')}`);
	return result;
}

function importRetention(name: string, rows: string[][], stored: string, opts?: {videoId?: string; episodeId?: string}): ImportResult {
	const headers = rows[0];
	const pos = findCol(headers, RETENTION_ALIASES.position);
	const abs = findCol(headers, RETENTION_ALIASES.absolute);
	const relc = findCol(headers, RETENTION_ALIASES.relative);
	const idc = findCol(headers, RETENTION_ALIASES.id);
	if (pos < 0) throw new PipelineError(`${name}: no video-position column.`);
	if (abs < 0) throw new PipelineError(`${name}: no absolute audience-retention column (relative retention alone cannot be stored as a watch ratio).`);
	const data = rows.slice(1).filter((r) => (r[0] ?? '').toLowerCase() !== 'total');
	const groups = new Map<string, string[][]>();
	for (const r of data) {
		const id = (idc >= 0 && r[idc]) || opts?.videoId;
		if (!id) throw new PipelineError(`${name}: retention exports need a video id — pass --video <id>.`);
		groups.set(id, [...(groups.get(id) ?? []), r]);
	}
	const absHeaderPct = /%|percent/i.test(headers[abs]);
	const posHeaderPct = /%|percent/i.test(headers[pos]);
	const result: ImportResult = {file: stored, kind: 'retention', videos: [], snapshots: 0, warnings: [], stored, linked: [], unlinked: [], retentionPoints: 0};
	const now = new Date().toISOString();
	for (const [videoId, rs] of groups) {
		const raw = rs.map((r) => ({p: parseNumber(r[pos]), a: parseNumber(r[abs]), rl: relc >= 0 ? parseNumber(r[relc]) : undefined})).filter((x) => x.p != null && x.a != null) as Array<{p: number; a: number; rl?: number}>;
		if (!raw.length) {
			result.warnings.push(`${videoId}: no numeric retention rows.`);
			continue;
		}
		const posPct = posHeaderPct || Math.max(...raw.map((x) => x.p)) > 1.0001;
		const absPct = absHeaderPct || Math.max(...raw.map((x) => x.a)) > 3;
		const relMax = Math.max(0, ...raw.map((x) => x.rl ?? 0));
		const relPct = (relc >= 0 && /%|percent/i.test(headers[relc])) || relMax > 1.0001;
		const points: RetentionPoint[] = raw
			.map((x) => ({t: Math.min(1, Math.max(0, posPct ? x.p / 100 : x.p)), ratio: Math.max(0, absPct ? x.a / 100 : x.a), ...(x.rl != null ? {relative: relPct ? x.rl / 100 : x.rl} : {})}))
			.sort((a, b) => a.t - b.t);
		const existing = findVideo(videoId);
		const rec: Record<string, unknown> = existing ? {...existing} : {videoId, title: videoId, snapshots: []};
		if (!existing) result.warnings.push(`${videoId}: new record without a title — import the table export to fill it in.`);
		rec.retention = {points, capturedAt: now, source: 'csv'};
		if (!rec.episodeId && opts?.episodeId && groups.size === 1) {
			rec.episodeId = opts.episodeId;
			result.linked!.push({videoId, episodeId: opts.episodeId, by: 'option'});
		}
		if (!rec.episodeId) result.unlinked!.push(videoId);
		upsertVideo(rec);
		result.videos.push(videoId);
		result.retentionPoints! += points.length;
	}
	return result;
}

/* ================================================================ YouTube Data API (public statistics only) */

type FetchLike = (url: string) => Promise<{ok: boolean; status: number; json: () => Promise<any>}>;

/**
 * Fetch public statistics (views, likes, comments) for one video from the YouTube Data API v3
 * `videos.list` endpoint. Only runs when the environment variable named in settings
 * (discovery.youtubeApiKeyEnv, default YOUTUBE_API_KEY) is set; the key is never stored or logged.
 * Appends an `api` snapshot; creates the record (with the API's title) when missing.
 */
export async function fetchPublicStats(videoId: string, opts: {fetchImpl?: FetchLike; env?: Record<string, string | undefined>} = {}): Promise<VideoRecord> {
	const envName = loadSettings().discovery.youtubeApiKeyEnv;
	const key = (opts.env ?? process.env)[envName];
	if (!key) throw new PipelineError(`YouTube Data API key not configured: set the environment variable ${envName} (Settings → YouTube key env var).`);
	if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) throw new PipelineError(`"${videoId}" does not look like a YouTube video id.`);
	const f: FetchLike = opts.fetchImpl ?? ((u) => fetch(u));
	const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet,contentDetails&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(key)}`;
	let res: Awaited<ReturnType<FetchLike>>;
	try {
		res = await f(url);
	} catch (e) {
		throw new PipelineError(`YouTube Data API request failed: ${(e as Error).message}`);
	}
	if (!res.ok) throw new PipelineError(`YouTube Data API returned HTTP ${res.status}.`);
	const body = await res.json();
	const item = body?.items?.[0];
	if (!item) throw new PipelineError(`YouTube Data API: video "${videoId}" not found (or private).`);
	const st = item.statistics ?? {};
	const num = (v: unknown) => (v == null ? undefined : parseNumber(String(v)));
	const snap: Record<string, unknown> = {source: 'api', capturedAt: new Date().toISOString()};
	const views = num(st.viewCount);
	const likes = num(st.likeCount);
	const comments = num(st.commentCount);
	if (views != null) snap.views = views;
	if (likes != null) snap.likes = likes;
	if (comments != null) snap.comments = comments;
	const existing = findVideo(videoId);
	const rec = addSnapshot(videoId, {...snap, title: existing?.title ?? item.snippet?.title ?? videoId});
	const patch: Record<string, unknown> = {};
	if (!rec.publishedAt && item.snippet?.publishedAt) patch.publishedAt = String(item.snippet.publishedAt);
	const dur = parseDuration(item.contentDetails?.duration);
	if (rec.durationSeconds == null && dur != null) patch.durationSeconds = dur;
	if (!rec.url) patch.url = `https://www.youtube.com/shorts/${videoId}`;
	return Object.keys(patch).length ? upsertVideo({...rec, ...patch}) : rec;
}
