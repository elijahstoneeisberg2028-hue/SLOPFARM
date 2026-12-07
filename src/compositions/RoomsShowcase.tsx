/**
 * Showcase of the reusable sets in kit/Rooms3D.tsx (bedroom, kitchen, living room, office, shop, street) in the
 * chunky low-poly look, with the hero standing in each. 3 s per set: a wide push-in, then a close-up.
 * Render: npx remotion render src/index.ts RoomsShowcase out.mp4 --gl=angle --concurrency=4
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {RoomSet, ROOMS, roomStage, type Mood, type RoomKind} from '../components/three/kit/Rooms3D';
import {ease} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 90;
const LIST: Array<[RoomKind, Mood, string]> = [
	['bedroom', 'evening', 'BEDROOM'],
	['kitchen', 'day', 'KITCHEN'],
	['living', 'evening', 'LIVING ROOM'],
	['office', 'day', 'OFFICE'],
	['shop', 'day', 'SHOP'],
	['street', 'day', 'STREET'],
];
export const ROOMS_SHOWCASE_FRAMES = PER * LIST.length;

const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t) as [number, number, number];

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(LIST.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	const [kind, mood, label] = LIST[i]!;
	const R = ROOMS[kind];
	const close = f >= 50;
	// close-ups: pull the camera back a little from the preset so the hero is framed waist-up
	const [a, b] = close ? R.close : R.wide;
	const t = ease.inOut(close ? (f - 50) / 40 : f / 50);
	const tgt = lerp(a.target, b.target, t);
	const pos0 = lerp(a.position, b.position, t);
	const pos = close ? (pos0.map((v, k) => tgt[k]! + (v - tgt[k]!) * 1.35) as [number, number, number]) : pos0;
	const cam = {position: pos, target: tgt, fov: a.fov};
	const pose = close ? POSES.shocked : POSES.stand;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<AbsoluteFill style={{filter: 'saturate(1.25) contrast(1.06)'}}>
				<Stage3D width={1080} height={1920} camera={cam} {...roomStage(kind, mood)} blur={close ? 1 : 0}>
					<RoomSet kind={kind} mood={mood} frame={frame} />
					<Character {...HERO} position={R.spot} facing={R.facing} pose={pose} expression={close ? 'shocked' : 'neutral'} blink={f % 70 < 3} />
				</Stage3D>
			</AbsoluteFill>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 110, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{label}</div>
		</AbsoluteFill>
	);
};

export const RoomsShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
