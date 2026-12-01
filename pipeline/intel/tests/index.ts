/**
 * Test-suite registry of the retention engine. Each feature owns one suite file,
 * pipeline/intel/tests/<suite>.ts, exporting `run(check)`. Suites that do not
 * exist yet are reported as missing (not failures).
 *
 * Run all: `npm test` · focused: `npx tsx pipeline/intel/tests/run.ts <suite…>`
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {log} from '../../log';
import type {Check, SuiteRun} from './types';

export const SUITES = ['core', 'store', 'hooks', 'retention', 'scripts', 'shots', 'qc', 'render', 'packaging', 'radar', 'analytics', 'ai', 'home', 'youtube'] as const;
export type Suite = (typeof SUITES)[number];

const DIR = path.dirname(fileURLToPath(import.meta.url));

/** Run the given suites (default: all) in registry order. A crashing suite counts as one failed check. */
export async function runSuites(check: Check, only?: string[]): Promise<{ran: string[]; missing: string[]}> {
	const wanted = only?.length ? SUITES.filter((s) => only.includes(s)) : [...SUITES];
	const ran: string[] = [];
	const missing: string[] = [];
	for (const name of wanted) {
		const file = path.join(DIR, `${name}.ts`);
		if (!fs.existsSync(file)) {
			missing.push(name);
			continue;
		}
		log.step(`Intel suite: ${name}`);
		try {
			const mod = (await import(pathToFileURL(file).href)) as {run?: SuiteRun};
			if (typeof mod.run !== 'function') check(`${name} suite exports run(check)`, false, 'no exported run function');
			else await mod.run(check);
		} catch (e) {
			check(`${name} suite completed`, false, (e as Error).stack ?? String(e));
		}
		ran.push(name);
	}
	return {ran, missing};
}
