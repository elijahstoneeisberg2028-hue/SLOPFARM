/**
 * RETENTION ENGINE command line.  npm run engine -- <command>
 *
 *   scout [--days 7]               this week's top Shorts in the niche -> engine/trends/ (YouTube key or your connection)
 *   hooks <dir>                    rank samples/<dir>/hooks.txt (one hook per line) -> samples/<dir>/hooks.ranked.md
 *   check <dir>                    script rules: under 25 s, hook, twist in the middle, loop ending, engagement ending
 *   plan <dir> [--write]           fill in a shot for every line + sound effects + counter; writes an estimated
 *                                  timeline when there is no voice yet; --write saves script.json
 *   props <dir>                    samples/<dir>/engine-props.json for the EngineEpisode render (episode.py does this)
 *   learn [--days 90]              your channel's numbers (your YouTube connection): retention per line, likes,
 *                                  comments, shares, subscribers -> engine/learn/latest.md + playbook
 *   stayed <dir> <percent> [--apv P] [--views N] [--at 24|48]
 *                                  record YouTube Studio numbers (Studio is the source of truth; the API lags), re-learn
 *   status                         playbook summary
 *   posted <dir> [videoId]         record that this episode went up, so the next one gets the next "Goat: N" (episode.py post does it)
 *   goat [N]                       show the scoreboard count, or set it to N (the number on your latest posted Short)
 *   ab                             the opener A/B test: schedule and results so far
 *   hits <dir>                     one frame per line on its hit word (episode.py stills uses it for a stills-first check)
 *
 * Opener A/B test (engine/playbook.json abTest): Goat 52-53 open "Chewbert has a deal for you.", Goat 54-55 open
 * "You get $X every time..."; plan fills in "opener" from the schedule. The hook lab is a tiebreaker only until about
 * 15 videos have a stayed %.
 *
 * Channel format (docs/RETENTION_ENGINE.md): opener (A/B: "Chewbert has a deal for you." or "You ...") + the offer; the reveal says
 * "It's always the goat."; end card "Goat: N. You: 0."; description ends "Not financial advice. Goat advice."
 */
import fs from 'node:fs';
import path from 'node:path';
import {ENGINE_DIR, ROOT, autoPlan, checkScript, featuresOf, fitProxy, fitWeights, lineLosses, loadPlaybook, openerFor, rankHooks, savePlaybook, scoreboardCsv, timelineFor, updateEngageStats, updateLineStats, uploadsFromClaudeMd, type Curve, type Playbook, type VideoRecord} from './lib';
import {FORMAT, beatsOf, estimateTimeline, hasOpener, hasSignature, offerOf, openerOf, withOpener, type EngineScript} from '../../src/engine/plan';

const [cmd, ...args] = process.argv.slice(2);
const flag = (name: string, d?: string) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] ?? 'true' : d;
};
const dirOf = (a?: string) => {
	if (!a) throw new Error('Give the episode folder, e.g. samples/engine-demo');
	const d = a.replace(/\\/g, '/').replace(/\/$/, '');
	return path.join(ROOT, d.startsWith('samples/') ? d : `samples/${d}`);
};
const readScript = (dir: string): EngineScript => JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));
const today = () => new Date().toISOString().slice(0, 10);
const write = (p: string, s: string) => {
	fs.mkdirSync(path.dirname(p), {recursive: true});
	fs.writeFileSync(p, s);
};

