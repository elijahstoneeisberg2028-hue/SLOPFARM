/**
 * Shots — per-episode tab: pacing profile, visual-pacing metrics, a timeline of
 * scenes / meaningful changes / static spans / planned shots, the shot list by
 * scene, scene suggestions (copy params, never auto-applied), findings, and the
 * rendered-video analysis (stage-difference curve).
 */
import React, {useEffect, useMemo, useState} from 'react';
import type {PacingProfile, Shot, ShotPlan, VisualPacingReport} from '../../../intel/schema';
import {api, Badge, Card, Empty, FindingList, JobPanel, KV, Sparkline, TimelineStrip, fmtNum, fmtS, fmtSec, useApi, useJob, useToast, type EpisodeTabProps} from '../lib';

interface SceneRow {
	sceneId: string;
	visualType: string;
	role: string;
	start: number;
	end: number;
	narrationStart: number;
	narrationEnd: number;
	text: string;
}
interface ShotsPayload {
	plan: ShotPlan | null;
	profiles: PacingProfile[];
	profile: string;
	duration: number;
	basis: 'narration' | 'estimate';
	scenes: SceneRow[];
}
interface Curve {
	sampleFps: number;
	duration: number;
	stage: number[];
	full: number[];
}
interface PacingPayload {
	report: VisualPacingReport | null;
	render: Curve | null;
}

const MEANINGFUL = 0.25;
// Crimson is reserved for static spans (problems); roles use gold / cream / muted.
const ROLE_TONE: Record<string, string> = {hook: 'gold', turn: 'gold', payoff: 'gold', endcard: 'muted'};

const Metric: React.FC<{label: string; value: React.ReactNode; warn?: boolean; hint?: string}> = ({label, value, warn, hint}) => (
	<div className={`shots-metric${warn ? ' warn' : ''}`} title={hint}>
		<div className="shots-metric-label">{label}</div>
		<div className="shots-metric-value">{value}</div>
	</div>
);

