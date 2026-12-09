/**
 * FICTIONAL 3D comedy: Money Mistakes "Red Light Forever." Made-up characters only. You buy a red light for $1 and
 * never turn it green: a 40-mile jam, hot dogs, a proposal, houses on cars, Chewbert elected mayor, he eats the
 * red bulb, every car floors it, you're launched onto a light which the light company sells you for $1 (loop).
 * Keyed to samples/redlight/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, person, type Expression} from '../kit/Characters3D';
import {B} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {City, Traffic, CITY_GOLDEN, mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, tumble, type Motion} from '../kit/Motion3D';
import {MoneyBurst, Debris} from '../kit/Physics3D';
import {ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'stop', 'hotdog', 'ring', 'houses', 'mayor', 'eat', 'green', 'fly', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const G = 9.8;

const LX = 0; // the light's x
const POLE: Vec3 = [LX, 0, 17];
const ARM_Y = 7.2;
const HEAD: Vec3 = [LX, ARM_Y - 1.3, 9.5];
const YOU: Vec3 = [LX - 2.2, 0, 17.2];
const ROAD_YOU: Vec3 = [LX + 16, 0, 13];
const PERCH: Vec3 = [LX, ARM_Y + 0.15, 12.5];
const aimV = (p: Vec3, q: Vec3, t: number, mult = 1): Vec3 => [(q[0] - p[0]) / t, (q[1] - p[1]) / t + 0.5 * G * mult * t, (q[2] - p[2]) / t];

type LightState = 'red' | 'eaten' | 'green';
const TrafficLight: React.FC<{state: LightState}> = ({state}) => {
	const bulb = (y: number, on: boolean, col: string, gone = false) =>
		gone ? <B key={y} p={[0, y, 0]} s={[0.95, 0.5, 0.5]} c="#050505" /> : (
			<mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
				<cylinderGeometry args={[0.32, 0.32, 1.15, 16]} />
				<meshStandardMaterial color={on ? col : '#2A2A2A'} emissive={on ? col : '#000000'} emissiveIntensity={on ? 5 : 0} />
			</mesh>
		);
	return (
		<group>
			<B p={[POLE[0], ARM_Y / 2, POLE[2]]} s={[0.3, ARM_Y, 0.3]} c="#3A3F44" />
			<B p={[LX, ARM_Y, (POLE[2] + HEAD[2] - 1.5) / 2]} s={[0.24, 0.24, POLE[2] - HEAD[2] + 1.5]} c="#3A3F44" />
			<group position={HEAD}>
				<B p={[0, 0, 0]} s={[0.85, 2.3, 0.85]} c="#1C1F22" />
				{bulb(0.7, state === 'red', '#FF2A1A', state === 'eaten')}
				{bulb(0, false, '#FFB21A')}
				{bulb(-0.7, state === 'green', '#2BFF6A')}
				<B p={[0, 1.3, 0]} s={[0.24, 0.4, 0.24]} c="#3A3F44" />
			</group>
		</group>
	);
};
const HotDogCart: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0.6, 0]} s={[1.8, 0.9, 1.0]} c="#E8E2D4" />
		<B p={[0, 1.08, 0]} s={[1.7, 0.06, 0.9]} c="#AFAFAF" />
		<B p={[0, 2.2, 0]} s={[2.2, 0.08, 1.4]} c="#E23B2E" />
		{[-1, 1].map((s) => <B key={s} p={[s * 0.8, 1.6, 0]} s={[0.06, 1.2, 0.06]} c="#888888" />)}
		<group position={[0, 0.65, 0.51]}><Sign w={1.6} h={0.5} text="HOT DOG $100" lit opts={{fg: '#111111', bg: '#FFD400', face: 'sans', weight: 900}} res={140} /></group>
	</group>
);
/** a hero car (+x facing) with an optional shack on the roof */
const HeroCar: React.FC<{p: Vec3; c: string; shack?: string}> = ({p, c, shack}) => (
	<group position={p}>
		<B p={[0, 0.65, 0]} s={[4.2, 0.8, 1.9]} c={c} />
		<B p={[-0.2, 1.3, 0]} s={[2.2, 0.6, 1.7]} c="#2B3A4A" />
		{[-1.4, 1.4].flatMap((x) => [-1, 1].map((s) => <mesh key={`${x}${s}`} position={[x, 0.35, s * 0.9]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.35, 0.35, 0.25, 12]} /><meshStandardMaterial color="#1A1A1A" /></mesh>))}
		{shack ? (
			<group position={[-0.2, 1.6, 0]}>
				<B p={[0, 0.7, 0]} s={[2.2, 1.4, 1.8]} c={shack} />
				<mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.75, 0.9, 4]} /><meshStandardMaterial color="#A33B2B" flatShading /></mesh>
				<B p={[0.6, 0.75, 0.91]} s={[0.5, 0.5, 0.02]} c="#FFE7A0" />
				<B p={[-0.5, 0.5, 0.91]} s={[0.45, 1.0, 0.02]} c="#6B4A2E" />
			</group>
		) : null}
	</group>
);
const CAR_ROW: Array<{p: Vec3; c: string; shack: string}> = [
	{p: [LX - 12, 0, 13], c: '#3E7CB1', shack: '#F2E3C6'},
	{p: [LX - 18, 0, 13], c: '#C0392B', shack: '#CFE3C0'},
	{p: [LX - 24, 0, 13], c: '#F5C518', shack: '#E7D0F0'},
	{p: [LX - 30, 0, 13], c: '#5B8C5A', shack: '#F7D6C0'},
	{p: [LX - 14, 0, 9.4], c: '#8E5BA8', shack: '#F2E3C6'},
	{p: [LX - 20, 0, 9.4], c: '#E07B39', shack: '#D9ECF7'},
	{p: [LX - 26, 0, 9.4], c: '#F4F1EA', shack: '#F7EFA8'},
];
const CHEW_CAR = CAR_ROW[1]!.p;
const Mayor: React.FC<{frame: number; at: Vec3; yaw: number}> = ({frame, at, yaw}) => (
	<group position={at} rotation={[0, yaw, 0]} scale={1.3}>
		<Chewbert frame={frame} chewing face="smug" />
		<B p={[0, 0.78, 0]} s={[0.12, 0.08, 0.95]} r={[0.6, 0, 0]} c="#D7263D" />
	</group>
);

