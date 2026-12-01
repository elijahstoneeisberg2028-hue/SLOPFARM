/**
 * Packaging — per-episode tab: ranked title options (surface fit, flags, claims, select/override,
 * add), cover frames + thumbnail concepts (evaluation, select), loop-ending analysis, and the
 * publish kit (metadata preview + checklist), and the "Upload to YouTube" panel (./YouTubePanels.tsx).
 * Data: /api/episodes/:id/packaging, /publish, /youtube.
 */
import React from 'react';
import type {CoverOption, LoopAnalysis, Packaging, TitleOption, TitleStrategy} from '../../../intel/schema';
import {Badge, Card, Empty, JobPanel, KV, ScoreBar, api, fmtDate, fmtS, useApi, useJob, useToast, type EpisodeTabProps} from '../lib';
import {YouTubeUploadPanel} from './YouTubePanels';

type Claims = Record<string, {text: string; status: string}>;
type PkgData = Packaging & {recommendations: {title: string | null; cover: string | null; thumbnail: string | null}; claims: Claims};
type ChecklistItem = {id: string; label: string; ok: boolean; detail: string; fix?: string};
type PublishData = {missing?: boolean; metadata?: {title: string; titleSource: string; description: string; tags: string[]; language: string; video: string | null; captions: string | null; cover: {time: number; file: string | null; optionId: string; selected: boolean} | null; thumbnail: {file: string | null; optionId: string | null}; checklist: ChecklistItem[]; ready: boolean; preparedAt: string}; checklist?: string};

const STRATEGIES: TitleStrategy[] = ['curiosity-gap', 'specific-number', 'contradiction', 'character', 'consequence', 'question', 'how', 'label'];
const SURFACES: Array<[string, string, string]> = [
	['shortsFeed', 'Feed', 'Shorts feed: the title is secondary to the first frames — short, curious titles fit'],
	['search', 'Search', 'Search: subject / entity keywords present'],
	['browse', 'Browse', 'Browse: clarity + intrigue next to the cover'],
	['channelPage', 'Channel', 'Channel page: title + cover in a grid'],
];
const pct = (v: number | undefined) => (v == null ? '—' : `${Math.round(v * 100)}`);
const errMsg = (e: unknown) => ({msg: (e as Error).message, err: true, details: (e as {details?: string[]}).details});

export const PackagingTab: React.FC<EpisodeTabProps> = ({d}) => {
	const id: string = d.id;
	const pkg = useApi<PkgData>(`/api/episodes/${id}/packaging`, [id]);
	const pub = useApi<PublishData>(`/api/episodes/${id}/publish`, [id]);
	const toast = useToast();
	const reloadAll = React.useCallback(() => {
		pkg.reload();
		pub.reload();
	}, [pkg.reload, pub.reload]);
	const {job, follow} = useJob(reloadAll);
	const [ai, setAi] = React.useState(false);
	const [renderCovers, setRenderCovers] = React.useState(true);

	const prepare = async () => {
		try {
			const r = await api<{jobId: string}>('POST', `/api/episodes/${id}/packaging/prepare`, {ai, covers: renderCovers});
			follow(r.jobId);
		} catch (e) {
			toast(errMsg(e));
		}
	};
	const select = async (what: 'title' | 'cover' | 'thumbnail', optionId: string, recommended: boolean) => {
		const reason = recommended ? undefined : (window.prompt('Why override the recommendation? (optional)') ?? undefined);
		try {
			await api('POST', `/api/episodes/${id}/packaging/select`, {what, optionId, reason: reason || undefined});
			toast({msg: `Selected ${what}.`});
			pkg.reload();
		} catch (e) {
			toast(errMsg(e));
		}
	};

	const data = pkg.data;
	const running = job.status === 'running';
	return (
		<div className="grid pkg-tab">
			<Card
				kicker="Publishing"
				title="Packaging"
				actions={
					<>
						<label className="pkg-opt"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} /> AI titles</label>
						<label className="pkg-opt"><input type="checkbox" checked={renderCovers} onChange={(e) => setRenderCovers(e.target.checked)} /> Render cover stills</label>
						<button className="btn primary" disabled={running} onClick={prepare}>{data?.titles.length ? 'Regenerate' : 'Prepare packaging'}</button>
					</>
				}
			>
				<p className="pkg-surface-note">
					<b>Where viewers see what.</b> The Shorts feed autoplays the video, so its first frames (the hook) are the packaging there — the thumbnail is not shown. The channel page, search and browse show the <i>title + cover</i>, so those are chosen here. Every title and thumbnail fact is checked against verified research claims.
				</p>
				<JobPanel job={job} />
				{data?.notes ? <ul className="pkg-notes">{data.notes.split('\n').map((n, i) => <li key={i}>{n}</li>)}</ul> : null}
				{data ? <div className="muted pkg-updated">Updated {fmtDate(data.updatedAt)}</div> : null}
			</Card>

			{pkg.error ? <Empty>{pkg.error}</Empty> : null}
			{data && !data.titles.length && !data.covers.length ? <Empty>No packaging yet — prepare it to generate title options, cover frames, thumbnail concepts and the loop check.</Empty> : null}

			{data && (data.titles.length || data.covers.length) ? (
				<div className="pkg-cols">
					<TitlesPanel id={id} data={data} onSelect={select} onChanged={pkg.reload} />
					<CoversPanel id={id} data={data} onSelect={select} />
					<LoopPanel loop={data.loop} />
				</div>
			) : null}

			<PublishPanel id={id} pub={pub.data} reload={pub.reload} />
			<YouTubeUploadPanel id={id} />
		</div>
	);
};

