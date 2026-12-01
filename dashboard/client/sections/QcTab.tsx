/**
 * QC — per-episode tab: category scorecards (technical, research, story, retention,
 * visual, packaging), blocking findings first, recommendations by category with seek,
 * then the technical checks and the inspection frames / contact sheet.
 * Data: `d.qc` (render/qc-report.json, written by `npm run it -- qc <id>`).
 */
import React from 'react';
import {Badge, Card, Empty, FindingList, SubTabs, fmtDate, fmtS, type EpisodeTabProps} from '../lib';

const CATS = ['technical', 'research', 'story', 'retention', 'visual', 'packaging'] as const;
type Cat = (typeof CATS)[number];
const LABEL: Record<Cat, string> = {technical: 'Technical', research: 'Research', story: 'Story', retention: 'Retention', visual: 'Visual', packaging: 'Packaging'};
const BLURB: Record<Cat, string> = {
	technical: 'Encode, audio, sync, assets',
	research: 'Facts, legal stage, sources',
	story: 'Opening, structure, payoff',
	retention: 'Momentum, dead zones',
	visual: 'Pacing, captions, safe zone',
	packaging: 'Title, cover, promise',
};
const TONE: Record<string, 'ok' | 'warn' | 'fail' | 'muted'> = {pass: 'ok', warn: 'warn', fail: 'fail', info: 'muted'};

type Finding = {rule: string; category: string; severity: string; message: string; sceneId?: string; at?: [number, number]; evidence?: string[]; suggestion?: string; subjective?: boolean};
type Check = {group: string; name: string; status: string; detail: string};
type CatReport = {status: 'pass' | 'warn' | 'fail'; checks: Check[]; findings: Finding[]};

const countBy = (xs: Check[], s: string) => xs.filter((c) => c.status === s).length;

