/**
 * Command registry of the retention engine. Each feature owns one module in
 * ./commands/ exporting `register(program)`; this file only wires them up, so
 * features can add commands in parallel without touching pipeline/cli.ts.
 */
import type {Command} from 'commander';
import * as hooks from './commands/hooks';
import * as analyze from './commands/analyze';
import * as script from './commands/script';
import * as shots from './commands/shots';
import * as qc from './commands/qc';
import * as pkg from './commands/package';
import * as story from './commands/story';
import * as analytics from './commands/analytics';
import * as ai from './commands/ai';
import * as studio from './commands/studio';
import * as youtube from './commands/youtube';

const MODULES: Array<{register: (program: Command) => void}> = [hooks, analyze, script, shots, qc, pkg, story, analytics, ai, studio, youtube];

/** Add every retention-engine command to the `it` program. */
export function registerIntelCommands(program: Command): void {
	for (const m of MODULES) m.register(program);
}
