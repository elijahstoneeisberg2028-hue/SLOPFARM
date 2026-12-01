/**
 * Story Lab — Script versions. Snapshots of episode.json, deterministic or AI variants
 * (compress / suspense / clarity / visual / drama), fact-checked drafts, approval
 * (immutable afterwards) and apply (the current script is snapshotted first).
 * API: dashboard/routes/scripts.ts. CSS: ScriptsPanel.css (prefix "slab-sv-").
 */
import React, {useEffect, useMemo, useState} from 'react';
import type {FactDiff, ScriptScene, ScriptVersion} from '../../../../intel/schema';
import {markupSegments} from '../../../../src/lib/markup';
import {ApiError, Badge, Card, Empty, KV, SortableTable, WordDiff, api, fmtDate, fmtSec, useApi, useToast, type EpisodeTabProps} from '../../lib';

type Mode = 'compress' | 'suspense' | 'clarity' | 'visual' | 'drama';
const MODES: Array<{id: Mode; label: string; hint: string}> = [
	{id: 'compress', label: 'Compress', hint: 'Tighten phrasing, then drop the lowest-value sentences until the target runtime is met.'},
	{id: 'suspense', label: 'Suspense', hint: 'Withhold the outcome until the turn; end scenes on their reveal.'},
	{id: 'clarity', label: 'Clarity', hint: 'Shorter sentences, surnames after first mention, one date per scene, passive-voice notes.'},
	{id: 'visual', label: 'Visual-first', hint: 'Cut narration that reads on-screen text aloud; add per-scene visual cues.'},
	{id: 'drama', label: 'Drama', hint: 'Shorter sentences that end on the key figure. No new adjectives or facts.'},
];

interface ScriptsPayload {
	episodeId: string;
	activeId: string | null;
	current: string | null;
	versions: ScriptVersion[];
	ai: {provider: 'none' | 'manual' | 'anthropic'; available: boolean; model: string; reason: string};
}

/** Narration with its gold / crimson emphasis. */
export const Markup: React.FC<{text: string}> = ({text}) => (
	<>
		{markupSegments(text).map((s, i) =>
			s.kind ? (
				<span key={i} className={`slab-sv-em ${s.kind}`}>
					{s.text}
				</span>
			) : (
				<React.Fragment key={i}>{s.text}</React.Fragment>
			),
		)}
	</>
);

/** Fact-check badge: ok / n unsupported / not run. */
export const FactBadge: React.FC<{fc?: FactDiff | null}> = ({fc}) =>
	!fc ? <Badge>unchecked</Badge> : fc.ok ? <Badge tone="ok" title="Every number, date, name and quote is supported by a verified claim">facts ok</Badge> : <Badge tone="fail" title={fc.unsupported.map((f) => `${f.kind} "${f.value}"`).join('\n')}>{fc.unsupported.length} unsupported</Badge>;

/** Details of a FactDiff. */
export const FactDetails: React.FC<{fc?: FactDiff | null; parentLabel?: string}> = ({fc, parentLabel}) => {
	if (!fc) return <Empty>No fact check recorded.</Empty>;
	const list = (items: FactDiff['added'], cls: string) =>
		items.length ? (
			<ul className={`slab-sv-facts ${cls}`}>
				{items.map((f, i) => (
					<li key={i}>
						<span className="slab-sv-kind">{f.kind}</span> <span className="mono">{f.value}</span> {f.sceneId ? <span className="muted">· {f.sceneId}</span> : null}
					</li>
				))}
			</ul>
		) : (
			<span className="muted">none</span>
		);
	return (
		<div className="slab-sv-fc">
			<KV
				items={[
					['Verdict', <FactBadge key="b" fc={fc} />],
					['Unsupported', list(fc.unsupported, 'bad')],
					[`Added${parentLabel ? ` vs ${parentLabel}` : ''}`, list(fc.added, 'add')],
					[`Removed${parentLabel ? ` vs ${parentLabel}` : ''}`, list(fc.removed, 'rem')],
					['Claims dropped', fc.droppedClaims.length ? <span className="mono">{fc.droppedClaims.join(', ')}</span> : <span className="muted">none</span>],
				]}
			/>
			{fc.notes.length ? (
				<ul className="slab-sv-notes">
					{fc.notes.map((n, i) => (
						<li key={i}>{n}</li>
					))}
				</ul>
			) : null}
		</div>
	);
};

