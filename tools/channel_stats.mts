// npx tsx tools/channel_stats.mts — views/likes/comments for every upload + Analytics API retention (last 60 days)
import {googleFetch} from '../pipeline/intel/youtube/auth.ts';
const j = async (u: string) => { const r = await googleFetch(u); const b: any = await r.json(); if (!r.ok) throw new Error(u.slice(0, 80) + ' ' + JSON.stringify(b).slice(0, 200)); return b; };
const ch = await j('https://www.googleapis.com/youtube/v3/channels?part=contentDetails,statistics&mine=true');
const up = ch.items[0].contentDetails.relatedPlaylists.uploads;
console.log('CHANNEL', JSON.stringify(ch.items[0].statistics));
const ids: string[] = [];
let tok = '';
do { const p = await j(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId=${up}${tok ? '&pageToken=' + tok : ''}`); p.items.forEach((i: any) => ids.push(i.contentDetails.videoId)); tok = p.nextPageToken ?? ''; } while (tok);
const meta: Record<string, any> = {};
for (let i = 0; i < ids.length; i += 50) { const v = await j(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,status&id=${ids.slice(i, i + 50).join(',')}`); v.items.forEach((x: any) => (meta[x.id] = x)); }
const ret: Record<string, any> = {};
try {
	const end = new Date().toISOString().slice(0, 10), start = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
	const a = await j(`https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${start}&endDate=${end}&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,subscribersGained&dimensions=video&sort=-views&maxResults=200`);
	for (const r of a.rows ?? []) ret[r[0]] = {views: r[1], avgDur: r[3], avgPct: r[4], likes: r[5], comments: r[6], subs: r[7]};
} catch (e: any) { console.log('ANALYTICS_ERR', e.message); }
const rows = ids.map((id) => { const m = meta[id]; if (!m) return null; const s = m.statistics, r = ret[id]; return {id, t: m.snippet.title.slice(0, 48), pub: m.snippet.publishedAt.slice(5, 10), st: m.status.privacyStatus[0], v: +s.viewCount, l: +s.likeCount, c: +s.commentCount, avgPct: r?.avgPct?.toFixed(0), avgDur: r?.avgDur, subs: r?.subs, av: r?.views}; }).filter(Boolean) as any[];
rows.sort((a, b) => b.pub.localeCompare(a.pub) || b.v - a.v);
for (const r of rows) console.log([r.pub, r.st, String(r.v).padStart(6), (r.av ?? '').toString().padStart(6), 'apv' + (r.avgPct ?? '-'), 'dur' + (r.avgDur ?? '-'), 'L' + r.l, 'C' + r.c, 'S' + (r.subs ?? '-'), r.id, r.t].join(' | '));
