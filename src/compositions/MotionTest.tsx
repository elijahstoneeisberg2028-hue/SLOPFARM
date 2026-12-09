import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {City, CITY_GOLDEN} from '../components/three/kit/City3D';
import {HERO} from '../components/three/kit/Characters3D';
import {Actor, walkPath, fallDown, tumble} from '../components/three/kit/Motion3D';
export const MotionTest: React.FC = () => {
	const f = useCurrentFrame();
	const w = walkPath([[-4, 0, 16], [0, 0, 16], [0, 0, 19]], f, 0, {speed: 1.6});
	const r = walkPath([[-6, 0, 13.5], [6, 0, 13.5]], f, 0, {run: true, speed: 4});
	const d = fallDown([2.5, 0, 17], 1.2, f, 6, {getUp: 30});
	const t = tumble([-2, 0, 18.5], [2.5, 6.5, 0], f, 4, {getUp: 25});
	return (
		<AbsoluteFill>
			<Stage3D width={1080} height={1920} camera={{position: [0, 3.2, 27], target: [0, 1.4, 16.5], fov: 45}} {...CITY_GOLDEN}>
				<City frame={f} golden />
				<Actor {...HERO} m={w} expression="happy" />
				<Actor {...HERO} m={r} expression="worried" outfit="worker" />
				<Actor {...HERO} m={d} expression="shocked" />
				<Actor {...HERO} m={t} expression="shocked" />
			</Stage3D>
		</AbsoluteFill>
	);
};
