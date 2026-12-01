/** Structure — recommended story structure, current roles, beat sheet and length advice. */
import React, {useState} from 'react';
import {Badge, Card, Empty, KV, TimelineStrip, fmtSec, useApi, type EpisodeTabProps} from '../../lib';
import type {DurationFormat, LengthAdvice, RoleSpan, StoryRole, StructureId} from '../../../../intel/schema';
import {ClaimChip} from './HooksPanel';

type Beat = {role: StoryRole; start: number; end: number; seconds: number; claims: Array<{id: string; text: string; status: string}>; scenes: string[]; note: string};
type Plan = {
	episodeId: string;
	basis: 'narration' | 'estimate';
	duration: number;
	recommendation: {structure: StructureId; reason: string; alternatives: Array<{structure: StructureId; reason: string}>};
	classification: {template: StructureId | null; confidence: string; notes: string[]};
	roles: RoleSpan[];
	beatSheet: {structure: StructureId; format: DurationFormat; targetSeconds: number; beats: Beat[]; sceneOrder: string[]; cut: Array<{id: string; text: string; reason: string}>; notes: string[]};
	length: LengthAdvice;
	structures: Record<StructureId, {label: string; description: string; whenToUse: string}>;
	formats: Record<DurationFormat, {min: number; max: number; label: string; maxEssentialBeats: number; description: string}>;
	claims: Record<string, {text: string; status: string}>;
};

/** Timeline tone per story role (crimson reserved for the turn — the loss). */
export const ROLE_TONE: Record<StoryRole, string> = {hook: 'gold', context: 'muted', escalation: 'amber', turn: 'crimson', consequence: 'cream', payoff: 'green', cta: 'muted', endcard: 'muted'};

export const StructurePanel: React.FC<EpisodeTabProps> = ({d}) => {
	const id: string = d.id;
	const [structure, setStructure] = useState<StructureId | ''>('');
	const [format, setFormat] = useState<DurationFormat | ''>('');
	const q = new URLSearchParams({...(structure ? {structure} : {}), ...(format ? {format} : {})}).toString();
	const {data, error, loading} = useApi<Plan>(`/api/episodes/${encodeURIComponent(id)}/structure${q ? `?${q}` : ''}`, [id, q]);
	const [showCut, setShowCut] = useState(false);
	if (error) return <Card kicker="Story Lab" title="Structure"><Empty>{error}</Empty></Card>;
	if (!data) return <Card kicker="Story Lab" title="Structure"><Empty>{loading ? 'Loading…' : 'No data.'}</Empty></Card>;
	const rec = data.recommendation;
	const bs = data.beatSheet;
	const S = data.structures;
	const options = [{structure: rec.structure, reason: rec.reason}, ...rec.alternatives];
	return (
		<div className="grid slab-structure">
			<div className="grid cols-2">
				<Card kicker="Recommended structure" title={<span className="slab-serif">{S[rec.structure].label}</span>}>
					<p className="slab-why">{rec.reason}</p>
					<p className="muted">{S[rec.structure].description}</p>
					<div className="slab-alts">
						{options.map((o) => (
							<button key={o.structure} className={`slab-alt ${bs.structure === o.structure ? 'on' : ''}`} onClick={() => setStructure(o.structure)} title={S[o.structure].whenToUse}>
								<span className="slab-alt-name">{S[o.structure].label}</span>
								{o.structure === rec.structure ? <Badge tone="ok">recommended</Badge> : null}
								<span className="slab-alt-reason">{o.reason}</span>
							</button>
						))}
					</div>
				</Card>
				<Card kicker="Current script" title={data.classification.template ? S[data.classification.template].label : 'Unclassified'}>
					<KV
						items={[
							['Confidence', <Badge tone={data.classification.confidence === 'high' ? 'ok' : data.classification.confidence === 'medium' ? 'gold' : 'warn'}>{data.classification.confidence}</Badge>],
							['Timing basis', <Badge tone={data.basis === 'narration' ? 'ok' : 'warn'}>{data.basis}</Badge>],
							['Duration', <span className="mono">{fmtSec(data.duration)}</span>],
						]}
					/>
					<ul className="slab-notes">
						{data.classification.notes.map((n, i) => (
							<li key={i}>{n}</li>
						))}
					</ul>
					<TimelineStrip duration={data.duration} segments={data.roles.map((r) => ({start: r.start, end: r.end, label: `${r.role}${r.inferred ? '?' : ''}`, tone: ROLE_TONE[r.role]}))} height={52} />
				</Card>
			</div>

			<Card kicker="Length" title={`${data.formats[data.length.recommended].label} recommended`}>
				<div className="row slab-formats">
					{(Object.keys(data.formats) as DurationFormat[]).map((f) => (
						<button key={f} className={`slab-format ${f === data.length.recommended ? 'rec' : ''} ${bs.format === f ? 'on' : ''}`} onClick={() => setFormat(f)} title={data.formats[f].description}>
							<span className="mono">{data.formats[f].label}</span>
							<span className="slab-format-sub">≤ {data.formats[f].maxEssentialBeats} beats</span>
						</button>
					))}
				</div>
				<KV
					items={[
						['Essential beats', <span className="mono">{data.length.essentialBeats}</span>],
						['Actual', <span className="mono">{fmtSec(data.length.actualSeconds)}</span>],
						['Estimated', <span className="mono">{fmtSec(data.length.estimatedSeconds)}</span>],
					]}
				/>
				<ul className="slab-notes">
					{data.length.rationale.map((r, i) => (
						<li key={i}>{r}</li>
					))}
				</ul>
			</Card>

			<Card kicker={`Beat sheet · ${S[bs.structure].label} · ${data.formats[bs.format].label}`} title={`Target ${bs.targetSeconds} s`}>
				<table className="slab-beats">
					<thead>
						<tr>
							<th>Role</th>
							<th>Window</th>
							<th>Claims</th>
							<th>Scenes now</th>
							<th>Note</th>
						</tr>
					</thead>
					<tbody>
						{bs.beats.map((b) => (
							<tr key={b.role}>
								<td>
									<span className={`slab-role tone-${ROLE_TONE[b.role]}`}>{b.role}</span>
								</td>
								<td className="mono">
									{b.start.toFixed(1)}–{b.end.toFixed(1)} s<div className="muted">{b.seconds.toFixed(1)} s</div>
								</td>
								<td>
									<div className="row">
										{b.claims.map((c) => (
											<ClaimChip key={c.id} id={c.id} claims={data.claims} />
										))}
									</div>
								</td>
								<td className="mono muted">{b.scenes.join(', ') || '—'}</td>
								<td className="muted">{b.note}</td>
							</tr>
						))}
					</tbody>
				</table>
				<div className="slab-order">
					<span className="k-kicker">Suggested order</span> <span className="mono">{bs.sceneOrder.join(' → ')}</span>
				</div>
				<ul className="slab-notes">
					{bs.notes.map((n, i) => (
						<li key={i}>{n}</li>
					))}
				</ul>
				{bs.cut.length ? (
					<>
						<button className="btn" onClick={() => setShowCut(!showCut)}>
							{showCut ? 'Hide' : 'Show'} {bs.cut.length} claim(s) to cut or merge
						</button>
						{showCut ? (
							<ul className="slab-cut">
								{bs.cut.map((c) => (
									<li key={c.id}>
										<ClaimChip id={c.id} claims={data.claims} /> <span>{c.text}</span> <span className="muted">— {c.reason}</span>
									</li>
								))}
							</ul>
						) : null}
					</>
				) : null}
			</Card>
		</div>
	);
};
