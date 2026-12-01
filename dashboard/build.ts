/**
 * Bundle the dashboard client with esbuild (React + Remotion Player + the studio compositions)
 * and concatenate styles.css with every .css file under dashboard/client/sections into dist/styles.css.
 */
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {ROOT} from '../pipeline/paths';
import {log} from '../pipeline/log';

const newest = (dir: string): number => {
	let t = 0;
	if (!fs.existsSync(dir)) return t;
	for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
		const p = path.join(dir, e.name);
		t = Math.max(t, e.isDirectory() ? newest(p) : fs.statSync(p).mtimeMs);
	}
	return t;
};

/** Every .css file under dir, as sorted forward-slash paths relative to ROOT. */
const cssFiles = (dir: string): string[] => {
	if (!fs.existsSync(dir)) return [];
	const out: string[] = [];
	const walk = (d: string) => {
		for (const e of fs.readdirSync(d, {withFileTypes: true})) {
			const p = path.join(d, e.name);
			if (e.isDirectory()) walk(p);
			else if (e.name.endsWith('.css')) out.push(path.relative(ROOT, p).split(path.sep).join('/'));
		}
	};
	walk(dir);
	return out.sort();
};

/** dist/styles.css = client/styles.css + each section stylesheet, each prefixed with a path comment. */
const bundleStyles = (client: string): string =>
	[fs.readFileSync(path.join(client, 'styles.css'), 'utf8'), ...cssFiles(path.join(client, 'sections')).map((rel) => `/* ${rel} */\n${fs.readFileSync(path.join(ROOT, rel), 'utf8')}`)].join('\n');

/** Build the client into dashboard/dist unless it is newer than dashboard/client, src and intel (or force). */
export const buildClient = async (force = false) => {
	const dist = path.join(ROOT, 'dashboard', 'dist');
	const out = path.join(dist, 'app.js');
	const client = path.join(ROOT, 'dashboard', 'client');
	const srcTime = Math.max(newest(client), newest(path.join(ROOT, 'src')), newest(path.join(ROOT, 'intel')));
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
	fs.writeFileSync(path.join(dist, 'styles.css'), bundleStyles(client));
	log.ok('Dashboard client built');
};

if (process.argv[1] && process.argv[1].endsWith('build.ts')) buildClient(true);