const statusTone = (s: string) => (s === 'approved' ? 'gold' : s === 'archived' ? 'muted' : 'muted');

export const ScriptsPanel: React.FC<EpisodeTabProps> = ({d, reload}) => {
	const id: string = d.id;
	const toast = useToast();
	const {data, error, loading, reload: reloadList} = useApi<ScriptsPayload>(`/api/episodes/${encodeURIComponent(id)}/scripts`, [id]);
	const [sel, setSel] = useState<string | null>(null);
	const [mode, setMode] = useState<Mode>('compress');
	const [target, setTarget] = useState('45');
	const [useAi, setUseAi] = useState(false);
	const [base, setBase] = useState<string>('');
	const [busy, setBusy] = useState<string | null>(null);
	const [showDiff, setShowDiff] = useState(true);
	const [editing, setEditing] = useState<{scenes: ScriptScene[]; label: string; parentId: string | null; inPlace: boolean} | null>(null);

	const versions = data?.versions ?? [];
	const byId = useMemo(() => new Map(versions.map((v) => [v.id, v])), [versions]);
	const selected = (sel && byId.get(sel)) || versions[versions.length - 1] || null;
	const parent = selected?.parentId ? byId.get(selected.parentId) ?? null : null;
	useEffect(() => setEditing(null), [selected?.id]);

	const act = async (label: string, fn: () => Promise<any>, ok: (r: any) => string) => {
		setBusy(label);
		try {
			const r = await fn();
			toast({msg: ok(r)});
			reloadList();
			return r;
		} catch (e) {
			toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});
			return null;
		} finally {
			setBusy(null);
		}
	};
	const base$ = `/api/episodes/${encodeURIComponent(id)}/scripts`;

	const snapshot = () => act('snapshot', () => api('POST', `${base$}/snapshot`, {}), (v: ScriptVersion) => `Snapshot ${v.id} ready`).then((v) => v && setSel(v.id));
	const variant = () =>
		act(
			'variant',
			() => api('POST', `${base$}/variant`, {mode, ai: useAi, ...(base ? {baseVersionId: base} : {}), ...(mode === 'compress' && Number(target) > 0 ? {targetSeconds: Number(target)} : {})}),
			(v: ScriptVersion) => `${v.id} created — ${v.factCheck?.ok ? 'facts ok' : 'check facts'}`,
		).then((v) => v && setSel(v.id));
	const approve = (v: ScriptVersion) => {
		const by = window.prompt(`Approve ${v.id}?\n\nAn approved version is IMMUTABLE: it can never be edited again (edits create a new draft).\n\nYour name:`, 'editor');
		if (!by) return;
		const note = window.prompt('Approval note (optional):', '') ?? '';
		act('approve', () => api('POST', `${base$}/${v.id}/approve`, {by, ...(note ? {note} : {})}), () => `${v.id} approved — now immutable`);
	};
	const apply = (v: ScriptVersion) => {
		if (!window.confirm(`Apply ${v.id} to episode.json?\n\nThe current episode script is snapshotted first (or matched to an existing version), so nothing is lost. Narration becomes stale and must be regenerated before rendering.`)) return;
		act('apply', () => api('POST', `${base$}/${v.id}/apply`, {}), (r: {applied: string; backupVersionId: string | null}) => `Applied ${r.applied}; previous script kept as ${r.backupVersionId}`).then((r) => r && reload());
	};
	const saveEdit = () => {
		if (!editing || !selected) return;
		if (editing.inPlace) {
			act('save', () => api('PUT', `${base$}/${selected.id}`, {scenes: editing.scenes, label: editing.label}), (v: ScriptVersion) => `${v.id} saved — ${v.factCheck?.ok ? 'facts ok' : 'check facts'}`).then((v) => v && setEditing(null));
		} else {
			act('save', () => api('PUT', base$, {scenes: editing.scenes, label: editing.label, parentId: editing.parentId}), (v: ScriptVersion) => `Draft ${v.id} created — ${v.factCheck?.ok ? 'facts ok' : 'check facts'}`).then((v) => {
				if (v) {
					setEditing(null);
					setSel(v.id);
				}
			});
		}
	};

	if (error) return <Card kicker="Story Lab" title="Script versions"><Empty>Could not load script versions: {error}</Empty></Card>;
	const aiLabel = data?.ai ? (data.ai.provider === 'none' ? 'AI off' : data.ai.provider === 'manual' ? 'AI (manual brief)' : `AI (${data.ai.model})`) : 'AI';
	const modeInfo = MODES.find((m) => m.id === mode)!;

	return (
		<div className="grid slab-sv">
			<Card
				kicker="Story Lab"
				title="Script versions"
				actions={
					<button className="btn" disabled={!!busy} onClick={snapshot} title="Capture episode.json as a version (deduplicated)">
						{busy === 'snapshot' ? 'Capturing…' : 'Snapshot episode.json'}
					</button>
				}
			>
				<div className="slab-sv-make">
					<label className="slab-sv-field">
						<span>Variant</span>
						<select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
							{MODES.map((m) => (
								<option key={m.id} value={m.id}>
									{m.label}
								</option>
							))}
						</select>
					</label>
					<label className={`slab-sv-field ${mode === 'compress' ? '' : 'off'}`}>
						<span>Target s</span>
						<input type="number" min={10} max={90} step={1} value={target} disabled={mode !== 'compress'} onChange={(e) => setTarget(e.target.value)} className="mono" />
					</label>
					<label className="slab-sv-field">
						<span>Base</span>
						<select value={base} onChange={(e) => setBase(e.target.value)}>
							<option value="">Current episode.json</option>
							{versions.map((v) => (
								<option key={v.id} value={v.id}>
									{v.id} · {v.label}
								</option>
							))}
						</select>
					</label>
					<label className={`slab-sv-toggle ${data?.ai?.provider === 'none' ? 'off' : ''}`} title={data?.ai?.reason}>
						<input type="checkbox" checked={useAi} disabled={data?.ai?.provider === 'none'} onChange={(e) => setUseAi(e.target.checked)} /> {aiLabel}
					</label>
					<button className="btn primary" disabled={!!busy} onClick={variant}>
						{busy === 'variant' ? 'Working…' : 'Make variant'}
					</button>
				</div>
				<p className="muted slab-sv-hint">
					{modeInfo.hint} Every variant is fact-checked: a version that states anything no verified claim supports can never be applied.
				</p>
				{loading && !data ? <Empty>Loading…</Empty> : null}
				{data && !versions.length ? <Empty>No versions yet. Take a snapshot of episode.json to start.</Empty> : null}
				{versions.length ? (
					<SortableTable<ScriptVersion>
						rowKey={(v) => v.id}
						rows={[...versions].reverse()}
						selected={selected?.id ?? null}
						onRowClick={(v) => setSel(v.id)}
						columns={[
							{
								key: 'id',
								label: 'Version',
								render: (v) => (
									<span className="slab-sv-id">
										<span className={`slab-sv-dot ${v.id === data?.current ? 'live' : v.id === data?.activeId ? 'applied' : ''}`} title={v.id === data?.current ? 'Identical to episode.json' : v.id === data?.activeId ? 'Last applied' : ''} />
										<span className="mono">{v.id}</span>
									</span>
								),
								sort: (a, b) => a.id.localeCompare(b.id),
							},
							{key: 'label', label: 'Label', render: (v) => <span className="slab-sv-label">{v.label}</span>},
							{key: 'origin', label: 'Origin', render: (v) => <span className="slab-sv-origin">{v.origin}</span>},
							{key: 'status', label: 'Status', render: (v) => <Badge tone={statusTone(v.status)}>{v.status}</Badge>},
							{key: 'est', label: 'Est.', align: 'right', render: (v) => <span className="mono">{fmtSec(v.metrics?.estSeconds)}</span>, sort: (a, b) => (a.metrics?.estSeconds ?? 0) - (b.metrics?.estSeconds ?? 0)},
							{key: 'actual', label: 'Actual', align: 'right', render: (v) => <span className="mono">{fmtSec(v.metrics?.actualSeconds)}</span>},
							{key: 'fc', label: 'Facts', render: (v) => <FactBadge fc={v.factCheck} />},
						]}
					/>
				) : null}
				{versions.length ? <div className="muted slab-sv-legend"><span className="slab-sv-dot live" /> identical to episode.json <span className="slab-sv-dot applied" /> last applied</div> : null}
			</Card>

			{selected ? (
				<Card
					kicker={`${selected.origin} · ${selected.createdBy} · ${fmtDate(selected.createdAt)}`}
					title={
						<span className="slab-sv-title">
							<span className="mono">{selected.id}</span> {selected.label}
						</span>
					}
					actions={
						<>
							{selected.status === 'draft' ? (
								<button className="btn" disabled={!!busy || !!editing} onClick={() => setEditing({scenes: selected.scenes.map((s) => ({...s})), label: selected.label, parentId: selected.parentId, inPlace: true})}>
									Edit draft
								</button>
							) : null}
							<button className="btn" disabled={!!busy || !!editing} onClick={() => setEditing({scenes: selected.scenes.map((s) => ({...s})), label: `Edit of ${selected.id}`, parentId: selected.id, inPlace: false})}>
								Edit as new draft
							</button>
							{selected.status === 'draft' ? (
								<button className="btn" disabled={!!busy || !selected.factCheck?.ok} onClick={() => approve(selected)} title={selected.factCheck?.ok ? 'Approve (immutable afterwards)' : 'Fix unsupported facts first'}>
									Approve
								</button>
							) : null}
							<button className="btn primary" disabled={!!busy || !selected.factCheck?.ok || selected.id === data?.current} onClick={() => apply(selected)} title={selected.id === data?.current ? 'Already the episode script' : selected.factCheck?.ok ? 'Write into episode.json' : 'Fact check failed — cannot apply'}>
								{busy === 'apply' ? 'Applying…' : 'Apply to episode'}
							</button>
						</>
					}
				>
					<div className="slab-sv-meta">
						<KV
							items={[
								['Status', <span key="s"><Badge tone={statusTone(selected.status)}>{selected.status}</Badge>{selected.approval ? <span className="muted"> by {selected.approval.by} · {fmtDate(selected.approval.at)}{selected.approval.note ? ` — ${selected.approval.note}` : ''}</span> : null}</span>],
								['Parent', selected.parentId ? <a className="k-link mono" onClick={() => setSel(selected.parentId!)}>{selected.parentId}</a> : <span className="muted">none</span>],
								['Words', <span className="mono" key="w">{selected.metrics?.words ?? '—'}</span>],
								['Runtime', <span className="mono" key="r">est {fmtSec(selected.metrics?.estSeconds)} · actual {fmtSec(selected.metrics?.actualSeconds)}{selected.targetSeconds ? ` · target ${selected.targetSeconds} s` : ''}</span>],
							]}
						/>
						{parent ? (
							<label className="slab-sv-toggle">
								<input type="checkbox" checked={showDiff} onChange={(e) => setShowDiff(e.target.checked)} /> Show changes vs {parent.id}
							</label>
						) : null}
					</div>

					{editing ? (
						<div className="slab-sv-editor">
							<label className="slab-sv-field wide">
								<span>Label</span>
								<input value={editing.label} onChange={(e) => setEditing({...editing, label: e.target.value})} />
							</label>
							{editing.scenes.map((s, i) => (
								<div key={s.sceneId} className="slab-sv-edit-scene">
									<div className="slab-sv-scene-head">
										<span className="mono">{s.sceneId}</span> <span className="slab-sv-role">{s.role ?? ''}</span>
										<button className="btn slab-sv-x" title="Remove this scene from the draft" onClick={() => setEditing({...editing, scenes: editing.scenes.filter((_, k) => k !== i)})}>
											Remove
										</button>
									</div>
									<textarea
										rows={2}
										value={s.narration}
										onChange={(e) => setEditing({...editing, scenes: editing.scenes.map((x, k) => (k === i ? {...x, narration: e.target.value} : x))})}
									/>
									<input
										className="mono"
										value={s.claims.join(', ')}
										placeholder="claim ids, e.g. C01, C21"
										onChange={(e) => setEditing({...editing, scenes: editing.scenes.map((x, k) => (k === i ? {...x, claims: e.target.value.split(/[\s,]+/).filter(Boolean)} : x))})}
									/>
								</div>
							))}
							<div className="row">
								<button className="btn primary" disabled={!!busy || !editing.scenes.length} onClick={saveEdit}>
									{editing.inPlace ? 'Save draft' : 'Save as new draft'}
								</button>
								<button className="btn" onClick={() => setEditing(null)}>
									Cancel
								</button>
								<span className="muted">Use *gold* and **crimson** for emphasis. Saving re-runs the fact check.</span>
							</div>
						</div>
					) : (
						<ol className="slab-sv-scenes">
							{selected.scenes.map((s) => {
								const p = parent?.scenes.find((x) => x.sceneId === s.sceneId);
								const diff = showDiff && parent && (!p || p.narration !== s.narration);
								return (
									<li key={s.sceneId} className={`slab-sv-scene ${s.narration.trim() ? '' : 'silent'}`}>
										<div className="slab-sv-scene-head">
											<span className="mono">{s.sceneId}</span>
											<span className="slab-sv-role">{s.role ?? ''}</span>
											{s.visualType ? <span className="muted">{s.visualType}</span> : null}
											{showDiff && parent && !p ? <Badge tone="gold">new scene</Badge> : null}
										</div>
										<div className="slab-sv-narr">{!s.narration.trim() ? <span className="muted">(silent)</span> : diff ? <WordDiff a={p ? stripStars(p.narration) : ''} b={stripStars(s.narration)} /> : <Markup text={s.narration} />}</div>
										<div className="slab-sv-claims">
											{s.claims.map((c) => (
												<span key={c} className="slab-sv-claim mono">
													{c}
												</span>
											))}
										</div>
										{s.note ? <div className="slab-sv-note">{s.note}</div> : null}
									</li>
								);
							})}
							{showDiff && parent
								? parent.scenes
										.filter((p) => !selected.scenes.some((s) => s.sceneId === p.sceneId))
										.map((p) => (
											<li key={`gone-${p.sceneId}`} className="slab-sv-scene gone">
												<div className="slab-sv-scene-head">
													<span className="mono">{p.sceneId}</span> <Badge tone="fail">dropped</Badge>
												</div>
												<div className="slab-sv-narr">
													<del>{stripStars(p.narration)}</del>
												</div>
											</li>
										))
								: null}
						</ol>
					)}

					<div className="grid cols-2 slab-sv-bottom">
						<div>
							<div className="k-kicker">Changes</div>
							{selected.changes.length ? (
								<ol className="slab-sv-changes">
									{selected.changes.map((c, i) => (
										<li key={i} className={/^Note:/.test(c) ? 'note' : /^Reverted|not reached/.test(c) ? 'warn' : ''}>
											{c}
										</li>
									))}
								</ol>
							) : (
								<Empty>No change log.</Empty>
							)}
						</div>
						<div>
							<div className="k-kicker">Fact check</div>
							<FactDetails fc={selected.factCheck} parentLabel={selected.parentId ?? undefined} />
						</div>
					</div>
				</Card>
			) : null}
		</div>
	);
};

const stripStars = (s: string) => markupSegments(s).map((x) => x.text).join('');