/* ================================================================ titles */

const TitlesPanel: React.FC<{id: string; data: PkgData; onSelect: (w: 'title', id: string, rec: boolean) => void; onChanged: () => void}> = ({id, data, onSelect, onChanged}) => {
	const [open, setOpen] = React.useState<string | null>(null);
	const ranked = [...data.titles].sort((a, b) => Number(!!b.evaluation?.eligible) - Number(!!a.evaluation?.eligible) || (b.evaluation?.total ?? 0) - (a.evaluation?.total ?? 0));
	const sel = data.selection.title?.id;
	return (
		<Card kicker={`${ranked.filter((t) => t.evaluation?.eligible).length} eligible of ${ranked.length}`} title="Titles" className="pkg-col">
			<ol className="pkg-titles">
				{ranked.map((t) => (
					<TitleRow key={t.id} t={t} claims={data.claims} recommended={data.recommendations.title === t.id} selected={sel === t.id} open={open === t.id} onToggle={() => setOpen(open === t.id ? null : t.id)} onSelect={() => onSelect('title', t.id, data.recommendations.title === t.id)} />
				))}
			</ol>
			{data.selection.title ? (
				<div className="pkg-selnote">
					Selected by {data.selection.title.by} {fmtDate(data.selection.title.at)}
					{data.selection.title.override ? <Badge tone="gold">override</Badge> : null}
					{data.selection.title.reason ? <span className="muted"> — {data.selection.title.reason}</span> : null}
				</div>
			) : null}
			<AddTitle id={id} onAdded={onChanged} />
		</Card>
	);
};

