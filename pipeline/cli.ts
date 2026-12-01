#!/usr/bin/env node
/**
 * INTERESTING TRADES — production CLI.
 * Run `npm run it -- --help` for the full command list.
 */
import fs from 'node:fs';
import path from 'node:path';
import {Command} from 'commander';
import {zodToJsonSchema} from 'zod-to-json-schema';
import {Episode} from '../src/schema/episode';
import {Research} from '../src/schema/research';
import {SHOWCASE} from '../src/library/showcase';
import {computeTimeline} from '../src/lib/timeline';
import {ROOT, SCHEMA_DIR, episodePaths, readJson, rel, writeJson} from './paths';
import {PipelineError, log, style} from './log';
import {archiveEpisode, createEpisode, duplicateEpisode, importEpisode, listEpisodes, loadEpisode, loadResearch} from './episodes';
import {validateEpisode} from './validate';
import {writeReports} from './reports';
import {explainPronunciation, langOf, dictionaryPaths, listStudioVoices, listVoices, loadManifest, narrate, studioReady, voiceTest} from './narrate';
import {buildSubtitles} from './subtitles';
import {renderEpisode, renderEpisodeFrame, renderThumbnails} from './render';
import {renderVideo} from './remotion';
import {runQc} from './qc';
import {produce, STEPS, type Step} from './produce';
import {doctor, setup} from './setup';

const program = new Command();
program.name('it').description('INTERESTING TRADES — automated financial documentary engine').version('1.0.0');

const run = (fn: (...a: any[]) => Promise<unknown> | unknown) => async (...args: any[]) => {
	try {
		await fn(...args);
	} catch (e) {
		if (e instanceof PipelineError) {
			log.error(e.message);
			for (const d of e.details) log.raw(`      ${style.red('•')} ${d}`);
		} else {
			log.error((e as Error).stack ?? String(e));
		}
		process.exitCode = 1;
	}
};

program
	.command('list')
	.description('List all episodes in the library')
	.action(
		run(() => {
			const eps = listEpisodes();
			if (!eps.length) return log.info('No episodes yet. Create one with: npm run it -- new my-episode --title "My Episode"');
			for (const e of eps)
				log.raw(
					`${style.gold(`CASE ${e.caseNumber}`)}  ${style.bold(e.id.padEnd(28))} ${e.title}\n      ${e.valid ? style.green('valid') : style.red('INVALID: ' + e.error)} · ${e.scenes} scenes · narration ${e.hasNarration ? '✓' : '–'} · video ${e.hasVideo ? '✓' : '–'} · thumbnail ${e.hasThumbnail ? '✓' : '–'}${e.qc ? ` · QC ${e.qc.passed ? style.green('pass') : style.red('fail')} (${e.qc.warnings} warn)` : ''}`,
				);
		}),
	);

program
	.command('new <id>')
	.description('Create a new episode from the template')
	.requiredOption('-t, --title <title>', 'episode title')
	.action(run((id: string, o: {title: string}) => log.ok(`Created ${rel(createEpisode(id, o.title))}. Edit episode.json and research.json, then run validate.`)));

program.command('duplicate <id> <newId>').description('Copy an episode (without renders) as a starting point').action(run((id: string, n: string) => log.ok(`Duplicated to ${rel(duplicateEpisode(id, n))}`)));
program.command('archive <id>').description('Move an episode into archive/').action(run((id: string) => log.ok(`Archived to ${rel(archiveEpisode(id))}`)));
program
	.command('import <episodeJson>')
	.description('Import an episode JSON (e.g. written by another AI model)')
	.option('-r, --research <file>', 'research JSON to import alongside')
	.option('--overwrite', 'replace an existing episode.json')
	.action(run((file: string, o: {research?: string; overwrite?: boolean}) => log.ok(`Imported into ${rel(importEpisode(path.resolve(file), o.research && path.resolve(o.research), o.overwrite))}`)));

program
	.command('validate <id>')
	.description('Validate episode JSON, research links, data and assets')
	.action(
		run((id: string) => {
			const v = validateEpisode(id);
			for (const i of v.info) log.info(i);
			for (const w of v.warnings) log.warn(w);
			for (const e of v.errors) log.error(e);
			if (!v.ok) throw new PipelineError(`${v.errors.length} error(s) — fix them before rendering.`);
			log.ok(`"${id}" is valid (${v.warnings.length} warnings).`);
		}),
	);

program
	.command('docs <id>')
	.description('Generate research.md, sources.html and script.md')
	.action(
		run((id: string) => {
			const ep = loadEpisode(id);
			writeReports(ep, loadResearch(id, ep.research.file));
		}),
	);

program
	.command('narrate <id>')
	.description('Generate narration with the local voice (cached per sentence)')
	.option('-f, --force', 'ignore the cache and regenerate every sentence')
	.action(run(async (id: string, o: {force?: boolean}) => void (await narrate(loadEpisode(id), {force: o.force}))));

program
	.command('subtitles <id>')
	.description('Build caption pages + SRT/VTT from the narration')
	.action(
		run((id: string) => {
			const ep = loadEpisode(id);
			const m = loadManifest(id);
			if (!m) throw new PipelineError('Run narrate first.');
			buildSubtitles(ep, m);
		}),
	);

