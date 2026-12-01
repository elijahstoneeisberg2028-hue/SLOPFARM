/**
 * Remotion integration: cached bundling, per-episode asset staging and the
 * actual video/still rendering with progress and browser-log capture.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition, type RenderMediaOnProgress} from '@remotion/renderer';
import {CACHE, EPISODES, PUBLIC, ROOT, ensureDir, episodePaths} from './paths';
import {findBrowser} from './browser';
import {log} from './log';

const hashTree = (dir: string, h: crypto.Hash, withContent: boolean) => {
	if (!fs.existsSync(dir)) return;
	for (const e of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) hashTree(p, h, withContent);
		else {
			const st = fs.statSync(p);
			h.update(`${path.relative(ROOT, p)}:${st.size}:${withContent ? '' : st.mtimeMs}`);
			if (withContent) h.update(fs.readFileSync(p));
		}
	}
};

let bundlePromise: Promise<string> | null = null;

/** Bundle the Remotion project once per source revision. */
export const getBundle = (force = false): Promise<string> => {
	if (bundlePromise && !force) return bundlePromise;
	bundlePromise = (async () => {
		const h = crypto.createHash('sha1');
		hashTree(path.join(ROOT, 'src'), h, true);
		hashTree(PUBLIC, h, false);
		h.update(fs.readFileSync(path.join(ROOT, 'package.json')));
		const key = h.digest('hex').slice(0, 12);
		const out = path.join(CACHE, 'bundles', key);
		if (!force && fs.existsSync(path.join(out, 'index.html'))) return out;
		log.info(`Bundling compositions (${key})…`);
		const t0 = Date.now();
		const loc = await bundle({
			entryPoint: path.join(ROOT, 'src', 'index.ts'),
			outDir: out,
			publicDir: PUBLIC,
			enableCaching: true,
		});
		log.ok(`Bundle ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
		// Drop older bundles to save disk.
		for (const d of fs.readdirSync(path.join(CACHE, 'bundles'))) if (d !== key) fs.rmSync(path.join(CACHE, 'bundles', d), {recursive: true, force: true});
		return loc;
	})();
	bundlePromise.catch(() => {
		bundlePromise = null;
	});
	return bundlePromise;
};

const copyTree = (src: string, dst: string, filter?: (rel: string) => boolean, base = src) => {
	if (!fs.existsSync(src)) return;
	for (const e of fs.readdirSync(src, {withFileTypes: true})) {
		const s = path.join(src, e.name);
		const d = path.join(dst, e.name);
		const r = path.relative(base, s);
		if (filter && !filter(r)) continue;
		if (e.isDirectory()) copyTree(s, d, filter, base);
		else {
			ensureDir(path.dirname(d));
			if (!fs.existsSync(d) || fs.statSync(d).size !== fs.statSync(s).size || fs.statSync(d).mtimeMs < fs.statSync(s).mtimeMs) fs.copyFileSync(s, d);
		}
	}
};

/** Copy the files an episode needs (narration audio, custom assets) into the bundle's public folder. */
export const stageEpisode = (bundleDir: string, id: string) => {
	const p = episodePaths(id);
	const dst = path.join(bundleDir, 'public', 'episodes', id);
	copyTree(path.join(p.audio, 'narration'), path.join(dst, 'audio', 'narration'));
	copyTree(p.assets, path.join(dst, 'assets'));
	copyTree(path.join(p.dir, 'audio', 'import'), path.join(dst, 'audio', 'import'));
	return dst;
};

const browserOpts = () => {
	const b = findBrowser();
	return b ? {browserExecutable: b, chromeMode: 'headless-shell' as const} : {};
};

export interface RenderOptions {
	composition: 'Episode' | 'Library';
	inputProps: Record<string, unknown>;
	output: string;
	scale?: number;
	crf?: number;
	frameRange?: [number, number];
	concurrency?: number;
	muted?: boolean;
	onProgress?: (p: {progress: number; renderedFrames: number; encodedFrames: number; stage: string; etaSeconds: number | null}) => void;
	onBrowserLog?: (type: string, text: string) => void;
}

export const renderVideo = async (o: RenderOptions) => {
	const serveUrl = await getBundle();
	const id = (o.inputProps.episode as {id: string}).id;
	if (o.composition === 'Episode') stageEpisode(serveUrl, id);
	const composition = await selectComposition({serveUrl, id: o.composition, inputProps: o.inputProps, logLevel: 'error', ...browserOpts()});
	ensureDir(path.dirname(o.output));
	const started = Date.now();
	const onProgress: RenderMediaOnProgress = (p) => {
		const elapsed = (Date.now() - started) / 1000;
		const eta = p.progress > 0.02 ? (elapsed / p.progress) * (1 - p.progress) : null;
		o.onProgress?.({progress: p.progress, renderedFrames: p.renderedFrames, encodedFrames: p.encodedFrames, stage: p.stitchStage, etaSeconds: eta});
	};
	await renderMedia({
		serveUrl,
		composition,
		codec: 'h264',
		outputLocation: o.output,
		inputProps: o.inputProps,
		imageFormat: 'jpeg',
		jpegQuality: 92,
		crf: o.crf ?? 18,
		pixelFormat: 'yuv420p',
		colorSpace: 'bt709',
		x264Preset: 'medium',
		audioCodec: 'aac',
		audioBitrate: '192k',
		scale: o.scale ?? 1,
		muted: o.muted ?? false,
		enforceAudioTrack: !o.muted,
		frameRange: o.frameRange ?? null,
		concurrency: o.concurrency ?? Math.max(1, Math.min(8, os.cpus().length)),
		onProgress,
		onBrowserLog: (l) => o.onBrowserLog?.(l.type, l.text),
		overwrite: true,
		logLevel: 'error',
		chromiumOptions: {gl: 'swangle'},
		...browserOpts(),
	});
	return {composition, seconds: (Date.now() - started) / 1000};
};

export const renderStillImage = async (o: {composition: string; inputProps: Record<string, unknown>; output: string; frame?: number; scale?: number; onBrowserLog?: (type: string, text: string) => void}) => {
	const serveUrl = await getBundle();
	const id = (o.inputProps.episode as {id: string}).id;
	if (fs.existsSync(path.join(EPISODES, id))) stageEpisode(serveUrl, id);
	const composition = await selectComposition({serveUrl, id: o.composition, inputProps: o.inputProps, logLevel: 'error', ...browserOpts()});
	ensureDir(path.dirname(o.output));
	await renderStill({
		serveUrl,
		composition,
		output: o.output,
		inputProps: o.inputProps,
		frame: o.frame ?? 0,
		imageFormat: o.output.endsWith('.png') ? 'png' : 'jpeg',
		jpegQuality: 92,
		scale: o.scale ?? 1,
		overwrite: true,
		logLevel: 'error',
		onBrowserLog: (l) => o.onBrowserLog?.(l.type, l.text),
		...browserOpts(),
	});
	return composition;
};
