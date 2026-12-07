/**
 * Variety check for the chunky look: a line-up of random people (kit/Characters3D `person(seed)`) plus the hero on
 * the street set, the camera tracking along their faces with the background blurred.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES, person, type Expression} from '../components/three/kit/Characters3D';
import {RoomSet, roomStage} from '../components/three/kit/Rooms3D';
import {ease} from '../components/three/kit/materials';

export const CAST_FRAMES = 240;
const N = 13;
const GAP = 1.1;
const FACES: Expression[] = ['neutral', 'happy', 'smug', 'worried', 'shocked', 'angry'];

export const CastShowcase: React.FC = () => {
	const frame = useCurrentFrame();
	const t = ease.inOut(frame / (CAST_FRAMES - 1));
	const x0 = -((N - 1) / 2) * GAP;
	const camX = x0 + 0.3 + t * ((N - 1) * GAP - 0.6);
	const cam = {position: [camX + 0.25, 1.6, -1.6] as [number, number, number], target: [camX, 1.42, -4.4] as [number, number, number], fov: 38};
	return (
		<AbsoluteFill style={{background: '#111', filter: 'saturate(1.25) contrast(1.06)'}}>
			<Stage3D width={1080} height={1920} camera={cam} {...roomStage('street', 'day')} blur={0.8}>
				<RoomSet kind="street" mood="day" clear />
				{Array.from({length: N}, (_, i) => {
					const x = x0 + i * GAP;
					const p: [number, number, number] = [x, 0.14, -4.4 - (i % 2) * 0.25];
					if (i === 6) return <Character key={i} {...HERO} position={p} facing={0} pose={POSES.stand} expression="smug" blink={frame % 70 < 3} />;
					return <Character key={i} {...person(`cast${i}`)} position={p} facing={(i % 3) * 0.12 - 0.12} pose={POSES.stand} expression={FACES[i % FACES.length]} blink={(frame + i * 11) % 80 < 3} />;
				})}
			</Stage3D>
		</AbsoluteFill>
	);
};
