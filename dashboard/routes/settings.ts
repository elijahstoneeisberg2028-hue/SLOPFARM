/**
 * Settings API — namespace /api/settings… (studio and channel settings).
 *
 *   GET /api/settings → StudioSettings + {youtubeKeySet} (whether the named env var is set; never its value)
 *   PUT /api/settings  (partial StudioSettings; nested ai/discovery merge; defaultFormat "" clears it) → same shape
 */
import type {Express} from 'express';
import type {StudioSettings} from '../../intel/schema';
import {PipelineError} from '../../pipeline/log';
import {workspacePaths} from '../../pipeline/intel/paths';
import {loadSettings, saveSettings, writeModel} from '../../pipeline/intel/store';
import {StudioSettings as StudioSettingsSchema} from '../../intel/schema';
import type {RouteContext} from '../context';

const KEYS = ['pacingProfile', 'defaultFormat', 'ai', 'discovery', 'youtube'] as const;
const IGNORED = ['version', 'updatedAt', 'youtubeKeySet'];

const view = (s: StudioSettings) => ({...s, youtubeKeySet: !!process.env[s.discovery.youtubeApiKeyEnv]});

/** Register this feature's API routes and job types. */
export function register(app: Express, ctx: RouteContext): void {
	app.get('/api/settings', ctx.handler(() => view(loadSettings())));
	app.put(
		'/api/settings',
		ctx.handler((req) => {
			const b = req.body;
			if (!b || typeof b !== 'object' || Array.isArray(b)) throw new PipelineError('Settings must be an object.');
			const unknown = Object.keys(b).filter((k) => !(KEYS as readonly string[]).includes(k) && !IGNORED.includes(k));
			if (unknown.length) throw new PipelineError(`Unknown setting(s): ${unknown.join(', ')}`);
			const patch: Record<string, unknown> = {};
			for (const k of KEYS) if (k in b && b[k] !== '' && b[k] != null) patch[k] = b[k];
			if (b.discovery && typeof b.discovery === 'object' && b.discovery.secUserAgent === '') {
				patch.discovery = {...b.discovery, secUserAgent: undefined};
			}
			let saved = saveSettings(patch as Partial<StudioSettings>);
			if ('defaultFormat' in b && !b.defaultFormat && saved.defaultFormat) {
				const {defaultFormat: _drop, ...rest} = saved;
				saved = writeModel(workspacePaths.settings, StudioSettingsSchema, rest);
			}
			return view(saved);
		}),
	);
}
