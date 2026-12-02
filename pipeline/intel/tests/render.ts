/** Suite "render": rendered-video analysis (frame differences of the Barings master) and rendering helpers. */
import {spawnSync} from 'node:child_process';
import {PipelineError} from '../../log';
import {episodePaths} from '../../paths';
import {SHOWCASE} from '../../../src/library/showcase';
import {loadStoryContext} from '../load';
import {analyzeRenderedVideo, detectEvents, ffBinary, frameDifferences, RASTER, THRESHOLDS} from '../render-analysis';
import {analyzeVisualPacing} from '../shots';
import type {Check} from './types';
import {odometerPositions} from '../../../src/visuals/charts';

const ID = 'barings-leeson';
const eq = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6);

export async function run(check: Check): Promise<void> {
	// ---- synthetic checks (no video needed)
	const size = RASTER.width * RASTER.height;
	const buf = Buffer.alloc(size * 3, 40);
	for (let y = 130; y < 140; y++) for (let x = 0; x < RASTER.width; x++) buf[size + y * RASTER.width + x] = 240; // caption band only
	for (let y = 50; y < 100; y++) for (let x = 0; x < RASTER.width; x++) buf[2 * size + y * RASTER.width + x] = 240; // stage only
	const d = frameDifferences(buf);
	check('stage mask ignores the caption band', d.stage[1] === 0 && d.full[1] > 0, JSON.stringify(d));
	check('stage mask sees a stage change', d.stage[2] > 0.1);
	const curve = [0, 0.001, 0.001, 0.2, 0.05, 0.001, ...new Array(30).fill(0.001), 0.03, 0.001];
	const det = detectEvents(curve, 10);
	check('detectEvents: one event per spike, magnitude ≥ 0.25', det.events.length === 2 && det.events.every((e) => e.magnitude >= 0.25 && e.magnitude <= 1 && e.kind === 'frame-change'), JSON.stringify(det.events));
	check('detectEvents: a 3 s flat run is a static span', det.staticSpans.length === 1 && det.staticSpans[0].seconds >= 2.9, JSON.stringify(det.staticSpans));

	// Counter odometer: every wheel must land exactly on its digit at the final value (298 once read as 398).
	const wheels = (value: number, target: number, decimals = 0) => odometerPositions(value, target, decimals).map((p) => Math.round(p * 1000) / 1000);
	const exact = [[298, 298, 0], [596, 596, 0], [999, 999, 0], [42.5, 42.5, 1], [630.4, 630.4, 1], [14.1, 14.1, 1], [1, 1, 0], [10000, 10000, 0]] as const;
	check('odometer: final values show exact digits', exact.every(([v, t, d]) => wheels(v, t, d).join('') === String(Math.round(v * 10 ** d)).padStart(String(Math.round(t * 10 ** d)).length, '0')), exact.map(([v, t, d]) => wheels(v, t, d).join(',')).join(' | '));
	check('odometer: a carry turns the next wheel only while the lower ones read 9', eq(wheels(199.5, 300), [1.5, 9.5, 9.5]) && eq(wheels(189.5, 300), [1, 8.5, 9.5]) && eq(wheels(183.5, 300), [1, 8, 3.5]), `${wheels(199.5, 300)} / ${wheels(189.5, 300)} / ${wheels(183.5, 300)}`);

	// ---- the Barings master
	const t0 = Date.now();
	const a = await analyzeRenderedVideo(ID);
	const ms = Date.now() - t0;
	check('analysis of the master completes in < 90 s', ms < 90_000, `${ms} ms`);
	const probe = spawnSync(ffBinary('ffprobe'), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', episodePaths(ID).video], {encoding: 'utf8'});
	const probed = Number.parseFloat(probe.stdout);
	check('duration matches ffprobe within 0.2 s', Math.abs(a.duration - probed) <= 0.2, `${a.duration} vs ${probed}`);
	check('sample count matches duration × sampleFps within 0.2 s', Math.abs(a.stage.length / a.sampleFps - probed) <= 0.2, `${a.stage.length} samples`);
	const ctx = loadStoryContext(ID);
	check('timeline duration matches the master within 0.2 s', Math.abs(ctx.duration - probed) <= 0.2, `${ctx.duration} vs ${probed}`);
	check('curves are aligned and within 0..1', a.full.length === a.stage.length && [...a.full, ...a.stage].every((v) => v >= 0 && v <= 1));
	const bounds = ctx.timeline.scenes.slice(1).map((t) => (t.from + t.transitionIn.frames / 2) / ctx.fps);
	const hit = bounds.filter((b) => a.events.some((e) => Math.abs(e.t - b) <= 0.3));
	check('frame-change events within 0.3 s of ≥ 80 % of scene boundaries', hit.length / bounds.length >= 0.8, `${hit.length}/${bounds.length}`);
	check('render events are measured frame changes', a.events.length > 0 && a.events.every((e) => e.source === 'render' && e.kind === 'frame-change' && e.magnitude >= 0.25));
	check('static spans are ≥ 2 s, ordered and disjoint', a.staticSpans.every((s, i, arr) => s.seconds >= THRESHOLDS.minStaticSeconds - 1e-6 && s.end > s.start && (i === 0 || arr[i - 1].end <= s.start)));

	const rep = await analyzeVisualPacing(ID, {render: true, write: false});
	check('render-based pacing has basis "both" and render events', rep.basis === 'both' && rep.events.some((e) => e.source === 'render') && rep.events.some((e) => e.source === 'plan'));
	check('render static spans respect the profile limit', rep.staticSpans.every((s) => s.seconds > ctx.profile.maxStaticSeconds));

	let missing = false;
	try {
		await analyzeRenderedVideo('zz-no-such-episode');
	} catch (e) {
		missing = e instanceof PipelineError;
	}
	check('missing render → PipelineError', missing);
	check('animation library showcase still parses', SHOWCASE.scenes.length >= 25 && SHOWCASE.scenes.every((s) => s.camera.punch === 'auto'));
}
