/**
 * RETENTION ENGINE: the shared shape of an engine episode (used by the Node tools in tools/engine/ and by the
 * EngineEpisode composition). An engine script is a normal Money Mistakes script.json (scenes, tempo, sfx, post)
 * plus a `shot` on each scene that says which set, camera move and action that line gets. The composition turns
 * script + timeline into frames, so a new episode needs no new scene code.
 */

/**
 * Sets: outdoor (street, suburb, beach, industrial, city), rooms (living, office, shop, bedroom, kitchen, bank,
 * laundromat, museum) and giant-scale sets for "it got huge" beats (ocean, tower = a water tower over the city,
 * skyline = the whole city from above).
 */
export const SETS = ['street', 'suburb', 'beach', 'industrial', 'city', 'living', 'office', 'shop', 'bedroom', 'kitchen', 'bank', 'laundromat', 'museum', 'ocean', 'tower', 'skyline', 'stadium'] as const;
export const ROOM_SETS = ['living', 'office', 'shop', 'bedroom', 'kitchen', 'bank', 'laundromat', 'museum'] as const;
export const GIANT_SETS = ['ocean', 'tower', 'skyline', 'stadium'] as const;
export const isRoom = (s: string) => (ROOM_SETS as readonly string[]).includes(s);
export const isGiant = (s: string) => (GIANT_SETS as readonly string[]).includes(s);
export const TIMES = ['day', 'golden', 'dusk', 'night'] as const;
/** worm = worm's-eye (ground level, looking up); aerial = high above, looking down (for "it got huge" beats). */
export const CAMS = ['push', 'crash', 'orbit', 'chase', 'wide', 'low', 'skydive', 'whip', 'scare', 'worm', 'aerial'] as const;
export const CROWD_MODES = ['stroll', 'gather', 'stare', 'point', 'flee', 'chant', 'cheer', 'run', 'turn', 'dogpile'] as const;
export const ACTS = ['stand', 'cheer', 'shock', 'goat-in', 'goat-eats', 'goat-pitch', 'goat-rich', 'chase', 'trip', 'smash', 'spill', 'pour', 'rain', 'crash', 'walk', 'sad'] as const;

/**
 * THE CHANNEL FORMAT (owner, Dec 11): every Short opens with Chewbert pitching to camera ("Chewbert has a deal for you."
 * then the offer), the reveal lands on "It's always the goat." (Chewbert lounging on the money), and the last line shows
 * the running scoreboard "Goat: N. You: 0." where N goes up by one every episode.
 */
/**
 * SIGNATURE LINE (owner, 10 Dec 2026): every Short opens "You + premise", then by about 6 s says
 * "Don't worry. Chewbert has a deal for you." (our "So you, being a semigenius..."). Chewbert pitches to camera on it.
 */
export const FORMAT = {opener: 'Chewbert has a deal for you.', signature: "Don't worry. Chewbert has a deal for you.", signatureBy: 6, reveal: "It's always the goat.", tagline: 'Not financial advice. Goat advice.'} as const;
/** True for the signature line (any line after the first that says "Chewbert has a deal for you"). */
export const hasSignature = (text: string) => /chewbert has a deal for you/i.test(text.replace(/\*/g, ''));
/**
 * OPENER A/B TEST (owner's review, Dec 11): his 60%+ hits open with "You + premise" and show money by about 1.5 s.
 * 'deal' = "Chewbert has a deal for you." + the offer; 'you' = the offer itself, starting "You get $X every time...".
 * A script picks one with "opener"; `npm run engine -- plan` fills it in from the playbook's test schedule.
 */