const TitleRow: React.FC<{t: TitleOption; claims: Claims; recommended: boolean; selected: boolean; open: boolean; onToggle: () => void; onSelect: () => void}> = ({t, claims, recommended, selected, open, onToggle, onSelect}) => {
	const ev = t.evaluation;
	const eligible = !!ev?.eligible;
	return (
		<li className={`pkg-title ${eligible ? '' : 'inel'} ${selected ? 'sel' : ''}`}>
			<div className="pkg-title-head">
				<button className="pkg-title-text" onClick={onToggle} title="Show criteria">{t.text}</button>
				<span className="pkg-len mono" title="Characters (ideal 30–50, max 70)">{t.text.length}</span>
			</div>
			<div className="row pkg-title-meta">
				<span className="pkg-strat">{t.strategy}</span>
				{t.source !== 'auto' ? <Badge tone="muted">{t.source}</Badge> : null}
				{recommended ? <Badge tone="gold">recommended</Badge> : null}
				{selected ? <Badge tone="ok">selected</Badge> : null}
				{!eligible ? <Badge tone="fail">ineligible</Badge> : null}
			</div>
			<ScoreBar label="Score" value={ev?.total ?? null} compact />
			<div className="pkg-surfaces">
				{SURFACES.map(([k, label, hint]) => {
					const v = ev?.surfaces?.[k];
					return (
						<span key={k} className={`pkg-chip ${v == null ? '' : v >= 0.75 ? 'hi' : v >= 0.5 ? 'mid' : 'lo'}`} title={hint}>
							{label} <b className="mono">{pct(v)}</b>
						</span>
					);
				})}
			</div>
			{ev?.flags.length ? (
				<ul className="pkg-flags">
					{ev.flags.map((f, i) => <li key={i} className={f.severity}><span className="mono">{f.rule}</span>{f.message}</li>)}
				</ul>
			) : null}
			{open && ev ? (
				<div className="pkg-detail">
					<div className="pkg-criteria">{ev.criteria.map((c) => <ScoreBar key={c.criterion} label={c.criterion} value={c.value * 100} hint={c.reason} compact />)}</div>
					<p className="pkg-expl">{ev.explanation}</p>
					{t.rationale ? <p className="muted pkg-expl">{t.rationale}</p> : null}
				</div>
			) : null}
			<div className="row pkg-title-foot">
				<ClaimChips ids={t.claims} claims={claims} />
				{eligible && !selected ? <button className="btn" onClick={onSelect}>{recommended ? 'Select' : 'Select (override)'}</button> : null}
			</div>
		</li>
	);
};

const ClaimChips: React.FC<{ids: string[]; claims: Claims}> = ({ids, claims}) => (
	<span className="pkg-claims">
		{ids.map((c) => (
			<span key={c} className={`pkg-claim mono ${claims[c] ? '' : 'bad'}`} title={claims[c] ? `${claims[c].status}: ${claims[c].text}` : 'unknown claim'}>
				{c}
			</span>
		))}
	</span>
);

const AddTitle: React.FC<{id: string; onAdded: () => void}> = ({id, onAdded}) => {
	const toast = useToast();
	const [text, setText] = React.useState('');
	const [strategy, setStrategy] = React.useState<TitleStrategy>('curiosity-gap');
	const [claims, setClaims] = React.useState('');
	const add = async () => {
		try {
			await api('POST', `/api/episodes/${id}/packaging/titles`, {text, strategy, claims: claims.split(/[,\s]+/).filter(Boolean)});
			setText('');
			setClaims('');
			toast({msg: 'Title added and evaluated.'});
			onAdded();
		} catch (e) {
			toast(errMsg(e));
		}
	};
	return (
		<div className="pkg-add">
			<div className="k-kicker">Add a title</div>
			<input className="text" placeholder="Title text (facts must be in research)" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />
			<div className="row">
				<select value={strategy} onChange={(e) => setStrategy(e.target.value as TitleStrategy)}>{STRATEGIES.map((s) => <option key={s}>{s}</option>)}</select>
				<input className="text pkg-add-claims" placeholder="Claims: C01, C04" value={claims} onChange={(e) => setClaims(e.target.value)} />
				<button className="btn" disabled={!text.trim()} onClick={add}>Add</button>
			</div>
		</div>
	);
};

/* ================================================================ covers */

