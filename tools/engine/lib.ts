/**
 * RETENTION ENGINE (Node side): hook lab, script check, shot planner, playbook and learning maths.
 * Pure functions only; tools/engine/cli.mts does the file and network work. See docs/RETENTION_ENGINE.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import {ACTS, CAMS, ENGAGE_KINDS, FORMAT, PROPS, SETS, TIMES, beatsOf, hasOpener, hasReveal, offerOf, estimateTimeline, markedWords, norm, type EngineScene, type EngineScript, type EngineShot, type Timeline} from '../../src/engine/plan';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
export const ENGINE_DIR = path.join(ROOT, 'engine');
export const PLAYBOOK = path.join(ENGINE_DIR, 'playbook.json');

/* ───────── playbook ───────── */

export type VideoRecord = {
	dir: string; // samples/<dir>
	videoId?: string;
	title?: string;
	hook: string;
	stayed?: number; // % stayed to watch (owner's YouTube Studio number)
	apv?: number; // average % viewed (API or Studio)
	views?: number;
	durationS?: number;
	lines?: Array<{id: string; text: string; act?: string; lossPerSec: number; startRatio: number; endRatio: number}>;
	likes?: number;
	comments?: number;
	shares?: number;
	subs?: number; // subscribers gained from this video
	engage?: string; // engage kind used ('none' for older videos)
	source: string;
	updated: string;
};
export type Playbook = {
	version: 1;
	note: string;
	keeperLine: number; // stayed % worth keeping
	base: number;
	weights: Record<string, number>;
	featureCounts: Record<string, number>;
	scoutQueries: string[];
	trendWords: string[];
	lessons: string[];
	videos: VideoRecord[];
	lineStats: Record<string, {n: number; meanLossPerSec: number}>;
	engageStats: Record<string, {n: number; views: number; likesPer1k: number; commentsPer1k: number; sharesPer1k: number; subsPer1k: number}>;
	/** Last scoreboard number used ("Goat: N. You: 0."); the next episode gets goatCount + 1. */
	goatCount?: number;
};

export const loadPlaybook = (): Playbook => JSON.parse(fs.readFileSync(PLAYBOOK, 'utf8'));
export const savePlaybook = (p: Playbook) => fs.writeFileSync(PLAYBOOK, JSON.stringify(p, null, 1) + '\n');

/* ───────── hook lab ───────── */

