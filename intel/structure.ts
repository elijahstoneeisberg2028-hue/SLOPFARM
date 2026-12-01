/**
 * Story Intelligence — narrative structures.
 *
 * Six structure templates for retention-engineered Shorts, role detection on
 * an episode, template classification, a recommendation from the available
 * research material and a beat sheet that assigns usable claims to roles with
 * target seconds. Structures are guidance, never a forced template.
 * Isomorphic, deterministic.
 */
import type {Confidence, DurationFormat, RoleSpan, StoryRole, StructureId} from './schema';
import {GENERIC_ENDINGS, MARKERS, hasMarker, matchRules, stripMarkup} from './text';
import {extractDates, extractFacts, extractNumbers, factKey, type ClaimLike} from './facts';
import {usableClaims, type StoryContext} from './context';
import {FORMATS} from './profiles';
import {ROLE_LABEL, ROLE_ORDER} from './roles';
import {buildFactSheet} from './hooks';

export interface StructureTemplate {
	label: string;
	description: string;
	/** Role order of the template. */
	roles: StoryRole[];
	whenToUse: string;
	/** Role windows as fractions of the duration (0..1). */
	timing: Partial<Record<StoryRole, [number, number]>>;
}

/**
 * Reference timing (60 s): hook 0–3 s, context 3–8 s, escalation 8–20 s,
 * turn 20–35 s, consequence 35–50 s, payoff the final seconds — stored as
 * fractions so they scale to any duration format.
 */
const BASE_TIMING: Partial<Record<StoryRole, [number, number]>> = {
	hook: [0, 0.05],
	context: [0.05, 0.133],
	escalation: [0.133, 0.333],
	turn: [0.333, 0.583],
	consequence: [0.583, 0.833],
	payoff: [0.833, 1],
};

export const STRUCTURES: Record<StructureId, StructureTemplate> = {
	investigation: {
		label: 'Investigation',
		description: 'Hook → context → escalation → turn → consequence → payoff. The default documentary spine: each beat answers the last and raises the next.',
		roles: ['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff'],
		whenToUse: 'Most stories — a clear mechanism that unravels in order.',
		timing: BASE_TIMING,
	},
	'in-medias-res': {
		label: 'In medias res',
		description: 'Open on the most dramatic documented moment, rewind for context, then build back up to it and past it.',
		roles: ['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff'],
		whenToUse: 'A single climactic, precisely dated event (a flight, an arrest, a collapse) that is gripping without explanation.',
		timing: {hook: [0, 0.06], context: [0.06, 0.15], escalation: [0.15, 0.4], turn: [0.4, 0.6], consequence: [0.6, 0.85], payoff: [0.85, 1]},
	},
	countdown: {
		label: 'Countdown',
		description: 'A deadline or clock drives the escalation; the turn lands when time runs out.',
		roles: ['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff'],
		whenToUse: 'Dated events days or hours apart before the collapse — a visible clock.',
		timing: {hook: [0, 0.05], context: [0.05, 0.12], escalation: [0.12, 0.45], turn: [0.45, 0.62], consequence: [0.62, 0.85], payoff: [0.85, 1]},
	},
	mystery: {
		label: 'Mystery',
		description: 'Lead with what does not make sense; facts accumulate as clues; the reveal resolves it.',
		roles: ['hook', 'escalation', 'context', 'turn', 'consequence', 'payoff'],
		whenToUse: 'A hidden object, account or unexplained number the audience wants explained.',
		timing: {hook: [0, 0.05], escalation: [0.05, 0.3], context: [0.3, 0.4], turn: [0.4, 0.62], consequence: [0.62, 0.85], payoff: [0.85, 1]},
	},
	'rise-and-fall': {
		label: 'Rise and fall',
		description: 'Ascent → peak → collapse → consequence: the climb makes the fall hurt.',
		roles: ['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff'],
		whenToUse: 'A documented success (profits, status, records) before the collapse.',
		timing: {hook: [0, 0.05], context: [0.05, 0.15], escalation: [0.15, 0.42], turn: [0.42, 0.6], consequence: [0.6, 0.85], payoff: [0.85, 1]},
	},
	'two-truths': {
		label: 'Two truths',
		description: 'Two incompatible documented facts up front; the story reconciles them.',
		roles: ['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff'],
		whenToUse: 'A sharp contradiction — reported profit against hidden loss, a symbolic price against a huge value.',
		timing: {hook: [0, 0.07], context: [0.07, 0.15], escalation: [0.15, 0.35], turn: [0.35, 0.6], consequence: [0.6, 0.85], payoff: [0.85, 1]},
	},
};

