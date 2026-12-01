import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EPISODES = path.join(ROOT, 'episodes');
export const ARCHIVE = path.join(ROOT, 'archive');
export const TEMPLATES = path.join(ROOT, 'templates');
export const PUBLIC = path.join(ROOT, 'public');
export const CACHE = path.join(ROOT, '.cache');
export const PRONUNCIATION = path.join(ROOT, 'pronunciation');
export const MODELS = path.join(ROOT, 'models');
export const SCHEMA_DIR = path.join(ROOT, 'schema');

export const episodePaths = (id: string) => {
	const dir = path.join(EPISODES, id);
	return {
		dir,
		episode: path.join(dir, 'episode.json'),
		research: path.join(dir, 'research.json'),
		researchMd: path.join(dir, 'research.md'),
		sourcesHtml: path.join(dir, 'sources.html'),
		scriptMd: path.join(dir, 'script.md'),
		pronunciation: path.join(dir, 'pronunciation.json'),
		data: path.join(dir, 'data'),
		assets: path.join(dir, 'assets'),
		audio: path.join(dir, 'audio'),
		narrationDir: path.join(dir, 'audio', 'narration'),
		audioCache: path.join(dir, 'audio', 'cache'),
		manifest: path.join(dir, 'audio', 'narration.json'),
		subtitles: path.join(dir, 'subtitles'),
		thumbnail: path.join(dir, 'thumbnail'),
		render: path.join(dir, 'render'),
		frames: path.join(dir, 'render', 'frames'),
		video: path.join(dir, 'render', `${id}.mp4`),
		preview: path.join(dir, 'render', `${id}-preview.mp4`),
		renderReport: path.join(dir, 'render', 'render-report.json'),
		qcJson: path.join(dir, 'render', 'qc-report.json'),
		qcMd: path.join(dir, 'render', 'qc-report.md'),
	};
};

export const pythonBin = () => {
	const win = path.join(ROOT, '.venv', 'Scripts', 'python.exe');
	const nix = path.join(ROOT, '.venv', 'bin', 'python');
	if (fs.existsSync(nix)) return nix;
	if (fs.existsSync(win)) return win;
	return process.platform === 'win32' ? 'python' : 'python3';
};

export const ensureDir = (p: string) => fs.mkdirSync(p, {recursive: true});

export const readJson = <T = unknown>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
export const writeJson = (p: string, v: unknown) => {
	ensureDir(path.dirname(p));
	fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
};

export const rel = (p: string) => path.relative(ROOT, p) || '.';
