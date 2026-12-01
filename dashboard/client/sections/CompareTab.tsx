/**
 * Compare — A/B workspace for two artefacts of one episode: script versions (per-scene
 * word diff, metrics, fact diff), hooks (text + evaluation side by side), and titles or
 * covers (from the packaging workstream; an explanatory empty state until it exists).
 * APIs: /api/episodes/:id/scripts, /scripts-diff, /hooks, /packaging. CSS prefix "cmp-".
 */
import React, {useEffect, useMemo, useState} from 'react';
import type {CriterionScore, FactDiff, Hook, HookEvaluation, OptionEvaluation, ScriptVersion} from '../../../intel/schema';
import {markupSegments} from '../../../src/lib/markup';
import {Badge, Card, Empty, KV, ScoreBar, SubTabs, WordDiff, fmtNum, fmtSec, useApi, type EpisodeTabProps} from '../lib';

type Kind = 'scripts' | 'hooks' | 'titles' | 'covers';
const KINDS: Array<{id: Kind; label: string}> = [
	{id: 'scripts', label: 'Script versions'},
	{id: 'hooks', label: 'Hooks'},
	{id: 'titles', label: 'Titles'},
	{id: 'covers', label: 'Covers'},
];

const plain = (s: string) => markupSegments(s ?? '').map((x) => x.text).join('');

/** Two item pickers (A and B). */
function Pickers<T>(p: {items: T[]; a: string; b: string; setA: (v: string) => void; setB: (v: string) => void; idOf: (t: T) => string; labelOf: (t: T) => string}) {
	const sel = (val: string, set: (v: string) => void, tag: string) => (
		<label className="cmp-pick">
			<span className={`cmp-tag ${tag.toLowerCase()}`}>{tag}</span>
			<select value={val} onChange={(e) => set(e.target.value)}>
				{p.items.map((t) => (
					<option key={p.idOf(t)} value={p.idOf(t)}>
						{p.labelOf(t)}
					</option>
				))}
			</select>
		</label>
	);
	return (
		<div className="cmp-pickers">
			{sel(p.a, p.setA, 'A')}
			<button className="btn cmp-swap" title="Swap A and B" onClick={() => (p.setA(p.b), p.setB(p.a))}>
				⇄
			</button>
			{sel(p.b, p.setB, 'B')}
		</div>
	);
}

