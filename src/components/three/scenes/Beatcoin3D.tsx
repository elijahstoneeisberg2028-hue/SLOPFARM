/**
 * FICTIONAL 3D comedy: Money Mistakes "1 Bitcoin Every Heartbeat. Only in 2010." Made-up characters, no brands.
 * Built on the Blink/Breath formula: a body rule that pays, a running total that climbs, one flip, "It's Chewbert."
 * A glowing heart on your chest pops a gold coin out on every beat. Living room (hook), corner shop (cheap),
 * 2010 kitchen (pizza, today, wallet), sunny street (run, summer), dark living room (saved, twist).
 * Chewbert lurks in the background of every scene, a little closer each time; in the pizza scene only his hooves
 * show under the delivery boxes. Last PRE frames map back to frame 0 so the Short loops.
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
export const SHOTS = ['hook', 'cheap', 'pizza', 'run', 'summer', 'today', 'wallet', 'saved', 'twist'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

/** Heartbeat period in frames: resting, then racing (running, or panic at the wallet). Beat 0 lands on frame 0. */
export const BEAT_REST = 24;
export const BEAT_FAST = 11;
export const beatPeriod = (shot: Shot) => (shot === 'run' || shot === 'summer' || shot === 'wallet' ? BEAT_FAST : BEAT_REST);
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
	const pump = Math.exp(-sinceBeat(fr, period) / 3);

	const kind: RoomKind =
		shot === 'cheap' ? 'shop' : shot === 'pizza' || shot === 'today' || shot === 'wallet' ? 'kitchen' : shot === 'run' || shot === 'summer' ? 'street' : 'living';
	const mood = kind === 'street' || kind === 'shop' ? 'day' : shot === 'saved' || shot === 'twist' ? 'night' : 'evening';
	const room = ROOMS[kind];
	const ground = kind === 'street' ? room.spot[1] : 0;
	const counter: Vec3 = [room.spot[0] + 0.75, 0.92, room.spot[2] - 0.15];

	let camera: Cam = roomCam(kind, 'close', k);
	let heroPos: Vec3 = room.spot;
	let heroFacing = room.facing;
	let pose: Pose = POSES.stand;
	let expr: Expression = 'happy';
	let showHero = true;
	/* coins only pop out during 2010; in 2026 the heart still beats but pays nothing */
	let paying = true;
	let lurking = true;
	let extra: React.ReactNode = null;

	if (shot === 'hook') {
		expr = 'shocked';
		pose = POSES.cheer;
		camera = snapZoom(roomCam('living', 'close', 0), fr, 0, 0.8, 6);
		extra = <Label p={[room.spot[0] + 0.9, 2.2, room.spot[2] - 0.6]} w={0.8} h={0.4} text="2010" fg="#B3122E" bg="#FFFFFF" pop={pop(at('hook', '2010'))} />;
	} else if (shot === 'cheap') {
		pose = fr >= at('cheap', 'everything') ? POSES.give : POSES.holdMoney;
		expr = fr >= at('cheap', 'everything') ? 'smug' : 'happy';
		camera = roomCam('shop', 'wide', k);
		extra = (
			<>
				<Label p={[room.spot[0] + 1.0, 2.25, room.spot[2] - 0.6]} w={1.6} h={0.42} text="1 BTC = $0.00" pop={pop(at('cheap', 'penny'))} />
				<Label p={[room.spot[0] - 0.9, 1.9, room.spot[2] - 0.9]} w={1.2} h={0.36} text="GUM: 300 BTC" fg="#FFFFFF" bg="#2F80ED" pop={pop(at('cheap', 'everything'))} />
			</>
		);
	} else if (shot === 'pizza') {
		/* the delivery guy is a stack of pizza boxes on legs: Chewbert's hooves show under it (rewatch easter egg) */
		lurking = false;
		pose = fr >= at('pizza', 'thousand') ? POSES.give : POSES.point;
		camera = roomCam('kitchen', 'close', k);
		const guy: Vec3 = [room.spot[0] + 1.0, 0, room.spot[2] + 0.5];
		extra = (
			<>
				<group position={guy} rotation={[0, -Math.PI / 2, 0]}>
					<Chewbert frame={fr} chewing face="neutral" />
					<group position={[0, 0.55, 0.05]}><PizzaBoxStack count={8} /></group>
				</group>
				<Label p={[room.spot[0] + 0.85, 1.95, room.spot[2] - 0.6]} w={1.8} h={0.42} text="2 PIZZAS: 10,000 BTC" pop={pop(at('pizza', 'thousand'))} />
			</>
		);
	} else if (shot === 'run') {
		const z = room.spot[2];
		const m = walkPath([[-9, ground, z], [9, ground, z]], fr, cues.run, {run: true, speed: 4.2});
		heroPos = m.position;
		heroFacing = m.facing;
		pose = m.pose;
		camera = cam([heroPos[0] + 1.5, 1.9, z + 5.2], [heroPos[0] + 0.6, 1.2, z], lerp(50, 44, k));
	} else if (shot === 'summer') {
		const grow = sm((fr - cues.summer) / Math.max(6, at('summer', 'ever') - cues.summer));
		const pileH = 0.2 + 1.8 * grow;
		heroPos = [room.spot[0], ground + pileH * 0.92, room.spot[2]];
		pose = POSES.cheer;
		camera = cam([room.spot[0] + 1.2, 2.2 + pileH * 0.8, room.spot[2] + 6.5 + 2 * grow], [room.spot[0], 1.4 + pileH * 0.7, room.spot[2]], 50);
		camera = impact(camera, fr, at('summer', 'ever'), 0.7, 10);
		extra = (
			<>
				<group position={[room.spot[0], ground, room.spot[2]]}><CoinPile level={1} radius={0.6 + 2.2 * grow} height={pileH} count={360} coinRadius={0.06} seed={51} /></group>
				<Label p={[room.spot[0] - 1.6, 3.6 + pileH, room.spot[2] - 1.5]} w={2.6} h={0.5} text="ALL BITCOIN EVER: 21,000,000" fg="#FFFFFF" bg="#1C2238" pop={pop(cues.summer + 4)} />
				<Label p={[room.spot[0] + 1.4, 2.9 + pileH, room.spot[2] - 1.0]} w={1.8} h={0.5} text="YOURS: 21,000,001" pop={pop(at('summer', 'ever'))} />
			</>
		);
	} else if (shot === 'today') {
		paying = false;
		pose = POSES.stand;
		expr = fr >= at('today', 'fortune') ? 'worried' : 'neutral';
		camera = roomCam('kitchen', 'wide', k);
		extra = (
			<>
				<Label p={[room.spot[0] + 0.9, 2.2, room.spot[2] - 0.95]} w={0.8} h={0.4} text="2026" fg="#B3122E" bg="#FFFFFF" pop={pop(at('today', '2026'))} />
				<Label p={[room.spot[0] + 0.9, 1.7, room.spot[2] - 0.7]} w={1.8} h={0.42} text="1 BTC = A FORTUNE" pop={pop(at('today', 'fortune'))} />
				<group position={counter}><PizzaBoxStack count={3} /></group>
			</>
		);
	} else if (shot === 'wallet') {
		paying = false;
		const zero = at('wallet', 'Zero');
		const onPizza = at('wallet', 'pizza');
		pose = fr >= onPizza ? POSES.panic : fr >= zero ? POSES.shocked : POSES.holdMoney;
		expr = fr >= zero ? 'shocked' : 'worried';
		camera = fr >= onPizza ? roomCam('kitchen', 'wide', 1) : roomCam('kitchen', 'close', k);
		camera = impact(camera, fr, zero, 0.9, 12);
		camera = impact(camera, fr, onPizza, 0.7, 10);
		/* on "On pizza" the counter fills with every pizza box you ever bought */
		const boxes = fr >= onPizza ? 3 + Math.min(17, Math.floor((fr - onPizza) / 1.5)) : 3;
		extra = (
			<>
				<group position={counter}><PizzaBoxStack count={boxes} /></group>
				{fr >= zero ? <Label p={[room.spot[0] - 0.2, 2.25, room.spot[2] + 0.2]} w={1.4} h={0.42} text="WALLET: 0 BTC" fg="#FFFFFF" bg="#B3122E" pop={pop(zero)} /> : null}
			</>
		);
	} else {
		/* saved + twist: a figure on a mountain of coins, back to you, pizza box in hand; on "Chewbert" he turns round */
		showHero = false;
		lurking = false;
		const pile: Vec3 = [room.spot[0] - 0.4, 0, room.spot[2] - 0.6];
		const reveal = shot === 'twist' ? at('twist', 'Chewbert') : Infinity;
		const turn = sm((fr - reveal + 3) / 4);
		const goatHead: Vec3 = [pile[0], 1.9, pile[2]];
		extra = (
			<>
				<group position={pile}><CoinPile level={1} radius={1.4} height={1.0} count={300} coinRadius={0.06} seed={7} /></group>
				<group position={[pile[0], 0.95, pile[2]]} rotation={[0, lerp(Math.PI + 0.4, 0.3, turn), 0]} scale={1.3}>
					<Chewbert frame={fr} chewing face={turn > 0.5 ? 'smug' : 'neutral'} mouth={turn > 0.5 ? <group scale={0.35} rotation={[0.3, 0, 0]}><PizzaBoxStack count={1} /></group> : undefined} />
				</group>
				{shot === 'saved' ? <Label p={[pile[0] + 0.2, 2.8, pile[2] - 0.3]} w={1.8} h={0.42} text="SAVED: EVERY COIN" pop={pop(at('saved', 'every'))} /> : null}
			</>
		);
		camera = shot === 'saved'
			? cam([lerp(pile[0] + 3.2, pile[0] + 2.4, sm(k)), 2.0, lerp(pile[2] + 4.2, pile[2] + 3.2, sm(k))], goatHead, 50)
			: snapZoom(cam([pile[0] + 2.4, 1.95, pile[2] + 3.2], goatHead, 50), fr, reveal, 0.6, 4);
		if (shot === 'twist') camera = impact(camera, fr, reveal, 0.5, 8);
	}
	camera = handheld(camera, fr, kind === 'street' ? 0.8 : 0.5, idx);

	const fx = Math.sin(heroFacing);
	const fz = Math.cos(heroFacing);
	const heart: Vec3 = [heroPos[0] + fx * 0.28, heroPos[1] + 1.22, heroPos[2] + fz * 0.28];
	/* coins pop from the shot's start (frame 0 for the hook, so frame 0 already shows a coin leaving the heart) */
	const coinsFrom = shot === 'hook' ? 0 : cues[shot] + ((period - sinceBeat(cues[shot], period)) % period);

	/* Chewbert in the background of every scene, a little closer each time (the Breath trick that held 70%+).
	 * He stands behind and beside what the camera looks at; indoors he stays inside the room. */
	let lurker: React.ReactNode = null;
	if (lurking && showHero) {
		const dx = camera.t[0] - camera.p[0];
		const dz = camera.t[2] - camera.p[2];
		const n = Math.hypot(dx, dz) || 1;
		const ux = dx / n;
		const uz = dz / n;
		const near = idx / (SHOTS.length - 1);
		const back = kind === 'street' ? lerp(9, 3, near) : lerp(1.6, 0.9, near);
		const side = (idx % 2 === 0 ? 1 : -1) * (kind === 'street' ? 2.2 : 1.3);
		const gp: Vec3 = [camera.t[0] + ux * back - uz * side, ground, camera.t[2] + uz * back + ux * side];
		lurker = (
			<group position={gp} rotation={[0, Math.atan2(camera.p[0] - gp[0], camera.p[2] - gp[2]), 0]} scale={1.1}>
				<Chewbert frame={fr} chewing face="smug" />
			</group>
		);
	}

	const stage = roomStage(kind, mood);
	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...stage} polish={{...POLISH, bloom: 0.24, vignette: 0.4, grade: 0.45}}>
			<RoomSet kind={kind} mood={mood} frame={fr} />
			{showHero ? <Character {...HERO} position={heroPos} facing={heroFacing} pose={pose} expression={expr} blink={blink} talk={talk} /> : null}
			{showHero ? (
				<>
					<group position={heart} rotation={[0, heroFacing, 0]}><Heart pump={pump} scale={1.4} /></group>
					{paying && shot !== 'summer' ? <PoppedCoins frame={fr} from={coinsFrom} period={period} heart={heart} facing={heroFacing} ground={ground} keep={shot === 'run' ? 14 : 8} /> : null}
				</>
			) : null}
			{lurker}
			{extra}
		</Stage3D>
	);
};
