/**
 * Home suite — studioStatus on the real episodes, stage detection on a temporary episode
 * (episodes/zz-test-home-<pid>), settings merge and the Studio/Settings route registrations.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {register as registerHome} from '../../../dashboard/routes/home';
import {register as registerSettings} from '../../../dashboard/routes/settings';
import {register as registerAnalytics} from '../../../dashboard/routes/analytics';
import {EPISODES} from '../../paths';
import {loadSettings, saveSettings} from '../store';
import {STAGES, episodeStage, studioStatus} from '../studio';
import type {Check} from './types';

export const run = async (check: Check): Promise<void> => {
	/* ---------------- real episodes */
	const s = studioStatus();
	const b = s.episodes.find((e) => e.id === 'barings-leeson');
	check('studio: lists the real barings-leeson episode', !!b && b.title.length > 0);
	check('studio: barings-leeson is past QC (packaging or published)', !!b && ['packaging', 'published'].includes(b.stage), b?.stage);
	check('studio: retention score and QC result reported', !!b && typeof b.retentionScore === 'number' && b.qc === true);
	check('studio: every episode has a known stage and a next action', s.episodes.every((e) => (STAGES as readonly string[]).includes(e.stage) && e.next.length > 0));
	check('studio: counts are numbers', [s.stories.total, s.stories.shortlisted, s.stories.approved, s.analytics.videos, s.experiments.running].every((n) => Number.isInteger(n) && n >= 0));

	/* ---------------- stage progression on a temp episode */
	const id = `zz-test-home-${process.pid}`;
	const dir = path.join(EPISODES, id);
	const base = JSON.parse(fs.readFileSync(path.join(EPISODES, 'barings-leeson', 'episode.json'), 'utf8'));
	try {
		fs.mkdirSync(dir, {recursive: true});
		fs.writeFileSync(path.join(dir, 'episode.json'), JSON.stringify({...base, id}, null, 2));
		check('stage: no research → research', episodeStage(id).stage === 'research');
		fs.writeFileSync(path.join(dir, 'research.json'), JSON.stringify({claims: [{id: 'C01', status: 'unverified'}]}));
		check('stage: research without verified claims → research, next says verify', episodeStage(id).stage === 'research' && /Verify/.test(episodeStage(id).next));
		fs.writeFileSync(path.join(dir, 'research.json'), JSON.stringify({claims: [{id: 'C01', status: 'verified'}]}));
		check('stage: verified research → story', episodeStage(id).stage === 'story');
		fs.mkdirSync(path.join(dir, 'lab'), {recursive: true});
		fs.writeFileSync(path.join(dir, 'lab', 'hooks.json'), JSON.stringify({episodeId: id, updatedAt: '2025-01-01T00:00:00Z'}));
		check('stage: hooks → script', episodeStage(id).stage === 'script');
		fs.copyFileSync(path.join(EPISODES, 'barings-leeson', 'lab', 'retention.json'), path.join(dir, 'lab', 'retention.json'));
		const nar = episodeStage(id);
		check('stage: retention report → narration, retention score read', nar.stage === 'narration' && typeof nar.retentionScore === 'number');
		fs.mkdirSync(path.join(dir, 'audio'), {recursive: true});
		fs.writeFileSync(path.join(dir, 'audio', 'narration.json'), '{}');
		fs.mkdirSync(path.join(dir, 'render'), {recursive: true});
		fs.writeFileSync(path.join(dir, 'render', `${id}.mp4`), '');
		fs.writeFileSync(path.join(dir, 'render', 'qc-report.json'), JSON.stringify({passed: false, summary: {fail: 2, warn: 0}}));
		const q = episodeStage(id);
		check('stage: failing QC → qc with "Fix QC failures (2)"', q.stage === 'qc' && q.qc === false && /Fix QC failures \(2\)/.test(q.next));
		fs.writeFileSync(path.join(dir, 'render', 'qc-report.json'), JSON.stringify({passed: true, summary: {fail: 0, warn: 0}}));
		check('stage: passing QC → packaging', episodeStage(id).stage === 'packaging');
		fs.writeFileSync(
			path.join(dir, 'lab', 'packaging.json'),
			JSON.stringify({episodeId: id, updatedAt: '2025-01-01T00:00:00Z', titles: [{id: 't1', text: 'T', strategy: 'label', createdAt: '2025-01-01T00:00:00Z'}], selection: {title: {id: 't1', by: 'test', at: '2025-01-01T00:00:00Z'}}}),
		);
		check('stage: selected title → published pending', episodeStage(id).stage === 'published' && /Publish/.test(episodeStage(id).next));
		check('stage: linked video → done (published)', episodeStage(id, new Set([id])).done.published && /analytics/.test(episodeStage(id, new Set([id])).next));
		check('studio: temp episode appears in studioStatus', studioStatus().episodes.some((e) => e.id === id));
	} finally {
		fs.rmSync(dir, {recursive: true, force: true});
	}

	/* ---------------- settings merge (temp file) */
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'it-home-'));
	try {
		const file = path.join(tmp, 'settings.json');
		check('settings: defaults when absent', loadSettings(file).pacingProfile === 'investigative' && loadSettings(file).discovery.youtubeApiKeyEnv === 'YOUTUBE_API_KEY');
		saveSettings({pacingProfile: 'high-energy'}, file);
		const after = saveSettings({ai: {effort: 'low'} as never}, file);
		check('settings: nested ai merge keeps provider/model, top-level kept', after.ai.effort === 'low' && after.ai.model.length > 0 && after.pacingProfile === 'high-energy');
	} finally {
		fs.rmSync(tmp, {recursive: true, force: true});
	}

	/* ---------------- route registrations */
	const routes: string[] = [];
	const app = new Proxy({}, {get: (_t, method: string) => (p: string) => routes.push(`${method.toUpperCase()} ${p}`)}) as never;
	const ctx = {handler: (fn: unknown) => fn, registerJob: () => undefined, startJob: () => undefined, openPath: () => true} as never;
	registerHome(app, ctx);
	registerSettings(app, ctx);
	registerAnalytics(app, ctx);
	const want = ['GET /api/studio/status', 'GET /api/settings', 'PUT /api/settings', 'GET /api/analytics/videos', 'POST /api/analytics/import', 'GET /api/insights', 'PATCH /api/experiments/:id', 'GET /api/experiments/:id/results', 'GET /api/episodes/:id/features'];
	check('routes: studio, settings and analytics endpoints registered', want.every((w) => routes.includes(w)), want.filter((w) => !routes.includes(w)).join(', '));
};
