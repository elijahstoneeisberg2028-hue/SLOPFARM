/**
 * FEATURE: Automatic analytics sync from the connected channel.
 *
 *  1. Channel uploads (Data API v3: channels.list?mine=true → uploads playlist → playlistItems.list →
 *     videos.list for title/publish time/duration; 1 quota unit per call). Uploads of ≤ 180 s (Shorts)
 *     that have no VideoRecord yet are added and linked to an episode by title, exactly like the CSV importer.
 *  2. For every VideoRecord with a real YouTube id: YouTube Analytics API v2 reports.query
 *     (GET https://youtubeanalytics.googleapis.com/v2/reports, ids=channel==MINE, filters=video==<id>, no
 *     dimensions — the "basic user activity statistics" report, verified 2026-11-30 at
 *     developers.google.com/youtube/analytics/channel_reports) → one `api` MetricSnapshot per video per day
 *     (a re-sync on the same day replaces that day's snapshot):
 *        views → views · engagedViews → engagedViews · estimatedMinutesWatched / 60 → watchTimeHours ·
 *        averageViewDuration (s) → avgViewDuration · averageViewPercentage → avgPctViewed ·
 *        likes, comments, shares, subscribersGained, subscribersLost → same names.
 *     The API does not report Shorts "Stayed to watch / Swiped away" or impressions per Short, so
 *     viewedPct, swipedAwayPct, impressions and impressionsCtr are never written here.
 *  3. Audience retention (dimensions=elapsedVideoTimeRatio, metrics=audienceWatchRatio,relativeRetentionPerformance,
 *     a single video per request) → VideoRecord.retention (replaced: it is a curve, not a time series).
 *
 * Nothing is estimated: a metric is stored only when the API returns a number for it.
 */
import fs from 'node:fs';
import {MetricSnapshot, type RetentionPoint, type VideoRecord} from '../../../intel/schema';
import {PipelineError, log} from '../../log';
import {episodeTitles, listVideos, matchEpisodeByTitle, parseDuration, snapshotProblems, upsertVideo} from '../analytics';
import {workspacePaths} from '../paths';
import {writeFileAtomic} from '../store';
import {getAccessToken, googleEndpoint, googleError, googleFetch, googleJson} from './auth';

/** Start date used for "lifetime" reports (before YouTube existed, so every view is included). */
export const LIFETIME_START = '2005-02-14';

const BASIC_METRICS = ['views', 'engagedViews', 'estimatedMinutesWatched', 'averageViewDuration', 'averageViewPercentage', 'likes', 'comments', 'shares', 'subscribersGained', 'subscribersLost'];

const MAP: Record<string, {key: keyof MetricSnapshot; scale?: number}> = {
	views: {key: 'views'},
	engagedViews: {key: 'engagedViews'},
	estimatedMinutesWatched: {key: 'watchTimeHours', scale: 1 / 60},
	averageViewDuration: {key: 'avgViewDuration'},
	averageViewPercentage: {key: 'avgPctViewed'},
	likes: {key: 'likes'},
	comments: {key: 'comments'},
	shares: {key: 'shares'},
	subscribersGained: {key: 'subscribersGained'},
	subscribersLost: {key: 'subscribersLost'},
};

/** Result of syncAnalytics. */
export interface SyncResult {
	syncedAt: string;
	period: {start: string; end: string; days: number | null};
	checked: number;
	snapshotsAdded: number;
	snapshotsUpdated: number;
	retentionCurves: number;
	/** Channel Shorts added as new VideoRecords. */
	discovered: string[];
	linked: Array<{videoId: string; episodeId: string}>;
	/** Videos without data yet (YouTube Analytics usually lags 1–2 days). */
	noData: string[];
	warnings: string[];
}

const isYouTubeId = (id: string) => /^[A-Za-z0-9_-]{11}$/.test(id);
const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Map one reports.query response row to snapshot fields (only numbers the API returned). */
export function mapAnalyticsRow(headers: Array<{name: string}>, row: unknown[]): Partial<MetricSnapshot> {
	const out: Record<string, number> = {};
	headers.forEach((h, i) => {
		const m = MAP[h.name];
		const v = row[i];
		if (!m || typeof v !== 'number' || !Number.isFinite(v)) return;
		out[m.key] = m.scale ? Math.round(v * m.scale * 1000) / 1000 : v;
	});
	return out as Partial<MetricSnapshot>;
}

