/**
 * Automated quality control. Inspects the rendered master with ffprobe and
 * ffmpeg analysis filters, cross-checks narration/subtitle timing against
 * the timeline, verifies assets and research gates, and extracts inspection
 * frames plus a contact sheet (the technical checks). On top of those it
 * groups everything into six categories — technical, research, story,
 * retention, visual, packaging — each with checks and Findings.
 *
 * Blocking rule: the report passes when no finding anywhere is both
 * `severity: 'critical'` and `subjective: false`. Editorial judgements
 * (subjective) never block; they are recommendations.
 *
 * Writes render/qc-report.json and render/qc-report.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import type {Episode} from '../src/schema/episode';
import type {Research} from '../src/schema/research';
import type {CaptionPage} from '../src/lib/types';
import {computeTimeline, secondsToTimecode} from '../src/lib/timeline';
import {CAPTION_SAFE, buildCaptionPages, estimateCaptionBlock, resolveCaptionPosition, safeCaptionY} from '../src/lib/captions';
import {CAPTION_Y, SAFE} from '../src/design/tokens';
import {autoSfx} from '../src/visuals';
import {transitionSfx} from '../src/transitions';
import {PUBLIC, ensureDir, episodePaths, readJson, writeJson} from './paths';
import {loadManifest} from './narrate';
import {validateEpisode} from './validate';
import {loadResearch} from './episodes';
import {decodeErrors, detect, extractFrame, ffmpeg, measureLoudness, probe} from './media';
import {log} from './log';
import {Finding, QcCategory, type FindingInput, type Packaging, type RetentionReport, type VisualPacingReport} from '../intel/schema';
import {USABLE_STATUSES, checkTextSupport} from '../intel/facts';
import {usableClaims, type StoryContext} from '../intel/context';
import {CHANNEL_NAMES, factCheckForm, legalWordingIssues, promiseCheck, recommendTitle, TITLE_LENGTH} from '../intel/titles';
import {contentWords, splitSentences, stripMarkup} from '../intel/text';

type Status = 'pass' | 'warn' | 'fail' | 'info';
/** One QC check row (legacy technical checks and category checks share this shape). */
export interface QcCheck {
	group: string;
	name: string;
	status: Status;
	detail: string;
}
type Check = QcCheck;

/** One category of the report. */
export interface QcCategoryReport {
	status: 'pass' | 'warn' | 'fail';
	checks: QcCheck[];
	findings: Finding[];
}

export interface QcReport {
	episodeId: string;
	checkedAt: string;
	/** No critical, objective (subjective === false) finding in any category. */
	passed: boolean;
	/** Counts of the technical `checks` (legacy). */
	summary: {pass: number; warn: number; fail: number; info: number};
	/** Technical checks (legacy list; also grouped under categories.technical / categories.research). */
	checks: Check[];
	frames: Array<{scene: string; time: number; file: string}>;
	contactSheet: string | null;
	target: {minSeconds: number; maxSeconds: number};
	categories: Record<QcCategory, QcCategoryReport>;
	/** Blocking findings: critical and objective. */
	critical: Finding[];
	/** Everything else worth acting on (non-blocking, severity above info), most severe first. */
	recommendations: Finding[];
	/** Analyzers that could not run (the report is still produced). */
	notes?: string[];
}

/** True when ffprobe can read the file (false when the binary is missing or the file is unreadable). */
const tryProbe = (file: string): boolean => {
	try {
		probe(file);
		return true;
	} catch {
		return false;
	}
};

