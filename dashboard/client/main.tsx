/**
 * Dashboard client entry: navigation, routing and the core episode tabs.
 * Shared pieces live in ./lib.tsx; feature tabs and pages in ./sections/*.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import type {PlayerRef} from '@remotion/player';
import {computeTimeline} from '../../src/lib/timeline';
import {EpisodePlayer, Issues, JobPanel, ToastCtx, api, fmtS, useJob, useToast, type EpisodeTabProps, type JobState, type Toast} from './lib';
import {StoryLabTab} from './sections/StoryLabTab';
import {ShotsTab} from './sections/ShotsTab';
import {PackagingTab} from './sections/PackagingTab';
import {CompareTab} from './sections/CompareTab';
import {QcTab} from './sections/QcTab';
import {StudioHomePage} from './sections/StudioHome';
import {StoryRadarPage} from './sections/StoryRadar';
import {PerformancePage} from './sections/PerformancePage';
import {ExperimentsPage} from './sections/ExperimentsPage';
import {InsightsPage} from './sections/InsightsPage';
import {SettingsPage} from './sections/SettingsPage';
import {LibraryPage} from './sections/LibraryPage';

/* ------------------------------------------------------------------ episode tabs */
const Overview: React.FC<{d: any; run: (type: string, force?: boolean) => void; busy: boolean; job: JobState}> = ({d, run, busy, job}) => {
	const tl = d.timeline;
	const qc = d.qc;
	const v = `/files/${d.id}/render/${d.id}.mp4?t=${d.files.video.mtime}`;
	return (
		<div className="grid">
			<div className="stats">
				<div><label>Scenes</label><div className="stat">{d.episode?.scenes.length ?? '—'}</div></div>
				<div><label>Runtime</label><div className="stat">{tl ? fmtS(tl.totalFrames / tl.fps) : '—'}</div></div>
				<div><label>Narration</label><div className="stat" style={{fontSize: 16, paddingTop: 8}}>{d.narrationCurrent?.current ? <span className="badge ok">up to date</span> : <span className="badge warn">needs narrate</span>}</div></div>
				<div><label>Master video</label><div className="stat" style={{fontSize: 16, paddingTop: 8}}>{d.files.video.exists ? <span className="badge ok">rendered</span> : <span className="badge">not yet</span>}</div></div>
				<div><label>QC</label><div className="stat" style={{fontSize: 16, paddingTop: 8}}>{qc ? <span className={`badge ${qc.passed ? 'ok' : 'fail'}`}>{qc.passed ? 'passed' : 'failed'} · {qc.summary.warn} warn</span> : <span className="badge">not run</span>}</div></div>
			</div>
			<div className="card">
				<h3>Production</h3>
				<div className="row">
					<button className="btn primary" disabled={busy} onClick={() => run('produce')}>▶ Produce episode</button>
					<button className="btn" disabled={busy} onClick={() => run('preview')}>Quick preview render</button>
					<button className="btn" disabled={busy} onClick={() => run('narrate')}>Generate narration</button>
					<button className="btn" disabled={busy} onClick={() => run('render')}>Render master</button>
					<button className="btn" disabled={busy} onClick={() => run('thumbnail')}>Thumbnails</button>
					<button className="btn" disabled={busy} onClick={() => run('qc')}>Run QC</button>
					<button className="btn" disabled={busy} onClick={() => run('docs')}>Rebuild documents</button>
				</div>
				<p className="muted" style={{marginBottom: 0}}>Produce runs: validate → documents → narration → subtitles → render → thumbnails → QC. Narration is cached per sentence, so re-runs are fast.</p>
			</div>
			<JobPanel job={job} />
			{d.schemaErrors.length ? (
				<div className="card"><h3>Schema errors</h3><Issues v={{errors: d.schemaErrors}} /></div>
			) : null}
			<div className="grid cols-2">
				<div className="card">
					<h3>Master video</h3>
					{d.files.video.exists ? <video src={v} controls style={{maxHeight: 640}} /> : <div className="empty">Not rendered yet.</div>}
				</div>
				<div className="card">
					<h3>Thumbnails</h3>
					<div className="thumbs">
						{d.files.thumbnail.exists ? <img src={`/files/${d.id}/thumbnail/thumbnail.jpg?t=${d.files.thumbnail.mtime}`} style={{width: 220}} /> : null}
						{d.files.thumbnailWide.exists ? <img src={`/files/${d.id}/thumbnail/thumbnail-wide.jpg?t=${d.files.thumbnailWide.mtime}`} style={{width: 360}} /> : null}
						{!d.files.thumbnail.exists ? <div className="empty">No thumbnails yet.</div> : null}
					</div>
				</div>
			</div>
		</div>
	);
};

