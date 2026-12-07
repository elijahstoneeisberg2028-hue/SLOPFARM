/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #8 "Your Bitcoin Password Was on a Banana" (bright day look, one dark scene).
 * Sets; every shot is keyed to a word of the narration (samples/banana/timeline.json).
 *   x = 0     your living room: you, the banana, the monkey (side table), the translator and lawyer monkeys,
 *             the 2010 price board (callback to #3), the desk + laptop for the 3 a.m. scene
 *   x = 25    outside your house: the banana truck and the 9,000 bananas
 *   x = 45    the monkey's banana throne
 *   y = 400   space: the planet turns yellow
 * Generic figures only (no real people, brands, exchanges or places).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, type Pose} from '../kit/Characters3D';
import {House} from '../kit/Buildings3D';
import {Laptop, PriceBoard, Puff} from '../kit/Retro3D';
import {Couch, PriceTag} from '../kit/Home3D';
import {Briefcase} from '../kit/Money3D';
import {Sunglasses} from '../kit/Comedy3D';
import {FloorLamp, Parlour, Planet, Stars} from '../kit/Grandma3D';
import {Banana, BananaHeap, BananaThrone, BananaTruck, Monkey, type MonkeyArm, type MonkeyFace} from '../kit/Banana3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'h2', 'eat', 'buy', 'talk', 'law', 'bill', 'owe', 'dark', 'buys', 'every', 'fact', 'lp', 'lp2'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	h2: cueOf(tl, 'hook', 'you'),
	eat: cueOf(tl, 'eat'),
	buy: cueOf(tl, 'buy'),
	talk: cueOf(tl, 'talk'),
	law: cueOf(tl, 'lawyer'),
	bill: cueOf(tl, 'bill'),
	owe: cueOf(tl, 'owe'),
	dark: cueOf(tl, 'dark'),
	buys: cueOf(tl, 'buys'),
	every: cueOf(tl, 'every'),
	fact: cueOf(tl, 'fact'),
	lp: cueOf(tl, 'loop'),
	lp2: cueOf(tl, 'loop', 'write'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');

export const DARK: Partial<Record<Shot, number>> = {dark: 1, buys: 0.8};

// ── sets ──
const HERO_TOP = '#3FA7F5';
const HERO: Vec3 = [0, 0, 0.4];
const SIDE: Vec3 = [0.85, 0, 0.35]; // side table the monkey sits on (0.5 m)
const DESK: Vec3 = [-1.3, 0, -1.0]; // desk top 0.75 m
const OUT = 25;
const THRONE = 45;
const S: Vec3 = [0, 400, 0];
const SP = (x: number, y: number, z: number): Vec3 => [S[0] + x, S[1] + y, S[2] + z];

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const MED = cam([0.4, 1.45, 3.5], [0.4, 1.3, 0], 44);
const CAMS: Record<Shot, Cam> = {
	h1: MED,
	h2: cam([0.34, 1.45, 2.15], [0.31, 1.4, 1.0], 30),
	eat: cam([0.75, 1.15, 2.3], [0.75, 1.0, 0.3], 40),
	buy: MED,
	talk: cam([0.3, 1.25, 3.5], [0.3, 1.0, 0.3], 52),
	law: cam([0.15, 1.15, 2.7], [0.2, 0.95, 0.5], 46),
	bill: cam([0.3, 1.25, 3.5], [0.3, 1.0, 0.3], 52),
	owe: cam([OUT + 0.3, 2.0, 12.5], [OUT + 0.3, 1.6, 0], 50),
	dark: cam([DESK[0] + 0.05, 1.05, DESK[2] + 1.55], [DESK[0], 1.2, DESK[2] - 0.15], 36),
	buys: cam([DESK[0], 1.95, DESK[2] - 0.75], [DESK[0], 0.98, DESK[2] + 0.28], 34),
	every: cam(SP(0, 1.5, 23), SP(0, 0.5, 0), 44),
	fact: cam([THRONE, 1.45, 3.0], [THRONE, 1.3, 0], 42),
	lp: MED,
	lp2: MED,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const holdUp: Pose = {...POSES.stand, rArm: {fwd: 1.3, out: 0.1, bend: 0.3}, lArm: {fwd: 0.1, out: 0.1, bend: 0.2}, head: {turn: 0.15, tilt: 0.12}};
const writing: Pose = {...POSES.stand, rArm: {fwd: 0.95, out: 0.05, bend: 1.0}, lArm: {fwd: 0.95, out: 0.05, bend: 1.0}, head: {turn: 0, tilt: 0.3}, spine: 0.08};
const shrug: Pose = {...POSES.stand, lArm: {fwd: 0.3, out: 0.7, bend: 1.4}, rArm: {fwd: 0.3, out: 0.7, bend: 1.4}, head: {turn: 0, tilt: 0.15}};
const PASSWORD = 'p4ssw0rd!';

const Marker: React.FC = () => (
	<mesh rotation={[0.4, 0, 0]}>
		<cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
		<meshStandardMaterial color="#111" roughness={0.5} />
	</mesh>
);
const Shades: React.FC = () => (
	<group position={[0, 0.03, -0.0]} scale={1.15}>
		<Sunglasses />
	</group>
);
const glow = new THREE.Color('#7FD3FF');

export const Banana3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	const earthAt = cueOf(tl, 'every', 'earth');
	let c = push(CAMS[shot], shot === 'dark' ? ease.inOut(k) : ease.out(k), shot === 'dark' ? 0.3 : shot === 'h2' ? 0.08 : 0.1);
	const shake = shot === 'every' && frame >= earthAt ? Math.max(0, 1 - (frame - earthAt) / 16) * 1.0 : shot === 'owe' ? Math.max(0, 1 - local / 14) * 0.4 : shot === 'eat' ? Math.max(0, 1 - local / 8) * 0.3 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};

	const dark = DARK[shot] ?? 0;
	const space = shot === 'every';
	const inRoom = !['owe', 'every', 'fact'].includes(shot);

	// ── hero ──
	let hPose: Pose = POSES.stand;
	let hFace: Face = 'happy';
	let hFacing = 0.1;
	const hRight: React.ReactNode = null;
	let hLeft: React.ReactNode = null;
	const showHero = inRoom && shot !== 'dark' && shot !== 'buys' && shot !== 'eat';
	let hPos: Vec3 = HERO;
	if (shot === 'h1' || shot === 'h2' || shot === 'lp2') {
		hPose = holdUp;
		hFace = shot === 'lp2' ? 'smug' : 'happy';
	} else if (shot === 'lp') {
		hPose = writing;
		hFace = 'neutral';
		hLeft = <Marker />;
	} else if (shot === 'eat') {
		hPose = POSES.shocked;
		hFace = 'shocked';
		hFacing = 0.5;
	} else if (shot === 'buy') {
		hPose = POSES.smug;
		hFace = 'smug';
		hFacing = 0.35;
	} else if (shot === 'talk' || shot === 'law') {
		hPos = [-0.5, 0, 0.3];
		hPose = shot === 'talk' ? shrug : POSES.worried;
		hFace = shot === 'talk' ? 'neutral' : 'worried';
		hFacing = 0.55;
	} else if (shot === 'bill') {
		hPos = [-0.5, 0, 0.3];
		hPose = POSES.shocked;
		hFace = 'shocked';
		hFacing = 0.55;
	}

	// ── the monkey (on the side table) ──
	let mArmL: MonkeyArm = {fwd: 0.2, out: 0.2};
	let mArmR: MonkeyArm = {fwd: 0.2, out: 0.2};
	let mFace: MonkeyFace = 'neutral';
	let mTurn = -0.6;
	let mTilt = -0.25;
	let mRight: React.ReactNode = null;
	const eatT = shot === 'eat' ? span(local, 2, 26) : 0;
	if (shot === 'h1' || shot === 'h2' || shot === 'lp' || shot === 'lp2') {
		mFace = shot === 'lp2' ? 'smug' : 'neutral';
		mTurn = -0.7;
		mTilt = -0.35;
	} else if (shot === 'eat') {
		mArmR = {fwd: 1.55, out: -0.45};
		mArmL = {fwd: 1.55, out: -0.45};
		mFace = 'chewing';
		mTurn = 0;
		mTilt = 0;
	} else if (shot === 'buy') {
		mFace = 'smug';
		mTurn = 0.2;
		mTilt = -0.05;
	} else if (shot === 'talk' || shot === 'law' || shot === 'bill') {
		mArmL = {fwd: 1.2, out: -0.55};
		mArmR = {fwd: 1.2, out: -0.55};
		mFace = 'smug';
		mTurn = 0.5;
		mTilt = -0.15;
	}
	const monkeyOnSide = inRoom && shot !== 'dark' && shot !== 'buys';

	// translator + lawyer
	const transIn = shot === 'talk' ? ease.back(span(frame, cueOf(tl, 'talk', 'translator'), 8)) : shot === 'law' || shot === 'bill' ? 1 : 0;
	const lawIn = shot === 'bill' ? ease.back(span(local, 0, 8)) : 0;

	// typing
	const typing = shot === 'dark' ? Math.max(0, Math.sin(frame * 1.6)) : shot === 'buys' ? Math.max(0, Math.sin(frame * 2.2)) * (1 - span(frame, cueOf(tl, 'buys', 'buys'), 4)) : 0;
	const typingL = shot === 'dark' ? Math.max(0, Math.sin(frame * 1.6 + 2)) : 0;
	const ordered = shot === 'buys' && frame >= cueOf(tl, 'buys', 'bananas');

	// banana truck
	const truckT = shot === 'owe' ? ease.out(span(local, 0, 16)) : 0;
	const tipT = shot === 'owe' ? ease.inOut(span(local, 14, 14)) : 0;
	const heapT = shot === 'owe' ? ease.out(span(local, 20, 18)) : 0;

	// planet turns yellow
	const yellow = shot === 'every' ? ease.inOut(span(frame, cues.every + 3, 14)) : 0;

	return (
		<Stage3D
			width={width}
			height={height}
			camera={c}
			look="day"
			dim={space ? 1 : inRoom ? (dark ? 0.08 : 0.85) : 1}
			sky={space ? '#05060F' : dark ? '#121320' : '#BFE3F2'}
			fogNear={space ? 400 : 40}
			fogFar={space ? 900 : 120}
			floor={320}
		>
			{/* ── living room ── */}
			<Parlour width={6.4} depth={5} height={3.1} portrait="MY BITCOIN ₿" />
			<group position={[1.35, 0, -1.6]}>
				<FloorLamp on={inRoom ? (dark ? 0.15 : 0.5) : 0} />
			</group>
			<group position={[1.9, 0, -1.2]} rotation={[0, -0.25, 0]}>
				<Couch width={2.0} />
			</group>
			<group position={[-0.75, 0, -2.0]} scale={0.8}>
				<PriceBoard lines={['BOUGHT 2010', 'BITCOIN 8¢']} colors={['#FFFFFF', '#FFD400']} />
			</group>
			{/* side table */}
			<mesh position={[SIDE[0], 0.25, SIDE[2]]} castShadow receiveShadow>
				<boxGeometry args={[0.5, 0.5, 0.45]} />
				<meshStandardMaterial color="#8A5A3A" roughness={0.7} />
			</mesh>
			{monkeyOnSide ? (
				<group position={[SIDE[0], 0.5, SIDE[2]]} rotation={[0, -0.35, 0]}>
					<Monkey sit lArm={mArmL} rArm={mArmR} face={mFace} headTurn={mTurn} headTilt={mTilt} frame={frame} blink={frame % 80 < 3} rightHand={mRight} />
					{shot === 'buy' ? (
						<group position={[0.2, 0.62, 0.12]} rotation={[0, 0.2, 0]} scale={0.32}>
							<PriceTag text="$2,000,000" frame={frame} />
						</group>
					) : null}
				</group>
			) : null}
			{shot === 'h1' || shot === 'h2' || shot === 'lp' || shot === 'lp2' ? (
				<group position={shot === 'lp' ? [0.12, 1.05, 0.95] : [0.3, 1.33, 1.02]} rotation={[shot === 'lp' ? -0.6 : 0, 0.1, 0]} scale={2.2}>
					<Banana text={shot === 'lp' && span(local, 6, 20) < 0.5 ? ' ' : PASSWORD} />
				</group>
			) : null}
			{shot === 'eat' ? (
				<group position={[0.86, 0.95, 0.66]} rotation={[0, -0.35, 0.1]} scale={1.4}>
					<Banana bitten={eatT} text={PASSWORD} />
				</group>
			) : null}
			{showHero ? <Character position={hPos} facing={hFacing} outfit="generic" top={HERO_TOP} hair="short" pose={hPose} expression={hFace} rightHand={hRight} leftHand={hLeft} blink={frame % 75 < 3} /> : null}

			{/* translator (tiny suit + headphones) and lawyer (grey suit + glasses + briefcase) */}
			{transIn > 0 ? (
				<group position={[shot === 'bill' ? 0.05 : 0.25, 0, 0.95]} rotation={[0, -0.6, 0]} scale={transIn}>
					<Monkey outfit="translator" headphones lArm={{fwd: 0.2, out: 0.2}} rArm={shot === 'law' ? {fwd: 1.9, out: -0.3} : {fwd: 0.3, out: 0.2}} face={shot === 'law' ? 'neutral' : 'happy'} headTurn={shot === 'law' ? 0.6 : 0} frame={frame} blink={(frame + 20) % 70 < 3} />
				</group>
			) : null}
			{lawIn > 0 ? (
				<group position={[0.55, 0, 1.25]} rotation={[0, -0.75, 0]} scale={lawIn}>
					<Monkey
						outfit="lawyer"
						lArm={{fwd: 0.15, out: 0.1}}
						rArm={{fwd: 1.3, out: 0.1}}
						face="smug"
						frame={frame}
						leftHand={
							<group rotation={[Math.PI / 2, 0, 0]} scale={0.45}>
								<Briefcase cash={false} />
							</group>
						}
						rightHand={
							<mesh rotation={[0, 0, 0]} position={[0, -0.02, 0.06]}>
								<planeGeometry args={[0.16, 0.22]} />
								<meshStandardMaterial color="#FFFFFF" side={THREE.DoubleSide} />
							</mesh>
						}
					/>
				</group>
			) : null}

			{/* desk + laptop (3 a.m.) */}
			<mesh position={[DESK[0], 0.37, DESK[2]]} castShadow receiveShadow>
				<boxGeometry args={[1.0, 0.74, 0.7]} />
				<meshStandardMaterial color="#6B4A30" roughness={0.7} />
			</mesh>
			{shot === 'dark' || shot === 'buys' ? (
				<>
					<group position={[DESK[0], 0.75, DESK[2] - 0.22]}>
						<Monkey sit lArm={{fwd: 0.95 + 0.15 * typingL, out: -0.15}} rArm={{fwd: 0.95 + 0.15 * typing, out: -0.15}} face={ordered ? 'smug' : 'neutral'} headTilt={0.25} frame={frame} blink={false} />
					</group>
					<group position={[DESK[0], 0.75, DESK[2] + 0.15]} rotation={[0, Math.PI, 0]} scale={1.4}>
						<Laptop screen={ordered ? ['ORDER', 'CONFIRMED 🍌'] : ['PASSWORD:', '•••••••••']} />
					</group>
					<pointLight position={[DESK[0], 1.05, DESK[2] + 0.05]} intensity={4} distance={2.5} decay={1.5} color={glow} />
				</>
			) : null}

			{/* ── outside: the banana truck ── */}
			{shot === 'owe' ? (
				<>
					<group position={[OUT, 0, -7]} scale={3}>
						<House lightsOn={0.3} frame={frame} />
					</group>
					<group position={[lerp(OUT + 9, OUT + 1.9, truckT), 0, 0.4]} rotation={[0, 0, 0]}>
						<BananaTruck tip={tipT} />
					</group>
					<group position={[OUT - 0.6, 0, 0.2]}>
						<BananaHeap width={2.8} depth={2.6} maxHeight={1.3} level={Math.max(0.05, heapT)} count={130} seed="owe" />
					</group>
					<Character position={[OUT - 1.0, 0, 3.8]} facing={0.45} outfit="generic" top={HERO_TOP} hair="short" pose={POSES.panic} expression="shocked" blink={frame % 75 < 3} />
				</>
			) : null}

			{/* ── the throne ── */}
			{shot === 'fact' ? (
				<>
					<group position={[THRONE, 0, -1.2]}>
						<BananaHeap width={9} depth={4} maxHeight={1.6} count={160} seed="hall" />
					</group>
					<group position={[THRONE, 0, 0]}>
						<BananaThrone />
					</group>
					<group position={[THRONE, 0.68, 0.05]} scale={1.6}>
						<Monkey sit crown face="smug" lArm={{fwd: 0.5, out: 0.5}} rArm={{fwd: 2.2, out: -0.2}} frame={frame} shades={<Shades />} rightHand={<group rotation={[0, Math.PI / 2, 0]} scale={1.2}><Banana /></group>} />
					</group>
				</>
			) : null}

			{/* ── space ── */}
			{space ? (
				<group position={S}>
					<Stars count={700} radius={140} />
					<group scale={6}>
						<Planet spin={frame * 0.004} />
					</group>
					{yellow > 0 ? (
						<mesh scale={6.03}>
							<sphereGeometry args={[1, 40, 28]} />
							<meshStandardMaterial color="#FFD43B" roughness={0.6} transparent opacity={yellow} />
						</mesh>
					) : null}
					{frame >= earthAt ? (
						<group position={[0, 0, 6.5]}>
							<Puff t={span(frame, earthAt, 18)} size={3} seed="earth" />
						</group>
					) : null}
				</group>
			) : null}
		</Stage3D>
	);
};

