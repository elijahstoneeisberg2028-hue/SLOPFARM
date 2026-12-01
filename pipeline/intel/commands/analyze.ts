/**
 * CLI commands — Retention analysis + structure.
 *   `it analyze <id> [--estimate] [--profile <p>] [--json]` — retention report (scores, findings by severity)
 *   `it structure <id> [--structure <s>] [--format <f>] [--json]` — recommended structure and beat sheet
 */
import type {Command} from 'commander';
import {DurationFormat, StructureId, type Finding} from '../../../intel/schema';
import {STRUCTURES} from '../../../intel/structure';
import {ROLE_LABEL} from '../../../intel/roles';
import {PipelineError, log, style} from '../../log';
import {run} from '../run';
import {analyzeEpisode, structurePlan} from '../retention';

const SEV_ORDER: Finding['severity'][] = ['critical', 'major', 'minor', 'info'];
const sevStyle = {critical: style.red, major: style.yellow, minor: style.gold, info: style.dim};
const bar = (v: number) => {
	const n = Math.round(v / 5);
	const s = '█'.repeat(n) + style.dim('·'.repeat(20 - n));
	return v < 40 ? style.red(s) : v < 70 ? style.yellow(s) : style.green(s);
};

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	program
		.command('analyze <id>')
		.description('Retention report: hook, curiosity loops, density, length, scores and findings')
		.option('--estimate', 'use a words-per-second estimate instead of the narration timings')
		.option('--profile <profile>', 'pacing profile (cinematic, documentary, investigative, high-energy)')
		.option('--json', 'print the report as JSON')
		.action(
			run((id: string, o: {estimate?: boolean; profile?: string; json?: boolean}) => {
				const r = analyzeEpisode(id, {basis: o.estimate ? 'estimate' : 'auto', profile: o.profile});
				if (o.json) {
					console.log(JSON.stringify(r, null, 2));
					return;
				}
				log.step(`Retention · ${id} · ${r.basis === 'narration' ? 'narration timings' : 'estimated timings'} · ${r.profile}`);
				log.info(`${r.duration.toFixed(1)} s · ${r.words} words · ${r.wps} words/s · structure ${r.structure.template ?? 'unclassified'}`);
				log.info(`Hook (${r.hook.seconds.toFixed(1)} s, score ${r.hook.score}): ${r.hook.text}`);
				log.raw('');
				for (const k of ['overall', 'opening', 'momentum', 'clarity', 'curiosity', 'payoff', 'pacing'] as const) log.raw(`  ${k.padEnd(10)} ${bar(r.scores[k])} ${String(r.scores[k]).padStart(3)}`);
				log.raw('');
				log.info(`Curiosity: ${r.curiosity.loops.length} loop(s), ${r.curiosity.openAtEnd} open at the end · Length: ${r.length.recommended} s recommended (${r.length.essentialBeats} essential beats)`);
				for (const sev of SEV_ORDER) {
					const fs = r.findings.filter((f) => f.severity === sev);
					if (!fs.length) continue;
					log.raw(`\n  ${sevStyle[sev](sev.toUpperCase())} (${fs.length})`);
					for (const f of fs) log.raw(`   ${sevStyle[sev]('•')} ${style.dim(f.rule.padEnd(22))} ${f.at ? style.dim(`${f.at[0].toFixed(1)}–${f.at[1].toFixed(1)} s `) : ''}${f.message}`);
				}
				if (!r.findings.length) log.ok('No findings.');
			}),
		);

	program
		.command('structure <id>')
		.description('Story structure: recommendation, current roles and a beat sheet')
		.option('--structure <structure>', `template (${StructureId.options.join(', ')})`)
		.option('--format <format>', `duration format (${DurationFormat.options.join(', ')})`)
		.option('--json', 'print the plan as JSON')
		.action(
			run((id: string, o: {structure?: string; format?: string; json?: boolean}) => {
				const s = o.structure ? StructureId.safeParse(o.structure) : null;
				if (s && !s.success) throw new PipelineError(`Unknown structure "${o.structure}".`, [`Use one of: ${StructureId.options.join(', ')}`]);
				const f = o.format ? DurationFormat.safeParse(o.format) : null;
				if (f && !f.success) throw new PipelineError(`Unknown format "${o.format}".`, [`Use one of: ${DurationFormat.options.join(', ')}`]);
				const plan = structurePlan(id, {structure: s?.data, format: f?.data});
				if (o.json) {
					console.log(JSON.stringify(plan, null, 2));
					return;
				}
				const b = plan.beatSheet;
				log.step(`Structure · ${id}`);
				log.info(`Recommended: ${style.gold(STRUCTURES[plan.recommendation.structure].label)} — ${plan.recommendation.reason}`);
				for (const a of plan.recommendation.alternatives) log.info(style.dim(`  alt ${STRUCTURES[a.structure].label}: ${a.reason}`));
				log.info(`Current script: ${plan.classification.template ? STRUCTURES[plan.classification.template].label : 'unclassified'} (${plan.classification.confidence} confidence)`);
				for (const n of plan.classification.notes) log.info(style.dim(`  ${n}`));
				log.raw(`\n  Beat sheet — ${STRUCTURES[b.structure].label}, ${b.format} s (target ${b.targetSeconds} s)`);
				for (const beat of b.beats) {
					log.raw(`  ${style.gold(ROLE_LABEL[beat.role].padEnd(12))} ${`${beat.start.toFixed(1)}–${beat.end.toFixed(1)} s`.padEnd(13)} ${beat.claims.map((c) => c.id).join(', ') || style.dim('—')}  ${style.dim(beat.note)}`);
					for (const c of beat.claims) log.raw(style.dim(`      ${c.id}  ${c.text}`));
				}
				log.raw(`\n  Scene order: ${b.sceneOrder.join(' → ')}`);
				if (b.cut.length) log.raw(`  Cut/merge (${b.cut.length}): ${b.cut.map((c) => c.id).join(', ')}`);
				for (const n of b.notes) log.info(n);
				log.raw('');
				log.info(`Length: ${plan.length.recommended} s · ${plan.length.essentialBeats} essential beats`);
				for (const r of plan.length.rationale) log.info(style.dim(`  ${r}`));
			}),
		);
}
