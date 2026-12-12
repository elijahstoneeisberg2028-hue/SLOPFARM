/**
 * LOOK OVERHAUL step 1 showcase: colour, light and haze (kit/Look3D.tsx + Stage3D `grade` / `lighting="shot"` / `haze`).
 * 2.5 s per card: the hero in a room under each grade with one key light, coloured practical light, contact shadows,
 * glowing screens, then a city card with the gradient sky, sun, glints, haze and dust in a light beam.
 * Stills (on the PC): node tools/stills.cjs LookShowcase out/look 0.4 40 115 190 265 340 415 490
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {RoomSet, ROOMS, type RoomKind, type Mood} from '../components/three/kit/Rooms3D';
import {
	ClubLights,
	DustMotes,
	FeetShadows,
	GlowPanel,
	GradientSky,
	LampGlow,
	LedWall,
	LightBeam,
	SKY,
	SunDisc,
	SunGlint,
	TvGlow,
	screenPicture,
	type GradeName,
} from '../components/three/kit/Look3D';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 75;
type Card = {room: RoomKind; mood: Mood; grade: GradeName; label: string; extra: 'tv' | 'lamp' | 'club' | 'screens' | 'none'};
const CARDS: Card[] = [
	{room: 'bedroom', mood: 'evening', grade: 'home', label: 'HOME', extra: 'lamp'},
	{room: 'office', mood: 'day', grade: 'office', label: 'OFFICE', extra: 'screens'},
	{room: 'living', mood: 'night', grade: 'tv', label: 'TV GLOW', extra: 'tv'},
	{room: 'living', mood: 'night', grade: 'club', label: 'CLUB', extra: 'club'},
	{room: 'kitchen', mood: 'day', grade: 'flashback', label: 'FLASHBACK', extra: 'none'},
	{room: 'street', mood: 'night', grade: 'night', label: 'NEON NIGHT', extra: 'screens'},
];
export const LOOK_SHOWCASE_FRAMES = PER * (CARDS.length + 1);

const RoomCard: React.FC<{c: Card; f: number; frame: number}> = ({c, f, frame}) => {
	const R = ROOMS[c.room];
	const [a] = R.close;
	const drift = f / PER;
	const tgt = a.target;
	const pos: [number, number, number] = [a.position[0] + drift * 0.15, a.position[1], a.position[2]];
	const sp = R.spot;
	return (
		<Stage3D width={1080} height={1920} camera={{position: pos, target: tgt, fov: a.fov}} look="day" lowPoly floor={0} grade={c.grade} lighting="shot" keySide={c.grade === 'office' ? 'right' : 'left'} lightTarget={[sp[0], 1.2, sp[2]]} blur={0.8}>
			<RoomSet kind={c.room} mood={c.mood} frame={frame} />
			<Character {...HERO} position={sp} facing={R.facing} pose={POSES.stand} expression={c.extra === 'tv' ? 'deadpan' : 'neutral'} blink={f % 60 < 3} />
			<FeetShadows position={sp} facing={R.facing} />
			{c.extra === 'lamp' ? <LampGlow position={[sp[0] - 1.2, 1.6, sp[2] + 0.4]} /> : null}
			{c.extra === 'tv' ? <TvGlow position={[sp[0], 1.5, sp[2] + 1.1]} frame={frame} /> : null}
			{c.extra === 'club' ? <ClubLights frame={frame} center={[sp[0], 0, sp[2]]} /> : null}
			{c.extra === 'screens' ? (
				<>
					<GlowPanel position={[sp[0] + 1.3, 1.5, sp[2] - 1]} rotation={[0, -0.5, 0]} size={[1.2, 0.75]} picture={screenPicture('chart')} color="#5AA0FF" frame={frame} />
					<LedWall position={[sp[0] - 1.8, 2.1, sp[2] - 2]} rotation={[0, 0.5, 0]} cols={8} rows={5} tile={0.25} frame={frame} spill={4} />
				</>
			) : null}
		</Stage3D>
	);
};

const CityCard: React.FC<{f: number; frame: number}> = ({f, frame}) => {
	const k = f / PER;
	return (
		<Stage3D width={1080} height={1920} camera={{position: [1.0 - k * 0.8, 1.35, 8.7], target: [0, 1.05, 4], fov: 42}} look="day" lowPoly floor={0} grade="midday" haze={0.5} far={4000} lighting="shot" keySide="left">
			<GradientSky {...SKY.midday} />
			<SunDisc />
			<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[400, 400]} />
				<meshStandardMaterial color="#B9B2A4" roughness={0.95} />
			</mesh>
			{Array.from({length: 18}, (_, i) => {
				const x = ((i % 6) - 2.5) * 9;
				const z = -Math.floor(i / 6) * 22 - 6;
				const h = 10 + ((i * 37) % 23);
				const glass = i % 3 === 0;
				return (
					<group key={i} position={[x, h / 2, z]}>
						<mesh castShadow receiveShadow>
							<boxGeometry args={[6, h, 6]} />
							<meshStandardMaterial color={glass ? '#5E8FB8' : ['#B5523B', '#E3D5B8', '#8FB8A3', '#D9A441', '#9B8FC2'][i % 5]} roughness={glass ? 0.15 : 0.85} metalness={glass ? 0.6 : 0} />
						</mesh>
						{glass ? <SunGlint position={[2.6, h * 0.3, 3.05]} size={2.4} k={0.5 + 0.5 * Math.sin(frame * 0.05 + i)} /> : null}
					</group>
				);
			})}
			<Character {...HERO} position={[0, 0, 4]} facing={0.2} pose={POSES.stand} />
			<FeetShadows position={[0, 0, 4]} facing={0.2} />
			<LightBeam position={[-3, 9, 2]} rotation={[0, 0, 0.35]} length={9} radius={1.8} />
			<DustMotes center={[-1.5, 3, 2]} size={[3, 5, 3]} frame={frame} count={120} />
		</Stage3D>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length, Math.floor(frame / PER));
	const f = frame - i * PER;
	const label = i < CARDS.length ? CARDS[i]!.label : 'CITY MIDDAY';
	return (
		<AbsoluteFill style={{background: '#111'}}>
			{i < CARDS.length ? <RoomCard c={CARDS[i]!} f={f} frame={frame} /> : <CityCard f={f} frame={frame} />}
			<div style={{position: 'absolute', left: 0, right: 0, top: 1250, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 96, color: '#FFD400', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill'}}>{label}</div>
		</AbsoluteFill>
	);
};

export const LookShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
