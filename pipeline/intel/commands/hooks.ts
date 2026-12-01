/**
 * CLI commands — Hook Lab.
 *   `it hooks <id>` — show the hook set with evaluations and the recommendation
 *   subcommands: `generate` (deterministic, `--ai` optional), `list`, `select <hookId>`,
 *   `add "<text>" --strategy <s>` (or `--text`), `import <file>`, `brief` (write a manual AI brief)
 */
import os from 'node:os';
import type {Command} from 'commander';
import type {HookSet, HookStrategy} from '../../../intel/schema';
import {PipelineError, log, style} from '../../log';
import {run} from '../run';
import {addHook, generateHooks, importCommand, importHooks, loadHookSet, selectHook, writeHookBrief} from '../hooks';

const pad = (s: string | number, n: number) => String(s).padEnd(n);

/** Print the ranked hook table and the recommendation. */
export function printHookSet(set: HookSet): void {
	if (!set.hooks.length) {
		log.info(`No hooks yet — run \`npm run it -- hooks ${set.episodeId} generate\`.`);
		return;
	}
	const byId = new Map(set.hooks.map((h) => [h.id, h]));
	log.raw(style.dim(`  ${pad('#', 4)}${pad('total', 7)}${pad('strategy', 15)}${pad('ok', 4)}${pad('id', 14)}text`));
	const rows = set.evaluations.length ? set.evaluations : set.hooks.map((h, i) => ({hookId: h.id, rank: i + 1, total: NaN, eligible: true, flags: []}) as never);
	for (const e of rows as HookSet['evaluations']) {
		const h = byId.get(e.hookId);
		if (!h) continue;
		const mark = set.recommendation?.hookId === h.id ? style.gold('★') : set.selection?.id === h.id ? style.green('✓') : ' ';
		const ok = e.eligible ? style.green('yes') : style.red('no ');
		const status = h.status !== 'candidate' ? style.dim(` [${h.status}]`) : '';
		const flags = e.flags?.length ? style.dim(`  ⚑ ${e.flags.map((f) => f.rule).join(', ')}`) : '';
		log.raw(`${mark} ${pad(e.rank, 4)}${pad(Number.isFinite(e.total) ? e.total : '—', 7)}${pad(h.strategy, 15)}${ok} ${pad(h.id, 14)}${h.text}${status}${flags}`);
	}
	if (set.recommendation) log.raw(`\n  ${style.gold('★ Recommended')} ${set.recommendation.hookId}: ${set.recommendation.reason}`);
	else log.warn('No eligible hook to recommend.');
	if (set.selection) log.raw(`  ${style.green('✓ Selected')} ${set.selection.id} by ${set.selection.by}${set.selection.override ? style.gold(' (override)') : ''}${set.selection.reason ? ` — ${set.selection.reason}` : ''}`);
}

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	program
		.command('hooks <id> [action] [arg]')
		.description('Hook Lab: generate | list | select <hookId> | add "<text>" | import <file> | brief')
		.option('--ai', 'also ask the configured AI provider (writes a manual brief when unavailable)')
		.option('--replace', 'replace auto-generated candidates instead of adding to them')
		.option('--text <text>', 'hook text for `add`')
		.option('--strategy <strategy>', 'hook strategy for `add` (consequence, mystery, contradiction, money, character, institutional, question, reveal, countdown, in-medias-res)')
		.option('--claims <ids>', 'comma-separated claim ids for `add` (default: derived from the text)')
		.option('--visual <text>', 'suggested opening visual for `add`')
		.option('--note <text>', 'note for `add`')
		.option('--by <name>', 'who selects', os.userInfo().username || 'editor')
		.option('--reason <text>', 'why this hook (recorded with the selection)')
		.option('--create-version', 'with `select`: create a script version that opens with the hook')
		.action(
			run(async (id: string, action: string | undefined, arg: string | undefined, o: {ai?: boolean; replace?: boolean; text?: string; strategy?: string; claims?: string; visual?: string; note?: string; by?: string; reason?: string; createVersion?: boolean}) => {
				switch (action ?? 'list') {
					case 'generate': {
						log.step(`Hooks · ${id}`);
						printHookSet(await generateHooks(id, {ai: o.ai, replace: o.replace}));
						return;
					}
					case 'list':
					case 'show':
						printHookSet(loadHookSet(id));
						return;
					case 'select': {
						if (!arg) throw new PipelineError('Usage: it hooks <id> select <hookId> [--reason "…"] [--create-version]');
						const r = selectHook(id, arg, {by: o.by, reason: o.reason, createVersion: o.createVersion});
						log.ok(`Selected ${arg}${r.set.selection?.override ? ' (overrides the recommendation)' : ''}.`);
						if (r.versionId) log.ok(`Script version ${r.versionId} created.`);
						printHookSet(r.set);
						return;
					}
					case 'add': {
						const text = o.text ?? arg;
						if (!text || !o.strategy) throw new PipelineError('Usage: it hooks <id> add "<text>" --strategy <strategy> [--claims C01,C02]');
						const set = addHook(id, {text, strategy: o.strategy as HookStrategy, claims: o.claims ? o.claims.split(/[,\s]+/).filter(Boolean) : undefined, visual: o.visual, note: o.note, source: 'editor'});
						log.ok('Hook added.');
						printHookSet(set);
						return;
					}
					case 'import': {
						if (!arg) throw new PipelineError(`Usage: ${importCommand(id)}`);
						printHookSet(importHooks(id, arg));
						return;
					}
					case 'brief': {
						const file = writeHookBrief(id);
						log.ok(`Brief written: ${file}`);
						log.info(`Import the reply with: ${importCommand(id)}`);
						return;
					}
					default:
						throw new PipelineError(`Unknown hooks action "${action}".`, ['Actions: generate, list, select <hookId>, add "<text>", import <file>, brief']);
				}
			}),
		);
}
