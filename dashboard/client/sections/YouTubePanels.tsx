/**
 * YouTube — shared UI pieces used by three pages:
 *  - YouTubeCard (Settings): connection status, Connect / Reconnect / Disconnect, plain-English setup help.
 *  - YouTubeUploadPanel (Packaging tab): approval checklist with fixes, privacy + optional schedule,
 *    dry-run preview, upload progress and the resulting link.
 *  - YouTubeSyncButton (Performance): "Sync now" + last sync time.
 * Data: /api/youtube/status, /api/youtube/connect|disconnect|sync, /api/episodes/:id/youtube[/upload].
 * Every message is written for a non-technical channel owner and says what to do next.
 */
import React from 'react';
import {ApiError, Badge, Card, Empty, JobPanel, KV, api, fmtDate, go, useApi, useJob, useToast} from '../lib';

type Status = {clientFile: boolean; connected: boolean; channel?: {id: string; title: string; handle?: string}; reason: string; expiresAt?: string; setupDoc: string; lastSync: {syncedAt: string; checked: number; snapshotsAdded: number; snapshotsUpdated: number; warnings: string[]} | null};
type Gate = {id: string; label: string; ok: boolean; detail: string; fix?: string};
type Upload = {videoId: string; url: string; title: string; privacy: string; requestedPrivacy: string; publishAt?: string; uploadedAt: string; status: string; privacyLocked?: boolean; captions?: {status: string; message?: string}};
type EpisodeYouTube = {gates: Gate[]; ready: boolean; title: {text: string; source: 'selected' | 'recommended' | 'episode'}; upload: Upload | null; status: Status};
type Preview = {wouldUpload: boolean; gates: Gate[]; notes: string[]; request: {url: string; body: {snippet: {title: string; description: string; tags: string[]; categoryId: string; defaultLanguage?: string}; status: {privacyStatus: string; publishAt?: string; selfDeclaredMadeForKids: boolean; containsSyntheticMedia?: boolean}}; file: {path: string; bytes: number}; captions: {file: string} | null}};

const toastErr = (toast: ReturnType<typeof useToast>, e: unknown) => toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});

const PRIVACY_HELP: Record<string, string> = {
	private: 'Only you can see it. Safest first step — check it on YouTube, then make it public there.',
	unlisted: 'Anyone with the link can watch; it is not shown on your channel or in the feed.',
	public: 'Everyone can see it right away.',
};

const SETUP_STEPS = [
	'Go to console.cloud.google.com and sign in with the Google account that owns the channel. Create a project (any name, e.g. "Studio").',
	'APIs & Services → Library: search "YouTube Data API v3" → Enable. Then search "YouTube Analytics API" → Enable.',
	'Google Auth Platform → Branding: fill in an app name and your email. Audience: choose "External", then under "Test users" add your own Google address.',
	'Google Auth Platform → Clients → Create client → Application type "Desktop app" → Create → Download JSON.',
	'Rename the downloaded file to google-client.json and put it in the studio folder workspace/config/. Then come back here and click "Connect".',
];

/* ================================================================ Settings card */