const STRUCTURE_IDS = Object.keys(STRUCTURES) as StructureId[];

/* ================================================================ roles */

/**
 * Role of every scene: legacy beats via roleForBeat (already applied by
 * buildContext), refined by content for scenes whose beat was inferred
 * ("other"/missing): consequence wording late in the video → consequence,
 * twist wording mid-video → turn; a narrated final scene that is a generic
 * call to action → cta. `inferred` marks roles not taken from the beat.
 */
export function detectRoles(ctx: StoryContext): RoleSpan[] {
	const narrated = ctx.scenes.filter((s) => s.hasNarration);
	const lastNarrated = narrated[narrated.length - 1]?.sceneId;
	return ctx.scenes.map((s) => {
		let role = s.role;
		const beatInferred = !s.beat || s.beat === 'other';
		let inferred = beatInferred;
		const pos = ctx.duration > 0 ? s.start / ctx.duration : 0;
		if (s.hasNarration && beatInferred && role === 'context') {
			if (pos > 0.55 && hasMarker(s.text, MARKERS.consequence).length) role = 'consequence';
			else if (pos > 0.3 && hasMarker(s.text, MARKERS.twist).length) role = 'turn';
			else if (pos > 0.12 && hasMarker(s.text, [...MARKERS.stakes, ...MARKERS.time]).length) role = 'escalation';
		}
		if (s.hasNarration && s.sceneId === lastNarrated && matchRules(s.text, GENERIC_ENDINGS).some((r) => r.rule === 'ending.cta-bait' || r.rule === 'ending.engagement-bait')) {
			role = 'cta';
			inferred = true;
		}
		return {sceneId: s.sceneId, role, start: s.start, end: s.end, inferred};
	});
}

/** Fraction of role pairs (narrated, in order) that follow the template's role order. */
function orderFit(roles: StoryRole[], template: StoryRole[]): number {
	const rank = (r: StoryRole) => (template.includes(r) ? template.indexOf(r) : ROLE_ORDER.indexOf(r) + template.length);
	const seq = roles.filter((r) => r !== 'endcard' && r !== 'cta');
	if (seq.length < 2) return 0;
	let ok = 0;
	for (let i = 1; i < seq.length; i++) if (rank(seq[i]) >= rank(seq[i - 1])) ok++;
	return ok / (seq.length - 1);
}

const yearsIn = (text: string) => extractDates(text).filter((d) => d.year && !d.decade).map((d) => d.year!);
const hasDayDate = (text: string) => extractDates(text).some((d) => d.day !== undefined);

/**
 * Which template the script follows, from role order and the opening:
 * contradiction in the hook → two-truths; a hook that is a precisely dated
 * climactic moment followed by an earlier date → in-medias-res; a mystery
 * opener → mystery; three or more short time jumps → countdown; documented
 * success before the turn → rise-and-fall; otherwise investigation when the
 * roles follow its order. null when the script has too few narrated scenes.
 */
