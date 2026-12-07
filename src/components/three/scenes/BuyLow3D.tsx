/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #13 "Buy Low, Sell High (Literally)". Made-up characters only
 * (you, a basement vendor, a rooftop buyer, a goat, a plane passenger); no real people or brands.
 * Sets, each built at the origin: basement, rooftop, mountain summit, airliner wing, space, the moon.
 * Every shot is keyed to a word of samples/buy-low/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, walkPose, type Pose} from '../kit/Characters3D';
import {Banknote} from '../kit/Money3D';
import {Planet, Stars} from '../kit/Grandma3D';
import {Airliner, Basement, Clouds, Goat, Leaf, MoonSurface, Mountain, Rooftop, Sandwich, SitRock, SpaceHelmet} from '../kit/BuyLow3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'roof', 'rule', 'higher', 'goat', 'cash', 'plane', 'space', 'moon', 'mgoat', 'self', 'high', 'dark', 'eat', 'loop', 'lp'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	roof: cueOf(tl, 'hook', 'first'),
	rule: cueOf(tl, 'rule'),
	higher: cueOf(tl, 'higher'),
	goat: cueOf(tl, 'goat'),
	cash: cueOf(tl, 'cash'),
	plane: cueOf(tl, 'plane'),
	space: cueOf(tl, 'space'),
	moon: cueOf(tl, 'moon'),
	mgoat: cueOf(tl, 'moon', 'the', 1),
	self: cueOf(tl, 'self', 'so'),
	high: cueOf(tl, 'self', 'you', 1),
	dark: cueOf(tl, 'dark'),
	eat: cueOf(tl, 'eat'),
	loop: cueOf(tl, 'loop'),
	lp: cueOf(tl, 'loop', 'rule'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');
export const SET: Record<Shot, 'basement' | 'roof' | 'mountain' | 'plane' | 'space' | 'moon'> = {
	h1: 'basement',
	roof: 'roof',
	rule: 'roof',
	higher: 'mountain',
	goat: 'mountain',
	cash: 'mountain',
	plane: 'plane',
	space: 'space',
	moon: 'moon',
	mgoat: 'moon',
	self: 'moon',
	high: 'moon',
	dark: 'moon',
	eat: 'moon',
	loop: 'moon',
	lp: 'basement',
};
/** Price on the sandwich, per shot (the on-screen counter). */
export const PRICE: Record<Shot, number> = {h1: 1, roof: 50, rule: 50, higher: 50, goat: 8000, cash: 8000, plane: 35000, space: 400000, moon: 300000000, mgoat: 300000000, self: 300000000, high: 300000000, dark: 300000000, eat: 300000000, loop: 300000000, lp: 1};

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const BASE = cam([0.3, 1.45, 5.0], [0.35, 1.0, -0.4], 42);
const CAMS: Record<Shot, Cam> = {
	h1: BASE,
	roof: cam([0.7, 1.55, 4.8], [0.5, 1.0, 0], 42),
	rule: cam([7, 7.5, 13], [0, 0.5, 0], 44),
	higher: cam([3.5, -2.0, 14.5], [0, -2.6, 0], 46),
	goat: cam([0.05, 1.35, 4.9], [0.0, 0.8, 0.1], 40),
	cash: cam([0.55, 1.0, 1.85], [0.5, 0.82, 0.3], 34),
	plane: cam([4.2, 2.2, 5.4], [0.4, 1.1, -0.2], 42),
	space: cam([0.6, 1.4, 3.8], [0, 0.85, 0], 44),
	moon: cam([-0.25, 1.4, 4.9], [-0.3, 0.95, 0], 42),
	mgoat: cam([1.35, 1.1, 2.6], [0.8, 0.8, 0.1], 36),
	self: cam([0.35, 1.4, 5.0], [0.3, 0.95, 0.2], 40),
	high: cam([-0.25, 1.55, 2.5], [-0.35, 1.35, 0.35], 34),
	dark: cam([0.7, 1.05, 2.8], [0, 0.85, 0], 40),
	eat: cam([0.45, 1.15, 2.1], [0.05, 0.98, 0.1], 34),
	loop: cam([0.5, 1.4, 3.4], [0, 1.0, 0], 40),
	lp: BASE,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
export const HERO_TOP = '#3FA7F5';

const offer: Pose = {...POSES.give, rArm: {fwd: 1.25, out: 0.1, bend: 0.5}, head: {turn: 0, tilt: 0.05}};
const hold: Pose = {...POSES.stand, rArm: {fwd: 0.85, out: 0.1, bend: 1.0}, lArm: {fwd: 0.05, out: 0.12, bend: 0.2}};
const raise: Pose = {...POSES.stand, rArm: {fwd: 2.5, out: 0.25, bend: 0.2}, lArm: {fwd: 0.1, out: 0.3, bend: 0.3}, head: {turn: 0, tilt: -0.15}, spine: -0.05};
const swap: Pose = {...POSES.stand, rArm: {fwd: 0.9, out: -0.05, bend: 1.0}, lArm: {fwd: 0.9, out: -0.05, bend: 1.0}, head: {turn: 0, tilt: 0.3}};
const float: Pose = {...POSES.shocked, lLeg: {fwd: 0.35, bend: 0.6}, rLeg: {fwd: -0.15, bend: 0.3}, rArm: {fwd: 0.9, out: 0.6, bend: 0.5}};
const sitHold: Pose = {...POSES.sit, rArm: {fwd: 0.8, out: 0.05, bend: 1.1}, head: {turn: 0, tilt: 0.25}};
const sitBite: Pose = {...POSES.sit, rArm: {fwd: 1.25, out: -0.3, bend: 1.45}, lArm: {fwd: 1.2, out: -0.3, bend: 1.45}, head: {turn: 0, tilt: 0.08}};
const climb = (frame: number): Pose => ({...walkPose(frame * 0.3), spine: 0.35});

const You: React.FC<{position: Vec3; facing: number; pose: Pose; face: Face; frame: number; helmet?: boolean; right?: React.ReactNode; left?: React.ReactNode}> = ({position, facing, pose, face, frame, helmet, right, left}) => (
	<Character position={position} facing={facing} outfit="generic" top={HERO_TOP} hair="short" pose={pose} expression={face} headProp={helmet ? <SpaceHelmet /> : null} rightHand={right} leftHand={left} blink={frame % 75 < 3} />
);
const sand = (bitten = false) => (
	<group position={[0, -0.02, 0.06]} rotation={[0.3, 0, 0]} scale={1.15}>
		<Sandwich bitten={bitten} />
	</group>
);

export const BuyLow3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const set = SET[shot];
	const at = (scene: string, word: string, nth = 0) => cueOf(tl, scene, word, nth) + 2;

	let c = push(CAMS[shot], ease.out(k), shot === 'rule' ? -0.35 : shot === 'higher' ? 0.0 : 0.1);
	if (shot === 'higher') {
		const y = lerp(-4.6, -1.6, ease.inOut(k));
		const r = 2.3 - y * 0.93;
		c = {position: [2.2, y + 1.2, r + 3.6], target: [0.1, y + 0.9, r - 0.3], fov: 44};
	}
	let shake = shot === 'plane' ? 0.35 : 0;
	if (shot === 'h1') shake += Math.max(0, 1 - local / 10) * 0.25;
	if (shot === 'high') shake += Math.max(0, 1 - (frame - at('self', 'bought')) / 8) * (frame >= at('self', 'bought') ? 0.8 : 0);
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.05 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.04 * shake, c.position[2]]};

	const env = {
		basement: {look: 'day' as const, dim: 0.42, sky: '#1C1A18', ground: '#55524D', fogNear: 6, fogFar: 18, floor: 12},
		roof: {look: 'day' as const, dim: 1, sky: '#9ED6F7', ground: '#9EA2A8', fogNear: 30, fogFar: 110, floor: 0},
		mountain: {look: 'day' as const, dim: 1.05, sky: '#8CCBF2', ground: '#FFFFFF', fogNear: 30, fogFar: 120, floor: 0},
		plane: {look: 'day' as const, dim: 1.05, sky: '#7FC1F0', ground: '#FFFFFF', fogNear: 25, fogFar: 90, floor: 0},
		space: {look: 'day' as const, dim: 0.9, sky: '#04050B', ground: '#000000', fogNear: 80, fogFar: 300, floor: 0},
		moon: {look: 'day' as const, dim: shot === 'dark' || shot === 'eat' || shot === 'loop' ? 0.5 : 0.95, sky: '#05060C', ground: '#B9B7B2', fogNear: 30, fogFar: 140, floor: 0},
	}[set];

	return (
		<Stage3D width={width} height={height} camera={c} look={env.look} dim={env.dim} sky={env.sky} ground={env.ground} fogNear={env.fogNear} fogFar={env.fogFar} floor={env.floor}>
			{set === 'basement' ? <BasementScene frame={frame} shot={shot} local={local} /> : null}
			{set === 'roof' ? <RoofScene frame={frame} shot={shot} tl={tl} /> : null}
			{set === 'mountain' ? <MountainScene frame={frame} shot={shot} k={k} goatAt={at('goat', 'goat')} /> : null}
			{set === 'plane' ? <PlaneScene frame={frame} /> : null}
			{set === 'space' ? <SpaceScene frame={frame} floatAt={at('space', 'floats')} /> : null}
			{set === 'moon' ? <MoonScene frame={frame} shot={shot} tl={tl} cues={cues} /> : null}
		</Stage3D>
	);
};

