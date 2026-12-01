/**
 * Settings — studio-wide defaults: pacing profile, default duration format, AI provider/model/effort
 * (with the live provider status), SEC EDGAR user agent and the YouTube Data API key's env-var name.
 * Secrets are never stored or shown: only the name of the environment variable and whether it is set.
 * The YouTube card (channel connection) lives in ./YouTubePanels.tsx.
 */
import React, {useEffect, useState} from 'react';
import {FORMATS, PACING_PROFILES} from '../../../intel/profiles';
import type {StudioSettings} from '../../../intel/schema';
import {ApiError, Badge, Card, Empty, KV, PageHead, api, fmtDate, go, useApi, useToast} from '../lib';
import {YouTubeCard} from './YouTubePanels';

type SettingsView = StudioSettings & {youtubeKeySet: boolean};
type AiStatus = {provider: 'none' | 'manual' | 'anthropic'; available: boolean; model: string; reason: string};

const PROVIDERS: Array<{id: 'none' | 'manual' | 'anthropic'; label: string; hint: string}> = [
	{id: 'none', label: 'None', hint: 'Deterministic engine only.'},
	{id: 'manual', label: 'Manual', hint: 'Export prompt briefs for any assistant; import its JSON reply.'},
	{id: 'anthropic', label: 'Anthropic API', hint: 'Calls Claude directly; needs ANTHROPIC_API_KEY and @anthropic-ai/sdk.'},
];
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