const PreviewTab: React.FC<{d: any}> = ({d}) => {
	const [props, setProps] = useState<any>(null);
	const [still, setStill] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const ref = useRef<PlayerRef | null>(null);
	const toast = useToast();
	useEffect(() => {
		api('GET', `/api/episodes/${d.id}/props`).then(setProps).catch((e) => toast({msg: e.message, err: true, details: e.details}));
	}, [d.id, d.raw]);
	if (!props) return <div className="empty">Loading preview…</div>;
	const tl = computeTimeline(props.episode, props.manifest);
	return (
		<div className="player-wrap">
			<EpisodePlayer props={props} playerRef={ref} />
			<div className="scene-list">
				{!props.manifest ? <div className="badge warn">No narration yet — timings use placeholder durations, audio is silent.</div> : null}
				{tl.scenes.map((s, i) => (
					<div key={s.id} className="scene-item" onClick={() => ref.current?.seekTo(s.from + 2)}>
						<span className="n">{String(i + 1).padStart(2, '0')} · {fmtS(s.from / tl.fps)}</span> <b>{s.id}</b> <span className="muted">· {props.episode.scenes[i].visual.type}</span>
						<div className="ev">{props.episode.scenes[i].narration.replace(/\*/g, '') || '— no narration —'}</div>
					</div>
				))}
				<div className="row">
					<button
						className="btn"
						disabled={busy}
						onClick={async () => {
							setBusy(true);
							try {
								const f = ref.current?.getCurrentFrame() ?? 0;
								const r = await api('POST', `/api/episodes/${d.id}/frame`, {seconds: f / tl.fps});
								setStill(r.url);
							} catch (e: any) {
								toast({msg: e.message, err: true, details: e.details});
							}
							setBusy(false);
						}}
					>
						{busy ? 'Rendering still…' : 'Render full-quality still at playhead'}
					</button>
				</div>
				{still ? <img src={still} style={{width: 320, border: '1px solid var(--line)', borderRadius: 6}} /> : null}
			</div>
		</div>
	);
};

const SELECTS = {
	transition: ['cut', 'fade', 'dip', 'slideUp', 'slideLeft', 'push', 'wipe', 'ledger', 'iris', 'flash', 'shutter'],
	background: ['charcoal', 'terminal', 'paper', 'vault', 'spotlight', 'grid', 'ink'],
	captions: ['auto', 'top', 'middle', 'lower', 'hidden'],
};

const ScenesTab: React.FC<{d: any; reload: () => void}> = ({d, reload}) => {
	const [raw, setRaw] = useState<any>(() => structuredClone(d.raw));
	const [visualText, setVisualText] = useState<Record<number, string>>({});
	const [report, setReport] = useState<any>(null);
	const toast = useToast();
	useEffect(() => setRaw(structuredClone(d.raw)), [d.raw]);
	const scenes: any[] = raw.scenes ?? [];
	const upd = (i: number, f: (s: any) => void) => setRaw((r: any) => {
		const n = structuredClone(r);
		f(n.scenes[i]);
		return n;
	});
	const save = async () => {
		try {
			const n = structuredClone(raw);
			for (const [k, txt] of Object.entries(visualText)) n.scenes[Number(k)].visual = JSON.parse(txt);
			const r = await api('PUT', `/api/episodes/${d.id}`, n);
			setReport(r);
			setVisualText({});
			toast({msg: r.ok ? 'Saved · episode is valid' : `Saved with ${r.errors.length} error(s)`, err: !r.ok});
			reload();
		} catch (e: any) {
			toast({msg: e.message, err: true, details: e.details});
		}
	};
	const move = (i: number, dir: -1 | 1) => setRaw((r: any) => {
		const n = structuredClone(r);
		const j = i + dir;
		if (j < 0 || j >= n.scenes.length) return r;
		[n.scenes[i], n.scenes[j]] = [n.scenes[j], n.scenes[i]];
		return n;
	});
	return (
		<div className="scene-editor">
			<div className="row">
				<button className="btn primary" onClick={save}>Save scenes</button>
				<span className="muted">Edits are validated on save. Re-run narration after changing narration text.</span>
			</div>
			<Issues v={report} />
			{scenes.map((s, i) => (
				<div className="scene-card" key={i}>
					<div className="row" style={{justifyContent: 'space-between'}}>
						<div className="row">
							<span className="badge gold">{String(i + 1).padStart(2, '0')}</span>
							<input className="text mono" style={{width: 200}} value={s.id} onChange={(e) => upd(i, (x) => (x.id = e.target.value))} />
							<span className="badge">{s.visual?.type}</span>
						</div>
						<div className="row">
							<button className="btn" onClick={() => move(i, -1)}>↑</button>
							<button className="btn" onClick={() => move(i, 1)}>↓</button>
							<button className="btn" onClick={() => setRaw((r: any) => ({...r, scenes: [...r.scenes.slice(0, i + 1), {...structuredClone(s), id: `${s.id}-copy`}, ...r.scenes.slice(i + 1)]}))}>Duplicate</button>
							<button className="btn danger" onClick={() => setRaw((r: any) => ({...r, scenes: r.scenes.filter((_: any, k: number) => k !== i)}))}>Delete</button>
						</div>
					</div>
					<label className="field" style={{marginTop: 10}}>
						<span>Narration · *gold* · **crimson** · [pause 0.5]</span>
						<textarea className="text" value={s.narration ?? ''} onChange={(e) => upd(i, (x) => (x.narration = e.target.value))} />
					</label>
					<div className="row" style={{marginTop: 10}}>
						<label className="field"><span>Transition out</span>
							<select className="text" value={s.transition?.type ?? 'fade'} onChange={(e) => upd(i, (x) => (x.transition = {...(x.transition ?? {}), type: e.target.value}))}>{SELECTS.transition.map((t) => <option key={t}>{t}</option>)}</select>
						</label>
						<label className="field"><span>Seconds</span>
							<input className="text" type="number" step="0.1" min="0" max="2" value={s.transition?.duration ?? 0.5} onChange={(e) => upd(i, (x) => (x.transition = {...(x.transition ?? {}), duration: Number(e.target.value)}))} style={{width: 90}} />
						</label>
						<label className="field"><span>Background</span>
							<select className="text" value={s.background?.style ?? 'charcoal'} onChange={(e) => upd(i, (x) => (x.background = {...(x.background ?? {}), style: e.target.value}))}>{SELECTS.background.map((t) => <option key={t}>{t}</option>)}</select>
						</label>
						<label className="field"><span>Captions</span>
							<select className="text" value={s.captions?.position ?? 'auto'} onChange={(e) => upd(i, (x) => (x.captions = {...(x.captions ?? {}), position: e.target.value}))}>{SELECTS.captions.map((t) => <option key={t}>{t}</option>)}</select>
						</label>
						<label className="field" style={{flex: 1}}><span>Claims (research ids)</span>
							<input className="text mono" value={(s.claims ?? []).join(', ')} onChange={(e) => upd(i, (x) => (x.claims = e.target.value.split(',').map((t: string) => t.trim()).filter(Boolean)))} />
						</label>
					</div>
					<details style={{marginTop: 10}}>
						<summary className="muted" style={{cursor: 'pointer'}}>Visual parameters (JSON)</summary>
						<textarea className="code" style={{minHeight: 180}} value={visualText[i] ?? JSON.stringify(s.visual, null, 2)} onChange={(e) => setVisualText((v) => ({...v, [i]: e.target.value}))} />
					</details>
				</div>
			))}
			<button className="btn" onClick={() => setRaw((r: any) => ({...r, scenes: [...r.scenes, {id: `scene-${r.scenes.length + 1}`, narration: '', visual: {type: 'kinetic', lines: ['New scene']}, claims: []}]}))}>+ Add scene</button>
		</div>
	);
};

