import React, {createContext, useContext} from 'react';
import type {Episode, Scene} from '../schema/episode';
import type {DataTable} from '../lib/types';

export interface SceneCtx {
	episode: Episode;
	scene: Scene;
	index: number;
	durationInFrames: number;
	narrationFrom: number; // relative to scene start
	narrationFrames: number;
	stage: {top: number; bottom: number};
	captionPosition: 'top' | 'middle' | 'lower' | 'hidden';
	data: DataTable;
}

const Ctx = createContext<SceneCtx | null>(null);

export const SceneProvider: React.FC<{value: SceneCtx; children: React.ReactNode}> = ({value, children}) => (
	<Ctx.Provider value={value}>{children}</Ctx.Provider>
);

export const useScene = (): SceneCtx => {
	const v = useContext(Ctx);
	if (!v) throw new Error('useScene must be used inside a scene');
	return v;
};