export function classifyStructure(ctx: StoryContext): {template: StructureId | null; confidence: Confidence; notes: string[]} {
	const roles = detectRoles(ctx);
	const narrated = ctx.scenes.filter((s) => s.hasNarration);
	const notes: string[] = [];
	if (narrated.length < 3) return {template: null, confidence: 'low', notes: ['Fewer than three narrated scenes — no structure to classify.']};
	const roleSeq = roles.filter((r, i) => ctx.scenes[i].hasNarration).map((r) => r.role);
	const hook = narrated[0];
	const hookText = hook.text;
	const fit = orderFit(roleSeq, STRUCTURES.investigation.roles);
	const scores = new Map<StructureId, {score: number; why: string}>();
	const set = (id: StructureId, score: number, why: string) => {
		if ((scores.get(id)?.score ?? -1) < score) scores.set(id, {score, why});
	};
	set('investigation', 0.5 + 0.4 * fit, `roles follow the investigation order in ${Math.round(fit * 100)}% of transitions`);
	if (hasMarker(hookText, ['on paper', 'in reality', 'but', 'yet', 'while', 'whereas']).length && extractNumbers(hookText).length >= 2) set('two-truths', 0.85, 'the hook sets two figures against each other');
	const hookYears = yearsIn(hookText);
	const nextYears = narrated.slice(1, 3).flatMap((s) => yearsIn(s.text));
	const climactic = hasMarker(hookText, MARKERS.consequence).length > 0;
	if (climactic && hasDayDate(hookText) && nextYears.some((y) => hookYears.length && y < Math.max(...hookYears))) set('in-medias-res', 0.85, 'opens on a dated climactic moment, then rewinds');
	if (hasMarker(hookText, MARKERS.mystery).length || /\?\s*$/.test(hookText)) set('mystery', 0.7, 'opens on an unknown');
	const timeJumps = narrated.filter((s) => /\b(?:days?|hours?|weeks?) later\b|\bovernight\b|\bthat night\b|\bdeadline\b/i.test(s.text)).length;
	if (timeJumps >= 3) set('countdown', 0.75, `${timeJumps} short time jumps drive the middle`);
	const ascent = narrated.filter((s) => ['context', 'escalation'].includes(roles[s.index].role) && /\b(profits?|record|star|rose|soared|boom\w*)\b/i.test(s.text)).length;
	if (ascent >= 2) set('rise-and-fall', 0.7, 'documented success precedes the collapse');
	const ranked = [...scores.entries()].sort((a, b) => b[1].score - a[1].score || STRUCTURE_IDS.indexOf(a[0]) - STRUCTURE_IDS.indexOf(b[0]));
	const [best, second] = ranked;
	const template = best[1].score >= 0.55 ? best[0] : null;
	const margin = best[1].score - (second?.[1].score ?? 0);
	const confidence: Confidence = !template ? 'low' : best[1].score >= 0.8 && margin >= 0.1 ? 'high' : best[1].score >= 0.65 ? 'medium' : 'low';
	notes.push(template ? `${STRUCTURES[template].label}: ${best[1].why}.` : 'No template fits well — the role order is irregular.');
	if (second && second[1].score >= 0.6) notes.push(`Also resembles ${STRUCTURES[second[0]].label.toLowerCase()} (${second[1].why}).`);
	if (climactic && !hasDayDate(hookText)) notes.push('The hook states the outcome first, then the story rewinds — an outcome-led opening.');
	const missing = (['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff'] as StoryRole[]).filter((r) => !roleSeq.includes(r));
	if (missing.length) notes.push(`No scene plays the ${missing.map((r) => ROLE_LABEL[r].toLowerCase()).join(', ')} role.`);
	const inferred = roles.filter((r) => r.inferred && ctx.scenes.find((s) => s.sceneId === r.sceneId)?.hasNarration).length;
	if (inferred) notes.push(`${inferred} scene role(s) inferred from position/content (beat "other" or missing).`);
	return {template, confidence, notes};
}

/* ================================================================ recommendation */

/**
 * Structure that best fits the available research material, in priority
 * order: a short dated deadline before the collapse → countdown; a strong
 * contradiction (reported profit against hidden loss) → two-truths; a
 * precisely dated climactic event → in-medias-res; a hidden object → mystery
 * (alternative only); otherwise investigation.
 */