/* ── basement: you buy a $1 sandwich from a guy at a folding table ── */
const BasementScene: React.FC<{frame: number; shot: Shot; local: number}> = ({frame, shot, local}) => {
	const handed = shot === 'lp' ? local > 8 : frame > 40;
	return (
		<group>
			<Basement frame={frame} />
			<Character position={[0.85, 0, -0.95]} facing={-0.25} outfit="generic" top="#4C5058" hair="short" hairColor="#2A2522" pose={handed ? POSES.stand : offer} expression="smug" glasses blink={frame % 66 < 3} rightHand={handed ? null : sand()} />
			<You position={[-0.25, 0, 0.25]} facing={0.75} pose={handed ? hold : POSES.stand} face="happy" frame={frame} right={handed ? sand() : null} />
		</group>
	);
};

/* ── rooftop: you sell it to a suit; then the wide "the higher you go" shot ── */
const RoofScene: React.FC<{frame: number; shot: Shot; tl: Timeline}> = ({frame, shot, tl}) => {
	const genius = shot === 'rule' && frame >= cueOf(tl, 'rule', 'genius');
	const sold = shot === 'rule' || frame >= cueOf(tl, 'hook', 'roof') + 6;
	return (
		<group>
			<Rooftop />
			<You position={[-0.1, 0, 0.35]} facing={0.55} pose={genius ? POSES.cheer : sold ? POSES.holdMoney : offer} face={genius ? 'happy' : 'smug'} frame={frame} right={sold ? null : sand()} left={null} />
			{sold ? (
				<group position={[-0.1, 0, 0.35]} rotation={[0, 0.55, 0]}>
					<group position={[0, 1.08, 0.42]} rotation={[0, 0, 0.1]}>
						<Banknote scale={1.3} />
					</group>
				</group>
			) : null}
			<Character position={[1.15, 0, -0.15]} facing={-0.9} outfit="executive" pose={sold ? hold : POSES.stand} expression="neutral" blink={frame % 70 < 3} rightHand={sold ? sand() : null} />
		</group>
	);
};

