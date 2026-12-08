// npx tsx tools/upload_short.mts <file.mp4> <now|ISO time> <post.json>  (public now, or private + scheduled)
import fs from 'node:fs';
import {googleFetch, getAccessToken} from '../pipeline/intel/youtube/auth.ts';
const file = process.argv[2];
const size = fs.statSync(file).size;
// argv[4]: JSON file with {title, description, tags}
const post = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
const snippet = {title: post.title, description: post.description, tags: post.tags ?? [], categoryId: '24', defaultLanguage: 'en', defaultAudioLanguage: 'en'};
// argv[3]: an ISO time to schedule, or "now" to go public straight away
const when = process.argv[3];
if (!when) { console.log('need a time or "now"'); process.exit(1); }
const status: any = when === 'now' ? {privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: false} : {privacyStatus: 'private', publishAt: when, selfDeclaredMadeForKids: false, containsSyntheticMedia: false};
const start = await googleFetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {method: 'POST', headers: {'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(size)}, body: JSON.stringify({snippet, status})});
if (!start.ok) { console.log('START FAILED', start.status, JSON.stringify(await start.json()).slice(0, 400)); process.exit(1); }
const loc = start.headers.get('location')!;
const token = await getAccessToken();
const res = await fetch(loc, {method: 'PUT', headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'video/mp4'}, body: fs.readFileSync(file)});
const b: any = await res.json();
console.log(res.ok ? 'OK' : 'FAILED', res.status, b.id, b.snippet?.title, b.status?.privacyStatus, b.status?.publishAt, b.error?.message ?? '');
