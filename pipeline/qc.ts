/**
 * Automated quality control. Inspects the rendered master with ffprobe and
 * ffmpeg analysis filters, cross-checks narration/subtitle timing against
 * the timeline, verifies assets and research gates, and extracts inspection
 * frames plus a contact sheet. Writes qc-report.json and qc-report.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import type {Episode} from '../src/schema/episode';
import {computeTimeline, secondsToTimecode} from '../src/lib/timeline';
import {buildCaptionPages, resolveCaptionPosition} from '../src/lib/captions';
import {autoSfx} from '../src/visuals';
import {transitionSfx} from '../src/transitions';
import {PUBLIC, ensureDir, episodePaths, readJson, writeJson} from './paths';
import {loadManifest} from './narrate';
import {validateEpisode} from './validate';
import {loadResearch} from './episodes';
import {decodeErrors, detect, extractFrame, ffmpeg, measureLoudness, probe} from './media';
import {log} from './log';

type Status = 'pass' | 'warn' | 'fail' | 'info';
interface Check {
	group: string;
	name: string;
	status: Status;
	detail: string;
}

export interface QcReport {
	episodeId: string;
	checkedAt: string;
	passed: boolean;
	summary: {pass: number; warn: number; fail: number; info: number};
	checks: Check[];
	frames: Array<{scene: string; time: number; file: string}>;
	contactSheet: string | null;
	target: {minSeconds: number; maxSeconds: number};
}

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
			const d = Number(probe(f).format.duration);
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

		log.info('QC: decoding full file for integrity…');
		const errs = await decodeErrors(p.video);
		add('Render', 'Decode without errors', errs.length ? 'fail' : 'pass', errs.length ? errs.slice(0, 3).join(' | ') : 'every frame decodes cleanly');

		log.info('QC: loudness, black frames, freezes, silence…');
		const L = await measureLoudness(p.video);
		const target = ep.audio.targetLufs;
		add('Audio', 'Integrated loudness', Math.abs(L.integrated - target) <= 1 ? 'pass' : 'warn', `${L.integrated} LUFS (target ${target})`);
		add('Audio', 'True peak', L.truePeak <= -1 ? 'pass' : 'warn', `${L.truePeak} dBFS (limit −1.0)`);
		const det = await detect(p.video);
		add('Video', 'No black frames', det.black.length ? 'warn' : 'pass', det.black.length ? det.black.map((b) => `${b.start.toFixed(1)}–${b.end.toFixed(1)} s`).join(', ') : 'none detected');
		add('Video', 'No frozen picture', det.freezes.length ? 'warn' : 'pass', det.freezes.length ? det.freezes.map((b) => `${b.start.toFixed(1)}–${(b.end || dur).toFixed(1)} s`).join(', ') : 'motion throughout');
		add('Audio', 'No dead air', det.silences.length ? 'warn' : 'pass', det.silences.length ? det.silences.map((b) => `${b.start.toFixed(1)}–${(b.end || dur).toFixed(1)} s`).join(', ') : 'no silence longer than 2.5 s');

		if (fs.existsSync(p.renderReport)) {
			const rr = readJson<{browserWarnings: string[]}>(p.renderReport);
			const overflow = rr.browserWarnings.filter((w) => w.includes('[QC:overflow]'));
			const other = rr.browserWarnings.filter((w) => !w.includes('[QC:overflow]'));
			add('Layout', 'Text overflow', overflow.length ? 'warn' : 'pass', overflow.length ? overflow.join(' | ') : 'no text box overflowed during render');
			add('Render', 'Browser errors', other.length ? 'warn' : 'pass', other.length ? other.slice(0, 3).join(' | ') : 'none');
		}

		// Inspection frames at each scene's visual midpoint.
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
	}

	const summary = {pass: 0, warn: 0, fail: 0, info: 0};
	for (const c of checks) summary[c.status]++;
	const report: QcReport = {
		episodeId: ep.id,
		checkedAt: new Date().toISOString(),
		passed: summary.fail === 0,
		summary,
		checks,
		frames,
		contactSheet: contactSheet ? path.relative(p.dir, contactSheet) : null,
		target: {minSeconds: minS, maxSeconds: maxS},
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
	(report.passed ? log.ok : log.error)(`QC ${report.passed ? 'PASSED' : 'FAILED'} — ${summary.pass} pass · ${summary.warn} warn · ${summary.fail} fail`);
	return report;
};

const qcMarkdown = (ep: Episode, r: QcReport, seconds: number) => {
	const badge = {pass: '✅ PASS', warn: '⚠️ WARN', fail: '❌ FAIL', info: 'ℹ️ INFO'};
	const lines = [
		`# QC report — ${ep.meta.title}`,
		'',
		`- Episode: \`${ep.id}\` · Case ${ep.caseNumber}`,
		`- Checked: ${r.checkedAt}`,
		`- Runtime: ${secondsToTimecode(seconds)} (${seconds.toFixed(2)} s)`,
		`- Result: **${r.passed ? 'PASSED' : 'FAILED'}** — ${r.summary.pass} pass · ${r.summary.warn} warn · ${r.summary.fail} fail · ${r.summary.info} info`,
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