const JsonTab: React.FC<{d: any; reload: () => void}> = ({d, reload}) => {
	const [which, setWhich] = useState<'episode' | 'research'>('episode');
	const [text, setText] = useState('');
	const [report, setReport] = useState<any>(null);
	const toast = useToast();
	useEffect(() => setText(JSON.stringify(which === 'episode' ? d.raw : d.research, null, 2)), [which, d.raw, d.research]);
	const save = async () => {
		let parsed;
		try {
			parsed = JSON.parse(text);
		} catch (e: any) {
			return setReport({errors: [`Invalid JSON: ${e.message}`]});
		}
		try {
			const r = await api('PUT', which === 'episode' ? `/api/episodes/${d.id}` : `/api/episodes/${d.id}/research`, parsed);
			setReport(r);
			toast({msg: r.ok ? 'Saved · valid' : 'Saved · has errors', err: !r.ok});
			reload();
		} catch (e: any) {
			setReport({errors: [e.message, ...(e.details ?? [])]});
		}
	};
	return (
		<div className="grid">
			<div className="row">
				<button className={`tab ${which === 'episode' ? 'active' : ''}`} onClick={() => setWhich('episode')}>episode.json</button>
				<button className={`tab ${which === 'research' ? 'active' : ''}`} onClick={() => setWhich('research')}>research.json</button>
				<button className="btn primary" onClick={save}>Validate &amp; save</button>
				<a className="btn" href="/files/schema-help" onClick={(e) => { e.preventDefault(); toast({msg: 'Schema: schema/episode.schema.json and docs/EPISODE_FORMAT.md in the project folder.'}); }}>Schema help</a>
			</div>
			<Issues v={report} />
			<textarea className="code" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
		</div>
	);
};

