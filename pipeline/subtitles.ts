/** Subtitle step: caption pages (JSON) plus SRT and WebVTT exports. */
import fs from 'node:fs';
import path from 'node:path';
import type {Episode} from '../src/schema/episode';
import type {CaptionPage, NarrationManifest} from '../src/lib/types';
import {buildCaptionPages, toSrt, toVtt} from '../src/lib/captions';
import {computeTimeline} from '../src/lib/timeline';
import {ensureDir, episodePaths, writeJson} from './paths';
import {log} from './log';

export const buildSubtitles = (ep: Episode, manifest: NarrationManifest): CaptionPage[] => {
	const p = episodePaths(ep.id);
	const timeline = computeTimeline(ep, manifest);
	const pages = buildCaptionPages(ep, timeline, manifest);
	ensureDir(p.subtitles);
	writeJson(path.join(p.subtitles, 'captions.json'), {episodeId: ep.id, fps: timeline.fps, totalSeconds: timeline.totalFrames / timeline.fps, pages});
	fs.writeFileSync(path.join(p.subtitles, `${ep.id}.srt`), toSrt(pages));
	fs.writeFileSync(path.join(p.subtitles, `${ep.id}.vtt`), toVtt(pages));
	log.ok(`Subtitles: ${pages.length} caption pages → subtitles/${ep.id}.srt, .vtt, captions.json`);
	return pages;
};
