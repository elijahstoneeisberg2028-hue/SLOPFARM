/**
 * Suite "scripts": fact-diff, tighten rules, compression, deterministic variants
 * (intel/compress.ts, intel/factdiff.ts) and script versions (pipeline/intel/scripts.ts)
 * on a TEMP COPY of episodes/barings-leeson (never the fixture itself).
 */
import fs from 'node:fs';
import path from 'node:path';
import type {ScriptScene} from '../../../intel/schema';
import {diffFacts} from '../../../intel/factdiff';
import {
	TIGHTEN_RULES,
	clarityVariant,
	compressScript,
	dramaVariant,
	estimateRuntime,
	scriptFromEpisode,
	splitMarkupSentences,
	suspenseVariant,
	tightenSentence,
	variantPrompt,
	visualVariant,
} from '../../../intel/compress';
import {extractFacts, factKey} from '../../../intel/facts';
import {stripMarkup} from '../../../intel/text';
import {PipelineError} from '../../log';
import {EPISODES} from '../../paths';
import {validateEpisode} from '../../validate';
import {loadStoryContext} from '../load';
import {labPaths} from '../paths';
import {
	applyVersion,
	approveVersion,
	createVersion,
	currentVersionId,
	diffVersions,
	getVersion,
	importVersion,
	listVersions,
	makeVariant,
	snapshotEpisode,
	updateDraft,
} from '../scripts';
import type {Check} from './types';

const FIXTURE = 'barings-leeson';

/** Copy the fixture (without render/, thumbnail/ and lab/) to a temp episode id. */
export function copyFixture(newId: string): string {
	const src = path.join(EPISODES, FIXTURE);
	const dst = path.join(EPISODES, newId);
	fs.rmSync(dst, {recursive: true, force: true});
	fs.cpSync(src, dst, {recursive: true, filter: (p) => !/[\\/](render|thumbnail|lab)([\\/]|$)/.test(path.relative(src, p) ? '/' + path.relative(src, p) : '')});
	const file = path.join(dst, 'episode.json');
	const text = fs.readFileSync(file, 'utf8');
	fs.writeFileSync(file, text.replace(`"id": "${FIXTURE}"`, `"id": "${newId}"`));
	return dst;
}

const throws = async (fn: () => unknown, match?: RegExp): Promise<{ok: boolean; message: string; details: string[]}> => {
	try {
		await fn();
		return {ok: false, message: 'did not throw', details: []};
	} catch (e) {
		const pe = e instanceof PipelineError;
		const message = (e as Error).message;
		return {ok: pe && (!match || match.test(message)), message, details: pe ? e.details : []};
	}
};

const plainOf = (scenes: ScriptScene[], id: string) => stripMarkup(scenes.find((s) => s.sceneId === id)?.narration ?? '');

