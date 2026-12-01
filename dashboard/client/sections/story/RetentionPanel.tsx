/** Retention report — scores, hook, information density, curiosity loops and findings on the timeline. */
import React, {useState} from 'react';
import {ApiError, Badge, Card, Empty, FindingList, KV, ScoreBar, TimelineStrip, api, fmtS, fmtSec, useApi, useToast, type EpisodeTabProps} from '../../lib';
import type {RetentionReport} from '../../../../intel/schema';

const SCORE_KEYS: Array<[keyof RetentionReport['scores'], string, string]> = [
	['overall', 'Overall', 'Weighted: opening 25%, the other five 15% each'],
	['opening', 'Opening', 'Hook quality, banned/date-first openers, hook speed, first visual'],
	['momentum', 'Momentum', 'Dead zones, exposition, weak transitions, information rate'],
	['clarity', 'Clarity', 'Long and passive sentences, density spikes, repetition'],
	['curiosity', 'Curiosity', 'Loops opened early and resolved'],
	['payoff', 'Payoff', 'Payoff placement, generic or CTA endings, chronology'],
	['pacing', 'Pacing', 'Speech rate, length fit, hook timing'],
];
const SEV_TONE: Record<string, string> = {critical: 'crimson', major: 'amber', minor: 'gold', info: 'muted'};
const PROFILES = ['', 'cinematic', 'documentary', 'investigative', 'high-energy'];

