/**
 * CLI commands — Script versions.
 * Registered by pipeline/intel/cli.ts:
 *   `it script <id> list`                         versions with origin, status, seconds, fact check, active marker
 *   `it script <id> show <v>`                     one version: scenes, claims, changes, fact check
 *   `it script <id> snapshot [--label <t>]`       capture episode.json as a version (deduplicated)
 *   `it script <id> variant <mode> [--target <s>] [--base <v>] [--ai]`   compress|suspense|clarity|visual|drama
 *   `it script <id> approve <v> [--by <name>] [--note <t>]`             approved versions are immutable
 *   `it script <id> apply <v>`                    write into episode.json (current script snapshotted first)
 *   `it script <id> diff <a> <b>`                 per-scene word diff, metrics delta, fact diff
 *   `it script <id> brief <mode> [--target <s>] [--base <v>]`          write a manual AI brief
 *   `it script <id> import <file> [--label <t>] [--base <v>]`          import an assistant's JSON reply
 */
import fs from 'node:fs';
import os from 'node:os';
import type {Command} from 'commander';
import type {FactDiff, ScriptVersion} from '../../../intel/schema';
import {stripMarkup} from '../../../intel/text';
import {PipelineError, log, style} from '../../log';
import {run} from '../run';
import {
	applyVersion,
	approveVersion,
	currentVersionId,
	diffVersions,
	getVersion,
	importVersion,
	listVersions,
	makeVariant,
	snapshotEpisode,
	writeVariantBrief,
} from '../scripts';

const MODES = ['compress', 'suspense', 'clarity', 'visual', 'drama'] as const;
type Mode = (typeof MODES)[number];

const fmtSec = (n: number | undefined) => (n == null ? '—' : `${n.toFixed(1)} s`);

function printFactCheck(fc: FactDiff | undefined): void {
	if (!fc) return log.info(style.dim('fact check: not run'));
	if (fc.ok) log.ok(`fact check passed — ${fc.added.length} added, ${fc.removed.length} removed, ${fc.droppedClaims.length} claim(s) dropped`);
	else log.error(`fact check FAILED — ${fc.unsupported.length} unsupported fact(s)`);
	for (const f of fc.unsupported) log.raw(`      ${style.red('•')} ${f.sceneId ?? '?'}: ${f.kind} "${f.value}"`);
	for (const f of fc.added) log.info(`  + ${f.kind} "${f.value}"${f.sceneId ? ` (${f.sceneId})` : ''}`);
	for (const f of fc.removed) log.info(`  − ${f.kind} "${f.value}"${f.sceneId ? ` (${f.sceneId})` : ''}`);
	if (fc.droppedClaims.length) log.info(`  claims no longer cited: ${fc.droppedClaims.join(', ')}`);
	for (const n of fc.notes) log.info(style.dim(`  note: ${n}`));
}

function printVersion(v: ScriptVersion): void {
	log.step(`${v.id} — ${v.label}`);
	log.info(`${v.origin} · ${v.status}${v.approval ? ` by ${v.approval.by} ${v.approval.at}` : ''} · created ${v.createdAt} by ${v.createdBy}${v.parentId ? ` · parent ${v.parentId}` : ''}`);
	log.info(`words ${v.metrics?.words ?? '—'} · est ${fmtSec(v.metrics?.estSeconds)} · actual ${fmtSec(v.metrics?.actualSeconds)}${v.targetSeconds ? ` · target ${v.targetSeconds} s` : ''}`);
	for (const s of v.scenes) {
		log.raw(`  ${style.gold(s.sceneId.padEnd(16))} ${style.dim((s.role ?? '').padEnd(12))} ${stripMarkup(s.narration) || style.dim('(silent)')}`);
		if (s.claims.length) log.raw(`  ${''.padEnd(29)}${style.dim(`claims ${s.claims.join(', ')}`)}`);
		if (s.note) log.raw(`  ${''.padEnd(29)}${style.dim(`note: ${s.note}`)}`);
	}
	if (v.changes.length) {
		log.info(style.bold('changes'));
		for (const c of v.changes) log.info(`  · ${c}`);
	}
	printFactCheck(v.factCheck);
}

const asMode = (m: string): Mode => {
	if (!(MODES as readonly string[]).includes(m)) throw new PipelineError(`Unknown mode "${m}" — use ${MODES.join(', ')}.`);
	return m as Mode;
};

