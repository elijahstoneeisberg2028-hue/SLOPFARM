/**
 * Story Intelligence — narrative roles.
 *
 * Maps the episode schema's legacy `beat` values (and the newer role-named
 * beats) onto StoryRole. Isomorphic.
 */
import type {StoryRole} from './schema';

/** Beat → role. Legacy beats plus the role-named beats (hook/turn/payoff/cta …) mapping to themselves. */
export const ROLE_BY_BEAT: Record<string, StoryRole> = {
	cold_open: 'hook',
	context: 'context',
	operation: 'escalation',
	escalation: 'escalation',
	reveal: 'turn',
	consequences: 'consequence',
	final_line: 'payoff',
	end_card: 'endcard',
	other: 'context',
	hook: 'hook',
	turn: 'turn',
	consequence: 'consequence',
	payoff: 'payoff',
	cta: 'cta',
	endcard: 'endcard',
};

/**
 * Role of a scene from its beat. `other`, missing and unknown beats are
 * inferred from position: index 0 → hook, the last index → payoff, otherwise
 * context. Pass the scene's index among NARRATED scenes (and their count) so
 * that a trailing silent end card does not take the payoff.
 */
export function roleForBeat(beat: string | undefined, index: number, total: number): StoryRole {
	if (beat && beat !== 'other' && ROLE_BY_BEAT[beat]) return ROLE_BY_BEAT[beat];
	if (index === 0) return 'hook';
	if (total > 1 && index === total - 1) return 'payoff';
	return 'context';
}

/** Canonical story order of roles. */
export const ROLE_ORDER: StoryRole[] = ['hook', 'context', 'escalation', 'turn', 'consequence', 'payoff', 'cta', 'endcard'];

export const ROLE_LABEL: Record<StoryRole, string> = {
	hook: 'Hook',
	context: 'Context',
	escalation: 'Escalation',
	turn: 'Turn',
	consequence: 'Consequence',
	payoff: 'Payoff',
	cta: 'Call to action',
	endcard: 'End card',
};
