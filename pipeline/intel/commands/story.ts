/**
 * CLI commands — Story Radar (`it story …`).
 *   discover [--sources wikipedia,newspapers,sec,youtube] [--limit 40] [--categories "Rogue traders,…"]
 *   list [--status s] [--category c] [--sort score|year|title|coverage]
 *   show <id> · score <id> · compare <a> <b>
 *   add --title … --category … [--subject … --summary … --year …]
 *   assess <id> <criterion> <0-5> --rationale "…" [--evidence "…"] [--confidence low|medium|high] [--clear]
 *   weights [--set criterion=value …] [--reason "…"] [--suggest]
 *   shortlist|approve|reject|archive <id> [--note …]
 *   enrich <id> [--ai] [--import <file>] [--overwrite]
 *   refresh <id> · from-episode <episodeId>
 *   produce <id> --episode <newEpisodeId>
 * The score is decision support, not a prediction of views.
 */
import type {Command} from 'commander';
import {CRITERIA, CRITERION_INFO, compareCandidates} from '../../../intel/opportunity';
import {StoryCategory, type OpportunityCriterion, type StoryCandidate} from '../../../intel/schema';
import {PipelineError, log, style} from '../../log';
import {run} from '../run';
import {
	addStory,
	assessStory,
	clearAssessment,
	createEpisodeFromStory,
	discoverStories,
	enrichStory,
	getStory,
	importEnrichment,
	listStories,
	loadWeights,
	radarStatus,
	refreshSignals,
	saveWeights,
	scoreStory,
	setStoryStatus,
	storyFromEpisode,
	weightSuggestion,
} from '../radar';

const pad = (s: string | number, n: number) => {
	const t = String(s);
	return t.length > n ? `${t.slice(0, n - 1)}…` : t.padEnd(n);
};
const csv = (v?: string) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const scoreColor = (v: number) => (v >= 70 ? style.green : v >= 45 ? style.gold : style.red)(v.toFixed(0).padStart(3));

/** Print a story's score breakdown. */
function printStory(c: StoryCandidate): void {
	const s = scoreStory(c);
	log.raw(`\n  ${style.bold(c.title)} ${style.dim(`(${c.id})`)}`);
	log.raw(`  ${c.category}${c.year ? ` · ${c.year}` : ''} · status ${c.status}${c.episodeId ? ` · episode ${c.episodeId}` : ''}`);
	log.raw(`  Opportunity ${scoreColor(s.overall)}/100 · coverage ${Math.round(s.coverage * 100)}% · confidence ${s.confidence}  ${style.dim('(decision support, not a view prediction)')}`);
	if (c.summary) log.raw(`\n  ${style.dim(c.summary)}`);
	for (const k of ['centralConflict', 'coreTwist', 'stakes', 'potentialHook', 'potentialEnding'] as const) if (c[k]) log.raw(`  ${style.gold(k)}: ${c[k]}`);
	if (c.magnitude?.display) log.raw(`  ${style.gold('magnitude')}: ${c.magnitude.display} (${c.magnitude.basis}${c.magnitude.note ? `; ${c.magnitude.note}` : ''})`);
	log.raw('');
	for (const x of s.criteria) {
		const bar = x.score === null ? style.dim('—'.padEnd(10)) : '█'.repeat(Math.round(x.score * 2)).padEnd(10, '·');
		log.raw(`  ${pad(CRITERION_INFO[x.criterion].label, 15)}${bar} ${x.score === null ? style.dim(' n/a') : x.score.toFixed(1).padStart(4)}  w${x.weight}  ${style.dim(`${x.source ?? ''}${x.confidence ? `/${x.confidence}` : ''}`)}  ${style.dim(x.rationale)}`);
	}
	const sig = c.signals;
	log.raw(`\n  signals: ${sig.wikipediaPageviews ? `Wikipedia ~${sig.wikipediaPageviews.monthlyAvg}/month` : 'page views —'} · ${sig.newspaperHits ? `${sig.newspaperHits.count} newspaper pages (${sig.newspaperHits.archive})` : 'newspapers —'} · saturation ${sig.saturation.status === 'measured' ? `~${sig.saturation.value} Shorts` : 'unknown'}`);
	log.raw(`  sources: ${c.sources.map((x) => `${x.title} [${x.type}/${x.reliability}]`).join('; ') || 'none'}`);
	if (s.reasons.length) log.raw(`\n  ${style.green('Strengths')}\n${s.reasons.map((r) => `   • ${r}`).join('\n')}`);
	if (s.weaknesses.length) log.raw(`  ${style.red('Weaknesses')}\n${s.weaknesses.map((r) => `   • ${r}`).join('\n')}`);
	if (s.suggestions.length) log.raw(`  ${style.gold('Next steps')}\n${s.suggestions.map((r) => `   • ${r}`).join('\n')}`);
}