export const QcTab: React.FC<EpisodeTabProps> = ({d}) => {
	const qc = d.qc;
	const videoRef = React.useRef<HTMLVideoElement | null>(null);
	const [view, setView] = React.useState<string>('findings');
	const [focus, setFocus] = React.useState<Cat | 'all'>('all');
	if (!qc) return <Empty>QC has not run yet. Render the master, then run QC.</Empty>;
	const cats: Record<Cat, CatReport> | null = qc.categories ?? null;
	const critical: Finding[] = qc.critical ?? [];
	const recs: Finding[] = qc.recommendations ?? [];
	const hasVideo = !!d.files?.video?.exists;
	const seek = hasVideo
		? (t: number) => {
				const v = videoRef.current;
				if (!v) return;
				v.currentTime = Math.max(0, t);
				v.scrollIntoView({block: 'nearest', behavior: 'smooth'});
				void v.play().catch(() => undefined);
			}
		: undefined;
	const shownRecs = focus === 'all' ? recs : recs.filter((f) => f.category === focus);

	return (
		<div className="grid qc-tab">
			<div className="qc-verdict">
				<span className={`qc-stamp ${qc.passed ? 'ok' : 'fail'}`}>{qc.passed ? 'QC PASSED' : 'QC FAILED'}</span>
				<div className="qc-verdict-meta">
					<div>
						<span className="mono">{critical.length}</span> blocking · <span className="mono">{recs.length}</span> recommendations · technical <span className="mono">{qc.summary.pass}</span> pass / <span className="mono">{qc.summary.warn}</span> warn / <span className="mono">{qc.summary.fail}</span> fail
					</div>
					<div className="muted">Checked {fmtDate(qc.checkedAt)} · only critical, objective findings block delivery; editorial judgements are recommendations.</div>
				</div>
			</div>

			{cats ? (
				<div className="qc-cards">
					{CATS.map((k) => {
						const c = cats[k];
						if (!c) return null;
						const blocking = c.findings.filter((f) => f.severity === 'critical' && f.subjective === false).length;
						const advice = c.findings.filter((f) => !(f.severity === 'critical' && f.subjective === false) && f.severity !== 'info').length;
						return (
							<button key={k} className={`qc-card st-${c.status} ${focus === k ? 'active' : ''}`} onClick={() => {
								setFocus(focus === k ? 'all' : k);
								setView('findings');
							}} title="Filter recommendations by this category">
								<div className="qc-card-head">
									<span className="qc-card-name">{LABEL[k]}</span>
									<Badge tone={TONE[c.status]}>{c.status}</Badge>
								</div>
								<div className="qc-card-blurb">{BLURB[k]}</div>
								<div className="qc-card-counts">
									<span title="checks pass / warn / fail" className="mono">
										{countBy(c.checks, 'pass')}<i>/</i>{countBy(c.checks, 'warn')}<i>/</i>{countBy(c.checks, 'fail')}
									</span>
									<span className={blocking ? 'qc-crit' : 'muted'}>{blocking} blocking</span>
									<span className="muted">{advice} advice</span>
								</div>
							</button>
						);
					})}
				</div>
			) : (
				<Card kicker="Legacy report">
					<Empty>This report predates the categorised QC. Re-run QC to get research, story, retention, visual and packaging findings.</Empty>
				</Card>
			)}

			{hasVideo ? (
				<div className="qc-player">
					<video ref={videoRef} src={`/files/${d.id}/render/${d.id}.mp4?t=${d.files.video.mtime}`} controls preload="metadata" />
					<div className="muted qc-player-note">Click a time range in a finding to jump the master there.</div>
				</div>
			) : null}

			<SubTabs
				tabs={[
					{id: 'findings', label: 'Findings', badge: critical.length ? <Badge tone="fail">{critical.length}</Badge> : undefined},
					{id: 'checks', label: 'Checks'},
					{id: 'frames', label: 'Frames'},
				]}
				active={view}
				onChange={setView}
			/>

			{view === 'findings' ? (
				<>
					<Card kicker="Blocking" title="Critical" className="qc-critical">
						<FindingList findings={critical} groupBy="category" onSeek={seek} empty="Nothing blocks delivery." />
					</Card>
					<Card
						kicker="Non-blocking"
						title={focus === 'all' ? 'Recommendations' : `Recommendations · ${LABEL[focus]}`}
						actions={focus !== 'all' ? <button className="btn" onClick={() => setFocus('all')}>All categories</button> : undefined}
					>
						<FindingList findings={shownRecs} groupBy="category" onSeek={seek} empty="No recommendations." />
					</Card>
					{qc.notes?.length ? (
						<Card kicker="Analyzers" title="Notes">
							<ul className="qc-notes">{qc.notes.map((n: string, i: number) => <li key={i}>{n}</li>)}</ul>
						</Card>
					) : null}
				</>
			) : null}

			{view === 'checks' ? (
				<>
					{cats
						? CATS.filter((k) => k !== 'technical' && cats[k]?.checks.some((c) => c.group === k)).map((k) => (
								<Card key={k} kicker="Category checks" title={LABEL[k]}>
									<CheckTable checks={cats[k].checks.filter((c) => c.group === k)} />
								</Card>
							))
						: null}
					<Card kicker="Technical" title="Render, audio, subtitles, assets">
						<CheckTable checks={qc.checks} groups />
					</Card>
				</>
			) : null}

			{view === 'frames' ? (
				<Card kicker="Inspection" title="Frames" actions={qc.contactSheet ? <a className="btn" href={`/files/${d.id}/${qc.contactSheet}?t=${qc.checkedAt}`} target="_blank" rel="noreferrer">Contact sheet</a> : undefined}>
					{qc.frames?.length ? (
						<div className="qc-frames">
							{qc.frames.map((f: {scene: string; time: number; file: string}) => (
								<figure key={f.file} className="qc-frame">
									<a href={`/files/${d.id}/${f.file}`} target="_blank" rel="noreferrer">
										<img src={`/files/${d.id}/${f.file}?t=${qc.checkedAt}`} alt={`${f.scene} at ${f.time}s`} />
									</a>
									<figcaption>
										<span>{f.scene}</span>
										{seek ? <button className="k-link mono" onClick={() => seek(f.time)}>{fmtS(f.time)}</button> : <span className="mono muted">{fmtS(f.time)}</span>}
									</figcaption>
								</figure>
							))}
						</div>
					) : (
						<Empty>No frames extracted (master not rendered).</Empty>
					)}
				</Card>
			) : null}
		</div>
	);
};

const CheckTable: React.FC<{checks: Check[]; groups?: boolean}> = ({checks, groups}) => (
	<table className="t qc-checks">
		<thead>
			<tr>
				{groups ? <th>Group</th> : null}
				<th>Check</th>
				<th>Result</th>
				<th>Detail</th>
			</tr>
		</thead>
		<tbody>
			{checks.map((c, i) => (
				<tr key={i} className={`st-${c.status}`}>
					{groups ? <td className="muted">{c.group}</td> : null}
					<td>{c.name}</td>
					<td>
						<Badge tone={TONE[c.status]}>{c.status}</Badge>
					</td>
					<td className="mono qc-detail">{c.detail}</td>
				</tr>
			))}
		</tbody>
	</table>
);
