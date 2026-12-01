/**
 * YouTube suite — OAuth connection, token refresh, upload gates, dry run, resumable upload,
 * captions, no re-upload, analytics sync. Every Google endpoint is a local mock server
 * (IT_GOOGLE_* / IT_YOUTUBE_* env overrides); no real credentials, no real Google traffic.
 * Uses a temporary workspace (workspacePaths redirected) and a temporary copy of
 * barings-leeson-v2 (episodes/zz-test-youtube-<pid>, tiny fake video); both are removed afterwards.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {PipelineError} from '../../log';
import {EPISODES} from '../../paths';
import {getVideo} from '../analytics';
import {safeFileName, workspacePaths} from '../paths';
import {YOUTUBE_SCOPES, connectYouTube, disconnectYouTube, getAccessToken, googleEndpoint, loadToken, youtubeStatus} from '../youtube/auth';
import {fitTags, loadUploadRecord, truncateBytes, uploadEpisode, uploadGates} from '../youtube/upload';
import {LIFETIME_START, syncAnalytics} from '../youtube/sync';
import {register as registerYouTubeRoutes} from '../../../dashboard/routes/youtube';
import type {Check} from './types';

const FIXTURE = 'barings-leeson-v2';
const VID = 'vidABCDEFGH';
const LOCKED = 'vidLOCKED01';
const SHORT = 'shortXYZ123';
const LONG = 'longVid0001';

const b64url = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Mock of Google's token, Data API, upload and Analytics endpoints. */
function mockGoogle() {
	const st = {
		challenge: '',
		refreshes: 0,
		revoked: 0,
		sessions: 0,
		puts: 0,
		failNextChunk: 1, // 503 on the 2nd chunk once
		received: Buffer.alloc(0),
		total: 0,
		meta: null as any,
		returnPrivacy: null as string | null,
		nextVideoId: VID,
		captions: [] as string[],
		views: 1200,
		reports: 0,
		unauthorized: 0,
	};
	let base = '';
	const json = (res: http.ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => res.writeHead(status, {'Content-Type': 'application/json', ...headers}).end(JSON.stringify(body));
	const server = http.createServer((req, res) => {
		const chunks: Buffer[] = [];
		req.on('data', (c: Buffer) => chunks.push(c));
		req.on('end', () => {
			const body = Buffer.concat(chunks);
			const url = new URL(req.url ?? '/', base);
			const p = url.pathname;
			const authed = /^Bearer at-\d+$/.test(String(req.headers.authorization ?? ''));
			if (p === '/token') {
				const f = new URLSearchParams(body.toString());
				if (f.get('grant_type') === 'authorization_code') {
					const ok = f.get('code') === 'good-code' && b64url(crypto.createHash('sha256').update(f.get('code_verifier') ?? '').digest()) === st.challenge && f.get('client_id') === 'cid.apps.googleusercontent.com';
					return ok ? json(res, 200, {access_token: 'at-1', expires_in: 3599, refresh_token: 'rt-1', refresh_token_expires_in: 604799, scope: YOUTUBE_SCOPES.join(' '), token_type: 'Bearer'}) : json(res, 400, {error: 'invalid_grant', error_description: 'bad code or verifier'});
				}
				if (f.get('grant_type') === 'refresh_token') {
					if (f.get('refresh_token') !== 'rt-1') return json(res, 400, {error: 'invalid_grant', error_description: 'Token has been expired or revoked.'});
					st.refreshes++;
					return json(res, 200, {access_token: `at-${st.refreshes + 1}`, expires_in: 3599, scope: YOUTUBE_SCOPES.join(' ')});
				}
				return json(res, 400, {error: 'unsupported_grant_type'});
			}
			if (p === '/revoke') {
				st.revoked++;
				return json(res, 200, {});
			}
			if (!authed) {
				st.unauthorized++;
				return json(res, 401, {error: {code: 401, message: 'Request had invalid authentication credentials.', status: 'UNAUTHENTICATED'}});
			}
			if (p === '/yt/channels') {
				if (url.searchParams.get('part') === 'snippet') return json(res, 200, {items: [{id: 'UCtest', snippet: {title: 'Test Channel', customUrl: '@testchannel'}}]});
				return json(res, 200, {items: [{id: 'UCtest', contentDetails: {relatedPlaylists: {uploads: 'UUtest'}}}]});
			}
			if (p === '/yt/playlistItems') return json(res, 200, {items: [VID, SHORT, LONG].map((v) => ({contentDetails: {videoId: v}}))});
			if (p === '/yt/videos') {
				const all: Record<string, unknown> = {
					[VID]: {id: VID, snippet: {title: 'Uploaded title', publishedAt: '2026-11-01T10:00:00Z'}, contentDetails: {duration: 'PT59S'}},
					[SHORT]: {id: SHORT, snippet: {title: 'Some Other Short Nobody Made Here', publishedAt: '2026-10-01T10:00:00Z'}, contentDetails: {duration: 'PT45S'}},
					[LONG]: {id: LONG, snippet: {title: 'A long video', publishedAt: '2026-09-01T10:00:00Z'}, contentDetails: {duration: 'PT10M'}},
				};
				return json(res, 200, {items: (url.searchParams.get('id') ?? '').split(',').map((i) => all[i]).filter(Boolean)});
			}
			if (p === '/up/videos' && req.method === 'POST') {
				st.sessions++;
				st.meta = JSON.parse(body.toString());
				st.total = Number(req.headers['x-upload-content-length']);
				st.received = Buffer.alloc(0);
				return json(res, 200, {}, {Location: `${base}/session/${st.sessions}`});
			}
			if (p.startsWith('/session/') && req.method === 'PUT') {
				st.puts++;
				const range = String(req.headers['content-range'] ?? '');
				const done = () => {
					const vid = st.nextVideoId;
					return json(res, 200, {id: vid, status: {privacyStatus: st.returnPrivacy ?? st.meta?.status?.privacyStatus, uploadStatus: 'uploaded'}});
				};
				const partial = () => res.writeHead(308, st.received.length ? {Range: `bytes=0-${st.received.length - 1}`} : {}).end();
				if (/^bytes \*\//.test(range)) return st.received.length === st.total ? done() : partial();
				const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(range);
				if (!m) return json(res, 400, {error: {message: 'bad range'}});
				if (st.received.length > 0 && st.failNextChunk > 0) {
					st.failNextChunk--;
					st.received = Buffer.concat([st.received, body.subarray(0, 1000)]); // partial arrival, then failure
					return json(res, 503, {error: {code: 503, message: 'Backend Error'}});
				}
				if (Number(m[1]) !== st.received.length) return partial();
				st.received = Buffer.concat([st.received, body]);
				return st.received.length >= st.total ? done() : partial();
			}
			if (p === '/up/captions') {
				st.captions.push(body.toString());
				return json(res, 200, {id: `cap${st.captions.length}`});
			}
			if (p === '/an/reports') {
				st.reports++;
				const video = (url.searchParams.get('filters') ?? '').replace('video==', '');
				if (url.searchParams.get('ids') !== 'channel==MINE') return json(res, 400, {error: {message: 'ids required'}});
				if (url.searchParams.get('dimensions') === 'elapsedVideoTimeRatio') {
					const headers = [{name: 'elapsedVideoTimeRatio', columnType: 'DIMENSION'}, {name: 'audienceWatchRatio', columnType: 'METRIC'}, {name: 'relativeRetentionPerformance', columnType: 'METRIC'}];
					return json(res, 200, video === VID ? {columnHeaders: headers, rows: [[0.5, 0.6, 0.55], [0.01, 1.0, 0.5], [1, 0.3, 0.5]]} : {columnHeaders: headers});
				}
				const metrics = (url.searchParams.get('metrics') ?? '').split(',');
				const values: Record<string, number> = {views: st.views, engagedViews: 1000, estimatedMinutesWatched: 600, averageViewDuration: 30, averageViewPercentage: 75.5, likes: 50, comments: 4, shares: 7, subscribersGained: 3, subscribersLost: 1};
				const columnHeaders = metrics.map((name) => ({name, columnType: 'METRIC', dataType: 'INTEGER'}));
				if (video !== VID) return json(res, 200, {kind: 'youtubeAnalytics#resultTable', columnHeaders});
				return json(res, 200, {kind: 'youtubeAnalytics#resultTable', columnHeaders, rows: [metrics.map((m) => values[m] ?? 0)]});
			}
			return json(res, 404, {error: {message: `mock: no route ${req.method} ${p}`}});
		});
	});
	return {
		st,
		start: () =>
			new Promise<string>((resolve) =>
				server.listen(0, '127.0.0.1', () => {
					base = `http://127.0.0.1:${(server.address() as {port: number}).port}`;
					resolve(base);
				}),
			),
		stop: () => new Promise<void>((r) => server.close(() => r())),
	};
}

/** Copy the fixture's inputs (not its 20 MB video) to a temp episode id. */
function copyFixture(newId: string): string {
	const src = path.join(EPISODES, FIXTURE);
	const dst = path.join(EPISODES, newId);
	fs.rmSync(dst, {recursive: true, force: true});
	fs.mkdirSync(path.join(dst, 'lab'), {recursive: true});
	for (const f of ['episode.json', 'research.json']) {
		const j = JSON.parse(fs.readFileSync(path.join(src, f), 'utf8'));
		if (f === 'episode.json') j.id = newId;
		else j.episodeId = newId;
		fs.writeFileSync(path.join(dst, f), JSON.stringify(j, null, 2));
	}
	if (fs.existsSync(path.join(src, 'data'))) fs.cpSync(path.join(src, 'data'), path.join(dst, 'data'), {recursive: true});
	const pkg = JSON.parse(fs.readFileSync(path.join(src, 'lab', 'packaging.json'), 'utf8'));
	pkg.episodeId = newId;
	pkg.selection = {title: null, cover: null, thumbnail: null};
	fs.writeFileSync(path.join(dst, 'lab', 'packaging.json'), JSON.stringify(pkg, null, 2));
	fs.mkdirSync(path.join(dst, 'subtitles'), {recursive: true});
	fs.copyFileSync(path.join(src, 'subtitles', `${FIXTURE}.srt`), path.join(dst, 'subtitles', `${newId}.srt`));
	fs.mkdirSync(path.join(dst, 'render'), {recursive: true});
	fs.writeFileSync(path.join(dst, 'render', `${newId}.mp4`), crypto.randomBytes(700_000));
	return dst;
}

/** Redirect workspacePaths into a temp folder; returns a restore function. */
function redirectWorkspace(root: string): () => void {
	const saved = {...workspacePaths};
	const videos = path.join(root, 'analytics', 'videos');
	Object.assign(workspacePaths, {
		root,
		config: path.join(root, 'config'),
		settings: path.join(root, 'config', 'settings.json'),
		googleClient: path.join(root, 'config', 'google-client.json'),
		youtubeToken: path.join(root, 'config', 'youtube-token.json'),
		youtubeSync: path.join(root, 'analytics', 'youtube-sync.json'),
		analytics: path.join(root, 'analytics'),
		videos,
		video: (id: string) => path.join(videos, `${safeFileName(id)}.json`),
		imports: path.join(root, 'analytics', 'imports'),
	});
	return () => Object.assign(workspacePaths, saved);
}

const ENV = ['IT_GOOGLE_AUTH_URL', 'IT_GOOGLE_TOKEN_URL', 'IT_GOOGLE_REVOKE_URL', 'IT_YOUTUBE_API_URL', 'IT_YOUTUBE_UPLOAD_URL', 'IT_YOUTUBE_ANALYTICS_URL', 'IT_YOUTUBE_AUTO_SYNC'];

const rejects = async (fn: () => Promise<unknown>, re?: RegExp): Promise<string | null> => {
	try {
		await fn();
		return null;
	} catch (e) {
		const msg = e instanceof PipelineError ? `${e.message} ${e.details.join(' ')}` : `NOT-PIPELINE ${(e as Error).message}`;
		return !re || re.test(msg) ? msg : `MISMATCH ${msg}`;
	}
};

export const run = async (check: Check): Promise<void> => {
	const mock = mockGoogle();
	const base = await mock.start();
	const savedEnv = Object.fromEntries(ENV.map((k) => [k, process.env[k]]));
	Object.assign(process.env, {
		IT_GOOGLE_AUTH_URL: `${base}/auth`,
		IT_GOOGLE_TOKEN_URL: `${base}/token`,
		IT_GOOGLE_REVOKE_URL: `${base}/revoke`,
		IT_YOUTUBE_API_URL: `${base}/yt`,
		IT_YOUTUBE_UPLOAD_URL: `${base}/up`,
		IT_YOUTUBE_ANALYTICS_URL: `${base}/an`,
		IT_YOUTUBE_AUTO_SYNC: '0',
	});
	const tmpWs = fs.mkdtempSync(path.join(os.tmpdir(), 'it-youtube-'));
	const restoreWs = redirectWorkspace(tmpWs);
	const tmpId = `zz-test-youtube-${process.pid}`;
	try {
		// Safety: every endpoint must point at the mock before anything runs.
		const endpoints = (['auth', 'token', 'revoke', 'data', 'upload', 'analytics'] as const).map((k) => googleEndpoint(k));
		const safe = endpoints.every((u) => u.startsWith(base));
		check('youtube: every Google endpoint points at the local mock', safe, endpoints.join(' '));
		if (!safe) return;
		check('youtube: env overrides to non-local hosts are ignored', (() => {
			const prev = process.env.IT_GOOGLE_TOKEN_URL;
			process.env.IT_GOOGLE_TOKEN_URL = 'https://evil.example.com/token';
			const v = googleEndpoint('token');
			process.env.IT_GOOGLE_TOKEN_URL = prev;
			return v === 'https://oauth2.googleapis.com/token';
		})());

		/* ---------------------------------------------------------------- status & connect */
		const s0 = youtubeStatus();
		check('youtube: status without client file → not connected, explains the setup file', !s0.clientFile && !s0.connected && /google-client\.json/.test(s0.reason) && /docs\/YOUTUBE\.md/.test(s0.reason), s0.reason);
		check('youtube: getAccessToken without setup throws a plain-English error', !!(await rejects(() => getAccessToken(), /google-client\.json|not connected/i)));
		fs.mkdirSync(workspacePaths.config, {recursive: true});
		fs.writeFileSync(workspacePaths.googleClient, JSON.stringify({web: {client_id: 'x'}}));
		check('youtube: a "Web application" client file is explained', /Desktop app/.test(youtubeStatus().reason), youtubeStatus().reason);
		fs.writeFileSync(workspacePaths.googleClient, JSON.stringify({installed: {client_id: 'cid.apps.googleusercontent.com', client_secret: 'test-secret', redirect_uris: ['http://localhost']}}));
		const s1 = youtubeStatus();
		check('youtube: client file present, not connected → "Connect" next step', s1.clientFile && !s1.connected && /Connect/.test(s1.reason), s1.reason);

		let consentUrl = '';
		const connecting = connectYouTube({onUrl: (u) => (consentUrl = u), timeoutMs: 20_000});
		for (let i = 0; i < 100 && !consentUrl; i++) await new Promise((r) => setTimeout(r, 20));
		const cu = new URL(consentUrl);
		const redirect = cu.searchParams.get('redirect_uri') ?? '';
		mock.st.challenge = cu.searchParams.get('code_challenge') ?? '';
		check('youtube: consent URL uses PKCE S256, loopback 127.0.0.1 redirect and all four scopes', consentUrl.startsWith(`${base}/auth?`) && cu.searchParams.get('code_challenge_method') === 'S256' && /^http:\/\/127\.0\.0\.1:\d+$/.test(redirect) && YOUTUBE_SCOPES.every((s) => (cu.searchParams.get('scope') ?? '').split(' ').includes(s)), consentUrl);
		const bad = await fetch(`${redirect}/?code=good-code&state=wrong`);
		check('youtube: callback with a wrong state is refused', bad.status === 400 && /Link expired/.test(await bad.text()));
		const cb = await fetch(`${redirect}/?code=good-code&state=${encodeURIComponent(cu.searchParams.get('state') ?? '')}`);
		const cbText = await cb.text();
		const s2 = await connecting;
		check('youtube: callback page says Connected', cb.status === 200 && /Connected/.test(cbText), cbText.slice(0, 200));
		check('youtube: connected with channel title + handle', s2.connected && s2.channel?.title === 'Test Channel' && s2.channel?.handle === '@testchannel', JSON.stringify(s2));
		check('youtube: Testing-mode 7-day expiry is reported in plain English', !!s2.expiresAt && /Testing/.test(s2.reason) && /Publish app/.test(s2.reason), s2.reason);
		check('youtube: status never contains token values', !/at-1|rt-1|test-secret/.test(JSON.stringify(youtubeStatus())));

		/* ---------------------------------------------------------------- token refresh */
		check('youtube: fresh access token used without refreshing', (await getAccessToken()) === 'at-1' && mock.st.refreshes === 0);
		const tok = loadToken()!;
		fs.writeFileSync(workspacePaths.youtubeToken, JSON.stringify({...tok, expiresAt: new Date(Date.now() - 1000).toISOString()}));
		const refreshed = await getAccessToken();
		check('youtube: expired access token is refreshed automatically and saved', refreshed === 'at-2' && mock.st.refreshes === 1 && loadToken()?.accessToken === 'at-2' && loadToken()?.refreshToken === 'rt-1');
		check('youtube: refreshed token is reused', (await getAccessToken()) === 'at-2' && mock.st.refreshes === 1);

		/* ---------------------------------------------------------------- gates */
		copyFixture(tmpId);
		const lp = path.join(EPISODES, tmpId);
		// The owner may already have approved the fixture's claims: reset reviews in the temp copy so the gate test is independent of real data.
		{
			const rf = path.join(lp, 'research.json');
			const r = JSON.parse(fs.readFileSync(rf, 'utf8'));
			for (const c of r.claims) c.review = {status: 'pending'};
			fs.writeFileSync(rf, JSON.stringify(r, null, 2) + '\n');
		}
		const g0 = uploadGates(tmpId);
		const gate = (g: typeof g0, id: string) => g.gates.find((x) => x.id === id)!;
		check('youtube: gate — video present', gate(g0, 'video').ok);
		check('youtube: gate — QC missing blocks', !gate(g0, 'qc').ok && /quality check/i.test(gate(g0, 'qc').fix ?? ''), gate(g0, 'qc').detail);
		check('youtube: gate — unapproved claims listed with "approve them in the Sources tab"', !gate(g0, 'claims').ok && /C\d+/.test(gate(g0, 'claims').detail) && /approve them in the Sources tab/i.test(gate(g0, 'claims').fix ?? ''), `${gate(g0, 'claims').detail} | ${gate(g0, 'claims').fix}`);
		check('youtube: gate — no selected title blocks', !gate(g0, 'title').ok && /recommended/i.test(gate(g0, 'title').fix ?? ''), gate(g0, 'title').detail);
		check('youtube: gate — connection ok', gate(g0, 'connection').ok && !g0.ready);
		const blocked = await rejects(() => uploadEpisode(tmpId, {privacy: 'private'}), /Not ready to upload/);
		check('youtube: upload refused while gates fail, with every fix listed', !!blocked && /Sources tab/.test(blocked) && /quality check/i.test(blocked) && /title/i.test(blocked) && mock.st.sessions === 0, blocked ?? 'did not throw');

		const qcFile = path.join(lp, 'render', 'qc-report.json');
		fs.writeFileSync(qcFile, JSON.stringify({passed: true, checkedAt: new Date(Date.now() + 2000).toISOString(), critical: []}));
		const gOld = gate(uploadGates(tmpId), 'qc');
		check('youtube: gate — QC report without categories → "run QC again"', !gOld.ok && /older version/.test(gOld.detail) && /again/.test(gOld.fix ?? ''), gOld.detail);
		fs.writeFileSync(qcFile, JSON.stringify({passed: false, checkedAt: new Date(Date.now() + 2000).toISOString(), categories: {technical: {status: 'fail'}}, critical: [{}]}));
		check('youtube: gate — failed QC blocks', !gate(uploadGates(tmpId), 'qc').ok);
		fs.writeFileSync(qcFile, JSON.stringify({passed: true, checkedAt: new Date(Date.now() + 2000).toISOString(), categories: {technical: {status: 'pass'}}, critical: []}));
		check('youtube: gate — passed QC with categories ok', gate(uploadGates(tmpId), 'qc').ok);
		const rf = path.join(lp, 'research.json');
		const research = JSON.parse(fs.readFileSync(rf, 'utf8'));
		for (const c of research.claims) c.review = {status: 'approved', reviewer: 'test'};
		fs.writeFileSync(rf, JSON.stringify(research, null, 2));
		check('youtube: gate — all cited claims approved', gate(uploadGates(tmpId), 'claims').ok);
		check('youtube: gate — recommended title only counts when confirmed', !gate(uploadGates(tmpId), 'title').ok && gate(uploadGates(tmpId, {useRecommendedTitle: true}), 'title').ok && uploadGates(tmpId, {useRecommendedTitle: true}).ready);

		/* ---------------------------------------------------------------- dry run */
		const future = new Date(Date.now() + 3 * 86400_000).toISOString();
		const dry = await uploadEpisode(tmpId, {privacy: 'public', publishAt: future, dryRun: true, useRecommendedTitle: true});
		const sn = dry.request.body.snippet as {title: string; categoryId: string; tags: string[]; description: string};
		const ss = dry.request.body.status as Record<string, unknown>;
		check('youtube: dry run sends nothing', mock.st.sessions === 0 && mock.st.puts === 0 && dry.dryRun && dry.wouldUpload);
		check('youtube: dry run shows the exact request (resumable videos.insert, snippet + status)', /\/up\/videos\?uploadType=resumable&part=snippet,status$/.test(dry.request.url) && dry.request.headers['X-Upload-Content-Length'] === '700000' && dry.request.file.bytes === 700000, dry.request.url);
		check('youtube: schedule forces private + publishAt, not made for kids, category 27', ss.privacyStatus === 'private' && ss.publishAt === new Date(future).toISOString() && ss.selfDeclaredMadeForKids === false && sn.categoryId === '27' && dry.notes.some((n) => /Private until/.test(n)), JSON.stringify(ss));
		check('youtube: title ≤ 100 chars, description ≤ 5000 bytes, no angle brackets', sn.title.length <= 100 && Buffer.byteLength(sn.description) <= 5000 && !/[<>]/.test(sn.title + sn.description));
		check('youtube: captions planned from the episode .srt', !!dry.request.captions && dry.request.captions.file.endsWith(`${tmpId}.srt`));
		check('youtube: publish kit created by the dry run', fs.existsSync(path.join(lp, 'lab', 'publish', 'metadata.json')));
		check('youtube: past schedule rejected', !!(await rejects(() => uploadEpisode(tmpId, {privacy: 'private', publishAt: '2001-01-01T00:00:00Z', dryRun: true, useRecommendedTitle: true}), /future/)));
		check('youtube: tag budget ≤ 500 chars and byte-safe truncation', fitTags(Array.from({length: 80}, (_, i) => `tag number ${i}`)).join(',').length <= 500 && Buffer.byteLength(truncateBytes('£'.repeat(4000), 5000)) <= 5000);

		/* ---------------------------------------------------------------- upload */
		const progress: number[] = [];
		const up = await uploadEpisode(tmpId, {privacy: 'unlisted', useRecommendedTitle: true, chunkSize: 262144, retryDelayMs: 5, onProgress: (p) => progress.push(p.fraction)});
		const video = fs.readFileSync(path.join(lp, 'render', `${tmpId}.mp4`));
		check('youtube: resumable upload delivers every byte despite a 503 mid-way', !up.dryRun && mock.st.received.equals(video) && mock.st.failNextChunk === 0, `${mock.st.received.length}/${video.length}`);
		check('youtube: progress reported up to 100 %', progress.length >= 2 && progress[progress.length - 1] === 1, progress.join(','));
		check('youtube: metadata sent — category 27, unlisted, not for kids, title', mock.st.meta?.snippet?.categoryId === '27' && mock.st.meta?.status?.privacyStatus === 'unlisted' && mock.st.meta?.status?.selfDeclaredMadeForKids === false && typeof mock.st.meta?.snippet?.title === 'string');
		const rec = loadUploadRecord(tmpId);
		check('youtube: youtube.json written with id, url, privacy, status', !!rec && rec.videoId === VID && rec.url === `https://www.youtube.com/shorts/${VID}` && rec.privacy === 'unlisted' && rec.status === 'uploaded' && !rec.privacyLocked, JSON.stringify(rec));
		check('youtube: captions uploaded (multipart with videoId + srt)', rec?.captions?.status === 'uploaded' && mock.st.captions.length === 1 && mock.st.captions[0].includes(`"videoId":"${VID}"`) && mock.st.captions[0].includes('-->'));
		const vr = getVideo(VID);
		check('youtube: VideoRecord created and linked to the episode', vr.episodeId === tmpId && vr.url === rec?.url && vr.title === rec?.title);

		const again = await rejects(() => uploadEpisode(tmpId, {privacy: 'unlisted', useRecommendedTitle: true}), /already on YouTube/);
		check('youtube: no re-upload without force', !!again && mock.st.sessions === 1, again ?? 'did not throw');
		const dry2 = await uploadEpisode(tmpId, {privacy: 'private', dryRun: true, useRecommendedTitle: true});
		check('youtube: dry run warns about the existing upload', !dry2.wouldUpload && dry2.notes.some((n) => /Already uploaded/.test(n)));

		mock.st.returnPrivacy = 'private';
		mock.st.nextVideoId = LOCKED;
		const forced = await uploadEpisode(tmpId, {privacy: 'public', force: true, useRecommendedTitle: true, chunkSize: 1048576, retryDelayMs: 5});
		check('youtube: force uploads again; a private lock is detected and explained', !forced.dryRun && forced.record.privacyLocked === true && forced.record.videoId === LOCKED && forced.warnings.some((w) => /Private/.test(w) && /YouTube Studio/.test(w)) && mock.st.sessions === 2);

		/* ---------------------------------------------------------------- sync */
		const sync1 = await syncAnalytics();
		const v1 = getVideo(VID);
		const api1 = v1.snapshots.filter((s) => s.source === 'api');
		const snap = api1[0];
		check('youtube: sync discovers channel Shorts, skips long videos', sync1.discovered.includes(SHORT) && !sync1.discovered.includes(LONG) && !fs.existsSync(workspacePaths.video(LONG)), JSON.stringify(sync1.discovered));
		check('youtube: sync adds one api snapshot per video with data', api1.length === 1 && sync1.snapshotsAdded === 1 && sync1.noData.includes(SHORT) && sync1.noData.includes(LOCKED), JSON.stringify(sync1));
		check('youtube: metrics mapped (APV→avgPctViewed, AVD seconds, minutes→hours, subs)', !!snap && snap.views === 1200 && snap.engagedViews === 1000 && snap.avgPctViewed === 75.5 && snap.avgViewDuration === 30 && snap.watchTimeHours === 10 && snap.subscribersGained === 3 && snap.subscribersLost === 1 && snap.shares === 7 && snap.periodStart === LIFETIME_START, JSON.stringify(snap));
		check('youtube: never fabricates viewedPct / swipe / impressions', !!snap && snap.viewedPct === undefined && snap.swipedAwayPct === undefined && snap.impressions === undefined && snap.impressionsCtr === undefined);
		check('youtube: no snapshot invented for a video without data', getVideo(SHORT).snapshots.length === 0);
		check('youtube: retention curve imported (sorted, with relative)', v1.retention?.source === 'api' && v1.retention.points.length === 3 && v1.retention.points[0].t === 0.01 && v1.retention.points[2].ratio === 0.3 && v1.retention.points[1].relative === 0.55, JSON.stringify(v1.retention));
		check('youtube: publish date and duration filled from the channel', v1.publishedAt === '2026-11-01T10:00:00Z' && v1.durationSeconds === 59);
		mock.st.views = 1300;
		const sync2 = await syncAnalytics();
		const api2 = getVideo(VID).snapshots.filter((s) => s.source === 'api');
		check('youtube: re-sync the same day replaces, not duplicates', sync2.snapshotsAdded === 0 && sync2.snapshotsUpdated === 1 && api2.length === 1 && api2[0].views === 1300 && sync2.discovered.length === 0, JSON.stringify({a: sync2.snapshotsAdded, u: sync2.snapshotsUpdated, n: api2.length}));
		await syncAnalytics({days: 7});
		await syncAnalytics({days: 7});
		const api3 = getVideo(VID).snapshots.filter((s) => s.source === 'api');
		check('youtube: a last-7-days sync is its own daily snapshot, also idempotent', api3.length === 2 && api3.some((s) => s.periodStart !== LIFETIME_START));
		check('youtube: sync summary saved', fs.existsSync(workspacePaths.youtubeSync));
		check('youtube: --days validated', !!(await rejects(() => syncAnalytics({days: 0}), /days/)));

		/* ---------------------------------------------------------------- routes */
		const routes: string[] = [];
		const jobs: string[] = [];
		const app = new Proxy({}, {get: (_t, method: string) => (p: string) => routes.push(`${method.toUpperCase()} ${p}`)}) as never;
		registerYouTubeRoutes(app, {handler: (fn: unknown) => fn, registerJob: (t: string) => jobs.push(t), startJob: () => ({id: 'x'}), openPath: () => true} as never);
		const want = ['GET /api/youtube/status', 'POST /api/youtube/connect', 'POST /api/youtube/disconnect', 'POST /api/youtube/sync', 'GET /api/episodes/:id/youtube', 'POST /api/episodes/:id/youtube/upload'];
		check('youtube: routes and jobs registered', want.every((w) => routes.includes(w)) && ['youtube-connect', 'youtube-upload', 'youtube-sync'].every((j) => jobs.includes(j)), want.filter((w) => !routes.includes(w)).join(', '));

		/* ---------------------------------------------------------------- revoked / disconnect */
		const t2 = loadToken()!;
		fs.writeFileSync(workspacePaths.youtubeToken, JSON.stringify({...t2, refreshToken: 'rt-gone', expiresAt: new Date(Date.now() - 1000).toISOString()}));
		const revokedMsg = await rejects(() => getAccessToken(), /Reconnect/);
		const s3 = youtubeStatus();
		check('youtube: revoked refresh token → reconnect message mentioning the 7-day Testing expiry', !!revokedMsg && /7 days/.test(revokedMsg) && !s3.connected && /Reconnect/.test(s3.reason), revokedMsg ?? 'did not throw');
		const d = await disconnectYouTube();
		check('youtube: disconnect revokes at Google and deletes the token file', d.revoked && mock.st.revoked === 1 && !fs.existsSync(workspacePaths.youtubeToken) && !d.status.connected);
		check('youtube: no request reached the mock without a bearer token except sign-in endpoints', mock.st.unauthorized === 0, String(mock.st.unauthorized));
	} finally {
		fs.rmSync(path.join(EPISODES, tmpId), {recursive: true, force: true});
		restoreWs();
		fs.rmSync(tmpWs, {recursive: true, force: true});
		for (const [k, v] of Object.entries(savedEnv)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
		await mock.stop();
	}
};