program
	.command('render <id>')
	.description('Render the episode video (master, or --preview at half resolution)')
	.option('-p, --preview', 'fast half-resolution preview')
	.action(run(async (id: string, o: {preview?: boolean}) => void (await renderEpisode(loadEpisode(id), {preview: o.preview}))));

program
	.command('frame <id>')
	.description('Render one still frame for inspection')
	.option('-s, --seconds <s>', 'time in seconds', '1')
	.option('-o, --out <file>', 'output image')
	.action(
		run(async (id: string, o: {seconds: string; out?: string}) => {
			const ep = loadEpisode(id);
			const frame = Math.round(Number(o.seconds) * ep.format.fps);
			const out = o.out ?? path.join(episodePaths(id).render, `frame-${frame}.jpg`);
			await renderEpisodeFrame(ep, frame, out, 1);
			log.ok(`Frame ${frame} → ${rel(out)}`);
		}),
	);

program.command('thumbnail <id>').description('Render the vertical and wide thumbnails').action(run(async (id: string) => void (await renderThumbnails(loadEpisode(id)))));

program
	.command('qc <id>')
	.description('Run automated quality control on the rendered master')
	.option('--min <s>', 'minimum runtime', '40')
	.option('--max <s>', 'maximum runtime', '65')
	.action(
		run(async (id: string, o: {min: string; max: string}) => {
			const r = await runQc(loadEpisode(id), {minSeconds: Number(o.min), maxSeconds: Number(o.max)});
			log.info(`Report → ${rel(episodePaths(id).qcMd)}`);
			if (!r.passed) process.exitCode = 2;
		}),
	);

program
	.command('produce <id>')
	.description(`Run the whole workflow: ${STEPS.join(' → ')}`)
	.option('-p, --preview', 'render a half-resolution preview instead of the master (skips QC)')
	.option('--skip <steps>', 'comma-separated steps to skip')
	.option('-f, --force', 'regenerate narration from scratch')
	.action(
		run(async (id: string, o: {preview?: boolean; skip?: string; force?: boolean}) => {
			const r = await produce(id, {preview: o.preview, force: o.force, skip: (o.skip?.split(',').filter(Boolean) ?? []) as Step[]});
			const p = episodePaths(id);
			log.raw('');
			log.ok(`Video      ${rel(o.preview ? p.preview : p.video)}`);
			log.ok(`Thumbnail  ${rel(path.join(p.thumbnail, 'thumbnail.jpg'))}`);
			log.ok(`Subtitles  ${rel(path.join(p.subtitles, `${id}.srt`))}`);
			if (r.qc) log.ok(`QC         ${rel(p.qcMd)} (${r.qc.passed ? 'PASSED' : 'FAILED'})`);
			if (r.qc && !r.qc.passed) process.exitCode = 2;
		}),
	);

program
	.command('voices')
	.description('List installed voices (studio house voices and Kokoro draft voices)')
	.action(
		run(() => {
			log.raw(`${style.gold('Studio (Chatterbox)')}${studioReady() ? '' : style.red('  — not installed, run npm run setup')}`);
			log.raw(listStudioVoices().map((v) => `  ${v}`).join('\n') || '  none');
			log.raw(style.gold('Draft (Kokoro)'));
			log.raw(listVoices().map((v) => `  ${v}`).join('\n') || '  none');
		}),
	);

program
	.command('voice-test')
	.description('Speak a test line with any voice')
	.option('-e, --engine <engine>', 'chatterbox | kokoro', 'chatterbox')
	.option('-v, --voice <voice>', 'studio: gb-male | gb-female | us-male | us-female | path.wav · kokoro: bm_george …', 'gb-male')
	.option('-m, --model <model>', 'chatterbox model: turbo | standard', 'turbo')
	.option('-s, --speed <speed>', 'speed multiplier', '1.0')
	.option('-t, --text <text>', 'text to speak', 'In 1995, a single trader in Singapore ran up £827 million in losses.')
	.option('-o, --out <file>', 'output wav', path.join(ROOT, 'out', 'voice-test.wav'))
	.action(
		run(async (o: {engine: 'chatterbox' | 'kokoro'; voice: string; model: 'turbo' | 'standard'; speed: string; text: string; out: string}) => {
			const voice = o.engine === 'kokoro' && o.voice === 'gb-male' ? 'bm_george' : o.voice;
			const r = await voiceTest({text: o.text, voice, speed: Number(o.speed), out: path.resolve(o.out), engine: o.engine, model: o.model});
			log.ok(`${r.duration.toFixed(2)} s → ${rel(r.file)}`);
		}),
	);

