/**
 * CLI commands — Shot planner + visual pacing.
 * Registered by pipeline/intel/cli.ts:
 *   `it shots <id> [--profile <p>] [--json]` — plan in-scene visual changes
 *   `it pacing <id> [--render] [--profile <p>] [--json]` — visual-pacing report from the plan (and the rendered master with --render)
 */
import type {Command} from 'commander';
import {log, style} from '../../log';
import {run} from '../run';
import {analyzeVisualPacing, planShots} from '../shots';
import {loadStoryContext} from '../load';
import {PACING_PROFILES} from '../../../intel/profiles';
import {labPaths} from '../paths';
import {rel} from '../../paths';

const PROFILE_HELP = `pacing profile (${Object.keys(PACING_PROFILES).join(' | ')})`;
const pad = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s.padEnd(n));
const sevColor = (s: string) => (s === 'critical' || s === 'major' ? style.red : s === 'minor' ? style.yellow : style.dim);

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	program
		.command('shots <id>')
		.description('Plan in-scene visual changes on the narration (writes lab/shotplan.json)')
		.option('-p, --profile <profile>', PROFILE_HELP)
		.option('--json', 'print the plan as JSON')
		.action(
			run((id: string, o: {profile?: string; json?: boolean}) => {
				const plan = planShots(id, {profile: o.profile});
				if (o.json) return void process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
				const ctx = loadStoryContext(id, {profile: plan.profile});
				const start = new Map(ctx.scenes.map((s) => [s.sceneId, s.narrationStart]));
				log.step(`Shot plan · ${id} · ${ctx.profile.label} (${ctx.profile.changeInterval.min}–${ctx.profile.changeInterval.max} s between changes)`);
				log.raw(style.dim(`  ${pad('time', 7)} ${pad('scene', 15)} ${pad('technique', 15)} ${pad('change', 11)} ${pad('trigger', 12)} rationale`));
				for (const sh of plan.shots) {
					const t = (start.get(sh.sceneId) ?? 0) + sh.start;
					log.raw(`  ${pad(t.toFixed(2), 7)} ${pad(sh.sceneId, 15)} ${style.gold(pad(sh.technique, 15))} ${pad(sh.change, 11)} ${pad(sh.trigger ?? '', 12)} ${sh.rationale}${sh.priority === 'optional' ? style.dim(' (optional)') : ''}`);
				}
				const v = plan.variety;
				log.info(`${plan.shots.length} shots · ${v.distinctTechniques} techniques · max repeat ${v.maxRepeat} · avg ${v.avgShotSeconds.toFixed(2)} s · ${v.changesPer10s.toFixed(2)} changes / 10 s`);
				if (plan.sceneSuggestions.length) {
					log.step('Scene suggestions');
					for (const s of plan.sceneSuggestions) {
						log.raw(`  ${style.bold(s.sceneId)}: ${s.current} → ${style.gold(s.suggested)} — ${s.reason}`);
						if (s.params) log.raw(style.dim(`      ${JSON.stringify(s.params)}`));
					}
				}
				for (const f of plan.findings) log.raw(`  ${sevColor(f.severity)(f.severity.padEnd(8))} ${f.rule} — ${f.message}`);
				log.ok(`Saved ${rel(labPaths(id).shotPlan)}`);
			}),
		);

	program
		.command('pacing <id>')
		.description('Visual-pacing report: meaningful changes, static spans and findings (writes lab/visual-pacing.json)')
		.option('-r, --render', 'also analyse the rendered video (frame differences)')
		.option('-p, --profile <profile>', PROFILE_HELP)
		.option('--json', 'print the report as JSON')
		.action(
			run(async (id: string, o: {render?: boolean; profile?: string; json?: boolean}) => {
				const r = await analyzeVisualPacing(id, {render: o.render, profile: o.profile});
				if (o.json) return void process.stdout.write(`${JSON.stringify(r, null, 2)}\n`);
				const m = r.metrics;
				log.step(`Visual pacing · ${id} · ${r.profile} · basis ${r.basis} · ${r.duration.toFixed(1)} s`);
				log.info(`meaningful changes ${m.meaningfulChangesPer10s.toFixed(2)} / 10 s · longest static ${m.longestStaticSeconds.toFixed(1)} s · avg scene ${m.avgSceneSeconds.toFixed(1)} s`);
				log.info(`visual types ${m.distinctVisualTypes} · max adjacent repeat ${m.maxAdjacentRepeat} · transitions ${m.transitions} · text-heavy scenes ${m.textHeavyScenes}`);
				if (r.staticSpans.length) {
					log.step('Static spans');
					for (const s of r.staticSpans) log.raw(`  ${style.red(`${s.start.toFixed(1)}–${s.end.toFixed(1)} s`)} ${s.seconds.toFixed(1)} s${s.sceneId ? ` · ${s.sceneId}` : ''}`);
				}
				log.step(`Findings (${r.findings.length})`);
				for (const f of r.findings) log.raw(`  ${sevColor(f.severity)(f.severity.padEnd(8))} ${f.rule}${f.sceneId ? ` [${f.sceneId}]` : ''} — ${f.message}`);
				log.ok(`Saved ${rel(labPaths(id).visualPacing)}`);
			}),
		);
}