/* ── the mountain: you climb, then the summit with the goat ── */
const MountainScene: React.FC<{frame: number; shot: Shot; k: number; goatAt: number}> = ({frame, shot, k, goatAt}) => {
	if (shot === 'higher') {
		const y = lerp(-4.6, -1.6, ease.inOut(k));
		const r = 2.3 - y * 0.93 + 0.05;
		return (
			<group>
				<Mountain frame={frame} />
				<group position={[0.2, y, r]}>
					<You position={[0, 0, 0]} facing={Math.PI} pose={climb(frame)} face="happy" frame={frame} right={sand()} />
				</group>
			</group>
		);
	}
	const g = ease.out(span(frame, goatAt - 10, 14));
	const goatPos: Vec3 = shot === 'cash' ? [0.5, 0, 0] : [lerp(2.0, 0.75, g), 0, 0.15];
	return (
		<group>
			<Mountain frame={frame} />
			{shot === 'goat' ? (
				<You position={[-0.5, 0, 0.35]} facing={0.6} pose={frame >= goatAt ? offer : raise} face={frame >= goatAt + 8 ? 'shocked' : 'happy'} frame={frame} right={sand()} />
			) : null}
			{shot === 'goat' && frame < goatAt - 10 ? null : (
				<group position={goatPos} rotation={[0, shot === 'cash' ? 0.15 : -1.25, 0]}>
					<Goat frame={frame} face={shot === 'cash' ? 'smug' : 'neutral'} walk={g < 1 ? frame * 0.5 : 0} headTurn={shot === 'goat' ? -0.3 : 0} blink={frame % 58 < 3} mouth={shot === 'cash' ? <group rotation={[Math.PI / 2 - 0.25, 0, 0]}><Banknote scale={1.2} /></group> : null} />
				</group>
			)}
		</group>
	);
};

/* ── the plane: you on the wing, selling through a window ── */
const PlaneScene: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<Airliner frame={frame} faceAt={0.1} />
		<You position={[0.2, 0, 0.55]} facing={Math.PI + 0.15} pose={{...offer, spine: 0.25}} face="happy" frame={frame} right={sand()} />
		<Clouds frame={frame} y={-6} spread={30} speed={0.6} count={18} seed="pl" />
		<Clouds frame={frame} y={4} spread={40} speed={0.35} count={6} seed="hi" />
	</group>
);

