import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {City, Traffic, CITY_GOLDEN, type Cam} from '../components/three/kit/City3D';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {opener, toStage} from '../components/three/kit/CameraFX';
import type {Vec3} from '../components/three/kit/materials';
const YOU: Vec3 = [-3, 0, 16.4];
export const UpgradeTest: React.FC = () => {
	const f = useCurrentFrame();
	let c: Cam;
	let avoid = true;
	if (f < 10) c = {p: [0, 120, 240], t: [0, 0, -140], fov: 50};
	else if (f < 20) c = {p: [4, 1.8, 24], t: [-6, 1.0, 12], fov: 50};
	else if (f < 30) { c = {p: [3, 1.8, 24], t: [-3, 1.1, 16.4], fov: 50}; avoid = f >= 25; }
	else c = opener(f < 45 ? 'swoop' : 'push', YOU, f < 45 ? f - 30 : f - 45, {yaw: 0.9, dist: 2.6, dur: 14});
	return (
		<AbsoluteFill>
			<Stage3D width={1080} height={1920} camera={toStage(c)} {...CITY_GOLDEN} avoid={avoid}>
				<City frame={f} golden />
				<Traffic dist={f * 0.9} />
				{f >= 20 && f < 30 ? <mesh position={[0, 1.5, 20.2]} rotation={[0, 0.64, 0]}><boxGeometry args={[4, 3, 0.3]} /><meshStandardMaterial color="#B5483F" /></mesh> : null}
				<Character {...HERO} position={YOU} facing={0.5} pose={POSES.cheer} expression="happy" />
			</Stage3D>
		</AbsoluteFill>
	);
};
