/**
 * Human-readable documents generated from the structured files:
 *   research.md  — the research dossier with sources, claims, discrepancies
 *   sources.html — standalone source review page (open in any browser)
 *   script.md    — the shooting script: narration, visuals, timings, claims
 */
import fs from 'node:fs';
import type {Episode} from '../src/schema/episode';
import type {Research} from '../src/schema/research';
import {parseMarkup} from '../src/lib/markup';
import {computeTimeline, secondsToTimecode} from '../src/lib/timeline';
import {episodePaths} from './paths';
import {loadManifest, voiceSettings} from './narrate';
import {log} from './log';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STATUS_ICON: Record<string, string> = {verified: '✅', disputed: '⚠️', unverified: '❓', interpretation: '💬', allegation: '⚖️'};

export const researchMarkdown = (r: Research, ep?: Episode) => {
	const usage = new Map<string, string[]>();
	ep?.scenes.forEach((s) => s.claims.forEach((c) => usage.set(c, [...(usage.get(c) ?? []), s.id])));
	if (ep?.thumbnail.figureClaim) usage.set(ep.thumbnail.figureClaim, [...(usage.get(ep.thumbnail.figureClaim) ?? []), 'thumbnail']);
	const src = new Map(r.sources.map((s) => [s.id, s]));
	const L: string[] = [
		`# Research dossier — ${r.title}`,
		'',
		`Prepared by ${r.preparedBy} on ${r.preparedOn}. Episode: \`${r.episodeId}\`.`,
		'',
		'> This dossier separates verified facts from interpretation, records where sources disagree, and lists popular details that were deliberately left out. Every on-screen statement cites claim ids from this file. Human review status is shown per claim.',
		'',
		'## Summary',
		'',
		r.summary,
		'',
		...(r.method ? ['## Method', '', r.method, ''] : []),
		'## Claims',
		'',
		'| ID | Status | Claim | Sources | Used in | Review |',
		'|---|---|---|---|---|---|',
		...r.claims.map((c) => `| ${c.id} | ${STATUS_ICON[c.status] ?? ''} ${c.status} | ${c.claim.replace(/\|/g, '\\|')} | ${c.sourceIds.join(', ')} | ${(usage.get(c.id) ?? ['—']).join(', ')} | ${c.review.status} |`),
		'',
		'## Claim details',
		'',
	];
	for (const c of r.claims) {
		L.push(`### ${c.id} — ${c.claim}`, '');
		L.push(`- **Status:** ${c.status} (confidence: ${c.confidence}) · **Category:** ${c.category}${c.legalStage !== 'none' ? ` · **Legal stage:** ${c.legalStage}` : ''}`);
		if (c.historicalDate) L.push(`- **Historical date:** ${c.historicalDate}`);
		if (c.value !== undefined) L.push(`- **Value:** ${c.value}${c.unit ? ` ${c.unit}` : ''}`);
		L.push(`- **Evidence:** ${c.evidence}`);
		L.push(`- **Sources:** ${c.sourceIds.map((id) => `${id} (${src.get(id)?.publisher ?? '?'})`).join('; ')}`);
		if (c.context) L.push(`- **Context:** ${c.context}`);
		if (c.caveats) L.push(`- **Caveats:** ${c.caveats}`);
		if (c.discrepancy) L.push(`- **⚠️ Discrepancy:** ${c.discrepancy}`);
		L.push(`- **Review:** ${c.review.status}${c.review.reviewer ? ` by ${c.review.reviewer}` : ''}${c.review.date ? ` on ${c.review.date}` : ''}${c.review.notes ? ` — ${c.review.notes}` : ''}`, '');
	}
	if (r.excluded.length) {
		L.push('## Deliberately excluded', '', '| Detail | Reason |', '|---|---|');
		for (const x of r.excluded) L.push(`| ${x.claim.replace(/\|/g, '\\|')} | ${x.reason.replace(/\|/g, '\\|')} |`);
		L.push('');
	}
	if (r.data.length) {
		L.push('## Data files', '', '| ID | File | Description | Source | Licence / terms |', '|---|---|---|---|---|');
		for (const d of r.data) L.push(`| ${d.id} | \`${d.file}\` | ${d.description} | ${d.sourceId} | ${d.license ?? '—'} |`);
		L.push('');
	}
	L.push('## Sources', '', '| ID | Type | Reliability | Source | Published | Accessed |', '|---|---|---|---|---|---|');
	for (const s of r.sources) L.push(`| ${s.id} | ${s.type} | ${s.reliability} | ${s.url ? `[${s.title.replace(/\|/g, '\\|')}](${s.url})` : s.title} — ${s.publisher}${s.author ? `, ${s.author}` : ''} | ${s.published ?? '—'} | ${s.accessed ?? '—'} |`);
	L.push('');
	for (const s of r.sources.filter((x) => x.notes)) L.push(`- **${s.id}:** ${s.notes}`);
	L.push('');
	return L.join('\n');
};