export const OPENERS = ['deal', 'you'] as const;
export type OpenerKind = (typeof OPENERS)[number];
export const openerOf = (s: {opener?: OpenerKind}): OpenerKind => s.opener ?? 'you'; // 'you' since 10 Dec 2026 (signature line carries Chewbert)
/** The offer that follows the opener (what the hook lab scores). */
export const offerOf = (hook: string) => hook.replace(/\*/g, '').replace(/^\s*chewbert has a deal for you[.!:,]?\s*/i, '').trim();
const startsDeal = (hook: string) => /^\s*chewbert has a deal for you\b/i.test(hook.replace(/\*/g, ''));
const startsYou = (hook: string) => /^\W*(you|your|you're)\b/i.test(hook.replace(/\*/g, ''));
export const hasOpener = (hook: string, kind: OpenerKind = 'deal') => (kind === 'deal' ? startsDeal(hook) : startsYou(hook) && !startsDeal(hook));
/** Turns a hook into the other opener's form (used by the hook lab and the A/B plan). */
export const withOpener = (hook: string, kind: OpenerKind) => {
	const offer = offerOf(hook);
	return kind === 'deal' ? `${FORMAT.opener} ${offer}` : offer;
};
export const hasReveal = (text: string) => /it['’]s always the goat/i.test(text.replace(/\*/g, ''));
export const PROPS = ['cash', 'ticket', 'phone', 'coin', 'card', 'contract', 'none'] as const;

export type SetKind = (typeof SETS)[number];
export type TimeKind = (typeof TIMES)[number];
export type CamKind = (typeof CAMS)[number];
export type ActKind = (typeof ACTS)[number];
export type PropKind = (typeof PROPS)[number];

export type EngineShot = {
	set?: SetKind;
	time?: TimeKind;
	cam?: CamKind;
	act?: ActKind;
	prop?: PropKind;
	/** word in this line where the action lands (smash, crash, spill...); default: the line's first emphasised word */
	hit?: string;
	/** money counter value reached by the end of this line */
	money?: number;
	slowmo?: boolean;
	/** freeze-frame label shown on this line's hit */
	freeze?: string;
	weather?: 'rain' | 'snow';
	/** speed ramp: a short slow-down on the hit word, then back to full speed (default on money changes) */
	ramp?: boolean;
	crowd?: (typeof CROWD_MODES)[number];
	/** cut to a second, closer angle on the hit word (stressed word); the planner turns it on for longer lines */
	cut?: boolean;
	/** a sign written for this joke, standing in the scene beside the hero ("WORLD RECORD", "SOLD OUT"); "$..." draws a price tag */
	sign?: string;
	/** a crowd of hundreds behind the near crowd (outdoor sets; the planner turns it on with any crowd outside) */
	bigCrowd?: boolean;
};

/** `beat`: a short silence before one word of the line (a pause before the punchline), as "word" (0.3 s) or ["word", seconds]. */
export type EngineScene = {id: string; text: string; pause?: number; twist?: boolean; reveal?: boolean; shot?: EngineShot; take?: string; beat?: string | [string, number]};

export type EngineScript = {
	title: string;
	comp: string;
	out: string;
	seed?: number;
	tempo?: number;
	musicStop?: [string, string];
	musicResume?: [string, string];
	counter?: {label: string; prefix?: string; suffix?: string};
	scenes: EngineScene[];
	sfx?: Array<[string, string, string | null, number, number]>;
	post?: {title: string; description: string; tags: string[]};
	engine?: {idea?: string; hook?: {text: string; score: number}; notes?: string[]};
	/**
	 * ENGAGEMENT: what the viewer is asked to do. Shown as an on-screen card during the last line (so the spoken
	 * loop stays seamless), added to the description, and posted as a comment by tools/post_comment.mts.
	 * question: an opinion question ("Would you take the deal?"); choice: pick A or B in the comments;
	 * part2: a series nudge ("Part 2 if this gets 1,000 comments").
	 */
	engage?: {kind: EngageKind; text: string; options?: [string, string]; series?: string};
	/** The end card "Goat: N. You: 0."; N is the episode count, set by `npm run engine -- plan` from engine/playbook.json. */
	scoreboard?: {goat: number; you?: number};
	/** Which opener this episode uses ('deal' when missing). See OPENERS. */
	opener?: OpenerKind;
	/** Music bed: 'bouncy' (default) or 'tension' (heartbeat, silence, then the lunge; for Blink/Breath style rules). */
	music?: 'bouncy' | 'tension';
	/** Optional look switches (all off unless set): Chewbert creeps closer each line, colder light after the twist,
	 * a cash pile that grows and shrinks with the money counter. */
	look?: {creep?: boolean; coldAfterTwist?: boolean; moneyPile?: boolean};
	/** '2010': the 2010 series (old shop signs, Bitcoin at 8 cents on a price board, older cars on the street). */
	era?: '2010';
	/** Background sound beds: [file in public/audio/comedy, volume, scene ids it plays under (all when missing)].
	 * The planner fills it from each line's set (bank chatter, crowd roar, waves...). */
	ambience?: Array<[string, number] | [string, number, string[]]>;
};
export const ENGAGE_KINDS = ['question', 'choice', 'part2'] as const;
export type EngageKind = (typeof ENGAGE_KINDS)[number];

export type Emph = 'gold' | 'crimson' | null;
export type Word = {scene: string; text: string; start: number; end: number; emphasis: Emph};
export type Page = {start: number; end: number; words: Word[]};
export type Timeline = {fps: number; end: number; scenes: Record<string, number>; words: Word[]; pages: Page[]; estimated?: boolean};

export type EngineProps = {script: EngineScript; timeline: Timeline};

/* ── shared helpers (pure) ── */

const NUMW: Record<string, number> = {one: 1, a: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100};
const SCALEW: Record<string, number> = {thousand: 1e3, grand: 1e3, k: 1e3, million: 1e6, billion: 1e9};
/** Biggest money amount said in a line ("fifty grand", "$10,000", "a million dollars"), or undefined. */
export const moneyIn = (text: string): number | undefined => {
	const t = text.replace(/\*/g, '').toLowerCase();
	let best: number | undefined;
	for (const m of t.matchAll(/\$\s?([\d,.]+)\s*(k|thousand|grand|million|billion)?/g)) {
		const v = parseFloat(m[1]!.replace(/,/g, '')) * (m[2] ? SCALEW[m[2]]! : 1);
		if (!isNaN(v)) best = Math.max(best ?? 0, v);
	}
	for (const m of t.matchAll(/\b(a|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred|\d+)\s+(?:hundred\s+)?(thousand|grand|million|billion)\b/g)) {
		const n = /^\d+$/.test(m[1]!) ? parseInt(m[1]!, 10) : NUMW[m[1]!]!;
		const v = n * (m[0].includes('hundred ') ? 100 : 1) * SCALEW[m[2]!]!;
		best = Math.max(best ?? 0, v);
	}
	return best;
};
/** A word that carries money ("$1,000,000", "million", "grand", "dollars"). */
export const isMoneyWord = (w: string) => /\$|\d|\b(thousand|grand|million|billion|dollars?|bucks|cents?|bitcoins?|btc)\b/i.test(w.replace(/\*/g, ''));
/** The stake named in the hook, for the frame-0 chip: "$1,000,000" and "BLINK" from "...$1,000,000 every time you blink." */
export const stakeOf = (hook: string): {amount: number; per?: string} | undefined => {
	const amount = moneyIn(hook);
	if (amount === undefined) return undefined;
	const t = hook.replace(/\*/g, '').toLowerCase();
	const m = t.match(/every time (?:you(?:r \w+)? |someone |a \w+ )?(\w+)/) ?? t.match(/\b(?:every|each|per) (\w+)/);
	return {amount, ...(m ? {per: m[1]!.toUpperCase()} : {})};
};

export const norm = (w: string) => w.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9'$]/g, '');

/** Words of a line with their caption emphasis (`*gold*`, `**red**`), as build_comedy reads them. */
export const markedWords = (text: string): Array<{text: string; emphasis: Emph}> => {
	const out: Array<{text: string; emphasis: Emph}> = [];
	let mode: Emph = null;
	for (const raw of text.split(/\s+/).filter(Boolean)) {
		let t = raw;
		let m: Emph = mode;
		if (t.startsWith('**')) (m = 'crimson'), (t = t.slice(2));
		else if (t.startsWith('*')) (m = 'gold'), (t = t.slice(1));
		let close = false;
		if (/\*\*[.,!?:;]*$/.test(t)) (close = true), (t = t.replace(/\*\*([.,!?:;]*)$/, '$1'));
		else if (/\*[.,!?:;]*$/.test(t)) (close = true), (t = t.replace(/\*([.,!?:;]*)$/, '$1'));
		out.push({text: t, emphasis: m});
		mode = close ? null : m;
	}
	return out;
};

/** Caption chunks: the same rule as tools/episode.py `chunks` (break on punctuation, 3 words or 14 characters). */
export const chunkWords = <T extends {text: string}>(ws: T[]): T[][] => {
	const out: T[][] = [];
	let cur: T[] = [];
	for (const w of ws) {
		cur.push(w);
		if (/[.,!?:;—-]$/.test(w.text) || cur.length === 3 || cur.map((x) => x.text).join(' ').length >= 14) (out.push(cur), (cur = []));
	}
	if (cur.length) out.push(cur);
	return out;
};

/**
 * A timeline estimated from the script alone (no voice yet), so a plan can be previewed and timed. Speed matches
 * the preset voice: about 3.5 words a second at tempo 1.2, plus each line's pause. The real timeline from
 * `python tools/episode.py <dir> build` replaces it.
 */
export const estimateTimeline = (s: EngineScript, fps = 30): Timeline => {
	const wps = 3.5 * ((s.tempo ?? 1.2) / 1.2);
	let t = 0;
	const words: Word[] = [];
	const scenes: Record<string, number> = {};
	for (const sc of s.scenes) {
		scenes[sc.id] = Math.round(t * fps);
		const bw = sc.beat === undefined ? undefined : typeof sc.beat === 'string' ? [sc.beat, 0.3] as const : sc.beat;
		let beatDone = false;
		for (const w of markedWords(sc.text)) {
			if (bw && !beatDone && norm(w.text) === norm(bw[0])) {
				t += bw[1]; // the pause before the punchline word
				beatDone = true;
			}
			const dur = (0.55 + 0.45 * Math.min(2, w.text.replace(/[^a-z]/gi, '').length / 5)) / wps;
			const extra = /[.,!?:;]$/.test(w.text) ? 0.12 : 0;
			words.push({scene: sc.id, text: w.text, start: Math.round(t * fps), end: Math.round((t + dur) * fps), emphasis: w.emphasis});
			t += dur + extra;
		}
		t += (sc.pause ?? 0.3) / ((s.tempo ?? 1.2) / 1.2);
	}
	const end = Math.max(1, Math.round(t * fps));
	const pages: Page[] = chunkWords(words).map((g) => ({start: g[0]!.start, end: 0, words: g}));
	pages.forEach((p, i) => (p.end = i + 1 < pages.length ? pages[i + 1]!.start : end));
	if (pages[0]) pages[0].start = 0;
	return {fps, end, scenes, words, pages, estimated: true};
};

export type Beat = {id: string; index: number; start: number; end: number; shot: Required<Pick<EngineShot, 'set' | 'time' | 'cam' | 'act' | 'prop'>> & EngineShot; hitAt: number; twist: boolean; reveal: boolean};

/** Frame where `word` is spoken in scene `id` (first match), or the scene start. */
export const cueFrame = (tl: Timeline, id: string, word?: string): number => {
	const start = tl.scenes[id] ?? 0;
	if (!word) return start;
	const n = norm(word);
	const w = tl.words.find((x) => x.scene === id && norm(x.text) === n);
	return w ? w.start : start;
};

/** Every line as a beat with frames and a filled-in shot (missing fields inherit from the line before). */
export const beatsOf = (s: EngineScript, tl: Timeline): Beat[] => {
	let prev: Beat['shot'] = {set: 'street', time: 'day', cam: 'push', act: 'stand', prop: 'none'};
	return s.scenes.map((sc, i) => {
		const start = i === 0 ? 0 : tl.scenes[sc.id] ?? 0;
		const next = s.scenes[i + 1];
		const end = next ? tl.scenes[next.id] ?? tl.end : tl.end;
		const sh = sc.shot ?? {};
		const shot: Beat['shot'] = {...sh, set: sh.set ?? prev.set, time: sh.time ?? prev.time, cam: sh.cam ?? 'push', act: sh.act ?? 'stand', prop: sh.prop ?? (prev.act === 'goat-eats' ? 'none' : prev.prop)};
		prev = shot;
		const firstEmph = tl.words.find((w) => w.scene === sc.id && w.emphasis);
		const hitAt = sh.hit ? cueFrame(tl, sc.id, sh.hit) : firstEmph ? firstEmph.start : Math.round(start + (end - start) * 0.4);
		return {id: sc.id, index: i, start, end: Math.max(end, start + 1), shot, hitAt: Math.max(start, Math.min(end - 1, hitAt)), twist: !!sc.twist, reveal: !!sc.reveal || hasReveal(sc.text)};
	});
};

/** Money counter value at a frame: eases from the previous line's value to this line's by the hit word. */
export const moneyAt = (beats: Beat[], frame: number): number | null => {
	let last: number | null = null;
	for (const b of beats) {
		const v = b.shot.money;
		if (frame < b.start) break;
		if (v === undefined) continue;
		const from = last ?? 0;
		if (frame >= b.hitAt + 12 || frame >= b.end) last = v;
		else if (frame >= b.hitAt) {
			const k = (frame - b.hitAt) / 12;
			const e = 1 - Math.pow(1 - k, 3);
			return Math.abs(v) > 1000 && Math.abs(from) > 0 ? Math.exp(Math.log(Math.max(1, from)) + e * (Math.log(Math.max(1, v)) - Math.log(Math.max(1, from)))) : from + (v - from) * e;
		} else return from;
	}
	return last;
};
