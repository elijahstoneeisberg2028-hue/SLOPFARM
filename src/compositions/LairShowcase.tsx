/**
 * LOOK OVERHAUL step 8 showcase: THE GOAT VAULT, Chewbert's lair (docs/LOOK_OVERHAUL.md 5.7).
 * 13 cards, 4 s each (the arrival dive 6 s): the mountain at night, the petting-zoo entrance with the trough lifting,
 * the arrival dive (40), the Grand Hall with torches lighting one by one (46), the throne turn (41), the scoreboard
 * tick with money confetti and cheering henchgoats (42, 43), money arriving down the chute (44), the Deal Room trap
 * door (45), the Control Room alarm and lever, the Money Factory, the vault door unlocking, the coin-pool dive, and
 * the Goat Rocket launch in the Hangar. Kit: kit/Lair3D.tsx and kit/LairZones3D.tsx.
 * Stills on the PC: node tools/stills.cjs LairShowcase out/lair 0.4 60 200 280 330 390 480 600 720 830 990 1100 1200 1320 1450 1600
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {GoatVault, LAIR_CAMS, LAIR_SKY, ArrivalDive, diveCam, type GoatVaultProps} from '../components/three/kit/LairZones3D';
import {HALL} from '../components/three/kit/Lair3D';
import type {Cam} from '../components/three/kit/CameraFX';
import {ease, type Vec3} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

type Card = {label: string; len: number; spot?: keyof typeof LAIR_CAMS; cam?: [Cam, Cam]; dive?: boolean; props?: (start: number) => Omit<GoatVaultProps, 'frame' | 'zone'>};
const scoreCam: [Cam, Cam] = [
	{p: [0, 14, 24], t: [0, 19, HALL.throneZ + 6], fov: 50},
	{p: [0, 13, 20], t: [0, 18, HALL.throneZ + 6], fov: 50},
];
const CARDS: Card[] = [
	{label: 'THE MOUNTAIN', len: 120, spot: 'outside'},
	{label: 'FREE HUGS', len: 120, spot: 'entrance', props: (s) => ({liftAt: s + 40})},
	{label: 'THE DIVE', len: 180, dive: true},
	{label: 'GRAND HALL', len: 120, spot: 'throneWide', props: (s) => ({lightsAt: s + 10})},
	{label: 'THE THRONE', len: 120, spot: 'throneClose', props: (s) => ({turnAt: s + 20})},
	{label: 'GOAT +1', len: 120, cam: scoreCam, props: (s) => ({goat: 8, tickAt: s + 30, cheerAt: s + 40})},
	{label: 'MONEY IN', len: 120, spot: 'throneWide', props: (s) => ({moneyAt: s + 20})},
	{label: 'DEAL ROOM', len: 120, spot: 'dealDesk', props: (s) => ({unroll: 0.8, trapAt: s + 60})},
	{label: 'CONTROL ROOM', len: 120, spot: 'controlWall', props: (s) => ({pull: 1, alarmAt: s + 20, cheerAt: s + 30})},
	{label: 'MONEY FACTORY', len: 120, spot: 'factory'},
	{label: 'THE VAULT', len: 120, spot: 'vaultDoor', props: (s) => ({unlockAt: s + 5})},
	{label: 'COIN POOL', len: 120, cam: [{p: [7, 5, 18], t: [0, 2, 6], fov: 45}, {p: [6, 4.6, 16], t: [0, 1.8, 6], fov: 45}], props: (s) => ({diveAt: s + 30})},
	{label: 'TO THE MOON', len: 150, spot: 'hangar', props: (s) => ({launchAt: s + 20, spin: 1})},
];
const STARTS = CARDS.reduce<number[]>((acc, c, i) => [...acc, i === 0 ? 0 : acc[i - 1]! + CARDS[i - 1]!.len], []);
export const LAIR_SHOWCASE_FRAMES = STARTS[STARTS.length - 1]! + CARDS[CARDS.length - 1]!.len;

const lerp = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;
const camAt = (a: Cam, b: Cam, t: number): Cam => ({p: lerp(a.p, b.p, t), t: lerp(a.t, b.t, t), fov: a.fov + (b.fov - a.fov) * t});

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	let i = 0;
	while (i < CARDS.length - 1 && frame >= STARTS[i + 1]!) i++;
	const c = CARDS[i]!;
	const start = STARTS[i]!;
	const t = ease.inOut((frame - start) / c.len);
	let scene: React.ReactNode;
	if (c.dive) {
		const u = (frame - start) / c.len;
		const cam = diveCam(u);
		scene = (
			<Stage3D width={1080} height={1920} camera={{position: cam.p, target: cam.t, fov: cam.fov}} look="day" sky={u < 0.4 ? '#1A2244' : '#1A1210'} ground="#2A3A24" grade={u < 0.4 ? 'cityNight' : 'lair'} lighting="shot" haze={0.15} far={1200}>
				<ArrivalDive frame={frame} u={u} doorAt={start + 20} />
			</Stage3D>
		);
	} else {
		const spot = c.spot ? LAIR_CAMS[c.spot]! : undefined;
		const [a, b] = c.cam ?? [spot!.a, spot!.b];
		const zone = spot?.zone ?? (c.label === 'COIN POOL' ? 'vault' : 'hall');
		const cam = camAt(a, b, t);
		const outside = zone === 'outside' || zone === 'entrance';
		scene = (
			<Stage3D width={1080} height={1920} camera={{position: cam.p, target: cam.t, fov: cam.fov}} look="day" sky={LAIR_SKY[zone]} ground={zone === 'entrance' ? '#6E8A4E' : '#2A3A24'} grade={zone === 'outside' ? 'cityNight' : zone === 'entrance' ? 'midday' : 'lair'} lighting="shot" haze={outside ? 0.2 : 0.12} far={outside ? 1200 : 300}>
				<GoatVault zone={zone} frame={frame} {...(c.props ? c.props(start) : {})} />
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

export const LairShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
