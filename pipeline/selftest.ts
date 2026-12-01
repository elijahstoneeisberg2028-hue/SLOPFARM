/** Fast engine self-checks (no rendering). `npm test` */
import fs from 'node:fs';
import path from 'node:path';
import {Episode} from '../src/schema/episode';
import {parseMarkup, addPhraseSpans, emphasisFor, markupSegments} from '../src/lib/markup';
import {computeTimeline} from '../src/lib/timeline';
import {buildCaptionPages, toSrt} from '../src/lib/captions';
import type {NarrationManifest} from '../src/lib/types';
import {SHOWCASE} from '../src/library/showcase';
import {CACHE, ROOT, ensureDir, pythonBin} from './paths';
import {loadCsv} from './data';
import {spawnSync} from 'node:child_process';
import {explainPronunciation, PY_ENV, studioReady} from './narrate';
import {log} from './log';
import {runSuites} from './intel/tests/index';

let failures = 0;
const check = (name: string, cond: boolean, detail = '') => {
	if (cond) log.ok(name);
	else {
		failures++;
		log.error(`${name} ${detail}`);
	}
};

export const selftest = async () => {
	log.step('Markup');
	const m = parseMarkup('Losses hit *£827 million* — **gone**.');
	check('strips markup', m.plain === 'Losses hit £827 million — gone.', JSON.stringify(m.plain));
	check('gold + crimson spans', m.spans.length === 2 && m.spans[0].kind === 'gold' && m.spans[1].kind === 'crimson');
	const spans = addPhraseSpans(m.plain, ['losses'], m.spans);
	check('phrase emphasis', emphasisFor(0, 6, spans) === 'gold');
	check('segments', markupSegments('a *b* **c**').map((s) => s.kind).join() === ',gold,,crimson');

	log.step('Schema');
	check('showcase parses', Episode.safeParse(SHOWCASE).success);
	const bad = Episode.safeParse({...SHOWCASE, scenes: [{id: 'Bad Id', visual: {type: 'nope'}}]});
	check('invalid episode rejected', !bad.success);

	log.step('Timeline & captions');
	const ep = Episode.parse({
		id: 'selftest',
		meta: {title: 'Self test', description: 'A synthetic episode for tests.', subject: 's', period: 'p', location: 'l', hook: 'h'},
		scenes: [
			{id: 'a', narration: 'One two three four five six.', visual: {type: 'kinetic', lines: ['x']}, claims: []},
			{id: 'b', narration: 'Seven *eight* nine.', visual: {type: 'kinetic', lines: ['y']}, transition: {type: 'cut'}},
		],
		thumbnail: {headline: 'x'},
	});
	const words = (text: string, start = 0) =>
		text.split(' ').map((w, i) => ({text: w, start: start + i * 0.4, end: start + i * 0.4 + 0.3, charStart: text.indexOf(w), charEnd: text.indexOf(w) + w.length, emphasis: w === 'eight' ? ('gold' as const) : null}));
	const manifest: NarrationManifest = {
		version: 1,
		episodeId: 'selftest',
		voice: 'x',
		speed: 1,
		generatedAt: '',
		scenes: [
			{id: 'a', file: 'a.wav', duration: 2.4, hash: '', source: 'kokoro', text: '', timing: 'model', words: words('One two three four five six.')},
			{id: 'b', file: 'b.wav', duration: 1.2, hash: '', source: 'kokoro', text: '', timing: 'model', words: words('Seven eight nine.')},
		],
	};
	const tl = computeTimeline(ep, manifest);
	check('scenes overlap by transition', tl.scenes[1].from === tl.scenes[0].durationInFrames - tl.scenes[0].transitionOut.frames);
	check('narration does not overlap', tl.scenes[0].narrationFrom + tl.scenes[0].narrationFrames < tl.scenes[1].narrationFrom);
	const pages = buildCaptionPages(ep, tl, manifest);
	check('caption pages respect max words', pages.every((p) => p.words.length <= ep.captions.maxWordsPerPage));
	check('captions in order, non-overlapping', pages.every((p, i) => !pages[i + 1] || p.end <= pages[i + 1].start + 1e-9));
	check('emphasis carried to captions', pages.some((p) => p.words.some((w) => w.text === 'eight' && w.emphasis === 'gold')));
	check('SRT export', toSrt(pages).startsWith('1\n00:00:'));

	log.step('Data');
	ensureDir(CACHE);
	const csv = path.join(CACHE, 'selftest.csv');
	fs.writeFileSync(csv, 'date,value\n1995-01-13,19331.17\n1995-01-16,\n1995-01-17,19241.32\n');
	const rows = loadCsv(csv, 'date', 'value');
	check('CSV loads and skips holidays', rows.length === 2 && rows[1].y === 19241.32);

	log.step('Narration text normalisation');
	if (fs.existsSync(path.join(ROOT, 'models', 'kokoro', 'model.onnx'))) {
		const r = explainPronunciation('In 1995, ING lost £827 million on 17 January.', [path.join(ROOT, 'pronunciation', 'global.json')]);
		const spoken = r.map((x) => x.spoken).join(' ');
		check('years', spoken.includes('nineteen ninety-five'), spoken);
		check('currency with magnitude', spoken.includes('eight hundred and twenty-seven million pounds'), spoken);
		check('dates', spoken.includes('the seventeenth of January'), spoken);
		check('acronyms spelled', r.find((x) => x.display === 'ING')?.spoken.split(' ').length === 3);
	} else log.warn('Voice model not installed — skipping normalisation checks.');

	log.step('Studio voice text forms');
	{
		const code = `import json\nfrom it_tts.text import split_sentences, display_tokens, build_units\nfrom it_tts.pronounce import Dictionary\nd = Dictionary.load([${JSON.stringify(path.join(ROOT, 'pronunciation', 'global.json'))}])\nprint(json.dumps([w for s in split_sentences(display_tokens("ING paid £1 in 1995. Barings fell.")) for u in build_units(s, d) for w in u.text_words()]))`;
		const r = spawnSync(pythonBin(), ['-c', code], {cwd: path.join(ROOT, 'tts'), encoding: 'utf8', env: {...process.env, ...PY_ENV}});
		const words: string[] = r.status === 0 ? JSON.parse(r.stdout) : [];
		check('acronyms as spaced capitals', words.slice(0, 3).join(' ') === 'I N G', words.join(' '));
		check('numbers spelled for the studio voice', words.join(' ').includes('one pound') && words.join(' ').includes('nineteen ninety-five'), words.join(' '));
		check('respellings applied', words.includes('Bairings'), words.join(' '));
	}
	check('studio voice installed', studioReady() || !fs.existsSync(path.join(ROOT, '.venv-studio')), 'run npm run setup');

	// Retention-engine suites (pipeline/intel/tests/<suite>.ts); suites not written yet are listed, not failed.
	const suites = await runSuites(check);
	if (suites.missing.length) log.info(`Intel suites not yet implemented: ${suites.missing.join(', ')}`);

	if (failures) throw new Error(`${failures} self-test(s) failed`);
	log.ok('All self-tests passed');
};