/** Settings → YouTube: status, connect/reconnect/disconnect and setup help. */
export const YouTubeCard: React.FC = () => {
	const s = useApi<Status>('/api/youtube/status');
	const toast = useToast();
	const [consent, setConsent] = React.useState<string | null>(null);
	const {job, follow} = useJob(s.reload);
	const waiting = job.status === 'running';
	React.useEffect(() => {
		if (job.status === 'done') {
			setConsent(null);
			toast({msg: 'YouTube channel connected.'});
		}
		if (job.status === 'error') setConsent(null);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [job.status]);

	const connect = async () => {
		try {
			const r = await api<{jobId: string; url: string}>('POST', '/api/youtube/connect');
			setConsent(r.url);
			follow(r.jobId);
			window.open(r.url, '_blank', 'noopener');
		} catch (e) {
			toastErr(toast, e);
		}
	};
	const disconnect = async () => {
		if (!window.confirm('Disconnect the YouTube channel? Uploads and the automatic daily analytics sync stop until you connect again.')) return;
		try {
			await api('POST', '/api/youtube/disconnect');
			toast({msg: 'Disconnected.'});
			s.reload();
		} catch (e) {
			toastErr(toast, e);
		}
	};

	const d = s.data;
	const badge = !d ? null : d.connected ? <Badge tone="ok">connected</Badge> : d.clientFile ? <Badge tone="warn">not connected</Badge> : <Badge tone="warn">setup needed</Badge>;
	return (
		<Card kicker="Channel" title="YouTube" actions={badge}>
			{s.error ? <p className="muted set-note">{s.error}</p> : null}
			{d ? (
				<>
					{d.channel ? <div className="yt-channel">{d.channel.title} {d.channel.handle ? <span className="muted mono">{d.channel.handle}</span> : null}</div> : null}
					<p className="yt-reason">{d.reason}</p>
					<div className="row set-row">
						{d.clientFile && !d.connected ? (
							<button className="btn primary" disabled={waiting} onClick={connect}>
								{d.channel ? 'Reconnect' : 'Connect'}
							</button>
						) : null}
						{d.connected ? (
							<button className="btn" disabled={waiting} onClick={connect}>
								Reconnect
							</button>
						) : null}
						{d.connected || d.channel ? (
							<button className="btn" disabled={waiting} onClick={disconnect}>
								Disconnect
							</button>
						) : null}
						{!d.clientFile ? (
							<button className="btn" onClick={s.reload}>
								I saved the file — check again
							</button>
						) : null}
					</div>
					{waiting && consent ? (
						<p className="yt-wait">
							Google's sign-in page opened in a new tab. Pick the account that owns the channel, tick every permission box and click Continue. Page did not open?{' '}
							<a href={consent} target="_blank" rel="noreferrer">
								Open it here
							</a>
							.
						</p>
					) : null}
					{job.status === 'error' ? <JobPanel job={job} /> : null}
					{d.connected ? <p className="muted set-note">Analytics sync automatically once a day while the dashboard is running. Last sync: {d.lastSync ? fmtDate(d.lastSync.syncedAt) : 'not yet'}.</p> : null}
					<details className="yt-help" open={!d.clientFile}>
						<summary>How to set it up (once, about 10 minutes)</summary>
						<ol>
							{SETUP_STEPS.map((x, i) => (
								<li key={i}>{x}</li>
							))}
						</ol>
						<p className="muted set-note">
							Good to know: while your Google app is in "Testing" mode Google ends the connection every 7 days — you just click Reconnect. To stop that, go to Google Auth Platform → Audience → "Publish app". Full click-by-click guide: <span className="mono">{d.setupDoc}</span>.
						</p>
					</details>
				</>
			) : (
				<Empty>Checking the YouTube connection…</Empty>
			)}
		</Card>
	);
};

/* ================================================================ Packaging upload panel */

const localToIso = (v: string) => (v ? new Date(v).toISOString() : '');

/** Packaging → "Upload to YouTube": approval checklist, options, preview, progress and result. */
export const YouTubeUploadPanel: React.FC<{id: string}> = ({id}) => {
	const toast = useToast();
	const [useRec, setUseRec] = React.useState(false);
	const y = useApi<EpisodeYouTube>(`/api/episodes/${id}/youtube${useRec ? '?useRecommendedTitle=1' : ''}`, [id, useRec]);
	const {job, follow} = useJob(y.reload);
	const [privacy, setPrivacy] = React.useState<'private' | 'unlisted' | 'public'>('private');
	const [schedule, setSchedule] = React.useState('');
	const [preview, setPreview] = React.useState<Preview | null>(null);
	const [busy, setBusy] = React.useState(false);
	const running = job.status === 'running';
	React.useEffect(() => {
		if (job.status === 'done') toast({msg: 'Uploaded to YouTube.'});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [job.status]);

	const body = () => ({privacy, publishAt: localToIso(schedule) || undefined, useRecommendedTitle: useRec});
	const dryRun = async () => {
		setBusy(true);
		try {
			setPreview(await api<Preview>('POST', `/api/episodes/${id}/youtube/upload`, {...body(), dryRun: true}));
		} catch (e) {
			toastErr(toast, e);
		} finally {
			setBusy(false);
		}
	};
	const upload = async (force = false) => {
		const d = y.data;
		if (!d) return;
		const when = schedule ? `, scheduled to go public ${new Date(schedule).toLocaleString('en-GB')}` : '';
		const msg = `${force ? 'Upload a SECOND copy of' : 'Upload'} "${d.title.text}" to ${d.status.channel?.title ?? 'your channel'} as ${schedule ? 'private' : privacy}${when}?`;
		if (!window.confirm(msg)) return;
		try {
			const r = await api<{jobId: string}>('POST', `/api/episodes/${id}/youtube/upload`, {...body(), force});
			setPreview(null);
			follow(r.jobId);
		} catch (e) {
			toastErr(toast, e);
		}
	};

	const d = y.data;
	if (y.error) return <Card kicker="Publishing" title="Upload to YouTube"><Empty>{y.error}</Empty></Card>;
	if (!d) return <Card kicker="Publishing" title="Upload to YouTube"><Empty>Checking…</Empty></Card>;
	const titleGate = d.gates.find((g) => g.id === 'title');
	const up = d.upload;
	return (
		<Card kicker="Publishing" title="Upload to YouTube" actions={up ? <Badge tone="ok">on YouTube</Badge> : d.ready ? <Badge tone="ok">ready</Badge> : <Badge tone="warn">not ready</Badge>}>
			<div className="yt-upload">
				<div>
					<div className="k-kicker">Before uploading</div>
					<ul className="pkg-checklist">
						{d.gates.map((g) => (
							<li key={g.id} className={g.ok ? 'ok' : 'no'}>
								<span className="pkg-tick">{g.ok ? '✓' : '✗'}</span>
								<div>
									<b>{g.label}</b> <span className="muted">— {g.detail}</span>
									{!g.ok && g.fix ? <div className="yt-fix">{g.fix}</div> : null}
									{g.id === 'connection' && !g.ok ? (
										<button className="k-link" onClick={() => go('#/settings')}>
											Open Settings → YouTube
										</button>
									) : null}
								</div>
							</li>
						))}
					</ul>
					{titleGate && d.title.source === 'recommended' ? (
						<label className="yt-opt">
							<input type="checkbox" checked={useRec} onChange={(e) => setUseRec(e.target.checked)} /> Use the recommended title: <i>"{d.title.text}"</i>
						</label>
					) : null}
				</div>
				<div>
					{up ? (
						<div className="yt-done">
							<div className="k-kicker">Uploaded</div>
							<a className="yt-link" href={up.url} target="_blank" rel="noreferrer">
								{up.url}
							</a>
							<KV
								items={[
									['Title', up.title],
									['Visibility', `${up.privacy}${up.publishAt ? ` · goes public ${fmtDate(up.publishAt)}` : ''}`],
									['Uploaded', fmtDate(up.uploadedAt)],
									['Captions', up.captions ? up.captions.status : '—'],
								]}
							/>
							{up.privacyLocked ? <p className="yt-warn">YouTube kept this video Private although you asked for "{up.requestedPrivacy}". Open YouTube Studio → Content, read the note next to the video and change its visibility there.</p> : null}
							{up.captions?.status === 'failed' ? <p className="yt-warn">Captions were not added ({up.captions.message}). You can add the .srt file in YouTube Studio → Subtitles.</p> : null}
						</div>
					) : null}
					<div className="k-kicker">{up ? 'Upload again' : 'Options'}</div>
					<label className="set-field">
						<span className="set-label">Who can see it</span>
						<select className="field" value={privacy} disabled={!!schedule} onChange={(e) => setPrivacy(e.target.value as never)}>
							<option value="private">Private (recommended first)</option>
							<option value="unlisted">Unlisted</option>
							<option value="public">Public</option>
						</select>
					</label>
					<p className="muted set-note">{schedule ? 'Scheduled videos stay Private until the chosen time; YouTube then makes them Public by itself.' : PRIVACY_HELP[privacy]}</p>
					<label className="set-field">
						<span className="set-label">Schedule (optional)</span>
						<input className="field" type="datetime-local" value={schedule} onChange={(e) => setSchedule(e.target.value)} />
					</label>
					<div className="row set-row">
						<button className="btn" disabled={busy || running} onClick={dryRun}>
							{busy ? 'Preparing…' : 'Preview (nothing is sent)'}
						</button>
						{up ? (
							<button className="btn" disabled={running || !d.ready} onClick={() => upload(true)}>
								Upload a second copy
							</button>
						) : (
							<button className="btn primary" disabled={running || !d.ready} title={d.ready ? '' : 'Fix the items marked ✗ first'} onClick={() => upload(false)}>
								Upload to YouTube
							</button>
						)}
					</div>
				</div>
			</div>
			<JobPanel job={job} />
			{preview ? <PreviewBox p={preview} /> : null}
		</Card>
	);
};

const PreviewBox: React.FC<{p: Preview}> = ({p}) => {
	const sn = p.request.body.snippet;
	const st = p.request.body.status;
	return (
		<div className="yt-preview">
			<div className="k-kicker">Preview — this is exactly what would be sent (nothing was uploaded)</div>
			<div className={`pkg-ready ${p.wouldUpload ? 'ok' : 'no'}`}>{p.wouldUpload ? 'READY TO UPLOAD' : 'NOT READY YET'}</div>
			<KV
				items={[
					['Title', sn.title],
					['Visibility', `${st.privacyStatus}${st.publishAt ? ` until ${fmtDate(st.publishAt)}, then public` : ''}`],
					['Made for kids', st.selfDeclaredMadeForKids ? 'yes' : 'no'],
					['Category', sn.categoryId === '27' ? 'Education (27)' : sn.categoryId],
					['Language', sn.defaultLanguage ?? '—'],
					['Tags', sn.tags.join(', ') || '—'],
					['Video file', `${p.request.file.path} (${(p.request.file.bytes / 1048576).toFixed(1)} MB)`],
					['Captions', p.request.captions?.file ?? 'none'],
				]}
			/>
			{p.notes.length ? (
				<ul className="yt-notes">
					{p.notes.map((n, i) => (
						<li key={i}>{n}</li>
					))}
				</ul>
			) : null}
			<div className="k-kicker">Description</div>
			<pre className="pkg-desc">{sn.description}</pre>
			<details>
				<summary className="muted">Technical request</summary>
				<pre className="pkg-desc mono">{JSON.stringify(p.request, null, 2)}</pre>
			</details>
		</div>
	);
};

/* ================================================================ Performance sync button */

/** Performance → "Sync now": pulls analytics from the connected channel. */
export const YouTubeSyncButton: React.FC<{onDone: () => void}> = ({onDone}) => {
	const s = useApi<Status>('/api/youtube/status');
	const toast = useToast();
	const finished = React.useCallback(() => {
		s.reload();
		onDone();
	}, [s.reload, onDone]);
	const {job, follow} = useJob(finished);
	React.useEffect(() => {
		if (job.status === 'done') toast({msg: 'Analytics synced from YouTube.'});
		if (job.status === 'error') toast({msg: job.error?.message ?? 'Sync failed', err: true, details: job.error?.details});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [job.status]);
	const sync = async () => {
		try {
			follow((await api<{jobId: string}>('POST', '/api/youtube/sync', {})).jobId);
		} catch (e) {
			toastErr(toast, e);
		}
	};
	const d = s.data;
	const running = job.status === 'running';
	const pct = running && job.progress?.progress != null ? ` ${Math.round(job.progress.progress * 100)}%` : '';
	return (
		<span className="yt-sync">
			<span className="muted yt-sync-note">{!d ? '' : d.connected ? `Last YouTube sync: ${d.lastSync ? fmtDate(d.lastSync.syncedAt) : 'never'}` : 'YouTube not connected'}</span>
			{d && !d.connected ? (
				<button className="btn" onClick={() => go('#/settings')} title={d.reason}>
					Connect YouTube
				</button>
			) : (
				<button className="btn primary" disabled={!d || running} onClick={sync} title="Pull views, watch time, retention and more for every video from YouTube Analytics">
					{running ? `Syncing…${pct}` : 'Sync now'}
				</button>
			)}
		</span>
	);
};