export const sourcesHtml = (r: Research) => {
	const src = new Map(r.sources.map((s) => [s.id, s]));
	const rows = r.claims
		.map(
			(c) => `<tr class="${c.status}"><td>${c.id}</td><td><span class="st">${c.status}</span></td><td><b>${esc(c.claim)}</b><div class="ev">${esc(c.evidence)}</div>${c.discrepancy ? `<div class="disc">⚠ ${esc(c.discrepancy)}</div>` : ''}${c.caveats ? `<div class="cav">Caveat: ${esc(c.caveats)}</div>` : ''}</td><td>${c.sourceIds
				.map((id) => {
					const s = src.get(id);
					return s?.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${id}</a>` : id;
				})
				.join('<br>')}</td><td>${c.review.status}</td></tr>`,
		)
		.join('\n');
	const srcRows = r.sources.map((s) => `<tr><td>${s.id}</td><td>${s.type}</td><td>${s.reliability}</td><td>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}<div class="ev">${esc(s.publisher)}${s.notes ? ` — ${esc(s.notes)}` : ''}</div></td><td>${s.published ?? ''}</td></tr>`).join('\n');
	return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Source review — ${esc(r.title)}</title>
<style>:root{--bg:#111;--fg:#efe6d2;--mut:#8f897d;--gold:#c4a25c;--red:#da3a41}body{background:var(--bg);color:var(--fg);font:15px/1.5 Georgia,serif;margin:0;padding:24px 16px;max-width:1100px;margin:auto}h1{font-weight:600}table{border-collapse:collapse;width:100%;margin:16px 0}td,th{border-bottom:1px solid #2a2a2e;padding:10px 8px;vertical-align:top;text-align:left}th{font:600 12px/1 system-ui;letter-spacing:.15em;text-transform:uppercase;color:var(--gold)}.ev{color:var(--mut);font-size:13px;margin-top:6px}.disc{color:#e8b04a;font-size:13px;margin-top:6px}.cav{color:var(--mut);font-style:italic;font-size:13px}.st{font:600 11px system-ui;letter-spacing:.1em;text-transform:uppercase;padding:2px 6px;border:1px solid currentColor}.verified .st{color:#8fbf7f}.disputed .st{color:#e8b04a}.unverified .st,.allegation .st{color:var(--red)}.interpretation .st{color:var(--gold)}a{color:var(--gold)}</style></head><body>
<h1>Source review — ${esc(r.title)}</h1><p class="ev">Prepared by ${esc(r.preparedBy)} on ${r.preparedOn}. Open each source link and confirm the evidence before publishing. Approve claims in the dashboard (Sources tab) or by setting <code>review.status</code> in research.json.</p>
<h2>Claims</h2><table><tr><th>ID</th><th>Status</th><th>Claim &amp; evidence</th><th>Sources</th><th>Review</th></tr>${rows}</table>
<h2>Sources</h2><table><tr><th>ID</th><th>Type</th><th>Reliability</th><th>Source</th><th>Published</th></tr>${srcRows}</table>
${r.excluded.length ? `<h2>Deliberately excluded</h2><table>${r.excluded.map((x) => `<tr><td>${esc(x.claim)}</td><td class="ev">${esc(x.reason)}</td></tr>`).join('')}</table>` : ''}
</body></html>`;
};

