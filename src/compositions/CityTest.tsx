import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {City, Traffic, CITY_STAGE, CITY_NIGHT, type Cam} from '../components/three/kit/City3D';
const CAMS: Cam[] = [
	{p: [0, 160, 260], t: [0, 0, -120], fov: 50},
	{p: [6, 1.6, 22], t: [0, 1.0, 0], fov: 50},
	{p: [0, 3, 8], t: [0, 40, -200], fov: 55},
	{p: [-120, 60, 60], t: [0, 0, 0], fov: 45},
	{p: [30, 3, 60], t: [40, 6, 100], fov: 50},
	{p: [0, 160, 260], t: [0, 0, -120], fov: 50},
];
export const CityTest: React.FC = () => {
	const f = useCurrentFrame();
	const c = CAMS[Math.min(CAMS.length - 1, Math.floor(f / 10))]!;
	return (
		<AbsoluteFill>
			<Stage3D width={1080} height={1920} camera={{position: c.p, target: c.t, fov: c.fov}} {...(f >= 50 ? CITY_NIGHT : CITY_STAGE)}>
				<City frame={f} night={f >= 50} />
				<Traffic dist={f * 0.9} jam={f >= 40 && f < 50 ? 1 : 0} />
			</Stage3D>
		</AbsoluteFill>
	);
};