/** Keep two selections valid as the item list changes. */
function usePair(ids: string[], defaults: () => [string, string]): [string, string, (v: string) => void, (v: string) => void] {
	const [a, setA] = useState('');
	const [b, setB] = useState('');
	const key = ids.join('|');
	useEffect(() => {
		if (!ids.length) return;
		const [da, db] = defaults();
		if (!ids.includes(a)) setA(da);
		if (!ids.includes(b)) setB(db);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [key]);
	return [a, b, setA, setB];
}

/* ================================================================ scripts */

interface VersionDiff {
	a: {id: string; label: string; status: string; origin: string; metrics: ScriptVersion['metrics'] | null};
	b: {id: string; label: string; status: string; origin: string; metrics: ScriptVersion['metrics'] | null};
	scenes: Array<{sceneId: string; role: string | null; a: string | null; b: string | null; claimsA: string[]; claimsB: string[]; changed: boolean}>;
	metrics: {words: number; estSeconds: number};
	factDiff: FactDiff;
}

const delta = (n: number, unit = '') => <span className={`cmp-delta ${n < 0 ? 'down' : n > 0 ? 'up' : ''}`}>{`${n > 0 ? '+' : ''}${fmtNum(n, 1)}${unit}`}</span>;

const ScriptsCompare: React.FC<{id: string}> = ({id}) => {
	const list = useApi<{versions: ScriptVersion[]; current: string | null}>(`/api/episodes/${encodeURIComponent(id)}/scripts`, [id]);
	const versions = list.data?.versions ?? [];
	const ids = versions.map((v) => v.id);
	const [a, b, setA, setB] = usePair(ids, () => {
		const cur = list.data?.current;
		const first = cur && ids.includes(cur) ? cur : ids[0];
		const last = [...ids].reverse().find((x) => x !== first) ?? ids[ids.length - 1];
		return [first, last];
	});
	const [onlyChanged, setOnlyChanged] = useState(false);
	const diff = useApi<VersionDiff>(a && b ? `/api/episodes/${encodeURIComponent(id)}/scripts-diff?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}` : null, [a, b]);
	const byId = useMemo(() => new Map(versions.map((v) => [v.id, v])), [versions]);

	if (list.error) return <Empty>Could not load script versions: {list.error}</Empty>;
	if (list.loading && !list.data) return <Empty>Loading…</Empty>;
	if (versions.length < 2) return <Empty>Compare needs two script versions. Take a snapshot and make a variant in Story Lab → Script versions.</Empty>;
	const d = diff.data;
	const va = byId.get(a);
	const vb = byId.get(b);
	const metric = (v: ScriptVersion | undefined) => (
		<KV
			items={[
				['Origin', <span key="o">{v?.origin} · <Badge tone={v?.status === 'approved' ? 'gold' : 'muted'}>{v?.status ?? '—'}</Badge></span>],
				['Words', <span key="w" className="mono">{v?.metrics?.words ?? '—'}</span>],
				['Est. runtime', <span key="e" className="mono">{fmtSec(v?.metrics?.estSeconds)}</span>],
				['Actual', <span key="a" className="mono">{fmtSec(v?.metrics?.actualSeconds)}</span>],
				['Facts', v?.factCheck ? (v.factCheck.ok ? <Badge key="f" tone="ok">facts ok</Badge> : <Badge key="f" tone="fail">{v.factCheck.unsupported.length} unsupported</Badge>) : '—'],
			]}
		/>
	);
	return (
		<div className="grid">
			<Pickers items={versions} a={a} b={b} setA={setA} setB={setB} idOf={(v) => v.id} labelOf={(v) => `${v.id} · ${v.label}`} />
			<div className="cmp-cols">
				<div className="cmp-side">
					<div className="cmp-side-head"><span className="cmp-tag a">A</span> <span className="mono">{va?.id}</span> {va?.label}</div>
					{metric(va)}
				</div>
				<div className="cmp-side">
					<div className="cmp-side-head"><span className="cmp-tag b">B</span> <span className="mono">{vb?.id}</span> {vb?.label}</div>
					{metric(vb)}
				</div>
			</div>
			{diff.error ? <Empty>{diff.error}</Empty> : null}
			{d ? (
				<>
					<div className="cmp-summary">
						<span>B vs A:</span> words {delta(d.metrics.words)} · runtime {delta(d.metrics.estSeconds, ' s')} · {d.scenes.filter((s) => s.changed).length} of {d.scenes.length} scenes changed
						<label className="cmp-only">
							<input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} /> changed scenes only
						</label>
					</div>
					<table className="t k-table cmp-table">
						<thead>
							<tr>
								<th style={{width: 140}}>Scene</th>
								<th>A</th>
								<th>B (diff from A)</th>
							</tr>
						</thead>
						<tbody>
							{d.scenes
								.filter((s) => !onlyChanged || s.changed)
								.map((s) => (
									<tr key={s.sceneId} className={s.changed ? 'changed' : ''}>
										<td>
											<div className="mono">{s.sceneId}</div>
											<div className="cmp-role">{s.role ?? ''}</div>
										</td>
										<td className="cmp-text">
											{s.a == null ? <span className="muted">(absent)</span> : plain(s.a) || <span className="muted">(silent)</span>}
											<div className="cmp-claims mono">{s.claimsA.join(' ')}</div>
										</td>
										<td className="cmp-text">
											{s.b == null ? <span className="cmp-gone">dropped</span> : s.a == null ? <ins className="cmp-new">{plain(s.b)}</ins> : <WordDiff a={plain(s.a)} b={plain(s.b)} />}
											<div className="cmp-claims mono">{s.claimsB.join(' ')}</div>
										</td>
									</tr>
								))}
						</tbody>
					</table>
					<FactDiffBox fd={d.factDiff} />
				</>
			) : diff.loading ? (
				<Empty>Diffing…</Empty>
			) : null}
		</div>
	);
};