const words = (h: string) => h.replace(/[*]/g, '').split(/\s+/).filter(Boolean);
/** Hook features: each is a yes/no question about the first line, so its effect can be learned from results. */
export const FEATURES: Record<string, {label: string; test: (h: string) => boolean}> = {
	you_first: {label: 'starts with You/Your', test: (h) => /^\W*(you|your|you're)\b/i.test(h)},
	money: {label: 'says an amount of money', test: (h) => /\$\s?\d|\b(million|billion|thousand|grand|hundred|dollars?|bucks|cents?)\b/i.test(h)},
	per_unit: {label: 'pay-per-action rule (every time / every second)', test: (h) => /\bevery (time|single|second|minute|hour|day|step|breath|beat)|\bper (second|minute|step|day)|\beach time\b/i.test(h)},
	catch_rule: {label: 'a catch in the hook (unless / but only / don\'t)', test: (h) => /\b(unless|but only|only in|don't|until|except)\b/i.test(h)},
	time_travel: {label: 'year or time travel', test: (h) => /\b(19|20)\d\d\b|went back|time.?travel/i.test(h)},
	crypto: {label: 'Bitcoin / crypto', test: (h) => /bitcoin|btc|crypto/i.test(h)},
	chewbert: {label: 'Chewbert in the hook', test: (h) => /chewbert|goat/i.test(h)},
	genius: {label: '"Genius." button', test: (h) => /\bgenius\b/i.test(h)},
	deal: {label: 'a deal: you sold / bought / borrowed', test: (h) => /\byou (sold|sell|bought|buy|borrow|borrowed|pay|paid|charge|charged)\b/i.test(h)},
	question: {label: 'opens with a question word', test: (h) => /^\W*(should|why|what|how|would|do)\b/i.test(h)},
	pun: {label: 'idiom or pun premise', test: (h) => /arm and a leg|haircut|liquid|burns? a hole|work for you|cash back|in labor|needs a/i.test(h)},
	short: {label: '12 words or fewer', test: (h) => words(h).length <= 12},
	long: {label: 'more than 18 words', test: (h) => words(h).length > 18},
};
export const featuresOf = (h: string) => Object.keys(FEATURES).filter((k) => FEATURES[k]!.test(h));

export type HookScore = {hook: string; score: number; features: string[]; trend: string[]; why: string[]};
/** Predicted "stayed %" style score: playbook base + learned weight of each feature + a small trend bonus. A ranking aid, not a promise. */
export const scoreHook = (full: string, pb: Playbook, trendWords: string[] = pb.trendWords): HookScore => {
	// Every hook opens with the fixed line "Chewbert has a deal for you."; only the offer after it is scored.
	const hook = offerOf(full);
	const fs_ = featuresOf(hook);
	let score = pb.base;
	const why: string[] = [];
	for (const f of fs_) {
		const w = pb.weights[f] ?? 0;
		score += w;
		if (Math.abs(w) >= 0.5) why.push(`${w > 0 ? '+' : ''}${w.toFixed(1)} ${FEATURES[f]!.label}`);
	}
	const hw = new Set(words(hook).map(norm));
	const trend = trendWords.filter((t) => hw.has(norm(t)));
	if (trend.length) {
		const b = Math.min(4, 2 * trend.length);
		score += b;
		why.push(`+${b} trending words: ${trend.join(', ')}`);
	}
	const n = words(hook).length;
	if (n > 14) {
		score -= (n - 14) * 0.8;
		why.push(`-${((n - 14) * 0.8).toFixed(1)} too long to say in 3 seconds (${n} words)`);
	}
	return {hook: full, score: Math.round(score * 10) / 10, features: fs_, trend, why};
};
export const rankHooks = (hooks: string[], pb: Playbook) => hooks.map((h) => scoreHook(h, pb)).sort((a, b) => b.score - a.score);

/** Learns feature weights from videos with a stayed %: (mean with feature − overall mean), shrunk toward 0 when few videos have it. */
export const fitWeights = (pb: Playbook): Playbook => {
	const vs = pb.videos.filter((v) => typeof v.stayed === 'number');
	if (vs.length < 3) return pb;
	const mean = vs.reduce((a, v) => a + v.stayed!, 0) / vs.length;
	const weights: Record<string, number> = {};
	const counts: Record<string, number> = {};
	for (const f of Object.keys(FEATURES)) {
		const withF = vs.filter((v) => FEATURES[f]!.test(v.hook));
		counts[f] = withF.length;
		if (!withF.length) continue;
		const m = withF.reduce((a, v) => a + v.stayed!, 0) / withF.length;
		weights[f] = Math.round(((m - mean) * withF.length) / (withF.length + 3) * 10) / 10;
	}
	return {...pb, base: Math.round(mean * 10) / 10, weights, featureCounts: counts};
};

/* ───────── script check ───────── */

export type Check = {level: 'ok' | 'warn' | 'error'; msg: string};
const endsLikeSentence = (t: string) => /[.!?]["'”)]?$/.test(t.replace(/\*/g, '').trim());

export const checkScript = (s: EngineScript, tl: Timeline, pb?: Playbook): Check[] => {
	const out: Check[] = [];
	const ok = (msg: string) => out.push({level: 'ok', msg});
	const warn = (msg: string) => out.push({level: 'warn', msg});
	const err = (msg: string) => out.push({level: 'error', msg});
	const secs = tl.end / tl.fps;
	const est = tl.estimated ? ' (estimated before voice)' : '';
	if (secs > 25) err(`Runs ${secs.toFixed(1)} s${est}: cut to under 25 s.`);
	else if (secs > 23) warn(`Runs ${secs.toFixed(1)} s${est}: close to the 25 s limit.`);
	else ok(`Runs ${secs.toFixed(1)} s${est}.`);
	const hook = s.scenes[0]?.text ?? '';
	if (!hasOpener(hook)) err(`The first line must start with "${FORMAT.opener}" and then the offer.`);
	const offer = offerOf(hook);
	const hw = words(offer).length;
	if (hw > 14) err(`The offer is ${hw} words: keep it to 14 or fewer so the stakes land fast.`);
	const hf = featuresOf(offer);
	if (!hf.includes('money') && !hf.includes('per_unit')) warn('The offer names no money and no rule: stakes are unclear.');
	if (pb) ok(`Hook score ${scoreHook(hook, pb).score} (keeper line ${pb.keeperLine}).`);
	const reveals = s.scenes.filter((x) => x.reveal || hasReveal(x.text));
	if (reveals.length !== 1) err(`Exactly one line must land on "${FORMAT.reveal}" (found ${reveals.length}).`);
	else {
		const r = reveals[0]!;
		const at = (tl.scenes[r.id] ?? 0) / tl.end;
		if (!hasReveal(r.text)) err(`Line "${r.id}" is marked reveal but does not say "${FORMAT.reveal}".`);
		if (r === s.scenes[s.scenes.length - 1]) err('The reveal cannot be the last line: the last line loops back to the opener.');
		else if (at < 0.5) warn(`The goat reveal starts at ${Math.round(at * 100)}%: it is the payoff, so put it in the last half.`);
		else ok(`Goat reveal "${r.id}" at ${Math.round(at * 100)}%.`);
	}
	if (!s.scoreboard?.goat) err('No scoreboard: run "npm run engine -- plan <dir> --write" to set "Goat: N. You: 0."');
	else ok(`End card: "Goat: ${s.scoreboard.goat}. You: ${s.scoreboard.you ?? 0}."`);
	if (s.post?.description && !s.post.description.includes(FORMAT.tagline)) warn(`The description is missing the tagline "${FORMAT.tagline}" (plan --write adds it).`);
	const twists = s.scenes.filter((x) => x.twist);
	if (twists.length > 1) err(`Mark at most one line with "twist": true (found ${twists.length}).`);
	else if (!twists.length) warn('No mid-video turn ("twist": true): a turn near the middle holds viewers before the goat reveal.');
	else {
		const at = (tl.scenes[twists[0]!.id] ?? 0) / tl.end;
		if (at < 0.35 || at > 0.7) warn(`Twist starts at ${Math.round(at * 100)}% of the video: aim for 35–70% (the middle).`);
		else ok(`Twist "${twists[0]!.id}" at ${Math.round(at * 100)}%.`);
	}
	const last = s.scenes[s.scenes.length - 1];
	if (last) {
		if (endsLikeSentence(last.text)) err(`Last line "${last.id}" ends a sentence: end it mid-sentence so it runs into the first line (loop).`);
		else ok(`Loop: "…${last.text.replace(/\*/g, '').split(' ').slice(-3).join(' ')}" → "${hook.replace(/\*/g, '').split(' ').slice(0, 4).join(' ')}…"`);
		if ((last.pause ?? 0.3) > 0.05) warn('Last line has a pause: set "pause": 0 so the loop is seamless.');
	}
	for (const sc of s.scenes) {
		const n = words(sc === s.scenes[0] ? offerOf(sc.text) : sc.text).length;
		if (n > 16) warn(`Line "${sc.id}" is ${n} words: split it.`);
		if (!/\*/.test(sc.text)) warn(`Line "${sc.id}" has no *gold* or **red** caption word.`);
		const sh = sc.shot;
		if (s.comp === 'EngineEpisode') {
			if (!sh?.act) warn(`Line "${sc.id}" has no shot.act yet: run "npm run engine -- plan <dir> --write".`);
			if (sh?.set && !SETS.includes(sh.set)) err(`Line "${sc.id}": unknown set "${sh.set}" (${SETS.join(', ')}).`);
			if (sh?.time && !TIMES.includes(sh.time)) err(`Line "${sc.id}": unknown time "${sh.time}" (${TIMES.join(', ')}).`);
			if (sh?.cam && !CAMS.includes(sh.cam)) err(`Line "${sc.id}": unknown cam "${sh.cam}" (${CAMS.join(', ')}).`);
			if (sh?.act && !ACTS.includes(sh.act)) err(`Line "${sc.id}": unknown act "${sh.act}" (${ACTS.join(', ')}).`);
			if (sh?.prop && !PROPS.includes(sh.prop)) err(`Line "${sc.id}": unknown prop "${sh.prop}" (${PROPS.join(', ')}).`);
			if (sh?.hit && !markedWords(sc.text).some((w) => norm(w.text) === norm(sh.hit!))) err(`Line "${sc.id}": hit word "${sh.hit}" is not in the line.`);
		}
	}
	if (s.scenes.some((x) => x.shot?.money !== undefined) && !s.counter) warn('Lines set money but there is no "counter" label.');
	if (!s.engage) warn('No "engage" ending: add a question, an A-or-B choice or a part-two nudge so viewers comment and subscribe.');
	else {
		if (!ENGAGE_KINDS.includes(s.engage.kind)) err(`engage.kind must be one of ${ENGAGE_KINDS.join(', ')}.`);
		if (s.engage.text.length > 60) warn(`engage.text is ${s.engage.text.length} characters: keep the on-screen question under 60.`);
		if (s.engage.kind === 'choice' && !s.engage.options) warn('engage kind "choice" needs two options.');
		if (s.post?.description && !s.post.description.includes(s.engage.text)) warn('The description does not repeat the engage question (run plan --write to add it).');
		ok(`Engagement: ${s.engage.kind} "${s.engage.text}".`);
	}
	if (!s.post?.title) warn('No post.title yet.');
	else if (s.post.title.length > 70) warn(`Title is ${s.post.title.length} characters: keep it under 70.`);
	const ids = new Set<string>();
	for (const sc of s.scenes) {
		if (ids.has(sc.id)) err(`Duplicate line id "${sc.id}".`);
		ids.add(sc.id);
	}
	return out;
};

/* ───────── shot planner ───────── */

const NUM: Record<string, number> = {one: 1, a: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100};
const SCALE: Record<string, number> = {thousand: 1e3, grand: 1e3, k: 1e3, million: 1e6, billion: 1e9};
/** Biggest money amount said in a line ("fifty grand", "$10,000", "a million dollars"), or undefined. */
export const moneyIn = (text: string): number | undefined => {
	const t = text.replace(/\*/g, '').toLowerCase();
	let best: number | undefined;
	for (const m of t.matchAll(/\$\s?([\d,.]+)\s*(k|thousand|grand|million|billion)?/g)) {
		const v = parseFloat(m[1]!.replace(/,/g, '')) * (m[2] ? SCALE[m[2]]! : 1);
		if (!isNaN(v)) best = Math.max(best ?? 0, v);
	}
	for (const m of t.matchAll(/\b(a|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred|\d+)\s+(?:hundred\s+)?(thousand|grand|million|billion)\b/g)) {
		const n = /^\d+$/.test(m[1]!) ? parseInt(m[1]!, 10) : NUM[m[1]!]!;
		const v = n * (m[0].includes('hundred ') ? 100 : 1) * SCALE[m[2]!]!;
		best = Math.max(best ?? 0, v);
	}
	return best;
};

const SFX: Partial<Record<NonNullable<EngineShot['act']>, [string, number]>> = {
	smash: ['glass', 0.55],
	crash: ['carcrash', 0.6],
	spill: ['coinpour', 0.5],
	pour: ['coinpour', 0.45],
	trip: ['cartoonfall', 0.55],
	'goat-eats': ['pop', 0.6],
	'goat-in': ['scratch', 0.45],
	'goat-rich': ['chaching', 0.55],
	cheer: ['chaching', 0.45],
	rain: ['chaching', 0.4],
	chase: ['zoom', 0.4],
};

const pickHit = (sc: EngineScene) => {
	const ws = markedWords(sc.text);
	const e = ws.find((w) => w.emphasis === 'crimson') ?? ws.find((w) => w.emphasis);
	return (e ?? ws[Math.floor(ws.length / 2)] ?? ws[0])?.text.replace(/[.,!?:;]+$/, '');
};

/**
 * Fills in a shot for every line that has none, from what the line says, and adds a sound effect on each hit word.
 * Lines that already have a shot keep it (only missing fields are filled). Returns a new script.
 */
export const autoPlan = (s: EngineScript): {script: EngineScript; notes: string[]} => {
	const notes: string[] = [];
	const n = s.scenes.length;
	let goatSeen = false;
	const rotation: Array<NonNullable<EngineShot['cam']>> = ['orbit', 'low', 'wide', 'push', 'whip'];
	let r = 0;
	let money: number | undefined;
	const scenes = s.scenes.map((sc, i) => {
		const t = sc.text.replace(/\*/g, '').toLowerCase();
		const sh: EngineShot = {...(sc.shot ?? {})};
		const has = (re: RegExp) => re.test(t);
		const goat = has(/chewbert|goat/);
		let act: EngineShot['act'] | undefined;
		const reveal = !!sc.reveal || hasReveal(sc.text);
		if (i === 0 && hasOpener(sc.text)) act = 'goat-pitch';
		else if (reveal) act = 'goat-rich';
		else if (goat && has(/\b(eat|eats|ate|chew|chews|chewing|swallow|swallows)\b/)) act = 'goat-eats';
		else if (goat && !goatSeen) act = 'goat-in';
		else if (has(/\b(chase|chases|run|runs|ran|after him)\b/)) act = 'chase';
		else if (has(/\b(trip|trips|fall|falls|fell|slip|slips)\b/)) act = 'trip';
		else if (has(/\b(smash|smashes|break|breaks|piggy)\b/)) act = 'smash';
		else if (has(/\b(crash|crashes|car|truck|bus)\b/)) act = 'crash';
		else if (has(/\b(rain|rains|showers?|falls from)\b/)) act = 'rain';
		else if (has(/\b(spill|spills|drop|drops|coins?)\b/)) act = 'spill';
		else if (sc.twist) act = 'shock';
		else if (has(/\b(broke|zero|nothing|lost|owe|bill)\b/)) act = 'sad';
		else if (has(/\b(won|win|rich|genius|million|billion|grand|laugh|laughs|cry)\b/)) act = 'cheer';
		else if (has(/\b(walk|walks|arrive|arrives|shows up)\b/)) act = 'walk';
		if (goat) goatSeen = true;
		sh.act ??= act ?? (i === 0 ? 'cheer' : 'stand');
		if (i === 0) sh.cam ??= 'push';
		if (sc.twist || reveal) {
			sh.cam ??= 'crash';
			sh.slowmo ??= true;
		}
		if (sh.act === 'chase') sh.cam ??= 'chase';
		if (sh.act === 'crash' || sh.act === 'smash') sh.cam ??= 'crash';
		if (i === n - 1) {
			const first = s.scenes[0]!.shot ?? {};
			sh.cam ??= first.cam ?? 'push';
			sh.set ??= first.set ?? 'street';
			sh.time ??= first.time ?? 'day'; // same look as frame 0 so the loop is seamless
		}
		sh.cam ??= rotation[r++ % rotation.length];
		if (has(/\bbeach|ocean|sand\b/)) sh.set ??= 'beach';
		else if (has(/\bhouse|suburb|neighbou?r|yard|backyard\b/)) sh.set ??= 'suburb';
		else if (has(/\bfactory|warehouse|industrial|port\b/)) sh.set ??= 'industrial';
		if (i === 0) {
			sh.set ??= 'street';
			sh.time ??= 'day';
			sh.prop ??= /bitcoin|coin/.test(t) ? 'coin' : /card/.test(t) ? 'card' : /phone/.test(t) ? 'phone' : /ticket/.test(t) ? 'ticket' : 'cash';
		}
		const m = moneyIn(sc.text);
		// A line that states the rule ("every time", "per", "costs") sets no amount; any other amount is the new total.
		const isRule = /\b(every|each|per|costs?)\b/.test(t);
		if (m !== undefined && sh.money === undefined && !isRule) {
			money = m; // an amount said outside a rule line is the new total
			sh.money = /\b(lose|lost|owe|gone|zero|broke)\b/.test(t) ? 0 : money;
			if (sh.money === 0) money = 0;
		} else if (/\b(zero|broke|lost it all|nothing left|with nothing|left with nothing)\b/.test(t) && sh.money === undefined && money !== undefined) {
			sh.money = 0;
			money = 0;
		}
		sh.hit ??= reveal ? 'goat' : pickHit(sc);
		const out: EngineScene = {...sc, shot: sh};
		if (reveal) out.reveal = true;
		return out;
	});
	const sfx = [...(s.sfx ?? [])];
	for (const sc of scenes) {
		const e = SFX[sc.shot.act!];
		if (!e || !sc.shot.hit) continue;
		if (sfx.some((x) => x[1] === sc.id && x[0] === e[0])) continue;
		sfx.push([e[0], sc.id, sc.shot.hit, 0, e[1]]);
		notes.push(`sound "${e[0]}" on "${sc.shot.hit}" (${sc.id})`);
	}
	let post = s.post;
	if (post && !post.description.includes(FORMAT.tagline)) {
		post = {...post, description: `${post.description}\n\n${FORMAT.tagline}`};
		notes.push('added the tagline to the description');
	}
	if (post && s.engage && !post.description.includes(s.engage.text)) {
		const q = `${s.engage.text}${s.engage.options ? ` Comment "${s.engage.options[0]}" or "${s.engage.options[1]}"` : ''} 👇`;
		const d0 = post.description.replace(`\n\n${FORMAT.tagline}`, '');
		post = {...post, description: `${d0}\n\n${q}\n\n${FORMAT.tagline}`};
		notes.push('added the engage question to the description');
	}
	const counter = s.counter ?? (scenes.some((x) => x.shot.money !== undefined) ? {label: 'YOUR MONEY'} : undefined);
	return {script: {...s, comp: 'EngineEpisode', scenes, sfx, ...(counter ? {counter} : {}), ...(post ? {post} : {})}, notes};
};

export const timelineFor = (dir: string, s: EngineScript): Timeline => {
	const p = path.join(dir, 'timeline.json');
	if (fs.existsSync(p)) {
		const t = JSON.parse(fs.readFileSync(p, 'utf8')) as Timeline;
		const ids = s.scenes.map((x) => x.id);
		const same = ids.every((id) => id in t.scenes) && Object.keys(t.scenes).length === ids.length;
		if (same && (!t.estimated || true)) return t;
	}
	return estimateTimeline(s);
};

/* ───────── learning loop maths ───────── */

export type Curve = Array<{ratio: number; watch: number}>;
/** Ties a retention curve to the lines of the script: how many viewers each line lost per second. */
export const lineLosses = (curve: Curve, s: EngineScript, tl: Timeline, durationS?: number) => {
	const dur = durationS ?? tl.end / tl.fps;
	const at = (ratio: number) => {
		const pts = curve.filter((p) => p.ratio <= ratio);
		const a = pts[pts.length - 1] ?? curve[0]!;
		const b = curve.find((p) => p.ratio > ratio) ?? a;
		if (b.ratio === a.ratio) return a.watch;
		return a.watch + ((b.watch - a.watch) * (ratio - a.ratio)) / (b.ratio - a.ratio);
	};
	const beats = beatsOf(s, tl);
	return beats.map((b) => {
		const r0 = Math.max(Math.min(1, b.start / tl.fps / dur), b.index === 0 ? 1 / dur : 0); // skip the first second (swipes)
		const r1 = Math.min(1, b.end / tl.fps / dur);
		const secs = Math.max(0.3, (r1 - r0) * dur);
		return {id: b.id, text: s.scenes[b.index]!.text.replace(/\*/g, ''), act: b.shot.act, startRatio: r0, endRatio: r1, lossPerSec: Math.round(((at(r0) - at(r1)) / secs) * 1000) / 1000};
	});
};

export const updateLineStats = (pb: Playbook): Playbook => {
	const acc: Record<string, {n: number; sum: number}> = {};
	for (const v of pb.videos) for (const l of v.lines ?? []) {
		const k = (l as {act?: string}).act ?? 'unplanned';
		acc[k] ??= {n: 0, sum: 0};
		acc[k]!.n++;
		acc[k]!.sum += l.lossPerSec;
	}
	const lineStats: Playbook['lineStats'] = {};
	for (const [k, v] of Object.entries(acc)) lineStats[k] = {n: v.n, meanLossPerSec: Math.round((v.sum / v.n) * 1000) / 1000};
	return {...pb, lineStats};
};

/** Finds the samples/<dir> for each uploaded video id, from the upload lines in CLAUDE.md and each script's "out". */
export const uploadsFromClaudeMd = (): Record<string, string> => {
	const md = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');
	const outToDir: Record<string, string> = {};
	for (const d of fs.readdirSync(path.join(ROOT, 'samples'))) {
		const p = path.join(ROOT, 'samples', d, 'script.json');
		if (!fs.existsSync(p)) continue;
		try {
			const s = JSON.parse(fs.readFileSync(p, 'utf8'));
			if (s.out) outToDir[s.out] = d;
		} catch {
			/* skip */
		}
	}
	const map: Record<string, string> = {};
	for (const line of md.split('\n')) {
		const id = line.match(/youtu\.be\/([\w-]{11})|shorts\/([\w-]{11})/);
		const mp4 = line.match(/samples\/([\w.-]+)\.mp4/);
		const vid = id?.[1] ?? id?.[2];
		if (vid && mp4 && outToDir[mp4[1]!]) map[vid] = outToDir[mp4[1]!]!;
	}
	return map;
};

/** Engagement per 1,000 views for each ending kind, so the next script can use the ending that gets comments and subscribers. */
export const updateEngageStats = (pb: Playbook): Playbook => {
	const acc: Record<string, {n: number; views: number; likes: number; comments: number; shares: number; subs: number}> = {};
	for (const v of pb.videos) {
		if (!v.views) continue;
		const k = v.engage ?? 'none';
		acc[k] ??= {n: 0, views: 0, likes: 0, comments: 0, shares: 0, subs: 0};
		const a = acc[k]!;
		a.n++;
		a.views += v.views;
		a.likes += v.likes ?? 0;
		a.comments += v.comments ?? 0;
		a.shares += v.shares ?? 0;
		a.subs += v.subs ?? 0;
	}
	const r = (x: number, views: number) => Math.round((x / Math.max(1, views)) * 1000 * 100) / 100;
	const engageStats: Playbook['engageStats'] = {};
	for (const [k, a] of Object.entries(acc)) engageStats[k] = {n: a.n, views: a.views, likesPer1k: r(a.likes, a.views), commentsPer1k: r(a.comments, a.views), sharesPer1k: r(a.shares, a.views), subsPer1k: r(a.subs, a.views)};
	return {...pb, engageStats};
};
