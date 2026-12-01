/**
 * CLI commands — Packaging.
 *   `it package <id> [--ai] [--no-covers]` — title options, cover frames, thumbnail concepts, loop check
 *   `it package <id> list` — show the prepared packaging
 *   `it package <id> select title|cover|thumbnail <optionId> [--reason …]`
 *   `it package <id> add-title --text "…" --strategy <s> [--claims C01,C02]`
 *   `it package <id> import-titles <file.json>` — import AI/brief titles (fact-checked)
 *   `it loop <id>` — loop-ending analysis
 *   `it publish <id>` — assemble the publish kit in lab/publish/
 */
import fs from 'node:fs';
import os from 'node:os';
import type {Command} from 'commander';
import {TitleStrategy, type LoopAnalysis, type Packaging} from '../../../intel/schema';
import {PipelineError, log, style} from '../../log';
import {rel} from '../../paths';
import {run} from '../run';
import {addTitle, analyzeLoop, importTitles, loadPackaging, packagingRecommendations, preparePackaging, preparePublish, selectPackaging} from '../packaging';

const pad = (s: string | number, n: number) => String(s).padEnd(n);

/** Print ranked titles, covers, thumbnail concepts, selections and the loop verdict. */
export function printPackaging(pkg: Packaging): void {
	if (!pkg.titles.length && !pkg.covers.length) {
		log.info(`No packaging yet — run \`npm run it -- package ${pkg.episodeId}\`.`);
		return;
	}
	const rec = packagingRecommendations(pkg);
	const titles = [...pkg.titles].sort((a, b) => (b.evaluation?.eligible ? 1 : 0) - (a.evaluation?.eligible ? 1 : 0) || (b.evaluation?.total ?? 0) - (a.evaluation?.total ?? 0));
	log.raw(style.dim(`\n  TITLES\n  ${pad('', 2)}${pad('total', 7)}${pad('ok', 4)}${pad('strategy', 17)}${pad('feed', 6)}${pad('srch', 6)}${pad('id', 22)}text`));
	for (const t of titles) {
		const ev = t.evaluation;
		const mark = pkg.selection.title?.id === t.id ? style.green('✓') : rec.title?.id === t.id ? style.gold('★') : ' ';
		const ok = ev?.eligible ? style.green('yes') : style.red('no ');
		const s = ev?.surfaces ?? {};
		const flags = ev?.flags.length ? style.dim(`  ⚑ ${ev.flags.map((f) => f.rule).join(', ')}`) : '';
		log.raw(`  ${mark} ${pad(ev?.total ?? '—', 7)}${ok} ${pad(t.strategy, 17)}${pad(s.shortsFeed != null ? Math.round(s.shortsFeed * 100) : '—', 6)}${pad(s.search != null ? Math.round(s.search * 100) : '—', 6)}${pad(t.id, 22)}${t.text}${style.dim(` [${t.claims.join(',')}]`)}${flags}`);
	}
	const frames = pkg.covers.filter((c) => c.kind === 'frame');
	if (frames.length) {
		log.raw(style.dim(`\n  COVER FRAMES`));
		for (const c of frames) {
			const mark = pkg.selection.cover?.id === c.id ? style.green('✓') : rec.cover?.id === c.id ? style.gold('★') : ' ';
			log.raw(`  ${mark} ${pad(c.evaluation?.total ?? '—', 5)}${pad(c.id, 12)}${pad(`${c.time?.toFixed(2)} s`, 9)}${pad(c.strategy, 12)}${c.centralVisual}${c.file ? style.dim(`  → ${c.file}`) : style.dim('  (not rendered)')}`);
		}
	}
	const thumbs = pkg.covers.filter((c) => c.kind === 'thumbnail');
	if (thumbs.length) {
		log.raw(style.dim(`\n  THUMBNAIL CONCEPTS (overrides; not rendered)`));
		for (const c of thumbs) {
			const mark = pkg.selection.thumbnail?.id === c.id ? style.green('✓') : rec.thumbnail?.id === c.id ? style.gold('★') : ' ';
			const ok = c.evaluation?.eligible === false ? style.red(' ineligible') : '';
			log.raw(`  ${mark} ${pad(c.evaluation?.total ?? '—', 5)}${pad(c.id, 16)}${c.centralVisual} — "${c.text ?? ''}"${ok}`);
		}
	}
	if (pkg.loop) printLoop(pkg.loop);
	for (const [k, s] of Object.entries(pkg.selection)) if (s) log.raw(`  ${style.green('✓ Selected')} ${k}: ${s.id} by ${s.by}${s.override ? style.gold(' (override)') : ''}${s.reason ? ` — ${s.reason}` : ''}`);
	if (pkg.notes) for (const n of pkg.notes.split('\n')) log.raw(style.dim(`  · ${n}`));
	log.raw(style.dim(`\n  Shorts feed shows the video's first frames, not the thumbnail; channel page, search and browse show title + cover.`));
}

