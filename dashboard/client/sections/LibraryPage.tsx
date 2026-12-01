/** Animation library — top-level page previewing every visual type (src/library/showcase). */
import React, {useEffect, useState} from 'react';
import {EpisodePlayer, api} from '../lib';

export const LibraryPage: React.FC = () => {
	const [props, setProps] = useState<any>(null);
	useEffect(() => { api('GET', '/api/library').then(setProps); }, []);
	if (!props) return <div className="empty">Loading…</div>;
	return (
		<>
			<div className="head"><div><div className="kicker">Design system</div><h1>Animation library</h1><div className="muted">Every visual type with illustrative demo content. Scene ids match the visual type names used in episode.json.</div></div></div>
			<div className="player-wrap" style={{marginTop: 20}}>
				<EpisodePlayer props={props} />
				<div className="scene-list">{props.episode.scenes.map((s: any) => <div key={s.id} className="scene-item"><b className="mono">{s.visual.type}</b> <span className="muted">· {s.id}</span></div>)}</div>
			</div>
		</>
	);
};