const SourcesTab: React.FC<{d: any; reload: () => void}> = ({d, reload}) => {
	const [filter, setFilter] = useState('all');
	const [reviewer, setReviewer] = useState(() => localStorage.getItem('it-reviewer') ?? '');
	const toast = useToast();
	const r = d.research;
	if (!r) return <div className="empty">No research.json.</div>;
	const used = new Map<string, string[]>();
	d.episode?.scenes.forEach((s: any) => s.claims.forEach((c: string) => used.set(c, [...(used.get(c) ?? []), s.id])));
	const src = new Map(r.sources.map((s: any) => [s.id, s]));
	const review = async (ids: string[], status: string) => {
		try {
			localStorage.setItem('it-reviewer', reviewer);
			await api('POST', `/api/episodes/${d.id}/review`, {claimIds: ids, status, reviewer: reviewer || 'editor'});
			reload();
		} catch (e: any) {
			toast({msg: e.message, err: true});
		}
	};
	const claims = r.claims.filter((c: any) => filter === 'all' || (filter === 'used' ? used.has(c.id) : filter === 'pending' ? (c.review?.status ?? 'pending') === 'pending' : c.status === filter));
	const cls = (s: string) => (s === 'verified' ? 'ok' : s === 'disputed' || s === 'interpretation' ? 'warn' : 'fail');
	return (
		<div className="grid">
			<div className="row">
				<select className="text" style={{width: 200}} value={filter} onChange={(e) => setFilter(e.target.value)}>
					{['all', 'used', 'pending', 'verified', 'disputed', 'unverified', 'interpretation', 'allegation'].map((f) => <option key={f}>{f}</option>)}
				</select>
				<input className="text" style={{width: 200}} placeholder="Reviewer name" value={reviewer} onChange={(e) => setReviewer(e.target.value)} />
				<button className="btn" onClick={() => review(claims.map((c: any) => c.id), 'approved')}>Approve all shown</button>
				{d.files.sourcesHtml.exists ? <a className="btn" href={`/files/${d.id}/sources.html`} target="_blank">Printable source review ↗</a> : null}
				{d.files.researchMd.exists ? <a className="btn" href={`/files/${d.id}/research.md`} target="_blank">research.md ↗</a> : null}
			</div>
			<p className="muted" style={{margin: 0}}>{r.preparedBy} · {r.preparedOn} — open every source and confirm the quoted evidence before approving. Rejected claims block rendering.</p>
			<table className="t">
				<thead><tr><th>ID</th><th>Status</th><th>Claim · evidence</th><th>Sources</th><th>Used in</th><th>Review</th></tr></thead>
				<tbody>
					{claims.map((c: any) => (
						<tr key={c.id}>
							<td className="mono">{c.id}</td>
							<td><span className={`badge ${cls(c.status)}`}>{c.status}</span><div className="ev">{c.confidence}</div></td>
							<td>
								<b>{c.claim}</b>
								<div className="ev">{c.evidence}</div>
								{c.discrepancy ? <div className="disc">⚠ {c.discrepancy}</div> : null}
								{c.caveats ? <div className="ev"><i>Caveat: {c.caveats}</i></div> : null}
							</td>
							<td className="mono">{c.sourceIds.map((id: string) => { const s: any = src.get(id); return <div key={id}>{s?.url ? <a href={s.url} target="_blank" rel="noopener" title={s.title}>{id}</a> : id} <span className="muted">{s?.publisher?.split(',')[0]}</span></div>; })}</td>
							<td className="mono">{(used.get(c.id) ?? []).join(', ') || <span className="muted">—</span>}</td>
							<td>
								<span className={`badge ${c.review?.status === 'approved' ? 'ok' : c.review?.status === 'rejected' ? 'fail' : ''}`}>{c.review?.status ?? 'pending'}</span>
								<div className="row" style={{marginTop: 6}}>
									<button className="btn" onClick={() => review([c.id], 'approved')}>✓</button>
									<button className="btn danger" onClick={() => review([c.id], 'rejected')}>✗</button>
								</div>
							</td>
						</tr>
					))}
				</tbody>
			</table>
			{r.excluded?.length ? (
				<div className="card"><h3>Deliberately excluded</h3><ul className="issues">{r.excluded.map((x: any, i: number) => <li key={i}><b>{x.claim}</b> <span className="muted">— {x.reason}</span></li>)}</ul></div>
			) : null}
		</div>
	);
};

