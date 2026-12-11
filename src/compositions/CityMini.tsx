/**
 * City mini-episode (15 s): the scene template built only from the new kit, with sounds and the freeze label.
 *   npx remotion render src/index.ts CityMini out/city-mini.mp4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {CityMini3D, CITY_MINI_HITS, FREEZE} from '../components/three/scenes/CityMini3D';
import {FreezeLabel} from '../components/three/kit/Overlays';
import {HitSounds, AmbienceBed} from '../components/three/kit/SoundMap';

export {CITY_MINI_FRAMES} from '../components/three/scenes/CityMini3D';

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<CityMini3D frame={frame} />
			<FreezeLabel frame={frame} at={FREEZE.at} dur={FREEZE.dur} text={FREEZE.text} sub="(Chewbert says thanks)" />
			<AmbienceBed volume={0.14} />
			<HitSounds hits={CITY_MINI_HITS} />
		</AbsoluteFill>
	);
};

export const CityMini: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
