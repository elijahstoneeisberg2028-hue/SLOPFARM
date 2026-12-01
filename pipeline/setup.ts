/** First-run setup and environment diagnostics. */
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {MODELS, PUBLIC, ROOT, ensureDir, pythonBin} from './paths';
import {findBrowser} from './browser';
import {hasBinary} from './media';
import {PipelineError, log} from './log';

const HF = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/main';
export const DEFAULT_VOICES = ['bm_george', 'bm_fable', 'bm_lewis', 'bm_daniel', 'am_michael', 'am_fenrir', 'am_onyx', 'am_adam', 'bf_emma', 'bf_isabella', 'af_heart', 'af_bella'];

const download = async (url: string, dest: string) => {
	ensureDir(path.dirname(dest));
	const res = await fetch(url);
	if (!res.ok || !res.body) throw new PipelineError(`Download failed (${res.status}) for ${url}`);
	const tmp = `${dest}.part`;
	const out = fs.createWriteStream(tmp);
	const total = Number(res.headers.get('content-length') ?? 0);
	let got = 0;
	let last = 0;
	for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
		out.write(chunk);
		got += chunk.length;
		if (total && got - last > total / 10) {
			last = got;
			log.info(`    ${path.basename(dest)} ${Math.round((got / total) * 100)}%`);
		}
	}
	await new Promise((r) => out.end(r));
	fs.renameSync(tmp, dest);
};

const STUDIO_HF = {
	turbo: {repo: 'https://huggingface.co/ResembleAI/chatterbox-turbo/resolve/main', dir: 'chatterbox-turbo', files: ['ve.safetensors', 't3_turbo_v1.safetensors', 't3_turbo_v1.yaml', 's3gen_meanflow.safetensors', 'conds.pt', 'vocab.json', 'merges.txt', 'added_tokens.json', 'special_tokens_map.json', 'tokenizer_config.json']},
	standard: {repo: 'https://huggingface.co/ResembleAI/chatterbox/resolve/main', dir: 'chatterbox', files: ['ve.safetensors', 't3_cfg.safetensors', 's3gen.safetensors', 'tokenizer.json', 'conds.pt']},
	aligner: {repo: 'https://huggingface.co/facebook/wav2vec2-base-960h/resolve/main', dir: 'aligner', files: ['config.json', 'preprocessor_config.json', 'vocab.json', 'tokenizer_config.json', 'special_tokens_map.json', 'model.safetensors']},
};

const TORCH_VERSION = '2.7.1';
const CHATTERBOX = 'chatterbox-tts==0.1.7';

/** Find a Python between 3.10 and 3.13 (PyTorch, onnxruntime and kokoro-onnx have wheels for these). */
const findStudioPython = (): string | null => {
	const names = process.platform === 'win32' ? ['py -3.11', 'py -3.12', 'py -3.10', 'python'] : ['python3.11', 'python3.12', 'python3.10', 'python3.13', 'python3'];
	for (const n of names) {
		const [cmd, ...args] = n.split(' ');
		const r = spawnSync(cmd, [...args, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])'], {encoding: 'utf8'});
		if (r.status === 0) {
			const [maj, min] = r.stdout.trim().split('.').map(Number);
			if (maj === 3 && min >= 10 && min <= 13) return n;
		}
	}
	return null;
};

