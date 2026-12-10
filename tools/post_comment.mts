// npx tsx tools/post_comment.mts <videoId> "<text>"  — posts a top-level comment as the channel (pinning is not possible via the API)
import {googleFetch} from '../pipeline/intel/youtube/auth.ts';
const [id, text] = process.argv.slice(2);
if (!id || !text) { console.log('need videoId and text'); process.exit(1); }
const r = await googleFetch('https://www.googleapis.com/youtube/v3/commentThreads?part=snippet', {
	method: 'POST',
	headers: {'Content-Type': 'application/json'},
	body: JSON.stringify({snippet: {videoId: id, topLevelComment: {snippet: {textOriginal: text}}}}),
});
const b: any = await r.json();
console.log(r.ok ? `OK comment ${b.id}` : `FAILED ${r.status} ${JSON.stringify(b).slice(0, 300)}`);