const need = (x: string | undefined, what: string): string => {
	if (!x) throw new PipelineError(`Missing ${what}.`);
	return x;
};

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	program
		.command('script <id> [action] [args...]')
		.description('Script versions: list | show <v> | snapshot | variant <mode> | approve <v> | apply <v> | diff <a> <b> | brief <mode> | import <file>')
		.option('--target <seconds>', 'target runtime for compress (default: recommended format midpoint)')
		.option('--base <versionId>', 'base version for a variant (default: the current episode script)')
		.option('--ai', 'generate the variant with the configured AI provider (fact-checked)')
		.option('--by <name>', 'approver name', os.userInfo().username || 'editor')
		.option('--note <text>', 'approval note')
		.option('--label <text>', 'label for snapshot/import')
		.action(
			run(async (id: string, action: string | undefined, args: string[], opts: {target?: string; base?: string; ai?: boolean; by: string; note?: string; label?: string}) => {
				const act = action ?? 'list';
				const target = opts.target ? Number(opts.target) : undefined;
				if (opts.target && !(target! > 0)) throw new PipelineError(`--target must be a positive number of seconds (got "${opts.target}").`);
				switch (act) {
					case 'list': {
						const ix = listVersions(id);
						const current = currentVersionId(id);
						if (!ix.versions.length) return log.info('No script versions yet — run `it script <id> snapshot`.');
						log.step(`Script versions of ${id}`);
						for (const e of ix.versions) {
							let fc = '?';
							let actual: number | undefined;
							try {
								const v = getVersion(id, e.id);
								fc = v.factCheck ? (v.factCheck.ok ? style.green('facts ok') : style.red(`${v.factCheck.unsupported.length} unsupported`)) : '—';
								actual = v.metrics?.actualSeconds;
							} catch {
								fc = style.red('unreadable');
							}
							const mark = e.id === current ? style.gold('●') : e.id === ix.activeId ? style.dim('○') : ' ';
							log.raw(`  ${mark} ${e.id.padEnd(16)} ${e.status.padEnd(9)} ${fmtSec(e.estSeconds).padStart(7)} ${fmtSec(actual).padStart(7)}  ${fc}  ${style.dim(e.label)}`);
						}
						log.info(style.dim('● = identical to episode.json · ○ = last applied'));
						return;
					}
					case 'show':
						return printVersion(getVersion(id, need(args[0], 'version id')));
					case 'snapshot': {
						const v = snapshotEpisode(id, {label: opts.label, createdBy: 'editor'});
						return log.ok(`Snapshot ${v.id} (${fmtSec(v.metrics?.estSeconds)})`);
					}
					case 'variant': {
						const v = await makeVariant(id, asMode(need(args[0], 'mode')), {baseVersionId: opts.base ?? null, targetSeconds: target, ai: !!opts.ai});
						return printVersion(v);
					}
					case 'approve': {
						const v = approveVersion(id, need(args[0], 'version id'), opts.by, opts.note);
						return log.ok(`Approved ${v.id} by ${v.approval?.by} — it is now immutable.`);
					}
					case 'apply': {
						const r = applyVersion(id, need(args[0], 'version id'), {by: opts.by});
						return log.ok(`Applied ${r.applied}; previous script kept as ${r.backupVersionId}. Re-run narration before rendering.`);
					}
					case 'diff': {
						const d = diffVersions(id, need(args[0], 'version a'), need(args[1], 'version b'));
						log.step(`${d.a.id} → ${d.b.id}: words ${d.metrics.words >= 0 ? '+' : ''}${d.metrics.words}, est ${d.metrics.estSeconds >= 0 ? '+' : ''}${d.metrics.estSeconds} s`);
						for (const s of d.scenes) {
							if (!s.changed) continue;
							log.raw(`  ${style.gold(s.sceneId)}`);
							log.raw(`    ${style.red('−')} ${s.a == null ? style.dim('(absent)') : stripMarkup(s.a)}`);
							log.raw(`    ${style.green('+')} ${s.b == null ? style.dim('(absent)') : stripMarkup(s.b)}`);
						}
						return printFactCheck(d.factDiff);
					}
					case 'brief': {
						const file = writeVariantBrief(id, asMode(need(args[0], 'mode')), {targetSeconds: target, baseVersionId: opts.base ?? null});
						return log.ok(`Brief written: ${file}`);
					}
					case 'import': {
						const file = need(args[0], 'file');
						let data: unknown;
						try {
							data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
						} catch (e) {
							throw new PipelineError(`Cannot read ${file} as JSON.`, [(e as Error).message]);
						}
						return printVersion(importVersion(id, data, {label: opts.label, parentId: opts.base ?? null}));
					}
					default:
						throw new PipelineError(`Unknown script action "${act}" — use list, show, snapshot, variant, approve, apply, diff, brief or import.`);
				}
			}),
		);
}
