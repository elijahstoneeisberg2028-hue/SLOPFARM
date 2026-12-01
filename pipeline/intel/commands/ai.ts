/**
 * CLI commands — AI provider.
 * Registered by pipeline/intel/cli.ts:
 *   `it ai status`   configured provider, model and whether it can be used now
 *   `it ai test`     one tiny structured call (only when the provider is available; "manual" writes a brief)
 */
import type {Command} from 'commander';
import {z} from 'zod';
import {PipelineError, log, style} from '../../log';
import {run} from '../run';
import {aiStatus, generateStructured} from '../ai';

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	const ai = program.command('ai').description('AI provider: status, test');
	ai.command('status')
		.description('Show the configured AI provider and whether it is available')
		.action(
			run(() => {
				const s = aiStatus();
				log.step(`AI provider: ${s.provider}`);
				log.info(`model ${s.model} · ${s.available ? style.green('available') : style.red('unavailable')}`);
				log.info(s.reason);
			}),
		);
	ai.command('test')
		.description('Make one tiny structured call to check the provider end to end')
		.action(
			run(async () => {
				const s = aiStatus();
				if (!s.available) throw new PipelineError(`AI provider unavailable: ${s.reason}`);
				const schema = z.object({ok: z.boolean(), echo: z.string()});
				const r = await generateStructured({
					task: 'ai-test',
					system: 'You are a connectivity check. Reply with JSON only.',
					prompt: 'Return {"ok": true, "echo": "interesting trades"}.',
					schema,
					maxTokens: 2000,
					effort: 'low',
				});
				if (!r.data.ok) throw new PipelineError('The model replied but did not confirm ok=true.', [JSON.stringify(r.data)]);
				log.ok(`${r.model} answered: ${JSON.stringify(r.data)}`);
			}),
		);
}