export const runQc = async (ep: Episode, opts: {minSeconds?: number; maxSeconds?: number} = {}): Promise<QcReport> => {
	const p = episodePaths(ep.id);
	const checks: Check[] = [];
	const add = (group: string, name: string, status: Status, detail: string) => checks.push({group, name, status, detail});
	const minS = opts.minSeconds ?? 40;
	const maxS = opts.maxSeconds ?? 65;

	// ---------------------------------------------------------------- inputs
	const v = validateEpisode(ep.id);
	add('Inputs', 'Episode JSON valid', v.ok ? 'pass' : 'fail', v.ok ? `schema + editorial rules OK (${v.warnings.length} warnings)` : v.errors.slice(0, 4).join(' | '));
	for (const w of v.warnings) add('Inputs', 'Validation warning', 'warn', w);

	const research = (() => {
		try {
			return loadResearch(ep.id, ep.research.file);
		} catch {
			return null;
		}
	})();
	if (research) {
		const used = new Set(ep.scenes.flatMap((s) => s.claims));
		if (ep.thumbnail.figureClaim) used.add(ep.thumbnail.figureClaim);
		const usedClaims = research.claims.filter((c) => used.has(c.id));
		const notVerified = usedClaims.filter((c) => c.status !== 'verified' && c.status !== 'interpretation');
		add('Research', 'Claims used on screen', notVerified.length ? 'warn' : 'pass', `${usedClaims.length} claims cited; ${notVerified.length ? `not fully verified: ${notVerified.map((c) => `${c.id} (${c.status})`).join(', ')}` : 'all verified or labelled interpretation'}`);
		const pending = usedClaims.filter((c) => c.review.status !== 'approved');
		add('Research', 'Human source review', pending.length ? 'warn' : 'pass', pending.length ? `${pending.length} cited claim(s) not yet approved by a human reviewer (dashboard → Sources).` : 'all cited claims approved');
		const withDiscrepancy = usedClaims.filter((c) => c.discrepancy);
		if (withDiscrepancy.length) add('Research', 'Source discrepancies', 'info', `${withDiscrepancy.map((c) => c.id).join(', ')} carry documented discrepancies — see research.md.`);
	} else add('Research', 'Research dossier', 'fail', 'research.json missing or invalid');

	const manifest = loadManifest(ep.id);
	if (!manifest) {
		add('Audio', 'Narration manifest', 'fail', 'audio/narration.json missing — run narrate');
	}
	const timeline = computeTimeline(ep, manifest);
	const fps = timeline.fps;
	const expected = timeline.totalFrames / fps;

	// ---------------------------------------------------------------- assets
	const missing: string[] = [];
	for (const s of manifest?.scenes ?? []) if (s.file && !fs.existsSync(path.join(p.dir, s.file))) missing.push(s.file);
	if (ep.audio.music.track && !fs.existsSync(path.join(PUBLIC, 'audio', 'music', `${ep.audio.music.track}.wav`))) missing.push(`music/${ep.audio.music.track}.wav`);
	if (ep.audio.sfx.enabled) {
		const names = new Set<string>();
		timeline.scenes.forEach((t) => {
			const sc = ep.scenes[t.index];
			for (const c of sc.sfx ?? autoSfx(sc.visual, t.durationInFrames / fps)) names.add(c.name);
			const tr = transitionSfx(t.transitionIn.type);
			if (tr && t.index > 0) names.add(tr);
		});
		for (const n of names) if (!fs.existsSync(path.join(PUBLIC, 'audio', 'sfx', `${n}.wav`))) missing.push(`sfx/${n}.wav`);
	}
	for (const f of ['Newsreader-Variable.woff2', 'Archivo-Variable.woff2', 'ibm-plex-mono-latin-500-normal.woff2']) if (!fs.existsSync(path.join(PUBLIC, 'fonts', f))) missing.push(`fonts/${f}`);
	add('Assets', 'Required assets present', missing.length ? 'fail' : 'pass', missing.length ? `missing: ${missing.join(', ')}` : 'narration, music, sound effects and fonts found');
	const thumbs = ['thumbnail.jpg', 'thumbnail-wide.jpg'].filter((f) => fs.existsSync(path.join(p.thumbnail, f)));
	add('Assets', 'Thumbnails', thumbs.length === 2 ? 'pass' : 'warn', thumbs.length === 2 ? 'vertical 1080×1920 and wide 1280×720 present' : `found: ${thumbs.join(', ') || 'none'}`);

	// ---------------------------------------------------------------- timeline
	for (const t of timeline.scenes) {
		const sec = t.durationInFrames / fps;
		if (sec < 1.2) add('Timeline', `Scene "${t.id}" length`, 'warn', `${sec.toFixed(2)} s is very short`);
		if (sec > 12) add('Timeline', `Scene "${t.id}" length`, 'warn', `${sec.toFixed(2)} s is long for Shorts pacing`);
	}
	let overlaps = 0;
	let minGap = Infinity;
	timeline.scenes.forEach((t, i) => {
		const nxt = timeline.scenes[i + 1];
		if (!nxt || !t.narrationFrames || !nxt.narrationFrames) return;
		const gap = (nxt.narrationFrom - (t.narrationFrom + t.narrationFrames)) / fps;
		minGap = Math.min(minGap, gap);
		if (gap < 0.05) overlaps++;
	});
	add('Timeline', 'Narration never overlaps', overlaps ? 'fail' : 'pass', overlaps ? `${overlaps} scene boundaries overlap` : `minimum gap between scenes ${Number.isFinite(minGap) ? minGap.toFixed(2) : '—'} s`);
	add('Timeline', 'Runtime target', expected >= minS && expected <= maxS ? 'pass' : 'warn', `${expected.toFixed(2)} s (target ${minS}–${maxS} s)`);

	// ---------------------------------------------------------------- subtitles
	if (manifest) {
		const pages = buildCaptionPages(ep, timeline, manifest);
		let outOfScene = 0;
		let overlapPages = 0;
		let tooLong = 0;
		pages.forEach((pg, i) => {
			const t = timeline.scenes.find((s) => s.id === pg.sceneId)!;
			if (pg.start < t.from / fps - 0.05 || pg.end > (t.from + t.durationInFrames) / fps + 0.05) outOfScene++;
			if (pages[i + 1] && pages[i + 1].start < pg.end - 0.001) overlapPages++;
			const chars = pg.words.map((w) => w.text).join(' ').length;
			if (chars > ep.captions.maxCharsPerPage + 12) tooLong++;
		});
		const spoken = manifest.scenes
			.filter((s) => resolveCaptionPosition(ep, ep.scenes.findIndex((x) => x.id === s.id)) !== 'hidden')
			.reduce((a, s) => a + s.words.filter((w) => /[\p{L}\p{N}£$€¥%]/u.test(w.text)).length, 0);
		const captioned = pages.reduce((a, pg) => a + pg.words.length, 0);
		add('Subtitles', 'Coverage', captioned === spoken ? 'pass' : 'warn', `${captioned}/${spoken} spoken words appear in subtitles (scenes with hidden captions excluded)`);
		add('Subtitles', 'Sync to narration', outOfScene || overlapPages ? 'fail' : 'pass', outOfScene || overlapPages ? `${outOfScene} pages outside their scene, ${overlapPages} overlapping pages` : `${pages.length} pages, all within scene bounds, no overlaps`);
		add('Subtitles', 'Readability', tooLong ? 'warn' : 'pass', tooLong ? `${tooLong} pages exceed the character budget` : `≤ ${ep.captions.maxWordsPerPage} words / ${ep.captions.maxCharsPerPage} chars per page`);
		const timings = new Set(manifest.scenes.filter((s) => s.file).map((s) => s.timing));
		add(
			'Subtitles',
			'Timing source',
			timings.has('estimated') ? 'warn' : 'pass',
			timings.has('estimated') ? 'some scenes use estimated word timings (imported audio without the studio aligner)' : timings.has('aligned') ? 'word timings from forced alignment to the final audio (exact)' : 'word timings come from the voice model (exact)',
		);
		const checked = manifest.scenes.flatMap((s) => (s.verification ?? []).map((v) => ({...v, scene: s.id})));
		if (checked.length) {
			const bad = checked.filter((v) => (v.cer ?? 0) > 0.2);
			add('Audio', 'Narration verified by speech recognition', bad.length ? 'warn' : 'pass', bad.length ? `${bad.length} sentence(s) differ from the script: ${bad.map((b) => `${b.scene} "${b.text.slice(0, 40)}…"`).join('; ')}` : `${checked.length} sentences transcribed back and matched the script (no skipped or repeated words)`);
		}
		for (const s of manifest.scenes) {
			if (!s.file) continue;
			const f = path.join(p.dir, s.file);
			if (!fs.existsSync(f)) continue;
			let d: number;
			try {
				d = Number(probe(f).format.duration);
			} catch (e) {
				add('Audio', 'Narration files', 'fail', `ffprobe unavailable — narration lengths not verified (${(e as Error).message})`);
				break;
			}
			if (Math.abs(d - s.duration) > 0.06) add('Audio', `Narration file "${s.id}"`, 'fail', `file is ${d.toFixed(2)} s but manifest says ${s.duration.toFixed(2)} s`);
			const lastWord = s.words[s.words.length - 1];
			if (lastWord && lastWord.end > d + 0.05) add('Subtitles', `Words beyond audio in "${s.id}"`, 'fail', `last word ends ${lastWord.end.toFixed(2)} s, audio ${d.toFixed(2)} s`);
		}
	}

	// ---------------------------------------------------------------- render
	const frames: QcReport['frames'] = [];
	let contactSheet: string | null = null;
	if (!fs.existsSync(p.video)) {
		add('Render', 'Master video exists', 'fail', `${path.relative(p.dir, p.video)} not found — run render`);
	} else if (!tryProbe(p.video)) {
		add('Render', 'Output file integrity', 'fail', `ffprobe could not read ${path.relative(p.dir, p.video)} (is FFmpeg installed?)`);
	} else {
		const pr = probe(p.video);
		const vs = pr.streams.find((s) => s.codec_type === 'video');
		const as = pr.streams.find((s) => s.codec_type === 'audio');
		const size = Number(pr.format.size);
		add('Render', 'Output file integrity', size > 100_000 ? 'pass' : 'fail', `${(size / 1e6).toFixed(2)} MB, container ${pr.format.format_name}`);
		if (vs) {
			add('Video', 'Resolution', vs.width === ep.format.width && vs.height === ep.format.height ? 'pass' : 'fail', `${vs.width}×${vs.height} (expected ${ep.format.width}×${ep.format.height})`);
			const [n, d] = (vs.r_frame_rate ?? '0/1').split('/').map(Number);
			const rate = n / d;
			add('Video', 'Frame rate', Math.abs(rate - fps) < 0.01 ? 'pass' : 'fail', `${rate.toFixed(3)} fps (expected ${fps})`);
			add('Video', 'Encoding', vs.codec_name === 'h264' && vs.pix_fmt === 'yuv420p' ? 'pass' : 'fail', `${vs.codec_name} ${vs.profile ?? ''} · ${vs.pix_fmt} · ${(Number(vs.bit_rate ?? 0) / 1e6).toFixed(1)} Mb/s`);
		} else add('Video', 'Video stream', 'fail', 'no video stream');
		const dur = Number(pr.format.duration);
		add('Video', 'Duration matches timeline', Math.abs(dur - expected) < 0.15 ? 'pass' : 'fail', `${dur.toFixed(2)} s vs timeline ${expected.toFixed(2)} s`);
		if (as) add('Audio', 'Audio stream', as.codec_name === 'aac' ? 'pass' : 'warn', `${as.codec_name} · ${as.sample_rate} Hz · ${as.channels} ch · ${(Number(as.bit_rate ?? 0) / 1000).toFixed(0)} kb/s`);
		else add('Audio', 'Audio stream', 'fail', 'no audio stream');

		// Each FFmpeg analysis is guarded: a missing binary or filter becomes a failed check, not a crash.
		const ffFail = (e: unknown) => `FFmpeg analysis unavailable: ${(e as Error).message}${(e as {details?: string[]}).details?.filter(Boolean).length ? ` (${(e as {details: string[]}).details.filter(Boolean)[0].trim()})` : ''}`;
		log.info('QC: decoding full file for integrity…');
		try {
			const errs = await decodeErrors(p.video);
			add('Render', 'Decode without errors', errs.length ? 'fail' : 'pass', errs.length ? errs.slice(0, 3).join(' | ') : 'every frame decodes cleanly');
		} catch (e) {
			add('Render', 'Decode without errors', 'fail', ffFail(e));
		}

		log.info('QC: loudness, black frames, freezes, silence…');
		try {
			const L = await measureLoudness(p.video);
			const target = ep.audio.targetLufs;
			add('Audio', 'Integrated loudness', Math.abs(L.integrated - target) <= 1 ? 'pass' : 'warn', `${L.integrated} LUFS (target ${target})`);
			add('Audio', 'True peak', L.truePeak <= -1 ? 'pass' : 'warn', `${L.truePeak} dBFS (limit −1.0)`);
		} catch (e) {
			add('Audio', 'Integrated loudness', 'fail', ffFail(e));
		}
		try {
			const det = await detect(p.video);
			add('Video', 'No black frames', det.black.length ? 'warn' : 'pass', det.black.length ? det.black.map((b) => `${b.start.toFixed(1)}–${b.end.toFixed(1)} s`).join(', ') : 'none detected');
			add('Video', 'No frozen picture', det.freezes.length ? 'warn' : 'pass', det.freezes.length ? det.freezes.map((b) => `${b.start.toFixed(1)}–${(b.end || dur).toFixed(1)} s`).join(', ') : 'motion throughout');
			add('Audio', 'No dead air', det.silences.length ? 'warn' : 'pass', det.silences.length ? det.silences.map((b) => `${b.start.toFixed(1)}–${(b.end || dur).toFixed(1)} s`).join(', ') : 'no silence longer than 2.5 s');
		} catch (e) {
			add('Video', 'Black / frozen / silence detection', 'fail', ffFail(e));
		}

		if (fs.existsSync(p.renderReport)) {
			const rr = readJson<{browserWarnings: string[]}>(p.renderReport);
			const overflow = rr.browserWarnings.filter((w) => w.includes('[QC:overflow]'));
			const other = rr.browserWarnings.filter((w) => !w.includes('[QC:overflow]'));
			add('Layout', 'Text overflow', overflow.length ? 'warn' : 'pass', overflow.length ? overflow.join(' | ') : 'no text box overflowed during render');
			add('Render', 'Browser errors', other.length ? 'warn' : 'pass', other.length ? other.slice(0, 3).join(' | ') : 'none');
		}

		// Inspection frames at each scene's visual midpoint.
		try {
			ensureDir(p.frames);
			for (const f of fs.readdirSync(p.frames)) fs.rmSync(path.join(p.frames, f));
			for (const t of timeline.scenes) {
				const time = Math.min(dur - 0.05, (t.from + t.durationInFrames * 0.62) / fps);
				const file = path.join(p.frames, `${String(t.index + 1).padStart(2, '0')}-${t.id}.jpg`);
				await extractFrame(p.video, time, file, 540);
				frames.push({scene: t.id, time: +time.toFixed(2), file: path.relative(p.dir, file)});
			}
			contactSheet = path.join(p.render, 'contact-sheet.jpg');
			const cols = Math.min(6, frames.length);
			await ffmpeg(['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(p.frames, '*.jpg'), '-vf', `scale=270:-2,tile=${cols}x${Math.ceil(frames.length / cols)}:padding=6:color=0x222222`, '-frames:v', '1', contactSheet]);
			add('Inspection', 'Frames extracted', 'info', `${frames.length} frames → render/frames/, contact sheet → render/contact-sheet.jpg`);
		} catch (e) {
			contactSheet = null;
			add('Inspection', 'Frames extracted', frames.length ? 'warn' : 'fail', `${frames.length} frame(s) extracted; ${ffFail(e)}`);
		}
	}

	const summary = {pass: 0, warn: 0, fail: 0, info: 0};
	for (const c of checks) summary[c.status]++;

	// ---------------------------------------------------------------- categories
	log.info('QC: research, story, retention, visual and packaging categories…');
	const editorial = await gatherEditorial(ep, {validation: v, research, hasVideo: fs.existsSync(p.video)});
	const cat = buildQcCategories({ep, checks, ...editorial});

	const report: QcReport = {
		episodeId: ep.id,
		checkedAt: new Date().toISOString(),
		passed: cat.passed,
		summary,
		checks,
		frames,
		contactSheet: contactSheet ? path.relative(p.dir, contactSheet) : null,
		target: {minSeconds: minS, maxSeconds: maxS},
		categories: cat.categories,
		critical: cat.critical,
		recommendations: cat.recommendations,
		...(editorial.notes.length ? {notes: editorial.notes} : {}),
	};
	writeJson(p.qcJson, report);
	fs.writeFileSync(p.qcMd, qcMarkdown(ep, report, timeline.totalFrames / fps));
	const icon = {pass: '✓', warn: '!', fail: '✗', info: '·'};
	for (const c of checks) {
		const line = `[${c.group}] ${c.name}: ${c.detail}`;
		if (c.status === 'fail') log.error(line);
		else if (c.status === 'warn') log.warn(line);
		else if (c.status === 'pass') log.ok(line);
		else log.info(`${icon.info} ${line}`);
	}
	for (const k of QcCategory.options) {
		const c = report.categories[k];
		const line = `[${k}] ${c.status.toUpperCase()} · ${c.findings.length} finding(s)`;
		if (c.status === 'fail') log.error(line);
		else if (c.status === 'warn') log.warn(line);
		else log.ok(line);
	}
	for (const f of report.critical) log.error(`CRITICAL ${f.rule}: ${f.message}`);
	for (const n of editorial.notes) log.warn(n);
	(report.passed ? log.ok : log.error)(
		`QC ${report.passed ? 'PASSED' : 'FAILED'} — ${summary.pass} pass · ${summary.warn} warn · ${summary.fail} fail · ${report.critical.length} critical · ${report.recommendations.length} recommendations`,
	);
	return report;
};

/* ================================================================ categories */

/** Everything the category builder needs (gathered from disk by runQc, or built in memory by tests). */
export interface QcInputs {
	ep: Episode;
	ctx: StoryContext | null;
	/** Technical checks (legacy list). */
	checks: QcCheck[];
	validation: {ok: boolean; errors: string[]; warnings: string[]};
	research: Research | null;
	retention: RetentionReport | null;
	pacing: VisualPacingReport | null;
	/** Caption pages as rendered (subtitles/captions.json) or as computed. */
	captions: CaptionPage[] | null;
	/** [QC:overflow] lines from render-report.json. */
	overflow: string[];
	packaging: Packaging | null;
	/** Selected/recommended hook text (else the opening line). */
	hookText: string | null;
	/** Rendered thumbnail files present (thumbnail/*.jpg). */
	thumbnails: string[];
	/** Analyzer failures to report as info findings. */
	notes?: string[];
}

/** Caption readability limits. */
export const CAPTION_LIMITS = {charsPerSecond: 20, minPageSeconds: 0.5, oneWordShare: 0.3, maxCharsPerLine: 32} as const;

const CATEGORY_OF_GROUP: Record<string, QcCategory> = {Inputs: 'research', Research: 'research'};
const SEV_ORDER: Finding['severity'][] = ['critical', 'major', 'minor', 'info'];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** True when a finding blocks delivery: critical AND objective. */
export const isBlocking = (f: Pick<Finding, 'severity' | 'subjective'>): boolean => f.severity === 'critical' && f.subjective === false;

/** Passed = no blocking finding (editorial judgements never block). */
export const qcPassed = (findings: Array<Pick<Finding, 'severity' | 'subjective'>>): boolean => !findings.some(isBlocking);

/** Legacy check → finding (fail → critical, warn → major, info → info; always objective). */
function checkFinding(c: QcCheck, category: QcCategory): Finding | null {
	if (c.status === 'pass') return null;
	const severity: Finding['severity'] = c.status === 'fail' ? 'critical' : c.status === 'warn' ? (c.name === 'Validation warning' ? 'minor' : 'major') : 'info';
	return Finding.parse({rule: `${category}.${slug(c.group)}.${slug(c.name)}`, category, severity, message: `${c.name}: ${c.detail}`, subjective: false});
}

/**
 * Build the six QC categories from the gathered inputs. Pure apart from what
 * the inputs hold; the returned `passed` follows the blocking rule.
 */
export function buildQcCategories(input: QcInputs): {categories: Record<QcCategory, QcCategoryReport>; critical: Finding[]; recommendations: Finding[]; passed: boolean} {
	const cats = Object.fromEntries(QcCategory.options.map((k) => [k, {status: 'pass', checks: [], findings: []} as QcCategoryReport])) as Record<QcCategory, QcCategoryReport>;
	const add = (f: FindingInput) => cats[f.category].findings.push(Finding.parse(f));
	const check = (category: QcCategory, name: string, status: Status, detail: string) => cats[category].checks.push({group: category, name, status, detail});

	// ---- technical (+ research inputs) from the legacy checks
	for (const c of input.checks) {
		const category = CATEGORY_OF_GROUP[c.group] ?? 'technical';
		cats[category].checks.push(c);
		if (c.group === 'Inputs' && c.name === 'Episode JSON valid') continue; // detailed below
		if (c.group === 'Research') continue; // re-expressed below with research rule ids
		const f = checkFinding(c, category);
		if (f) cats[category].findings.push(f);
	}
	researchCategory(input, add, check);
	storyRetention(input, add, check);
	visualCategory(input, add, check);
	packagingCategory(input, add, check);
	for (const n of input.notes ?? []) add({rule: 'qc.analyzer-unavailable', category: 'technical', severity: 'info', message: n, subjective: false});

	for (const k of QcCategory.options) {
		const c = cats[k];
		c.findings.sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity) || (a.at?.[0] ?? 0) - (b.at?.[0] ?? 0));
		const fail = c.findings.some(isBlocking) || c.checks.some((x) => x.status === 'fail');
		const warn = c.findings.some((f) => f.severity === 'critical' || f.severity === 'major') || c.checks.some((x) => x.status === 'warn');
		c.status = fail ? 'fail' : warn ? 'warn' : 'pass';
	}
	const all = QcCategory.options.flatMap((k) => cats[k].findings);
	const critical = all.filter(isBlocking);
	const recommendations = all.filter((f) => !isBlocking(f) && f.severity !== 'info').sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity));
	return {categories: cats, critical, recommendations, passed: qcPassed(all)};
}