export const RedLight3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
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
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9)) * 0.6;

	let light: LightState = 'red';
	let camera: Cam;
	let you: Motion = {position: YOU, facing: 2.2, pose: POSES.holdMoney};
	let yourExpr: Expression = 'smug';
	let bill = false;
	let gap: [number, number] | undefined;
	let heroCars = false;
	let shacks = false;
	let dist = 0;
	let launchX: number | undefined;
	const extra: React.ReactNode[] = [];

	if (shot === 'hook') {
		bill = true;
		dist = 14 * ease.out(Math.min(1, (fr + 8) / 24)); // cars braking to a stop
		const a = cam([LX - 7.5, 1.0, 23], [LX - 1.2, 3.6, 13], 56);
		const b = cam([LX - 5.2, 1.1, 21], [LX - 1.2, 3.4, 13.5], 54);
		camera = mixCam(a, b, sm(fr / 20));
	} else if (shot === 'stop') {
		dist = 14;
		const up = sm((fr - at('stop', 'Forty') + 6) / 26);
		camera = mixCam(cam([LX - 8, 6, 34], [LX + 4, 2, 8], 50), cam([LX - 60, 160, 160], [LX + 140, 0, -10], 55), up);
	} else if (shot === 'hotdog') {
		dist = 14;
		const cart: Vec3 = [LX - 6, 0, 16.6];
		extra.push(<HotDogCart key="cart" p={cart} />);
		you = {position: [cart[0], 0, cart[2] + 1.1], facing: Math.PI, pose: k > 0.5 ? POSES.give : POSES.point};
		yourExpr = 'happy';
		for (let i = 0; i < 5; i++) extra.push(<Actor key={`q${i}`} {...person(`driver${i}`)} m={{position: [cart[0] - 2 - i * 1.0, 0, 15.3], facing: Math.PI / 2, pose: i === 0 ? POSES.holdMoney : POSES.stand}} expression={i === 0 ? 'worried' : 'neutral'} />);
		camera = snapZoom(cam([cart[0] + 5.5, 2.4, cart[2] + 6], [cart[0] - 1.5, 1.4, cart[2] - 0.6], 50), fr, at('hotdog', 'hundred'), 0.8, 4);
	} else if (shot === 'ring') {
		dist = 14;
		const c: Vec3 = [LX - 12, 0, 15.6];
		const kneel = {position: [c[0] - 0.8, -0.35, c[2]] as Vec3, facing: Math.PI / 2, pose: POSES.give};
		extra.push(<Actor key="guy" {...person('groom')} outfit="businessperson" m={kneel} expression="happy" />);
		extra.push(<Actor key="her" {...person('bride7')} m={{position: [c[0] + 0.9, 0, c[2]], facing: -Math.PI / 2, pose: fr > at('ring', 'charge') ? POSES.shocked : POSES.cheer}} expression={fr > at('ring', 'charge') ? 'shocked' : 'happy'} />);
		extra.push(<mesh key="ring" position={[c[0] - 0.3, 1.05, c[2]]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.09, 0.03, 8, 16]} /><meshStandardMaterial color="#FFD24A" emissive="#AA7700" emissiveIntensity={0.6} metalness={0.8} roughness={0.2} /></mesh>);
		you = {position: [c[0] + 0.1, 0, c[2] + 1.3], facing: Math.PI, pose: POSES.holdMoney};
		yourExpr = 'smug';
		camera = snapZoom(cam([c[0] + 1.5, 1.8, c[2] + 6], [c[0], 1.1, c[2]], 46), fr, at('ring', 'charge'), 0.8, 4);
	} else if (shot === 'houses' || shot === 'mayor') {
		dist = 14;
		gap = [LX - 34, LX - 8];
		heroCars = true;
		shacks = true;
		if (shot === 'houses') {
			you = {position: [LX - 19, 0, 16.4], facing: Math.PI, pose: fr > at('houses', 'rent') ? POSES.holdMoney : POSES.point};
			yourExpr = 'smug';
			camera = mixCam(cam([LX - 6, 10, 34], [LX - 20, 2, 11], 50), cam([LX - 9, 8, 30], [LX - 19, 2.5, 12], 48), sm(k));
		} else {
			const mil = at('mayor', 'million');
			const chew = at('mayor', 'Chewbert');
			you = {position: [LX - 16, 0, 16.4], facing: Math.PI, pose: fr >= chew ? POSES.shocked : POSES.cheer};
			yourExpr = fr >= chew ? 'shocked' : 'happy';
			extra.push(<MoneyBurst key="mb" center={[LX - 16, 2.4, 16.4]} frame={fr} at={mil - 2} power={1.3} bills={36} coins={16} scale={1.8} />);
			extra.push(<Mayor key="mayor" frame={fr} at={[CHEW_CAR[0] - 0.2, 3.95, CHEW_CAR[2]]} yaw={0.3} />);
			for (let i = 0; i < 8; i++) extra.push(<Actor key={`v${i}`} {...person(`voter${i}`)} m={{position: [LX - 23 + i * 1.3, 0, 17.2 + (i % 2) * 0.8], facing: Math.PI + 0.3, pose: fr >= chew ? POSES.cheer : POSES.stand}} expression={fr >= chew ? 'happy' : 'neutral'} />);
			camera = fr < chew
				? snapZoom(cam([LX - 12, 2.4, 23], [LX - 16, 1.8, 16], 50), fr, mil, 0.8, 4)
				: snapZoom(cam([CHEW_CAR[0] + 3.5, 5.4, CHEW_CAR[2] + 5.5], [CHEW_CAR[0], 4.6, CHEW_CAR[2]], 44), fr, chew, 0.8, 4);
		}
	} else if (shot === 'eat') {
		dist = 14;
		const eats = at('eat', 'eats');
		light = fr >= eats ? 'eaten' : 'red';
		extra.push(<Mayor key="mayor" frame={fr} at={[HEAD[0], ARM_Y + 0.12, HEAD[2] + 1.0]} yaw={-Math.PI / 2} />);
		if (fr >= eats) extra.push(<Debris key="glass" center={[HEAD[0], HEAD[1] + 0.7, HEAD[2]]} n={14} frame={fr} at={eats} opts={{speed: 3, up: 2, radius: 0.05, seed: 'red'}} piece={() => <B p={[0, 0, 0]} s={[0.18, 0.18, 0.03]} c="#FF2A1A" />} />);
		camera = impact(cam([HEAD[0] - 5, ARM_Y + 1.0, HEAD[2] + 5], [HEAD[0], ARM_Y - 0.1, HEAD[2] + 0.8], 40), fr, eats, 1.0, 10);
		you = {position: YOU, facing: 2.2, pose: POSES.panic};
		yourExpr = 'shocked';
	} else if (shot === 'green') {
		light = 'green';
		const go = at('green', 'floor');
		const t = Math.max(0, fr - go);
		dist = 14 + 0.06 * t * t;
		launchX = LX + 4;
		you = {position: ROAD_YOU, facing: -Math.PI / 2, pose: fr > at('green', 'You') ? POSES.panic : POSES.stand};
		yourExpr = 'shocked';
		camera = fr < go
			? cam([LX - 6, 3, 24], [LX + 2, 4, 10], 52)
			: impact(cam([LX + 30, 6, 26], [ROAD_YOU[0] - 6, 3 + t * 0.15, 8], 56), fr, go, 1.4, 14);
	} else {
		/* fly + loop: launched off the road, land perched on the light arm; light company sells you the light */
		light = shot === 'loop' ? 'red' : 'green';
		dist = shot === 'fly' ? 14 + 0.06 * Math.pow(fr - at('green', 'floor'), 2) : 14;
		launchX = shot === 'fly' ? LX + 4 : undefined;
		const start = cues.fly;
		const land = at('fly', 'land');
		const T = Math.max(24, land - start) / 30;
		const mult = 2.5;
		if (shot === 'fly' && fr < land) {
			const m = tumble(ROAD_YOU, aimV([ROAD_YOU[0], ROAD_YOU[1] + 0.9, ROAD_YOU[2]], [PERCH[0], PERCH[1] + 0.9, PERCH[2]], T, mult), fr, start, {ground: -50, gravity: mult, spin: [8, 1, 3]});
			you = m;
			yourExpr = 'shocked';
			camera = cam([m.position[0] - 8, m.position[1] + 3, m.position[2] + 12], [m.position[0], m.position[1] + 0.8, m.position[2]], 58);
		} else {
			you = {position: PERCH, facing: Math.PI / 2, pose: POSES.sit, squash: shot === 'fly' ? Math.exp(-(fr - land) / 3) * -0.3 : 0};
			yourExpr = shot === 'loop' ? 'worried' : 'shocked';
			if (shot === 'loop') {
				extra.push(
					<group key="co">
						<Actor {...person('lightco')} outfit="worker" m={{position: [LX - 2.4, 0, 15.6], facing: 2.6, pose: POSES.holdMoney}} expression="smug" />
						<group position={[LX - 2.4, 2.5, 15.9]} rotation={[0, 0.5, 0]}><Sign w={1.9} h={0.7} text="LIGHT CO. FOR SALE" lit opts={{fg: '#FFFFFF', bg: '#1E2430', face: 'sans', weight: 900}} res={150} /></group>
					</group>,
				);
			}
			camera = impact(cam([LX - 7, ARM_Y - 1.5, 21], [LX - 1, ARM_Y - 1.2, 13], 50), fr, land, 1.2, 12);
		}
	}
	camera = handheld(camera!, fr, 0.6, 3);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...CITY_GOLDEN}>
			<City frame={fr} golden />
			<Traffic dist={dist} jam={1} gap={gap} launch={launchX} />
			<TrafficLight state={light} />
			{heroCars ? CAR_ROW.map((c, i) => <HeroCar key={i} p={c.p} c={c.c} shack={shacks ? c.shack : undefined} />) : null}
			<Actor {...HERO} m={you} expression={yourExpr} blink={blink} talk={mouth} />
			{bill ? <group position={[YOU[0] + 0.35, 1.35, YOU[2] - 0.3]} rotation={[0, 2.2, 0.2]}><B p={[0, 0, 0]} s={[0.36, 0.17, 0.01]} c="#7FC46A" /></group> : null}
			{extra}
		</Stage3D>
	);
};
