// npx tsx tools/delete_video.mts <videoId>  — permanently deletes one of the channel's videos
import {googleFetch} from '../pipeline/intel/youtube/auth.ts';
const id = process.argv[2];
if (!id) { console.log('need a video id'); process.exit(1); }
const r = await googleFetch(`https://www.googleapis.com/youtube/v3/videos?id=${encodeURIComponent(id)}`, {method: 'DELETE'});
console.log(r.status === 204 ? `DELETED ${id}` : `FAILED ${r.status} ${await r.text()}`);
