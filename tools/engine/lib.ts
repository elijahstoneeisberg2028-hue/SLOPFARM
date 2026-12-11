/**
 * RETENTION ENGINE (Node side): hook lab, script check, shot planner, playbook and learning maths.
 * Pure functions only; tools/engine/cli.mts does the file and network work. See docs/RETENTION_ENGINE.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import {ACTS, CAMS, ENGAGE_KINDS, FORMAT, PROPS, SETS, TIMES, beatsOf, hasOpener, hasReveal, hasSignature, isMoneyWord, isRoom, moneyIn, offerOf, openerOf, estimateTimeline, markedWords, norm, stakeOf, type EngineScene, type EngineScript, type EngineShot, type SetKind, type Timeline} from '../../src/engine/plan';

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
	opener?: 'deal' | 'you'; // which opener the episode used (A/B test)
	goat?: number; // its "Goat: N" number
	views24?: number; // views 24 h after posting (YouTube Studio)
	views48?: number; // views 48 h after posting (YouTube Studio)
	stayed24?: number; // stayed % at 24 h and 48 h (YouTube Studio), so both checks sit side by side in one sheet
	stayed48?: number;
	apv24?: number; // average % viewed at 24 h and 48 h
	apv48?: number;
	studio?: {apv?: number; views?: number; date: string}; // numbers typed in from YouTube Studio win over the API
	/** API stand-in for "stayed to watch": engagedViews / views (views counts every start incl. swipe-aways). */
	engagedPct?: number;
	/** stayed % estimated from engagedPct with the calibration in Playbook.stayedProxy (only when it passed). */
	stayedEst?: number;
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
	/** The opener A/B test: which opener each Goat number gets, and the default after the schedule ends. */
	abTest?: {name: string; note: string; schedule: Record<string, 'deal' | 'you'>; after: 'deal' | 'you'};
	/** How well engagedViews/views predicts the Studio "stayed to watch" % (npm run engine -- proxy). */
	stayedProxy?: {n: number; r: number; slope: number; intercept: number; maeLoo: number; usable: boolean; date: string; rows: Array<{dir: string; stayed: number; engagedPct: number; views: number}>};
};

/** Linear fit stayed = intercept + slope * engagedPct, Pearson r, and leave-one-out mean absolute error. */
export const fitProxy = (rows: Array<{stayed: number; engagedPct: number}>) => {
	const fit = (xs: typeof rows) => {
		const n = xs.length;
		const mx = xs.reduce((a, r) => a + r.engagedPct, 0) / n;
		const my = xs.reduce((a, r) => a + r.stayed, 0) / n;
		let sxy = 0, sxx = 0, syy = 0;
		for (const r of xs) {
			sxy += (r.engagedPct - mx) * (r.stayed - my);
			sxx += (r.engagedPct - mx) ** 2;
			syy += (r.stayed - my) ** 2;
		}
		const slope = sxx ? sxy / sxx : 0;
		return {slope, intercept: my - slope * mx, r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0};
	};
	const all = fit(rows);
	let err = 0;
	for (let i = 0; i < rows.length; i++) {
		const f = fit(rows.filter((_, j) => j !== i));
		err += Math.abs(f.intercept + f.slope * rows[i]!.engagedPct - rows[i]!.stayed);
	}
	const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
	return {n: rows.length, r: round(all.r), slope: round(all.slope, 3), intercept: round(all.intercept), maeLoo: round(rows.length ? err / rows.length : 99, 1)};
};

/** The opener for the Short with this Goat number, from the A/B schedule. */
export const openerFor = (pb: Playbook, goat: number): 'deal' | 'you' => pb.abTest?.schedule[String(goat)] ?? pb.abTest?.after ?? 'deal';

