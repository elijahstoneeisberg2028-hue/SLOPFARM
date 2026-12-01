import type React from 'react';
import {SAFE} from '../design/tokens';

const W = SAFE.right - SAFE.left;

/** Absolute box covering the scene's stage area, centring its content vertically. */
export const stageBox = (stage: {top: number; bottom: number}, align: 'center' | 'start' = 'center'): React.CSSProperties => ({
	position: 'absolute',
	left: SAFE.left,
	width: W,
	top: stage.top,
	height: stage.bottom - stage.top,
	display: 'flex',
	flexDirection: 'column',
	justifyContent: align === 'center' ? 'center' : 'flex-start',
});
