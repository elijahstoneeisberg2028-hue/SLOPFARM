/**
 * Studio home — production board (episodes by stage), next actions, recent jobs, top story candidates and quick links.
 */
import React from 'react';
import {Badge, Card, Empty, PageHead, ScoreBar, fmtDate, go, useApi} from '../lib';

type Status = {
	episodes: Array<{id: string; title: string; stage: string; next: string; retentionScore: number | null; qc: boolean | null}>;
	stories: {total: number; shortlisted: number; approved: number};
	analytics: {videos: number};
	experiments: {running: number};
};
type JobSummary = {id: string; type: string; episodeId: string | null; status: string; startedAt?: number; finishedAt?: number};

const STAGES = ['research', 'story', 'script', 'narration', 'render', 'qc', 'packaging', 'published'];
const STAGE_LABEL: Record<string, string> = {research: 'Research', story: 'Story', script: 'Script', narration: 'Narration', render: 'Render', qc: 'QC', packaging: 'Packaging', published: 'Published'};

const storyScore = (s: any): number | null => {
	const v = s?.score?.overall ?? s?.opportunity?.overall ?? s?.overall ?? null;
	return typeof v === 'number' ? v : null;
};

const Stat: React.FC<{label: string; value: React.ReactNode; href?: string}> = ({label, value, href}) => (
	<button className="home-stat" onClick={() => href && go(href)} disabled={!href}>
		<span className="home-stat-v mono">{value}</span>
		<span className="home-stat-l">{label}</span>
	</button>
);