/** Studio settings page. */
export const SettingsPage: React.FC = () => {
	const s = useApi<SettingsView>('/api/settings');
	const ai = useApi<AiStatus>('/api/ai/status');
	const toast = useToast();
	const [draft, setDraft] = useState<SettingsView | null>(null);
	const [saving, setSaving] = useState(false);
	useEffect(() => {
		if (s.data) setDraft(s.data);
	}, [s.data]);

	if (s.error) return <Empty>{s.error}</Empty>;
	if (!draft) return <Empty>Loading settings…</Empty>;

	const set = (patch: Partial<SettingsView>) => setDraft({...draft, ...patch});
	const dirty = JSON.stringify(draft) !== JSON.stringify(s.data);
	const save = async () => {
		setSaving(true);
		try {
			await api('PUT', '/api/settings', {
				pacingProfile: draft.pacingProfile,
				defaultFormat: draft.defaultFormat ?? '',
				ai: draft.ai,
				discovery: {...draft.discovery, secUserAgent: draft.discovery.secUserAgent ?? ''},
			});
			toast({msg: 'Settings saved'});
			s.reload();
			ai.reload();
		} catch (e) {
			toast({msg: (e as Error).message, err: true, details: e instanceof ApiError ? e.details : []});
		} finally {
			setSaving(false);
		}
	};
	const profile = PACING_PROFILES[draft.pacingProfile];

	return (
		<>
			<PageHead
				kicker="Studio"
				title="Settings"
				sub="Defaults for new episodes and the integrations the studio may use. Keys are read from environment variables and never stored here."
				actions={
					<>
						{dirty ? <Badge tone="warn">unsaved</Badge> : null}
						<button className="btn" disabled={!dirty || saving} onClick={() => setDraft(s.data)}>
							Revert
						</button>
						<button className="btn primary" disabled={!dirty || saving} onClick={save}>
							{saving ? 'Saving…' : 'Save'}
						</button>
					</>
				}
			/>
			<div className="grid cols-2 set-grid">
				<Card kicker="Production" title="Pacing & format">
					<div className="set-label">Default pacing profile</div>
					<div className="set-choices">
						{Object.values(PACING_PROFILES).map((p) => (
							<button key={p.id} className={`set-choice ${draft.pacingProfile === p.id ? 'on' : ''}`} onClick={() => set({pacingProfile: p.id})}>
								<span className="set-choice-name">{p.label}</span>
								<span className="set-choice-hint">{p.description}</span>
							</button>
						))}
					</div>
					<KV
						items={[
							['Visual change', <span className="mono">every {profile.changeInterval.target} s (≤ {profile.maxStaticSeconds} s static)</span>],
							['Speech rate', <span className="mono">{profile.wps.min}–{profile.wps.max} wps</span>],
							['Hook', <span className="mono">≤ {profile.hookMaxSeconds} s</span>],
						]}
					/>
					<label className="set-label" htmlFor="set-format">
						Default duration format
					</label>
					<select id="set-format" className="field" value={draft.defaultFormat ?? ''} onChange={(e) => set({defaultFormat: (e.target.value || undefined) as StudioSettings['defaultFormat']})}>
						<option value="">No default (chosen per story)</option>
						{Object.entries(FORMATS).map(([id, f]) => (
							<option key={id} value={id}>
								{f.label} — {f.description}
							</option>
						))}
					</select>
				</Card>

				<Card
					kicker="Writing assistant"
					title="AI provider"
					actions={ai.data ? <Badge tone={ai.data.available ? 'ok' : 'warn'}>{ai.data.provider} · {ai.data.available ? 'available' : 'unavailable'}</Badge> : null}
				>
					<div className="set-choices">
						{PROVIDERS.map((p) => (
							<button key={p.id} className={`set-choice ${draft.ai.provider === p.id ? 'on' : ''}`} onClick={() => set({ai: {...draft.ai, provider: p.id}})}>
								<span className="set-choice-name">{p.label}</span>
								<span className="set-choice-hint">{p.hint}</span>
							</button>
						))}
					</div>
					<div className="row set-row">
						<label className="set-field">
							<span className="set-label">Model</span>
							<input className="field mono" value={draft.ai.model} onChange={(e) => set({ai: {...draft.ai, model: e.target.value}})} />
						</label>
						<label className="set-field">
							<span className="set-label">Effort</span>
							<select className="field" value={draft.ai.effort} onChange={(e) => set({ai: {...draft.ai, effort: e.target.value as (typeof EFFORTS)[number]}})}>
								{EFFORTS.map((x) => (
									<option key={x}>{x}</option>
								))}
							</select>
						</label>
					</div>
					<p className="muted set-note">{ai.error ? `Status unavailable: ${ai.error}` : (ai.data?.reason ?? 'Checking provider…')}</p>
					<p className="muted set-note">Status reflects the saved settings; environment variable IT_AI_PROVIDER overrides them.</p>
				</Card>

				<Card kicker="Discovery" title="Sources & keys">
					<label className="set-field">
						<span className="set-label">SEC EDGAR user agent</span>
						<input
							className="field mono"
							placeholder="Studio name contact@example.com"
							value={draft.discovery.secUserAgent ?? ''}
							onChange={(e) => set({discovery: {...draft.discovery, secUserAgent: e.target.value || undefined}})}
						/>
					</label>
					<p className="muted set-note">SEC requires a declared User-Agent with contact details; SEC discovery is skipped while this is empty.</p>
					<label className="set-field">
						<span className="set-label">YouTube Data API key — environment variable name</span>
						<input className="field mono" value={draft.discovery.youtubeApiKeyEnv} onChange={(e) => set({discovery: {...draft.discovery, youtubeApiKeyEnv: e.target.value}})} />
					</label>
					<div className="row set-row">
						{s.data?.youtubeKeySet ? <Badge tone="ok">{s.data.discovery.youtubeApiKeyEnv} is set</Badge> : <Badge tone="warn">{s.data?.discovery.youtubeApiKeyEnv} not set</Badge>}
						<span className="muted">Used for public view counts (`it analytics fetch`) and saturation checks. The value is never shown.</span>
					</div>
				</Card>

				<YouTubeCard />

				<Card kicker="Elsewhere" title="Related settings">
					<ul className="set-links">
						<li>
							<button className="k-link" onClick={() => go('#/radar')}>
								Story Radar
							</button>{' '}
							<span className="muted">— opportunity scoring weights live with the story candidates.</span>
						</li>
						<li>
							<button className="k-link" onClick={() => go('#/performance')}>
								Performance
							</button>{' '}
							<span className="muted">— import YouTube Studio exports.</span>
						</li>
						<li>
							<button className="k-link" onClick={() => go('#/insights')}>
								Insights
							</button>{' '}
							<span className="muted">— what the imported data says, with sample sizes.</span>
						</li>
					</ul>
					<p className="muted set-note">Last saved: {s.data?.updatedAt ? fmtDate(s.data.updatedAt) : 'never (defaults)'}</p>
				</Card>
			</div>
		</>
	);
};