/* ── YouTube access on the owner's PC: an API key in YOUTUBE_API_KEY for public data, or the existing connection ── */
const ytPublic = async (endpoint: string, q: Record<string, string>): Promise<any> => {
	const key = process.env.YOUTUBE_API_KEY?.trim();
	const qs = new URLSearchParams(q);
	if (key) {
		qs.set('key', key);
		const r = await fetch(`https://www.googleapis.com/youtube/v3/${endpoint}?${qs}`);
		const b: any = await r.json();
		if (!r.ok) throw new Error(`YouTube ${endpoint} ${r.status}: ${JSON.stringify(b?.error?.message ?? b).slice(0, 200)}`);
		return b;
	}
	return ytOAuth(`https://www.googleapis.com/youtube/v3/${endpoint}?${qs}`);
};
const ytOAuth = async (url: string): Promise<any> => {
	const {googleFetch} = await import('../../pipeline/intel/youtube/auth');
	const r = await googleFetch(url);
	const b: any = await r.json();
	if (!r.ok) throw new Error(`${url.split('?')[0]} ${r.status}: ${JSON.stringify(b?.error?.message ?? b).slice(0, 200)}`);
	return b;
};
const isoSecs = (d: string) => {
	const m = d.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
	return m ? (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + +(m[3] ?? 0) : 0;
};

async function scout() {
	const pb = loadPlaybook();
	const days = +(flag('days', '7')!);
	const after = new Date(Date.now() - days * 864e5).toISOString().replace(/\.\d{3}Z$/, 'Z');
	const ids = new Set<string>();
	for (const q of pb.scoutQueries) {
		const r = await ytPublic('search', {part: 'id', q, type: 'video', videoDuration: 'short', publishedAfter: after, order: 'viewCount', maxResults: '15', relevanceLanguage: 'en'});
		for (const it of r.items ?? []) if (it.id?.videoId) ids.add(it.id.videoId);
		console.log(`  searched "${q}": ${r.items?.length ?? 0}`);
	}
	const all = [...ids];
	const vids: any[] = [];
	for (let i = 0; i < all.length; i += 50) vids.push(...((await ytPublic('videos', {part: 'snippet,statistics,contentDetails', id: all.slice(i, i + 50).join(',')})).items ?? []));
	const now = Date.now();
	const rows = vids
		.map((v) => {
			const hours = Math.max(1, (now - Date.parse(v.snippet.publishedAt)) / 36e5);
			const views = +(v.statistics.viewCount ?? 0);
			return {id: v.id, title: v.snippet.title as string, channel: v.snippet.channelTitle as string, views, likes: +(v.statistics.likeCount ?? 0), comments: +(v.statistics.commentCount ?? 0), hours: Math.round(hours), perHour: Math.round(views / hours), secs: isoSecs(v.contentDetails.duration), features: featuresOf(v.snippet.title)};
		})
		.filter((r) => r.secs > 0 && r.secs <= 180)
		.sort((a, b) => b.perHour - a.perHour)
		.slice(0, 40);
	// words that show up in many of the top titles (the trend words the hook lab rewards)
	const stop = new Set('the a an of to in and is for on you your i my it this that with at be was are me we he she they what how why when just get got from by or if not no so do does did out up all one new'.split(' '));
	const count: Record<string, number> = {};
	for (const r of rows.slice(0, 25)) for (const w of new Set(r.title.toLowerCase().replace(/[^a-z0-9$ ]/g, ' ').split(/\s+/))) if (w.length > 2 && !stop.has(w) && !/^\d+$/.test(w)) count[w] = (count[w] ?? 0) + 1;
	const trendWords = Object.entries(count).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([w]) => w);
	const feat: Record<string, number> = {};
	for (const r of rows) for (const f of r.features) feat[f] = (feat[f] ?? 0) + 1;
	const out = {date: today(), days, queries: pb.scoutQueries, trendWords, titleFeatures: feat, top: rows};
	write(path.join(ENGINE_DIR, 'trends', `${today()}.json`), JSON.stringify(out, null, 1));
	write(path.join(ENGINE_DIR, 'trends', 'latest.json'), JSON.stringify(out, null, 1));
	savePlaybook({...pb, trendWords});
	const md = [`# Trend scout ${today()} (last ${days} days)`, '', `Trend words: ${trendWords.join(', ') || '(none repeated)'}`, '', '| views/hour | views | secs | title |', '|---:|---:|---:|---|', ...rows.slice(0, 25).map((r) => `| ${r.perHour.toLocaleString()} | ${r.views.toLocaleString()} | ${r.secs} | ${r.title.replace(/\|/g, '/')} |`)].join('\n');
	write(path.join(ENGINE_DIR, 'trends', 'latest.md'), md + '\n');
	console.log(md);
}