export async function run(check: Check): Promise<void> {
	/* ------------------------------------------------ pure (fixture read-only) */
	const ctx = loadStoryContext(FIXTURE);
	const base = scriptFromEpisode(ctx.episode);
	check('scriptFromEpisode: one script scene per episode scene, roles hook…endcard', base.length === ctx.episode.scenes.length && base[0].role === 'hook' && base[base.length - 1].role === 'endcard' && base.some((s) => s.role === 'turn'));
	check('scriptFromEpisode keeps narration markup and claims', base.some((s) => s.narration.includes('**£827 million**')) && base[0].claims.includes('C01'));
	const two = splitMarkupSentences(ctx.episode.scenes.find((s) => s.id === 'two-jobs')!.narration);
	check('splitMarkupSentences splits a 3-sentence scene', two.length === 3, JSON.stringify(two));
	check('splitMarkupSentences keeps emphasis markup', splitMarkupSentences('His losses were buried in **88888**. London saw *only* profits.')[1] === 'London saw *only* profits.');

	check('TIGHTEN_RULES has at least 25 rules', TIGHTEN_RULES.length >= 25, String(TIGHTEN_RULES.length));
	const t1 = tightenSentence('In order to hide it, he was able to use a total of £5 million.');
	check('tighten: "in order to"/"was able to"/"a total of", capitalisation kept', t1.text === 'To hide it, he could use £5 million.', t1.text);
	const t2 = tightenSentence('Actually, he began to lose very heavily.');
	check('tighten: filler removal + "began to lose" → "lost"', t2.text === 'He lost heavily.', t2.text);
	const t3 = tightenSentence('“It is very simple, really,” he said very calmly.');
	check('tighten never edits inside quotations', t3.text.startsWith('“It is very simple, really,”') && t3.text.endsWith('he said calmly.'), t3.text);
	const keys = (s: string) => extractFacts(s).map(factKey).sort().join('|');
	const t4 = tightenSentence('At that point, Leeson had just lost a total of £827 million in 1995.');
	check('tighten never changes numbers, names or dates', keys(t4.text) === keys('At that point, Leeson had just lost a total of £827 million in 1995.') && t4.text.startsWith('Then'), t4.text);

	const baseDiff = diffFacts(null, base, ctx.claims, {known: ctx.knownNames});
	check('diffFacts: the fixture script is fully supported', baseDiff.ok && baseDiff.unsupported.length === 0, JSON.stringify(baseDiff.unsupported));
	const injected = base.map((s) => (s.sceneId === 'collapse' ? {...s, narration: 'Three days later, Barings collapsed: **£9 billion** lost.'} : s));
	const bad = diffFacts(base, injected, ctx.claims, {known: ctx.knownNames});
	check('diffFacts flags an injected "£9 billion" as unsupported', !bad.ok && bad.unsupported.some((f) => /9 billion/.test(f.value)), JSON.stringify(bad.unsupported));
	check('diffFacts reports added / removed facts vs the parent', bad.added.some((f) => /9 billion/.test(f.value)) && bad.removed.some((f) => /827/.test(f.value)));
	const dropped = diffFacts(base, base.filter((s) => s.sceneId !== 'verdict'), ctx.claims, {known: ctx.knownNames});
	check('diffFacts lists claims the child no longer cites', dropped.droppedClaims.includes('C28') && dropped.ok, dropped.droppedClaims.join(','));

	const before = estimateRuntime(ctx, base);
	const comp = compressScript(ctx, {targetSeconds: 45});
	check('estimateRuntime of the unchanged script equals the episode duration', Math.abs(before - ctx.duration) < 0.05, `${before} vs ${ctx.duration}`);
	check('compress to 45 s cuts estimated seconds by ≥15 %', comp.estSeconds <= before * 0.85, `${before} → ${comp.estSeconds}`);
	check('compress keeps the hook sentence', plainOf(comp.scenes, 'cold-open') === plainOf(base, 'cold-open'));
	check('compress keeps the turn sentences (flight + collapse reveal)', plainOf(comp.scenes, 'flight').includes('On 23 February, he fled.') && plainOf(comp.scenes, 'collapse').includes('£827 million'));
	check('compress keeps the payoff sentence', plainOf(comp.scenes, 'final-line') === plainOf(base, 'final-line'));
	const compDiff = diffFacts(base, comp.scenes, ctx.claims, {known: ctx.knownNames});
	check('compressed script passes diffFacts', compDiff.ok && compDiff.added.length === 0, JSON.stringify(compDiff.unsupported));
	check('compress never leaves an empty narrated scene', comp.scenes.every((s) => s.narration.trim() || base.find((b) => b.sceneId === s.sceneId)?.narration.trim() === ''));
	check('compress keeps claims a subset of the original scene claims', comp.scenes.every((s) => s.claims.every((c) => base.find((b) => b.sceneId === s.sceneId)!.claims.includes(c))));
	check('compress logs every change', comp.changes.length >= 2 && comp.changes.some((c) => c.startsWith('Dropped')));

	for (const [name, fn] of [
		['suspense', suspenseVariant],
		['clarity', clarityVariant],
		['visual', visualVariant],
		['drama', dramaVariant],
	] as const) {
		const v = fn(ctx);
		const d = diffFacts(base, v.scenes, ctx.claims, {known: ctx.knownNames});
		check(`${name} variant keeps unsupported facts empty`, d.unsupported.length === 0 && d.added.length === 0 && v.changes.length > 0, JSON.stringify(d.unsupported));
	}
	const sus = suspenseVariant(ctx);
	check('suspense moves a scene reveal to the end of its scene', /88888\.$/.test(plainOf(sus.scenes, 'account-88888')), plainOf(sus.scenes, 'account-88888'));
	const vis = visualVariant(ctx);
	check('visual variant adds a visual-cue note to narrated scenes', vis.scenes.filter((s) => s.narration.trim()).every((s) => /^Visual cue:/.test(s.note ?? '')));
	const synth: ScriptScene[] = [
		{sceneId: 'the-trader', role: 'context', claims: ['C04'], narration: 'In 1992, Barings sent *Nick Leeson* to trade in Singapore.'},
		{sceneId: 'two-jobs', role: 'escalation', claims: ['C05', 'C06'], narration: 'Nick Leeson ran the trading desk in Singapore for Barings and the back office as well; nobody in London asked how the profits were made.'},
		{sceneId: 'account-88888', role: 'escalation', claims: ['C07'], narration: 'He hid his losses in error account 88888, which was never checked by anyone.'},
	];
	const clar = clarityVariant(ctx, synth);
	check('clarity: surname after the first full-name mention', /^Leeson ran/.test(plainOf(clar.scenes, 'two-jobs')), plainOf(clar.scenes, 'two-jobs'));
	check('clarity splits a sentence longer than 18 words', splitMarkupSentences(clar.scenes[1].narration).length === 2, clar.scenes[1].narration);
	const dra = dramaVariant(ctx, synth);
	check('drama splits ", which …" into two sentences', /88888\. That was never checked by anyone\.$/.test(plainOf(dra.scenes, 'account-88888')), plainOf(dra.scenes, 'account-88888'));
	const vp = variantPrompt(ctx, 'compress', 45);
	check('variantPrompt lists claim ids, the target and the JSON shape', vp.prompt.includes('C21') && vp.prompt.includes('45 s') && vp.system.includes('"scenes"') && /Never invent/.test(vp.system));

	/* ------------------------------------------------ versions on a temp copy */
	const id = `zz-test-scripts-${process.pid}`;
	const dir = copyFixture(id);
	const prevProvider = process.env.IT_AI_PROVIDER;
	try {
		const epFile = path.join(dir, 'episode.json');
		const original = fs.readFileSync(epFile, 'utf8');
		const v1 = snapshotEpisode(id);
		check('snapshot creates v001-snapshot (draft, fact-checked)', v1.id === 'v001-snapshot' && v1.status === 'draft' && v1.factCheck?.ok === true, v1.id);
		const tctx = loadStoryContext(id);
		check('snapshot metrics: words, est seconds, actual seconds when narration is current', v1.metrics!.words > 50 && v1.metrics!.estSeconds > 50 && (tctx.basis !== 'narration' || v1.metrics!.actualSeconds === tctx.duration), JSON.stringify(v1.metrics));
		const again = snapshotEpisode(id);
		check('snapshot dedupes an identical episode script', again.id === v1.id && listVersions(id).versions.length === 1);

		const comp2 = await makeVariant(id, 'compress', {targetSeconds: 45});
		check('makeVariant compress → v002-compress with parent and passing fact check', comp2.id === 'v002-compress' && comp2.parentId === v1.id && comp2.factCheck?.ok === true && comp2.targetSeconds === 45);
		check('compress version cuts est seconds ≥15 %', comp2.metrics!.estSeconds <= v1.metrics!.estSeconds * 0.85, `${v1.metrics!.estSeconds} → ${comp2.metrics!.estSeconds}`);
		check('compressed version has no actual seconds (script changed)', comp2.metrics!.actualSeconds === undefined);
		let allOk = true;
		for (const m of ['suspense', 'clarity', 'visual', 'drama'] as const) {
			const v = await makeVariant(id, m);
			if (!v.factCheck || v.factCheck.unsupported.length || v.origin !== m) allOk = false;
		}
		check('every variant version keeps factCheck.unsupported empty', allOk);
		check('version ids are sequential', listVersions(id).versions.map((v) => v.id.slice(0, 4)).join(',') === 'v001,v002,v003,v004,v005,v006');

		const badV = createVersion(id, {scenes: injected, origin: 'manual', label: 'injected', parentId: v1.id, createdBy: 'editor'});
		check('a version stating "£9 billion" fails its fact check', badV.factCheck?.ok === false && badV.factCheck.unsupported.some((f) => /9 billion/.test(f.value)));
		const refuse = await throws(() => applyVersion(id, badV.id), /fact check failed/);
		check('apply refuses a version with unsupported facts (lists them)', refuse.ok && refuse.details.some((d) => /9 billion/.test(d)), refuse.message);
		check('refused apply leaves episode.json untouched', fs.readFileSync(epFile, 'utf8') === original);

		const appr = approveVersion(id, comp2.id, 'tester', 'looks right');
		check('approve records who/when and sets status approved', appr.status === 'approved' && appr.approval?.by === 'tester' && !!appr.approval.at && listVersions(id).versions.find((v) => v.id === comp2.id)?.status === 'approved');
		const imm = await throws(() => updateDraft(id, comp2.id, comp2.scenes), /immutable/);
		check('approved versions are immutable (edit → error)', imm.ok, imm.message);
		check('approving twice is refused', (await throws(() => approveVersion(id, comp2.id, 'x'), /already approved/)).ok);
		const draft = updateDraft(id, badV.id, base);
		check('updateDraft re-runs the fact check of a draft', draft.factCheck?.ok === true && draft.changes.some((c) => /Edited/.test(c)));

		const res = applyVersion(id, comp2.id, {by: 'tester'});
		const after = fs.readFileSync(epFile, 'utf8');
		const raw = JSON.parse(after);
		check('apply snapshots first (identical script → the existing version is the backup)', res.backupVersionId === v1.id && res.applied === comp2.id);
		check('apply writes the version scenes, narration and claims into episode.json', raw.scenes.length === comp2.scenes.length && raw.scenes.every((s: any, i: number) => s.id === comp2.scenes[i].sceneId && (s.narration ?? '') === comp2.scenes[i].narration));
		check('apply sets story.scriptVersion and keeps unknown fields + formatting', raw.story?.scriptVersion === comp2.id && raw.$schema && raw.thumbnail && after.slice(0, 40) === original.slice(0, 40) && after.endsWith('\n') === original.endsWith('\n'));
		check('applied episode validates', validateEpisode(id).ok);
		check('index activeId / current point at the applied version', listVersions(id).activeId === comp2.id && currentVersionId(id) === comp2.id);

		// episode edited outside the version system → apply snapshots it as a new backup
		const edited = JSON.parse(after);
		edited.scenes[1].narration = 'Barings was one of the oldest banks in Britain.';
		fs.writeFileSync(epFile, JSON.stringify(edited, null, 2) + '\n');
		const res2 = applyVersion(id, v1.id);
		const backup = getVersion(id, res2.backupVersionId!);
		check('apply backs up an externally edited script as a new snapshot', backup.id !== v1.id && backup.id !== comp2.id && backup.scenes[1].narration === 'Barings was one of the oldest banks in Britain.');
		check('re-applying the snapshot restores removed scenes (visuals from the scene archive)', JSON.stringify(JSON.parse(fs.readFileSync(epFile, 'utf8')).scenes) === JSON.stringify(JSON.parse(original).scenes));

		const ghost = createVersion(id, {scenes: [...base.slice(0, 2), {sceneId: 'no-such-scene', narration: 'Barings was founded in 1762.', claims: ['C01']}], origin: 'manual', label: 'ghost'});
		const g = await throws(() => applyVersion(id, ghost.id), /not in episode\.json/);
		check('apply rejects unknown scene ids', g.ok, g.message);

		const dv = diffVersions(id, v1.id, comp2.id);
		check('diffVersions: per-scene a/b, dropped scenes, metric deltas, fact diff', dv.scenes.some((s) => s.b === null && s.a !== null) && dv.metrics.estSeconds < 0 && dv.metrics.words < 0 && dv.factDiff.ok && dv.factDiff.removed.length > 0, JSON.stringify(dv.metrics));

		const imp = await throws(() => importVersion(id, {scenes: [{sceneId: 'collapse', narration: 'Barings lost £9 billion.', claims: ['C21']}]}), /no verified claim/);
		check('import rejects unsupported facts', imp.ok, imp.message);
		const impOk = importVersion(id, {scenes: base.filter((s) => s.narration).map((s) => ({sceneId: s.sceneId, narration: s.narration, claims: s.claims}))}, {label: 'assistant reply'});
		check('import stores a supported reply as an "import" draft', impOk.origin === 'import' && impOk.factCheck?.ok === true);

		process.env.IT_AI_PROVIDER = 'manual';
		const ai = await throws(() => makeVariant(id, 'clarity', {ai: true}), /brief written/);
		check('AI variant with the manual provider writes a brief instead', ai.ok && fs.existsSync(path.join(labPaths(id).briefsDir, 'script-clarity.md')), ai.message);
	} finally {
		if (prevProvider === undefined) delete process.env.IT_AI_PROVIDER;
		else process.env.IT_AI_PROVIDER = prevProvider;
		fs.rmSync(dir, {recursive: true, force: true});
	}
	check('temp episode copy removed', !fs.existsSync(dir));
}