export const scriptMarkdown = (ep: Episode) => {
	const manifest = loadManifest(ep.id);
	const tl = computeTimeline(ep, manifest);
	const L: string[] = [
		`# ${ep.meta.title}`,
		'',
		`*${ep.meta.description}*`,
		'',
		`| | |`,
		`|---|---|`,
		`| Case | ${ep.caseNumber} |`,
		`| Subject | ${ep.meta.subject} |`,
		`| Period | ${ep.meta.period} |`,
		`| Location | ${ep.meta.location} |`,
		`| Hook | ${ep.meta.hook} |`,
		`| Voice | ${voiceSettings(ep).engine} · ${voiceSettings(ep).voice} @ ${voiceSettings(ep).speed}× |`,
		`| Music | ${ep.audio.music.track ?? 'none'} |`,
		`| Runtime | ${manifest ? `${secondsToTimecode(tl.totalFrames / tl.fps)} (from narration)` : 'not narrated yet'} |`,
		'',
		'## Narration (full read)',
		'',
		ep.scenes.map((s) => parseMarkup(s.narration).plain).filter(Boolean).join(' '),
		'',
		'## Scene breakdown',
		'',
	];
	ep.scenes.forEach((s, i) => {
		const t = tl.scenes[i];
		L.push(`### ${i + 1}. ${s.id} · ${s.beat.replace('_', ' ')}${manifest ? ` · ${secondsToTimecode(t.from / tl.fps)} (${(t.durationInFrames / tl.fps).toFixed(1)} s)` : ''}`, '');
		if (s.narration) L.push(`> ${s.narration}`, '');
		L.push(`- **Visual:** \`${s.visual.type}\` — ${visualSummary(s.visual)}`);
		L.push(`- **Background:** ${s.background.style}${s.background.accent !== 'none' ? ` + ${s.background.accent}` : ''} · camera ${s.background.drift} · transition out: ${s.transition.type} (${s.transition.duration}s)`);
		if (s.captions.emphasis.length) L.push(`- **Subtitle emphasis:** ${s.captions.emphasis.join(', ')}`);
		L.push(`- **Claims:** ${s.claims.join(', ') || '—'}`);
		if (s.notes) L.push(`- **Notes:** ${s.notes}`);
		L.push('');
	});
	L.push('## Thumbnail', '', '```json', JSON.stringify(ep.thumbnail, null, 2), '```', '');
	return L.join('\n');
};

const visualSummary = (v: Episode['scenes'][number]['visual']): string => {
	const o = v as Record<string, unknown>;
	const pick = ['title', 'headline', 'name', 'label', 'date', 'outcome', 'header'].map((k) => o[k]).find((x) => typeof x === 'string');
	return String(pick ?? (Array.isArray(o.lines) ? (o.lines as string[]).join(' / ') : Array.isArray(o.items) ? `${(o.items as unknown[]).length} items` : ''));
};

/** Ready-to-paste YouTube description: summary, the sources actually cited on screen, and disclaimers. */
export const descriptionText = (ep: Episode, r: Research | null) => {
	const used = new Set(ep.scenes.flatMap((s) => s.claims));
	if (ep.thumbnail.figureClaim) used.add(ep.thumbnail.figureClaim);
	const srcIds = new Set(r?.claims.filter((c) => used.has(c.id)).flatMap((c) => c.sourceIds) ?? []);
	for (const s of ep.scenes) {
		const v = s.visual as {sourceId?: string};
		if (v.sourceId) srcIds.add(v.sourceId);
	}
	const sources = r?.sources.filter((s) => srcIds.has(s.id)) ?? [];
	const reconstructions = ep.scenes.some((s) => ['headlines', 'newspaper', 'document'].includes(s.visual.type));
	const illustrative = ep.scenes.some((s) => (s.visual as {illustrative?: boolean}).illustrative);
	return [
		ep.meta.title,
		'',
		ep.meta.description,
		'',
		'SOURCES',
		...sources.map((s) => `• ${s.title} — ${s.publisher}${s.published ? ` (${s.published})` : ''}${s.url ? `\n  ${s.url}` : ''}`),
		'',
		...(reconstructions ? ['Headlines and documents shown are stylised reconstructions, not facsimiles.'] : []),
		...(illustrative ? ['Charts marked "illustrative" do not show real data.'] : []),
		'Silhouettes are not likenesses. This channel is documentary storytelling, not investment advice.',
		'',
		ep.meta.tags.map((t) => `#${t.replace(/[^A-Za-z0-9]/g, '')}`).join(' '),
		'',
	].join('\n');
};

export const writeReports = (ep: Episode, research: Research | null) => {
	const p = episodePaths(ep.id);
	if (research) {
		fs.writeFileSync(p.researchMd, researchMarkdown(research, ep));
		fs.writeFileSync(p.sourcesHtml, sourcesHtml(research));
	}
	fs.writeFileSync(`${p.dir}/description.txt`, descriptionText(ep, research));
	fs.writeFileSync(p.scriptMd, scriptMarkdown(ep));
	log.ok('Documents → research.md, sources.html, script.md, description.txt');
};
