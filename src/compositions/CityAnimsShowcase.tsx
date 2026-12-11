/**
 * LOOK OVERHAUL step 9 showcase: the thirty whole-city animations (docs/LOOK_OVERHAUL.md section 7), one card each,
 * 4-6 s per card, on the 7×7-block city from kit/CityFX3D.tsx. Kit: kit/CityAnims3D.tsx (`CITY_ANIMS`, `<CityAnim>`).
 * Stills on the PC (one frame two-thirds into every card):
 *   node tools/stills.cjs CityAnimsShowcase out/cityanims 0.4 79 199 319 439 559 679 799 919 1039 1159 1279 1399 1539 1669 1789 1909 2029 2149 2269 2389 2529 2659 2799 2949 3099 3229 3349 3469 3602 3769
 * The frame list is in the docs (step 9) and in `CITY_ANIM_STILLS` below.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {CITY_ANIMS, CityAnim, cityAnimCam, cityAnimLight} from '../components/three/kit/CityAnims3D';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const STARTS = CITY_ANIMS.reduce<number[]>((acc, c, i) => [...acc, i === 0 ? 0 : acc[i - 1]! + CITY_ANIMS[i - 1]!.len], []);
export const CITY_ANIMS_SHOWCASE_FRAMES = STARTS[STARTS.length - 1]! + CITY_ANIMS[CITY_ANIMS.length - 1]!.len;
/** One still per card, two-thirds of the way in. */
export const CITY_ANIM_STILLS = CITY_ANIMS.map((c, i) => STARTS[i]! + Math.round(c.len * 0.66));

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	let i = 0;
	while (i < CITY_ANIMS.length - 1 && frame >= STARTS[i + 1]!) i++;
	const spec = CITY_ANIMS[i]!;
	const start = STARTS[i]!;
	const cam = cityAnimCam(spec.id, frame, start);
	const light = cityAnimLight(spec.id, frame, start);
	const zoom = spec.id === 30;
	// one grade per card, so nothing switches mid-shot (day-to-night changes through its sky, sun and hemisphere light)
	const grade = spec.id === 28 ? 'golden' : light.night ? 'cityNight' : 'midday';
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Stage3D
				width={1080}
				height={1920}
				camera={{position: cam.p, target: cam.t, fov: cam.fov}}
				look="day"
				sky={light.sky}
				ground="#8A8C90"
				grade={grade}
				lighting="shot"
				floor={0}
				haze={zoom ? 0 : light.night ? 0.25 : 0.3}
				fogNear={zoom ? 1e7 : 14}
				fogFar={zoom ? 2e7 : 600}
				far={zoom ? 2e6 : 1500}
				sun={light.sun}
				hemi={light.hemi}
			>
				<CityAnim id={spec.id} frame={frame} start={start} />
			</Stage3D>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 96, color: '#FFD400', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{spec.title}</div>
		</AbsoluteFill>
	);
};

export const CityAnimsShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
