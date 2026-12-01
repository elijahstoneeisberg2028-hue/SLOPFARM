/**
 * FEATURE: YouTube channel connection — OAuth 2.0 for a Google "Desktop app" client.
 *
 * Flow (Google "OAuth 2.0 for iOS & Desktop Apps", verified 2026-11-30 at
 * https://developers.google.com/identity/protocols/oauth2/native-app):
 *  - loopback redirect `http://127.0.0.1:<random port>` served by a one-shot local HTTP listener;
 *  - PKCE with code_challenge_method=S256 (Base64URL, no padding, SHA-256 of the verifier);
 *  - authorization endpoint https://accounts.google.com/o/oauth2/v2/auth,
 *    token endpoint https://oauth2.googleapis.com/token, revoke endpoint https://oauth2.googleapis.com/revoke;
 *  - `invalid_grant` on refresh = the refresh token expired or was revoked → the owner must reconnect.
 *  - Google (https://developers.google.com/identity/protocols/oauth2): a project whose OAuth consent
 *    screen is "External" with publishing status "Testing" is issued refresh tokens that expire in 7 days.
 *    Publishing the app ("In production") avoids that.
 *
 * Files (both git-ignored): workspace/config/google-client.json (the client JSON downloaded from
 * Google Cloud, key "installed") and workspace/config/youtube-token.json (tokens). Token values are
 * never logged, printed or returned by any function here.
 *
 * Tests point every Google endpoint at a local mock server with the IT_GOOGLE_* / IT_YOUTUBE_*
 * environment variables (see GOOGLE_ENDPOINTS); overrides are honoured only for 127.0.0.1/localhost.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {z} from 'zod';
import {PipelineError, log} from '../../log';
import {rel} from '../../paths';
import {workspacePaths} from '../paths';
import {writeFileAtomic} from '../store';

/* ================================================================ endpoints */

const ENDPOINT_DEFAULTS = {
	auth: ['IT_GOOGLE_AUTH_URL', 'https://accounts.google.com/o/oauth2/v2/auth'],
	token: ['IT_GOOGLE_TOKEN_URL', 'https://oauth2.googleapis.com/token'],
	revoke: ['IT_GOOGLE_REVOKE_URL', 'https://oauth2.googleapis.com/revoke'],
	data: ['IT_YOUTUBE_API_URL', 'https://www.googleapis.com/youtube/v3'],
	upload: ['IT_YOUTUBE_UPLOAD_URL', 'https://www.googleapis.com/upload/youtube/v3'],
	analytics: ['IT_YOUTUBE_ANALYTICS_URL', 'https://youtubeanalytics.googleapis.com/v2'],
} as const;

/** Google endpoint base URLs. Env overrides (tests) are accepted only when they point at 127.0.0.1 / localhost. */
export function googleEndpoint(which: keyof typeof ENDPOINT_DEFAULTS): string {
	const [env, def] = ENDPOINT_DEFAULTS[which];
	const v = process.env[env];
	if (v && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(v)) return v.replace(/\/$/, '');
	return def;
}

/**
 * Scopes requested. youtube.upload → videos.insert; youtube.readonly → channel + uploads list
 * (and, per a 2026 banner on the Analytics reports.query page, also needed there);
 * yt-analytics.readonly → YouTube Analytics reports.query; youtube.force-ssl → captions.insert
 * (captions.insert accepts youtube.force-ssl or youtubepartner only).
 */
export const YOUTUBE_SCOPES = [
	'https://www.googleapis.com/auth/youtube.upload',
	'https://www.googleapis.com/auth/youtube.readonly',
	'https://www.googleapis.com/auth/yt-analytics.readonly',
	'https://www.googleapis.com/auth/youtube.force-ssl',
];

const SCOPE_NAMES: Record<string, string> = {
	'https://www.googleapis.com/auth/youtube.upload': 'Upload videos',
	'https://www.googleapis.com/auth/youtube.readonly': 'View your YouTube account',
	'https://www.googleapis.com/auth/yt-analytics.readonly': 'View YouTube Analytics reports',
	'https://www.googleapis.com/auth/youtube.force-ssl': 'Manage your YouTube videos (needed for captions)',
};

