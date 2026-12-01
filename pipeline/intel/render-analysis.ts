/**
 * FEATURE: Rendered-video analysis — frame-difference sampling of the master to find visual events and static spans.
 * Owner: shots/visual-pacing workstream. Used by analyzeVisualPacing(id, {render: true}).
 *
 * ffmpeg (spawned without a shell) decodes the video at `sampleFps` scaled to
 * 108×192 grayscale raw frames on stdout. For each consecutive pair we compute
 * the mean absolute difference (0..1) of the whole frame and of the "stage":
 * the frame minus the caption band (source y 1240–1470) and the top brand
 * strip (y < 190), so subtitles and the progress ruler do not count as changes.
 */
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {StaticSpan, VisualEvent} from '../../intel/schema';
import {PipelineError} from '../log';
import {episodePaths, ROOT} from '../paths';
import {assertSafeId} from './paths';

export interface RenderAnalysis {
	/** Analysed video file. */
	file: string;
	/** Seconds. */
	duration: number;
	/** Frames sampled per second. */
	sampleFps: number;
	/** Frame-to-frame change of the whole frame per sample (0..1). */
	full: number[];
	/** Frame-to-frame change of the stage area (excluding captions/branding) per sample (0..1). */
	stage: number[];
	events: VisualEvent[];
	staticSpans: StaticSpan[];
}

/** Analysis raster (source 1080×1920 → 108×192: one cell per 10×10 source pixels). */
export const RASTER = {width: 108, height: 192} as const;
/** Source-pixel rows excluded from the stage: the brand strip and the caption band. */
export const STAGE_EXCLUDE = {brandBottom: 190, captionTop: 1240, captionBottom: 1470} as const;
/**
 * Calibrated on the Barings master (10 fps, stage mask): film grain and camera
 * drift give 0.001–0.002; element reveals, counter rolls and highlights
 * 0.003–0.03; transitions peak at 0.02–0.37. `still` separates "nothing but
 * grain/drift" from any real change; `event` marks a meaningful change.
 */
export const THRESHOLDS = {event: 0.012, still: 0.0025, strong: 0.08, minStaticSeconds: 2} as const;

const cache = new Map<string, string>();

/**
 * Resolve an ffmpeg-family binary: on PATH when it runs there, otherwise the
 * copy Remotion ships in node_modules/@remotion/compositor-<platform>.
 */
export function ffBinary(name: 'ffmpeg' | 'ffprobe'): string {
	const hit = cache.get(name);
	if (hit) return hit;
	let bin: string | null = null;
	const onPath = spawnSync(name, ['-version'], {encoding: 'utf8', windowsHide: true});
	if (onPath.status === 0) bin = name;
	else {
		const dir = path.join(ROOT, 'node_modules', '@remotion');
		const exe = process.platform === 'win32' ? `${name}.exe` : name;
		const candidates = fs.existsSync(dir) ? fs.readdirSync(dir).filter((d) => d.startsWith(`compositor-${process.platform}-${process.arch}`)) : [];
		for (const c of candidates) {
			const p = path.join(dir, c, exe);
			if (fs.existsSync(p)) {
				bin = p;
				break;
			}
		}
	}
	if (!bin) throw new PipelineError(`${name} not found`, ['Install FFmpeg (and add it to PATH), or run `npm install` so Remotion’s bundled binaries are present.']);
	cache.set(name, bin);
	return bin;
}

/** Container duration in seconds (ffprobe), or null when it cannot be read. */
export function probeDuration(file: string): number | null {
	const r = spawnSync(ffBinary('ffprobe'), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], {encoding: 'utf8', windowsHide: true});
	const v = Number.parseFloat((r.stdout ?? '').trim());
	return r.status === 0 && Number.isFinite(v) ? v : null;
}

/** Decode `file` to raw gray frames at `fps` (RASTER size). */
function decodeGray(file: string, fps: number): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		const args = ['-hide_banner', '-v', 'error', '-i', file, '-an', '-vf', `scale=${RASTER.width}:${RASTER.height}:flags=area,format=gray`, '-r', String(fps), '-c:v', 'rawvideo', '-pix_fmt', 'gray', '-f', 'image2pipe', '-'];
		const child = spawn(ffBinary('ffmpeg'), args, {windowsHide: true});
		const chunks: Buffer[] = [];
		let err = '';
		child.stdout.on('data', (d: Buffer) => chunks.push(d));
		child.stderr.on('data', (d: Buffer) => (err += d.toString()));
		child.on('error', (e) => reject(new PipelineError(`ffmpeg could not start: ${e.message}`)));
		child.on('close', (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new PipelineError('ffmpeg could not decode the video', err.split('\n').filter(Boolean).slice(-8)))));
	});
}