export const ShotsTab: React.FC<EpisodeTabProps> = ({d}) => {
	const id: string = d.id ?? d.episode?.id;
	const shots = useApi<ShotsPayload>(id ? `/api/episodes/${id}/shots` : null, [id]);
	const pacing = useApi<PacingPayload>(id ? `/api/episodes/${id}/pacing` : null, [id]);
	const toast = useToast();
	const [profile, setProfile] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [curve, setCurve] = useState<Curve | null>(null);
	const {job, follow} = useJob(() => pacing.reload());

	useEffect(() => {
		if (!profile && shots.data) setProfile(shots.data.plan?.profile ?? shots.data.profile);
	}, [shots.data, profile]);
	useEffect(() => {
		if (pacing.data?.render) setCurve(pacing.data.render);
	}, [pacing.data]);
	// After a finished render job, fetch its stored result (the curve).
	useEffect(() => {
		if (job.status === 'done' && job.id) api('GET', `/api/jobs/${job.id}`).then((j) => j?.result?.curve && setCurve(j.result.curve)).catch(() => undefined);
	}, [job.status, job.id]);

	const data = shots.data;
	const plan = data?.plan ?? null;
	const report = pacing.data?.report ?? null;
	const sceneById = useMemo(() => new Map((data?.scenes ?? []).map((s) => [s.sceneId, s])), [data]);
	const absT = (sh: Pick<Shot, 'sceneId' | 'start'>) => (sceneById.get(sh.sceneId)?.narrationStart ?? 0) + sh.start;

	const runPlan = async () => {
		setBusy(true);
		try {
			await api('POST', `/api/episodes/${id}/shots/plan`, {profile});
			await api('POST', `/api/episodes/${id}/pacing/analyze`, {profile});
			shots.reload();
			pacing.reload();
			toast({msg: `Shot plan and pacing updated (${profile}).`});
		} catch (e) {
			toast({msg: (e as Error).message, err: true, details: (e as any).details});
		} finally {
			setBusy(false);
		}
	};
	const runRender = async () => {
		try {
			const r = await api<{jobId: string}>('POST', `/api/episodes/${id}/pacing/analyze`, {render: true, profile});
			follow(r.jobId);
		} catch (e) {
			toast({msg: (e as Error).message, err: true, details: (e as any).details});
		}
	};
	const copyParams = async (params: unknown) => {
		const text = JSON.stringify(params, null, 2);
		try {
			await navigator.clipboard.writeText(text);
			toast({msg: 'Params copied — paste into the scene visual after checking them.'});
		} catch {
			toast({msg: 'Clipboard unavailable', err: true, details: [text]});
		}
	};

	if (!id) return <Empty>No episode selected.</Empty>;
	if (shots.error) return <Empty>{shots.error}</Empty>;
	if (!data) return <Empty>Loading…</Empty>;

	const duration = report?.duration ?? data.duration;
	const activeProfile = data.profiles.find((p) => p.id === profile) ?? data.profiles.find((p) => p.id === data.profile);
	const m = report?.metrics;
	const segments = data.scenes.map((s, i) => ({start: s.start, end: data.scenes[i + 1]?.start ?? s.end, label: s.sceneId, tone: ROLE_TONE[s.role] ?? 'cream'}));
	const changeMarkers = (report?.events ?? []).filter((e) => e.kind !== 'caption-page' && e.magnitude >= MEANINGFUL).map((e) => ({t: e.t, label: `${e.source} · ${e.kind}${e.label ? ` · ${e.label}` : ''}`, tone: e.source === 'render' ? 'cream' : 'muted'}));
	const shotMarkers = (plan?.shots ?? []).map((sh) => ({t: absT(sh), label: `shot · ${sh.technique} · ${sh.trigger ?? sh.change}`, tone: 'gold'}));
	const spans = (report?.staticSpans ?? []).map((s) => ({start: s.start, end: s.end, tone: 'crimson', label: `static ${s.seconds.toFixed(1)} s`}));
	const byScene = new Map<string, Shot[]>();
	for (const sh of plan?.shots ?? []) byScene.set(sh.sceneId, [...(byScene.get(sh.sceneId) ?? []), sh]);

	return (
		<div className="grid shots">
			<Card
				kicker="Visual pacing"
				title="Pacing profile"
				actions={
					<div className="row">
						<button className="btn primary" disabled={busy || !profile} onClick={runPlan}>
							{busy ? 'Planning…' : plan ? 'Re-plan shots' : 'Plan shots'}
						</button>
						<button className="btn" disabled={job.status === 'running'} onClick={runRender} title="Frame-difference analysis of the rendered master (or preview)">
							Analyze rendered video
						</button>
					</div>
				}
			>
				<div className="shots-profiles">
					{data.profiles.map((p) => (
						<button key={p.id} className={`shots-profile${p.id === profile ? ' active' : ''}`} onClick={() => setProfile(p.id)}>
							<span className="shots-profile-name">{p.label}</span>
							<span className="shots-profile-cad mono">
								{p.changeInterval.min}–{p.changeInterval.max} s · static ≤ {p.maxStaticSeconds} s
							</span>
							<span className="shots-profile-desc">{p.description}</span>
						</button>
					))}
				</div>
				{activeProfile ? (
					<div className="shots-note muted">
						Episode default <b>{data.profile}</b> · timings from {data.basis === 'narration' ? 'the generated narration' : 'a words-per-second estimate'} · punch-ins {activeProfile.camera.punchIns ? `on (intensity ${activeProfile.camera.intensity})` : 'off'}
					</div>
				) : null}
			</Card>

			{report && m ? (
				<div className="shots-metrics">
					<Metric label="Changes / 10 s" value={fmtNum(m.meaningfulChangesPer10s, 2)} hint="Meaningful visual changes (merged within 0.5 s)" />
					<Metric label="Longest static" value={fmtSec(m.longestStaticSeconds)} warn={!!activeProfile && m.longestStaticSeconds > activeProfile.maxStaticSeconds} />
					<Metric label="Avg scene" value={fmtSec(m.avgSceneSeconds)} />
					<Metric label="Visual types" value={m.distinctVisualTypes} />
					<Metric label="Max repeat" value={m.maxAdjacentRepeat} warn={!!activeProfile && m.maxAdjacentRepeat > activeProfile.maxRepeatVisual} />
					<Metric label="Transitions" value={m.transitions} />
					<Metric label="Text-heavy" value={m.textHeavyScenes} warn={m.textHeavyScenes > 0} />
					<Metric label="Basis" value={<span className="shots-basis">{report.basis}</span>} hint={`Profile ${report.profile} · ${new Date(report.generatedAt).toLocaleString()}`} />
				</div>
			) : (
				<Empty>No visual-pacing report yet — plan shots to measure the planned timeline.</Empty>
			)}

			<Card kicker="Timeline" title="Scenes · changes · static spans · shots">
				<TimelineStrip duration={duration} segments={segments} spans={spans} markers={[...changeMarkers, ...shotMarkers]} height={74} />
				<div className="shots-legend">
					<span><i className="shots-key gold" /> planned shot</span>
					<span><i className="shots-key muted" /> planned change</span>
					<span><i className="shots-key cream" /> measured change</span>
					<span><i className="shots-key crimson" /> static span</span>
				</div>
			</Card>

			<div className="grid cols-2">
				<Card kicker={plan ? `${plan.shots.length} shots · ${plan.profile}` : 'Shot plan'} title="Shots by scene">
					{plan ? (
						<>
							<KV
								items={[
									['Techniques', plan.variety.distinctTechniques],
									['Max repeat', plan.variety.maxRepeat],
									['Avg shot', fmtSec(plan.variety.avgShotSeconds, 2)],
									['Changes / 10 s', fmtNum(plan.variety.changesPer10s, 2)],
								]}
							/>
							<div className="shots-scenes">
								{data.scenes
									.filter((s) => byScene.has(s.sceneId))
									.map((s) => (
										<div key={s.sceneId} className="shots-scene">
											<div className="shots-scene-head">
												<span className="shots-scene-id">{s.sceneId}</span>
												<span className="shots-scene-meta mono">
													{fmtS(s.start)} · {s.visualType} · {s.role}
												</span>
											</div>
											<div className="shots-scene-text">{s.text}</div>
											{byScene.get(s.sceneId)!.map((sh) => (
												<div key={sh.id} className={`shots-shot${sh.priority === 'optional' ? ' optional' : ''}`}>
													<span className="shots-time mono">{fmtS(absT(sh))}</span>
													<span className={`shots-tech change-${sh.change}`}>{sh.technique}</span>
													<span className="shots-body">
														<span className="shots-desc">
															{sh.trigger ? <b className="shots-trigger">“{sh.trigger}”</b> : null} {sh.description}
														</span>
														<span className="shots-why">{sh.rationale}</span>
														{sh.claims.length ? <span className="shots-claims mono">{sh.claims.join(' ')}</span> : null}
													</span>
												</div>
											))}
										</div>
									))}
							</div>
						</>
					) : (
						<Empty>No shot plan yet. Choose a profile and plan shots.</Empty>
					)}
				</Card>

				<div className="grid">
					<Card kicker="Never applied automatically" title="Scene suggestions">
						{plan?.sceneSuggestions.length ? (
							<div className="shots-sugs">
								{plan.sceneSuggestions.map((s) => (
									<div key={s.sceneId} className="shots-sug">
										<div className="shots-sug-head">
											<span className="shots-scene-id">{s.sceneId}</span>
											<span className="mono">
												{s.current} → <b className="shots-gold">{s.suggested}</b>
											</span>
											{s.params ? (
												<button className="btn shots-copy" onClick={() => copyParams(s.params)}>
													Copy params
												</button>
											) : (
												<Badge tone="muted">no params</Badge>
											)}
										</div>
										<div className="shots-sug-reason">{s.reason}</div>
										{s.params ? <pre className="shots-params mono">{JSON.stringify(s.params, null, 1)}</pre> : null}
									</div>
								))}
							</div>
						) : (
							<Empty>{plan ? 'The current visuals fit the narration.' : 'Plan shots to see suggestions.'}</Empty>
						)}
					</Card>

					<Card kicker="Rendered video" title="Stage difference">
						{curve ? (
							<div className="shots-curve">
								<Sparkline values={curve.stage} width={440} height={70} tone="gold" />
								<div className="muted mono shots-note">
									{curve.stage.length} samples @ {curve.sampleFps} fps · {fmtSec(curve.duration)} · captions and branding masked
								</div>
							</div>
						) : (
							<Empty>Run “Analyze rendered video” to measure the master frame by frame.</Empty>
						)}
						<JobPanel job={job} />
					</Card>
				</div>
			</div>

			<Card kicker={report ? `${report.findings.length} findings · basis ${report.basis}` : 'Findings'} title="Visual pacing findings">
				<FindingList findings={[...(report?.findings ?? []), ...(plan?.findings ?? [])]} groupBy="severity" empty="No visual-pacing findings." />
			</Card>
		</div>
	);
};
