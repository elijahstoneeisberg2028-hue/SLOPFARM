/**
 * FICTIONAL 3D comedy: Money Mistakes "This Vending Machine Sells Vending Machines".
 * Made-up characters only (you, your neighbor, Chewbert the goat, generic aliens); unbranded machines; no real people or brands.
 * New style: moving camera every shot, information inside the scene, scale escalation (street → city → planet → galaxy).
 * Keyed to samples/vending/timeline.json.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, type Pose} from '../kit/Characters3D';
import {Road, SportsCar} from '../kit/Comedy3D';
import {Banknote} from '../kit/Money3D';
import {Planet, Stars} from '../kit/Grandma3D';
import {HouseFront} from '../kit/FutureYou3D';
import {Skyscraper} from '../kit/Buildings3D';
import {Paper} from '../kit/Tuesday3D';
import {Chewbert, MachineCrowd, Saucer, VendingMachine, gridPoints} from '../kit/Vending3D';
import {Lamp, Mailbox, Tree} from './TuesdayStyleTest3D';
import {Swoosh, poseAt, swooshK} from '../kit/Style3D';
import {arc, ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'chew', 'both', 'lunch', 'street', 'gum', 'city', 'power', 'space', 'aliens', 'alienpay', 'galaxy', 'stars', 'eat', 'dark', 'empty', 'restock', 'owe', 'last', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
const NIGHT_SHOTS: Shot[] = ['power', 'space', 'aliens', 'alienpay', 'galaxy', 'stars', 'eat', 'dark', 'empty', 'restock', 'owe', 'last', 'loop'];
export const isNight = (s: Shot) => NIGHT_SHOTS.includes(s);

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 42): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({p: v3(a.p, b.p, k), t: v3(a.t, b.t, k), fov: lerp(a.fov, b.fov, k)});

/* where things stand on the street */
const M0: Vec3 = [0.8, 0, 4.5];
const ROW: Vec3[] = [M0, [-0.45, 0, 4.5], [-1.7, 0, 4.5], [-2.95, 0, 4.5]];
const YOU: Vec3 = [1.5, 0, 5.25];
const YOU_FACING = -2.45;
const CHEW: Vec3 = [2.45, 0, 5.75];
const NEIGHBOR_HOUSE: Vec3 = [11.5, 0, -0.6];

const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [cam([3.9, 1.6, 8.6], [0.7, 1.05, 4.8], 40), cam([3.4, 1.55, 7.9], [0.4, 1.05, 4.7], 42)],
	chew: [cam([2.7, 0.85, 8.2], [2.5, 0.75, 5.7], 40), cam([2.65, 0.8, 7.5], [2.5, 0.75, 5.7], 38)],
	both: [cam([3.2, 1.9, 10.5], [-1.0, 1.0, 4.6], 44), cam([2.6, 2.2, 11.2], [-1.4, 1.0, 4.6], 46)],
	lunch: [cam([4.0, 2.6, 12.5], [-0.5, 1.0, 4.0], 46), cam([7.0, 7.0, 19.0], [-0.5, 0.5, 3.0], 50)],
	street: [cam([9.0, 9.0, 22.0], [0.5, 0.5, 3.0], 50), cam([14.0, 16.0, 28.0], [1.0, 0, 2.0], 52)],
	gum: [cam([14.6, 1.7, 7.6], [11.4, 1.2, 1.4], 42), cam([14.0, 1.6, 6.8], [11.4, 1.1, 1.5], 40)],
	city: [cam([60, 55, 120], [0, 4, 0], 46), cam([40, 38, 90], [0, 4, 0], 46)],
	power: [cam([40, 38, 90], [0, 4, 0], 46), cam([20, 80, 110], [0, 0, 0], 50)],
	space: [cam([0, 5, 30], [0, 0, 0], 40), cam([0, 3, 21], [0, 0, 0], 40)],
	aliens: [cam([3, 3, 21], [3, 0.5, 0], 40), cam([6, 2.5, 17], [6.5, 1.5, 4], 40)],
	alienpay: [cam([3.9, 1.6, 8.6], [0.8, 1.6, 4.8], 44), cam([3.6, 1.2, 9.4], [0.8, 3.4, 4.8], 50)],
	galaxy: [cam([0, 60, 112], [0, -4, 0], 46), cam([16, 30, 64], [0, -2, 0], 50)],
	stars: [cam([2.7, 1.0, 8.4], [2.45, 0.9, 5.9], 40), cam([2.65, 0.95, 7.7], [2.45, 0.9, 5.9], 38)],
	eat: [cam([4.2, 1.8, 10.0], [0.8, 1.4, 5.4], 44), cam([3.6, 1.7, 9.2], [0.8, 1.3, 5.4], 42)],
	dark: [cam([2.85, 0.92, 7.2], [2.45, 0.9, 5.75], 36), cam([2.75, 0.9, 6.75], [2.45, 0.9, 5.75], 34)],
	empty: [cam([4.5, 1.6, 8.5], [0.5, 1.1, 4.5], 44), cam([-2.0, 1.6, 8.6], [-3.5, 1.1, 4.5], 44)],
	restock: [cam([3.8, 1.8, 8.4], [1.4, 1.45, 5.2], 42), cam([3.4, 1.7, 7.8], [1.4, 1.4, 5.2], 40)],
	owe: [cam([2.9, 1.65, 7.2], [1.45, 1.55, 5.25], 38), cam([2.6, 1.62, 6.6], [1.45, 1.55, 5.25], 34)],
	last: [cam([3.2, 1.6, 7.5], [1.3, 1.3, 5.3], 38), cam([2.95, 1.55, 6.9], [1.25, 1.3, 5.3], 34)],
	loop: [cam([3.6, 1.55, 8.1], [0.7, 1.05, 4.8], 42), cam([3.9, 1.6, 8.6], [0.7, 1.05, 4.8], 40)],
};

