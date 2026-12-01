/** Hooks — Hook Lab: generate, compare, shortlist and select grounded opening lines. */
import React, {useMemo, useState} from 'react';
import {ApiError, Badge, Card, Empty, ScoreBar, api, useApi, useToast, type EpisodeTabProps} from '../../lib';
import type {Hook, HookEvaluation, HookSet, HookStrategy} from '../../../../intel/schema';

type HookData = HookSet & {ai: {available: boolean; provider: string; reason: string}; claims: Record<string, {text: string; status: string}>};

const STRATEGIES: HookStrategy[] = ['consequence', 'mystery', 'contradiction', 'money', 'character', 'institutional', 'question', 'reveal', 'countdown', 'in-medias-res'];
const CRIT_LABEL: Record<string, string> = {comprehension: 'Clear', intrigue: 'Intrigue', specificity: 'Specific', surprise: 'Surprise', visual: 'Visual', length: 'Length', delivery: 'Delivery', credibility: 'Credible', relevance: 'Relevant', openLoop: 'Open loop'};
const sevTone = (s: string) => (s === 'critical' ? 'fail' : s === 'major' ? 'warn' : s === 'minor' ? 'gold' : 'muted') as 'fail' | 'warn' | 'gold' | 'muted';

/** Claim id chip with the claim text on hover. */
export const ClaimChip: React.FC<{id: string; claims: Record<string, {text: string; status: string}>}> = ({id, claims}) => {
	const c = claims[id];
	return (
		<span className={`slab-chip ${c && !['verified', 'interpretation'].includes(c.status) ? 'bad' : ''}`} title={c ? `${c.text} (${c.status})` : 'Unknown claim'}>
			{id}
		</span>
	);
};

const HookCard: React.FC<{
	hook: Hook;
	ev?: HookEvaluation;
	recommended: boolean;
	reason?: string;
	selected: boolean;
	claims: HookData['claims'];
	busy: boolean;
	onSelect: (h: Hook) => void;
	onStatus: (h: Hook, s: 'candidate' | 'shortlisted' | 'rejected') => void;
}> = ({hook, ev, recommended, reason, selected, claims, busy, onSelect, onStatus}) => {
	const [open, setOpen] = useState(false);
	return (
		<article className={`slab-hook ${recommended ? 'rec' : ''} ${selected ? 'sel' : ''} ${hook.status === 'rejected' ? 'rej' : ''} ${ev && !ev.eligible ? 'inel' : ''}`}>
			<div className="slab-hook-rank mono">{ev ? `#${ev.rank}` : '—'}</div>
			<div className="slab-hook-body">
				<div className="row slab-hook-meta">
					<Badge tone="gold">{hook.strategy}</Badge>
					{hook.source !== 'auto' ? <Badge>{hook.source}</Badge> : null}
					{recommended ? <Badge tone="ok">recommended</Badge> : null}
					{selected ? <Badge tone="ok">selected</Badge> : null}
					{hook.status === 'shortlisted' ? <Badge tone="gold">shortlist</Badge> : null}
					{hook.status === 'rejected' ? <Badge>rejected</Badge> : null}
					{ev && !ev.eligible ? <Badge tone="fail">ineligible</Badge> : null}
					<span className="mono muted slab-hook-stat">{ev ? `${ev.words} w · ${ev.estSeconds.toFixed(1)} s` : ''}</span>
				</div>
				<blockquote className="slab-hook-text">{hook.text}</blockquote>
				{ev ? <ScoreBar value={ev.total} label="Total" /> : null}
				<div className="row slab-hook-claims">
					{hook.claims.map((c) => (
						<ClaimChip key={c} id={c} claims={claims} />
					))}
					{hook.visual ? <span className="slab-visual mono">▣ {hook.visual}</span> : null}
				</div>
				{ev?.flags.length ? (
					<div className="row slab-flags">
						{ev.flags.map((f, i) => (
							<span key={i} title={f.message}>
								<Badge tone={sevTone(f.severity)}>{f.rule.replace(/^hook\./, '')}</Badge>
							</span>
						))}
					</div>
				) : null}
				{recommended && reason ? <p className="slab-why">★ {reason}</p> : null}
				{open && ev ? (
					<div className="slab-hook-detail">
						<p className="muted">{ev.explanation}</p>
						<div className="slab-crit">
							{ev.criteria.map((c) => (
								<ScoreBar key={c.criterion} compact value={c.value} max={1} label={CRIT_LABEL[c.criterion] ?? c.criterion} hint={c.reason} />
							))}
						</div>
						{ev.weaknesses.length ? (
							<ul className="slab-weak">
								{ev.weaknesses.map((w, i) => (
									<li key={i}>{w}</li>
								))}
							</ul>
						) : null}
					</div>
				) : null}
			</div>
			<div className="slab-hook-actions">
				<button className="btn primary" disabled={busy || selected || (ev ? !ev.eligible : false)} onClick={() => onSelect(hook)}>
					Select
				</button>
				<button className="btn" disabled={busy} onClick={() => onStatus(hook, hook.status === 'shortlisted' ? 'candidate' : 'shortlisted')}>
					{hook.status === 'shortlisted' ? 'Unlist' : 'Shortlist'}
				</button>
				<button className="btn" disabled={busy} onClick={() => onStatus(hook, hook.status === 'rejected' ? 'candidate' : 'rejected')}>
					{hook.status === 'rejected' ? 'Restore' : 'Reject'}
				</button>
				<button className="btn" onClick={() => setOpen(!open)}>
					{open ? 'Less' : 'Scores'}
				</button>
			</div>
		</article>
	);
};