type Add = (f: FindingInput) => void;
type AddCheck = (category: QcCategory, name: string, status: Status, detail: string) => void;

/** research: validation gate, claim status/review, unsupported narration facts, legal wording, thumbnail figure. */
function researchCategory(input: QcInputs, add: Add, check: AddCheck): void {
	const {ep, ctx, research, validation} = input;
	for (const e of validation.errors) add({rule: 'research.validation', category: 'research', severity: 'critical', message: e, subjective: false, suggestion: 'Fix episode.json / research.json until `validate` passes.'});
	if (!research) {
		add({rule: 'research.dossier-missing', category: 'research', severity: 'critical', message: 'research.json missing or invalid — nothing on screen can be verified.', subjective: false});
		return;
	}
	const byId = new Map(research.claims.map((c) => [c.id, c]));
	const used = new Set(ep.scenes.flatMap((s) => s.claims));
	if (ep.thumbnail.figureClaim) used.add(ep.thumbnail.figureClaim);
	const cited = research.claims.filter((c) => used.has(c.id));
	const notUsable = cited.filter((c) => !USABLE_STATUSES.includes(c.status));
	if (notUsable.length) add({rule: 'research.claim-status', category: 'research', severity: 'major', message: `Cited claims not verified/interpretation: ${notUsable.map((c) => `${c.id} (${c.status})`).join(', ')}.`, subjective: false, suggestion: 'Verify these claims or stop citing them.'});
	const pending = cited.filter((c) => c.review.status !== 'approved');
	if (pending.length) add({rule: 'research.review-pending', category: 'research', severity: 'major', message: `${pending.length} cited claim(s) await human source review: ${pending.slice(0, 10).map((c) => c.id).join(', ')}${pending.length > 10 ? '…' : ''}.`, subjective: false, suggestion: 'Approve sources in Dashboard → Sources, then re-run QC.'});
	const rejected = cited.filter((c) => c.review.status === 'rejected');
	if (rejected.length) add({rule: 'research.review-rejected', category: 'research', severity: 'critical', message: `A human reviewer rejected cited claim(s): ${rejected.map((c) => c.id).join(', ')}.`, subjective: false});
	const disc = cited.filter((c) => c.discrepancy);
	if (disc.length) add({rule: 'research.discrepancy', category: 'research', severity: 'info', message: `${disc.map((c) => c.id).join(', ')} carry documented source discrepancies — see research.md.`, subjective: false});

	let unsupportedCount = 0;
	let legalCount = 0;
	if (ctx) {
		const usable = usableClaims(ctx);
		for (const s of ctx.scenes) {
			if (!s.text.trim()) continue;
			const own = usable.filter((c) => s.claims.includes(c.id));
			const at: [number, number] = [r2(s.narrationStart), r2(Math.max(s.narrationEnd, s.narrationStart))];
			const all = checkTextSupport(s.text, usable, {sceneId: s.sceneId, ignoreNames: CHANNEL_NAMES});
			for (const f of all.unsupported) {
				unsupportedCount++;
				add({rule: 'research.unsupported-fact', category: 'research', severity: 'critical', sceneId: s.sceneId, at, message: `Narration states ${f.kind} "${f.value}", which no verified or interpretation claim supports.`, evidence: [s.text], subjective: false, suggestion: 'Remove the fact or add (and verify) a research claim that states it.'});
			}
			const ownCheck = checkTextSupport(s.text, own, {sceneId: s.sceneId, ignoreNames: CHANNEL_NAMES});
			for (const f of ownCheck.unsupported) {
				if (all.unsupported.some((u) => u.kind === f.kind && u.value === f.value)) continue;
				if (f.kind === 'name') continue; // names are recognised across the story; only facts need the scene's citation
				const by = all.facts.find((x) => x.kind === f.kind && x.value === f.value)?.support.claimIds ?? [];
				add({rule: 'research.uncited-support', category: 'research', severity: 'major', sceneId: s.sceneId, at, message: `${f.kind} "${f.value}" is supported by ${by.join(', ')}, which this scene does not cite.`, subjective: false, suggestion: `Add ${by[0] ?? 'the supporting claim'} to the scene's claims.`});
			}
			for (const l of legalWordingIssues(s.text, own)) {
				legalCount++;
				add({rule: 'research.legal-stage', category: 'research', severity: 'critical', sceneId: s.sceneId, at, message: `Narration says "${l.word}" (implies ${l.required}) but the cited claims only reach legal stage "${l.stage}".`, evidence: [s.text, ...l.claims], subjective: false, suggestion: 'Match the wording to the legal stage: accused / charged / convicted / sentenced.'});
			}
		}
	}
	check('research', 'Narration facts supported', unsupportedCount ? 'fail' : ctx ? 'pass' : 'info', ctx ? (unsupportedCount ? `${unsupportedCount} unsupported fact(s) in narration` : 'every number, date, name and quote in the narration is backed by a usable claim') : 'story context unavailable');
	check('research', 'Legal wording matches legal stage', legalCount ? 'fail' : 'pass', legalCount ? `${legalCount} overstatement(s)` : 'allegation / charge / conviction wording matches the cited claims');

	const th = ep.thumbnail;
	if (th.figure) {
		const claim = th.figureClaim ? byId.get(th.figureClaim) : undefined;
		let problem: string | null = null;
		if (!th.figureClaim) problem = `Thumbnail figure "${th.figure}" has no figureClaim.`;
		else if (!claim) problem = `Thumbnail figureClaim ${th.figureClaim} does not exist.`;
		else if (!USABLE_STATUSES.includes(claim.status)) problem = `Thumbnail figureClaim ${claim.id} is ${claim.status}.`;
		else if (ctx) {
			const sup = checkTextSupport(stripMarkup(th.figure), usableClaims(ctx).filter((c) => c.id === claim.id));
			if (sup.unsupported.length) problem = `Thumbnail figure "${th.figure}" is not stated by ${claim.id}.`;
		}
		if (problem) add({rule: 'research.thumbnail-figure', category: 'research', severity: 'critical', message: problem, subjective: false, suggestion: 'Back the thumbnail figure with a verified claim that states it.'});
		check('research', 'Thumbnail figure backed', problem ? 'fail' : 'pass', problem ?? `${th.figure} ← ${th.figureClaim}`);
	}
}