const setupStudio = async (withStandard: boolean) => {
	log.step('Studio voice (Chatterbox, local, ~3.4 GB one-time)');
	const venv = path.join(ROOT, '.venv-studio');
	const py = process.platform === 'win32' ? path.join(venv, 'Scripts', 'python.exe') : path.join(venv, 'bin', 'python');
	if (!fs.existsSync(py)) {
		const base = findStudioPython();
		if (!base) throw new PipelineError('The studio voice needs Python 3.10–3.13 (3.11 recommended). Install it, or run setup with --no-studio to use the draft voice only.');
		const [cmd, ...args] = base.split(' ');
		log.info(`Creating .venv-studio with ${base}…`);
		if (spawnSync(cmd, [...args, '-m', 'venv', venv], {stdio: 'inherit'}).status !== 0) throw new PipelineError('Could not create .venv-studio.');
	}
	// PyTorch 2.7.1 built against CUDA 12.8: the first release line with Blackwell (RTX 50-series, sm_120) kernels.
	const gpu = process.platform !== 'darwin' && spawnSync('nvidia-smi', [], {encoding: 'utf8'}).status === 0;
	const torchCheck = spawnSync(py, ['-c', 'import torch; print(torch.__version__)'], {encoding: 'utf8'});
	const torchV = torchCheck.status === 0 ? torchCheck.stdout.trim() : '';
	const torchOk = !!torchV && torchV.startsWith(TORCH_VERSION) && (!gpu || torchV.includes('+cu128'));
	if (!torchOk) {
		// The CUDA wheel is ~3 GB: use a current pip (resumable downloads), a long read timeout and an outer retry loop,
		// because a stalled stream mid-download is not retried by pip itself.
		spawnSync(py, ['-m', 'pip', 'install', '-q', '--upgrade', 'pip'], {stdio: 'inherit'});
		const canResume = (spawnSync(py, ['-m', 'pip', 'install', '--help'], {encoding: 'utf8'}).stdout ?? '').includes('--resume-retries');
		// A same-version CPU build would satisfy "torch==X", so remove a wrong build first instead of --force-reinstall (which re-downloads every dependency).
		if (torchV) spawnSync(py, ['-m', 'pip', 'uninstall', '-y', 'torch', 'torchaudio'], {stdio: 'inherit'});
		const index = process.platform === 'darwin' ? [] : ['--index-url', `https://download.pytorch.org/whl/${gpu ? 'cu128' : 'cpu'}`];
		const torchArgs = ['-m', 'pip', 'install', '--timeout', '300', '--retries', '10', ...(canResume ? ['--resume-retries', '20'] : []), `torch==${TORCH_VERSION}`, `torchaudio==${TORCH_VERSION}`, ...index];
		log.info(`Installing PyTorch ${TORCH_VERSION} (${process.platform === 'darwin' ? 'Apple' : gpu ? 'CUDA 12.8, ~3 GB download' : 'CPU'} build)${torchV ? `, replacing ${torchV}` : ''}…`);
		let ok = false;
		for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
			if (attempt > 1) log.warn(`PyTorch download failed — retrying (attempt ${attempt}/3)…`);
			ok = spawnSync(py, torchArgs, {stdio: 'inherit'}).status === 0;
		}
		if (!ok) throw new PipelineError('PyTorch installation failed (see output above). Re-run `npm run setup` — finished steps are skipped.');
	}
	if (spawnSync(py, ['-m', 'pip', 'install', '-q', '-r', path.join(ROOT, 'tts', 'requirements-studio.txt')], {stdio: 'inherit'}).status !== 0) throw new PipelineError('Studio voice packages failed to install.');
	// chatterbox-tts pins torch==2.6.0 (no Blackwell support); its other deps are in requirements-studio.txt.
	if (spawnSync(py, ['-m', 'pip', 'install', '-q', '--no-deps', CHATTERBOX], {stdio: 'inherit'}).status !== 0) throw new PipelineError('chatterbox-tts failed to install.');
	log.ok('Studio Python packages installed');
	for (const key of ['turbo', 'aligner', ...(withStandard ? ['standard'] : [])] as Array<keyof typeof STUDIO_HF>) {
		const m = STUDIO_HF[key];
		for (const f of m.files) {
			const dest = path.join(MODELS, m.dir, f);
			if (!fs.existsSync(dest)) {
				log.info(`Downloading ${m.dir}/${f}…`);
				await download(`${m.repo}/${f}`, dest);
			}
		}
	}
	log.ok('Studio models ready');
	const voices = path.join(ROOT, 'voices');
	if (!fs.existsSync(path.join(voices, 'gb-male.wav'))) {
		if (!withStandard) {
			log.warn('House voices are missing and need the standard model to rebuild: run `npm run setup -- --studio-standard`.');
		} else {
			log.info('Building house voices (synthetic; takes a few minutes)…');
			spawnSync('bash', [path.join(ROOT, 'tools', 'make_house_voices.sh')], {stdio: 'inherit'});
		}
	}
	log.ok(`House voices: ${fs.existsSync(voices) ? fs.readdirSync(voices).filter((f) => f.endsWith('.wav')).map((f) => f.replace('.wav', '')).join(', ') : 'none'}`);
};

export const setup = async (opts: {voices?: string[]; studio?: boolean; studioStandard?: boolean} = {}) => {
	log.step('Checking system tools');
	for (const bin of ['ffmpeg', 'ffprobe']) {
		if (!hasBinary(bin)) throw new PipelineError(`${bin} is not installed. Install FFmpeg (https://ffmpeg.org/download.html) and re-run setup.`);
		log.ok(`${bin} found`);
	}

	log.step('Python environment for narration');
	const venvPy = process.platform === 'win32' ? path.join(ROOT, '.venv', 'Scripts', 'python.exe') : path.join(ROOT, '.venv', 'bin', 'python');
	if (!fs.existsSync(venvPy)) {
		const base = findStudioPython();
		if (!base) throw new PipelineError('Narration needs Python 3.10–3.13 (3.11 recommended). Install it and retry.');
		const [cmd, ...args] = base.split(' ');
		log.info(`Creating virtual environment with ${base}…`);
		const r = spawnSync(cmd, [...args, '-m', 'venv', path.join(ROOT, '.venv')], {stdio: 'inherit'});
		if (r.status !== 0) throw new PipelineError('Could not create a Python virtual environment. Install Python 3.10+ and retry.');
	}
	const pip = spawnSync(venvPy, ['-m', 'pip', 'install', '-q', '-r', path.join(ROOT, 'tts', 'requirements.txt')], {stdio: 'inherit'});
	if (pip.status !== 0) throw new PipelineError('pip install failed (see output above).');
	log.ok('Python packages installed');

	log.step('Kokoro voice model (local, ~330 MB, one-time)');
	const kdir = path.join(MODELS, 'kokoro');
	for (const f of ['config.json', 'tokenizer.json']) if (!fs.existsSync(path.join(kdir, f))) await download(`${HF}/${f}`, path.join(kdir, f));
	if (!fs.existsSync(path.join(kdir, 'model.onnx'))) {
		log.info('Downloading model.onnx…');
		await download(`${HF}/onnx/model.onnx`, path.join(kdir, 'model.onnx'));
	}
	for (const v of opts.voices ?? DEFAULT_VOICES) {
		const f = path.join(kdir, 'voices', `${v}.bin`);
		if (!fs.existsSync(f)) await download(`${HF}/voices/${v}.bin`, f);
	}
	log.ok('Voice model ready');

	log.step('Studio assets (textures, sound effects, music)');
	if (!fs.existsSync(path.join(PUBLIC, 'audio', 'music', 'tension.wav')) || !fs.existsSync(path.join(PUBLIC, 'textures', 'paper.jpg'))) {
		const r = spawnSync(venvPy, [path.join(ROOT, 'tools', 'generate_assets.py'), PUBLIC], {stdio: 'inherit'});
		if (r.status !== 0) throw new PipelineError('Asset generation failed.');
	}
	log.ok('Assets ready');

	if (opts.studio !== false) await setupStudio(!!opts.studioStandard);
	else log.warn('Skipped the studio voice (--no-studio). Episodes must use "voice": {"engine": "kokoro"}.');

	log.step('Headless browser');
	log.ok(findBrowser() ? `Using ${findBrowser()}` : 'Remotion will download Chrome Headless Shell on first render.');
	log.ok('Setup complete. Try:  npm run produce -- barings-leeson');
};