const JEANS = '#2E3A55';
const HERO_TOP = '#F5C518'; // the hero's signature yellow tee (matches the MONEY MISTAKES badge)
type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const You: React.FC<{p: Vec3; facing: number; pose: Pose; face: Face; frame: number; right?: React.ReactNode}> = ({p, facing, pose, face, frame, right}) => (
	<Character position={p} facing={facing} outfit="generic" top={HERO_TOP} legs={JEANS} hair="short" pose={pose} expression={face} rightHand={right} blink={frame % 80 < 3} />
);
const Antenna: React.FC = () => (
	<group>
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 0.06, 0.12, 0]} rotation={[0, 0, s * -0.35]}>
				<mesh position={[0, 0.08, 0]}>
					<cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
					<meshStandardMaterial color="#4FA84A" />
				</mesh>
				<mesh position={[0, 0.17, 0]}>
					<sphereGeometry args={[0.025, 10, 8]} />
					<meshBasicMaterial color="#D8FF5A" toneMapped={false} />
				</mesh>
			</group>
		))}
	</group>
);
const Alien: React.FC<{p: Vec3; facing: number; pose?: Pose; face?: Face; frame: number; right?: React.ReactNode}> = ({p, facing, pose = POSES.stand, face = 'happy', frame, right}) => (
	<Character position={p} facing={facing} outfit="generic" skin="#7BD96B" top="#6C4AB6" legs="#3B2A6B" hair="none" pose={pose} expression={face} headProp={<Antenna />} rightHand={right} blink={(frame + 17) % 64 < 3} />
);
const ChipBag: React.FC<{tone?: number}> = ({tone = 0}) => (
	<mesh position={[0, -0.02, 0.05]}>
		<boxGeometry args={[0.12, 0.16, 0.05]} />
		<meshStandardMaterial color={['#E8473F', '#F2B43A', '#3E8FE0'][tone % 3]} roughness={0.4} metalness={0.3} />
	</mesh>
);

const insertPose: Pose = {...POSES.stand, rArm: {fwd: 1.35, out: 0.05, bend: 0.35}, spine: 0.08};
const eatPose: Pose = {...POSES.stand, rArm: {fwd: 1.2, out: 0.2, bend: 2.0}};
const holdNote: Pose = {...POSES.stand, rArm: {fwd: 0.85, out: 0.35, bend: 1.0}, head: {turn: 0, tilt: 0.3}};
const lookUp: Pose = {...POSES.shocked, head: {turn: 0, tilt: -0.5}};

