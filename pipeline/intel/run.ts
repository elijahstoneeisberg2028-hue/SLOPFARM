/**
 * Shared CLI action wrapper: runs a command action and turns errors into
 * readable output + a non-zero exit code instead of an unhandled rejection.
 * Used by pipeline/cli.ts and every pipeline/intel/commands/* module.
 */
import {PipelineError, log, style} from '../log';

/**
 * Wrap a commander action. PipelineErrors print their message and details;
 * any other error prints its stack. Either way `process.exitCode` becomes 1.
 */
export const run =
	(fn: (...a: any[]) => Promise<unknown> | unknown) =>
	async (...args: any[]): Promise<void> => {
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