/** Where the owner finds the click-by-click setup. */
export const SETUP_DOC = 'docs/YOUTUBE.md';

/* ================================================================ files */

/** The "installed" client from google-client.json. */
export interface GoogleClient {
	clientId: string;
	clientSecret?: string;
}

/** Stored tokens (workspace/config/youtube-token.json). */
export const YouTubeToken = z.object({
	version: z.literal(1).default(1),
	clientId: z.string(),
	accessToken: z.string(),
	expiresAt: z.string(),
	refreshToken: z.string().optional(),
	/** Set when Google reports a limited refresh-token lifetime (e.g. 7 days for "Testing" apps). */
	refreshTokenExpiresAt: z.string().optional(),
	scope: z.string().default(''),
	connectedAt: z.string(),
	refreshedAt: z.string().optional(),
	channel: z.object({id: z.string(), title: z.string(), handle: z.string().optional()}).optional(),
	/** Set when a refresh failed; the connection must be renewed. */
	problem: z.object({kind: z.enum(['expired', 'revoked']), at: z.string(), message: z.string()}).optional(),
});
export type YouTubeToken = z.infer<typeof YouTubeToken>;

/** Result of youtubeStatus(). `reason` is always a plain-English sentence with the next step. */
export interface YouTubeStatus {
	clientFile: boolean;
	connected: boolean;
	channel?: {id: string; title: string; handle?: string};
	reason: string;
	/** ISO time the connection stops working (Testing-mode apps), when Google told us. */
	expiresAt?: string;
}

const clientRel = () => rel(workspacePaths.googleClient).replace(/\\/g, '/');

/** Read google-client.json. Throws a PipelineError with the fix when missing or of the wrong kind. */
export function loadGoogleClient(): GoogleClient {
	const file = workspacePaths.googleClient;
	if (!fs.existsSync(file)) throw new PipelineError(`The Google setup file is missing. Follow ${SETUP_DOC} (about 10 minutes, once) and save the downloaded file as ${clientRel()}.`);
	let raw: any;
	try {
		raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
	} catch {
		throw new PipelineError(`${clientRel()} is not a valid JSON file. Download the client file again from Google Cloud (Clients → your Desktop client → Download JSON) and save it under that name.`);
	}
	if (raw?.web && !raw?.installed) throw new PipelineError(`${clientRel()} is a "Web application" client. Create a client of type "Desktop app" instead (see ${SETUP_DOC}) and save its JSON under the same name.`);
	const c = raw?.installed;
	if (!c || typeof c.client_id !== 'string' || !c.client_id) throw new PipelineError(`${clientRel()} does not look like a Google "Desktop app" client file (no "installed.client_id"). Download it again from Google Cloud → Google Auth Platform → Clients.`);
	return {clientId: c.client_id, clientSecret: typeof c.client_secret === 'string' && c.client_secret ? c.client_secret : undefined};
}

/** Stored tokens, or null when not connected (or the file is unreadable). */
export function loadToken(): YouTubeToken | null {
	const file = workspacePaths.youtubeToken;
	if (!fs.existsSync(file)) return null;
	try {
		const r = YouTubeToken.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')));
		return r.success ? r.data : null;
	} catch {
		return null;
	}
}

const saveToken = (t: YouTubeToken) => writeFileAtomic(workspacePaths.youtubeToken, JSON.stringify(YouTubeToken.parse(t), null, 2) + '\n');

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});

/** Plain-English "please reconnect" message for an expired/revoked refresh token. */
export const reconnectMessage = (kind: 'expired' | 'revoked' | 'unknown' = 'unknown'): string =>
	[
		kind === 'expired' ? 'Your YouTube connection has expired.' : kind === 'revoked' ? 'Google no longer accepts the saved YouTube connection (it was removed or has expired).' : 'The saved YouTube connection no longer works.',
		'Click "Reconnect" in Settings → YouTube (or run `npm run it -- youtube connect`) and sign in again.',
		'Tip: while your Google app is in "Testing" mode Google ends the connection every 7 days. To stop that, open Google Cloud → Google Auth Platform → Audience and click "Publish app".',
	].join(' ');

