/**
 * Story Intelligence — fact-integrity diff of script versions.
 *
 * `diffFacts` compares the facts (numbers, dates, names, quotations) stated
 * by a script against the research dossier and, when given, its parent
 * version. Any fact that no usable claim (USABLE_STATUSES) supports makes the
 * diff fail: such a version may never be applied to episode.json.
 *
 * Isomorphic and deterministic.
 */
import type {FactDiff, FactItem, ScriptScene} from './schema';
import {USABLE_STATUSES, extractFacts, factKey, findSupport, type ClaimLike} from './facts';

/** Names that never need research support (the channel's own name). */
export const CHANNEL_NAMES = ['INTERESTING TRADES', 'Interesting Trades'];

export interface DiffFactsOptions {
	/** Known proper names (visual person/company names) to improve name extraction. */
	known?: string[];
	/** Extra names that need no support. */
	ignoreNames?: string[];
}

/** Facts of every scene, keyed by factKey, first appearance wins. */
export function scriptFacts(scenes: ScriptScene[], known?: string[]): Map<string, FactItem> {
	const out = new Map<string, FactItem>();
	for (const s of scenes) {
		for (const f of extractFacts(s.narration ?? '', s.sceneId, known)) {
			const k = factKey(f);
			if (!out.has(k)) out.set(k, f);
		}
	}
	return out;
}

const ignoredName = (f: FactItem, ignore: Set<string>) => f.kind === 'name' && ignore.has(f.value.trim().toLowerCase());

/**
 * Compare `next` with `parent` (null = no parent: compare with research only).
 *  - added / removed: facts present only in next / only in parent (by factKey);
 *  - unsupported: facts in next that no usable claim supports (→ ok=false);
 *  - droppedClaims: claim ids cited by the parent that no scene of next cites;
 *  - notes: cited claim ids missing from research or with an unusable status,
 *    and facts whose supporting claims the scene does not cite.
 */
export function diffFacts(parent: ScriptScene[] | null, next: ScriptScene[], claims: ClaimLike[], opts: DiffFactsOptions = {}): FactDiff {
	const ignore = new Set([...CHANNEL_NAMES, ...(opts.ignoreNames ?? [])].map((n) => n.trim().toLowerCase()));
	const nextFacts = scriptFacts(next, opts.known);
	const parentFacts = parent ? scriptFacts(parent, opts.known) : null;
	const byId = new Map(claims.map((c) => [c.id, c]));
	const notes: string[] = [];
	const unsupported: FactItem[] = [];

	for (const s of next) {
		const cited = new Set(s.claims ?? []);
		for (const f of extractFacts(s.narration ?? '', s.sceneId, opts.known)) {
			if (ignoredName(f, ignore)) continue;
			const sup = findSupport(f, claims);
			if (!sup.supported) {
				if (!unsupported.some((u) => factKey(u) === factKey(f))) unsupported.push(f);
				continue;
			}
			if (cited.size && !sup.claimIds.some((id) => cited.has(id))) {
				notes.push(`${s.sceneId}: ${f.kind} "${f.value}" is supported by ${sup.claimIds.slice(0, 3).join(', ')}, which the scene does not cite.`);
			}
		}
		for (const id of cited) {
			const c = byId.get(id);
			if (!c) notes.push(`${s.sceneId}: cites ${id}, which is not in the research dossier.`);
			else if (!USABLE_STATUSES.includes(c.status)) notes.push(`${s.sceneId}: cites ${id} (${c.status}) — not usable on screen.`);
		}
	}

	const added: FactItem[] = [];
	const removed: FactItem[] = [];
	if (parentFacts) {
		for (const [k, f] of nextFacts) if (!parentFacts.has(k)) added.push(f);
		for (const [k, f] of parentFacts) if (!nextFacts.has(k)) removed.push(f);
	}
	const nextCited = new Set(next.flatMap((s) => s.claims ?? []));
	const droppedClaims = parent ? [...new Set(parent.flatMap((s) => s.claims ?? []))].filter((id) => !nextCited.has(id)) : [];
	if (!parent) notes.unshift('No parent version: checked against the research dossier only.');
	return {ok: unsupported.length === 0, added, removed, unsupported, droppedClaims, notes};
}

/** One line per unsupported fact, for error details. */
export function describeUnsupported(diff: FactDiff): string[] {
	return diff.unsupported.map((f) => `${f.sceneId ?? '?'}: ${f.kind} "${f.value}" — no verified/interpretation claim supports it`);
}
