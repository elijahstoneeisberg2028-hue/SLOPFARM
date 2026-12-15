// npx tsx tools/comments.mts list            — recent viewer comments on the channel that the channel has not replied to (id | video | text)
// npx tsx tools/comments.mts reply <commentId> "<text>"  — reply as the channel
import {googleFetch} from '../pipeline/intel/youtube/auth.ts';
const CH = 'UC27nenFTyy8KQzXnyLdoUkQ';
const [cmd, id, text] = process.argv.slice(2);
if (cmd === 'reply') {
	if (!id || !text) { console.log('need commentId and text'); process.exit(1); }
	const r = await googleFetch('https://www.googleapis.com/youtube/v3/comments?part=snippet', {
		method: 'POST', headers: {'Content-Type': 'application/json'},
		body: JSON.stringify({snippet: {parentId: id, textOriginal: text}}),
	});
	const b: any = await r.json();
	console.log(r.ok ? `OK reply ${b.id}` : `FAILED ${r.status} ${JSON.stringify(b).slice(0, 300)}`);
} else {
	const r = await googleFetch(`https://www.googleapis.com/youtube/v3/commentThreads?part=snippet,replies&allThreadsRelatedToChannelId=${CH}&maxResults=100&order=time`);
	const b: any = await r.json();
	if (!r.ok) { console.log(`FAILED ${r.status} ${JSON.stringify(b).slice(0, 300)}`); process.exit(1); }
	for (const t of b.items ?? []) {
		const top = t.snippet.topLevelComment.snippet;
		if (top.authorChannelId?.value === CH) continue;
		const replied = (t.replies?.comments ?? []).some((c: any) => c.snippet.authorChannelId?.value === CH);
		if (replied) continue;
		console.log(`${t.snippet.topLevelComment.id} | ${t.snippet.videoId} | ${top.textOriginal.replace(/\s+/g, ' ').slice(0, 200)}`);
	}
}