const VoiceTab: React.FC<{d: any | null; run?: (type: string, force?: boolean) => void; busy?: boolean; reload?: () => void}> = ({d, run, busy, reload}) => {
	const [lists, setLists] = useState<{voices: string[]; studio: string[]; studioReady: boolean}>({voices: [], studio: [], studioReady: false});
	const epVoice = d?.episode?.voice;
	const [engine, setEngine] = useState<'chatterbox' | 'kokoro'>(epVoice?.engine === 'kokoro' ? 'kokoro' : 'chatterbox');
	const [voice, setVoice] = useState<string>(epVoice?.voice ?? (epVoice?.engine === 'kokoro' ? 'bm_george' : 'gb-male'));
	const [model, setModel] = useState<'turbo' | 'standard'>(epVoice?.model ?? 'turbo');
	const [speed, setSpeed] = useState<number>(epVoice?.speed ?? (epVoice?.engine === 'kokoro' ? 1.1 : 1.0));
	const [text, setText] = useState('In 1995, one trader brought down a bank that had stood since 1762.');
	const [audio, setAudio] = useState<string | null>(null);
	const [testing, setTesting] = useState(false);
	const [pron, setPron] = useState<any[] | null>(null);
	const toast = useToast();
	useEffect(() => {
		api('GET', '/api/voices').then(setLists);
	}, []);
	const switchEngine = (e: 'chatterbox' | 'kokoro') => {
		setEngine(e);
		setVoice(e === 'kokoro' ? 'bm_george' : 'gb-male');
		setSpeed(e === 'kokoro' ? 1.1 : 1.0);
	};
	const test = async () => {
		setTesting(true);
		try {
			const r = await api('POST', '/api/voice-test', {engine, voice, model, speed, text});
			setAudio(`${r.url}?t=${Date.now()}`);
		} catch (e: any) {
			toast({msg: e.message, err: true, details: e.details});
		}
		setTesting(false);
	};
	const applyToEpisode = async () => {
		if (!d) return;
		const raw = structuredClone(d.raw);
		raw.voice = {...(raw.voice ?? {}), engine, voice, speed, ...(engine === 'chatterbox' ? {model} : {})};
		const r = await api('PUT', `/api/episodes/${d.id}`, raw);
		toast({msg: r.ok ? `Voice set to ${engine} · ${voice} @ ${speed}× — regenerate narration to apply.` : 'Saved with errors', err: !r.ok});
		reload?.();
	};
	const options = engine === 'kokoro' ? lists.voices : lists.studio;
	return (
		<div className="grid cols-2">
			<div className="card">
				<h3>Voice lab</h3>
				<div className="grid">
					<div className="row">
						<button className={`tab ${engine === 'chatterbox' ? 'active' : ''}`} onClick={() => switchEngine('chatterbox')}>Studio voice (Chatterbox)</button>
						<button className={`tab ${engine === 'kokoro' ? 'active' : ''}`} onClick={() => switchEngine('kokoro')}>Draft voice (Kokoro)</button>
					</div>
					{engine === 'chatterbox' && !lists.studioReady ? <div className="badge warn">Studio voice not installed — run npm run setup</div> : null}
					<label className="field"><span>{engine === 'kokoro' ? 'Voice (blend with "a:0.6,b:0.4")' : 'House voice, or a path to a reference .wav'}</span>
						<input className="text mono" list="voices" value={voice} onChange={(e) => setVoice(e.target.value)} />
						<datalist id="voices">{options.map((v) => <option key={v} value={v} />)}</datalist>
					</label>
					{engine === 'chatterbox' ? (
						<label className="field"><span>Model</span>
							<select className="text" value={model} onChange={(e) => setModel(e.target.value as 'turbo' | 'standard')}><option value="turbo">turbo — fast, very natural</option><option value="standard">standard — slower, emotion control</option></select>
						</label>
					) : null}
					<label className="field"><span>Speed · {speed.toFixed(2)}×</span><input type="range" min="0.7" max="1.5" step="0.01" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} /></label>
					<label className="field"><span>Test line</span><textarea className="text" value={text} onChange={(e) => setText(e.target.value)} /></label>
					<div className="row">
						<button className="btn primary" disabled={testing} onClick={test}>{testing ? 'Synthesising…' : '▶ Speak'}</button>
						{d ? <button className="btn" onClick={applyToEpisode}>Use for this episode</button> : null}
						<button className="btn" onClick={async () => setPron((await api('POST', '/api/pronounce', {text, episodeId: d?.id})).rows)}>Check pronunciation</button>
					</div>
					{audio ? <audio src={audio} controls autoPlay style={{width: '100%'}} /> : null}
					{pron ? (
						<table className="t"><thead><tr><th>Shown</th><th>Spoken</th><th>Phonemes</th></tr></thead><tbody>{pron.map((r, i) => <tr key={i}><td>{r.display}</td><td>{r.spoken}</td><td className="mono muted">{r.phonemes}</td></tr>)}</tbody></table>
					) : null}
					<p className="muted" style={{margin: 0}}>The studio voice takes a few seconds per sentence on a CPU (much faster with a GPU). Add your own voice: drop a 10–20 s clean recording into <span className="mono">voices/</span>. Fix mispronunciations in <span className="mono">pronunciation/global.json</span> or the episode's <span className="mono">pronunciation.json</span>.</p>
				</div>
			</div>
			{d ? (
				<div className="card">
					<h3>Episode narration</h3>
					<div className="row" style={{marginBottom: 10}}>
						<button className="btn" disabled={busy} onClick={() => run?.('narrate')}>Generate / update</button>
						<button className="btn" disabled={busy} onClick={() => run?.('narrate', true)}>Regenerate all (ignore cache)</button>
						{d.narrationCurrent && !d.narrationCurrent.current ? <span className="badge warn">stale: {d.narrationCurrent.stale.join(', ')}</span> : null}
					</div>
					{d.manifest ? (
						<div className="grid">
							<div className="muted">{d.manifest.engine ?? 'kokoro'} · {d.manifest.voice} @ {d.manifest.speed}×</div>
							{d.manifest.scenes.filter((s: any) => s.file).map((s: any) => (
								<div key={s.id}>
									<div className="row" style={{justifyContent: 'space-between'}}>
										<b className="mono">{s.id}</b>
										<span className="muted mono">
											{s.duration.toFixed(2)} s · {s.timing}
											{s.verification?.length ? ` · verified ${s.verification.filter((v: any) => (v.cer ?? 0) <= 0.2).length}/${s.verification.length}` : ''}
										</span>
									</div>
									<audio src={`/public/episodes/${d.id}/${s.file}?h=${s.hash}`} controls preload="none" style={{width: '100%'}} />
								</div>
							))}
						</div>
					) : <div className="empty">No narration yet.</div>}
				</div>
			) : null}
		</div>
	);
};