/** story + retention: from the retention report (narration basis when current). */
function storyRetention(input: QcInputs, add: Add, check: AddCheck): void {
	const r = input.retention;
	if (!r) {
		check('story', 'Retention analysis', 'info', 'not available');
		return;
	}
	for (const f of r.findings) add({...f, category: f.category === 'story' ? 'story' : f.category === 'retention' ? 'retention' : 'story'});
	const tone = (v: number, good = 70, ok = 50): Status => (v >= good ? 'pass' : v >= ok ? 'warn' : 'warn');
	check('story', 'Opening', tone(r.scores.opening), `${r.scores.opening}/100 · hook ends ${r1(r.hook.seconds)} s (${r.profile} window ${r.hook.seconds <= 3 ? 'met' : 'missed'}) · "${r.hook.text}"`);
	check('story', 'Structure', r.structure.template ? 'pass' : 'warn', `${r.structure.template ?? 'no recognised structure'} · ${r.structure.roles.length} role spans${r.structure.notes.length ? ` · ${r.structure.notes[0]}` : ''}`);
	check('story', 'Payoff', tone(r.scores.payoff), `${r.scores.payoff}/100`);
	check('story', 'Curiosity', r.curiosity.openAtEnd ? 'warn' : tone(r.scores.curiosity), `${r.scores.curiosity}/100 · ${r.curiosity.loops.length} loop(s), ${r.curiosity.openAtEnd} still open at the end`);
	const [lo, hi] = r.length.recommendedSeconds;
	const actual = r.length.actualSeconds ?? r.length.estimatedSeconds;
	check('story', 'Length', actual >= lo - 2 && actual <= hi + 2 ? 'pass' : 'warn', `${r1(actual)} s vs recommended ${lo}–${hi} s (${r.length.recommended})`);
	const dead = r.findings.filter((f) => f.rule === 'deadzone');
	check('retention', 'Overall retention score', tone(r.scores.overall), `${r.scores.overall}/100 (${r.basis} basis, ${r.profile})`);
	check('retention', 'Momentum', tone(r.scores.momentum), `${r.scores.momentum}/100`);
	check('retention', 'Clarity', tone(r.scores.clarity), `${r.scores.clarity}/100`);
	check('retention', 'Pacing', tone(r.scores.pacing), `${r.scores.pacing}/100 · ${r.wps} words/s`);
	check('retention', 'Dead zones', dead.length ? 'warn' : 'pass', dead.length ? `${dead.length} stretch(es) without new information` : 'new information throughout');
}

