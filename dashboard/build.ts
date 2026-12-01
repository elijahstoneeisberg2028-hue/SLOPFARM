/** Bundle the dashboard client with esbuild (React + Remotion Player + the studio compositions). */
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {ROOT} from '../pipeline/paths';
import {log} from '../pipeline/log';

const newest = (dir: string): number => {
	let t = 0;
	for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
		const p = path.join(dir, e.name);
		t = Math.max(t, e.isDirectory() ? newest(p) : fs.statSync(p).mtimeMs);
	}
	return t;
};

export const buildClient = async (force = false) => {
	const dist = path.join(ROOT, 'dashboard', 'dist');
	const out = path.join(dist, 'app.js');
	const srcTime = Math.max(newest(path.join(ROOT, 'dashboard', 'client')), newest(path.join(ROOT, 'src')));
	if (!force && fs.existsSync(out) && fs.statSync(out).mtimeMs > srcTime) return;
	log.info('Building dashboard client…');
	fs.mkdirSync(dist, {recursive: true});
	await build({
		entryPoints: [path.join(ROOT, 'dashboard', 'client', 'main.tsx')],
		bundle: true,
		outfile: out,
		format: 'esm',
		platform: 'browser',
		target: 'es2020',
		jsx: 'automatic',
		minify: true,
		sourcemap: false,
		define: {'process.env.NODE_ENV': '"production"'},
		loader: {'.json': 'json'},
		logLevel: 'error',
	});
	fs.copyFileSync(path.join(ROOT, 'dashboard', 'client', 'index.html'), path.join(dist, 'index.html'));
	fs.copyFileSync(path.join(ROOT, 'dashboard', 'client', 'styles.css'), path.join(dist, 'styles.css'));
	log.ok('Dashboard client built');
};

if (process.argv[1] && process.argv[1].endsWith('build.ts')) buildClient(true);