const FilesTab: React.FC<{d: any}> = ({d}) => {
	const toast = useToast();
	const f = d.files;
	const links: Array<[string, string, boolean]> = [
		['Master video (MP4)', `render/${d.id}.mp4`, f.video.exists],
		['Preview video', `render/${d.id}-preview.mp4`, f.preview.exists],
		['Thumbnail 1080×1920', 'thumbnail/thumbnail.jpg', f.thumbnail.exists],
		['Thumbnail 1280×720', 'thumbnail/thumbnail-wide.jpg', f.thumbnailWide.exists],
		['Subtitles (SRT)', `subtitles/${d.id}.srt`, f.srt.exists],
		['Subtitles (VTT)', `subtitles/${d.id}.vtt`, f.srt.exists],
		['YouTube description', 'description.txt', f.scriptMd.exists],
		['Script', 'script.md', f.scriptMd.exists],
		['Research dossier', 'research.md', f.researchMd.exists],
		['Source review page', 'sources.html', f.sourcesHtml.exists],
		['QC report', 'render/qc-report.md', f.qcMd.exists],
		['Render report', 'render/render-report.json', !!d.renderReport],
		['Contact sheet', 'render/contact-sheet.jpg', f.contactSheet.exists],
	];
	return (
		<div className="grid cols-2">
			<div className="card">
				<h3>Outputs</h3>
				<table className="t"><tbody>{links.map(([label, p, ok]) => <tr key={p}><td>{label}</td><td className="mono">{ok ? <a href={`/files/${d.id}/${p}`} target="_blank">{p}</a> : <span className="muted">{p} — not yet</span>}</td></tr>)}</tbody></table>
				<div className="row" style={{marginTop: 12}}>
					<button className="btn" onClick={async () => { const r = await api('POST', '/api/open', {id: d.id}); toast({msg: r.opened ? `Opened ${r.path}` : `Folder: ${r.path}`}); }}>Open episode folder</button>
					<button className="btn" onClick={async () => { const r = await api('POST', '/api/open', {id: d.id, which: 'render'}); toast({msg: r.opened ? `Opened ${r.path}` : `Folder: ${r.path}`}); }}>Open render folder</button>
				</div>
			</div>
			{d.renderReport ? (
				<div className="card"><h3>Last render</h3><pre className="mono" style={{whiteSpace: 'pre-wrap', margin: 0}}>{JSON.stringify({renderedAt: d.renderReport.renderedAt, seconds: d.renderReport.renderSeconds, duration: d.renderReport.durationSeconds, sizeMB: d.renderReport.sizeMB, loudness: d.renderReport.loudness?.after, warnings: d.renderReport.browserWarnings}, null, 2)}</pre></div>
			) : null}
		</div>
	);
};

const TABS = ['overview', 'preview', 'story', 'scenes', 'shots', 'package', 'compare', 'json', 'sources', 'voice', 'qc', 'files'] as const;
const TAB_LABEL: Record<string, string> = {overview: 'Overview', preview: 'Preview', story: 'Story Lab', scenes: 'Scenes', shots: 'Shots', package: 'Packaging', compare: 'Compare', json: 'Script JSON', sources: 'Sources', voice: 'Voice', qc: 'QC', files: 'Files'};
/** Feature tabs (sections/*): they keep focus when a job starts and show the job panel beneath them. */
const SECTION_TABS: Record<string, React.FC<EpisodeTabProps>> = {story: StoryLabTab, shots: ShotsTab, package: PackagingTab, compare: CompareTab};