/** Stage-mask row ranges in raster rows: [from, to) pairs. */
const stageRows = (): Array<[number, number]> => {
	const k = RASTER.height / 1920;
	return [
		[Math.ceil(STAGE_EXCLUDE.brandBottom * k), Math.floor(STAGE_EXCLUDE.captionTop * k)],
		[Math.ceil(STAGE_EXCLUDE.captionBottom * k), RASTER.height],
	];
};

/** Mean absolute differences (0..1) of consecutive frames: full frame and stage. */
export function frameDifferences(raw: Buffer): {full: number[]; stage: number[]} {
	const {width: W, height: H} = RASTER;
	const size = W * H;
	const n = Math.floor(raw.length / size);
	const rows = stageRows();
	const stagePixels = rows.reduce((a, [f, t]) => a + (t - f) * W, 0);
	const full: number[] = [0];
	const stage: number[] = [0];
	for (let i = 1; i < n; i++) {
		const a = (i - 1) * size;
		const b = i * size;
		let all = 0;
		let st = 0;
		for (let y = 0; y < H; y++) {
			let row = 0;
			const o = y * W;
			for (let x = 0; x < W; x++) row += Math.abs(raw[b + o + x] - raw[a + o + x]);
			all += row;
			if (rows.some(([f, t]) => y >= f && y < t)) st += row;
		}
		full.push(all / (size * 255));
		stage.push(st / (stagePixels * 255));
	}
	return {full, stage};
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Events: local maxima of the stage difference above THRESHOLDS.event (at most
 * one per 0.3 s), magnitude scaled so that THRESHOLDS.event → 0.25 (meaningful)
 * and THRESHOLDS.strong or more → 1. Static spans: runs ≥ minStaticSeconds where
 * the stage difference stays below THRESHOLDS.still (all are reported; the
 * analyzer applies the profile's limit).
 */
export function detectEvents(stage: number[], fps: number): {events: VisualEvent[]; staticSpans: StaticSpan[]} {
	const events: VisualEvent[] = [];
	const minGap = Math.max(1, Math.round(0.3 * fps));
	let last = -Infinity;
	for (let i = 1; i < stage.length; i++) {
		const v = stage[i];
		if (v < THRESHOLDS.event) continue;
		const prev = stage[i - 1] ?? 0;
		const next = stage[i + 1] ?? 0;
		if (v < prev || v < next) continue;
		const t = (i - 0.5) / fps; // the change happened between samples i-1 and i
		const magnitude = Math.min(1, 0.25 + (0.75 * (v - THRESHOLDS.event)) / (THRESHOLDS.strong - THRESHOLDS.event));
		if (i - last < minGap) {
			const prevEv = events[events.length - 1];
			if (prevEv && magnitude > prevEv.magnitude) Object.assign(prevEv, {t: r3(t), magnitude: r3(magnitude), label: `stage Δ ${v.toFixed(3)}`});
			continue;
		}
		events.push({t: r3(t), kind: 'frame-change', source: 'render', magnitude: r3(magnitude), label: `stage Δ ${v.toFixed(3)}`});
		last = i;
	}
	const staticSpans: StaticSpan[] = [];
	let runStart = -1;
	for (let i = 1; i <= stage.length; i++) {
		const still = i < stage.length && stage[i] < THRESHOLDS.still;
		if (still && runStart < 0) runStart = i - 1;
		if (!still && runStart >= 0) {
			const start = runStart / fps;
			const end = (i - 1) / fps;
			if (end - start >= THRESHOLDS.minStaticSeconds) staticSpans.push({start: r3(start), end: r3(end), seconds: r3(end - start)});
			runStart = -1;
		}
	}
	return {events, staticSpans};
}

/** Sample the rendered master (or `file`) and detect meaningful visual changes. */
export async function analyzeRenderedVideo(id: string, opts?: {file?: string; sampleFps?: number}): Promise<RenderAnalysis> {
	assertSafeId(id, 'episode id');
	const paths = episodePaths(id);
	const file = opts?.file ?? (fs.existsSync(paths.video) ? paths.video : fs.existsSync(paths.preview) ? paths.preview : null);
	if (!file || !fs.existsSync(file)) throw new PipelineError(`No rendered video for "${id}"`, [`Expected ${path.relative(ROOT, paths.video)} or the preview — render it first (npm run it -- render ${id} [--preview]).`]);
	const sampleFps = Math.max(1, Math.min(30, opts?.sampleFps ?? 10));
	const raw = await decodeGray(file, sampleFps);
	const frames = Math.floor(raw.length / (RASTER.width * RASTER.height));
	if (frames < 2) throw new PipelineError(`Could not sample frames from ${path.relative(ROOT, file)}`);
	const {full, stage} = frameDifferences(raw);
	const {events, staticSpans} = detectEvents(stage, sampleFps);
	const duration = probeDuration(file) ?? frames / sampleFps;
	return {file, duration: r3(duration), sampleFps, full: full.map(r3x), stage: stage.map(r3x), events, staticSpans};
}

/** Five decimals keep the curves compact in JSON. */
const r3x = (n: number) => Math.round(n * 1e5) / 1e5;