const CoversPanel: React.FC<{id: string; data: PkgData; onSelect: (w: 'cover' | 'thumbnail', id: string, rec: boolean) => void}> = ({id, data, onSelect}) => {
	const frames = data.covers.filter((c) => c.kind === 'frame').sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
	const thumbs = data.covers.filter((c) => c.kind === 'thumbnail').sort((a, b) => (b.evaluation?.total ?? 0) - (a.evaluation?.total ?? 0));
	return (
		<Card kicker="Channel page · search · browse" title="Covers & thumbnails" className="pkg-col">
			<div className="k-kicker">Cover frames</div>
			{frames.length ? (
				<div className="pkg-frames">
					{frames.map((c) => (
						<CoverCard key={c.id} c={c} id={id} claims={data.claims} recommended={data.recommendations.cover === c.id} selected={data.selection.cover?.id === c.id} onSelect={() => onSelect('cover', c.id, data.recommendations.cover === c.id)} />
					))}
				</div>
			) : (
				<Empty>No cover candidates.</Empty>
			)}
			<div className="k-kicker pkg-sub">Thumbnail concepts <span className="muted">(overrides of episode.thumbnail — not rendered, episode.json untouched)</span></div>
			{thumbs.length ? (
				<div className="pkg-thumbs">
					{thumbs.map((c) => (
						<CoverCard key={c.id} c={c} id={id} claims={data.claims} recommended={data.recommendations.thumbnail === c.id} selected={data.selection.thumbnail?.id === c.id} onSelect={() => onSelect('thumbnail', c.id, data.recommendations.thumbnail === c.id)} />
					))}
				</div>
			) : (
				<Empty>No thumbnail concepts.</Empty>
			)}
		</Card>
	);
};

const CoverCard: React.FC<{c: CoverOption; id: string; claims: Claims; recommended: boolean; selected: boolean; onSelect: () => void}> = ({c, id, claims, recommended, selected, onSelect}) => {
	const ev = c.evaluation;
	const th = (c.thumbnail ?? {}) as {layout?: string; kicker?: string; headline?: string; figure?: string; figureLabel?: string};
	return (
		<div className={`pkg-cover ${selected ? 'sel' : ''} ${ev && !ev.eligible ? 'inel' : ''}`}>
			{c.kind === 'frame' ? (
				c.file ? (
					<a href={`/files/${id}/${c.file}`} target="_blank" rel="noreferrer"><img src={`/files/${id}/${c.file}?t=${encodeURIComponent(c.createdAt)}`} alt={c.centralVisual} /></a>
				) : (
					<div className="pkg-cover-ph">not rendered<br />{fmtS(c.time ?? 0)}</div>
				)
			) : (
				<div className={`pkg-thumb-mock l-${th.layout ?? 'dossier'}`}>
					{th.kicker ? <div className="pkg-thumb-kicker">{th.kicker}</div> : null}
					{th.figure ? <div className="pkg-thumb-figure mono">{th.figure}</div> : null}
					{th.figureLabel ? <div className="pkg-thumb-flabel">{th.figureLabel}</div> : null}
					<div className="pkg-thumb-head">{th.headline ?? c.text}</div>
				</div>
			)}
			<div className="pkg-cover-body">
				<div className="row">
					{c.kind === 'frame' ? <span className="mono pkg-time">{fmtS(c.time ?? 0)}</span> : <span className="pkg-strat">{th.layout}</span>}
					<span className="pkg-strat">{c.strategy}</span>
					{recommended ? <Badge tone="gold">rec</Badge> : null}
					{selected ? <Badge tone="ok">selected</Badge> : null}
				</div>
				<div className="pkg-cover-visual">{c.centralVisual}</div>
				{c.text && c.kind === 'frame' ? <div className="pkg-cover-text">{c.text}</div> : null}
				<div className="muted pkg-cover-why">{c.rationale}</div>
				{ev ? <ScoreBar label="Score" value={ev.total} compact hint={ev.explanation} /> : null}
				{ev ? <div className="pkg-mini">{ev.criteria.map((k) => <span key={k.criterion} title={k.reason} className={k.value >= 0.7 ? 'hi' : k.value >= 0.4 ? 'mid' : 'lo'}>{k.criterion} {pct(k.value)}</span>)}</div> : null}
				{ev?.flags.length ? <ul className="pkg-flags">{ev.flags.map((f, i) => <li key={i} className={f.severity}><span className="mono">{f.rule}</span>{f.message}</li>)}</ul> : null}
				<div className="row pkg-title-foot">
					<ClaimChips ids={c.claims} claims={claims} />
					{!selected && (!ev || ev.eligible) ? <button className="btn" onClick={onSelect}>Select</button> : null}
				</div>
			</div>
		</div>
	);
};

/* ================================================================ loop */

