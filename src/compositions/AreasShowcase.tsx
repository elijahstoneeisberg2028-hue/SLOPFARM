/**
 * LOOK OVERHAUL step 6 showcase: city areas and presets (docs/LOOK_OVERHAUL.md section 6E-6F, kit/Areas3D.tsx).
 * 10 cards, 3 s each, every one a single <CityBlock area=... time=... /> line with its AREA_CAMS camera:
 * downtown, old town by day, old town at night, suburb, park, waterfront at golden hour, industrial, highway,
 * landmarks, airport.
 * Stills on the PC: node tools/stills.cjs AreasShowcase out/areas 0.4 45 135 225 315 405 495 585 675 765 855
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {AREA_CAMS, areaGrade, CityBlock, type AreaName} from '../components/three/kit/Areas3D';
import type {CityTime} from '../components/three/kit/Streets3D';
import type {Cam} from '../components/three/kit/CameraFX';
import {ease, type Vec3} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 90;
const FOG: Record<CityTime, string> = {morning: '#E9CFC4', midday: '#BFDDF2', golden: '#F2D2B0', night: '#1A2244'};
const CARDS: Array<{label: string; area: AreaName; time: CityTime; cam?: Cam}> = [
	{label: 'DOWNTOWN', area: 'downtown', time: 'midday'},
	{label: 'OLD TOWN', area: 'oldtown', time: 'midday', cam: {p: [-18, 1.8, 0.6], t: [10, 5, -1], fov: 55}},
	{label: 'OLD TOWN NIGHT', area: 'oldtown', time: 'night', cam: {p: [-18, 1.8, 0.6], t: [10, 5, -1], fov: 55}},
	{label: 'SUBURB', area: 'suburb', time: 'midday'},
	{label: 'THE PARK', area: 'park', time: 'midday'},
	{label: 'WATERFRONT', area: 'waterfront', time: 'golden'},
	{label: 'INDUSTRIAL', area: 'industrial', time: 'midday'},
	{label: 'HIGHWAY', area: 'highway', time: 'golden'},
	{label: 'CITY HALL', area: 'landmarks', time: 'midday'},
	{label: 'AIRPORT', area: 'airport', time: 'midday'},
];
export const AREAS_SHOWCASE_FRAMES = PER * CARDS.length;

const lerp = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	const c = CARDS[i]!;
	const cam0 = c.cam ?? AREA_CAMS[c.area];
	const t = ease.inOut(f / PER);
	const p = lerp(cam0.p, cam0.t, 0.07 * t);
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Stage3D width={1080} height={1920} camera={{position: p, target: cam0.t, fov: cam0.fov}} look="day" sky={FOG[c.time]} ground="#9C9890" grade={areaGrade(c.area, c.time)} lighting="shot" haze={c.time === 'night' ? 0.25 : 0.35} far={900}>
				<CityBlock area={c.area} time={c.time} frame={frame} cam={p} />
			</Stage3D>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 104, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{c.label}</div>
		</AbsoluteFill>
	);
};

export const AreasShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