/** Channel uploads (newest first), up to `maxPages` × 50. */
async function channelUploads(maxPages = 10): Promise<Array<{videoId: string; title: string; publishedAt?: string; durationSeconds?: number}>> {
	const data = googleEndpoint('data');
	const ch = await googleJson(`${data}/channels?part=contentDetails&mine=true`, 'read your channel');
	const uploads = ch?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
	if (!uploads) return [];
	const ids: string[] = [];
	let page = '';
	for (let i = 0; i < maxPages; i++) {
		const r = await googleJson(`${data}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(uploads)}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`, 'list your uploads');
		for (const it of r?.items ?? []) if (it?.contentDetails?.videoId) ids.push(String(it.contentDetails.videoId));
		page = r?.nextPageToken ?? '';
		if (!page) break;
	}
	const out: Array<{videoId: string; title: string; publishedAt?: string; durationSeconds?: number}> = [];
	for (let i = 0; i < ids.length; i += 50) {
		const r = await googleJson(`${data}/videos?part=snippet,contentDetails&id=${ids.slice(i, i + 50).map(encodeURIComponent).join(',')}`, 'read your videos');
		for (const v of r?.items ?? []) {
			const dur = parseDuration(v?.contentDetails?.duration);
			out.push({videoId: String(v.id), title: String(v?.snippet?.title ?? v.id), ...(v?.snippet?.publishedAt ? {publishedAt: String(v.snippet.publishedAt)} : {}), ...(dur != null ? {durationSeconds: dur} : {})});
		}
	}
	return out;
}

async function report(params: Record<string, string>, action: string): Promise<{columnHeaders: Array<{name: string}>; rows: unknown[][]}> {
	const q = new URLSearchParams({ids: 'channel==MINE', ...params});
	const res = await googleFetch(`${googleEndpoint('analytics')}/reports?${q.toString()}`);
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw Object.assign(googleError(res.status, body, action), {httpStatus: res.status});
	return {columnHeaders: Array.isArray(body?.columnHeaders) ? body.columnHeaders : [], rows: Array.isArray(body?.rows) ? body.rows : []};
}

/** Basic stats for one video; drops engagedViews once if YouTube rejects the metric list. */
async function basicStats(videoId: string, start: string, end: string) {
	const base = {startDate: start, endDate: end, filters: `video==${videoId}`};
	try {
		return await report({...base, metrics: BASIC_METRICS.join(',')}, `read analytics for ${videoId}`);
	} catch (e) {
		if ((e as {httpStatus?: number}).httpStatus !== 400) throw e;
		return report({...base, metrics: BASIC_METRICS.filter((m) => m !== 'engagedViews').join(',')}, `read analytics for ${videoId}`);
	}
}

/** Last sync summary (workspace/analytics/youtube-sync.json), or null. */
export function lastSync(): SyncResult | null {
	try {
		return fs.existsSync(workspacePaths.youtubeSync) ? (JSON.parse(fs.readFileSync(workspacePaths.youtubeSync, 'utf8')) as SyncResult) : null;
	} catch {
		return null;
	}
}

/**
 * Pull analytics for every known video (and any channel Shorts not yet known) from the connected
 * channel. `days` = last N days (default: lifetime). Idempotent per day.
 */
