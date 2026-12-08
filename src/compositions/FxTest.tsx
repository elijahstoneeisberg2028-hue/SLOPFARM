import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {City, Traffic, CITY_STAGE, CITY_NIGHT} from '../components/three/kit/City3D';
import {Character, HERO, POSES, react} from '../components/three/kit/Characters3D';
import {Chewbert} from '../components/three/kit/Vending3D';
import {POLISH} from '../components/three/kit/Style3D';
import {cameraBlur, handheld, snapZoom, whip, dollyZoom, toStage, type Cam} from '../components/three/kit/CameraFX';

const A: Cam = {p: [0, 1.7, 22.5], t: [0, 1.3, 17], fov: 46};
const B: Cam = {p: [6, 2.2, 23], t: [-20, 20, -100], fov: 55};
/* 0-19 calm handheld; 20-29 snap zoom at 22; 30-44 whip to skyline at 36; 45-59 dolly zoom; 60+ night */
const camAt = (f: number): Cam => {
	if (f < 20) return handheld(A, f, 0.8);
	if (f < 30) return snapZoom(A, f, 22, 0.5, 4);
	if (f < 45) return whip(A, B, f, 36, 6);
	if (f < 60) return dollyZoom(A, (f - 45) / 12, 0.4);
	return {p: [0, 40, 120], t: [0, 30, -100], fov: 50};
};
export const FxTest: React.FC = () => {
	const f = useCurrentFrame();
	const night = f >= 60;
	const c = camAt(f);
	return (
		<AbsoluteFill>
			<Stage3D width={1080} height={1920} camera={toStage(c)} {...(night ? CITY_NIGHT : CITY_STAGE)} polish={{...POLISH, bloom: night ? 0.6 : POLISH.bloom, motion: cameraBlur(camAt, f)}} blur={f < 20 ? 0.6 : 0}>
				<City frame={f} night={night} />
				<Traffic dist={f * 0.9} />
				<Character {...HERO} position={[-0.6, 0, 17]} facing={0.3} pose={f >= 20 ? POSES.shocked : POSES.stand} expression={f >= 20 ? 'shocked' : 'happy'} talk={f < 20 ? 0.5 + 0.5 * Math.sin(f) : 0} squash={react(f, 22)} />
				<group position={[0.9, 0, 17]} rotation={[0, -0.4, 0]}><Chewbert frame={f + 36} chewing face="smug" /></group>
			</Stage3D>
		</AbsoluteFill>
	);
};