/** Print a loop analysis. */
export function printLoop(l: LoopAnalysis): void {
	const pct = (v: number) => `${Math.round(v * 100)}%`;
	log.raw(`\n  ${style.gold('LOOP')} ${l.score}/100 · closure ${pct(l.closure)} · recontextualisation ${pct(l.recontextualization)} · transition ${pct(l.transition)} · irritation risk ${l.irritationRisk}`);
	log.raw(`  ${l.verdict}`);
	for (const s of l.strategies) log.raw(`   - ${style.bold(s.kind)}: ${s.description}${s.example ? style.dim(`\n       e.g. ${s.example}`) : ''}`);
	for (const e of l.evidence) log.raw(style.dim(`     · ${e}`));
}

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	program
		.command('package <id> [action] [arg] [optionId]')
		.description('Packaging: (prepare) | list | select title|cover|thumbnail <optionId> | add-title --text … --strategy … | import-titles <file>')
		.option('--ai', 'also ask the configured AI provider for titles (writes a manual brief when unavailable)')
		.option('--no-covers', 'do not render cover stills')
		.option('--text <text>', 'title text for `add-title`')
		.option('--strategy <strategy>', `title strategy for \`add-title\` (${TitleStrategy.options.join(', ')})`)
		.option('--claims <ids>', 'comma-separated claim ids for `add-title`')
		.option('--by <name>', 'who selects', os.userInfo().username || 'editor')
		.option('--reason <text>', 'why (recorded with the selection)')
		.action(
			run(async (id: string, action: string | undefined, arg: string | undefined, optionId: string | undefined, o: {ai?: boolean; covers?: boolean; text?: string; strategy?: string; claims?: string; by?: string; reason?: string}) => {
				switch (action ?? 'prepare') {
					case 'prepare':
					case 'generate': {
						log.step(`Packaging · ${id}`);
						printPackaging(await preparePackaging(id, {ai: o.ai, covers: o.covers !== false}));
						return;
					}
					case 'list':
					case 'show':
						printPackaging(loadPackaging(id));
						return;
					case 'select': {
						if (!arg || !optionId || !['title', 'cover', 'thumbnail'].includes(arg)) throw new PipelineError('Usage: it package <id> select title|cover|thumbnail <optionId> [--reason "…"]');
						const pkg = selectPackaging(id, arg as 'title' | 'cover' | 'thumbnail', optionId, {by: o.by, reason: o.reason});
						const sel = pkg.selection[arg as 'title' | 'cover' | 'thumbnail'];
						log.ok(`Selected ${arg} ${optionId}${sel?.override ? ' (overrides the recommendation)' : ''}.`);
						printPackaging(pkg);
						return;
					}
					case 'add-title': {
						const text = o.text ?? arg;
						if (!text || !o.strategy) throw new PipelineError('Usage: it package <id> add-title --text "…" --strategy <strategy> [--claims C01,C02]');
						printPackaging(addTitle(id, {text, strategy: o.strategy as TitleStrategy, claims: o.claims ? o.claims.split(/[,\s]+/).filter(Boolean) : undefined}));
						return;
					}
					case 'import-titles': {
						if (!arg) throw new PipelineError('Usage: it package <id> import-titles <file.json>');
						printPackaging(importTitles(id, arg));
						return;
					}
					default:
						throw new PipelineError(`Unknown package action "${action}".`, ['prepare (default), list, select, add-title, import-titles']);
				}
			}),
		);

	program
		.command('loop <id>')
		.description('Loop-ending analysis: does the final line/visual run naturally back into the opening?')
		.action(
			run(async (id: string) => {
				log.step(`Loop · ${id}`);
				printLoop(analyzeLoop(id));
			}),
		);

	program
		.command('publish <id>')
		.description('Assemble the publish kit in lab/publish/ (metadata.json, checklist.md, description.txt)')
		.action(
			run(async (id: string) => {
				log.step(`Publish kit · ${id}`);
				const r = await preparePublish(id);
				for (const f of r.files) log.info(`→ ${rel(f)}`);
				const md = fs.readFileSync(r.files[1], 'utf8');
				log.raw(md);
			}),
		);
}