/** Caption readability metrics of the pages. */
export function captionMetrics(ep: Episode, pages: CaptionPage[]): {pages: number; fast: CaptionPage[]; short: CaptionPage[]; oneWordShare: number; longLines: CaptionPage[]; unsafe: CaptionPage[]; maxCps: number} {
	const cfg = ep.captions;
	const size = cfg.style === 'punch' ? cfg.fontSize * 1.1 : cfg.fontSize;
	const maxWidth = CAPTION_SAFE.right - CAPTION_SAFE.left - 20;
	const fast: CaptionPage[] = [];
	const short: CaptionPage[] = [];
	const longLines: CaptionPage[] = [];
	const unsafe: CaptionPage[] = [];
	let one = 0;
	let maxCps = 0;
	for (const pg of pages) {
		const text = pg.words.map((w) => w.text).join(' ');
		const dur = Math.max(0.001, pg.end - pg.start);
		const cps = text.length / dur;
		maxCps = Math.max(maxCps, cps);
		if (cps > CAPTION_LIMITS.charsPerSecond) fast.push(pg);
		if (dur < CAPTION_LIMITS.minPageSeconds) short.push(pg);
		if (pg.words.length === 1) one++;
		const block = estimateCaptionBlock(pg.words, size, maxWidth, {uppercase: cfg.style === 'punch'});
		if (text.length / block.lines > CAPTION_LIMITS.maxCharsPerLine) longLines.push(pg);
		const h = block.height + 14;
		const y = safeCaptionY(CAPTION_Y[pg.position], h, cfg.safeZone ?? 'shorts');
		if (y + h / 2 > SAFE.bottom || y - h / 2 < SAFE.top) unsafe.push(pg);
	}
	return {pages: pages.length, fast, short, oneWordShare: pages.length ? one / pages.length : 0, longLines, unsafe, maxCps: r1(maxCps)};
}

