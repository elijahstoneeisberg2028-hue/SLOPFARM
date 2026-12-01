/**
 * Story Radar — polite HTTP client for public discovery sources.
 *
 *  - Descriptive User-Agent, no personal data, no cookies.
 *  - At most one request START per second across all sources (requests may overlap when
 *    a slow server needs it; see `mapLimit`).
 *  - Timeouts and up to three retries on 429/5xx (Retry-After honoured, else exponential back-off);
 *    failures surface as PipelineErrors.
 *  - Record/replay: `setHttpMode('record', dir)` stores every response as JSON under `dir`;
 *    `setHttpMode('replay', dir)` serves them back offline (tests). The fixture key is a hash
 *    of the URL; request headers that carry keys are never stored, and `key=` query values are
 *    redacted from stored URLs.
 */
import fs from 'node:fs';
import path from 'node:path';
import {shortHash} from '../../../intel/text';
import {PipelineError} from '../../log';
import {ensureDir} from '../../paths';

/** User-Agent sent with every discovery request (no personal data). */
export const RADAR_USER_AGENT = 'InterestingTradesStoryRadar/1.0 (local editorial research tool)';

type Mode = 'live' | 'record' | 'replay';
let mode: Mode = 'live';
let fixtureDir: string | null = null;
let lastStart = 0;
let minIntervalMs = 1000;

/** Switch between live requests, recording responses, and offline replay of recorded responses. */
export function setHttpMode(m: Mode, dir?: string): void {
	mode = m;
	fixtureDir = dir ?? null;
	if (m !== 'live' && !dir) throw new PipelineError(`http mode "${m}" needs a fixture directory`);
}

/** Current mode (for diagnostics). */
export const httpMode = (): {mode: Mode; dir: string | null} => ({mode, dir: fixtureDir});

/** Override the minimum interval between request starts (ms). Never below 1000 in live mode. */
export function setMinInterval(ms: number): void {
	minIntervalMs = Math.max(1000, ms);
}

/** URL with secrets (key=…) redacted, used as the fixture key and in logs. */
export const redactUrl = (url: string): string => url.replace(/([?&](key|api_key|apikey)=)[^&]+/gi, '$1REDACTED');

const fixtureFile = (url: string) => path.join(fixtureDir!, `${shortHash(redactUrl(url))}.json`);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function throttle(): Promise<void> {
	const now = Date.now();
	const next = Math.max(now, lastStart + minIntervalMs);
	lastStart = next;
	if (next > now) await wait(next - now);
}

const MAX_ATTEMPTS = 4;

/** Wait before retrying a 429/5xx: Retry-After when given (capped at 60 s), else 5/10/20 s for 429 and 2/4/8 s for 5xx. */
export function backoffMs(status: number, retryAfter: string | null, attempt: number): number {
	const ra = Number(retryAfter);
	if (retryAfter && Number.isFinite(ra) && ra >= 0) return Math.min(60, Math.max(1, ra)) * 1000;
	return (status === 429 ? 5000 : 2000) * 2 ** attempt;
}

/** Response of `httpGet`. */
export interface HttpResult {
	status: number;
	text: string;
	url: string;
}

/**
 * GET a URL politely. Throws a PipelineError on network failure, timeout or a non-2xx status
 * (after up to three retries for 429/5xx).
 */
export async function httpGet(url: string, opts: {timeoutMs?: number; accept?: string; headers?: Record<string, string>} = {}): Promise<HttpResult> {
	if (mode === 'replay') {
		const f = fixtureFile(url);
		if (!fs.existsSync(f)) throw new PipelineError(`No recorded response for ${redactUrl(url)} (replay mode, ${path.basename(f)})`);
		const rec = JSON.parse(fs.readFileSync(f, 'utf8')) as HttpResult;
		if (rec.status < 200 || rec.status >= 300) throw new PipelineError(`HTTP ${rec.status} from ${new URL(url).host} (recorded)`);
		return rec;
	}
	const timeoutMs = opts.timeoutMs ?? 20000;
	let lastErr = '';
	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		await throttle();
		try {
			const res = await fetch(url, {
				headers: {'User-Agent': RADAR_USER_AGENT, 'Api-User-Agent': RADAR_USER_AGENT, Accept: opts.accept ?? 'application/json', ...(opts.headers ?? {})},
				signal: AbortSignal.timeout(timeoutMs),
				redirect: 'follow',
			});
			const text = await res.text();
			const out: HttpResult = {status: res.status, text, url: redactUrl(url)};
			if (mode === 'record' && fixtureDir) {
				ensureDir(fixtureDir);
				fs.writeFileSync(fixtureFile(url), JSON.stringify(out, null, 1) + '\n');
			}
			if (res.ok) return out;
			lastErr = `HTTP ${res.status} from ${new URL(url).host}`;
			if (res.status !== 429 && res.status < 500) break;
			if (attempt < MAX_ATTEMPTS - 1) await wait(backoffMs(res.status, res.headers.get('retry-after'), attempt));
		} catch (e) {
			const err = e as Error;
			lastErr = err.name === 'TimeoutError' || err.name === 'AbortError' ? `timed out after ${Math.round(timeoutMs / 1000)} s (${new URL(url).host})` : `${new URL(url).host}: ${err.message}`;
			if (attempt >= 1) break; // network errors and timeouts are retried once only
		}
	}
	throw new PipelineError(lastErr || `request failed: ${redactUrl(url)}`);
}

/** GET and parse JSON. */
export async function httpJson<T = any>(url: string, opts: {timeoutMs?: number; headers?: Record<string, string>} = {}): Promise<T> {
	const r = await httpGet(url, opts);
	try {
		return JSON.parse(r.text) as T;
	} catch {
		throw new PipelineError(`Expected JSON from ${new URL(url).host} but got something else (${r.text.slice(0, 80).replace(/\s+/g, ' ')}…)`);
	}
}

/** Map with bounded concurrency (request starts are still throttled to 1/s by httpGet). */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
	const out: R[] = new Array(items.length);
	let next = 0;
	const workers = Array.from({length: Math.max(1, Math.min(limit, items.length))}, async () => {
		while (next < items.length) {
			const i = next++;
			out[i] = await fn(items[i], i);
		}
	});
	await Promise.all(workers);
	return out;
}