export const HooksPanel: React.FC<EpisodeTabProps> = ({d}) => {
	const id: string = d.id;
	const base = `/api/episodes/${encodeURIComponent(id)}/hooks`;
	const {data, error, loading, reload} = useApi<HookData>(base, [id]);
	const toast = useToast();
	const [busy, setBusy] = useState(false);
	const [filter, setFilter] = useState<'all' | 'shortlisted' | 'eligible'>('all');
	const [form, setForm] = useState({text: '', strategy: 'consequence' as HookStrategy, claims: '', visual: ''});

	const act = async (fn: () => Promise<unknown>, ok?: string) => {
		setBusy(true);
		try {
			await fn();
			if (ok) toast({msg: ok});
			reload();
		} catch (e) {
			toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});
		} finally {
			setBusy(false);
		}
	};
	const evById = useMemo(() => new Map((data?.evaluations ?? []).map((e) => [e.hookId, e])), [data]);
	const ordered = useMemo(() => {
		if (!data) return [];
		const rank = (h: Hook) => evById.get(h.id)?.rank ?? 1e9;
		return [...data.hooks]
			.filter((h) => (filter === 'shortlisted' ? h.status === 'shortlisted' || h.status === 'selected' : filter === 'eligible' ? evById.get(h.id)?.eligible : true))
			.sort((a, b) => Number(a.status === 'rejected') - Number(b.status === 'rejected') || rank(a) - rank(b));
	}, [data, evById, filter]);

	const select = (h: Hook) => {
		const override = !!data?.recommendation && data.recommendation.hookId !== h.id;
		const reason = override ? window.prompt('This overrides the recommended hook. Why this one? (recorded with the selection)', '') : '';
		if (reason === null) return;
		const createVersion = window.confirm('Also create a script version that opens with this hook?');
		void act(() => api('POST', `${base}/${encodeURIComponent(h.id)}/select`, {reason: reason || undefined, createVersion}), createVersion ? 'Hook selected — script version created.' : 'Hook selected.');
	};

	const generate = (ai: boolean) => act(() => api('POST', `${base}/generate`, {ai}), ai ? 'Hooks generated (AI + deterministic).' : 'Hooks generated.');
	const strategies = new Set(data?.hooks.map((h) => h.strategy));

	return (
		<div className="grid slab-hooks">
			<Card
				kicker="Story Lab · Hook Lab"
				title="Opening lines"
				actions={
					<>
						<button className="btn primary" disabled={busy} onClick={() => generate(false)}>
							Generate
						</button>
						{data?.ai.available ? (
							<button className="btn" disabled={busy} onClick={() => generate(true)} title={`Provider: ${data.ai.provider}`}>
								{data.ai.provider === 'manual' ? 'Write AI brief' : 'Generate with AI'}
							</button>
						) : null}
					</>
				}
			>
				<p className="muted slab-lede">
					Every hook is built from verified research claims only and scored on ten criteria. Selecting anything other than the recommendation is recorded as an override.
				</p>
				{loading && !data ? <Empty>Loading…</Empty> : null}
				{error ? <Empty>{error}</Empty> : null}
				{data && !data.hooks.length ? <Empty>No hooks yet — press Generate.</Empty> : null}
				{data && data.hooks.length ? (
					<>
						<div className="row slab-hooks-bar">
							<span className="mono muted">
								{data.hooks.length} hooks · {strategies.size}/10 strategies · {data.evaluations.filter((e) => e.eligible).length} eligible
							</span>
							<span className="slab-spacer" />
							{(['all', 'eligible', 'shortlisted'] as const).map((f) => (
								<button key={f} className={`btn slab-filter ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
									{f}
								</button>
							))}
						</div>
						{data.selection ? (
							<div className="slab-selection">
								<span className="k-kicker">Selected</span> <span className="mono">{data.selection.id}</span> by {data.selection.by}
								{data.selection.override ? <Badge tone="warn">override</Badge> : null}
								{data.selection.reason ? <span className="muted"> — {data.selection.reason}</span> : null}
							</div>
						) : null}
						<div className="slab-hook-list">
							{ordered.map((h) => (
								<HookCard
									key={h.id}
									hook={h}
									ev={evById.get(h.id)}
									recommended={data.recommendation?.hookId === h.id}
									reason={data.recommendation?.reason}
									selected={data.selection?.id === h.id}
									claims={data.claims}
									busy={busy}
									onSelect={select}
									onStatus={(hk, s) => act(() => api('POST', `${base}/${encodeURIComponent(hk.id)}/status`, {status: s}))}
								/>
							))}
						</div>
					</>
				) : null}
			</Card>
			<Card kicker="Write your own" title="Add a hook">
				<div className="grid slab-add">
					<label className="field">
						<span>Text</span>
						<textarea className="text" value={form.text} onChange={(e) => setForm({...form, text: e.target.value})} placeholder="8–16 words, one idea, facts from verified claims only" />
					</label>
					<div className="row">
						<label className="field">
							<span>Strategy</span>
							<select className="text" value={form.strategy} onChange={(e) => setForm({...form, strategy: e.target.value as HookStrategy})}>
								{STRATEGIES.map((s) => (
									<option key={s} value={s}>
										{s}
									</option>
								))}
							</select>
						</label>
						<label className="field">
							<span>Claims (optional)</span>
							<input className="text mono" value={form.claims} onChange={(e) => setForm({...form, claims: e.target.value})} placeholder="C01, C21" />
						</label>
						<label className="field slab-grow">
							<span>Opening visual (optional)</span>
							<input className="text" value={form.visual} onChange={(e) => setForm({...form, visual: e.target.value})} placeholder="counter £827M" />
						</label>
					</div>
					<div className="row">
						<button
							className="btn primary"
							disabled={busy || !form.text.trim()}
							onClick={() =>
								act(async () => {
									await api('POST', base, {text: form.text, strategy: form.strategy, claims: form.claims.trim() ? form.claims.split(/[,\s]+/).filter(Boolean) : undefined, visual: form.visual || undefined});
									setForm({...form, text: '', claims: '', visual: ''});
								}, 'Hook added and scored.')
							}
						>
							Add & score
						</button>
						<span className="muted">Claims are derived from the text when left empty; unsupported facts make a hook ineligible.</span>
					</div>
				</div>
			</Card>
		</div>
	);
};