/** visual: pacing report, caption readability, safe zone, text overflow. */
function visualCategory(input: QcInputs, add: Add, check: AddCheck): void {
	const pr = input.pacing;
	if (pr) {
		for (const f of pr.findings) add({...f, category: 'visual'});
		check('visual', 'Visual pacing', pr.findings.some((f) => f.severity === 'critical' || f.severity === 'major') ? 'warn' : 'pass', `${pr.basis} basis · ${pr.metrics.meaningfulChangesPer10s} changes / 10 s · longest static ${r1(pr.metrics.longestStaticSeconds)} s · ${pr.metrics.distinctVisualTypes} visual types`);
	} else check('visual', 'Visual pacing', 'info', 'not available');

	if (input.captions) {
		const m = captionMetrics(input.ep, input.captions);
		const span = (pg: CaptionPage): [number, number] => [r2(pg.start), r2(pg.end)];
		const text = (pg: CaptionPage) => pg.words.map((w) => w.text).join(' ');
		const fastShare = m.pages ? m.fast.length / m.pages : 0;
		for (const pg of m.fast.slice(0, 8)) {
			add({rule: 'visual.caption-speed', category: 'visual', severity: fastShare > 0.15 ? 'major' : 'minor', sceneId: pg.sceneId, at: span(pg), message: `Caption page reads at ${r1(text(pg).length / Math.max(0.001, pg.end - pg.start))} chars/s (limit ${CAPTION_LIMITS.charsPerSecond}).`, evidence: [text(pg)], subjective: false, suggestion: 'Split the page or give it more time.'});
		}
		for (const pg of m.short.slice(0, 8)) add({rule: 'visual.caption-short-page', category: 'visual', severity: 'minor', sceneId: pg.sceneId, at: span(pg), message: `Caption page shows for ${r2(pg.end - pg.start)} s (minimum ${CAPTION_LIMITS.minPageSeconds} s).`, evidence: [text(pg)], subjective: false});
		if (m.oneWordShare > CAPTION_LIMITS.oneWordShare) add({rule: 'visual.caption-one-word', category: 'visual', severity: 'minor', message: `${Math.round(m.oneWordShare * 100)}% of caption pages hold a single word — reads as flicker.`, subjective: true, suggestion: 'Raise maxWordsPerPage or merge short pages.'});
		for (const pg of m.longLines.slice(0, 5)) add({rule: 'visual.caption-line-length', category: 'visual', severity: 'minor', sceneId: pg.sceneId, at: span(pg), message: `Caption line longer than ${CAPTION_LIMITS.maxCharsPerLine} characters.`, evidence: [text(pg)], subjective: false});
		for (const pg of m.unsafe.slice(0, 5)) add({rule: 'visual.safe-zone', category: 'visual', severity: 'major', sceneId: pg.sceneId, at: span(pg), message: `Caption block leaves the Shorts UI-safe area (${SAFE.top}–${SAFE.bottom} px).`, evidence: [text(pg)], subjective: false, suggestion: 'Use captions.safeZone "shorts" or a higher position.'});
		check('visual', 'Caption reading speed', m.fast.length ? 'warn' : 'pass', `${m.fast.length}/${m.pages} pages above ${CAPTION_LIMITS.charsPerSecond} chars/s (max ${m.maxCps})`);
		check('visual', 'Caption page duration', m.short.length ? 'warn' : 'pass', `${m.short.length} page(s) under ${CAPTION_LIMITS.minPageSeconds} s · one-word pages ${Math.round(m.oneWordShare * 100)}%`);
		check('visual', 'Caption safe zone', m.unsafe.length ? 'warn' : 'pass', m.unsafe.length ? `${m.unsafe.length} page(s) outside the safe area` : `all ${m.pages} pages inside ${SAFE.top}–${SAFE.bottom} px, x ≤ ${CAPTION_SAFE.right}`);
	} else check('visual', 'Captions', 'info', 'no caption pages');

	for (const o of input.overflow) add({rule: 'visual.text-overflow', category: 'visual', severity: 'major', message: o.replace(/^\s*\[QC:overflow\]\s*/, 'Text overflow during render: '), evidence: [o], subjective: false, suggestion: 'Shorten the text or reduce its size in that visual.'});
	check('visual', 'Text overflow', input.overflow.length ? 'warn' : 'pass', input.overflow.length ? `${input.overflow.length} overflow log(s)` : 'no [QC:overflow] logs in the render report');
}

