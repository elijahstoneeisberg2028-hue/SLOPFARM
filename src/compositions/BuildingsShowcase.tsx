/**
 * LOOK OVERHAUL step 7 showcase: new buildings (docs/LOOK_OVERHAUL.md 5.1-5.6 and 6B item 37).
 * 19 cards, 3 s each. First the six walk-in interiors (kit/Interiors3D.tsx) with the hero at each one's spot:
 * hospital, casino, fast food, gym, airport terminal, news studio. Then the 13 exterior building types
 * (kit/Exteriors3D.tsx): blue and green glass towers, the landmark tower, office block, walk-ups, hospital,
 * police station, fire station, school, church, parking garage, drive-through, gas station (the last three at night).
 * Stills on the PC: node tools/stills.cjs BuildingsShowcase out/buildings 0.4 45 135 225 315 405 495 585 675 765 855 945 1035 1125 1215 1305 1395 1485 1575 1665
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO} from '../components/three/kit/Characters3D';
import {Interior, INTERIORS, type InteriorKind} from '../components/three/kit/Interiors3D';
import {Exterior, EXTERIOR_CAMS, type ExteriorKind} from '../components/three/kit/Exteriors3D';
import {CitySky, Sidewalk, Road, type CityTime, cityGrade} from '../components/three/kit/Streets3D';
import type {GradeName} from '../components/three/kit/Look3D';
import {ease, type Vec3} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 90;
type Card = {label: string} & ({inside: InteriorKind; grade: GradeName} | {outside: ExteriorKind; time: CityTime});
const CARDS: Card[] = [
	{label: 'HOSPITAL', inside: 'hospital', grade: 'office'},
	{label: 'CASINO', inside: 'casino', grade: 'club'},
	{label: 'FAST FOOD', inside: 'fastfood', grade: 'home'},
	{label: 'GYM', inside: 'gym', grade: 'office'},
	{label: 'AIRPORT', inside: 'terminal', grade: 'midday'},
	{label: 'NEWSROOM', inside: 'news', grade: 'tv'},
	{label: 'BLUE TOWER', outside: 'glassBlue', time: 'midday'},
	{label: 'GREEN TOWER', outside: 'glassGreen', time: 'golden'},
	{label: 'LANDMARK', outside: 'landmark', time: 'night'},
	{label: 'OFFICE', outside: 'office', time: 'midday'},
	{label: 'WALK-UPS', outside: 'walkups', time: 'morning'},
	{label: 'HOSPITAL', outside: 'hospital', time: 'midday'},
	{label: 'POLICE', outside: 'police', time: 'midday'},
	{label: 'FIRE STATION', outside: 'fire', time: 'golden'},
	{label: 'SCHOOL', outside: 'school', time: 'morning'},
	{label: 'CHURCH', outside: 'church', time: 'golden'},
	{label: 'PARKING', outside: 'garage', time: 'night'},
	{label: 'DRIVE THRU', outside: 'drivethru', time: 'night'},
	{label: 'GAS STATION', outside: 'gas', time: 'night'},
];
export const BUILDINGS_SHOWCASE_FRAMES = PER * CARDS.length;

const lerp = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;
const FOG: Record<CityTime, string> = {morning: '#E9CFC4', midday: '#BFDDF2', golden: '#F2D2B0', night: '#1A2244'};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	const c = CARDS[i]!;
	const t = ease.inOut(f / PER);
	let scene: React.ReactNode;
	if ('inside' in c) {
		const spec = INTERIORS[c.inside];
		const [a, b] = spec.wide;
		const p = lerp(a.p, b.p, t);
		scene = (
			<Stage3D width={1080} height={1920} camera={{position: p, target: a.t, fov: a.fov}} look="day" sky={spec.sky} ground="#6E6A64" grade={c.grade} lighting="shot" haze={0.12} far={200}>
				<Interior kind={c.inside} frame={frame} />
				<Character {...HERO} position={spec.spot} facing={spec.facing} expression="smug" blink={frame % 100 < 3} />
			</Stage3D>
		);
	} else {
		const cam = EXTERIOR_CAMS[c.outside];
		const p: Vec3 = [cam.p[0] - 6 * t, cam.p[1], cam.p[2] - 2 * t];
		const night = c.time === 'night';
		scene = (
			<Stage3D width={1080} height={1920} camera={{position: p, target: cam.t, fov: cam.fov}} look="day" sky={FOG[c.time]} ground="#9C9890" grade={cityGrade(c.time)} lighting="shot" haze={night ? 0.25 : 0.3} far={900}>
				<CitySky time={c.time} />
				<Exterior kind={c.outside} frame={frame} night={night} />
				<Sidewalk p={[0, 0, 24]} len={200} w={4} />
				<group position={[0, 0, 32]}>
					<Road len={200} />
				</group>
			</Stage3D>
		);
	}
	return (
		<AbsoluteFill style={{background: '#111'}}>
			{scene}
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 104, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{c.label}</div>
		</AbsoluteFill>
	);
};

export const BuildingsShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
