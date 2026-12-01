/**
 * Node-side loader for the Story Intelligence context: reads episode.json,
 * research.json and the narration manifest from disk and builds a StoryContext.
 */
import {loadEpisode, loadResearch} from '../episodes';
import {loadManifest, manifestIsCurrent} from '../narrate';
import type {Research} from '../../src/schema/research';
import type {NarrationManifest} from '../../src/lib/types';
import {buildContext, type StoryContext} from '../../intel/context';
import {DEFAULT_PROFILE} from '../../intel/profiles';

/**
 * Load an episode's analysis context.
 *  - episode: loadEpisode(id) — throws PipelineError when missing/invalid.
 *  - research: the episode's research file when it exists and parses, else null (never throws).
 *  - manifest: the narration manifest, used only when it is current for the
 *    episode text/voice and `preferNarration !== false`; otherwise timings are estimated.
 *  - profile: opts.profile ?? episode.pacing?.profile ?? DEFAULT_PROFILE.
 */
export function loadStoryContext(id: string, opts?: {profile?: string | null; preferNarration?: boolean}): StoryContext {
	const episode = loadEpisode(id);
	let research: Research | null = null;
	try {
		research = loadResearch(id, episode.research?.file ?? 'research.json');
	} catch {
		research = null;
	}
	let manifest: NarrationManifest | null = null;
	if (opts?.preferNarration !== false) {
		try {
			const m = loadManifest(id);
			if (m && Array.isArray(m.scenes) && manifestIsCurrent(episode, m).current) manifest = m;
		} catch {
			manifest = null;
		}
	}
	// `pacing.profile` is being added to the episode schema; read it defensively.
	const pacing = (episode as unknown as {pacing?: {profile?: unknown}}).pacing;
	const episodeProfile = typeof pacing?.profile === 'string' ? pacing.profile : null;
	return buildContext({episode, research, manifest, profile: opts?.profile ?? episodeProfile ?? DEFAULT_PROFILE});
}