export const RetentionPanel: React.FC<EpisodeTabProps> = ({d}) => {
	const id: string = d.id;
	const base = `/api/episodes/${encodeURIComponent(id)}/retention`;
	const {data, error, loading, reload} = useApi<RetentionReport | null>(base, [id]);
	const toast = useToast();
	const [busy, setBusy] = useState(false);
	const [profile, setProfile] = useState('');
	const analyze = async (basis: 'auto' | 'estimate') => {
		setBusy(true);
		try {
			await api('POST', `${base}/analyze`, {basis, profile: profile || undefined});
			reload();
		} catch (e) {
			toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});
		} finally {
			setBusy(false);
		}
	};
	const actions = (
		<>
			<select className="text slab-profile" value={profile} onChange={(e) => setProfile(e.target.value)} title="Pacing profile">
				{PROFILES.map((p) => (
					<option key={p} value={p}>
						{p || 'episode profile'}
					</option>
				))}
			</select>
			<button className="btn primary" disabled={busy} onClick={() => analyze('auto')}>
				{data ? 'Re-analyze' : 'Analyze'}
			</button>
			<button className="btn" disabled={busy} onClick={() => analyze('estimate')} title="Ignore the narration audio and use a words-per-second estimate">
				Estimate
			</button>
		</>
	);
	if (error) return <Card kicker="Story Lab" title="Retention report" actions={actions}><Empty>{error}</Empty></Card>;
	if (!data) return <Card kicker="Story Lab" title="Retention report" actions={actions}><Empty>{loading ? 'Loading…' : 'Not analysed yet — press Analyze.'}</Empty></Card>;
	const r = data;
	const maxInfo = Math.max(1, ...r.sentences.map((s) => s.newInfo));
	const deadzones = r.findings.filter((f) => f.rule === 'deadzone' && f.at);
	const end = r.sentences.length ? r.sentences[r.sentences.length - 1].end : r.duration;
	return (
		<div className="grid slab-retention">
			<Card
				kicker="Story Lab · Retention report"
				title={
					<span className="row">
						<span className="slab-serif">{r.scores.overall}/100</span>
						<Badge tone={r.basis === 'narration' ? 'ok' : 'warn'} title={r.basis === 'narration' ? 'Real narration timings' : 'Words-per-second estimate'}>
							{r.basis}
						</Badge>
						<Badge tone="gold">{r.profile}</Badge>
					</span>
				}
				actions={actions}
			>
				<div className="slab-ret-top">
					<div className="slab-scores">
						{SCORE_KEYS.map(([k, label, hint]) => (
							<ScoreBar key={k} value={r.scores[k]} label={label} hint={hint} />
						))}
					</div>
					<div className="slab-hookbox">
						<div className="k-kicker">Hook · {r.hook.strategy ?? 'unlabelled'} · score {r.hook.score}</div>
						<blockquote className="slab-hook-text">{r.hook.text || '—'}</blockquote>
						<KV
							items={[
								['Lands at', <span className={`mono ${r.findings.some((f) => f.rule === 'hook.slow') ? 'slab-bad' : ''}`}>{fmtSec(r.hook.seconds)}</span>],
								['First visual', r.hook.firstVisual],
								['Structure', r.structure.template ?? 'unclassified'],
								['Words', <span className="mono">{r.words} · {r.wps} w/s · {fmtSec(r.duration)}</span>],
							]}
						/>
					</div>
				</div>
				<div className="slab-tl">
					<div className="slab-tl-legend muted">
						<span className="slab-key info" /> new information <span className="slab-key loop" /> curiosity loop <span className="slab-key dead" /> dead zone <span className="slab-key mark" /> finding
					</div>
					<TimelineStrip
						duration={r.duration}
						height={72}
						segments={r.sentences.map((s) => ({start: s.start, end: s.end, label: `+${s.newInfo}`, tone: s.newInfo === 0 ? 'muted' : s.newInfo / maxInfo >= 0.6 ? 'gold' : 'cream'}))}
						spans={[
							...r.curiosity.loops.map((l) => ({start: l.opened.t, end: l.resolved?.t ?? end, tone: l.resolved ? 'gold' : 'amber', label: `${l.kind}: ${l.question}`})),
							...deadzones.map((f) => ({start: f.at![0], end: f.at![1], tone: 'crimson', label: f.message})),
						]}
						markers={r.findings.filter((f) => f.at).map((f) => ({t: f.at![0], tone: SEV_TONE[f.severity], label: `${f.rule}: ${f.message}`}))}
					/>
				</div>
			</Card>
			<div className="grid cols-2">
				<Card kicker="Findings" title={`${r.findings.length} finding${r.findings.length === 1 ? '' : 's'}`}>
					<FindingList findings={r.findings} groupBy="severity" empty="No retention findings." />
				</Card>
				<div className="grid">
					<Card kicker="Curiosity" title={`${r.curiosity.loops.length} loop(s) · ${r.curiosity.openAtEnd} open at the end`}>
						{r.curiosity.loops.length ? (
							<ol className="slab-loops">
								{r.curiosity.loops.map((l) => (
									<li key={l.id} className={l.resolved ? '' : 'open'}>
										<div className="row">
											<Badge tone={l.resolved ? 'ok' : 'warn'}>{l.kind}</Badge>
											<span className="mono muted">
												{fmtS(l.opened.t)} → {l.resolved ? fmtS(l.resolved.t) : 'open'}
											</span>
										</div>
										<div className="slab-loop-q">{l.question}</div>
										{l.resolved ? <div className="muted">Answered by: “{l.resolved.text}”</div> : null}
									</li>
								))}
							</ol>
						) : (
							<Empty>No curiosity loops detected.</Empty>
						)}
					</Card>
					<Card kicker="Length" title={`${r.length.recommended} s recommended`}>
						<KV
							items={[
								['Essential beats', <span className="mono">{r.length.essentialBeats}</span>],
								['Actual', <span className="mono">{fmtSec(r.length.actualSeconds)}</span>],
								['Estimated', <span className="mono">{fmtSec(r.length.estimatedSeconds)}</span>],
							]}
						/>
						<ul className="slab-notes">
							{r.length.rationale.map((x, i) => (
								<li key={i}>{x}</li>
							))}
						</ul>
					</Card>
				</div>
			</div>
		</div>
	);
};