export const StudioHomePage: React.FC = () => {
	const {data: s, error} = useApi<Status>('/api/studio/status');
	const {data: jobs} = useApi<{recent?: JobSummary[]; active?: JobSummary[]}>('/api/jobs');
	const {data: storiesRaw, error: storiesErr} = useApi<any>('/api/stories');
	const stories: any[] = Array.isArray(storiesRaw) ? storiesRaw : Array.isArray(storiesRaw?.stories) ? storiesRaw.stories : Array.isArray(storiesRaw?.items) ? storiesRaw.items : [];
	const topStories = stories
		.filter((x) => !['rejected', 'archived', 'produced'].includes(x?.status ?? x?.story?.status))
		.map((x) => (x?.story ? {...x.story, score: x.score} : x))
		.sort((a, b) => (storyScore(b) ?? -1) - (storyScore(a) ?? -1))
		.slice(0, 6);
	if (error) return <Empty>{error}</Empty>;
	const eps = s?.episodes ?? [];
	const recent = [...(jobs?.recent ?? [])].reverse().slice(0, 8);
	return (
		<>
			<PageHead kicker="Studio" title="Case board" sub="Every episode by production stage, what to do next, and the channel's evidence base." />
			<div className="home-stats" style={{marginTop: 18}}>
				<Stat label="Episodes" value={eps.length} href="#/library" />
				<Stat label="Published" value={eps.filter((e) => e.stage === 'published').length} href="#/performance" />
				<Stat label="Story candidates" value={s?.stories.total ?? '—'} href="#/radar" />
				<Stat label="Approved stories" value={s?.stories.approved ?? '—'} href="#/radar" />
				<Stat label="Videos tracked" value={s?.analytics.videos ?? '—'} href="#/performance" />
				<Stat label="Running experiments" value={s?.experiments.running ?? '—'} href="#/experiments" />
			</div>
			<Card kicker="Production" title="Board" className="home-boardcard">
				{!s ? (
					<Empty>Loading…</Empty>
				) : !eps.length ? (
					<Empty>No episodes yet — approve a story on the Radar or create one under New.</Empty>
				) : (
					<div className="home-board">
						{STAGES.map((st) => {
							const col = eps.filter((e) => e.stage === st);
							return (
								<div key={st} className="home-col">
									<div className="home-col-head">
										<span>{STAGE_LABEL[st]}</span>
										<span className="mono">{col.length}</span>
									</div>
									{col.map((e) => (
										<button key={e.id} className="home-ep" onClick={() => go(`#/episode/${e.id}`)}>
											<span className="home-ep-title">{e.title}</span>
											<span className="mono muted home-ep-id">{e.id}</span>
											<span className="row home-ep-meta">
												{e.qc == null ? null : <Badge tone={e.qc ? 'ok' : 'fail'}>{e.qc ? 'QC pass' : 'QC fail'}</Badge>}
												{e.retentionScore != null ? <span className="mono home-ret">ret {e.retentionScore}</span> : null}
											</span>
										</button>
									))}
								</div>
							);
						})}
					</div>
				)}
			</Card>
			<div className="grid home-lower" style={{marginTop: 16}}>
				<Card kicker="Queue" title="Next actions">
					{eps.length ? (
						<ol className="home-next">
							{eps
								.filter((e) => e.stage !== 'published')
								.concat(eps.filter((e) => e.stage === 'published'))
								.map((e) => (
									<li key={e.id}>
										<button className="k-link" onClick={() => go(`#/episode/${e.id}`)}>
											{e.title}
										</button>
										<span className="home-next-stage">{STAGE_LABEL[e.stage] ?? e.stage}</span>
										<div className="home-next-do">{e.next}</div>
										{e.retentionScore != null ? <ScoreBar value={e.retentionScore} label="Retention" compact /> : null}
									</li>
								))}
						</ol>
					) : (
						<Empty>Nothing queued.</Empty>
					)}
				</Card>
				<Card kicker="Radar" title="Top story candidates" actions={<button className="btn" onClick={() => go('#/radar')}>Open Radar</button>}>
					{storiesErr ? (
						<Empty>Story Radar is not available yet.</Empty>
					) : !topStories.length ? (
						<Empty>No open story candidates.</Empty>
					) : (
						<ul className="home-stories">
							{topStories.map((x) => (
								<li key={x.id}>
									<button className="k-link" onClick={() => go(`#/radar/${x.id}`)}>
										{x.title}
									</button>
									<span className="row">
										{x.category ? <span className="home-cat">{x.category}</span> : null}
										{x.status ? <Badge tone={x.status === 'approved' ? 'ok' : x.status === 'shortlisted' ? 'gold' : 'muted'}>{x.status}</Badge> : null}
										{storyScore(x) != null ? <span className="mono home-ret">{Math.round(storyScore(x)!)}</span> : null}
									</span>
								</li>
							))}
						</ul>
					)}
				</Card>
				<Card kicker="Jobs" title="Recent jobs">
					{recent.length ? (
						<table className="t home-jobs">
							<tbody>
								{recent.map((j) => (
									<tr key={j.id}>
										<td className="mono">{j.type}</td>
										<td className="mono muted">{j.episodeId ?? '—'}</td>
										<td>
											<Badge tone={j.status === 'done' ? 'ok' : j.status === 'error' ? 'fail' : 'gold'}>{j.status}</Badge>
										</td>
										<td className="mono muted">{j.startedAt ? fmtDate(j.startedAt) : ''}</td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<Empty>No jobs since the dashboard started.</Empty>
					)}
				</Card>
				<Card kicker="Go to" title="Quick links">
					<div className="home-links">
						{[
							['#/radar', 'Story Radar', 'find and score stories'],
							['#/new', 'New episode', 'start from scratch'],
							['#/library', 'Library', 'all episodes'],
							['#/performance', 'Performance', 'import analytics'],
							['#/insights', 'Insights', 'what the data says'],
							['#/experiments', 'Experiments', 'test one variable'],
							['#/settings', 'Settings', 'pacing, AI, keys'],
						].map(([h, l, d]) => (
							<button key={h} className="home-link" onClick={() => go(h)}>
								<span>{l}</span>
								<span className="muted">{d}</span>
							</button>
						))}
					</div>
				</Card>
			</div>
		</>
	);
};
