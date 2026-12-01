/** Render step: full-quality or preview video, loudness mastering and the render report. */
import fs from 'node:fs';
import path from 'node:path';
import type {Episode} from '../src/schema/episode';
import {computeTimeline} from '../src/lib/timeline';
import {buildCaptionPages} from '../src/lib/captions';
import {episodePaths, ensureDir, writeJson} from './paths';
import {renderStillImage, renderVideo} from './remotion';
import {loadEpisodeData} from './data';
import {loadManifest, manifestIsCurrent} from './narrate';
import {PipelineError, log} from './log';
import {normalizeLoudness, probe} from './media';

export interface RenderProgress {
	progress: number;
	renderedFrames: number;
	encodedFrames: number;
	stage: string;
	etaSeconds: number | null;
	totalFrames: number;
}

export interface RenderResult {
	output: string;
	seconds: number;
	browserWarnings: string[];
	loudness?: Awaited<ReturnType<typeof normalizeLoudness>>;
}

export const episodeProps = (ep: Episode) => {
	const manifest = loadManifest(ep.id);
	return {episode: ep, manifest, data: loadEpisodeData(ep)};
};

export const renderEpisode = async (ep: Episode, opts: {preview?: boolean; onProgress?: (p: RenderProgress) => void} = {}): Promise<RenderResult> => {
	const p = episodePaths(ep.id);
	const props = episodeProps(ep);
	const fresh = manifestIsCurrent(ep, props.manifest);
	if (!fresh.current) throw new PipelineError(`Narration is missing or out of date for: ${fresh.stale.join(', ')}. Run "narrate" first.`);
	const timeline = computeTimeline(ep, props.manifest);
	const browserWarnings: string[] = [];
	ensureDir(p.render);
	const started = Date.now();
	const raw = opts.preview ? p.preview : path.join(p.render, `${ep.id}.raw.mp4`);
	log.info(`Rendering ${opts.preview ? 'preview (540×960)' : 'master (1080×1920)'} · ${timeline.totalFrames} frames · ${(timeline.totalFrames / timeline.fps).toFixed(1)} s`);
	let lastPct = -1;
	const res = await renderVideo({
		composition: 'Episode',
		inputProps: props as unknown as Record<string, unknown>,
		output: raw,
		scale: opts.preview ? 0.5 : 1,
		crf: opts.preview ? 26 : 18,
		onProgress: (pr) => {
			opts.onProgress?.({...pr, totalFrames: timeline.totalFrames});
			const pct = Math.floor(pr.progress * 20);
			if (pct !== lastPct) {
				lastPct = pct;
				log.info(`  render ${String(Math.round(pr.progress * 100)).padStart(3)}% · ${pr.renderedFrames}/${timeline.totalFrames} frames${pr.etaSeconds ? ` · ETA ${Math.round(pr.etaSeconds)} s` : ''}`);
			}
		},
		onBrowserLog: (type, text) => {
			if (text.includes('[QC:') && !browserWarnings.includes(text)) browserWarnings.push(text);
			else if (type === 'error' && !browserWarnings.includes(text)) browserWarnings.push(`[browser error] ${text}`);
		},
	});
	let output = raw;
	let loudness: RenderResult['loudness'];
	if (!opts.preview) {
		log.info(`Mastering loudness to ${ep.audio.targetLufs} LUFS…`);
		loudness = await normalizeLoudness(raw, p.video, ep.audio.targetLufs);
		fs.rmSync(raw, {force: true});
		output = p.video;
		log.ok(`Loudness ${loudness.before.integrated} → ${loudness.after.integrated} LUFS (true peak ${loudness.after.truePeak} dBTP)`);
	}
	const seconds = (Date.now() - started) / 1000;
	const pr = probe(output);
	const pages = buildCaptionPages(ep, timeline, props.manifest);
	writeJson(opts.preview ? path.join(p.render, 'preview-report.json') : p.renderReport, {
		episodeId: ep.id,
		renderedAt: new Date().toISOString(),
		kind: opts.preview ? 'preview' : 'master',
		output: path.basename(output),
		renderSeconds: Math.round(seconds),
		bundleRenderSeconds: Math.round(res.seconds),
		frames: timeline.totalFrames,
		fps: timeline.fps,
		durationSeconds: Number(pr.format.duration),
		sizeMB: Number((Number(pr.format.size) / 1e6).toFixed(2)),
		captionPages: pages.length,
		scenes: timeline.scenes.map((s) => ({id: s.id, start: +(s.from / timeline.fps).toFixed(2), duration: +(s.durationInFrames / timeline.fps).toFixed(2), narration: +(s.narrationFrames / timeline.fps).toFixed(2), transition: s.transitionOut.type})),
		browserWarnings,
		loudness: loudness ?? null,
	});
	log.ok(`Rendered ${path.relative(p.dir, output)} in ${seconds.toFixed(0)} s (${(Number(pr.format.size) / 1e6).toFixed(1)} MB)`);
	if (browserWarnings.length) for (const w of browserWarnings) log.warn(w);
	return {output, seconds, browserWarnings, loudness};
};

/** Render a single frame of the episode (dashboard preview / inspection). */
export const renderEpisodeFrame = async (ep: Episode, frame: number, out: string, scale = 0.5) => {
	const props = episodeProps(ep);
	await renderStillImage({composition: 'Episode', inputProps: {...props, mute: true} as unknown as Record<string, unknown>, output: out, frame, scale});
	return out;
};

export const renderThumbnails = async (ep: Episode) => {
	const p = episodePaths(ep.id);
	const data = loadEpisodeData(ep);
	const warnings: string[] = [];
	const onBrowserLog = (_t: string, text: string) => {
		if (text.includes('[QC:')) warnings.push(text);
	};
	const vertical = path.join(p.thumbnail, 'thumbnail.jpg');
	const wide = path.join(p.thumbnail, 'thumbnail-wide.jpg');
	await renderStillImage({composition: 'Thumbnail', inputProps: {episode: ep, data, variant: 'vertical'}, output: vertical, onBrowserLog});
	await renderStillImage({composition: 'ThumbnailWide', inputProps: {episode: ep, data, variant: 'wide'}, output: wide, onBrowserLog});
	log.ok(`Thumbnails → thumbnail/thumbnail.jpg (1080×1920), thumbnail/thumbnail-wide.jpg (1280×720)`);
	return {vertical, wide, warnings};
};
