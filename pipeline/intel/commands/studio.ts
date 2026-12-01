/**
 * CLI commands — Studio home.
 *   `it studio` — status overview of every episode, story, video and experiment
 */
import type {Command} from 'commander';
import {log, style} from '../../log';
import {run} from '../run';
import {studioStatus} from '../studio';

const pad = (s: string | number, n: number) => String(s).padEnd(n);

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	program
		.command('studio')
		.description('Studio overview: every episode’s stage and next action, plus story, analytics and experiment counts')
		.action(
			run(() => {
				const s = studioStatus();
				log.step(`Studio · ${s.episodes.length} episode(s)`);
				log.raw(style.dim(`  ${pad('episode', 26)}${pad('stage', 12)}${pad('ret', 6)}${pad('qc', 6)}next`));
				for (const e of s.episodes) {
					const qc = e.qc == null ? '—' : e.qc ? style.green('pass') : style.red('fail');
					log.raw(`  ${pad(e.id, 26)}${pad(e.stage, 12)}${pad(e.retentionScore ?? '—', 6)}${pad(qc, e.qc == null ? 6 : 15)}${e.next}`);
				}
				log.raw('');
				log.info(`Stories: ${s.stories.total} (${s.stories.shortlisted} shortlisted, ${s.stories.approved} approved) · Videos: ${s.analytics.videos} · Running experiments: ${s.experiments.running}`);
			}),
		);
}