const SORTS: Record<string, (a: {c: StoryCandidate; s: ReturnType<typeof scoreStory>}, b: {c: StoryCandidate; s: ReturnType<typeof scoreStory>}) => number> = {
	score: (a, b) => b.s.overall - a.s.overall,
	coverage: (a, b) => b.s.coverage - a.s.coverage,
	year: (a, b) => (a.c.year ?? 9999) - (b.c.year ?? 9999),
	title: (a, b) => a.c.title.localeCompare(b.c.title),
	updated: (a, b) => b.c.updatedAt.localeCompare(a.c.updatedAt),
};

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	const story = program.command('story').description('Story Radar: discover, score and choose the next story (decision support, not a view prediction)');

	story
		.command('discover')
		.description('discover candidates from public sources and measure signals')
		.option('--sources <list>', 'wikipedia,newspapers,sec,youtube', 'wikipedia,newspapers')
		.option('--limit <n>', 'maximum new candidates', '40')
		.option('--categories <list>', 'Wikipedia category names (default: all verified)')
		.action(
			run(async (o: {sources: string; limit: string; categories?: string}) => {
				for (const s of radarStatus().sources) if (!s.available) log.warn(`${s.id}: ${s.note}`);
				const r = await discoverStories({sources: csv(o.sources), limit: Number(o.limit), categories: o.categories ? csv(o.categories) : undefined});
				if (r.added.length) log.ok(`Added: ${r.added.join(', ')}`);
				if (r.updated.length) log.ok(`Updated: ${r.updated.join(', ')}`);
				if (r.skipped.length) log.info(style.dim(`Skipped: ${r.skipped.join('; ')}`));
				for (const e of r.errors) log.warn(e);
			}),
		);

	story
		.command('list')
		.description('list candidates with their opportunity score')
		.option('--status <s>', 'filter by status')
		.option('--category <c>', 'filter by category')
		.option('--sort <key>', 'score | coverage | year | title | updated', 'score')
		.action(
			run((o: {status?: string; category?: string; sort: string}) => {
				const weights = loadWeights();
				let rows = listStories().map((c) => ({c, s: scoreStory(c, weights)}));
				if (o.status) rows = rows.filter((r) => r.c.status === o.status);
				if (o.category) rows = rows.filter((r) => r.c.category === o.category || r.c.secondaryCategories.includes(o.category as never));
				rows.sort(SORTS[o.sort] ?? SORTS.score);
				if (!rows.length) return log.info('No candidates. Run `npm run it -- story discover`.');
				log.raw(style.dim(`  ${pad('score', 6)}${pad('cov', 5)}${pad('conf', 7)}${pad('year', 6)}${pad('category', 20)}${pad('status', 14)}${pad('sat', 9)}title`));
				for (const {c, s} of rows) {
					log.raw(`  ${scoreColor(s.overall)}   ${pad(`${Math.round(s.coverage * 100)}%`, 5)}${pad(s.confidence, 7)}${pad(c.year ?? '—', 6)}${pad(c.category, 20)}${pad(c.status, 14)}${pad(c.signals.saturation.status === 'measured' ? `~${c.signals.saturation.value}` : 'unknown', 9)}${c.title} ${style.dim(c.id)}`);
				}
				log.raw(style.dim(`\n  ${rows.length} candidate(s). Scores are decision support, not predictions of views.`));
			}),
		);

	story
		.command('show <id>')
		.description('show a candidate with its score breakdown')
		.action(run((id: string) => printStory(getStory(id))));

	story
		.command('score <id>')
		.description('print the opportunity score as JSON')
		.action(run((id: string) => log.raw(JSON.stringify(scoreStory(getStory(id)), null, 2))));

	story
		.command('compare <a> <b>')
		.description('compare two candidates criterion by criterion')
		.action(
			run((a: string, b: string) => {
				const r = compareCandidates(getStory(a), getStory(b), loadWeights().weights);
				log.raw(`\n  ${pad('criterion', 16)}${pad(r.a.id, 22)}${pad(r.b.id, 22)}Δ (b−a)`);
				for (const x of r.criteria) log.raw(`  ${pad(x.label, 16)}${pad(x.a ?? '—', 22)}${pad(x.b ?? '—', 22)}${x.delta === null ? style.dim('—') : x.delta > 0 ? style.green(`+${x.delta}`) : x.delta < 0 ? style.red(String(x.delta)) : '0'}`);
				log.raw(`  ${pad('OVERALL', 16)}${pad(r.a.overall, 22)}${pad(r.b.overall, 22)}`);
				log.raw('');
				for (const s of r.summary) log.raw(`  • ${s}`);
			}),
		);

	story
		.command('add')
		.description('add a candidate manually')
		.requiredOption('--title <t>', 'title')
		.requiredOption('--category <c>', `one of: ${StoryCategory.options.join(', ')}`)
		.option('--subject <s>', 'subject (default: title)')
		.option('--summary <s>', 'summary (facts you can source)')
		.option('--year <y>', 'year of the event')
		.option('--id <id>', 'candidate id (default: from the title)')
		.option('--source-url <url>', 'a source URL')
		.option('--source-type <t>', 'primary | official | court | regulator | news | book | academic | reference | data | other', 'other')
		.action(
			run((o: {title: string; category: string; subject?: string; summary?: string; year?: string; id?: string; sourceUrl?: string; sourceType: string}) => {
				const cat = StoryCategory.safeParse(o.category);
				if (!cat.success) throw new PipelineError(`Unknown category "${o.category}".`, [`Valid: ${StoryCategory.options.join(', ')}`]);
				const c = addStory({
					title: o.title,
					subject: o.subject,
					category: cat.data,
					summary: o.summary,
					year: o.year ? Number(o.year) : undefined,
					id: o.id,
					sources: o.sourceUrl ? [{title: o.sourceUrl, url: o.sourceUrl, type: o.sourceType as never, reliability: 'medium'}] : [],
				});
				log.ok(`Added ${c.id}.`);
				printStory(c);
			}),
		);

	story
		.command('assess <id> <criterion> [score]')
		.description(`editor assessment 0-5 for a criterion (${CRITERIA.join(', ')})`)
		.option('--rationale <text>', 'why this score (required)')
		.option('--evidence <text>', 'evidence line (repeatable with ;)')
		.option('--confidence <c>', 'low | medium | high', 'medium')
		.option('--clear', 'remove the assessment (auto heuristic returns where available)')
		.action(
			run((id: string, criterion: string, score: string | undefined, o: {rationale?: string; evidence?: string; confidence: string; clear?: boolean}) => {
				if (!CRITERIA.includes(criterion as OpportunityCriterion)) throw new PipelineError(`Unknown criterion "${criterion}".`, [`Valid: ${CRITERIA.join(', ')}`]);
				const c = o.clear
					? clearAssessment(id, criterion as OpportunityCriterion)
					: assessStory(id, criterion as OpportunityCriterion, {score: Number(score), rationale: o.rationale ?? '', evidence: o.evidence ? o.evidence.split(';').map((s) => s.trim()).filter(Boolean) : [], source: 'editor', confidence: o.confidence as never});
				const s = scoreStory(c);
				log.ok(`${id}: ${criterion} ${o.clear ? 'cleared' : `= ${score}`} → overall ${s.overall} (coverage ${Math.round(s.coverage * 100)}%, ${s.confidence})`);
			}),
		);

	story
		.command('weights')
		.description('show or change the scoring weights (history is kept)')
		.option('--set <pairs...>', 'criterion=value pairs')
		.option('--reason <text>', 'why the weights change (required with --set)')
		.option('--suggest', 'show data-driven suggestions (needs ≥ 8 produced stories with outcomes)')
		.action(
			run(async (o: {set?: string[]; reason?: string; suggest?: boolean}) => {
				if (o.set?.length) {
					const w: Record<string, number> = {};
					for (const p of o.set) {
						const [k, v] = p.split('=');
						w[k.trim()] = Number(v);
					}
					saveWeights(w, o.reason ?? '');
					log.ok('Weights saved.');
				}
				const cur = loadWeights();
				for (const k of CRITERIA) log.raw(`  ${pad(CRITERION_INFO[k].label, 16)}${String(cur.weights[k]).padStart(5)}`);
				log.raw(style.dim(`  updated ${cur.updatedAt}${cur.note ? ` — ${cur.note}` : ''} · ${cur.history.length} earlier version(s)`));
				if (o.suggest) {
					const s = await weightSuggestion();
					log.raw(`\n  Suggestion: ${s.status} (n=${s.n}). ${s.note}`);
					for (const x of s.suggestions) log.raw(`  ${pad(x.criterion, 16)}${String(x.current).padStart(5)} → ${String(x.suggested).padStart(5)}  r=${x.correlation ?? '—'} ${x.ci ? `[${x.ci[0]}, ${x.ci[1]}]` : ''}`);
				}
			}),
		);

	for (const [cmd, status] of [
		['shortlist', 'shortlisted'],
		['approve', 'approved'],
		['reject', 'rejected'],
		['archive', 'archived'],
	] as const) {
		story
			.command(`${cmd} <id>`)
			.description(`mark a candidate ${status}`)
			.option('--note <text>', 'note kept with the candidate')
			.action(run((id: string, o: {note?: string}) => log.ok(`${setStoryStatus(id, status, o.note).id} → ${status}`)));
	}

	story
		.command('enrich <id>')
		.description('fill conflict/twist/hook/ending: --ai asks the configured provider, otherwise writes a brief; --import applies a JSON reply')
		.option('--ai', 'use the configured AI provider (manual provider writes a brief)')
		.option('--import <file>', 'import an assistant JSON reply')
		.option('--overwrite', 'replace fields that are already filled')
		.action(
			run(async (id: string, o: {ai?: boolean; import?: string; overwrite?: boolean}) => {
				if (o.import) {
					const r = importEnrichment(id, o.import, !!o.overwrite);
					log.ok(`Imported: ${r.fields.join(', ') || 'nothing'}`);
					for (const d of r.dropped) log.warn(`dropped ${d}`);
					return;
				}
				const r = await enrichStory(id, {ai: !!o.ai, overwrite: !!o.overwrite});
				log.ok(r.message);
				if (r.fields.length) log.info(`Filled: ${r.fields.join(', ')}`);
				for (const d of r.dropped) log.warn(`dropped ${d}`);
			}),
		);

	story
		.command('refresh <id>')
		.description('re-measure page views, newspaper hits and (with a key) saturation')
		.action(run(async (id: string) => printStory(await refreshSignals(id))));

	story
		.command('from-episode <episodeId>')
		.description('create/refresh the candidate for an existing episode (status produced)')
		.option('--id <storyId>', 'candidate id')
		.action(run((episodeId: string, o: {id?: string}) => printStory(storyFromEpisode(episodeId, o.id))));

	story
		.command('produce <id>')
		.description('create a new episode from a story and link them')
		.requiredOption('--episode <episodeId>', 'new episode id (lowercase-hyphenated)')
		.action(
			run((id: string, o: {episode: string}) => {
				const r = createEpisodeFromStory(id, o.episode);
				log.ok(`Episode ${r.episodeId} created; story ${id} is in production.`);
			}),
		);
}
