/**
 * City details showcase (Dec 2026): the new city props in a gallery row, then the procedural <City> with every
 * building's new details, a street-level shot, and the <RoomSet kind="street"> shop row. 10 frames per shot.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {City, Traffic, CITY_STAGE, CITY_NIGHT, type Cam} from '../components/three/kit/City3D';
import {CITY_PROPS, CityProp, type CityPropName} from '../components/three/kit/CityDetails3D';
import {RoomSet} from '../components/three/kit/Rooms3D';
import {BuildingRow} from '../components/three/kit/Streets3D';

const NAMES = Object.keys(CITY_PROPS).filter((n) => n !== 'towerCrane' && n !== 'containerCafe') as CityPropName[];
export const CITY_DETAILS_FRAMES = 70;
const CITY_CAMS: Cam[] = [
	{p: [40, 70, 120], t: [0, 10, -40], fov: 50},
	{p: [-8, 5, 31], t: [-30, 8, -10], fov: 55},
	{p: [60, 40, -110], t: [0, 20, -200], fov: 55},
];
export const CityDetailsShowcase: React.FC = () => {
	const f = useCurrentFrame();
	const shot = Math.floor(f / 10);
	if (shot === 0)
		return (
			<AbsoluteFill>
				<Stage3D width={1080} height={1920} camera={{position: [0, 9, 17], target: [0, 1.2, 0], fov: 50}} look="day" sky="#CFE6F5" floor={0} fogNear={80} fogFar={300} lowPoly>
					{NAMES.map((n, i) => (
						<CityProp key={n} name={n} p={[((i % 5) - 2) * 3.2, 0, -Math.floor(i / 5) * 3.6 + 4]} frame={f} />
					))}
				</Stage3D>
			</AbsoluteFill>
		);
	if (shot >= 1 && shot <= 4) {
		const night = shot === 4;
		const c = CITY_CAMS[(shot - 1) % 3]!;
		return (
			<AbsoluteFill>
				<Stage3D width={1080} height={1920} camera={{position: c.p, target: c.t, fov: c.fov}} {...(night ? CITY_NIGHT : CITY_STAGE)}>
					<City frame={f} night={night} />
					<Traffic dist={f * 0.9} />
				</Stage3D>
			</AbsoluteFill>
		);
	}
	if (shot === 5)
		return (
			<AbsoluteFill>
				<Stage3D width={1080} height={1920} camera={{position: [0, 6, 22], target: [0, 7, 0], fov: 55}} look="day" sky="#CFE6F5" floor={0} lowPoly>
					<BuildingRow len={40} frame={f} seed="cds" />
				</Stage3D>
			</AbsoluteFill>
		);
	return (
		<AbsoluteFill>
			<Stage3D width={1080} height={1920} camera={{position: [0, 3, 9], target: [0, 3.2, -6], fov: 55}} look="day" sky="#CFE6F5" floor={0} lowPoly>
				<RoomSet kind="street" mood="day" frame={f} />
			</Stage3D>
		</AbsoluteFill>
	);
};
