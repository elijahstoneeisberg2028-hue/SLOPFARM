/**
 * Narration step. Two local engines:
 *   chatterbox — studio-quality natural voice (Python env `.venv-studio`), with
 *                forced-alignment word timings and speech-recognition verification
 *   kokoro     — fast draft voice (Python env `.venv`), model-reported timings
 * Recorded narration can be imported per scene or for the whole episode.
 * Writes the narration manifest with word timings and subtitle emphasis.
 */
import {spawn, spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {Episode} from '../src/schema/episode';
import type {NarrationManifest, NarrationScene, WordTiming} from '../src/lib/types';
import {addPhraseSpans, emphasisFor, parseMarkup} from '../src/lib/markup';
import {CACHE, MODELS, PRONUNCIATION, ROOT, ensureDir, episodePaths, pythonBin, readJson, writeJson} from './paths';
import {PipelineError, log} from './log';

export const VOICES_DIR = path.join(ROOT, 'voices');

export const studioPython = (): string | null => {
	const nix = path.join(ROOT, '.venv-studio', 'bin', 'python');
	const win = path.join(ROOT, '.venv-studio', 'Scripts', 'python.exe');
	return fs.existsSync(nix) ? nix : fs.existsSync(win) ? win : null;
};

export const studioReady = () =>
	!!studioPython() && fs.existsSync(path.join(MODELS, 'aligner', 'model.safetensors')) && (fs.existsSync(path.join(MODELS, 'chatterbox-turbo', 't3_turbo_v1.safetensors')) || fs.existsSync(path.join(MODELS, 'chatterbox', 't3_cfg.safetensors')));

export const dictionaryPaths = (ep: Episode): string[] =>
	ep.voice.pronunciation.map((name) => (name === 'episode' ? episodePaths(ep.id).pronunciation : path.join(PRONUNCIATION, `${name}.json`)));

export const langOf = (ep: Episode) => (ep.meta.language.toLowerCase().startsWith('en-us') ? 'en-us' : 'en-gb');

/** Effective voice settings with per-engine defaults. */
export const voiceSettings = (ep: Episode) => {
	const engine = ep.voice.engine;
	const voice = ep.voice.voice ?? (engine === 'kokoro' ? 'bm_george' : 'gb-male');
	const speed = ep.voice.speed ?? (engine === 'kokoro' ? 1.1 : 1.0);
	return {engine, voice, speed};
};

/** Resolve a Chatterbox voice: a house voice id (voices/<id>.wav) or a reference audio path. */
export const resolveStudioVoice = (ep: Episode, voice: string): string => {
	const isPath = /\.(wav|mp3|flac|ogg|m4a)$/i.test(voice) || voice.includes('/');
	const candidates = isPath ? [path.join(episodePaths(ep.id).dir, voice), path.join(ROOT, voice)] : [path.join(VOICES_DIR, `${voice}.wav`)];
	const hit = candidates.find((c) => fs.existsSync(c));
	if (!hit) throw new PipelineError(`Studio voice "${voice}" not found. House voices: ${listStudioVoices().join(', ') || 'none — run npm run setup'}; or give a path to a reference .wav (5–20 s of clean speech).`);
	return hit;
};

/** Read a text file with line endings normalised, so hashes do not depend on git's CRLF checkout on Windows. */
const readText = (f: string) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

/** Python subprocess env: UTF-8 stdio so IPA phonemes and currency symbols survive Windows code pages. */
export const PY_ENV = {PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1'} as const;

const fileHash = (f: string) => (fs.existsSync(f) ? crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12) : 'none');

/** Bump when the narration engine's output format changes, to invalidate manifests. */
const ENGINE_VERSION = 3;

/** Changes to how text becomes speech (numbers, abbreviations, sentence splitting) must re-voice scenes whose script is unchanged. */
let textRules: string | undefined;
const textRulesHash = () =>
	(textRules ??= crypto
		.createHash('sha1')
		.update(['normalize.py', 'text.py'].map((f) => (fs.existsSync(path.join(ROOT, 'tts', 'it_tts', f)) ? readText(path.join(ROOT, 'tts', 'it_tts', f)) : '')).join('\n'))
		.digest('hex'));

const sceneHash = (ep: Episode, text: string, audioFile?: string) => {
	const v = voiceSettings(ep);
	const voiceId = v.engine === 'chatterbox' ? (() => {
		try {
			return fileHash(resolveStudioVoice(ep, v.voice));
		} catch {
			return v.voice;
		}
	})() : v.voice;
	const engineParams = v.engine === 'chatterbox' ? [ep.voice.model, ep.voice.exaggeration, ep.voice.cfgWeight, ep.voice.temperature, ep.voice.seed, ep.voice.verify] : [];
	return crypto
		.createHash('sha1')
		.update(
			JSON.stringify([
				ENGINE_VERSION,
				text,
				v.engine,
				voiceId,
				v.speed,
				engineParams,
				ep.voice.sentencePause,
				ep.voice.pronunciation,
				audioFile ?? '',
				fs.existsSync(episodePaths(ep.id).pronunciation) ? readText(episodePaths(ep.id).pronunciation) : '',
				readText(path.join(PRONUNCIATION, 'global.json')),
			]),
		)
		.digest('hex')
		.slice(0, 16);
};

export interface NarrateOptions {
	force?: boolean;
	onProgress?: (p: {scene: string; index: number; total: number; sentence?: number; sentences?: number}) => void;
}

const runPython = (python: string, args: string[], onEvent?: (e: Record<string, unknown>) => void): Promise<void> =>
	new Promise((resolve, reject) => {
		const child = spawn(python, ['-m', 'it_tts', ...args], {cwd: path.join(ROOT, 'tts'), env: {...process.env, ...PY_ENV, PYTHONUNBUFFERED: '1', TQDM_DISABLE: '1', TRANSFORMERS_VERBOSITY: 'error'}});
		let err = '';
		let buf = '';
		child.stdout.on('data', (d: Buffer) => {
			buf += d.toString();
			let i;
			while ((i = buf.indexOf('\n')) >= 0) {
				const line = buf.slice(0, i).trim();
				buf = buf.slice(i + 1);
				if (line.startsWith('{')) {
					try {
						onEvent?.(JSON.parse(line));
					} catch {
						/* ignore */
					}
				}
			}
		});
		child.stderr.on('data', (d: Buffer) => (err += d.toString()));
		child.on('error', (e) => reject(new PipelineError(`Could not start Python (${python}): ${e.message}. Run "npm run setup".`)));
		child.on('close', (code) => (code === 0 ? resolve() : reject(new PipelineError('Narration engine failed.', err.trim().split('\n').filter((l) => !/warn/i.test(l)).slice(-12)))));
	});

/** Convert any imported audio to 24 kHz mono WAV with ffmpeg. */
const importAudio = (src: string, dst: string) => {
	ensureDir(path.dirname(dst));
	const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-ac', '1', '-ar', '24000', '-c:a', 'pcm_s16le', dst]);
	if (r.status !== 0) throw new PipelineError(`Could not convert imported audio ${src}`, [r.stderr.toString()]);
};

type SceneResult = {duration: number; timing: string; words: WordTiming[]; verification?: Array<{text: string; cer?: number; attempts?: number; heard?: string; cached?: boolean}>};

export const narrate = async (ep: Episode, opts: NarrateOptions = {}): Promise<NarrationManifest> => {
	const p = episodePaths(ep.id);
	const v = voiceSettings(ep);
	const needsVoice = ep.scenes.some((s) => !s.audioFile && s.narration.trim());
	const useStudio = v.engine === 'chatterbox' || (v.engine === 'import' && studioReady());
	if (v.engine === 'chatterbox' && needsVoice && !studioReady())
		throw new PipelineError('The studio voice (Chatterbox) is not installed. Run "npm run setup", or set "voice": {"engine": "kokoro"} for the draft voice.');
	if (v.engine === 'kokoro' && needsVoice && !fs.existsSync(path.join(MODELS, 'kokoro', 'model.onnx')))
		throw new PipelineError('The Kokoro voice model is not installed. Run "npm run setup" first.');
	const reference = v.engine === 'chatterbox' ? resolveStudioVoice(ep, v.voice) : null;
	if (opts.force) fs.rmSync(p.audioCache, {recursive: true, force: true});
	ensureDir(p.narrationDir);

	const previous: NarrationManifest | null = fs.existsSync(p.manifest) ? readJson(p.manifest) : null;
	const jobScenes: Array<Record<string, unknown>> = [];
	const meta = ep.scenes.map((s) => {
		const {plain, spans} = parseMarkup(s.narration);
		const allSpans = addPhraseSpans(plain, s.captions.emphasis, spans);
		const hash = sceneHash(ep, plain, s.audioFile);
		const out = path.join(p.narrationDir, `${s.id}.wav`);
		const prev = previous?.scenes.find((x) => x.id === s.id);
		// Text-rule changes re-voice a scene when it is narrated again, without marking existing narration stale elsewhere.
		const rulesOk = !prev?.file || prev.source === 'import' || prev.textRules === textRulesHash();
		const reusable = !opts.force && prev && prev.hash === hash && rulesOk && (prev.file === null || fs.existsSync(path.join(p.dir, prev.file)));
		if (!reusable) {
			if (s.audioFile || v.engine === 'import') {
				const src = path.join(p.dir, s.audioFile ?? `audio/import/${s.id}.wav`);
				if (!fs.existsSync(src)) throw new PipelineError(`Scene "${s.id}": imported audio ${path.relative(p.dir, src)} not found.`);
				importAudio(src, out);
				jobScenes.push({id: s.id, text: plain, out, importAudio: out});
			} else jobScenes.push({id: s.id, text: plain, out});
		}
		return {scene: s, plain, spans: allSpans, hash, out, prev: reusable ? prev : undefined};
	});

	let results: Record<string, SceneResult> = {};
	if (jobScenes.length) {
		const engineName = useStudio ? `Chatterbox ${ep.voice.model} · voice ${v.voice}` : `Kokoro · ${v.voice}`;
		log.info(`Synthesising ${jobScenes.length} scene(s) with ${engineName} @ ${v.speed}×…`);
		const base = {speed: v.speed, lang: langOf(ep), sentencePause: ep.voice.sentencePause, dictionaries: dictionaryPaths(ep), cacheDir: p.audioCache, scenes: jobScenes};
		const job = useStudio
			? {...base, model: ep.voice.model, reference, exaggeration: ep.voice.exaggeration, cfgWeight: ep.voice.cfgWeight, temperature: ep.voice.temperature, seed: ep.voice.seed, verify: ep.voice.verify}
			: {...base, voice: v.voice};
		ensureDir(path.join(CACHE, 'jobs'));
		const jobPath = path.join(CACHE, 'jobs', `${ep.id}-narration.json`);
		const outPath = path.join(CACHE, 'jobs', `${ep.id}-narration.out.json`);
		writeJson(jobPath, job);
		let current = {scene: '', index: 0, total: jobScenes.length};
		await runPython(useStudio ? studioPython()! : pythonBin(), [useStudio ? 'studio' : 'synth', '--job', jobPath, '--out', outPath], (e) => {
			if (e.event === 'scene') {
				current = {scene: String(e.id), index: Number(e.index), total: Number(e.total)};
				opts.onProgress?.(current);
				log.info(`  voice ▸ ${e.id}`);
			} else if (e.event === 'sentence') opts.onProgress?.({...current, sentence: Number(e.index), sentences: Number(e.total)});
		});
		const res = readJson<{scenes: Array<{id: string} & SceneResult>}>(outPath);
		results = Object.fromEntries(res.scenes.map((s) => [s.id, s]));
		for (const s of res.scenes)
			for (const vr of s.verification ?? [])
				if (!vr.cached && (vr.cer ?? 0) > 0.2) log.warn(`Check "${s.id}": "${vr.text}" was heard as "${vr.heard}" (${Math.round((vr.cer ?? 0) * 100)}% different after ${vr.attempts} attempts)`);
	} else log.ok('All scenes already narrated (cache hit).');

	const scenes: NarrationScene[] = meta.map((m) => {
		if (m.prev) return m.prev;
		const r = results[m.scene.id];
		const silent = !r || r.duration === 0;
		return {
			id: m.scene.id,
			file: silent ? null : path.relative(p.dir, m.out).split(path.sep).join('/'),
			duration: silent ? 0 : r.duration,
			hash: m.hash,
			source: silent ? 'silent' : m.scene.audioFile || v.engine === 'import' ? 'import' : useStudio ? 'chatterbox' : 'kokoro',
			text: m.plain,
			timing: (silent ? 'none' : r.timing) as NarrationScene['timing'],
			words: silent ? [] : r.words.map((w) => ({...w, emphasis: emphasisFor(w.charStart, w.charEnd, m.spans)})),
			verification: r?.verification?.map((x) => ({text: x.text, cer: x.cer ?? null, attempts: x.attempts ?? null})),
			textRules: textRulesHash(),
		};
	});
	// Remove stale narration files for scenes that no longer exist.
	for (const f of fs.readdirSync(p.narrationDir)) if (!scenes.some((s) => s.file?.endsWith(`/${f}`))) fs.rmSync(path.join(p.narrationDir, f));

	const manifest: NarrationManifest = {version: 1, episodeId: ep.id, engine: useStudio ? 'chatterbox' : v.engine, voice: v.voice, speed: v.speed, generatedAt: new Date().toISOString(), scenes};
	writeJson(p.manifest, manifest);
	const total = scenes.reduce((a, s) => a + s.duration, 0);
	log.ok(`Narration ready: ${scenes.filter((s) => s.file).length} scenes, ${total.toFixed(1)} s of speech.`);
	return manifest;
};

/** True when the manifest matches the current narration text/voice settings. */
export const manifestIsCurrent = (ep: Episode, manifest: NarrationManifest | null): {current: boolean; stale: string[]} => {
	if (!manifest) return {current: false, stale: ep.scenes.map((s) => s.id)};
	const stale = ep.scenes
		.filter((s) => {
			const m = manifest.scenes.find((x) => x.id === s.id);
			return !m || m.hash !== sceneHash(ep, parseMarkup(s.narration).plain, s.audioFile);
		})
		.map((s) => s.id);
	return {current: stale.length === 0, stale};
};

export const loadManifest = (id: string): NarrationManifest | null => {
	const p = episodePaths(id).manifest;
	return fs.existsSync(p) ? readJson(p) : null;
};

/** Synthesise a one-off voice test (dashboard + CLI). */
export const voiceTest = async (o: {text: string; voice: string; speed: number; out: string; lang?: string; engine?: 'kokoro' | 'chatterbox'; model?: 'turbo' | 'standard'; exaggeration?: number}) => {
	ensureDir(path.dirname(o.out));
	let duration = 0;
	const onEvent = (e: Record<string, unknown>) => {
		if (e.event === 'done') duration = Number(e.duration);
	};
	if (o.engine === 'chatterbox') {
		if (!studioReady()) throw new PipelineError('The studio voice is not installed. Run "npm run setup".');
		const ref = /\.(wav|mp3|flac)$/i.test(o.voice) ? path.resolve(ROOT, o.voice) : path.join(VOICES_DIR, `${o.voice}.wav`);
		if (!fs.existsSync(ref)) throw new PipelineError(`Studio voice "${o.voice}" not found.`);
		await runPython(studioPython()!, ['studio-say', '--text', o.text, '--reference', ref, '--model', o.model ?? 'turbo', '--speed', String(o.speed), '--exaggeration', String(o.exaggeration ?? 0.5), '--out', o.out], onEvent);
	} else await runPython(pythonBin(), ['say', '--text', o.text, '--voice', o.voice, '--speed', String(o.speed), '--lang', o.lang ?? 'en-gb', '--out', o.out], onEvent);
	return {file: o.out, duration};
};

/** Show how text will be normalised and pronounced. */
export const explainPronunciation = (text: string, dicts: string[], lang = 'en-gb'): Array<{display: string; spoken: string; phonemes: string}> => {
	const args = ['-m', 'it_tts', 'explain', '--text', text, '--lang', lang, ...dicts.flatMap((d) => ['--dict', d])];
	const r = spawnSync(pythonBin(), args, {cwd: path.join(ROOT, 'tts'), encoding: 'utf8', env: {...process.env, ...PY_ENV}});
	if (r.status !== 0) throw new PipelineError('Pronunciation check failed', [r.stderr.slice(-800)]);
	return JSON.parse(r.stdout);
};

/** Kokoro draft voices. */
export const listVoices = (): string[] => {
	const dir = path.join(MODELS, 'kokoro', 'voices');
	return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.bin')).map((f) => f.replace(/\.bin$/, '')).sort() : [];
};

/** Chatterbox house voices (synthetic reference clips in voices/). */
export const listStudioVoices = (): string[] =>
	fs.existsSync(VOICES_DIR) ? fs.readdirSync(VOICES_DIR).filter((f) => f.endsWith('.wav')).map((f) => f.replace(/\.wav$/, '')).sort() : [];
