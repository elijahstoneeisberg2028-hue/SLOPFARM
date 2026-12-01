/**
 * Story Radar — SEC litigation releases (RSS).
 *
 * The SEC asks automated clients to declare a contact in their User-Agent, so this source runs
 * ONLY when the editor sets settings.discovery.secUserAgent (workspace/config/settings.json).
 * Without it, discovery skips the SEC with a clear message. Litigation releases describe civil
 * actions and charges: they are ALLEGATIONS unless the release reports a judgment or settlement.
 */
import {PipelineError} from '../../log';
import {loadSettings} from '../store';
import {httpGet} from './http';

export const SEC_RSS = 'https://www.sec.gov/rss/litigation/litreleases.xml';

/** One litigation release item. */
export interface SecRelease {
	title: string;
	link: string;
	date?: string;
	description: string;
}

/** The configured SEC User-Agent, or null with the reason discovery is skipped. */
export function secUserAgent(): {ua: string | null; reason: string} {
	let ua: string | undefined;
	try {
		ua = loadSettings().discovery.secUserAgent?.trim();
	} catch {
		ua = undefined;
	}
	return ua ? {ua, reason: 'configured'} : {ua: null, reason: 'SEC discovery skipped — the SEC requires a declared contact in the User-Agent; set discovery.secUserAgent in workspace/config/settings.json (Settings page) to enable it.'};
}

const decode = (s: string) =>
	s
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, '\'')
		.replace(/\s+/g, ' ')
		.trim();

const tag = (xml: string, name: string) => {
	const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
	return m ? decode(m[1]) : '';
};

/** Parse RSS 2.0 items. */
export function parseSecRss(xml: string): SecRelease[] {
	const out: SecRelease[] = [];
	for (const m of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
		const it = m[1];
		const title = tag(it, 'title');
		if (!title) continue;
		out.push({title, link: tag(it, 'link'), date: tag(it, 'pubDate') || undefined, description: tag(it, 'description')});
	}
	return out;
}

/** Fetch recent litigation releases (requires the configured User-Agent). */
export async function secReleases(limit = 20): Promise<SecRelease[]> {
	const {ua, reason} = secUserAgent();
	if (!ua) throw new PipelineError(reason);
	const r = await httpGet(SEC_RSS, {accept: 'application/rss+xml, application/xml', headers: {'User-Agent': ua}});
	return parseSecRss(r.text).slice(0, limit);
}