program
	.command('auditions')
	.description('Render the same line with every installed voice, to choose by ear')
	.option('-t, --text <text>', 'text', 'Barings had survived wars, panics and two centuries of history. It could not survive one trader that nobody was checking.')
	.option('--kokoro', 'also render every Kokoro draft voice')
	.action(
		run(async (o: {text: string; kokoro?: boolean}) => {
			if (studioReady())
				for (const v of listStudioVoices()) {
					const out = path.join(ROOT, 'out', 'voice-auditions', `studio-${v}.wav`);
					const r = await voiceTest({text: o.text, voice: v, speed: 1.0, out, engine: 'chatterbox'});
					log.ok(`studio ${v.padEnd(10)} ${r.duration.toFixed(2)} s → ${rel(out)}`);
				}
			if (o.kokoro || !studioReady())
				for (const v of listVoices()) {
					const out = path.join(ROOT, 'out', 'voice-auditions', `kokoro-${v}.wav`);
					const r = await voiceTest({text: o.text, voice: v, speed: 1.1, out, engine: 'kokoro', lang: v.startsWith('b') ? 'en-gb' : 'en-us'});
					log.ok(`kokoro ${v.padEnd(12)} ${r.duration.toFixed(2)} s → ${rel(out)}`);
				}
		}),
	);

program
	.command('pronounce <text>')
	.description('Show how text is normalised and phonemised (debug pronunciation)')
	.option('-e, --episode <id>', 'include the episode dictionary')
	.action(
		run((text: string, o: {episode?: string}) => {
			const ep = o.episode ? loadEpisode(o.episode) : null;
			const rows = explainPronunciation(text, ep ? dictionaryPaths(ep) : [path.join(ROOT, 'pronunciation', 'global.json')], ep ? langOf(ep) : 'en-gb');
			for (const r of rows) log.raw(`${r.display.padEnd(16)} ${style.dim('→')} ${r.spoken.padEnd(36)} ${style.dim(r.phonemes)}`);
		}),
	);

program
	.command('review <id>')
	.description('Record a human source review decision on a research claim')
	.requiredOption('-c, --claim <ids>', 'claim id(s), comma-separated, or "all"')
	.requiredOption('-s, --status <status>', 'approved | rejected | pending')
	.option('-r, --reviewer <name>', 'reviewer name', 'editor')
	.option('-n, --notes <notes>', 'notes')
	.action(
		run((id: string, o: {claim: string; status: 'approved' | 'rejected' | 'pending'; reviewer: string; notes?: string}) => {
			const ep = loadEpisode(id);
			const file = path.join(episodePaths(id).dir, ep.research.file);
			const raw = readJson<{claims: Array<{id: string; review?: Record<string, unknown>}>}>(file);
			const ids = o.claim === 'all' ? raw.claims.map((c) => c.id) : o.claim.split(',');
			for (const c of raw.claims) if (ids.includes(c.id)) c.review = {status: o.status, reviewer: o.reviewer, date: new Date().toISOString().slice(0, 10), ...(o.notes ? {notes: o.notes} : {})};
			writeJson(file, raw);
			log.ok(`Marked ${ids.join(', ')} as ${o.status}`);
		}),
	);

program
	.command('library')
	.description('Render the animation library reel (every visual type)')
	.action(
		run(async () => {
			const out = path.join(ROOT, 'out', 'library-reel.mp4');
			const total = computeTimeline(SHOWCASE, null).totalFrames;
			await renderVideo({composition: 'Library', inputProps: {episode: SHOWCASE, manifest: null, data: {}}, output: out, muted: true, onProgress: (p) => process.stdout.write(`\r  ${Math.round(p.progress * 100)}% of ${total} frames   `)});
			log.raw('');
			log.ok(`Library reel → ${rel(out)}`);
		}),
	);

program
	.command('dashboard')
	.description('Start the local production dashboard')
	.option('-p, --port <port>', 'port', '4400')
	.action(
		run(async (o: {port: string}) => {
			const {startDashboard} = await import('../dashboard/server');
			await startDashboard(Number(o.port));
		}),
	);

program
	.command('setup')
	.description('Install Python envs, download voice models, generate assets')
	.option('--no-studio', 'skip the studio voice (Chatterbox); use the Kokoro draft voice only')
	.option('--studio-standard', 'also install the standard Chatterbox model (exaggeration control, house-voice rebuilding)')
	.action(run((o: {studio?: boolean; studioStandard?: boolean}) => setup({studio: o.studio, studioStandard: o.studioStandard})));
program.command('doctor').description('Check the local environment').action(run(() => void (doctor() || (process.exitCode = 1))));

program
	.command('schema')
	.description('Regenerate schema/episode.schema.json and schema/research.schema.json')
	.action(
		run(() => {
			writeJson(path.join(SCHEMA_DIR, 'episode.schema.json'), zodToJsonSchema(Episode, {name: 'Episode', $refStrategy: 'none', target: 'jsonSchema7'}));
			writeJson(path.join(SCHEMA_DIR, 'research.schema.json'), zodToJsonSchema(Research, {name: 'Research', $refStrategy: 'none', target: 'jsonSchema7'}));
			log.ok('Wrote schema/episode.schema.json and schema/research.schema.json');
		}),
	);

program
	.command('selftest')
	.description('Fast self-checks of the engine libraries (no rendering)')
	.action(run(async () => (await import('./selftest')).selftest()));

if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
	console.error('Dependencies missing — run `npm install` first.');
	process.exit(1);
}
program.parseAsync(process.argv);
