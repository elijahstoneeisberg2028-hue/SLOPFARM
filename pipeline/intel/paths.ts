/**
 * File locations of the retention engine.
 *
 *  - `workspace/` holds the channel's own data (stories, analytics, experiments,
 *    settings). It is kept under version control — see workspace/README.md.
 *  - `episodes/<id>/lab/` holds per-episode Story Lab artefacts (hooks, script
 *    versions, reports, shot plan, packaging, briefs, publish kit).
 */
import path from 'node:path';
import {EPISODES, ROOT} from '../paths';
import {PipelineError} from '../log';

export const WORKSPACE = path.join(ROOT, 'workspace');

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Guard ids used as file names against path traversal ("../x", "a/b"). */
export const assertSafeId = (id: string, what = 'id'): string => {
	if (!SAFE_ID.test(id) || id.includes('..')) throw new PipelineError(`Invalid ${what} "${id}" — use letters, digits, ".", "_" and "-" only.`);
	return id;
};

/** File-name-safe form of an external id (YouTube ids may contain "-" and "_"; anything else becomes "_"). */
export const safeFileName = (id: string): string => id.replace(/[^A-Za-z0-9_-]/g, '_') || '_';

const ws = (...p: string[]) => path.join(WORKSPACE, ...p);

/** Channel-level data under workspace/. */
export const workspacePaths = {
	root: WORKSPACE,
	config: ws('config'),
	settings: ws('config', 'settings.json'),
	scoring: ws('config', 'scoring.json'),
	/** Google OAuth "Desktop app" client JSON (git-ignored; see docs/YOUTUBE.md). */
	googleClient: ws('config', 'google-client.json'),
	/** YouTube OAuth tokens (git-ignored; never printed). */
	youtubeToken: ws('config', 'youtube-token.json'),
	/** Last automatic/manual YouTube Analytics sync summary. */
	youtubeSync: ws('analytics', 'youtube-sync.json'),
	stories: ws('stories'),
	story: (id: string) => ws('stories', `${assertSafeId(id, 'story id')}.json`),
	analytics: ws('analytics'),
	videos: ws('analytics', 'videos'),
	video: (videoId: string) => ws('analytics', 'videos', `${safeFileName(videoId)}.json`),
	imports: ws('analytics', 'imports'),
	experiments: ws('experiments'),
	experiment: (id: string) => ws('experiments', `${assertSafeId(id, 'experiment id')}.json`),
	briefs: ws('briefs'),
};

/** Per-episode Story Lab artefacts under episodes/<id>/lab/. */
export const labPaths = (episodeId: string) => {
	const dir = path.join(EPISODES, assertSafeId(episodeId, 'episode id'), 'lab');
	const scriptsDir = path.join(dir, 'scripts');
	return {
		dir,
		hooks: path.join(dir, 'hooks.json'),
		scriptsDir,
		scriptIndex: path.join(scriptsDir, 'index.json'),
		script: (versionId: string) => path.join(scriptsDir, `${assertSafeId(versionId, 'script version id')}.json`),
		retention: path.join(dir, 'retention.json'),
		structure: path.join(dir, 'structure.json'),
		visualPacing: path.join(dir, 'visual-pacing.json'),
		shotPlan: path.join(dir, 'shotplan.json'),
		packaging: path.join(dir, 'packaging.json'),
		coversDir: path.join(dir, 'covers'),
		features: path.join(dir, 'features.json'),
		briefsDir: path.join(dir, 'briefs'),
		publishDir: path.join(dir, 'publish'),
	};
};
export type LabPaths = ReturnType<typeof labPaths>;
