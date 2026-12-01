/**
 * Story Radar — saturation measurement via the YouTube Data API v3.
 *
 * Runs ONLY when the environment variable named by settings.discovery.youtubeApiKeyEnv
 * (default YOUTUBE_API_KEY) holds a key. Otherwise saturation stays {status: 'unknown'};
 * nothing is ever estimated. `pageInfo.totalResults` is an approximation by YouTube's own
 * documentation, and the method string says so.
 */
import type {StoryCandidate} from '../../../intel/schema';
import {loadSettings} from '../store';
import {httpJson, redactUrl} from './http';

/** Env var name and whether it holds a key (the key itself is never returned or logged). */
export function youtubeKeyStatus(): {env: string; present: boolean} {
	let env = 'YOUTUBE_API_KEY';
	try {
		env = loadSettings().discovery.youtubeApiKeyEnv || env;
	} catch {
		/* defaults */
	}
	return {env, present: !!process.env[env]?.trim()};
}

/** Search URL for Shorts-length videos on a subject published in the last 24 months. */
export function youtubeSearchUrl(subject: string, key: string, now: Date): string {
	const after = new Date(Date.UTC(now.getUTCFullYear() - 2, now.getUTCMonth(), now.getUTCDate())).toISOString().replace(/\.\d{3}Z$/, 'Z');
	return `https://www.googleapis.com/youtube/v3/search?${new URLSearchParams({part: 'id', q: subject, type: 'video', videoDuration: 'short', publishedAfter: after, maxResults: '1', key}).toString()}`;
}

/**
 * Saturation signal for a subject: measured when a key is available, else unknown.
 * Throws on API errors (the caller records them and keeps saturation unknown).
 */
export async function measureSaturation(subject: string, now: Date = new Date()): Promise<StoryCandidate['signals']['saturation']> {
	const {env, present} = youtubeKeyStatus();
	if (!present) return {status: 'unknown', notes: `Not measured — set ${env} to a YouTube Data API v3 key to measure saturation.`};
	const url = youtubeSearchUrl(subject, process.env[env]!.trim(), now);
	const data = await httpJson<{pageInfo?: {totalResults?: number}}>(url);
	const value = data.pageInfo?.totalResults;
	if (typeof value !== 'number') return {status: 'unknown', notes: 'YouTube returned no totalResults.', query: subject};
	return {
		status: 'measured',
		value,
		query: `"${subject}"`,
		method: 'YouTube Data API v3 search (type=video, videoDuration=short, last 24 months); pageInfo.totalResults is an approximation, not an exact count.',
		at: now.toISOString(),
		notes: redactUrl(url).replace(/^https:\/\/www\.googleapis\.com/, ''),
	};
}