export const doctor = () => {
	const rows: Array<[string, string, boolean]> = [];
	const ver = (bin: string, args = ['--version']) => {
		const r = spawnSync(bin, args, {encoding: 'utf8'});
		return r.status === 0 ? (r.stdout || r.stderr).split('\n')[0].trim() : '';
	};
	rows.push(['OS', `${os.type()} ${os.release()} (${os.arch()})`, true]);
	rows.push(['CPU / RAM', `${os.cpus().length} cores · ${(os.totalmem() / 1e9).toFixed(1)} GB`, true]);
	rows.push(['Node.js', process.version, Number(process.versions.node.split('.')[0]) >= 20]);
	const ff = ver('ffmpeg', ['-version']);
	rows.push(['FFmpeg', ff || 'missing', !!ff]);
	const py = ver(pythonBin());
	rows.push(['Python (venv)', py ? `${py} · ${pythonBin()}` : 'missing — run npm run setup', !!py]);
	const model = fs.existsSync(path.join(MODELS, 'kokoro', 'model.onnx'));
	rows.push(['Kokoro model', model ? 'installed' : 'missing — run npm run setup', model]);
	const voices = fs.existsSync(path.join(MODELS, 'kokoro', 'voices')) ? fs.readdirSync(path.join(MODELS, 'kokoro', 'voices')).length : 0;
	rows.push(['Voices', `${voices} installed`, voices > 0]);
	const studioPy = [path.join(ROOT, '.venv-studio', 'bin', 'python'), path.join(ROOT, '.venv-studio', 'Scripts', 'python.exe')].find((p) => fs.existsSync(p));
	const torchV = studioPy ? spawnSync(studioPy, ['-c', 'import torch; print(torch.__version__, "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu"))'], {encoding: 'utf8'}).stdout.trim() : '';
	rows.push(['Studio Python', studioPy ? `${torchV ? `torch ${torchV}` : 'torch missing'} · ${studioPy}` : 'missing — run npm run setup', !!studioPy && !!torchV]);
	const turbo = fs.existsSync(path.join(MODELS, 'chatterbox-turbo', 't3_turbo_v1.safetensors'));
	const standard = fs.existsSync(path.join(MODELS, 'chatterbox', 't3_cfg.safetensors'));
	rows.push(['Chatterbox', `${turbo ? 'turbo ✓' : 'turbo missing'} · ${standard ? 'standard ✓' : 'standard (optional) not installed'}`, turbo || standard]);
	const aligner = fs.existsSync(path.join(MODELS, 'aligner', 'model.safetensors'));
	rows.push(['Aligner', aligner ? 'wav2vec2 installed' : 'missing — run npm run setup', aligner]);
	const house = fs.existsSync(path.join(ROOT, 'voices')) ? fs.readdirSync(path.join(ROOT, 'voices')).filter((f) => f.endsWith('.wav')) : [];
	rows.push(['House voices', house.length ? house.map((f) => f.replace('.wav', '')).join(', ') : 'missing', house.length > 0]);
	const assets = fs.existsSync(path.join(PUBLIC, 'audio', 'music', 'tension.wav'));
	rows.push(['Studio assets', assets ? 'generated' : 'missing — run npm run setup', assets]);
	rows.push(['Browser', findBrowser() ?? 'Remotion-managed (downloads on first render)', true]);
	for (const [k, v, ok] of rows) (ok ? log.ok : log.error)(`${k.padEnd(14)} ${v}`);
	return rows.every((r) => r[2]);
};