/** packaging: title accuracy, title–hook alignment, cover/thumbnail presence, promise check. */
function packagingCategory(input: QcInputs, add: Add, check: AddCheck): void {
	const {ep, ctx, packaging} = input;
	const selected = packaging?.selection.title ? packaging.titles.find((t) => t.id === packaging.selection.title!.id) : undefined;
	const recommended = packaging ? recommendTitle(packaging.titles) : null;
	const title = selected?.text ?? recommended?.text ?? ep.meta.title;
	const source = selected ? 'selected' : recommended ? 'recommended' : 'episode';
	if (!packaging || !packaging.titles.length) add({rule: 'packaging.not-prepared', category: 'packaging', severity: 'minor', message: 'No packaging prepared — title options, cover frames and the loop check are missing.', subjective: false, suggestion: `Run \`npm run it -- package ${ep.id}\`.`});
	if (ctx) {
		const usable = usableClaims(ctx);
		const sup = checkTextSupport(factCheckForm(title, ctx), usable, {ignoreNames: CHANNEL_NAMES});
		for (const f of sup.unsupported) add({rule: 'packaging.title-unsupported', category: 'packaging', severity: 'critical', message: `The ${source} title "${title}" states ${f.kind} "${f.value}", which no usable claim supports.`, subjective: false, suggestion: 'Pick an eligible title (every fact backed by a verified claim).'});
		for (const l of legalWordingIssues(title, usable)) add({rule: 'packaging.title-legal-stage', category: 'packaging', severity: 'critical', message: `Title says "${l.word}" (implies ${l.required}); the research only reaches "${l.stage}".`, subjective: false});
		for (const p of promiseCheck(title, ctx).filter((x) => !x.delivered)) add({rule: 'packaging.title-promise', category: 'packaging', severity: 'major', message: `The title promises "${p.word}" but ${p.evidence} — misleading clickbait.`, subjective: false, suggestion: 'Drop the promise word or deliver it in the script.'});
		check('packaging', 'Title accuracy', sup.unsupported.length ? 'fail' : 'pass', `${source}: "${title}"${sup.unsupported.length ? ` — ${sup.unsupported.length} unsupported fact(s)` : ' — every fact supported'}`);

		// title ↔ hook ↔ payoff alignment
		const narrated = ctx.scenes.filter((s) => s.hasNarration && s.text.trim());
		const lastScene = narrated[narrated.length - 1];
		const payoff = lastScene ? (splitSentences(lastScene.text).pop() ?? lastScene.text) : '';
		const hook = input.hookText ?? narrated[0]?.text ?? '';
		const tw = new Set(contentWords(title));
		const sharedHook = contentWords(hook).filter((w) => tw.has(w));
		const sharedPayoff = contentWords(payoff).filter((w) => tw.has(w));
		const aligned = sharedHook.length + sharedPayoff.length > 0;
		if (!aligned) add({rule: 'packaging.title-hook-alignment', category: 'packaging', severity: 'minor', message: `The title shares no key word with the hook or the payoff — the viewer may not recognise the promised story.`, evidence: [`title: ${title}`, `hook: ${hook}`, `payoff: ${payoff}`], subjective: true, suggestion: 'Echo the hook\'s key term or figure in the title.'});
		check('packaging', 'Title ↔ hook ↔ payoff', aligned ? 'pass' : 'warn', `shared with hook: ${[...new Set(sharedHook)].join(', ') || '—'} · with payoff: ${[...new Set(sharedPayoff)].join(', ') || '—'}`);
	}
	if (title.length > TITLE_LENGTH.max) add({rule: 'packaging.title-length', category: 'packaging', severity: 'major', message: `Title is ${title.length} characters (max ${TITLE_LENGTH.max}; feeds truncate after ~${TITLE_LENGTH.idealMax}).`, subjective: false});
	const coverSelected = !!packaging?.selection.cover;
	const hasCover = input.thumbnails.length > 0 || coverSelected;
	if (!hasCover) add({rule: 'packaging.no-cover', category: 'packaging', severity: 'major', message: 'No thumbnail rendered and no cover frame selected — the channel page, search and browse would show an arbitrary frame.', subjective: false, suggestion: `Run \`npm run it -- thumbnail ${ep.id}\` or select a cover frame.`});
	check('packaging', 'Cover / thumbnail', hasCover ? 'pass' : 'warn', [input.thumbnails.length ? `thumbnails: ${input.thumbnails.join(', ')}` : 'no rendered thumbnail', coverSelected ? `cover frame ${packaging!.selection.cover!.id} selected` : 'no cover frame selected'].join(' · '));
	if (packaging?.loop) check('packaging', 'Loop ending', packaging.loop.natural || packaging.loop.closure >= 0.6 ? 'pass' : 'warn', packaging.loop.verdict);
}

