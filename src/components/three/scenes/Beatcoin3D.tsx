/**
 * FICTIONAL 3D comedy: Money Mistakes "1 Bitcoin Every Heartbeat (2010)." Made-up characters, no brands.
 * A glowing heart on your chest pops a gold coin out on every beat. Living room (hook, price, rent, twist, loop),
 * 2010 kitchen (pizza, today), sunny street (jog, supply). Chewbert is the landlord, the pizza seller and, at the
 * end, the goat sitting on every coin. Last PRE frames map back to frame 0 so the Short loops.
 * Keyed to samples/beatcoin/timeline.json (the build step writes it; the committed copy is a placeholder).
 */
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, type Expression, type Pose} from '../kit/Characters3D';
import {RoomSet, ROOMS, roomStage, type RoomKind} from '../kit/Rooms3D';
import {PizzaBox} from '../kit/Card3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {CoinPile} from '../kit/Money3D';
import {fly} from '../kit/Physics3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {walkPath} from '../kit/Motion3D';
import {POLISH} from '../kit/Style3D';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'price', 'pizza', 'rent', 'jog', 'supply', 'today', 'twist', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

/** Heartbeat period in frames: resting, then jogging. Beat 0 lands on frame 0 so the hook opens on a coin. */
export const BEAT_REST = 24;
export const BEAT_JOG = 11;
export const beatPeriod = (shot: Shot) => (shot === 'jog' || shot === 'supply' ? BEAT_JOG : BEAT_REST);
/** Frames since the last beat (0 on the beat). */
export const sinceBeat = (frame: number, period: number) => ((frame % period) + period) % period;

const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const roomCam = (kind: RoomKind, which: 'wide' | 'close', k: number): Cam => {
	const [a, b] = ROOMS[kind][which];
	return mixCam(cam(a.position, a.target, a.fov ?? 46), cam(b.position, b.target, b.fov ?? 46), sm(k));
};

/* ───────────── props ───────────── */
const heartMat = new THREE.MeshStandardMaterial({color: '#FF2E4D', emissive: '#FF1744', emissiveIntensity: 1.6, roughness: 0.35});
const coinMat = new THREE.MeshStandardMaterial({color: '#FFC93C', emissive: '#FF9F00', emissiveIntensity: 1.8, metalness: 0.6, roughness: 0.25});
const haloMat = new THREE.MeshBasicMaterial({color: '#FFB300', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false});

/** A cartoon heart: two lobes and a point. `pump` 0..1 swells it on the beat. */
const Heart: React.FC<{pump: number; scale?: number}> = ({pump, scale = 1}) => {
	const s = scale * (1 + 0.35 * pump);
	return (
		<group scale={s}>
			<mesh material={heartMat} position={[-0.05, 0.03, 0]}><sphereGeometry args={[0.065, 16, 12]} /></mesh>
			<mesh material={heartMat} position={[0.05, 0.03, 0]}><sphereGeometry args={[0.065, 16, 12]} /></mesh>
			<mesh material={heartMat} position={[0, -0.05, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.105, 0.14, 16]} /></mesh>
			<pointLight intensity={0.6 + 2.4 * pump} distance={2.2} color="#FF4D6A" />
		</group>
	);
};

