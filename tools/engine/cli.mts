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
 *   stayed <dir> <percent>         record "stayed to watch" % from YouTube Studio (not in the API) and re-learn hook weights
 *   status                         playbook summary
 *   posted <dir>                   record that this episode went up, so the next one gets the next "Goat: N" (episode.py post does it)
 *   goat [N]                       show the scoreboard count, or set it to N (the number on your latest posted Short)
 *
 * Channel format (docs/RETENTION_ENGINE.md): opener "Chewbert has a deal for you." + the offer; the reveal says
 * "It's always the goat."; end card "Goat: N. You: 0."; description ends "Not financial advice. Goat advice."
 */
import fs from 'node:fs';
import path from 'node:path';
import {ENGINE_DIR, ROOT, autoPlan, checkScript, featuresOf, fitWeights, lineLosses, loadPlaybook, rankHooks, savePlaybook, timelineFor, updateEngageStats, updateLineStats, uploadsFromClaudeMd, type Curve, type Playbook, type VideoRecord} from './lib';
import {FORMAT, estimateTimeline, hasOpener, type EngineScript} from '../../src/engine/plan';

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
	// hooks.txt holds offers; the opener is added in front of any line that lacks it, and only the offer is scored.
	const list = fs.readFileSync(path.join(dir, 'hooks.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => (hasOpener(l) ? l : `${FORMAT.opener} ${l}`));
	const ranked = rankHooks(list, pb);
	const md = [`# Hook lab: ${path.basename(dir)} (${today()})`, '', `Base ${pb.base}, keeper line ${pb.keeperLine}. Scores rank hooks against your past results; they are not a promise.`, '', ...ranked.map((h, i) => `${i + 1}. **${h.score}**  ${h.hook}\n   ${h.why.join('; ') || 'no strong signals'}`)].join('\n');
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
	if (!script.scoreboard || script.scoreboard.goat < next) {
		script = {...script, scoreboard: {goat: next, you: 0}};
		notes.push(`end card "Goat: ${next}. You: 0." (your latest posted Short is ${pb.goatCount ?? 0}; change with: npm run engine -- goat <N>)`);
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
	if (!ids.length) throw new Error('No uploads found in CLAUDE.md upload lines.');
	const meta: Record<string, any> = {};
	for (let i = 0; i < ids.length; i += 50) for (const v of (await ytOAuth(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails,status&id=${ids.slice(i, i + 50).join(',')}`)).items ?? []) meta[v.id] = v;
	const end = today();
	const start = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
	const totals: Record<string, any> = {};
	const live = ids.filter((id) => meta[id]);
	for (let i = 0; i < live.length; i += 40) {
		const r = await ytOAuth(`https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${start}&endDate=${end}&dimensions=video&metrics=views,averageViewPercentage,likes,comments,shares,subscribersGained&filters=video==${live.slice(i, i + 40).join(',')}&maxResults=200`);
		for (const row of r.rows ?? []) totals[row[0]] = {views: row[1], apv: row[2], likes: row[3], comments: row[4], shares: row[5], subs: row[6]};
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
			views: t.views ?? +(meta[id].statistics.viewCount ?? 0),
			apv: t.apv,
			likes: t.likes ?? +(meta[id].statistics.likeCount ?? 0),
			comments: t.comments ?? +(meta[id].statistics.commentCount ?? 0),
			shares: t.shares,
			subs: t.subs,
			engage: s.engage?.kind ?? old?.engage ?? 'none',
			durationS: isoSecs(meta[id].contentDetails.duration),
			...(lines ? {lines} : {}),
			source: old?.stayed !== undefined ? `${old.source}; API ${end}` : `YouTube API ${end}`,
			updated: end,
		};
		pb.videos = [...pb.videos.filter((v) => v.dir !== dir), rec];
		const worst = [...(lines ?? [])].sort((a, b) => b.lossPerSec - a.lossPerSec)[0];
		const per1k = (x?: number) => (rec.views ? Math.round(((x ?? 0) / rec.views) * 1000 * 10) / 10 : 0);
		report.push(`- **${rec.title}** (${dir}): ${rec.views?.toLocaleString()} views, ${rec.apv ?? '?'}% avg viewed${rec.stayed !== undefined ? `, ${rec.stayed}% stayed` : ''}; per 1,000 views ${per1k(rec.likes)} likes, ${per1k(rec.comments)} comments, ${per1k(rec.subs)} subs${worst ? `. Biggest drop: "${worst.text}" (${worst.id})` : ''}`);
	}
	pb = updateEngageStats(updateLineStats(fitWeights(pb)));
	savePlaybook(pb);
	report.push('', '## Endings (per 1,000 views)', ...Object.entries(pb.engageStats).map(([k, v]) => `- ${k}: ${v.n} videos, ${v.commentsPer1k} comments, ${v.subsPer1k} subs, ${v.likesPer1k} likes, ${v.sharesPer1k} shares`));
	report.push('', '## Line types (share of viewers lost per second, lower is better)', ...Object.entries(pb.lineStats).sort((a, b) => a[1].meanLossPerSec - b[1].meanLossPerSec).map(([k, v]) => `- ${k}: ${v.meanLossPerSec} over ${v.n} lines`));
	report.push('', '## Hook weights (from your "stayed" numbers)', ...Object.entries(pb.weights).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${v > 0 ? '+' : ''}${v} ${k} (${pb.featureCounts[k]} videos)`));
	write(path.join(ENGINE_DIR, 'learn', `${end}.md`), report.join('\n') + '\n');
	write(path.join(ENGINE_DIR, 'learn', 'latest.md'), report.join('\n') + '\n');
	console.log(report.join('\n'));
}

function stayed() {
	const dir = path.basename(dirOf(args[0]));
	const pct = parseFloat(args[1] ?? '');
	if (isNaN(pct)) throw new Error('Give the stayed %, e.g. stayed heartbeat 70.3');
	let pb = loadPlaybook();
	const s = readScript(path.join(ROOT, 'samples', dir));
	const old = pb.videos.find((v) => v.dir === dir);
	pb.videos = [...pb.videos.filter((v) => v.dir !== dir), {...(old ?? {source: 'owner (YouTube Studio)'}), dir, hook: s.scenes[0]?.text.replace(/\*/g, '') ?? '', stayed: pct, updated: today(), source: old?.source ?? 'owner (YouTube Studio)'} as VideoRecord];
	pb = fitWeights(pb);
	savePlaybook(pb);
	console.log(`${dir}: ${pct}% stayed saved. Base now ${pb.base}.`);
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
	savePlaybook(pb);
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

const run: Record<string, () => unknown> = {scout, hooks, check, plan, props, learn, stayed, status, posted, goat};
if (!cmd || !run[cmd]) {
	console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
	process.exit(cmd ? 1 : 0);
}
Promise.resolve(run[cmd]!()).catch((e) => {
	console.error('ENGINE:', (e as Error).message);
	process.exit(1);
});
