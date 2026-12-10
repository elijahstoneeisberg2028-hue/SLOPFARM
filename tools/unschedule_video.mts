// npx tsx tools/unschedule_video.mts <videoId>  — keeps the video PRIVATE and removes its scheduled publish time
import {googleFetch} from '../pipeline/intel/youtube/auth.ts';
const id = process.argv[2];
if (!id) { console.log('need a video id'); process.exit(1); }
const r = await googleFetch('https://www.googleapis.com/youtube/v3/videos?part=status', {
	method: 'PUT',
	headers: {'Content-Type': 'application/json'},
	body: JSON.stringify({id, status: {privacyStatus: 'private', selfDeclaredMadeForKids: false, containsSyntheticMedia: false}}),
});
const b: any = await r.json();
console.log(r.ok ? `OK ${id} ${b.status?.privacyStatus} publishAt=${b.status?.publishAt ?? 'none'}` : `FAILED ${r.status} ${JSON.stringify(b).slice(0, 300)}`);