function hooks() {
	const dir = dirOf(args[0]);
	const pb = loadPlaybook();
	// hooks.txt holds offers; each is shown in the opener this episode's A/B arm uses, and only the offer is scored.
	let kind: 'deal' | 'you' = openerFor(pb, (pb.goatCount ?? 0) + 1);
	try {
		kind = readScript(dir).opener ?? kind;
	} catch {
		/* no script yet */
	}
	const list = fs.readFileSync(path.join(dir, 'hooks.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => (hasOpener(l, kind) ? l : withOpener(l, kind)));
	const ranked = rankHooks(list, pb);
	const rated = pb.videos.filter((v) => v.stayed !== undefined).length;
	const md = [`# Hook lab: ${path.basename(dir)} (${today()}, opener "${kind}")`, '', `Base ${pb.base}, keeper line ${pb.keeperLine}. Scores rank hooks against your past results; they are not a promise.`, rated < 15 ? `Only ${rated} videos have a stayed %: use the score as a tiebreaker between hooks you already like, not to pick one.` : '', '', ...ranked.map((h, i) => `${i + 1}. **${h.score}**  ${h.hook}\n   ${h.why.join('; ') || 'no strong signals'}`)].join('\n');
	write(path.join(dir, 'hooks.ranked.md'), md + '\n');
	console.log(md);
}

function check() {
	const dir = dirOf(args[0]);
	const s = readScript(dir);
	const tl = timelineFor(dir, s);
	const res = checkScript(s, tl, loadPlaybook());
	for (const c of res) console.log(`${c.level === 'ok' ? 'OK   ' : c.level === 'warn' ? 'WARN ' : 'ERROR'} ${c.msg}`);
	if (res.some((c) => c.level === 'error')) process.exitCode = 1;
}

function plan() {
	const dir = dirOf(args[0]);
	const pb = loadPlaybook();
	const planned = autoPlan(readScript(dir));
	const {notes} = planned;
	let script = planned.script;
	const next = (pb.goatCount ?? 0) + 1;
	const raw = readScript(dir);
	if (!raw.opener) {
		const kind = openerFor(pb, script.scoreboard?.goat && script.scoreboard.goat >= next ? script.scoreboard.goat : next);
		script = {...script, opener: kind};
		notes.push(`opener "${kind}" (A/B test schedule in engine/playbook.json)`);
	}
	const hook = script.scenes[0]!;
	const k = openerOf(script);
	if (!hasOpener(hook.text, k)) {
		if (k === 'deal') {
			script = {...script, scenes: [{...hook, text: withOpener(hook.text, 'deal')}, ...script.scenes.slice(1)]};
			notes.push('added "Chewbert has a deal for you." in front of the hook');
		} else notes.push(`REWRITE THE HOOK for the "you" opener: start with "You ..." and say the money by 1.5 s, e.g. "You get $1,000,000 every time you blink." (now: "${offerOf(hook.text)}")`);
	}
	if (openerOf(script) === 'you' && !script.scenes.some((x, i) => i > 0 && hasSignature(x.text))) {
		script = {...script, scenes: [script.scenes[0]!, {id: 'deal', text: FORMAT.signature.replace('Chewbert', '*Chewbert*'), shot: {set: script.scenes[0]!.shot!.set, time: script.scenes[0]!.shot!.time, act: 'goat-pitch', hit: 'Chewbert'}}, ...script.scenes.slice(1)]};
		notes.push(`added the signature line "${FORMAT.signature}" as line 2 (record the voice after this)`);
	}
	if (!script.scoreboard || script.scoreboard.goat < next) {
		script = {...script, scoreboard: {goat: next, you: 0}};
		notes.push(`scoreboard "GOAT ${next} - YOU 0" on the board in the reveal shot (your latest posted Short is ${pb.goatCount ?? 0}; change with: npm run engine -- goat <N>)`);
	}
	for (const sc of script.scenes) console.log(`  ${sc.id.padEnd(10)} ${[sc.shot!.set, sc.shot!.time, sc.shot!.cam, sc.shot!.act, sc.shot!.prop].filter(Boolean).join(' · ')}${sc.shot!.money !== undefined ? ` · $${sc.shot!.money.toLocaleString()}` : ''}${sc.shot!.slowmo ? ' · slow-mo' : ''}  hit "${sc.shot!.hit}"`);
	for (const n of notes) console.log('  +', n);
	if (args.includes('--write')) {
		write(path.join(dir, 'script.json'), JSON.stringify(script, null, 1) + '\n');
		if (!fs.existsSync(path.join(dir, 'timeline.json')) || JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8')).estimated) write(path.join(dir, 'timeline.json'), JSON.stringify(estimateTimeline(script), null, 1) + '\n');
		console.log('saved script.json (and an estimated timeline.json if there was no voice yet)');
	}
}

function props() {
	const dir = dirOf(args[0]);
	const s = readScript(dir);
	const tl = timelineFor(dir, s);
	write(path.join(dir, 'engine-props.json'), JSON.stringify({script: s, timeline: tl}));
	console.log(`engine-props.json: ${tl.end} frames${tl.estimated ? ' (ESTIMATED timing: build the voice first for the real one)' : ''}`);
}

async function learn() {
	let pb = loadPlaybook();
	const days = +(flag('days', '90')!);
	const map = uploadsFromClaudeMd();
	const ids = Object.keys(map);
	if (!ids.length) throw new Error('No uploads found in the upload lines (docs/EPISODE_LOG.md or CLAUDE.md).');
	const meta: Record<string, any> = {};
	for (let i = 0; i < ids.length; i += 50) for (const v of (await ytOAuth(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails,status&id=${ids.slice(i, i + 50).join(',')}`)).items ?? []) meta[v.id] = v;
	const end = today();
	const start = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
	const totals: Record<string, any> = {};
	const live = ids.filter((id) => meta[id]);
	for (let i = 0; i < live.length; i += 40) {
		const r = await ytOAuth(`https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${start}&endDate=${end}&dimensions=video&metrics=views,averageViewPercentage,likes,comments,shares,subscribersGained,engagedViews&filters=video==${live.slice(i, i + 40).join(',')}&maxResults=200`);
		for (const row of r.rows ?? []) totals[row[0]] = {views: row[1], apv: row[2], likes: row[3], comments: row[4], shares: row[5], subs: row[6], engaged: row[7]};
	}
	const report: string[] = [`# What the engine learned (${end}, last ${days} days)`, ''];
	for (const id of live) {
		const dir = map[id]!;
		const sdir = path.join(ROOT, 'samples', dir);
		let s: EngineScript;
		try {
			s = readScript(sdir);
		} catch {
			continue;
		}
		const tl = timelineFor(sdir, s);
		const t = totals[id] ?? {};
		let lines: VideoRecord['lines'];
		try {
			const r = await ytOAuth(`https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${start}&endDate=${end}&dimensions=elapsedVideoTimeRatio&metrics=audienceWatchRatio&filters=video==${id}`);
			const curve: Curve = (r.rows ?? []).map((x: number[]) => ({ratio: x[0]!, watch: x[1]!}));
			if (curve.length > 5) lines = lineLosses(curve, s, tl, isoSecs(meta[id].contentDetails.duration) || undefined);
		} catch (e) {
			console.log(`  no retention curve for ${dir}: ${(e as Error).message}`);
		}
		const old = pb.videos.find((v) => v.dir === dir);
		const rec: VideoRecord = {
			...(old ?? {}),
			dir,
			videoId: id,
			title: meta[id].snippet.title,
			hook: s.scenes[0]?.text.replace(/\*/g, '') ?? '',
			views: t.views ?? +(meta[id].statistics.viewCount ?? 0), // the API lags; Studio numbers in rec.studio win in reports
			apv: t.apv,
			opener: old?.opener ?? openerOf(s),
			goat: old?.goat ?? s.scoreboard?.goat,
			likes: t.likes ?? +(meta[id].statistics.likeCount ?? 0),
			comments: t.comments ?? +(meta[id].statistics.commentCount ?? 0),
			shares: t.shares,
			subs: t.subs,
			engage: s.engage?.kind ?? old?.engage ?? 'none',
			durationS: isoSecs(meta[id].contentDetails.duration),
			...(t.views && t.engaged !== undefined ? {engagedPct: Math.round((t.engaged / t.views) * 1000) / 10} : {}),
			...(t.views && t.engaged !== undefined && pb.stayedProxy?.usable ? {stayedEst: Math.round((pb.stayedProxy.intercept + pb.stayedProxy.slope * (t.engaged / t.views) * 100) * 10) / 10} : {}),
			...(lines ? {lines} : {}),
			source: old?.stayed !== undefined ? `${old.source}; API ${end}` : `YouTube API ${end}`,
			updated: end,
		};
		pb.videos = [...pb.videos.filter((v) => v.dir !== dir), rec];
		const worst = [...(lines ?? [])].sort((a, b) => b.lossPerSec - a.lossPerSec)[0];
		const per1k = (x?: number) => (rec.views ? Math.round(((x ?? 0) / rec.views) * 1000 * 10) / 10 : 0);
		report.push(`- **${rec.title}** (${dir}): ${(rec.studio?.views ?? rec.views)?.toLocaleString()} views${rec.studio?.views ? ' (Studio)' : ' (API, may lag)'}, ${rec.studio?.apv ?? rec.apv ?? '?'}% avg viewed${rec.stayed !== undefined ? `, ${rec.stayed}% stayed` : rec.stayedEst !== undefined ? `, ~${rec.stayedEst}% stayed (estimated from the API)` : ''}${rec.engagedPct !== undefined ? ` [engaged ${rec.engagedPct}%]` : ''}; per 1,000 views ${per1k(rec.likes)} likes, ${per1k(rec.comments)} comments, ${per1k(rec.subs)} subs${worst ? `. Biggest drop: "${worst.text}" (${worst.id})` : ''}`);
	}
	pb = updateEngageStats(updateLineStats(fitWeights(pb)));
	savePlaybook(pb);
	scoreboardCsv(pb);
	// Weekly report: which opener won so far, the lines that lost the most viewers, and the next three pitches.
	report.push('', '## Opener A/B test', ...abLines(pb));
	const worstLines = pb.videos.flatMap((v) => (v.lines ?? []).map((l) => ({...l, dir: v.dir}))).sort((a, b) => b.lossPerSec - a.lossPerSec).slice(0, 5);
	report.push('', '## Lines that lost the most viewers', ...worstLines.map((l) => `- "${l.text}" (${l.dir}, ${l.act ?? 'line'}): ${l.lossPerSec} per second`));
	const used = new Set(pb.videos.map((v) => offerOf(v.hook).toLowerCase()));
	const pitches: Array<{hook: string; score: number; dir: string}> = [];
	for (const d of fs.readdirSync(path.join(ROOT, 'samples'))) {
		const hp = path.join(ROOT, 'samples', d, 'hooks.txt');
		if (!fs.existsSync(hp)) continue;
		for (const h of rankHooks(fs.readFileSync(hp, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')), pb)) if (!used.has(offerOf(h.hook).toLowerCase())) pitches.push({hook: h.hook, score: h.score, dir: d});
	}
	pitches.sort((a, b) => b.score - a.score);
	report.push('', '## Next three pitches (unused hooks from your hooks.txt files, best score first; a tiebreaker, not a verdict)', ...(pitches.length ? pitches.slice(0, 3).map((p) => `- ${p.score}: ${p.hook} (${p.dir})`) : ['- none: add ideas to samples/<dir>/hooks.txt']));
	report.push('', '## Endings (per 1,000 views)', ...Object.entries(pb.engageStats).map(([k, v]) => `- ${k}: ${v.n} videos, ${v.commentsPer1k} comments, ${v.subsPer1k} subs, ${v.likesPer1k} likes, ${v.sharesPer1k} shares`));
	report.push('', '## Line types (share of viewers lost per second, lower is better)', ...Object.entries(pb.lineStats).sort((a, b) => a[1].meanLossPerSec - b[1].meanLossPerSec).map(([k, v]) => `- ${k}: ${v.meanLossPerSec} over ${v.n} lines`));
	report.push('', '## Hook weights (from your "stayed" numbers)', ...Object.entries(pb.weights).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${v > 0 ? '+' : ''}${v} ${k} (${pb.featureCounts[k]} videos)`));
	write(path.join(ENGINE_DIR, 'learn', `${end}.md`), report.join('\n') + '\n');
	write(path.join(ENGINE_DIR, 'learn', 'latest.md'), report.join('\n') + '\n');
	console.log(report.join('\n'));
}

/**
 * Calibrates the API stand-in for "stayed to watch": for every video with a Studio stayed %, pulls lifetime views and
 * engagedViews, fits stayed = a + b * engaged%, and reports how close it gets (leave-one-out error). Saves the result
 * in the playbook; learn uses it to estimate stayed % only if it passed (n >= 8, r >= 0.8, error <= 5 points).
 */
async function proxy() {
	const pb = loadPlaybook();
	const byDir: Record<string, string[]> = {};
	for (const [id, d] of Object.entries(uploadsFromClaudeMd())) (byDir[d] ??= []).push(id);
	const known = pb.videos.filter((v) => v.stayed !== undefined);
	const ids = [...new Set(known.flatMap((v) => [...(byDir[v.dir] ?? []), ...(v.videoId ? [v.videoId] : [])]))];
	const got: Record<string, {views: number; engaged: number}> = {};
	for (let i = 0; i < ids.length; i += 40) {
		const r = await ytOAuth(`https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=2026-11-01&endDate=${today()}&dimensions=video&metrics=views,engagedViews&filters=video==${ids.slice(i, i + 40).join(',')}&maxResults=200`);
		for (const row of r.rows ?? []) got[row[0]] = {views: row[1], engaged: row[2]};
	}
	const rows: Array<{dir: string; stayed: number; engagedPct: number; views: number}> = [];
	const missing: string[] = [];
	for (const v of known) {
		const cands = [...(byDir[v.dir] ?? []), ...(v.videoId ? [v.videoId] : [])].map((id) => got[id]).filter((x): x is {views: number; engaged: number} => !!x && x.views >= 50);
		const best = cands.sort((a, b) => b.views - a.views)[0];
		if (!best) missing.push(v.dir);
		else rows.push({dir: v.dir, stayed: v.stayed!, engagedPct: Math.round((best.engaged / best.views) * 1000) / 10, views: best.views});
	}
	console.log('video'.padEnd(14), 'Studio stayed'.padStart(13), 'API engaged'.padStart(12), 'API views'.padStart(10));
	for (const r of rows) console.log(r.dir.padEnd(14), `${r.stayed}%`.padStart(13), `${r.engagedPct}%`.padStart(12), String(r.views).padStart(10));
	if (missing.length) console.log(`no API numbers (or under 50 views) for: ${missing.join(', ')}`);
	if (rows.length < 3) return console.log('Too few videos to compare yet.');
	const f = fitProxy(rows);
	const usable = f.n >= 8 && f.r >= 0.8 && f.maeLoo <= 5;
	pb.stayedProxy = {...f, usable, date: today(), rows};
	savePlaybook(pb);
	console.log(`\nmatch: r = ${f.r} over ${f.n} videos; estimate = ${f.intercept} + ${f.slope} x engaged%; typical miss ${f.maeLoo} points (leave-one-out)`);
	console.log(usable ? 'PASSED: learn will now estimate stayed % for every video; typing Studio numbers in is optional (they still win).' : 'NOT GOOD ENOUGH (needs 8+ videos, r >= 0.8 and a typical miss of 5 points or less): keep typing Studio numbers in.');
}

function stayed() {
	const dir = path.basename(dirOf(args[0]));
	const pct = parseFloat(args[1] ?? '');
	if (isNaN(pct)) throw new Error('Give the stayed %, e.g. stayed heartbeat 70.3 --apv 92 --views 31000 --at 24');
	let pb = loadPlaybook();
	const s = readScript(path.join(ROOT, 'samples', dir));
	const old = pb.videos.find((v) => v.dir === dir);
	const apv = flag('apv') ? parseFloat(flag('apv')!) : undefined;
	const views = flag('views') ? parseInt(flag('views')!.replace(/,/g, ''), 10) : undefined;
	const at = flag('at');
	const rec = {...(old ?? {source: 'owner (YouTube Studio)'}), dir, hook: s.scenes[0]?.text.replace(/\*/g, '') ?? '', stayed: pct, opener: old?.opener ?? openerOf(s), goat: old?.goat ?? s.scoreboard?.goat, updated: today(), source: old?.source ?? 'owner (YouTube Studio)'} as VideoRecord;
	if (apv !== undefined || views !== undefined) rec.studio = {...(old?.studio ?? {}), ...(apv !== undefined ? {apv} : {}), ...(views !== undefined ? {views} : {}), date: today()};
	if (at === '24') Object.assign(rec, {stayed24: pct}, apv !== undefined ? {apv24: apv} : {}, views !== undefined ? {views24: views} : {});
	if (at === '48') Object.assign(rec, {stayed48: pct}, apv !== undefined ? {apv48: apv} : {}, views !== undefined ? {views48: views} : {});
	pb.videos = [...pb.videos.filter((v) => v.dir !== dir), rec];
	pb = fitWeights(pb);
	savePlaybook(pb);
	scoreboardCsv(pb);
	console.log(`${dir}: ${pct}% stayed${apv !== undefined ? `, ${apv}% viewed` : ''}${views !== undefined ? `, ${views.toLocaleString()} views${at ? ` at ${at} h` : ''}` : ''} saved (engine/scoreboard.csv). Base now ${pb.base}.`);
}

/** Opener A/B results so far, from the numbers you typed in from Studio. */
const abLines = (pb: Playbook): string[] => {
	const out = [`Schedule: ${Object.entries(pb.abTest?.schedule ?? {}).map(([g, k]) => `Goat ${g} ${k}`).join(', ') || '(none)'}; after that "${pb.abTest?.after ?? 'deal'}".`];
	for (const k of ['deal', 'you'] as const) {
		const vs = pb.videos.filter((v) => v.opener === k);
		const avg = (f: (v: VideoRecord) => number | undefined) => {
			const xs = vs.map(f).filter((x): x is number => typeof x === 'number');
			return xs.length ? `${Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10} (${xs.length})` : '-';
		};
		out.push(`- ${k}: ${vs.length} posted; stayed % ${avg((v) => v.stayed)}; avg % viewed ${avg((v) => v.studio?.apv ?? v.apv)}; views 24 h ${avg((v) => v.views24)}; views 48 h ${avg((v) => v.views48)}`);
	}
	out.push('Call it after both arms have two videos with 48 h numbers; one video each is too few to decide.');
	return out;
};

function ab() {
	console.log(abLines(loadPlaybook()).join('\n'));
}

function hits() {
	const dir = dirOf(args[0]);
	const s = readScript(dir);
	const tl = timelineFor(dir, s);
	console.log(beatsOf(s, tl).map((b) => Math.min(b.end - 1, b.hitAt + 6)).join(' '));
}

function status() {
	const pb: Playbook = loadPlaybook();
	console.log(`videos ${pb.videos.length} (${pb.videos.filter((v) => v.stayed !== undefined).length} with stayed %), base ${pb.base}, keeper ${pb.keeperLine}`);
	console.log('weights', pb.weights);
	console.log('trend words', pb.trendWords.join(', ') || '(run scout)');
	console.log('endings', pb.engageStats);
	console.log(`scoreboard: latest posted Goat ${pb.goatCount ?? 0}, next ${(pb.goatCount ?? 0) + 1}`);
}

function posted() {
	const dir = dirOf(args[0]);
	const s = readScript(dir);
	const pb = loadPlaybook();
	if (!s.scoreboard) return console.log('No scoreboard on this script: nothing to record.');
	pb.goatCount = Math.max(pb.goatCount ?? 0, s.scoreboard.goat);
	const d = path.basename(dir);
	const old = pb.videos.find((v) => v.dir === d);
	pb.videos = [...pb.videos.filter((v) => v.dir !== d), {...(old ?? {source: 'posted'}), dir: d, hook: s.scenes[0]?.text.replace(/\*/g, '') ?? '', title: s.post?.title, goat: s.scoreboard.goat, opener: openerOf(s), engage: s.engage?.kind ?? 'none', ...(args[1] ? {videoId: args[1]} : {}), source: old?.source ?? 'posted', updated: today()} as VideoRecord];
	savePlaybook(pb);
	scoreboardCsv(pb);
	console.log('Check stayed % in YouTube Studio at 24 h and 48 h:  npm run engine -- stayed ' + d + ' <stayed%> --apv <avg %> --views <views> --at 24');
	console.log(`Scoreboard now Goat: ${pb.goatCount}. The next Short gets ${pb.goatCount + 1}.`);
}

function goat() {
	const pb = loadPlaybook();
	if (args[0]) {
		const n = parseInt(args[0], 10);
		if (isNaN(n) || n < 0) throw new Error('Give a whole number, e.g. goat 51');
		pb.goatCount = n;
		savePlaybook(pb);
	}
	console.log(`Latest posted: Goat ${pb.goatCount ?? 0}. Next Short: "Goat: ${(pb.goatCount ?? 0) + 1}. You: 0."`);
}

const run: Record<string, () => unknown> = {scout, hooks, check, plan, props, learn, stayed, proxy, status, posted, goat, ab, hits};
if (!cmd || !run[cmd]) {
	console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
	process.exit(cmd ? 1 : 0);
}
Promise.resolve(run[cmd]!()).catch((e) => {
	console.error('ENGINE:', (e as Error).message);
	process.exit(1);
});