/* ───────── crowds (built once) ───────── */
const clear = (p: Vec3) => {
	const near = (q: Vec3, r: number) => Math.hypot(p[0] - q[0], p[2] - q[2]) < r;
	return !(near(YOU, 1.6) || near(CHEW, 1.2) || ROW.some((m) => near(m, 0.9)) || near([NEIGHBOR_HOUSE[0], 0, 1.4], 2.0) || p[2] < -1.4);
};
const useStreetCrowd = () =>
	useMemo(() => {
		const pts = gridPoints(110, 14, 1.05, [0, 0, 11.5], 0.06, 'st').filter(clear);
		pts.sort((a, b) => Math.hypot(a[0] - M0[0], a[2] - M0[2]) - Math.hypot(b[0] - M0[0], b[2] - M0[2]));
		return pts;
	}, []);
/** Same crowd minus the lanes the close-up cameras look down (in front of the row, and the neighbor's lawn). */
const inLane = (p: Vec3) => (p[0] > -5 && p[0] < 6 && p[2] > 3.2) || (p[0] > 8.5 && p[0] < 17 && p[2] > -1.5);
const WIDE_SHOTS: Shot[] = ['lunch', 'street'];
const BLOCK = 26;
const useCity = () =>
	useMemo(() => {
		const towers: Array<{p: Vec3; h: number; seed: string}> = [];
		for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) towers.push({p: [i * BLOCK, 0, j * BLOCK], h: 2.6 + random(`ch${i}${j}`) * 2.6, seed: `c${i}${j}`});
		const pts: Vec3[] = [];
		for (let k = -3; k < 3; k++) {
			const mid = k * BLOCK + BLOCK / 2;
			for (let x = -90; x <= 90; x += 1.1) for (let w = -4.5; w <= 4.5; w += 1.1) {
				pts.push([x, 0, mid + w]);
				pts.push([mid + w, 0, x]);
			}
		}
		return {towers, pts};
	}, []);
const useGalaxy = () =>
	useMemo(() => {
		const pts: Vec3[] = [];
		const rot: number[] = [];
		for (let i = 0; i < 9000; i++) {
			const arm = i % 4;
			const t = random(`gt${i}`);
			const r = 3 + t * 72;
			const a = arm * (Math.PI / 2) + t * 5.2 + (random(`ga${i}`) - 0.5) * 0.5;
			pts.push([Math.cos(a) * r, (random(`gy${i}`) - 0.5) * 6 * (1 - t * 0.6), Math.sin(a) * r]);
			rot.push(random(`gr${i}`) * 6.28);
		}
		return {pts, rot};
	}, []);