export function recommendStructure(ctx: StoryContext): {structure: StructureId; reason: string; alternatives: Array<{structure: StructureId; reason: string}>} {
	const f = buildFactSheet(ctx);
	const options: Array<{structure: StructureId; reason: string}> = [];
	const d = f.deadlines[0];
	if (d) options.push({structure: 'countdown', reason: `A visible clock: ${d.from.phrase} (${d.from.claim}, ${d.from.date}), and ${d.days} day${d.days === 1 ? '' : 's'} later ${d.to.phrase} (${d.to.claim}).`});
	if (f.profit && f.hidden) options.push({structure: 'two-truths', reason: `Two documented truths collide: a ${f.profit.raw} reported profit (${f.profit.claim}) against ${f.hidden.raw} of hidden losses (${f.hidden.claim}).`});
	else if (f.sale && f.loss && f.sale.value * 1000 < f.loss.value) options.push({structure: 'two-truths', reason: `A ${f.sale.raw} price (${f.sale.claim}) against a ${f.loss.raw} loss (${f.loss.claim}).`});
	if (f.collapse?.date && /^\d{4}-\d{2}-\d{2}$/.test(f.collapse.date)) options.push({structure: 'in-medias-res', reason: `A climactic, precisely dated event to open on: the collapse on ${f.collapse.date} (${f.collapse.claim}).`});
	if (f.mysteryObject) options.push({structure: 'mystery', reason: `A hidden object to investigate: account ${f.mysteryObject.ident} (${f.mysteryObject.claim}).`});
	if (f.profit && f.collapse) options.push({structure: 'rise-and-fall', reason: `Documented success (${f.profit.raw} profit, ${f.profit.claim}) before the collapse (${f.collapse.claim}).`});
	options.push({structure: 'investigation', reason: 'The dependable default: a clear mechanism told in order, each beat raising the next question.'});
	const [first, ...rest] = options;
	const seen = new Set([first.structure]);
	const alternatives = rest.filter((o) => (seen.has(o.structure) ? false : (seen.add(o.structure), true)));
	return {structure: first.structure, reason: first.reason, alternatives};
}

/* ================================================================ beat sheet */

export interface BeatSheetBeat {
	role: StoryRole;
	/** Target window (seconds from the start). */
	start: number;
	end: number;
	seconds: number;
	claims: Array<{id: string; text: string; status: string}>;
	/** Current scenes that play this role. */
	scenes: string[];
	note: string;
}

export interface BeatSheet {
	structure: StructureId;
	format: DurationFormat;
	targetSeconds: number;
	beats: BeatSheetBeat[];
	/** Suggested scene order (scene ids; silent scenes keep their place at the end). */
	sceneOrder: string[];
	/** Usable claims that do not fit the format. */
	cut: Array<{id: string; text: string; reason: string}>;
	notes: string[];
}

const ROLE_PRIORITY: Partial<Record<StoryRole, number>> = {hook: 3, turn: 3, payoff: 2.5, consequence: 2, escalation: 1.5, context: 1};

/** Role for a usable claim not cited by any scene, from its wording. */
function roleForClaim(c: ClaimLike, firstStoryYear: number | null): StoryRole {
	const t = stripMarkup(c.claim);
	if (c.legalStage || /\b(sentenced|arrested|extradited|released|inquiry|took control|bought|sold)\b/i.test(t)) return 'consequence';
	if (/\b(collaps\w*|administration|fled|left|unable to continue)\b/i.test(t)) return 'turn';
	const y = Number(/^(\d{4})/.exec(c.historicalDate ?? '')?.[1] ?? NaN);
	if (firstStoryYear !== null && Number.isFinite(y) && y < firstStoryYear) return 'context';
	if (hasMarker(t, [...MARKERS.stakes, ...MARKERS.mystery]).length) return 'escalation';
	return 'context';
}

/**
 * Assign the usable claims to the template's roles with target seconds for
 * the format (midpoint of its range). Claims keep the role of the first scene
 * citing them; uncited claims get a role from their wording. Each role keeps
 * as many claims as its window holds (≈ one per 3.5 s, at least one); the
 * rest are listed under `cut`, lowest priority first.
 */