/** Gather the category inputs from disk (each analyzer failure becomes a note, never a crash). */
async function gatherEditorial(ep: Episode, base: {validation: QcInputs['validation']; research: Research | null; hasVideo: boolean}): Promise<Omit<QcInputs, 'ep' | 'checks'> & {notes: string[]}> {
	const p = episodePaths(ep.id);
	const notes: string[] = [];
	const attempt = async <T>(label: string, fn: () => T | Promise<T>): Promise<T | null> => {
		try {
			return await fn();
		} catch (e) {
			notes.push(`${label} unavailable: ${(e as Error).message.split('\n')[0]}`);
			return null;
		}
	};
	const {loadStoryContext} = await import('./intel/load');
	const ctx = await attempt('Story context', () => loadStoryContext(ep.id));
	const retention = await attempt('Retention analysis', async () => (await import('./intel/retention')).analyzeEpisode(ep.id, {write: false}));
	const shots = await import('./intel/shots');
	let pacing = await attempt('Visual pacing (rendered video)', () => shots.analyzeVisualPacing(ep.id, {render: base.hasVideo, write: false}));
	if (!pacing && base.hasVideo) pacing = await attempt('Visual pacing (plan)', () => shots.analyzeVisualPacing(ep.id, {render: false, write: false}));
	const capFile = path.join(p.subtitles, 'captions.json');
	let captions: CaptionPage[] | null = null;
	if (fs.existsSync(capFile)) captions = await attempt('Captions', () => readJson<{pages: CaptionPage[]}>(capFile).pages);
	if (!captions && ctx) captions = buildCaptionPages(ctx.episode, ctx.timeline, ctx.manifest);
	let overflow: string[] = [];
	if (fs.existsSync(p.renderReport)) overflow = (await attempt('Render report', () => readJson<{browserWarnings?: string[]}>(p.renderReport).browserWarnings?.filter((w) => w.includes('[QC:overflow]')) ?? [])) ?? [];
	const packaging = await attempt('Packaging', async () => {
		const mod = await import('./intel/packaging');
		return fs.existsSync((await import('./intel/paths')).labPaths(ep.id).packaging) ? mod.loadPackaging(ep.id) : null;
	});
	const hookText = await attempt('Hooks', async () => {
		const set = (await import('./intel/hooks')).loadHookSet(ep.id);
		const hid = set.selection?.id ?? set.recommendation?.hookId;
		return set.hooks.find((h) => h.id === hid)?.text ?? null;
	});
	const thumbnails = ['thumbnail.jpg', 'thumbnail-wide.jpg'].filter((f) => fs.existsSync(path.join(p.thumbnail, f)));
	return {ctx, validation: base.validation, research: base.research, retention, pacing, captions, overflow, packaging, hookText: hookText ? stripMarkup(hookText) : null, thumbnails, notes};
}

const CATEGORY_LABEL: Record<QcCategory, string> = {technical: 'Technical', research: 'Research', story: 'Story', retention: 'Retention', visual: 'Visual', packaging: 'Packaging'};

const findingLine = (f: Finding) => {
	const where = [f.sceneId, f.at ? `${f.at[0].toFixed(1)}–${f.at[1].toFixed(1)} s` : null].filter(Boolean).join(' · ');
	return `- **${f.severity}** \`${f.rule}\`${where ? ` (${where})` : ''}${f.subjective ? ' _judgement_' : ''} — ${f.message.replace(/\n/g, ' ')}${f.suggestion ? `\n  - → ${f.suggestion}` : ''}`;
};

const qcMarkdown = (ep: Episode, r: QcReport, seconds: number) => {
	const badge = {pass: '✅ PASS', warn: '⚠️ WARN', fail: '❌ FAIL', info: 'ℹ️ INFO'};
	const count = (k: QcCategory, s: Status) => r.categories[k].checks.filter((c) => c.status === s).length;
	const lines = [
		`# QC report — ${ep.meta.title}`,
		'',
		`- Episode: \`${ep.id}\` · Case ${ep.caseNumber}`,
		`- Checked: ${r.checkedAt}`,
		`- Runtime: ${secondsToTimecode(seconds)} (${seconds.toFixed(2)} s)`,
		`- Result: **${r.passed ? 'PASSED' : 'FAILED'}** — ${r.critical.length} critical (blocking) · ${r.recommendations.length} recommendations · technical checks ${r.summary.pass} pass · ${r.summary.warn} warn · ${r.summary.fail} fail · ${r.summary.info} info`,
		'- Blocking rule: only findings that are **critical and objective** block delivery; editorial judgements are recommendations.',
		'',
		'## Summary by category',
		'',
		'| Category | Status | Checks (pass/warn/fail) | Critical | Recommendations |',
		'|---|---|---|---|---|',
		...QcCategory.options.map((k) => {
			const c = r.categories[k];
			return `| ${CATEGORY_LABEL[k]} | ${badge[c.status]} | ${count(k, 'pass')}/${count(k, 'warn')}/${count(k, 'fail')} | ${c.findings.filter(isBlocking).length} | ${c.findings.filter((f) => !isBlocking(f) && f.severity !== 'info').length} |`;
		}),
		'',
		'## CRITICAL',
		'',
		...(r.critical.length ? r.critical.map(findingLine) : ['None — nothing blocks delivery.']),
		'',
		'## RECOMMENDATIONS',
		'',
		...(r.recommendations.length
			? QcCategory.options.flatMap((k) => {
					const fs_ = r.recommendations.filter((f) => f.category === k);
					return fs_.length ? [`### ${CATEGORY_LABEL[k]}`, '', ...fs_.map(findingLine), ''] : [];
				})
			: ['None.', '']),
		...(r.notes?.length ? ['## Analyzer notes', '', ...r.notes.map((n) => `- ${n}`), ''] : []),
		'## Category checks',
		'',
		'| Category | Check | Result | Detail |',
		'|---|---|---|---|',
		...QcCategory.options.filter((k) => k !== 'technical').flatMap((k) => r.categories[k].checks.filter((c) => c.group === k).map((c) => `| ${CATEGORY_LABEL[k]} | ${c.name} | ${badge[c.status]} | ${c.detail.replace(/\|/g, '\\|')} |`)),
		'',
		'## Technical detail',
		'',
		'| Group | Check | Result | Detail |',
		'|---|---|---|---|',
		...r.checks.map((c) => `| ${c.group} | ${c.name} | ${badge[c.status]} | ${c.detail.replace(/\|/g, '\\|')} |`),
		'',
		'## Inspection frames',
		'',
		...(r.contactSheet ? [`![contact sheet](${r.contactSheet})`, ''] : []),
		...r.frames.map((f) => `- ${f.scene} @ ${f.time}s → \`${f.file}\``),
		'',
	];
	return lines.join('\n');
};