/* ── space: Earth below, the sandwich floats off ── */
const SpaceScene: React.FC<{frame: number; floatAt: number}> = ({frame, floatAt}) => {
	const f = span(frame, floatAt - 6, 40);
	const bob = Math.sin(frame * 0.06) * 0.08;
	return (
		<group>
			<Stars count={700} radius={120} seed="bl" />
			<group position={[0, -9.6, -5]} scale={7.5}>
				<Planet spin={frame * 0.002} />
			</group>
			<group position={[0, bob, 0]} rotation={[0, 0, Math.sin(frame * 0.03) * 0.15]}>
				<You position={[0, 0, 0]} facing={0.2} pose={float} face={f > 0.05 ? 'shocked' : 'happy'} frame={frame} helmet right={f > 0 ? null : sand()} />
			</group>
			{f > 0 ? (
				<group position={[lerp(0.45, 1.6, f), lerp(1.2, 2.6, f) + bob, lerp(0.3, -0.6, f)]} rotation={[f * 5, f * 3, f * 4]} scale={1.5}>
					<Sandwich />
				</group>
			) : null}
		</group>
	);
};

/* ── the moon: goat in a helmet, you sell it to yourself, 3 a.m., you eat it ── */
const MoonScene: React.FC<{frame: number; shot: Shot; tl: Timeline; cues: Record<Shot, number>}> = ({frame, shot, tl, cues}) => {
	const at = (scene: string, word: string, nth = 0) => cueOf(tl, scene, word, nth) + 2;
	const night = shot === 'dark' || shot === 'eat' || shot === 'loop';
	const goatIn = ease.back(span(frame, cues.mgoat + 4, 10));
	const sitting = night;
	const swapAt = at('self', 'yourself');
	const biteAt = at('eat', 'eat');
	const leafT = span(frame, at('eat', 'lettuce') - 4, 22);
	let youPose: Pose = shot === 'moon' ? raise : shot === 'mgoat' ? offer : shot === 'self' ? swap : shot === 'high' ? POSES.shocked : sitHold;
	if (shot === 'eat') youPose = frame >= biteAt - 6 ? sitBite : sitHold;
	if (shot === 'loop') youPose = {...POSES.sit, head: {turn: 0, tilt: 0.3}, rArm: {fwd: 0.4, out: 0.1, bend: 0.8}};
	const face: Face = shot === 'high' ? 'shocked' : shot === 'self' ? 'smug' : night ? (shot === 'eat' && frame >= biteAt + 10 ? 'happy' : 'worried') : 'happy';
	const inRight = shot === 'self' ? frame < swapAt : shot === 'loop' ? false : shot !== 'high';
	const inLeft = (shot === 'self' && frame >= swapAt) || shot === 'high';
	return (
		<group>
			<Stars count={700} radius={120} seed="mn" />
			<MoonSurface />
			<group position={[-9, 9, -40]} scale={5}>
				<Planet spin={frame * 0.002} />
			</group>
			{sitting ? (
				<group>
					<SitRock />
					<You position={[0, 0, 0.12]} facing={0.25} pose={youPose} face={face} frame={frame} helmet={shot !== 'eat'} right={inRight && !(shot === 'eat' && frame >= biteAt - 6) ? sand() : null} />
					{shot === 'eat' && frame >= biteAt - 6 ? (
						<group position={[0.2, 0.95 + Math.abs(Math.sin(frame * 0.5)) * 0.012, 0.3]} rotation={[1.05, 0.7, 0.35]} scale={1.05}>
							<Sandwich bitten={frame >= biteAt + 6} />
						</group>
					) : null}
					{shot === 'eat' && leafT > 0 && leafT < 1 ? (
						<group position={[0.1 + leafT * 0.15, lerp(1.0, 0.05, ease.in(leafT)), 0.4]} rotation={[leafT * 3, 0, leafT * 2]}>
							<Leaf />
						</group>
					) : null}
				</group>
			) : (
				<You position={[-0.35, 0, 0.35]} facing={shot === 'mgoat' ? 0.9 : 0.35} pose={youPose} face={face} frame={frame} helmet right={inRight ? sand() : null} left={inLeft ? sand() : null} />
			)}
			{!sitting && shot !== 'moon' ? (
				<group position={[0.95, 0, -0.05]} rotation={[0, -1.0, 0]} scale={[1, goatIn, 1]}>
					<Goat frame={frame} face={shot === 'self' || shot === 'high' ? 'neutral' : 'smug'} helmet headTurn={shot === 'mgoat' ? -0.4 : 0} blink={frame % 58 < 3} />
				</group>
			) : null}
		</group>
	);
};
