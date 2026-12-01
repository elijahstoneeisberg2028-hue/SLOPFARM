/**
 * Story Lab — per-episode tab composing the Structure, Hooks, Script versions and
 * Retention report panels. The active panel lives in the URL hash's 4th segment:
 * #/episode/<id>/story/<structure|hooks|scripts|retention>.
 */
import React from 'react';
import {SubTabs, go, useHashSegments, type EpisodeTabProps} from '../lib';
import {StructurePanel} from './story/StructurePanel';
import {HooksPanel} from './story/HooksPanel';
import {ScriptsPanel} from './story/ScriptsPanel';
import {RetentionPanel} from './story/RetentionPanel';

const PANELS: Array<{id: string; label: string; C: React.FC<EpisodeTabProps>}> = [
	{id: 'structure', label: 'Structure', C: StructurePanel},
	{id: 'hooks', label: 'Hooks', C: HooksPanel},
	{id: 'scripts', label: 'Script versions', C: ScriptsPanel},
	{id: 'retention', label: 'Retention report', C: RetentionPanel},
];

export const StoryLabTab: React.FC<EpisodeTabProps> = (props) => {
	const seg = useHashSegments();
	const active = PANELS.find((p) => p.id === seg[3]) ?? PANELS[0];
	const Panel = active.C;
	return (
		<div className="grid slab">
			<SubTabs tabs={PANELS.map(({id, label}) => ({id, label}))} active={active.id} onChange={(id) => go(`#/episode/${encodeURIComponent(props.d.id)}/story/${id}`)} />
			<Panel {...props} />
		</div>
	);
};