const LoopPanel: React.FC<{loop: LoopAnalysis | null}> = ({loop}) => {
	if (!loop) return <Card kicker="Ending → opening" title="Loop" className="pkg-col"><Empty>Not analysed yet.</Empty></Card>;
	return (
		<Card kicker="Ending → opening" title="Loop" className="pkg-col">
			<div className="pkg-loop-head">
				<span className="pkg-loop-score mono">{loop.score}</span>
				<div>
					<Badge tone={loop.natural ? 'ok' : 'muted'}>{loop.natural ? 'natural loop' : 'no forced loop'}</Badge>{' '}
					<Badge tone={loop.irritationRisk === 'high' ? 'fail' : loop.irritationRisk === 'medium' ? 'warn' : 'muted'}>irritation {loop.irritationRisk}</Badge>
				</div>
			</div>
			<p className="pkg-verdict">{loop.verdict}</p>
			<div className="pkg-criteria">
				<ScoreBar label="Closure" value={loop.closure * 100} hint="The story resolves even without a loop" compact />
				<ScoreBar label="Recontext." value={loop.recontextualization * 100} hint="The ending changes the meaning of the opening's key term" compact />
				<ScoreBar label="Transition" value={loop.transition * 100} hint="How naturally the last line runs into the first" compact />
			</div>
			<div className="k-kicker pkg-sub">Strategies (existing lines and claims only)</div>
			<ul className="pkg-strategies">
				{loop.strategies.map((s, i) => (
					<li key={i}>
						<span className="pkg-strat">{s.kind}</span> {s.description}
						{s.example ? <div className="pkg-example">{s.example}</div> : null}
					</li>
				))}
			</ul>
			{loop.evidence.length ? (
				<details className="pkg-evidence">
					<summary>Evidence</summary>
					<ul>{loop.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul>
				</details>
			) : null}
		</Card>
	);
};

/* ================================================================ publish */

const PublishPanel: React.FC<{id: string; pub: PublishData | null; reload: () => void}> = ({id, pub, reload}) => {
	const toast = useToast();
	const [busy, setBusy] = React.useState(false);
	const prepare = async () => {
		setBusy(true);
		try {
			await api('POST', `/api/episodes/${id}/publish/prepare`);
			reload();
		} catch (e) {
			toast(errMsg(e));
		} finally {
			setBusy(false);
		}
	};
	const m = pub?.metadata;
	return (
		<Card kicker="lab/publish/" title="Publish kit" actions={<button className="btn primary" disabled={busy} onClick={prepare}>{m ? 'Refresh kit' : 'Prepare publish kit'}</button>}>
			{!m ? (
				<Empty>Not prepared. The kit collects the title, description with sources, tags, video, captions and cover, plus a checklist.</Empty>
			) : (
				<div className="pkg-publish">
					<div>
						<div className={`pkg-ready ${m.ready ? 'ok' : 'no'}`}>{m.ready ? 'READY TO UPLOAD' : 'NOT READY'}</div>
						<ul className="pkg-checklist">
							{m.checklist.map((c) => (
								<li key={c.id} className={c.ok ? 'ok' : 'no'}>
									<span className="pkg-tick">{c.ok ? '✓' : '✗'}</span>
									<div>
										<b>{c.label}</b> <span className="muted">— {c.detail}</span>
										{!c.ok && c.fix ? <div className="pkg-fix mono">{c.fix}</div> : null}
									</div>
								</li>
							))}
						</ul>
					</div>
					<div>
						<KV
							items={[
								['Title', <span key="t">{m.title} <span className="muted">({m.titleSource})</span></span>],
								['Tags', m.tags.join(', ') || '—'],
								['Language', m.language],
								['Video', m.video ?? '—'],
								['Captions', m.captions ?? '—'],
								['Cover', m.cover ? `${fmtS(m.cover.time)}${m.cover.selected ? '' : ' (recommended)'}` : '—'],
								['Thumbnail', m.thumbnail.file ?? '—'],
								['Prepared', fmtDate(m.preparedAt)],
							]}
						/>
						<div className="k-kicker pkg-sub">Description</div>
						<pre className="pkg-desc">{m.description}</pre>
					</div>
				</div>
			)}
		</Card>
	);
};
