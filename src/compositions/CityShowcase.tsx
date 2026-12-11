/**
 * City upgrade showcase video: every new piece (physics, motion, city, camera, comedy, sound) in labelled sections.
 *   npx remotion render src/index.ts CityShowcase out/city-showcase.mp4
 *   one section only, e.g. section 7:  --frames=<start>-<end> (starts printed by: npx remotion compositions)
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {CityShowcase3D, ShowcaseOverlay, sectionAt, SECTIONS, SHOWCASE_HITS} from '../components/three/scenes/CityShowcase3D';
import {HitSounds, AmbienceBed} from '../components/three/kit/SoundMap';

export {SHOWCASE_FRAMES} from '../components/three/scenes/CityShowcase3D';

const outline = (w: number) => ({WebkitTextStroke: `${w}px #111`, paintOrder: 'stroke fill' as const});

const TitleCard: React.FC<{frame: number}> = ({frame}) => {
	const {i, s, f} = sectionAt(frame);
	const k = Math.min(1, f / 6) * (f > 70 ? Math.max(0, 1 - (f - 70) / 10) : 1);
	if (k <= 0) return null;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: k, transform: `translateY(${(1 - k) * -30}px)`}}>
			<div style={{background: '#F5C518', border: '6px solid #111', borderRadius: 16, padding: '10px 26px', boxShadow: '0 10px 0 #111', fontFamily: font.sans, fontWeight: 900, fontSize: 58, color: '#111', textAlign: 'center', maxWidth: 960}}>
				{i + 1}. {s.title}
			</div>
			<div style={{marginTop: 14, fontFamily: font.sans, fontWeight: 900, fontSize: 34, color: '#FFFFFF', ...outline(7)}}>UPGRADE LIST #{s.items}</div>
		</div>
	);
};

const Progress: React.FC<{frame: number}> = ({frame}) => {
	const {i} = sectionAt(frame);
	return (
		<div style={{position: 'absolute', left: 60, right: 60, bottom: 110, display: 'flex', gap: 8}}>
			{SECTIONS.map((_, k) => (
				<div key={k} style={{flex: 1, height: 12, borderRadius: 6, background: k < i ? '#F5C518' : k === i ? '#FFFFFF' : 'rgba(255,255,255,0.3)', border: '3px solid #111'}} />
			))}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<CityShowcase3D frame={frame} />
			<ShowcaseOverlay frame={frame} />
			<TitleCard frame={frame} />
			<Progress frame={frame} />
			<AmbienceBed volume={0.12} />
			<HitSounds hits={SHOWCASE_HITS} />
		</AbsoluteFill>
	);
};

export const CityShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