/** A glowing gold coin with a B on both faces. */
export const BtcCoin: React.FC<{spin?: number; scale?: number; glow?: boolean}> = ({spin = 0, scale = 1, glow = true}) => (
	<group scale={scale} rotation={[0, spin, 0]}>
		<mesh material={coinMat} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.022, 24]} /></mesh>
		<Sign p={[0, 0, 0.012]} w={0.12} h={0.12} text="B" lit opts={{fg: '#7A3E00', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
		<Sign p={[0, 0, -0.012]} r={[0, Math.PI, 0]} w={0.12} h={0.12} text="B" lit opts={{fg: '#7A3E00', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
		{glow ? <mesh material={haloMat} scale={0.16}><sphereGeometry args={[1, 14, 10]} /></mesh> : null}
	</group>
);

/** Coins popped out of the heart on each beat since `from`; the last `keep` beats are drawn, flying then landing. */
const PoppedCoins: React.FC<{frame: number; from: number; period: number; heart: Vec3; facing: number; ground: number; keep?: number}> = ({frame, from, period, heart, facing, ground, keep = 10}) => {
	if (frame < from) return null;
	const nBeats = Math.floor((frame - from) / period);
	const items: React.ReactNode[] = [];
	for (let i = Math.max(0, nBeats - keep + 1); i <= nBeats; i++) {
		const at = from + i * period;
		const side = Math.sin(i * 2.7) * 0.9;
		const fx = Math.sin(facing);
		const fz = Math.cos(facing);
		const v0: Vec3 = [fx * 1.3 + fz * side, 3.2 + 0.4 * Math.cos(i * 1.9), fz * 1.3 - fx * side];
		const s = fly(heart, v0, frame, at, {ground, bounce: 0.35, friction: 0.7, radius: 0.02, spin: [6, 9, 3]});
		items.push(
			<group key={i} position={s.p} rotation={s.landed ? [Math.PI / 2, 0, i] : s.r}>
				<BtcCoin scale={1.1} glow={!s.landed} />
			</group>,
		);
	}
	return <>{items}</>;
};

/** A stack of pizza boxes, 7 cm apart. */
const PizzaBoxStack: React.FC<{count: number}> = ({count}) => (
	<>
		{Array.from({length: count}, (_, i) => (
			<group key={i} position={[0.01 * Math.sin(i * 2.1), i * 0.07, 0.01 * Math.cos(i * 1.7)]} rotation={[0, 0.08 * Math.sin(i * 3.3), 0]}><PizzaBox s={1} /></group>
		))}
	</>
);

const Label: React.FC<{p: Vec3; r?: Vec3; w: number; h: number; text: string; fg?: string; bg?: string; pop?: number}> = ({p, r, w, h, text, fg = '#111111', bg = '#FFD400', pop = 1}) => (
	<group position={p} rotation={r} scale={Math.max(0.001, pop)}>
		<Sign w={w} h={h} text={text} lit opts={{fg, bg, face: 'sans', weight: 900}} res={160} />
	</group>
);

export const Beatcoin3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const fr = ending ? 0 : frame;
	const shot: Shot = ending ? 'hook' : shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : endStart;
	const k = Math.max(0, Math.min(1, (fr - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, n = 0) => cueOf(tl, s, w, n) + 2;
	const pop = (c: number) => (fr < c ? 0 : 1 - Math.exp(-(fr - c) / 3) * Math.cos((fr - c) * 0.6));
	const blink = fr % 80 < 3;
	const talk = Math.max(0, Math.sin(fr * 0.9)) * 0.6;
	const period = beatPeriod(shot);
	const sb = sinceBeat(fr, period);
	const pump = Math.exp(-sb / 3);

	const kind: RoomKind = shot === 'pizza' || shot === 'today' ? 'kitchen' : shot === 'jog' || shot === 'supply' ? 'street' : 'living';
	const mood = kind === 'street' ? 'day' : 'evening';
	const room = ROOMS[kind];
	const ground = kind === 'street' ? room.spot[1] : 0;

	let camera: Cam = roomCam(kind, 'close', k);
	let heroPos: Vec3 = room.spot;
	let heroFacing = room.facing;
	let pose: Pose = POSES.stand;
	let expr: Expression = 'happy';
	let showHero = true;
	let beating = true;
	let extra: React.ReactNode = null;

	/* where the goat stands in the living room: beside the hero, a step towards camera */
	const goatSpot: Vec3 = [room.spot[0] - 1.1, 0, room.spot[2] + 0.6];

	if (shot === 'hook') {
		expr = 'shocked';
		pose = POSES.cheer;
		camera = snapZoom(roomCam('living', 'close', 0), fr, 0, 0.8, 6);
	} else if (shot === 'price') {
		expr = fr >= at('price', 'Nobody') ? 'neutral' : 'happy';
		pose = fr >= at('price', 'Nobody') ? POSES.worried : POSES.holdMoney;
		camera = roomCam('living', 'wide', k);
		extra = <Label p={[room.spot[0] + 0.9, 2.25, room.spot[2] - 0.4]} w={1.5} h={0.42} text="1 BTC = $0.08" pop={pop(at('price', 'eight'))} />;
	} else if (shot === 'pizza') {
		pose = fr >= at('pizza', 'hundred') ? POSES.give : POSES.point;
		camera = roomCam('kitchen', 'close', k);
		extra = (
			<>
				<group position={[room.spot[0] + 0.75, 0.92, room.spot[2] - 0.15]}><PizzaBoxStack count={1} /></group>
				<Label p={[room.spot[0] + 0.85, 1.85, room.spot[2] - 0.6]} w={1.3} h={0.4} text="PIZZA: 100 BTC" pop={pop(at('pizza', 'hundred'))} />
			</>
		);
	} else if (shot === 'rent') {
		const goatIn = sm((fr - at('rent', 'landlord') + 8) / 10);
		const thrilled = fr >= at('rent', 'thrilled');
		pose = thrilled ? POSES.give : POSES.stand;
		expr = thrilled ? 'worried' : 'happy';
		camera = mixCam(roomCam('living', 'wide', 0), roomCam('living', 'wide', 1), k);
		extra = (
			<>
				<group position={[lerp(goatSpot[0] - 3, goatSpot[0], goatIn), 0, goatSpot[2]]} rotation={[0, Math.PI / 2 - 0.3, 0]} scale={1.3}>
					<Chewbert frame={fr} chewing face={thrilled ? 'smug' : 'neutral'} walk={goatIn < 1 ? fr * 0.3 : 0} />
				</group>
				<Label p={[goatSpot[0], 2.3, goatSpot[2] - 0.3]} w={1.6} h={0.42} text="RENT: 10,000 BTC" pop={pop(at('rent', 'Ten'))} />
				{thrilled ? <Label p={[goatSpot[0] + 0.2, 1.75, goatSpot[2] + 0.2]} w={0.9} h={0.3} text="PAID" fg="#FFFFFF" bg="#2E7D32" pop={pop(at('rent', 'thrilled'))} /> : null}
			</>
		);
	} else if (shot === 'jog') {
		const z = room.spot[2];
		const m = walkPath([[-9, ground, z], [9, ground, z]], fr, cues.jog, {run: true, speed: 4.2});
		heroPos = m.position;
		heroFacing = m.facing;
		pose = m.pose;
		expr = 'happy';
		camera = cam([heroPos[0] + 1.5, 1.9, z + 5.2], [heroPos[0] + 0.6, 1.2, z], lerp(50, 44, k));
	} else if (shot === 'supply') {
		const grow = sm((fr - cues.supply) / Math.max(6, at('supply', 'ever') - cues.supply));
		const pileH = 0.2 + 1.8 * grow;
		heroPos = [room.spot[0], ground + pileH * 0.92, room.spot[2]];
		pose = POSES.cheer;
		expr = 'happy';
		camera = cam([room.spot[0] + 1.2, 2.2 + pileH * 0.8, room.spot[2] + 6.5 + 2 * grow], [room.spot[0], 1.4 + pileH * 0.7, room.spot[2]], 50);
		camera = impact(camera, fr, at('supply', 'ever'), 0.7, 10);
		extra = (
			<>
				<group position={[room.spot[0], ground, room.spot[2]]}><CoinPile level={1} radius={0.6 + 2.2 * grow} height={pileH} count={360} coinRadius={0.06} seed={51} /></group>
				<Label p={[room.spot[0] - 1.6, 3.6 + pileH, room.spot[2] - 1.5]} w={2.6} h={0.5} text="ALL BITCOIN EVER: 21,000,000" fg="#FFFFFF" bg="#1C2238" pop={pop(cues.supply + 4)} />
				<Label p={[room.spot[0] + 1.4, 2.9 + pileH, room.spot[2] - 1.0]} w={1.8} h={0.5} text="YOURS: 21,000,001" pop={pop(at('supply', 'ever'))} />
			</>
		);
	} else if (shot === 'today') {
		const spent = fr >= at('today', 'spent');
		const all = fr >= at('today', 'All');
		beating = !spent;
		pose = all ? POSES.panic : spent ? POSES.shocked : POSES.stand;
		expr = spent ? 'shocked' : 'neutral';
		camera = roomCam('kitchen', spent ? 'close' : 'wide', k);
		camera = impact(camera, fr, at('today', 'All'), 0.9, 12);
		extra = (
			<>
				<Label p={[room.spot[0] + 0.9, 2.2, room.spot[2] - 0.95]} w={0.8} h={0.4} text="2026" fg="#B3122E" bg="#FFFFFF" pop={pop(cues.today)} />
				<Label p={[room.spot[0] + 0.9, 1.7, room.spot[2] - 0.7]} w={1.8} h={0.42} text="1 BTC = A FORTUNE" pop={pop(at('today', 'fortune'))} />
				<group position={[room.spot[0] + 0.75, 0.92, room.spot[2] - 0.15]}><PizzaBoxStack count={spent ? 9 : 2} /></group>
				{spent ? <Label p={[room.spot[0] - 0.2, 2.25, room.spot[2] + 0.2]} w={1.3} h={0.42} text="YOURS: 0" fg="#FFFFFF" bg="#B3122E" pop={pop(at('today', 'spent'))} /> : null}
			</>
		);
	} else {
		/* twist + loop: Chewbert on a mountain of coins, a pizza box in his teeth */
		showHero = shot === 'twist';
		beating = false;
		pose = POSES.shocked;
		expr = 'shocked';
		heroPos = [room.spot[0] + 1.2, 0, room.spot[2] + 1.2];
		heroFacing = -2.4;
		const pile: Vec3 = [room.spot[0] - 0.6, 0, room.spot[2] - 0.6];
		const chew = shot === 'twist' && fr >= at('twist', 'Chewbert');
		const goat = (
			<group position={[pile[0], 0.95, pile[2]]} rotation={[0, 0.5, 0]} scale={1.3}>
				<Chewbert frame={fr} chewing face="smug" mouth={<group scale={0.35} rotation={[0.3, 0, 0]}><PizzaBoxStack count={1} /></group>} />
			</group>
		);
		extra = (
			<>
				<group position={pile}><CoinPile level={1} radius={1.4} height={1.0} count={300} coinRadius={0.06} seed={7} /></group>
				{goat}
				{shot === 'loop' ? <Label p={[pile[0], 2.75, pile[2] - 0.2]} w={1.7} h={0.42} text="SAVED: EVERY COIN" pop={pop(at('loop', 'saved'))} /> : null}
			</>
		);
		const goatHead: Vec3 = [pile[0], 1.9, pile[2]];
		camera = shot === 'twist'
			? snapZoom(cam([pile[0] + 2.6, 1.9, pile[2] + 3.4], goatHead, 50), fr, at('twist', 'Chewbert'), 0.7, 4)
			: cam([lerp(pile[0] + 2.0, room.close[0].position[0], sm(k)), lerp(1.8, room.close[0].position[1], sm(k)), lerp(pile[2] + 2.6, room.close[0].position[2], sm(k))], [lerp(goatHead[0], room.spot[0], sm(k)), lerp(goatHead[1], 1.4, sm(k)), lerp(goatHead[2], room.spot[2], sm(k))], lerp(48, room.close[0].fov ?? 46, sm(k)));
		if (chew) camera = impact(camera, fr, at('twist', 'Chewbert'), 0.5, 8);
	}
	camera = handheld(camera, fr, kind === 'street' ? 0.8 : 0.5, idx);

	const fx = Math.sin(heroFacing);
	const fz = Math.cos(heroFacing);
	const heart: Vec3 = [heroPos[0] + fx * 0.28, heroPos[1] + 1.22, heroPos[2] + fz * 0.28];
	/* coins pop from the shot's start (frame 0 for the hook, so frame 0 already shows a coin leaving the heart) */
	const coinsFrom = shot === 'hook' ? 0 : cues[shot] + (period - sinceBeat(cues[shot], period)) % period;

	const stage = roomStage(kind, mood);
	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...stage} polish={{...POLISH, bloom: 0.24, vignette: 0.4, grade: 0.45}}>
			<RoomSet kind={kind} mood={mood} frame={fr} />
			{showHero ? <Character {...HERO} position={heroPos} facing={heroFacing} pose={pose} expression={expr} blink={blink} talk={talk} /> : null}
			{showHero && beating ? (
				<>
					<group position={heart} rotation={[0, heroFacing, 0]}><Heart pump={pump} scale={1.4} /></group>
					{shot !== 'supply' ? <PoppedCoins frame={fr} from={coinsFrom} period={period} heart={heart} facing={heroFacing} ground={ground} keep={shot === 'jog' ? 14 : 8} /> : null}
				</>
			) : null}
			{extra}
		</Stage3D>
	);
};
