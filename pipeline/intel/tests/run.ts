/**
 * Focused test runner: `npx tsx pipeline/intel/tests/run.ts [suite…]`
 * Runs the named retention-engine suites (default: all), prints ✓/✗ per check
 * and exits 1 when any check fails.
 */
import {log} from '../../log';
import {SUITES, runSuites} from './index';
import type {Check} from './types';

const main = async () => {
	const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
	const unknown = args.filter((a) => !(SUITES as readonly string[]).includes(a));
	if (unknown.length) {
		log.error(`Unknown suite(s): ${unknown.join(', ')} — available: ${SUITES.join(', ')}`);
		process.exit(1);
	}
	let passed = 0;
	let failed = 0;
	const check: Check = (name, cond, detail = '') => {
		if (cond) {
			passed++;
			log.ok(name);
		} else {
			failed++;
			log.error(`${name}${detail ? ` ${detail}` : ''}`);
		}
	};
	const r = await runSuites(check, args);
	log.raw('');
	if (r.missing.length) log.warn(`Not yet implemented: ${r.missing.join(', ')}`);
	log.raw(`${passed} passed, ${failed} failed · suites run: ${r.ran.join(', ') || 'none'}`);
	process.exit(failed ? 1 : 0);
};

main().catch((e) => {
	log.error((e as Error).stack ?? String(e));
	process.exit(1);
});