const FactDiffBox: React.FC<{fd: FactDiff}> = ({fd}) => {
	const items = (xs: FactDiff['added']) => (xs.length ? xs.map((f, i) => <span key={i} className="cmp-fact"><span className="cmp-kind">{f.kind}</span> {f.value}</span>) : <span className="muted">none</span>);
	return (
		<Card kicker="Integrity" title="Fact diff A → B">
			<KV
				items={[
					['Verdict', fd.ok ? <Badge key="v" tone="ok">B is fully supported</Badge> : <Badge key="v" tone="fail">{fd.unsupported.length} unsupported in B</Badge>],
					['Unsupported in B', <span key="u" className="cmp-facts bad">{items(fd.unsupported)}</span>],
					['Added in B', <span key="a" className="cmp-facts">{items(fd.added)}</span>],
					['Removed from A', <span key="r" className="cmp-facts">{items(fd.removed)}</span>],
					['Claims no longer cited', fd.droppedClaims.length ? <span key="c" className="mono">{fd.droppedClaims.join(', ')}</span> : <span key="c" className="muted">none</span>],
				]}
			/>
		</Card>
	);
};

/* ================================================================ hooks */

const Criteria: React.FC<{criteria?: CriterionScore[]}> = ({criteria}) =>
	criteria?.length ? (
		<div className="cmp-criteria">
			{criteria.map((c) => (
				<ScoreBar key={c.criterion} label={c.criterion} value={c.value} max={1} compact hint={c.reason} />
			))}
		</div>
	) : null;

const Flags: React.FC<{flags?: Array<{rule: string; severity: string; message: string}>}> = ({flags}) =>
	flags?.length ? (
		<ul className="cmp-flags">
			{flags.map((f, i) => (
				<li key={i} className={f.severity}>
					<span className="mono">{f.rule}</span> {f.message}
				</li>
			))}
		</ul>
	) : null;