const StreetSet: React.FC<{frame: number; night: boolean; crowd: Vec3[]; count: number; crowdColor?: string; glow?: number}> = ({frame, night, crowd, count, crowdColor, glow = 1}) => {
	const shown = useMemo(() => crowd.slice(0, Math.max(0, Math.min(crowd.length, Math.round(count)))), [crowd, Math.round(count / 20)]);
	return (
		<group>
			<HouseFront night={night} />
			<group position={NEIGHBOR_HOUSE}>
				<HouseFront night={night} />
			</group>
			<group position={[-11.5, 0, -0.6]}>
				<HouseFront night={night} />
			</group>
			<mesh position={[0, 0.015, 5.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[140, 2.4]} />
				<meshStandardMaterial color="#C9C4BA" roughness={0.95} />
			</mesh>
			<group position={[0, 0, 8.6]}>
				<Road length={160} width={3.6} />
			</group>
			{[[-5.2, 0, 2.4], [6.2, 0, 2.2], [-8.6, 0, 1.6], [16.5, 0, 2.4], [-16, 0, 2.2], [-3.0, 0, 12.6], [7.5, 0, 12.8]].map((p, i) => (
				<Tree key={i} p={p as Vec3} s={0.95 + random(`vt${i}`) * 0.5} />
			))}
			<Lamp p={[-6.5, 0, 6.6]} />
			<Lamp p={[9.0, 0, 6.6]} />
			<group position={[-7, 0, 8.9]} rotation={[0, Math.PI / 2, 0]} scale={1.4}>
				<SportsCar />
			</group>
			{shown.length ? <MachineCrowd points={shown} glow={night ? glow : 0.35} color={crowdColor} /> : null}
		</group>
	);
};

export const Vending3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = ease.inOut(Math.min(1, (frame - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const night = isNight(shot);
	const streetAll = useStreetCrowd();
	const streetLane = useMemo(() => streetAll.filter((p) => !inLane(p)), [streetAll]);
	const street = WIDE_SHOTS.includes(shot) ? streetAll : streetLane;
	const city = useCity();
	const galaxy = useGalaxy();

	/* camera (+ a kick on impacts) */
	let c = mixCam(CAMS[shot][0], CAMS[shot][1], k);
	const kicks = [at('hook', 'machine', 1) + 6, at('both', 'four'), at('gum', 'got') + 6, at('power', 'dark'), at('dark', 'stops'), at('owe', 'eight')];
	const shake = kicks.reduce((m, f) => (frame >= f ? Math.max(m, 1 - (frame - f) / 10) : m), 0);
	c = {...c, p: [c.p[0] + Math.sin(frame * 2.7) * 0.06 * shake, c.p[1] + Math.cos(frame * 3.3) * 0.05 * shake, c.p[2]]};

	const set: 'street' | 'city' | 'space' | 'galaxy' = shot === 'city' || shot === 'power' ? 'city' : shot === 'space' || shot === 'aliens' ? 'space' : shot === 'galaxy' ? 'galaxy' : 'street';

	/* ── street state ── */
	const pop1 = span(frame, at('hook', 'machine', 1) - 2, 8);
	const popBoth = span(frame, at('both', 'four') - 6, 8);
	const lunchK = shot === 'lunch' ? Math.pow(span(frame, cues.lunch + 4, next - cues.lunch - 4), 1.8) : 0;
	const crowdCount = ['hook', 'chew', 'both'].includes(shot) ? 0 : shot === 'lunch' ? lerp(0, 60, span(frame, cues.lunch, 12)) + lunchK * street.length : street.length;
	const soldOut = shot === 'empty' || shot === 'restock' || shot === 'owe' || shot === 'last' || shot === 'loop';
	const flash = soldOut && shot === 'empty' ? (Math.floor(frame / 6) % 2 ? 1 : 0.35) : 1;

	/* you */
	let youPose: Pose = POSES.stand;
	let youFace: Face = 'neutral';
	let youRight: React.ReactNode = null;
	if (shot === 'hook' || shot === 'loop') {
		const ins = shot === 'loop' ? 1 : 1 - span(frame, at('hook', 'gives'), 6);
		youPose = shot === 'loop' ? insertPose : poseAt(frame, [[0, insertPose], [at('hook', 'gives'), POSES.shocked], [at('hook', 'genius') - 4, POSES.smug]], 6);
		youFace = frame >= at('hook', 'genius') - 4 && shot === 'hook' ? 'smug' : shot === 'loop' ? 'worried' : 'shocked';
		youRight = ins > 0.5 ? <group position={[0, -0.05, 0.04]} rotation={[0, 0, Math.PI / 2]}><Banknote scale={0.9} /></group> : null;
	} else if (shot === 'chew') {
		youPose = POSES.smug;
		youFace = 'smug';
	} else if (shot === 'both') {
		youPose = insertPose;
		youFace = 'happy';
	} else if (shot === 'lunch' || shot === 'street') {
		youPose = lookUp;
		youFace = 'shocked';
	} else if (shot === 'restock') {
		youPose = {...POSES.give, rArm: {fwd: 1.2, out: 0.2, bend: 0.4}};
		youFace = 'worried';
	} else if (shot === 'owe') {
		youPose = POSES.panic;
		youFace = 'shocked';
	} else if (shot === 'last') {
		youPose = holdNote;
		youFace = 'worried';
		youRight = <group position={[0, -0.04, 0.05]} rotation={[0, 0, Math.PI / 2]}><Banknote scale={1.2} /></group>;
	} else if (shot === 'empty' || shot === 'eat' || shot === 'stars' || shot === 'dark') {
		youPose = POSES.worried;
		youFace = 'worried';
	}
	const showYou = set === 'street' && shot !== 'gum' && shot !== 'alienpay';

	/* Chewbert */
	const chewFrozen = shot === 'dark' && frame >= at('dark', 'stops');
	const chewbertMouth = shot === 'stars' ? (
		<group rotation={[-1.2, 0, 0]} scale={0.11}>
			<VendingMachine lit={0.6} />
		</group>
	) : null;

	/* neighbor's machine drops from the sky */
	const gumK = ease.in(span(frame, at('gum', 'got') - 2, 8));

	/* alien buys one, the saucer beams it up */
	const apPop = span(frame, at('alienpay', 'they') - 4, 7);
	const apBeam = span(frame, at('alienpay', 'machine') + 2, 14);

	/* restock note falls into your hands */
	const noteK = span(frame, cues.restock, 16);

	/* sky */
	const skyHex = set === 'space' || set === 'galaxy' ? '#03040A' : night ? (shot === 'dark' ? '#060914' : '#0B1230') : shot === 'city' ? '#F3A867' : '#F5C38A';
	const powerOff = shot === 'power' ? span(frame, at('power', 'dark') - 2, 4) : 0;
	const cityLights = shot === 'city' ? 0.75 : 0.75 * (1 - powerOff);
	const citySky = shot === 'power' ? '#' + new THREE.Color('#F3A867').lerp(new THREE.Color('#0A1028'), Math.min(1, span(frame, cues.power, 10) * 0.5 + powerOff * 0.5)).getHexString() : skyHex;
	const dim = set === 'space' || set === 'galaxy' ? 0.55 : night ? (shot === 'dark' ? 0.18 : 0.28) : shot === 'power' ? lerp(0.9, 0.25, powerOff) : 0.95;

	return (
		<Stage3D lowPoly far={set === 'galaxy' || set === 'city' ? 600 : 300} width={width} height={height} camera={{position: c.p, target: c.t, fov: c.fov}} look="day" sky={set === 'city' ? citySky : skyHex} ground={set === 'city' ? '#6E6A64' : night ? '#2A3A2A' : '#7FBF5E'} floor={set === 'space' || set === 'galaxy' ? 0 : 260} fogNear={set === 'city' ? 120 : set === 'galaxy' || set === 'space' ? 600 : 40} fogFar={set === 'city' ? 420 : set === 'galaxy' || set === 'space' ? 1600 : 180} dim={dim}>
			{set === 'street' ? (
				<group>
					<StreetSet frame={frame} night={night} crowd={street} count={crowdCount} crowdColor={soldOut ? '#FF4A4A' : undefined} glow={flash} />
					{/* the original row of machines, fully modelled */}
					<group position={M0}>
						<VendingMachine lit={night ? flash : 0.6} empty={soldOut} soldOut={soldOut && flash > 0.5} dropOpen={shot === 'hook' ? pop1 : shot === 'both' ? popBoth : 0} />
					</group>
					{pop1 > 0 || shot !== 'hook' ? (
						<group position={shot === 'hook' && pop1 < 1 ? arc([M0[0] - 0.1, 0.3, M0[2] + 0.5], ROW[1]!, 0.9, pop1) : ROW[1]!} scale={shot === 'hook' ? lerp(0.15, 1, ease.back(pop1)) : 1}>
							<VendingMachine lit={night ? flash : 0.6} empty={soldOut} soldOut={soldOut && flash > 0.5} />
							<group position={[0, 0.95, 0]}>
								<Swoosh r={1.05} frame={frame} k={shot === 'hook' ? swooshK(frame, at('hook', 'machine', 1) - 2, 12) : 0} />
							</group>
						</group>
					) : null}
					{shot !== 'hook' && shot !== 'chew' && (shot !== 'both' || popBoth > 0)
						? [2, 3].map((i) => {
								const from: Vec3 = i === 2 ? [M0[0] - 0.1, 0.3, M0[2] + 0.5] : [ROW[1]![0] - 0.1, 0.3, ROW[1]![2] + 0.5];
								const kk = shot === 'both' ? popBoth : 1;
								return (
									<group key={i} position={kk < 1 ? arc(from, ROW[i]!, 1.1, kk) : ROW[i]!} scale={lerp(0.15, 1, ease.back(kk))}>
										<VendingMachine lit={night ? flash : 0.6} empty={soldOut} soldOut={soldOut && flash > 0.5} />
										<group position={[0, 0.95, 0]}>
											<Swoosh r={1.05} frame={frame + i * 7} k={shot === 'both' ? swooshK(frame, at('both', 'four') - 6, 12) : 0} />
										</group>
									</group>
								);
							})
						: null}
					{showYou ? <You p={shot === 'street' ? [YOU[0], 0, YOU[2]] : YOU} facing={shot === 'owe' || shot === 'last' || shot === 'restock' ? YOU_FACING + 2.0 : YOU_FACING} pose={youPose} face={youFace} frame={frame} right={youRight} /> : null}
					{shot !== 'gum' && shot !== 'alienpay' && shot !== 'empty' ? (
						<group position={CHEW} rotation={[0, shot === 'stars' || shot === 'dark' || shot === 'chew' ? 0.25 : -2.3, 0]}>
							<Chewbert frame={chewFrozen ? at('dark', 'stops') : frame} chewing={!chewFrozen} face={chewFrozen ? 'shocked' : shot === 'stars' ? 'smug' : undefined} mouth={chewbertMouth} headTilt={shot === 'chew' ? Math.sin(frame * 0.5) * 0.08 : 0} />
						</group>
					) : null}
					{shot === 'stars'
						? [0, 1, 2, 3, 4].map((i) => {
								const s = ease.back(span(frame, at('stars', 'five') - 4 + i * 2, 5));
								return s > 0 ? (
									<mesh key={i} position={[CHEW[0] - 0.28 + i * 0.14, 1.12 + Math.sin(i * 1.3) * 0.03, CHEW[2] + 0.35]} rotation={[Math.PI / 2, 0, 0]} scale={s * 0.6}>
										<cylinderGeometry args={[0.11, 0.11, 0.03, 5]} />
										<meshBasicMaterial color="#FFD400" toneMapped={false} />
									</mesh>
								) : null;
							})
						: null}
					{/* the neighbor */}
					{shot === 'gum' ? (
						<group>
							<Character position={[NEIGHBOR_HOUSE[0] - 0.4, 0, 0.6]} facing={0.2} outfit="worker" hair="cap" hairColor="#8A3B2B" pose={gumK >= 1 ? POSES.shocked : {...POSES.stand, rArm: {fwd: 1.0, out: 0.2, bend: 0.4}}} expression={gumK >= 1 ? 'shocked' : 'happy'} blink={frame % 66 < 3} />
							<group position={[NEIGHBOR_HOUSE[0] + 0.5, lerp(14, 0, gumK), 1.9]} rotation={[0, -0.3, gumK < 1 ? 0.2 : 0]}>
								<VendingMachine lit={0.6} />
								<group position={[0, 0.95, 0]}>
									<Swoosh r={1.1} frame={frame} k={swooshK(frame, at('gum', 'got') - 2, 14)} tilt={1.3} />
								</group>
							</group>
							<group position={[NEIGHBOR_HOUSE[0] + 1.6, 0, 2.2]} scale={[1, gumK >= 1 ? 0.25 : 1, 1]}>
								<Mailbox p={[0, 0, 0]} />
							</group>
						</group>
					) : null}
					{/* aliens */}
					{shot === 'alienpay' || shot === 'eat' ? (
						<group position={[0.9, 7.5 + Math.sin(frame * 0.08) * 0.15, 6.2]}>
							<Saucer frame={frame} beam={shot === 'alienpay' ? Math.max(apBeam > 0 ? 1 : 0, 0) : 0} />
						</group>
					) : null}
					{shot === 'alienpay' ? (
						<group>
							<Alien p={YOU} facing={YOU_FACING} pose={apPop > 0 ? POSES.cheer : insertPose} face="happy" frame={frame} right={apPop > 0 ? null : <group position={[0, -0.05, 0.04]} rotation={[0, 0, Math.PI / 2]}><Banknote scale={0.9} /></group>} />
							{apPop > 0 ? (
								<group position={apBeam > 0 ? [0.9, lerp(0, 6.6, ease.in(apBeam)), 6.2] : arc([M0[0] - 0.1, 0.3, M0[2] + 0.5], [0.9, 0, 6.2], 0.9, apPop)} rotation={[0, apBeam * 3, 0]} scale={lerp(0.15, 1, ease.back(apPop)) * lerp(1, 0.4, apBeam)}>
									<VendingMachine lit={1} />
									<group position={[0, 0.95, 0]}>
										<Swoosh r={1.05} frame={frame} k={swooshK(frame, at('alienpay', 'they') - 4, 30)} />
									</group>
								</group>
							) : null}
						</group>
					) : null}
					{shot === 'eat'
						? [
								[-0.2, 0, 6.6, 0.6],
								[2.0, 0, 7.4, -0.4],
								[0.6, 0, 7.8, 0.1],
							].map(([x, y, z, f], i) => (
								<Alien key={i} p={[x!, y!, z!]} facing={f!} pose={Math.sin(frame * 0.5 + i) > 0 ? eatPose : POSES.stand} frame={frame + i * 9} right={<ChipBag tone={i} />} />
							))
						: null}
					{/* the restock bill */}
					{shot === 'restock' || shot === 'owe' ? (
						<group position={shot === 'restock' && noteK < 1 ? [YOU[0] + 0.35 + Math.sin(frame * 0.4) * 0.3, lerp(4, 1.25, noteK), YOU[2] + 0.45] : [YOU[0] + 0.35, 1.0, YOU[2] + 0.4]} rotation={[noteK < 1 ? Math.sin(frame * 0.5) * 0.6 : -0.3, 0.5, noteK < 1 ? frame * 0.2 : 0]}>
							<Paper text="RESTOCK" scale={0.9} />
						</group>
					) : null}
				</group>
			) : null}

			{set === 'city' ? (
				<group>
					{city.towers.map((t, i) => (
						<group key={i} position={t.p} scale={10}>
							<Skyscraper height={t.h} lights={cityLights} frame={frame} seed={t.seed} />
						</group>
					))}
					<MachineCrowd points={city.pts} glow={shot === 'power' ? lerp(0.35, 1, powerOff) : 0.35} />
				</group>
			) : null}

			{set === 'space' ? (
				<group>
					<Stars count={700} radius={140} />
					<group scale={6} rotation={[0.3, frame * 0.004, 0]}>
						<Planet spin={0} />
					</group>
					<EarthGlow />
					{shot === 'aliens' ? (
						<group position={v3([40, 8, 10], [7.2, 2.2, 4.5], ease.out(span(frame, cues.aliens, 14)))} rotation={[0.25, frame * 0.05, -0.1]}>
							<Saucer frame={frame} />
							<Swoosh r={2.0} frame={frame} k={swooshK(frame, cues.aliens, 16)} tilt={0} spin={0.5} />
						</group>
					) : null}
				</group>
			) : null}

			{set === 'galaxy' ? (
				<group rotation={[0, frame * 0.004, 0]}>
					<Stars count={900} radius={150} />
					<MachineCrowd points={galaxy.pts} rot={galaxy.rot} scale={0.9} glow={1} />
					<mesh>
						<sphereGeometry args={[2.4, 24, 16]} />
						<meshBasicMaterial color="#BFF0FF" toneMapped={false} />
					</mesh>
				</group>
			) : null}
		</Stage3D>
	);
};

/** Earth's night side glowing machine-blue: a shell of points over the land. */
const EarthGlow: React.FC = () => {
	const geo = useMemo(() => {
		const n = 2600;
		const p = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			const u = random(`eu${i}`) * 2 - 1;
			const t = random(`et${i}`) * Math.PI * 2;
			const r = 6.08;
			const s = Math.sqrt(1 - u * u);
			p[i * 3] = Math.cos(t) * s * r;
			p[i * 3 + 1] = u * r;
			p[i * 3 + 2] = Math.sin(t) * s * r;
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(p, 3));
		return g;
	}, []);
	return (
		<group>
			<points geometry={geo}>
				<pointsMaterial color="#7FE0FF" size={0.16} sizeAttenuation toneMapped={false} />
			</points>
			<mesh scale={6.5}>
				<sphereGeometry args={[1, 32, 20]} />
				<meshBasicMaterial color="#5FCBFF" transparent opacity={0.26} toneMapped={false} depthWrite={false} />
			</mesh>
		</group>
	);
};