/** One row per posted Short: engine/scoreboard.csv (open it in Sheets or Excel). Studio numbers win over the API. */
export const scoreboardCsv = (pb: Playbook) => {
	const head = ['goat', 'dir', 'title', 'opener', 'formula', 'stayed', 'apv', 'views', 'stayed24', 'apv24', 'views24', 'stayed48', 'apv48', 'views48', 'comments', 'likes', 'subs', 'updated'];
	const esc = (v: unknown) => (v === undefined || v === null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
	const rows = [...pb.videos].sort((a, b) => (a.goat ?? 0) - (b.goat ?? 0)).map((v) => [v.goat, v.dir, v.title, v.opener, featuresOf(v.hook).join(' '), v.stayed, v.studio?.apv ?? v.apv, v.studio?.views ?? v.views, v.stayed24, v.apv24, v.views24, v.stayed48, v.apv48, v.views48, v.comments, v.likes, v.subs, v.updated].map(esc).join(','));
	fs.writeFileSync(path.join(ENGINE_DIR, 'scoreboard.csv'), [head.join(','), ...rows].join('\n') + '\n');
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
	const kind = openerOf(s);
	if (kind === 'deal' && !hasOpener(hook, 'deal')) err(`This episode uses the "deal" opener: the first line must start with "${FORMAT.opener}" and then the offer.`);
	if (kind === 'you' && !hasOpener(hook, 'you')) err('This episode uses the "you" opener: the first line must start with "You" and the premise (no "Chewbert has a deal").');
	ok(`Opener: ${kind}${s.opener ? '' : ' (default)'}.`);
	if (kind === 'deal') warn(`Since 10 Dec the first line is "You + premise" and "${FORMAT.signature}" comes second (set "opener": "you").`);
	// Signature line: "Don't worry. Chewbert has a deal for you." in every Short, landing by about 6 s (owner, 10 Dec 2026).
	const sig = s.scenes.find((x, i) => i > 0 && hasSignature(x.text));
	if (!sig && kind !== 'deal') err(`Missing the signature line "${FORMAT.signature}" (plan --write adds it as line 2).`);
	else if (sig) {
		const at = (tl.scenes[sig.id] ?? 0) / tl.fps;
		if (at > FORMAT.signatureBy + 0.5) err(`The signature line starts at ${at.toFixed(1)} s${est}: it must land by about ${FORMAT.signatureBy} s (shorten the first line).`);
		else ok(`Signature line "${sig.id}" at ${at.toFixed(1)} s.`);
	}
	for (const c of timingChecks(s, tl)) out.push(c);
	for (const c of flopChecks(s)) out.push(c);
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
	// no on-screen scoreboard any more (owner, Dec 2026: overlays look AI-made); the goat count is still tracked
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
	if (!s.engage) warn('No "engage" ending: add a question, an A-or-B choice or a part-two nudge so viewers comment and subscribe.');
	else {
		if (!ENGAGE_KINDS.includes(s.engage.kind)) err(`engage.kind must be one of ${ENGAGE_KINDS.join(', ')}.`);
		if (s.engage.text.length > 60) warn(`engage.text is ${s.engage.text.length} characters: keep the question under 60 (it goes in the description and pinned comment, not on screen).`);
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

/* ───────── time-based rules (owner's review, Dec 11) ───────── */

const secOf = (tl: Timeline, frame: number) => frame / tl.fps;
/** Frame where the hook's first money word starts, or undefined. */
export const moneyWordAt = (s: EngineScript, tl: Timeline): number | undefined => {
	const id = s.scenes[0]?.id;
	return tl.words.find((w) => w.scene === id && isMoneyWord(w.text))?.start;
};
/** Frames where something happens on screen: each line's hit word, every sound effect cue and every money change. */
export const eventFrames = (s: EngineScript, tl: Timeline): number[] => {
	const ev = new Set<number>([0]);
	for (const b of beatsOf(s, tl)) {
		ev.add(b.start);
		ev.add(b.hitAt);
	}
	for (const x of s.sfx ?? []) {
		const [, id, word] = x;
		const w = word ? tl.words.find((y) => y.scene === id && norm(y.text) === norm(word)) : undefined;
		const f = w?.start ?? tl.scenes[id];
		if (f !== undefined) ev.add(f);
	}
	return [...ev].sort((a, b) => a - b);
};

export const timingChecks = (s: EngineScript, tl: Timeline): Check[] => {
	const out: Check[] = [];
	const est = tl.estimated ? ' (estimated; build the voice for the real number)' : '';
	const kind = openerOf(s);
	const mw = moneyWordAt(s, tl);
	if (mw === undefined) out.push({level: 'error', msg: 'The hook never says an amount of money: say it in the first line.'});
	else {
		const t = secOf(tl, mw);
		// Money by 1.5 s is the frame-0 rule from the hits; the 'deal' arm of the A/B test is allowed to miss it.
		if (t > 1.5) out.push({level: kind === 'deal' ? 'warn' : 'error', msg: `The first money word lands at ${t.toFixed(2)} s${est}: hits show money by 1.5 s${kind === 'deal' ? ' (expected for the "deal" opener in the A/B test)' : ''}.`});
		else out.push({level: 'ok', msg: `Money word at ${t.toFixed(2)} s${est}.`});
		if (t > 2.5) out.push({level: 'error', msg: `The offer's money lands after 2.5 s (${t.toFixed(2)} s${est}): shorten the offer.`});
	}
	const hookId = s.scenes[0]?.id;
	const next = s.scenes[1]?.id;
	if (hookId && next && tl.scenes[next] !== undefined) {
		const hs = secOf(tl, tl.scenes[next]!);
		if (hs > 3.2) out.push({level: 'warn', msg: `The hook line runs ${hs.toFixed(2)} s${est}: aim for 3 s or less (the demo hook ran 3.86 s).`});
	}
	// Frame 0: hero on screen (always), money on screen (a cash stack in the 3D scene from frame 0, in both openers;
	// captions are the only overlay, owner Dec 2026), camera already moving.
	const stake = stakeOf(s.scenes[0]?.text ?? '');
	if (!stake) out.push({level: 'warn', msg: 'Frame 0: the hook names no amount: say the money in the first line ("You get $1,000 every time...").'});
	else out.push({level: 'ok', msg: `Frame 0: hero and a cash stack on screen; the hook's stake is ${stake.amount.toLocaleString('en-US')}${stake.per ? ' / ' + stake.per : ''}.`});
	// Escalation: the money should climb from the hook toward the twist (small to absurdly big).
	{
		const twistI = s.scenes.findIndex((x) => x.twist || x.reveal || hasReveal(x.text));
		const upTo = twistI > 0 ? s.scenes.slice(0, twistI) : s.scenes;
		const vals = upTo.map((x) => x.shot?.money ?? moneyIn(x.text)).filter((v): v is number => v !== undefined && v > 0);
		const drop = vals.findIndex((v, i) => i > 0 && v < vals[i - 1]! * 0.5);
		if (vals.length >= 2 && vals.every((v) => v <= vals[0]!)) out.push({level: 'ok', msg: 'Escalation: a losing story (the money drains from the hook), so the losses carry the build.'});
		else if (vals.length >= 2 && drop > 0) out.push({level: 'warn', msg: `Escalation: the money drops from ${vals[drop - 1]!.toLocaleString('en-US')} to ${vals[drop]!.toLocaleString('en-US')} before the twist; hits keep climbing until the twist.`});
		else if (vals.length >= 2 && vals[vals.length - 1]! < vals[0]! * 10) out.push({level: 'warn', msg: `Escalation: the money only goes from ${vals[0]!.toLocaleString('en-US')} to ${vals[vals.length - 1]!.toLocaleString('en-US')} before the twist; hits end at least 10x bigger (absurdly big).`});
		else if (vals.length >= 2) out.push({level: 'ok', msg: `Escalation: ${vals[0]!.toLocaleString('en-US')} up to ${vals[vals.length - 1]!.toLocaleString('en-US')} before the twist.`});
	}
	const cam0 = s.scenes[0]?.shot?.cam;
	if (s.scenes[0]?.shot?.act !== 'goat-pitch' && cam0 === 'wide') out.push({level: 'warn', msg: 'Frame 0: the hook camera is "wide" (barely moves); use push, crash, whip or orbit so the frame is moving at 0.'});
	// Re-hooks: something new must happen at least every ~3 s.
	const ev = [...eventFrames(s, tl), tl.end];
	for (let i = 1; i < ev.length; i++) {
		const gap = secOf(tl, ev[i]! - ev[i - 1]!);
		if (gap > 3) {
			const b = beatsOf(s, tl).find((x) => ev[i - 1]! >= x.start && ev[i - 1]! < x.end);
			out.push({level: 'warn', msg: `Re-hook gap: nothing new for ${gap.toFixed(1)} s from ${secOf(tl, ev[i - 1]!).toFixed(1)} s${b ? ` (line "${b.id}")` : ''}: add a hit word, a sound or a money change.`});
		}
	}
	return out;
};

/** Patterns from the channel's flops (owner's review): warnings only. */
export const FLOPS: Array<{test: RegExp; msg: string; hookOnly?: boolean}> = [
	{test: /\bpenn(y|ies)\b|\bpizza\b/i, msg: 'Penny / pizza premise: those flopped on the channel.', hookOnly: true},
	{test: /\b(compound(ing)?|interest rate|apr|percent|per ?cent|exponential|doubl(e|es|ing) every|formula|equation|calculat\w*|maths?)\b|%/i, msg: 'Sounds like a maths lesson: flops on the channel; keep it a story.'},
	{test: /\b(breaking|announced|reported|news|this week|today|senators?|congress|the fed|ceo said|according to)\b/i, msg: 'Echoes the news: flops on the channel; keep it a made-up premise.', hookOnly: true},
];
export const flopChecks = (s: EngineScript): Check[] => {
	const out: Check[] = [];
	s.scenes.forEach((sc, i) => {
		const t = (i === 0 ? offerOf(sc.text) : sc.text).replace(/\*/g, '');
		for (const f of FLOPS) if ((!f.hookOnly || i === 0) && f.test.test(t)) out.push({level: 'warn', msg: `Line "${sc.id}": ${f.msg}`});
	});
	// Fragment opener: the offer starts with a few words and a full stop ("2017. Your wedding.") instead of a sentence.
	const first = offerOf(s.scenes[0]?.text ?? '').split(/(?<=[.!?])\s+/)[0] ?? '';
	if (first.split(/\s+/).filter(Boolean).length <= 3) out.push({level: 'warn', msg: `Fragment opener "${first}": hits open with a full "You + premise" sentence.`});
	return out;
};

/* ───────── shot planner ───────── */

export {moneyIn} from '../../src/engine/plan';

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
	shock: ['impact', 0.5],
	sad: ['sadtrombone', 0.3],
	walk: ['impact', 0.35],
	stand: ['impact', 0.4],
	'goat-pitch': ['impact', 0.3],
};
/** Every hit gets an impact sound: acts with no sound of their own get this one. */
const IMPACT: [string, number] = ['impact', 0.45];

/** Background sound bed for each set (files made by tools/sfx/make_sfx.py), with its volume. */
const AMBIENCE: Record<SetKind, [string, number]> = {
	street: ['cityamb', 0.1], city: ['cityamb', 0.12], skyline: ['wind', 0.1], industrial: ['cityamb', 0.08], suburb: ['birds', 0.1],
	beach: ['waves', 0.12], ocean: ['waves', 0.14], tower: ['wind', 0.1], stadium: ['crowdamb', 0.14],
	bank: ['murmur', 0.1], shop: ['murmur', 0.09], office: ['murmur', 0.07], museum: ['murmur', 0.06], laundromat: ['washer', 0.1],
	living: ['roomtone', 0.08], bedroom: ['roomtone', 0.07], kitchen: ['roomtone', 0.08],
};

/** NEW PLACE EVERY STEP: the ladder from small places to absurdly big ones (owner's review, Dec 11). */
const LADDER: SetKind[][] = [
	['bedroom', 'kitchen', 'living', 'laundromat', 'shop'],
	['street', 'bank', 'office', 'museum', 'suburb'],
	['city', 'stadium', 'tower', 'skyline', 'ocean'],
];
const OUTDOOR: SetKind[] = ['street', 'suburb', 'beach', 'industrial', 'city', 'ocean', 'tower', 'stadium'];

/** A sign written for the joke ("WORLD RECORD", "SOLD OUT", a price tag) from what the line says, or none. */
export const signFor = (text: string): string | undefined => {
	const t = text.replace(/\*/g, '').toLowerCase();
	if (/\b(world record|record|fastest|biggest|longest)\b/.test(t)) return 'WORLD RECORD';
	if (/\bsold out\b/.test(t)) return 'SOLD OUT';
	if (/\b(bankrupt|bankruptcy)\b/.test(t)) return 'BANKRUPT';
	if (/\b(closed|closes|shut down)\b/.test(t)) return 'CLOSED';
	if (/\b(winner|wins|won|champion)\b/.test(t)) return 'WINNER';
	if (/\b(debt|owe|owes|loan)\b/.test(t)) return 'DEBT';
	if (/\b(sale|discount|half off|% off)\b/.test(t)) return 'SALE';
	if (/\bfree\b/.test(t)) return 'FREE';
	const m = moneyIn(text);
	if (m !== undefined && /\b(buy|buys|bought|price|costs?|for \$|pays?|paid|sells?|sold)\b/.test(t)) return `$${m.toLocaleString('en-US')}`;
	return undefined;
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
	// Seeded shot palettes: each episode gets its own order of camera moves, so two Shorts never cut the same way.
	const PALETTES: Array<Array<NonNullable<EngineShot['cam']>>> = [
		['orbit', 'low', 'wide', 'push', 'whip'],
		['low', 'whip', 'push', 'orbit', 'wide'],
		['whip', 'orbit', 'low', 'wide', 'push'],
		['push', 'low', 'orbit', 'whip', 'wide'],
	];
	const rotation = PALETTES[Math.abs(s.seed ?? 1) % PALETTES.length]!;
	let r = 0;
	const kind = openerOf(s);
	let money: number | undefined;
	const firstStake = stakeOf(s.scenes[0]?.text ?? '')?.amount ?? moneyIn(s.scenes[0]?.text ?? '');
	const twistAt = s.scenes.findIndex((x) => x.twist || x.reveal || hasReveal(x.text));
	let prevSet: SetKind | undefined;
	const usedSets = new Set<SetKind>();
	const isRoomSet = (x?: SetKind) => x !== undefined && isRoom(x);
	const scenes = s.scenes.map((sc, i): EngineScene & {shot: EngineShot} => {
		const t = sc.text.replace(/\*/g, '').toLowerCase();
		const sh: EngineShot = {...(sc.shot ?? {})};
		const has = (re: RegExp) => re.test(t);
		const goat = has(/chewbert|goat/);
		let act: EngineShot['act'] | undefined;
		const reveal = !!sc.reveal || hasReveal(sc.text);
		if (i === 0 && kind === 'deal' && hasOpener(sc.text, 'deal')) act = 'goat-pitch';
		else if (i > 0 && hasSignature(sc.text)) act = 'goat-pitch'; // Chewbert pitches the signature line to camera
		else if (i === 0) act = 'cheer'; // "You get $X...": the hero with the money, from frame 0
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
		if (has(/\b(jump ?scares?|boo|scream|screams|scares?)\b/)) sh.cam ??= 'scare';
		if (sh.act === 'crash' || sh.act === 'smash') sh.cam ??= 'crash';
		if (i === n - 1) {
			const first = s.scenes[0]!.shot ?? {};
			sh.cam ??= first.cam ?? 'push';
			sh.set ??= first.set ?? 'street';
			sh.time ??= first.time ?? 'day'; // same look as frame 0 so the loop is seamless
		}
		// Sets from what the line says (rooms, then outdoor, then giant scale). A line with no match keeps the last set.
		const SET_WORDS: Array<[RegExp, EngineShot['set']]> = [
			[/\b(laundry|laundromat|washer|washing machine|dryer|socks?)\b/, 'laundromat'],
			[/\b(bank|banks|loan|loans|vault|teller|atm|savings account)\b/, 'bank'],
			[/\b(museum|painting|paintings|exhibit|gallery)\b/, 'museum'],
			[/\b(office|boss|job|meeting|coworkers?|desk|salary|paycheck)\b/, 'office'],
			[/\b(couch|sofa|tv|netflix|living room|movie night)\b/, 'living'],
			[/\b(shop|store|mall|checkout|cashier|groceries|grocery)\b/, 'shop'],
			[/\b(bed|bedroom|sleep|sleeps|asleep|wakes? up|alarm|nap)\b/, 'bedroom'],
			[/\b(kitchen|fridge|cook|cooks|dinner|breakfast|oven)\b/, 'kitchen'],
			[/\b(ocean|sea|wave|waves)\b/, 'ocean'],
			[/\b(beach|sand)\b/, 'beach'],
			[/\b(water tower|tower|flood|floods)\b/, 'tower'],
			[/\b(house|suburb|neighbou?r|yard|backyard)\b/, 'suburb'],
			[/\b(factory|warehouse|industrial|port)\b/, 'industrial'],
			[/\b(stadium|arena|race|races|racing|olympics?|marathon|sprint|world record|finish line|running track|the track)\b/, 'stadium'],
			[/\b(the whole (city|country|world|planet)|every city|the world|the country|skyline)\b/, 'skyline'],
			[/\b(city|downtown|everyone|everybody|the whole town|traffic|highway)\b/, 'city'],
		];
		const setHit = SET_WORDS.find(([re]) => has(re));
		if (setHit) sh.set ??= setHit[1];
		// ESCALATION: small to absurdly big. Before the twist, a line whose money is 100x the opening stake (or that says
		// "billion", "the whole world"...) plays on a giant set, seen from above or from the ground looking up.
		const mNow = moneyIn(sc.text);
		const huge = has(/\b(billion|billions|trillion|the whole|entire|the world|every single|everyone on earth)\b/) || (mNow !== undefined && firstStake !== undefined && firstStake > 0 && mNow >= firstStake * 100 && mNow >= 1e6);
		if (huge && i > 0 && (twistAt < 0 || i < twistAt) && !sh.set) {
			sh.set = has(/\b(ocean|sea)\b/) ? 'ocean' : has(/\b(world|planet|country|billion|trillion)\b/) ? 'skyline' : 'city';
			notes.push(`escalation: "${sc.id}" plays on the ${sh.set} set`);
		}
		// NEW PLACE EVERY STEP: a line that names no place moves on to the next place on the ladder (small rooms first,
		// then the street and the bank, then giant places), never the place before it, and never a room for a chase.
		if (!sh.set && i > 0 && i < n - 1) {
			const u = twistAt > 0 ? Math.min(1, i / twistAt) : i / Math.max(1, n - 1);
			const tier = u < 0.34 ? 0 : u < 0.75 ? 1 : 2;
			const runs = sh.act === 'chase' || sh.act === 'crash';
			const pool = (runs ? [...LADDER[1]!, ...LADDER[2]!].filter((x) => OUTDOOR.includes(x)) : LADDER[tier]!).filter((x) => x !== prevSet);
			const fresh = pool.filter((x) => !usedSets.has(x));
			const from = fresh.length ? fresh : pool;
			sh.set = from[Math.abs((s.seed ?? 1) * 7 + i * 3) % from.length]!;
			notes.push(`new place: "${sc.id}" moves to the ${sh.set} set`);
		}
		if (sh.set === 'skyline' || sh.set === 'city' || sh.set === 'stadium') sh.cam ??= i % 2 ? 'aerial' : 'worm';
		else if (sh.set === 'tower' || sh.set === 'ocean') sh.cam ??= 'worm';
		sh.cam ??= rotation[r++ % rotation.length];
		// CUT on the stressed word: longer lines get a second, closer angle on the hit word
		const words = sc.text.split(/\s+/).filter(Boolean).length;
		if (i > 0 && words >= 8 && !sc.twist && !reveal && !['chase', 'goat-pitch', 'goat-rich', 'crash'].includes(sh.act ?? '')) sh.cut ??= true;
		// CROWD: crowds chant at a big money moment and cheer when the hero wins
		if (has(/\b(dogpile|dog pile|pile on|piles on|tackle|tackles|jump on|jumps on)\b/)) sh.crowd ??= 'dogpile';
		else if (has(/\b(stampede|everyone runs|everybody runs|rush|rushes|run for it)\b/)) sh.crowd ??= 'run';
		else if (has(/\b(turns? to look|everyone (turns|looks|stares)|everybody (turns|looks|stares)|silence|goes quiet|stares?)\b/)) sh.crowd ??= 'turn';
		if (has(/\b(crowd|everyone|everybody|people|fans|town)\b/)) sh.crowd ??= sh.act === 'cheer' ? 'cheer' : sh.money !== undefined || mNow !== undefined ? 'chant' : 'point';
		if (sh.set === 'stadium' && i > 0) sh.crowd ??= sh.act === 'cheer' || sh.act === 'goat-rich' ? 'cheer' : 'stare';
		// CROWDS OF HUNDREDS: outside, any crowd also fills the background with hundreds of people
		if (sh.crowd && !isRoomSet(sh.set)) sh.bigCrowd ??= true;
		// SIGNS: a sign written for the joke stands in the scene
		if (sh.sign === undefined) {
			const sg = signFor(sc.text);
			if (sg) sh.sign = sg;
		}
		if (i === 0) {
			sh.set ??= 'street';
			sh.time ??= 'day';
			sh.prop ??= /bitcoin|coin/.test(t) ? 'coin' : /card/.test(t) ? 'card' : /phone/.test(t) ? 'phone' : /ticket/.test(t) ? 'ticket' : /contract|sign|deal/.test(t) ? 'contract' : 'cash';
		} else if (/\b(contract|signs?|signed)\b/.test(t)) sh.prop ??= 'contract';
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
		if (i > 0 && sh.money !== undefined && !sh.slowmo) sh.ramp ??= true; // a quick speed ramp on every money change
		const out: EngineScene & {shot: EngineShot} = {...sc, shot: sh};
		// PAUSE before the punchline: a short silence before the twist's or the reveal's hit word (not the first word)
		if ((sc.twist || reveal) && out.beat === undefined && sh.hit) {
			const first = norm(markedWords(sc.text)[0]?.text ?? '');
			if (norm(sh.hit) !== first) {
				out.beat = [sh.hit, reveal ? 0.35 : 0.25];
				notes.push(`pause before "${sh.hit}" (${sc.id})`);
			}
		}
		if (reveal) out.reveal = true;
		if (sh.set) {
			prevSet = sh.set;
			usedSets.add(sh.set);
		}
		return out;
	});
	const sfx = [...(s.sfx ?? [])];
	// IMPACT ON EVERY HIT: each line's hit word gets a sound (the act's own, or an impact), and every change of place
	// gets a quick swish on the cut.
	let lastSet: SetKind | undefined;
	for (const sc of scenes) {
		const set = sc.shot.set ?? lastSet ?? 'street';
		if (lastSet !== undefined && set !== lastSet && !sfx.some((x) => x[1] === sc.id && x[0] === 'swish')) sfx.push(['swish', sc.id, null, 0, 0.3]);
		lastSet = set;
		const e = SFX[sc.shot.act!] ?? IMPACT;
		if (!sc.shot.hit) continue;
		if (sfx.some((x) => x[1] === sc.id && x[2] !== null)) continue; // the line already has a sound on a word
		sfx.push([e[0], sc.id, sc.shot.hit, 0, e[1]]);
		notes.push(`sound "${e[0]}" on "${sc.shot.hit}" (${sc.id})`);
	}
	// BACKGROUND SOUND for each place: one bed per kind of place, playing only under its lines.
	let ambience = s.ambience;
	if (!ambience) {
		const beds = new Map<string, [number, string[]]>();
		let cur: SetKind = 'street';
		for (const sc of scenes) {
			cur = sc.shot.set ?? cur;
			const [f, v] = AMBIENCE[cur];
			const e = beds.get(f) ?? [v, []];
			e[1].push(sc.id);
			beds.set(f, e);
		}
		ambience = [...beds].map(([f, [v, ids]]) => [f, v, ids] as [string, number, string[]]);
		notes.push(`background sound: ${ambience.map((x) => x[0]).join(', ')}`);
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
	const counter = s.counter; // no longer drawn on screen (owner, 10 Dec 2026); kept only so old scripts still load
	// Tension template: body-clock rules (blink, breath, heartbeat) get the heartbeat bed that goes silent before the lunge.
	let music = s.music;
	if (!music && /\b(blink|blinks|breath|breathe|breathes|heart|heartbeat)\b/i.test(s.scenes[0]?.text ?? '')) {
		music = 'tension';
		notes.push('music "tension": heartbeat bed, silence before the reveal, then the lunge');
	}
	return {script: {...s, comp: 'EngineEpisode', opener: kind, scenes, sfx, ambience, ...(music ? {music} : {}), ...(counter ? {counter} : {}), ...(post ? {post} : {})}, notes};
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

/** Finds the samples/<dir> for each uploaded video id, from the upload lines (docs/EPISODE_LOG.md, then CLAUDE.md) and each script's "out". */
export const uploadsFromClaudeMd = (): Record<string, string> => {
	// Upload lines now go to docs/EPISODE_LOG.md; the older ones are still in CLAUDE.md.
	const md = ['docs/EPISODE_LOG.md', 'CLAUDE.md'].map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
	const outToDir: Record<string, string> = {};
	const dirs = fs.readdirSync(path.join(ROOT, 'samples')).filter((d) => fs.existsSync(path.join(ROOT, 'samples', d, 'script.json')));
	for (const d of dirs) {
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
		if (!vid || !mp4) continue;
		if (outToDir[mp4[1]!]) map[vid] = outToDir[mp4[1]!]!;
		else {
			// older episodes have no "out" in script.json: match the mp4 name's tail to a samples folder, ignoring
			// dashes ("money-mistakes-34-atm-double" -> samples/atmdouble); the longest matching folder wins
			// the part after "money-mistakes-<n>-", without dashes, must equal the folder name without dashes
			// (so "23-piggy-bank" never matches samples/bank)
			const tail = mp4[1]!.replace(/^money-mistakes-\d+[a-z]?-/, '').replace(/-(v\d+|clean\d*|bleep)$/, '').replace(/-/g, '').toLowerCase();
			const hit = dirs.find((d) => d.replace(/-/g, '').toLowerCase() === tail);
			if (hit) map[vid] = hit;
		}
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