export function beatSheet(ctx: StoryContext, structure: StructureId, format: DurationFormat): BeatSheet {
	const tpl = STRUCTURES[structure];
	const fmt = FORMATS[format];
	const target = Math.round(((fmt.min + fmt.max) / 2) * 10) / 10;
	const roles = detectRoles(ctx);
	const roleOfScene = new Map(roles.map((r) => [r.sceneId, r.role]));
	const usable = usableClaims(ctx);
	const usableIds = new Set(usable.map((c) => c.id));
	const claimRole = new Map<string, StoryRole>();
	const cited = new Set<string>();
	// A claim belongs to the scene that states its numbers/dates; otherwise to
	// the first non-hook scene citing it (the hook only teases), else the hook.
	const keysOf = (text: string) => new Set(extractFacts(text).filter((f) => f.kind === 'number' || f.kind === 'date').map(factKey));
	const sceneKeys = new Map(ctx.scenes.map((s) => [s.sceneId, keysOf(s.text)]));
	for (const c of usable) {
		const citing = ctx.scenes.filter((s) => s.hasNarration && s.claims.includes(c.id));
		if (!citing.length) continue;
		cited.add(c.id);
		const ck = keysOf(c.claim);
		const stating = citing.find((s) => roleOfScene.get(s.sceneId) !== 'hook' && [...ck].some((k) => sceneKeys.get(s.sceneId)!.has(k)));
		const owner = stating ?? citing.find((s) => roleOfScene.get(s.sceneId) !== 'hook') ?? citing[0];
		claimRole.set(c.id, roleOfScene.get(owner.sceneId) ?? owner.role);
	}
	const years = usable.map((c) => Number(/^(\d{4})/.exec(c.historicalDate ?? '')?.[1] ?? NaN)).filter(Number.isFinite);
	const storyYears = ctx.scenes.filter((s) => ['escalation', 'turn'].includes(s.role)).flatMap((s) => yearsIn(s.text));
	const firstStoryYear = storyYears.length ? Math.min(...storyYears) : years.length ? Math.max(...years) - 1 : null;
	for (const c of usable) if (!claimRole.has(c.id)) claimRole.set(c.id, roleForClaim(c, firstStoryYear));

	// Claims that carry the chosen structure's engine come first in their beat.
	const sheet = buildFactSheet(ctx);
	const engine = new Set<string>(
		structure === 'countdown'
			? sheet.deadlines.slice(0, 1).flatMap((d) => [d.from.claim, d.to.claim])
			: structure === 'two-truths'
				? [sheet.profit?.claim, sheet.hidden?.claim, sheet.sale?.claim].filter((x): x is string => !!x)
				: structure === 'mystery'
					? [sheet.mysteryObject?.claim].filter((x): x is string => !!x)
					: structure === 'in-medias-res' || structure === 'rise-and-fall'
						? [sheet.collapse?.claim, structure === 'rise-and-fall' ? sheet.profit?.claim : undefined].filter((x): x is string => !!x)
						: [],
	);
	const priority = (c: ClaimLike) => {
		const role = claimRole.get(c.id)!;
		let p = ROLE_PRIORITY[role] ?? 1;
		if (engine.has(c.id)) p += 4;
		if (cited.has(c.id)) p += 3;
		if (extractNumbers(c.claim).some((n) => n.kind === 'money')) p += 1;
		if (c.category === 'legal') p += 0.5;
		if (c.status === 'interpretation') p -= 0.5;
		return p;
	};
	const beats: BeatSheetBeat[] = [];
	const cut: BeatSheet['cut'] = [];
	for (const role of tpl.roles) {
		const [a, b] = tpl.timing[role] ?? [0, 0];
		const start = Math.round(a * target * 10) / 10;
		const end = Math.round(b * target * 10) / 10;
		const seconds = Math.round((end - start) * 10) / 10;
		const capacity = Math.max(1, Math.floor(seconds / 3.5));
		const pool = usable.filter((c) => claimRole.get(c.id) === role).sort((x, y) => priority(y) - priority(x) || x.id.localeCompare(y.id));
		const keep = pool.slice(0, capacity);
		let tease = '';
		if (role === 'hook' && !keep.length) {
			// The hook teases the strongest later fact (it is told again in its own beat).
			const id = sheet.loss?.claim ?? sheet.collapse?.claim ?? sheet.biggestMoney?.claim;
			const c = id ? ctx.claimById.get(id) : undefined;
			if (c) {
				keep.push(c);
				tease = ` Teases ${c.id}, told in full later.`;
			}
		}
		for (const c of pool.slice(capacity)) cut.push({id: c.id, text: stripMarkup(c.claim), reason: `${ROLE_LABEL[role]} window holds ${capacity} claim${capacity === 1 ? '' : 's'} at ${fmt.label}; lower priority${cited.has(c.id) ? ' (currently narrated)' : ''}.`});
		const scenes = roles.filter((r) => r.role === role && ctx.scenes.find((s) => s.sceneId === r.sceneId)?.hasNarration).map((r) => r.sceneId);
		const note = !keep.length ? `No usable claim fits the ${ROLE_LABEL[role].toLowerCase()} yet.` : !scenes.length ? `No current scene plays the ${ROLE_LABEL[role].toLowerCase()} — write one from ${keep.map((c) => c.id).join(', ')}.` : `${scenes.length} scene(s) now; aim for ~${seconds} s.${tease}`;
		beats.push({role, start, end, seconds, claims: keep.map((c) => ({id: c.id, text: stripMarkup(c.claim), status: c.status})), scenes, note});
	}
	for (const role of ROLE_ORDER) {
		if (tpl.roles.includes(role)) continue;
		for (const c of usable.filter((x) => claimRole.get(x.id) === role)) cut.push({id: c.id, text: stripMarkup(c.claim), reason: `${structure} has no ${ROLE_LABEL[role].toLowerCase()} beat.`});
	}
	cut.sort((x, y) => priority(ctx.claimById.get(x.id)!) - priority(ctx.claimById.get(y.id)!) || x.id.localeCompare(y.id));

	const orderIndex = (r: StoryRole) => (tpl.roles.includes(r) ? tpl.roles.indexOf(r) : 100 + ROLE_ORDER.indexOf(r));
	const narratedRoles = roles.filter((r) => ctx.scenes.find((s) => s.sceneId === r.sceneId)?.hasNarration);
	let order = [...narratedRoles].sort((x, y) => orderIndex(x.role) - orderIndex(y.role) || ctx.scenes.findIndex((s) => s.sceneId === x.sceneId) - ctx.scenes.findIndex((s) => s.sceneId === y.sceneId)).map((r) => r.sceneId);
	if (structure === 'in-medias-res') {
		const climax = narratedRoles.find((r) => r.role === 'turn');
		if (climax) order = [climax.sceneId, ...order.filter((id) => id !== climax.sceneId)];
	}
	const silent = ctx.scenes.filter((s) => !s.hasNarration).map((s) => s.sceneId);
	const sceneOrder = [...order, ...silent];

	const notes = [`${tpl.label} at ${fmt.label} (target ${target} s). Structures are guidance, not a forced template.`];
	const keptCount = beats.reduce((a, b) => a + b.claims.length, 0);
	notes.push(`${keptCount} claim(s) fit; ${cut.length} would be cut or merged.`);
	if (structure === 'in-medias-res') notes.push('Open on the climax scene, then rewind — mark the flashback clearly ("Three years earlier…").');
	if (structure === 'countdown') notes.push('Keep the clock visible: date stamps or a day counter on each escalation scene.');
	if (structure === 'two-truths') notes.push('State both truths in the hook; the turn reconciles them.');
	if (structure === 'mystery') notes.push('Withhold the explanation until the turn; every escalation scene adds one clue.');
	const changed = sceneOrder.some((id, i) => ctx.scenes[i]?.sceneId !== id);
	if (changed) notes.push('Suggested scene order differs from the current episode.');
	return {structure, format, targetSeconds: target, beats, sceneOrder, cut, notes};
}