const HookSide: React.FC<{tag: 'A' | 'B'; hook?: Hook; ev?: HookEvaluation; other?: Hook}> = ({tag, hook, ev, other}) =>
	!hook ? (
		<div className="cmp-side"><Empty>Pick a hook.</Empty></div>
	) : (
		<div className="cmp-side">
			<div className="cmp-side-head">
				<span className={`cmp-tag ${tag.toLowerCase()}`}>{tag}</span> <span className="cmp-strategy">{hook.strategy}</span> <Badge tone={hook.status === 'selected' ? 'gold' : 'muted'}>{hook.status}</Badge>
				{ev ? (ev.eligible ? null : <Badge tone="fail">ineligible</Badge>) : null}
			</div>
			<blockquote className="cmp-quote">{tag === 'B' && other ? <WordDiff a={plain(other.text)} b={plain(hook.text)} /> : plain(hook.text)}</blockquote>
			{ev ? (
				<>
					<ScoreBar label="Total" value={ev.total} hint={`rank ${ev.rank}`} />
					<KV items={[['Words', <span key="w" className="mono">{ev.words}</span>], ['Spoken', <span key="s" className="mono">{fmtSec(ev.estSeconds)}</span>], ['Claims', <span key="c" className="mono">{hook.claims.join(', ') || '—'}</span>]]} />
					<Criteria criteria={ev.criteria} />
					<Flags flags={ev.flags} />
					{ev.strengths.length ? <ul className="cmp-pros">{ev.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul> : null}
					{ev.weaknesses.length ? <ul className="cmp-cons">{ev.weaknesses.map((s, i) => <li key={i}>{s}</li>)}</ul> : null}
					<p className="muted cmp-expl">{ev.explanation}</p>
				</>
			) : (
				<Empty>Not evaluated yet.</Empty>
			)}
		</div>
	);

const HooksCompare: React.FC<{id: string}> = ({id}) => {
	const {data, error, loading} = useApi<any>(`/api/episodes/${encodeURIComponent(id)}/hooks`, [id]);
	const set = data?.hookSet ?? (Array.isArray(data?.hooks?.hooks) ? data.hooks : data);
	const hooks: Hook[] = Array.isArray(set?.hooks) ? set.hooks : [];
	const evals: HookEvaluation[] = Array.isArray(set?.evaluations) ? set.evaluations : [];
	const ids = hooks.map((h) => h.id);
	const [a, b, setA, setB] = usePair(ids, () => {
		const ranked = [...evals].sort((x, y) => x.rank - y.rank).map((e) => e.hookId).filter((x) => ids.includes(x));
		const first = set?.selection?.id && ids.includes(set.selection.id) ? set.selection.id : ranked[0] ?? ids[0];
		return [first, ranked.find((x) => x !== first) ?? ids.find((x) => x !== first) ?? first];
	});
	if (error) return <Empty>Hooks are not available yet ({error}). Generate hooks in Story Lab → Hooks.</Empty>;
	if (loading && !data) return <Empty>Loading…</Empty>;
	if (hooks.length < 2) return <Empty>Compare needs at least two hooks. Generate or add hooks in Story Lab → Hooks.</Empty>;
	const ev = (hid: string) => evals.find((e) => e.hookId === hid);
	const ha = hooks.find((h) => h.id === a);
	const hb = hooks.find((h) => h.id === b);
	const ea = ev(a);
	const eb = ev(b);
	return (
		<div className="grid">
			<Pickers items={hooks} a={a} b={b} setA={setA} setB={setB} idOf={(h) => h.id} labelOf={(h) => `${ev(h.id) ? `#${ev(h.id)!.rank} · ${fmtNum(ev(h.id)!.total)} · ` : ''}${plain(h.text).slice(0, 70)}`} />
			{ea && eb ? <div className="cmp-summary">B vs A: total {delta(eb.total - ea.total)} · words {delta(eb.words - ea.words)} · spoken {delta(eb.estSeconds - ea.estSeconds, ' s')}</div> : null}
			<div className="cmp-cols">
				<HookSide tag="A" hook={ha} ev={ea} />
				<HookSide tag="B" hook={hb} ev={eb} other={ha} />
			</div>
			{set?.recommendation ? <p className="muted">System recommendation: <span className="mono">{set.recommendation.hookId}</span> — {set.recommendation.reason}</p> : null}
		</div>
	);
};

/* ================================================================ titles & covers */

const OptionEval: React.FC<{ev?: OptionEvaluation}> = ({ev}) =>
	ev ? (
		<>
			<ScoreBar label="Total" value={ev.total} />
			{!ev.eligible ? <Badge tone="fail">ineligible</Badge> : null}
			<Criteria criteria={ev.criteria} />
			{Object.keys(ev.surfaces ?? {}).length ? (
				<div className="cmp-criteria">
					{Object.entries(ev.surfaces).map(([k, v]) => (
						<ScoreBar key={k} label={k} value={v} max={1} compact />
					))}
				</div>
			) : null}
			<Flags flags={ev.flags} />
			<p className="muted cmp-expl">{ev.explanation}</p>
		</>
	) : (
		<Empty>Not evaluated yet.</Empty>
	);

const PackagingCompare: React.FC<{id: string; kind: 'titles' | 'covers'}> = ({id, kind}) => {
	const {data, error, loading} = useApi<any>(`/api/episodes/${encodeURIComponent(id)}/packaging`, [id]);
	const pkg = data?.packaging ?? data;
	const items: any[] = Array.isArray(pkg?.[kind]) ? pkg[kind] : [];
	const ids = items.map((x) => String(x.id));
	const [a, b, setA, setB] = usePair(ids, () => [ids[0], ids[1] ?? ids[0]]);
	const what = kind === 'titles' ? 'title' : 'cover';
	if (error || (!loading && !pkg))
		return (
			<Empty>
				Packaging is not available yet{error ? ` (${error})` : ''}. Generate {what} options in the Package tab; they will appear here for side-by-side comparison.
			</Empty>
		);
	if (loading && !data) return <Empty>Loading…</Empty>;
	if (items.length < 2) return <Empty>Compare needs at least two {what} options — {items.length ? 'only one exists' : 'none exist yet'}. Generate more in the Package tab.</Empty>;
	const ia = items.find((x) => String(x.id) === a);
	const ib = items.find((x) => String(x.id) === b);
	const side = (tag: 'A' | 'B', x: any) =>
		!x ? (
			<div className="cmp-side"><Empty>Pick an option.</Empty></div>
		) : (
			<div className="cmp-side">
				<div className="cmp-side-head">
					<span className={`cmp-tag ${tag.toLowerCase()}`}>{tag}</span> <span className="cmp-strategy">{x.strategy}</span> <Badge tone={x.status === 'selected' ? 'gold' : 'muted'}>{x.status ?? 'candidate'}</Badge>
				</div>
				{kind === 'titles' ? (
					<blockquote className="cmp-quote">{tag === 'B' && ia ? <WordDiff a={String(ia.text)} b={String(x.text)} /> : String(x.text)}</blockquote>
				) : (
					<div className="cmp-cover">
						{x.file ? <img src={`/files/${encodeURIComponent(id)}/${x.file}`} alt={x.centralVisual} /> : <div className="cmp-cover-ph">{x.kind === 'frame' && x.time != null ? `frame @ ${fmtSec(x.time)}` : 'no render'}</div>}
						<div>
							<div className="cmp-cover-visual">{x.centralVisual}</div>
							{x.text ? <div className="cmp-cover-text">{x.text}</div> : null}
							<p className="muted">{x.rationale}</p>
						</div>
					</div>
				)}
				<KV items={[['Claims', <span key="c" className="mono">{(x.claims ?? []).join(', ') || '—'}</span>], ['Source', x.source ?? 'auto']]} />
				<OptionEval ev={x.evaluation} />
			</div>
		);
	return (
		<div className="grid">
			<Pickers items={items} a={a} b={b} setA={setA} setB={setB} idOf={(x) => String(x.id)} labelOf={(x) => `${x.evaluation ? `${fmtNum(x.evaluation.total)} · ` : ''}${String(x.text ?? x.centralVisual ?? x.id).slice(0, 70)}`} />
			{ia?.evaluation && ib?.evaluation ? <div className="cmp-summary">B vs A: total {delta(ib.evaluation.total - ia.evaluation.total)}</div> : null}
			<div className="cmp-cols">
				{side('A', ia)}
				{side('B', ib)}
			</div>
		</div>
	);
};

/* ================================================================ tab */

export const CompareTab: React.FC<EpisodeTabProps> = ({d}) => {
	const [kind, setKind] = useState<Kind>('scripts');
	const id: string = d.id;
	return (
		<Card kicker="A/B" title="Compare" className="cmp">
			<SubTabs tabs={KINDS} active={kind} onChange={(k) => setKind(k as Kind)} />
			<div className="cmp-body">
				{kind === 'scripts' ? <ScriptsCompare id={id} /> : kind === 'hooks' ? <HooksCompare id={id} /> : <PackagingCompare id={id} kind={kind} />}
			</div>
		</Card>
	);
};
