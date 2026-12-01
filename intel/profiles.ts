/**
 * Story Intelligence — pacing profiles and duration formats.
 *
 * A pacing profile sets the editorial targets the retention and visual-pacing
 * analyzers measure against (visual change cadence, scene lengths, transition
 * density, camera energy, hook length, speech rate). Isomorphic.
 */
import type {DurationFormat, PacingProfile, PacingProfileId} from './schema';

export const PACING_PROFILES: Record<PacingProfileId, PacingProfile> = {
	cinematic: {
		id: 'cinematic',
		label: 'Cinematic',
		description: 'Slow, atmospheric — long holds and soft transitions for reflective or prestige stories.',
		changeInterval: {min: 2.5, target: 4, max: 6},
		maxStaticSeconds: 6,
		sceneSeconds: {min: 2.5, max: 9},
		maxRepeatVisual: 2,
		transitions: {perThirtySeconds: 4, preferred: ['fade', 'dip', 'push']},
		camera: {punchIns: false, intensity: 0.3},
		hookMaxSeconds: 4,
		wps: {min: 2.2, max: 2.9},
	},
	documentary: {
		id: 'documentary',
		label: 'Documentary',
		description: 'Measured documentary — clear explanations with steady visual changes.',
		changeInterval: {min: 2, target: 3.2, max: 5},
		maxStaticSeconds: 5,
		sceneSeconds: {min: 2, max: 8},
		maxRepeatVisual: 2,
		transitions: {perThirtySeconds: 5, preferred: ['fade', 'slideUp', 'wipe', 'ledger']},
		camera: {punchIns: true, intensity: 0.4},
		hookMaxSeconds: 3.5,
		wps: {min: 2.4, max: 3.0},
	},
	investigative: {
		id: 'investigative',
		label: 'Investigative',
		description: 'Fast investigative — default for financial-history Shorts.',
		changeInterval: {min: 1.5, target: 2.5, max: 4},
		maxStaticSeconds: 4,
		sceneSeconds: {min: 1.8, max: 6.5},
		maxRepeatVisual: 1,
		transitions: {perThirtySeconds: 6, preferred: ['push', 'wipe', 'ledger', 'iris', 'shutter', 'slideLeft']},
		camera: {punchIns: true, intensity: 0.6},
		hookMaxSeconds: 3,
		wps: {min: 2.5, max: 3.2},
	},
	'high-energy': {
		id: 'high-energy',
		label: 'High energy',
		description: 'Rapid-fire — a visual change every couple of seconds for punchy, viral-style cuts.',
		changeInterval: {min: 1, target: 1.8, max: 3},
		maxStaticSeconds: 3,
		sceneSeconds: {min: 1.2, max: 5},
		maxRepeatVisual: 1,
		transitions: {perThirtySeconds: 8, preferred: ['push', 'flash', 'shutter', 'slideLeft', 'iris']},
		camera: {punchIns: true, intensity: 0.85},
		hookMaxSeconds: 2.5,
		wps: {min: 2.7, max: 3.5},
	},
};

/** The studio default profile. */
export const DEFAULT_PROFILE: PacingProfileId = 'investigative';

/** Profile by id; unknown, empty or missing ids return the default profile. */
export function getProfile(id?: string | null): PacingProfile {
	if (id && Object.prototype.hasOwnProperty.call(PACING_PROFILES, id)) return PACING_PROFILES[id as PacingProfileId];
	return PACING_PROFILES[DEFAULT_PROFILE];
}

/** Target duration formats for Shorts, with the number of essential story beats each can carry. */
export const FORMATS: Record<DurationFormat, {min: number; max: number; label: string; maxEssentialBeats: number; description: string}> = {
	'25-35': {min: 25, max: 35, label: '25–35 s', maxEssentialBeats: 4, description: 'One striking fact and its consequence — hook, setup, turn, payoff.'},
	'35-45': {min: 35, max: 45, label: '35–45 s', maxEssentialBeats: 5, description: 'A single-mechanism story with one escalation.'},
	'45-55': {min: 45, max: 55, label: '45–55 s', maxEssentialBeats: 6, description: 'A full arc with context, escalation, turn and consequence.'},
	'55-60': {min: 55, max: 60, label: '55–60 s', maxEssentialBeats: 7, description: 'The longest Short — only for stories with several essential beats.'},
};