const EpisodeView: React.FC<{id: string; tab: string; setTab: (t: string) => void; onChanged: () => void}> = ({id, tab, setTab, onChanged}) => {
	const [d, setD] = useState<any>(null);
	const [err, setErr] = useState<string | null>(null);
	const toast = useToast();
	const load = useCallback(() => {
		api('GET', `/api/episodes/${id}`).then((x) => { setD(x); setErr(null); }).catch((e) => setErr(e.message));
	}, [id]);
	const finished = useCallback(() => { load(); onChanged(); }, [load, onChanged]);
	const {job, follow} = useJob(finished);
	useEffect(() => { setD(null); load(); }, [load]);
	useEffect(() => {
		api('GET', '/api/jobs').then((j) => { if (j.running && j.running.episodeId === id) follow(j.running.id); });
	}, [id]);
	const run = async (type: string, force?: boolean) => {
		try {
			const r = await api('POST', `/api/episodes/${id}/jobs`, {type, force});
			follow(r.jobId);
			if (tab !== 'overview' && tab !== 'voice' && !SECTION_TABS[tab]) setTab('overview');
		} catch (e: any) {
			toast({msg: e.message, err: true, details: e.details});
		}
	};
	if (err) return <div className="empty">{err}</div>;
	if (!d) return <div className="empty">Loading…</div>;
	const busy = job.status === 'running';
	const SectionTab = SECTION_TABS[tab];
	return (
		<>
			<div className="head">
				<div>
					<div className="kicker">Case {d.raw.caseNumber} · {d.raw.meta?.period} · {d.raw.meta?.location}</div>
					<h1>{d.raw.meta?.title}</h1>
					<div className="muted" style={{maxWidth: 760, marginTop: 6}}>{d.raw.meta?.description}</div>
				</div>
				<div className="row">
					<button className="btn" onClick={async () => { const n = prompt('New episode id (lowercase-with-hyphens):', `${id}-copy`); if (n) { try { await api('POST', `/api/episodes/${id}/duplicate`, {newId: n}); onChanged(); toast({msg: `Duplicated as ${n}`}); } catch (e: any) { toast({msg: e.message, err: true}); } } }}>Duplicate</button>
					<button className="btn danger" onClick={async () => { if (confirm(`Move "${id}" to the archive folder?`)) { await api('POST', `/api/episodes/${id}/archive`); onChanged(); location.hash = ''; } }}>Archive</button>
				</div>
			</div>
			<div className="tabs">{TABS.map((t) => <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{TAB_LABEL[t]}</button>)}</div>
			{tab === 'overview' ? <Overview d={d} run={run} busy={busy} job={job} /> : null}
			{tab === 'preview' ? (d.episode ? <PreviewTab d={d} /> : <div className="empty">Fix schema errors to preview.</div>) : null}
			{tab === 'scenes' ? <ScenesTab d={d} reload={load} /> : null}
			{tab === 'json' ? <JsonTab d={d} reload={load} /> : null}
			{tab === 'sources' ? <SourcesTab d={d} reload={load} /> : null}
			{tab === 'voice' ? <><VoiceTab d={d} run={run} busy={busy} reload={load} /><div style={{marginTop: 16}}><JobPanel job={job} /></div></> : null}
			{tab === 'qc' ? <QcTab d={d} reload={load} run={run} busy={busy} /> : null}
			{SectionTab ? (
				<>
					<SectionTab d={d} reload={load} run={run} busy={busy} />
					<div style={{marginTop: 16}}>
						<JobPanel job={job} />
					</div>
				</>
			) : null}
			{tab === 'files' ? <FilesTab d={d} /> : null}
		</>
	);
};