const missingScopes = (granted: string) => {
	const g = new Set(granted.split(/\s+/).filter(Boolean));
	return YOUTUBE_SCOPES.filter((s) => !g.has(s));
};

/* ================================================================ status */

/** Connection status from the local files (no network). */
export function youtubeStatus(): YouTubeStatus {
	let client: GoogleClient;
	try {
		client = loadGoogleClient();
	} catch (e) {
		return {clientFile: false, connected: false, reason: `Step 1 of 2 — ${(e as Error).message} Then click "Connect".`};
	}
	const t = loadToken();
	if (!t) return {clientFile: true, connected: false, reason: 'Step 2 of 2 — the Google setup file is in place. Click "Connect" (or run `npm run it -- youtube connect`) and sign in with the Google account that owns the channel.'};
	const base = {clientFile: true, connected: false, ...(t.channel ? {channel: t.channel} : {})};
	if (t.clientId !== client.clientId) return {...base, reason: 'The Google setup file was replaced since you connected. Click "Reconnect" to sign in again with the new one.'};
	if (t.problem) return {...base, reason: t.problem.message};
	if (!t.refreshToken && Date.parse(t.expiresAt) < Date.now()) return {...base, reason: reconnectMessage('expired')};
	if (t.refreshTokenExpiresAt && Date.parse(t.refreshTokenExpiresAt) < Date.now()) return {...base, reason: reconnectMessage('expired')};
	const missing = missingScopes(t.scope);
	if (missing.length) return {...base, reason: `Some permissions were not ticked when you connected (${missing.map((s) => SCOPE_NAMES[s] ?? s).join(', ')}). Click "Reconnect" and tick every box on Google's permission page.`};
	const who = t.channel ? `Connected to the channel "${t.channel.title}"${t.channel.handle ? ` (${t.channel.handle})` : ''}.` : 'Connected.';
	const exp = t.refreshTokenExpiresAt ? ` Google will end this connection on ${fmtDay(t.refreshTokenExpiresAt)} because your Google app is in "Testing" mode — publish the app (Google Cloud → Google Auth Platform → Audience → "Publish app") to stop that, or reconnect then.` : '';
	return {clientFile: true, connected: true, ...(t.channel ? {channel: t.channel} : {}), reason: who + exp, ...(t.refreshTokenExpiresAt ? {expiresAt: t.refreshTokenExpiresAt} : {})};
}

/* ================================================================ errors */