export async function syncAnalytics(opts: {days?: number; discover?: boolean; onProgress?: (p: {done: number; total: number}) => void} = {}): Promise<SyncResult> {
	if (opts.days != null && (!Number.isInteger(opts.days) || opts.days < 1 || opts.days > 3650)) throw new PipelineError('--days must be a whole number between 1 and 3650.');
	await getAccessToken(); // fail fast, in plain English, when not connected
	const now = new Date();
	const syncedAt = now.toISOString();
	const today = ymd(now);
	const start = opts.days ? ymd(new Date(now.getTime() - opts.days * 86400_000)) : LIFETIME_START;
	const result: SyncResult = {syncedAt, period: {start, end: today, days: opts.days ?? null}, checked: 0, snapshotsAdded: 0, snapshotsUpdated: 0, retentionCurves: 0, discovered: [], linked: [], noData: [], warnings: []};

	// 1. discover channel Shorts
	if (opts.discover !== false) {
		try {
			const known = new Map(listVideos().map((v) => [v.videoId, v]));
			const index = episodeTitles();
			for (const u of await channelUploads()) {
				const prev = known.get(u.videoId);
				if (!prev && (u.durationSeconds == null || u.durationSeconds > 180)) continue; // only Shorts are added
				const rec: Record<string, unknown> = prev ? {...prev} : {videoId: u.videoId, title: u.title, snapshots: [], url: `https://www.youtube.com/shorts/${u.videoId}`};
				if (!rec.publishedAt && u.publishedAt) rec.publishedAt = u.publishedAt;
				if (rec.durationSeconds == null && u.durationSeconds != null) rec.durationSeconds = u.durationSeconds;
				if (!rec.episodeId) {
					const ep = matchEpisodeByTitle(u.title, index);
					if (ep) {
						rec.episodeId = ep;
						result.linked.push({videoId: u.videoId, episodeId: ep});
					}
				}
				const changed = !prev || JSON.stringify({...prev, updatedAt: ''}) !== JSON.stringify({...rec, updatedAt: ''});
				if (changed) upsertVideo(rec);
				if (!prev) result.discovered.push(u.videoId);
			}
		} catch (e) {
			result.warnings.push(`Could not list the channel's uploads: ${(e as Error).message}`);
		}
	}

	// 2 + 3. per-video analytics and retention
	const videos = listVideos().filter((v) => isYouTubeId(v.videoId));
	let done = 0;
	for (const v of videos) {
		result.checked++;
		let rec: VideoRecord = v;
		try {
			const r = await basicStats(v.videoId, start, today);
			const row = r.rows[0];
			const fields = row ? mapAnalyticsRow(r.columnHeaders, row) : {};
			if (!row || !Object.keys(fields).length) result.noData.push(v.videoId);
			else {
				const snap = MetricSnapshot.parse({capturedAt: syncedAt, periodStart: start, periodEnd: today, source: 'api', ...fields});
				const problems = snapshotProblems(snap);
				if (problems.length) result.warnings.push(`${v.videoId}: snapshot skipped — ${problems.join(' ')}`);
				else {
					const same = rec.snapshots.findIndex((s) => s.source === 'api' && s.periodEnd != null && s.capturedAt.slice(0, 10) === today && s.periodStart === start);
					const snapshots = [...rec.snapshots];
					if (same >= 0) {
						snapshots[same] = snap;
						result.snapshotsUpdated++;
					} else {
						snapshots.push(snap);
						result.snapshotsAdded++;
					}
					rec = upsertVideo({...rec, snapshots});
				}
			}
		} catch (e) {
			result.warnings.push(`${v.videoId}: ${(e as Error).message}`);
		}
		try {
			const r = await report({startDate: start, endDate: today, dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio,relativeRetentionPerformance', filters: `video==${v.videoId}`, sort: 'elapsedVideoTimeRatio'}, `read retention for ${v.videoId}`);
			const col = (n: string) => r.columnHeaders.findIndex((h) => h.name === n);
			const [ti, ai, ri] = [col('elapsedVideoTimeRatio'), col('audienceWatchRatio'), col('relativeRetentionPerformance')];
			const points: RetentionPoint[] = ti < 0 || ai < 0 ? [] : r.rows
				.filter((row) => typeof row[ti] === 'number' && typeof row[ai] === 'number')
				.map((row) => ({t: Math.min(1, Math.max(0, row[ti] as number)), ratio: Math.max(0, row[ai] as number), ...(ri >= 0 && typeof row[ri] === 'number' ? {relative: row[ri] as number} : {})}))
				.sort((a, b) => a.t - b.t);
			if (points.length) {
				rec = upsertVideo({...rec, retention: {points, capturedAt: syncedAt, source: 'api'}});
				result.retentionCurves++;
			}
		} catch (e) {
			result.warnings.push(`${v.videoId} retention: ${(e as Error).message}`);
		}
		opts.onProgress?.({done: ++done, total: videos.length});
	}

	writeFileAtomic(workspacePaths.youtubeSync, JSON.stringify(result, null, 2) + '\n');
	log.ok(`YouTube sync: ${result.checked} video(s) · ${result.snapshotsAdded} new snapshot(s), ${result.snapshotsUpdated} refreshed · ${result.retentionCurves} retention curve(s)${result.discovered.length ? ` · ${result.discovered.length} new Short(s) found` : ''}`);
	if (result.noData.length) log.info(`No data yet for ${result.noData.join(', ')} — YouTube Analytics usually lags 1–2 days.`);
	for (const w of result.warnings) log.warn(w);
	return result;
}