/* ------------------------------------------------------------------ pages */
const NewEpisode: React.FC<{onDone: (id: string) => void}> = ({onDone}) => {
	const [id, setId] = useState('');
	const [title, setTitle] = useState('');
	const [ep, setEp] = useState('');
	const [res, setRes] = useState('');
	const [errs, setErrs] = useState<string[]>([]);
	const readFile = (setter: (s: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
		const f = e.target.files?.[0];
		if (f) f.text().then(setter);
	};
	return (
		<div className="grid cols-2">
			<div className="card">
				<h3>New episode from template</h3>
				<div className="grid">
					<label className="field"><span>Episode id</span><input className="text mono" placeholder="enron-collapse" value={id} onChange={(e) => setId(e.target.value)} /></label>
					<label className="field"><span>Title</span><input className="text" placeholder="The Smartest Guys in the Room" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
					<button className="btn primary" onClick={async () => { try { await api('POST', '/api/episodes', {id, title}); onDone(id); } catch (e: any) { setErrs([e.message, ...e.details]); } }}>Create</button>
				</div>
			</div>
			<div className="card">
				<h3>Import episode JSON</h3>
				<p className="muted">Paste or load an episode.json (and optionally research.json) written by you or another AI model. It is validated before import.</p>
				<div className="grid">
					<input type="file" accept=".json" onChange={readFile(setEp)} />
					<textarea className="code" style={{minHeight: 160}} placeholder="episode.json" value={ep} onChange={(e) => setEp(e.target.value)} />
					<input type="file" accept=".json" onChange={readFile(setRes)} />
					<textarea className="code" style={{minHeight: 120}} placeholder="research.json (optional)" value={res} onChange={(e) => setRes(e.target.value)} />
					<button className="btn primary" onClick={async () => { try { const e = JSON.parse(ep); const r = res.trim() ? JSON.parse(res) : undefined; await api('POST', '/api/import', {episode: e, research: r}); onDone(e.id); } catch (e: any) { setErrs([e.message, ...(e.details ?? [])]); } }}>Validate &amp; import</button>
				</div>
			</div>
			{errs.length ? <div className="card"><h3>Problems</h3><Issues v={{errors: errs}} /></div> : null}
		</div>
	);
};

/* ------------------------------------------------------------------ app */
/**
 * Hash routes: #/home (default) · #/radar[/<storyId>] · #/library · #/voice · #/performance ·
 * #/experiments · #/insights · #/settings · #/new · #/episode/<id>/<tab>[/<sub>].
 */
const parseHash = () => {
	const [page = '', a = '', b = '', sub = ''] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
	return page === 'episode' ? {page, id: a, tab: b || 'overview', sub} : {page, id: page === 'radar' ? a : '', tab: 'overview', sub: ''};
};

const NAV: Array<[string, Array<[string, string]>]> = [
	['Studio', [['home', 'Home'], ['radar', 'Story Radar'], ['library', 'Animation library'], ['voice', 'Voice lab']]],
	['Channel', [['performance', 'Performance'], ['experiments', 'Experiments'], ['insights', 'Insights']]],
];

const PAGES: Record<string, React.FC> = {home: StudioHomePage, radar: StoryRadarPage, library: LibraryPage, performance: PerformancePage, experiments: ExperimentsPage, insights: InsightsPage, settings: SettingsPage};

const App: React.FC = () => {
	const [route, setRoute] = useState(parseHash());
	const [episodes, setEpisodes] = useState<any[]>([]);
	const [toast, setToast] = useState<Toast>(null);
	const refresh = useCallback(() => { api('GET', '/api/episodes').then(setEpisodes); }, []);
	useEffect(() => {
		refresh();
		const h = () => setRoute(parseHash());
		addEventListener('hashchange', h);
		return () => removeEventListener('hashchange', h);
	}, []);
	useEffect(() => {
		if (route.page) return;
		history.replaceState(null, '', '#/home');
		setRoute(parseHash());
	}, [route.page]);
	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => setToast(null), toast.err ? 9000 : 4000);
		return () => clearTimeout(t);
	}, [toast]);
	const go = (h: string) => (location.hash = h);
	const isEpisode = route.page === 'episode';
	const Page = PAGES[route.page];
	const navLink = (page: string, label: string) => (
		<div key={page} className={`nav-link ${route.page === page ? 'active' : ''}`} onClick={() => go(`#/${page}`)}>
			{label}
		</div>
	);
	return (
		<ToastCtx.Provider value={setToast}>
			<div className="app">
				<aside className="side">
					<div className="brand">
						<svg width="34" height="34" viewBox="0 0 100 100"><rect x="3" y="3" width="94" height="94" fill="none" stroke="#c9a660" strokeWidth="4" /><text x="50" y="66" textAnchor="middle" fontFamily="Newsreader" fontWeight="600" fontSize="54" fill="#ece4d2">IT</text><polyline points="10,30 30,38 44,34 60,56 74,52 92,86" fill="none" stroke="#d83a41" strokeWidth="5" /></svg>
						<div><b>INTERESTING <span>TRADES</span></b><small>Production studio</small></div>
					</div>
					<button className="btn primary" style={{width: '100%'}} onClick={() => go('#/new')}>+ New / import episode</button>
					{NAV.map(([group, links]) => (
						<React.Fragment key={group}>
							<h4>{group}</h4>
							{links.map(([page, label]) => navLink(page, label))}
						</React.Fragment>
					))}
					<h4>Episodes</h4>
					{episodes.map((e) => (
						<div key={e.id} className={`ep-link ${isEpisode && route.id === e.id ? 'active' : ''}`} onClick={() => go(`#/episode/${e.id}/${isEpisode ? route.tab : 'overview'}`)}>
							<div className="case">CASE {e.caseNumber}</div>
							<div className="t">{e.title}</div>
							<div className="badges">
								{!e.valid ? <span className="badge fail">invalid</span> : null}
								<span className={`badge ${e.hasNarration ? 'ok' : ''}`}>voice</span>
								<span className={`badge ${e.hasVideo ? 'ok' : ''}`}>video</span>
								{e.qc ? <span className={`badge ${e.qc.passed ? 'ok' : 'fail'}`}>qc</span> : null}
							</div>
						</div>
					))}
					{!episodes.length ? <div className="muted" style={{padding: '4px 10px'}}>No episodes yet — create one.</div> : null}
					<div className="side-foot">{navLink('settings', 'Settings')}</div>
				</aside>
				<main className="main">
					{isEpisode && route.id ? <EpisodeView id={route.id} tab={route.tab} setTab={(t) => go(`#/episode/${route.id}/${t}`)} onChanged={refresh} /> : null}
					{route.page === 'new' ? <><div className="head"><div><div className="kicker">Library</div><h1>New episode</h1></div></div><div style={{marginTop: 20}}><NewEpisode onDone={(id) => { refresh(); go(`#/episode/${id}/overview`); }} /></div></> : null}
					{Page ? <Page key={route.page} /> : null}
					{route.page === 'voice' ? <><div className="head"><div><div className="kicker">Narration</div><h1>Voice lab</h1></div></div><div style={{marginTop: 20}}><VoiceTab d={null} /></div></> : null}
					{route.page && !Page && !isEpisode && route.page !== 'new' && route.page !== 'voice' ? <div className="empty">Unknown page “{route.page}”. <a href="#/home">Go home</a></div> : null}
				</main>
			</div>
			{toast ? (
				<div className={`toast ${toast.err ? 'err' : ''}`} onClick={() => setToast(null)}>
					{toast.msg}
					{toast.details?.length ? <ul className="issues">{toast.details.map((d, i) => <li key={i} className="e">{d}</li>)}</ul> : null}
				</div>
			) : null}
		</ToastCtx.Provider>
	);
};

createRoot(document.getElementById('root')!).render(<App />);