/** Turn a Google API error response into a plain-English PipelineError. `action` says what we were doing. */
export function googleError(status: number, body: any, action: string): PipelineError {
	const err = body?.error;
	const reasons: string[] = [...(Array.isArray(err?.errors) ? err.errors.map((x: any) => String(x?.reason ?? '')) : []), String(err?.status ?? ''), ...(Array.isArray(err?.details) ? err.details.map((d: any) => String(d?.reason ?? '')) : [])].filter(Boolean);
	const message = typeof err?.message === 'string' ? err.message : typeof err === 'string' ? `${err}${body?.error_description ? `: ${body.error_description}` : ''}` : `HTTP ${status}`;
	const has = (...r: string[]) => reasons.some((x) => r.includes(x));
	const details = [`Google said: ${message} (HTTP ${status}${reasons.length ? `, ${[...new Set(reasons)].join(', ')}` : ''})`];
	if (status === 401 || err === 'invalid_grant') return new PipelineError(`Could not ${action}: ${reconnectMessage('unknown')}`, details);
	if (has('quotaExceeded', 'dailyLimitExceeded', 'RATE_LIMIT_EXCEEDED', 'rateLimitExceeded', 'userRateLimitExceeded')) return new PipelineError(`Could not ${action}: your Google Cloud project has used up today's YouTube API allowance. It resets at midnight Pacific time — try again tomorrow.`, details);
	if (has('uploadLimitExceeded')) return new PipelineError(`Could not ${action}: YouTube says this channel has reached its upload limit for now. Wait a day and try again.`, details);
	if (has('accessNotConfigured', 'SERVICE_DISABLED')) return new PipelineError(`Could not ${action}: an API is not switched on in your Google Cloud project. Open Google Cloud → APIs & Services → Library, enable "YouTube Data API v3" and "YouTube Analytics API", wait a minute and try again.`, details);
	if (has('insufficientPermissions', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT', 'forbidden') && status === 403 && /scope|permission/i.test(message)) return new PipelineError(`Could not ${action}: the studio is missing a permission. Click "Reconnect" in Settings → YouTube and tick every box on Google's permission page.`, details);
	if (has('youtubeSignupRequired', 'channelNotFound')) return new PipelineError(`Could not ${action}: this Google account has no YouTube channel. Reconnect and pick the account (or Brand Account) that owns the channel.`, details);
	if (status >= 500) return new PipelineError(`Could not ${action}: YouTube had a temporary problem. Try again in a few minutes.`, details);
	if (status === 400) return new PipelineError(`Could not ${action}: YouTube rejected the request — ${message}`, details);
	if (status === 403) return new PipelineError(`Could not ${action}: YouTube refused — ${message}`, details);
	return new PipelineError(`Could not ${action}: ${message}`, details);
}

const readBody = async (res: Response): Promise<any> => {
	const text = await res.text();
	try {
		return text ? JSON.parse(text) : {};
	} catch {
		return {error: {message: text.slice(0, 300)}};
	}
};

/* ================================================================ tokens */

const tokenRequest = async (form: Record<string, string>): Promise<{ok: boolean; status: number; body: any}> => {
	let res: Response;
	try {
		res = await fetch(googleEndpoint('token'), {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams(form).toString()});
	} catch (e) {
		throw new PipelineError(`Could not reach Google to sign in (${(e as Error).message}). Check the internet connection and try again.`);
	}
	return {ok: res.ok, status: res.status, body: await readBody(res)};
};

const isoIn = (seconds: unknown) => new Date(Date.now() + Math.max(0, Number(seconds) || 3600) * 1000).toISOString();

/**
 * A valid access token, refreshed automatically when it expires within a minute (or when `force`).
 * Throws a plain-English PipelineError when not connected or when the refresh token stopped working
 * (and records that in the token file so status() can say so).
 */
export async function getAccessToken(opts: {force?: boolean} = {}): Promise<string> {
	const st = youtubeStatus();
	const t = loadToken();
	if (!t) throw new PipelineError(st.clientFile ? 'YouTube is not connected yet. Click "Connect" in Settings → YouTube (or run `npm run it -- youtube connect`).' : st.reason);
	if (!st.connected) throw new PipelineError(st.reason);
	if (!opts.force && Date.parse(t.expiresAt) - 60_000 > Date.now()) return t.accessToken;
	if (!t.refreshToken) throw new PipelineError(reconnectMessage('expired'));
	const client = loadGoogleClient();
	const r = await tokenRequest({grant_type: 'refresh_token', refresh_token: t.refreshToken, client_id: client.clientId, ...(client.clientSecret ? {client_secret: client.clientSecret} : {})});
	if (!r.ok) {
		if (r.body?.error === 'invalid_grant') {
			const kind = t.refreshTokenExpiresAt && Date.parse(t.refreshTokenExpiresAt) <= Date.now() + 60_000 ? 'expired' : 'revoked';
			saveToken({...t, problem: {kind, at: new Date().toISOString(), message: reconnectMessage(kind)}});
			throw new PipelineError(reconnectMessage(kind));
		}
		throw googleError(r.status, r.body, 'renew the YouTube connection');
	}
	const next: YouTubeToken = {
		...t,
		accessToken: String(r.body.access_token),
		expiresAt: isoIn(r.body.expires_in),
		refreshedAt: new Date().toISOString(),
		...(r.body.refresh_token ? {refreshToken: String(r.body.refresh_token)} : {}),
		...(r.body.refresh_token_expires_in ? {refreshTokenExpiresAt: isoIn(r.body.refresh_token_expires_in)} : {}),
		...(r.body.scope ? {scope: String(r.body.scope)} : {}),
	};
	saveToken(next);
	return next.accessToken;
}

/**
 * fetch() with the owner's access token. A 401 triggers one forced refresh and a retry.
 * Returns the raw Response; callers decide what an error means (see googleError).
 */
export async function googleFetch(url: string, init: RequestInit = {}): Promise<Response> {
	const go = async (token: string) => {
		const headers = new Headers(init.headers);
		headers.set('Authorization', `Bearer ${token}`);
		try {
			return await fetch(url, {...init, headers});
		} catch (e) {
			throw new PipelineError(`Could not reach YouTube (${(e as Error).message}). Check the internet connection and try again.`);
		}
	};
	const res = await go(await getAccessToken());
	if (res.status !== 401) return res;
	return go(await getAccessToken({force: true}));
}

/** GET a JSON resource with the owner's token; throws googleError on failure. */
export async function googleJson(url: string, action: string): Promise<any> {
	const res = await googleFetch(url);
	const body = await readBody(res);
	if (!res.ok) throw googleError(res.status, body, action);
	return body;
}

/* ================================================================ connect */

/** Open a URL in the default browser (Windows: rundll32 url handler, macOS: open, Linux: xdg-open). */
export function openInBrowser(url: string): boolean {
	const [cmd, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
	try {
		spawn(cmd, args as string[], {detached: true, stdio: 'ignore'}).on('error', () => undefined).unref();
		return true;
	} catch {
		return false;
	}
}

const b64url = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const page = (title: string, text: string, ok: boolean) =>
	`<!doctype html><meta charset="utf-8"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 16px;line-height:1.5"><h1 style="color:${ok ? '#1a7f37' : '#b42318'}">${title}</h1><p>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p><p>You can close this tab and go back to the studio.</p></body>`;

let pending: {cancel: (why: string) => void} | null = null;

/** Options for connectYouTube. */
export interface ConnectOptions {
	/** Open the consent page in the default browser (CLI). The dashboard opens it in the UI instead. */
	openBrowser?: boolean;
	/** Called with the Google consent URL as soon as the local listener is ready. */
	onUrl?: (url: string) => void;
	/** Give up after this long (default 5 minutes). */
	timeoutMs?: number;
}

/**
 * Connect the owner's YouTube channel: local loopback listener + PKCE consent in the browser,
 * code exchange, channel lookup, token file. Resolves with the new status. Starting a new
 * connection cancels one that is still waiting.
 */
export async function connectYouTube(opts: ConnectOptions = {}): Promise<YouTubeStatus> {
	const client = loadGoogleClient();
	pending?.cancel('A newer "Connect" was started, so this one was cancelled.');
	const verifier = b64url(crypto.randomBytes(48));
	const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
	const state = b64url(crypto.randomBytes(16));
	const timeoutMs = opts.timeoutMs ?? 5 * 60_000;

	return new Promise<YouTubeStatus>((resolve, reject) => {
		let settled = false;
		let timer: NodeJS.Timeout | undefined;
		const server = http.createServer();
		const finish = (err: Error | null, value?: YouTubeStatus) => {
			if (settled) return;
			settled = true;
			if (timer) clearTimeout(timer);
			pending = null;
			setTimeout(() => server.close(), 200).unref();
			if (err) reject(err);
			else resolve(value!);
		};
		pending = {cancel: (why) => finish(new PipelineError(why))};
		server.on('request', (req, res) => {
			const url = new URL(req.url ?? '/', 'http://127.0.0.1');
			if (url.pathname !== '/') {
				res.writeHead(404).end();
				return;
			}
			const reply = (status: number, title: string, text: string, ok: boolean) => res.writeHead(status, {'Content-Type': 'text/html; charset=utf-8'}).end(page(title, text, ok));
			if (url.searchParams.get('state') !== state) return void reply(400, 'Link expired', 'This sign-in link is not the latest one. Start "Connect" again from the studio.', false);
			const error = url.searchParams.get('error');
			if (error) {
				const msg = error === 'access_denied' ? 'You cancelled on Google\'s page (or your account is not listed as a test user). Nothing was connected. If you were blocked, add your Google account under Google Auth Platform → Audience → Test users, then click "Connect" again.' : `Google reported "${error}". Nothing was connected. Click "Connect" to try again.`;
				reply(400, 'Not connected', msg, false);
				return finish(new PipelineError(msg));
			}
			const code = url.searchParams.get('code');
			if (!code) return void reply(400, 'Not connected', 'Google did not send a sign-in code. Click "Connect" to try again.', false);
			void (async () => {
				try {
					const port = (server.address() as {port: number}).port;
					const r = await tokenRequest({grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: `http://127.0.0.1:${port}`, client_id: client.clientId, ...(client.clientSecret ? {client_secret: client.clientSecret} : {})});
					if (!r.ok) throw googleError(r.status, r.body, 'finish signing in');
					const scope = String(r.body.scope ?? '');
					const missing = missingScopes(scope);
					if (missing.length) throw new PipelineError(`Not connected: some permissions were not ticked on Google's page (${missing.map((s) => SCOPE_NAMES[s] ?? s).join(', ')}). Click "Connect" again and tick every box.`);
					const accessToken = String(r.body.access_token);
					const chRes = await fetch(`${googleEndpoint('data')}/channels?part=snippet&mine=true`, {headers: {Authorization: `Bearer ${accessToken}`}});
					const ch = await readBody(chRes);
					if (!chRes.ok) throw googleError(chRes.status, ch, 'look up your channel');
					const item = ch?.items?.[0];
					if (!item) throw new PipelineError('Not connected: this Google account has no YouTube channel. Click "Connect" again and choose the account (or Brand Account) that owns the channel.');
					const now = new Date().toISOString();
					saveToken({
						version: 1,
						clientId: client.clientId,
						accessToken,
						expiresAt: isoIn(r.body.expires_in),
						...(r.body.refresh_token ? {refreshToken: String(r.body.refresh_token)} : {}),
						...(r.body.refresh_token_expires_in ? {refreshTokenExpiresAt: isoIn(r.body.refresh_token_expires_in)} : {}),
						scope,
						connectedAt: now,
						channel: {id: String(item.id), title: String(item.snippet?.title ?? item.id), ...(item.snippet?.customUrl ? {handle: String(item.snippet.customUrl)} : {})},
					});
					const st = youtubeStatus();
					reply(200, 'Connected', `The studio is now connected to "${st.channel?.title ?? 'your channel'}".`, true);
					finish(null, st);
				} catch (e) {
					reply(400, 'Not connected', (e as Error).message, false);
					finish(e as Error);
				}
			})();
		});
		server.on('error', (e) => finish(new PipelineError(`Could not start the local sign-in helper: ${e.message}`)));
		server.listen(0, '127.0.0.1', () => {
			const port = (server.address() as {port: number}).port;
			const q = new URLSearchParams({client_id: client.clientId, redirect_uri: `http://127.0.0.1:${port}`, response_type: 'code', scope: YOUTUBE_SCOPES.join(' '), code_challenge: challenge, code_challenge_method: 'S256', state, access_type: 'offline', prompt: 'consent'});
			const url = `${googleEndpoint('auth')}?${q.toString()}`;
			timer = setTimeout(() => finish(new PipelineError('Nobody finished signing in within 5 minutes, so the connection attempt was stopped. Click "Connect" to try again.')), timeoutMs);
			timer.unref();
			opts.onUrl?.(url);
			if (opts.openBrowser) {
				if (!openInBrowser(url)) log.warn('Could not open the browser automatically — open the link above yourself.');
			}
		});
	});
}

/** Disconnect: revoke the grant at Google (best effort) and delete the local token file. */
export async function disconnectYouTube(): Promise<{revoked: boolean; status: YouTubeStatus}> {
	const t = loadToken();
	let revoked = false;
	if (t) {
		const token = t.refreshToken ?? t.accessToken;
		try {
			const res = await fetch(googleEndpoint('revoke'), {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({token}).toString()});
			revoked = res.ok;
		} catch {
			revoked = false;
		}
	}
	try {
		fs.unlinkSync(workspacePaths.youtubeToken);
	} catch {
		/* not connected */
	}
	return {revoked, status: youtubeStatus()};
}
