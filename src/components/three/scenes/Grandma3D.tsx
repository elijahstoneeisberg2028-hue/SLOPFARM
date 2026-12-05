/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #7 "You Skipped 50 Million Birthdays" (bright day look, one dark scene).
 * Sets; every shot is keyed to a word of the narration (samples/grandma/timeline.json).
 *   x = 0     grandma's house: you, the TIME WASH 3000 (callback to #3), grandma with the birthday card
 *   x = 9     the mountain of birthday cards
 *   x = 30    grandma's parlour: the rocking chair, the lamp, the storm, the pinching
 *   x = 60    the field where your cheek gets its own zip code
 *   y = 400   space: the planet, the mail-truck rings, the cheek moon and a satellite
 * Generic figures only (no real people, brands, postal services or places).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, walkPose, type Pose} from '../kit/Characters3D';
import {House} from '../kit/Buildings3D';
import {Lightning, Puff, TimeMachine} from '../kit/Retro3D';
import {BirthdayCard, BirthdayPile, Cheek, FloorLamp, Knitting, Parlour, Planet, RockingChair, Satellite, Stars, TruckRing, ZipSign} from '../kit/Grandma3D';
import {Banknote} from '../kit/Money3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'm1', 'm2', 'ml', 'cd', 'al', 'wt', 'ow', 'ck', 'p1', 'p2', 'p3', 'p4', 'p5', 'sg', 'fc', 'lp', 'lp2'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	m1: cueOf(tl, 'math'),
	m2: cueOf(tl, 'math', 'so'),
	ml: cueOf(tl, 'mail'),
	cd: cueOf(tl, 'cards'),
	al: cueOf(tl, 'alive'),
	wt: cueOf(tl, 'wait'),
	ow: cueOf(tl, 'owe'),
	ck: cueOf(tl, 'crack'),
	p1: cueOf(tl, 'p1'),
	p2: cueOf(tl, 'p2'),
	p3: cueOf(tl, 'p3'),
	p4: cueOf(tl, 'p4'),
	p5: cueOf(tl, 'p5'),
	sg: cueOf(tl, 'surg'),
	fc: cueOf(tl, 'face'),
	lp: cueOf(tl, 'loop'),
	lp2: cueOf(tl, 'loop', 'so'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');

/** How dark each shot is (the dramatic reveal). */
export const DARK: Partial<Record<Shot, number>> = {al: 1, wt: 1, fc: 0.45};

// ── sets ──
const HERO_TOP = '#3FA7F5';
const GRAN_HAIR = '#E6E6EC';
const HERO: Vec3 = [0, 0, 0.6];
const GRAN: Vec3 = [-0.72, 0, 0.62];
const MACHINE: Vec3 = [0.95, 0, 0.3];
const PILE: Vec3 = [9, 0, -1.6];
const P = 30;
const CHAIR: Vec3 = [P, 0, -0.6];
const OUT = 60;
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

const HOUSE_MED = cam([0.4, 1.5, 4.6], [0.4, 1.3, 0], 46);
const GIVE = cam([-0.3, 1.5, 3.7], [-0.3, 1.35, 0.3], 44);
const CAMS: Record<Shot, Cam> = {
	h1: HOUSE_MED,
	m1: GIVE,
	m2: cam([0.45, 1.5, 4.2], [0.45, 1.3, 0], 46),
	ml: cam(SP(0, 2.5, 25), SP(0, 1.0, 0), 46),
	cd: cam([PILE[0] + 0.7, 1.75, 5.3], [PILE[0] + 0.5, 1.9, -1], 48),
	al: cam([P + 0.25, 1.35, 3.4], [P, 1.15, -0.6], 44),
	wt: cam([P + 0.1, 0.5, 1.45], [P, 1.3, -0.6], 42),
	ow: cam([P + 0.05, 1.5, 3.8], [P + 0.05, 1.25, -0.2], 46),
	ck: cam([P - 0.3, 1.5, 1.55], [P - 0.45, 1.42, -0.3], 38),
	p1: cam([P - 0.1, 1.6, 2.5], [P - 0.15, 1.5, 0.1], 40),
	p2: cam([P - 0.05, 1.55, 2.9], [P - 0.05, 1.35, 0.1], 44),
	p3: cam([P - 0.55, 1.55, 4.6], [P - 0.55, 1.2, 0.1], 48),
	p4: cam([OUT - 3.4, 5.0, 17], [OUT - 3.4, 4.6, -1], 52),
	p5: cam(SP(2.4, 2.5, 25), SP(2.4, 2.2, 0), 50),
	sg: cam([0.1, 1.6, 2.6], [0.05, 1.5, 0.4], 40),
	fc: cam([-0.5, 1.62, 1.75], [-0.68, 1.52, 0.5], 36),
	lp: GIVE,
	lp2: HOUSE_MED,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const pinch: Pose = {...POSES.stand, rArm: {fwd: 1.4, out: 0.18, bend: 0.3}, lArm: {fwd: 0.35, out: 0.1, bend: 0.9}, spine: 0.1, head: {turn: 0, tilt: 0.05}};
const twoPinch: Pose = {...POSES.stand, rArm: {fwd: 1.25, out: 0.38, bend: 0.75}, lArm: {fwd: 1.25, out: 0.38, bend: 0.75}, spine: 0.06, head: {turn: 0, tilt: -0.05}};
const knit: Pose = {...POSES.sit, rArm: {fwd: 0.85, out: 0.12, bend: 1.25}, lArm: {fwd: 0.85, out: 0.12, bend: 1.25}, head: {turn: 0, tilt: 0.2}};
const knuckles = (frame: number): Pose => ({...POSES.stand, rArm: {fwd: 1.0, out: 0.05, bend: 1.45 + 0.12 * Math.sin(frame * 1.3)}, lArm: {fwd: 1.0, out: 0.05, bend: 1.45 + 0.12 * Math.sin(frame * 1.3 + 1)}, spine: 0.05, head: {turn: 0, tilt: -0.1}});
const pressPose: Pose = {...POSES.point, rArm: {fwd: 1.0, out: 0.35, bend: 0.4}, head: {turn: 0.45, tilt: 0.1}};
const holdUp: Pose = {...POSES.stand, rArm: {fwd: 2.4, out: 0.2, bend: 0.4}, lArm: {fwd: 0.1, out: 0.1, bend: 0.2}, head: {turn: 0, tilt: -0.15}};

/** The cheek on your face (head space); r = cheek radius in metres. */
const HeroCheek: React.FC<{r: number; squish?: number}> = ({r, squish = 0}) =>
	r <= 0 ? null : (
		<group position={[-(0.085 + r * 0.72), -0.045 - r * 0.38, 0.045]} scale={r}>
			<Cheek squish={squish} />
		</group>
	);
const Bandage: React.FC = () => (
	<group position={[-0.115, -0.04, 0.07]} rotation={[0, -0.9, 0.5]}>
		<mesh>
			<boxGeometry args={[0.09, 0.03, 0.006]} />
			<meshStandardMaterial color="#F2D3B0" roughness={0.8} />
		</mesh>
	</group>
);
const glintMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#FFFFFF'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
const Glint: React.FC<{g: number}> = ({g}) =>
	g <= 0 ? null : (
		<group position={[0.052, 0.02, 0.16]} scale={0.06 * g}>
			<mesh material={glintMat}>
				<planeGeometry args={[1, 0.12]} />
			</mesh>
			<mesh material={glintMat} rotation={[0, 0, Math.PI / 2]}>
				<planeGeometry args={[1, 0.12]} />
			</mesh>
			<mesh material={glintMat} rotation={[0, 0, Math.PI / 4]} scale={0.5}>
				<planeGeometry args={[1, 0.2]} />
			</mesh>
		</group>
	);

const Grandma: React.FC<{position: Vec3; facing: number; pose: Pose; face: Face; frame: number; rightHand?: React.ReactNode; leftHand?: React.ReactNode; glint?: number; scale?: number}> = ({position, facing, pose, face, frame, rightHand, leftHand, glint = 0, scale = 0.92}) => (
	<Character position={position} facing={facing} scale={scale} outfit="investor" hair="bun" hairColor={GRAN_HAIR} pose={pose} expression={face} blink={face !== 'smug' && frame % 70 < 3} rightHand={rightHand} leftHand={leftHand} headProp={<Glint g={glint} />} />
);

const Money100: React.FC = () => (
	<group rotation={[0, 0, 0.2]} scale={1.1}>
		<Banknote />
	</group>
);

export const Grandma3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	const pushAmt = shot === 'al' ? 0.35 : shot === 'wt' ? 0.18 : shot === 'p4' || shot === 'p5' ? 0.15 : 0.1;
	let c = push(CAMS[shot], shot === 'al' ? ease.inOut(k) : ease.out(k), pushAmt);
	const shake =
		shot === 'p5' ? Math.max(0, 1 - (frame - cueOf(tl, 'p5', 'moon')) / 16) * (frame >= cueOf(tl, 'p5', 'moon') ? 1.2 : 0) : shot === 'p2' || shot === 'p4' ? Math.max(0, 1 - local / 12) * 0.5 : shot === 'h1' ? 0.25 : shot === 'lp2' ? Math.max(0, 1 - (frame - cueOf(tl, 'loop', 'machine')) / 20) * (frame >= cueOf(tl, 'loop', 'machine') ? 0.4 : 0) : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};

	const dark = DARK[shot] ?? 0;
	const space = shot === 'ml' || shot === 'p5';
	const atHouse = ['h1', 'm1', 'm2', 'sg', 'fc', 'lp', 'lp2'].includes(shot);
	const inParlour = ['al', 'wt', 'ow', 'ck', 'p1', 'p2', 'p3'].includes(shot);

	// lightning outside the parlour window
	const alAt = cues.al + 4;
	const waitAt = cueOf(tl, 'wait', 'waiting');
	const flashOf = (t: number) => (t >= 0 && t < 3 ? 1 - t / 3 : t >= 5 && t < 8 ? 0.7 * (1 - (t - 5) / 3) : 0);
	const flash = shot === 'al' ? flashOf(frame - alAt) : shot === 'wt' ? flashOf(frame - waitAt) : 0;

	// ── the cheek ──
	const R: Partial<Record<Shot, number>> = {p1: 0.05, p2: 0.27, p3: 0.42};
	let cheekR = R[shot] ?? 0;
	if (shot === 'p1') cheekR = 0.035 + 0.02 * ease.back(span(frame, cueOf(tl, 'p1', 'one') + 3, 8));
	if (shot === 'p2') cheekR = lerp(0.06, 0.27, ease.back(span(local, 3, 14)));
	if (shot === 'p3') cheekR = lerp(0.27, 0.42, ease.out(span(local, 2, 20)));
	const squish = Math.max(0, Math.sin(frame * 0.9)) * (shot.startsWith('p') ? 1 : 0);

	// ── hero ──
	let hPose: Pose = POSES.stand;
	let hFace: Face = 'happy';
	let hFacing = 0.2;
	let hPos: Vec3 = HERO;
	let hRight: React.ReactNode = null;
	let hHead: React.ReactNode = null;
	if (shot === 'h1' || shot === 'm2' || shot === 'lp2') {
		hPose = pressPose;
		hFace = shot === 'm2' ? 'smug' : 'happy';
		hFacing = 0.75;
	} else if (shot === 'm1' || shot === 'lp') {
		hPose = mixPose(POSES.holdMoney, POSES.stand, 0.3);
		hFace = 'happy';
		hFacing = -0.55;
	} else if (shot === 'cd') {
		hPos = [PILE[0] + 0.9, 0, 1.7];
		hPose = holdUp;
		hFace = 'happy';
		hFacing = 0.1;
		hRight = (
			<group rotation={[Math.PI, 0, 0]} position={[0, -0.02, 0]}>
				<BirthdayCard k={2} open={0.85} />
			</group>
		);
	} else if (shot === 'ow') {
		hPos = [P + 0.65, 0, 0.25];
		hPose = POSES.shocked;
		hFace = 'shocked';
		hFacing = -0.45;
	} else if (shot === 'ck') {
		hPos = [P + 0.65, 0, 0.25];
		hPose = POSES.worried;
		hFace = 'worried';
		hFacing = -0.45;
	} else if (shot === 'p1' || shot === 'p2' || shot === 'p3') {
		hPos = [P + 0.3, 0, 0.1];
		hPose = shot === 'p1' ? POSES.stand : shot === 'p2' ? POSES.worried : POSES.panic;
		hFace = shot === 'p1' ? 'happy' : 'worried';
		hFacing = -0.3;
		hHead = <HeroCheek r={cheekR} squish={squish} />;
	} else if (shot === 'sg' || shot === 'fc') {
		hPose = shot === 'sg' ? POSES.smug : POSES.shocked;
		hFace = shot === 'sg' ? 'smug' : 'shocked';
		hFacing = shot === 'sg' ? 0 : -0.5;
		hHead = <Bandage />;
	}
	if (shot === 'lp' || shot === 'lp2') hHead = <Bandage />;
	if (shot === 'lp' && frame >= cueOf(tl, 'loop', 'hundred') + 4) hRight = <Money100 />;

	// ── grandma ──
	let gPos: Vec3 = GRAN;
	let gFacing = 0.65;
	let gPose: Pose = POSES.stand;
	let gFace: Face = 'happy';
	let gRight: React.ReactNode = null;
	let gGlint = 0;
	if (shot === 'm1' || shot === 'lp') {
		const handed = shot === 'm1' ? frame >= cueOf(tl, 'math', 'hundred') + 6 : frame >= cueOf(tl, 'loop', 'hundred') + 4;
		gPose = handed ? POSES.stand : POSES.give;
		gRight = handed ? null : shot === 'm1' ? <BirthdayCard k={0} open={0.3} /> : <Money100 />;
		gFace = 'happy';
	} else if (shot === 'fc') {
		gPose = mixPose(POSES.stand, pinch, ease.inOut(span(local, 6, 18)));
		gFace = local > 8 ? 'smug' : 'happy';
		gFacing = 0.55;
		gGlint = span(local, 10, 4) * (1 - span(local, 18, 6));
	}

	// chair turn
	const turn = shot === 'wt' ? ease.inOut(span(local, 2, 22)) : shot === 'al' ? 0 : 1;
	const chairYaw = Math.PI * (1 - turn);
	const rock = shot === 'al' ? 0.07 * Math.sin(frame * 0.16) : shot === 'wt' ? 0.07 * Math.sin(frame * 0.16) * (1 - turn) : 0;
	const waitGlint = shot === 'wt' ? span(local, 24, 4) * (1 - span(local, 34, 8)) : 0;

	const machineOn = shot === 'h1' || shot === 'm2' || (shot === 'lp2' && frame >= cueOf(tl, 'loop', 'machine') - 4);

	const backupIn = shot === 'p3' ? (i: number) => ease.out(span(frame, cueOf(tl, 'p3', 'backup') + i * 4, 12)) : () => 0;
	const gPinchX = P + 0.3 - 0.62 - cheekR * 1.45;

	// mail rings around the planet
	const ring1 = shot === 'ml' ? ease.out(span(local, 0, 24)) : 0;
	const ring2 = shot === 'ml' ? ease.out(span(frame, cueOf(tl, 'mail', 'twice') - 2, 12)) : 0;

	// moon
	const moonAt = cueOf(tl, 'p5', 'moon');
	const moonR = shot === 'p5' ? lerp(0.6, 1.7, ease.back(span(local, 0, 14))) : 0;

	return (
		<Stage3D
			width={width}
			height={height}
			camera={c}
			look="day"
			dim={space ? 1 : inParlour ? (dark ? 0.1 : 0.75) : 1 - 0.55 * dark}
			sky={space ? '#05060F' : dark ? '#1B1A2C' : '#BFE3F2'}
			fogNear={space ? 400 : 40}
			fogFar={space ? 900 : 120}
			floor={320}
		>
			{/* ── grandma's house ── */}
			<group position={[0, 0, -6]} scale={3}>
				<House lightsOn={0.3} frame={frame} />
			</group>
			{atHouse ? (
				<>
					<Character position={hPos} facing={hFacing} outfit="generic" top={HERO_TOP} hair="short" pose={hPose} expression={hFace} rightHand={hRight} headProp={hHead} blink={frame % 75 < 3} />
					<group position={MACHINE} rotation={[0, -0.35, 0]}>
						<TimeMachine active={machineOn ? 1 : 0.15} smoke={machineOn ? 1 : 0.2} open={0} frame={frame} year={shot === 'm2' ? `+${Math.min(50, Math.floor(ease.inOut(k) * 50))}M` : '+50M'} wobble={machineOn ? 0.04 * Math.sin(frame * 1.7) : 0} />
					</group>
					{shot === 'h1' || (shot === 'lp2' && machineOn) ? (
						<>
							<Lightning from={[MACHINE[0] - 0.6, 6, MACHINE[2] - 0.6]} to={[MACHINE[0], 1.2, MACHINE[2]]} frame={frame} seed={`b${Math.floor(frame / 4)}`} />
							<Lightning from={[MACHINE[0] + 1.2, 6, MACHINE[2] - 1]} to={[MACHINE[0] + 0.2, 1.1, MACHINE[2]]} frame={frame} seed={`c${Math.floor(frame / 5)}`} width={0.035} />
						</>
					) : null}
					{shot !== 'h1' && shot !== 'm2' && shot !== 'sg' && shot !== 'lp2' ? <Grandma position={gPos} facing={gFacing} pose={gPose} face={gFace} frame={frame} rightHand={gRight} glint={gGlint} /> : null}
					{shot === 'm2' ? (
						<group position={[MACHINE[0], 0, MACHINE[2] + 0.3]}>
							<Puff t={span(local, 4, 20)} size={1.4} seed="skip" />
						</group>
					) : null}
				</>
			) : null}

			{/* ── the mountain of birthday cards ── */}
			{shot === 'cd' ? (
				<>
					<group position={PILE}>
						<BirthdayPile width={6.5} depth={4.4} maxHeight={3.4} level={lerp(0.35, 1, ease.out(span(local, 0, 14)))} count={260} />
					</group>
					<Character position={hPos} facing={hFacing} outfit="generic" top={HERO_TOP} hair="short" pose={hPose} expression={hFace} rightHand={hRight} blink={frame % 75 < 3} />
				</>
			) : null}

			{/* ── grandma's parlour ── */}
			<group position={[P, 0, 0]}>
				<Parlour width={6.4} depth={5} height={3.1} flash={flash} />
			</group>
			<group position={[P + 1.25, 0, -1.3]}>
				<FloorLamp on={inParlour ? (dark ? 1 : 0.5) : 0} />
			</group>
			{shot === 'al' || shot === 'wt' ? (
				<group position={CHAIR} rotation={[0, chairYaw, 0]}>
					<group rotation={[rock, 0, 0]}>
						<RockingChair />
						<Grandma
							position={[0, 0.1, 0.02]}
							facing={0}
							pose={knit}
							face={shot === 'wt' && turn > 0.6 ? 'smug' : 'neutral'}
							frame={frame}
							rightHand={<Knitting frame={frame} knit={shot === 'al' ? 1 : 1 - turn} />}
							glint={waitGlint}
						/>
					</group>
				</group>
			) : null}
			{inParlour && shot !== 'al' && shot !== 'wt' ? (
				<>
					<group position={[P - 1.6, 0, -1.4]} rotation={[0, 0.5, 0]}>
						<RockingChair rock={0.04 * Math.sin(frame * 0.2)} />
					</group>
					<Character position={hPos} facing={hFacing} outfit="generic" top={HERO_TOP} hair="short" pose={hPose} expression={hFace} headProp={hHead} blink={frame % 75 < 3} />
					{shot === 'ow' ? <Grandma position={[P - 0.45, 0, -0.1]} facing={0.45} pose={twoPinch} face="smug" frame={frame} /> : null}
					{shot === 'ck' ? <Grandma position={[P - 0.45, 0, -0.1]} facing={0.25} pose={knuckles(frame)} face="smug" frame={frame} /> : null}
					{shot === 'p1' || shot === 'p2' || shot === 'p3' ? <Grandma position={[gPinchX, 0, 0.16]} facing={Math.PI / 2 - 0.12} pose={pinch} face="happy" frame={frame} /> : null}
					{shot === 'p3'
						? [0, 1, 2].map((i) => {
								const t = backupIn(i);
								const x = lerp(P - 3.6, gPinchX - 0.5 - i * 0.5, t);
								return t > 0 ? (
									<Grandma key={i} position={[x, 0, 0.75 + (i % 2) * 0.45 - i * 0.1]} facing={Math.PI / 2 - 0.35} pose={t < 1 ? walkPose(frame * 0.5 + i, 1) : pinch} face="happy" frame={frame + i * 13} scale={0.9} />
								) : null;
							})
						: null}
				</>
			) : null}

			{/* ── your cheek gets its own zip code ── */}
			{shot === 'p4' ? (
				<>
					<group position={[OUT - 4.7, 3.0, -1]} scale={4.6}>
						<Cheek squish={squish * 0.3} />
					</group>
					<group position={[OUT - 4.3, 5.5, 2.75]} scale={1.5} rotation={[-0.2, 0.15, 0.04]}>
						<ZipSign text="ZIP CODE 00001" />
					</group>
					<group position={[OUT - 6.3, 6.6, -1.5]} rotation={[0.2, 0.4, 0.35]} scale={1.1}>
						<House lightsOn={0.4} frame={frame} />
					</group>
					<Character position={[OUT + 0.05, 0, 0.1]} facing={-0.25} outfit="generic" top={HERO_TOP} hair="short" pose={POSES.worried} expression="worried" />
					{[0, 1, 2, 3].map((i) => (
						<Grandma key={i} position={[OUT - 1.4 - i * 0.9, 0, 3.2 + (i % 2) * 0.5]} facing={Math.PI - 0.5} pose={pinch} face="happy" frame={frame + i * 9} />
					))}
				</>
			) : null}

			{/* ── space ── */}
			{space ? (
				<group position={S}>
					<Stars count={700} radius={140} />
					<group scale={6}>
						<Planet spin={frame * 0.004} />
					</group>
					{shot === 'ml' ? (
						<>
							<TruckRing radius={6.02} count={84} tilt={[0.42, 0.18]} frame={frame} grow={ring1} truckScale={0.28} />
							<TruckRing radius={6.02} count={84} tilt={[-0.55, -0.55]} frame={frame} speed={-0.005} grow={ring2} truckScale={0.28} />
						</>
					) : null}
					{shot === 'p5' ? (
						<>
							<group position={[6.2, 5.6, 0]} scale={moonR}>
								<Cheek />
							</group>
							<group position={[lerp(-2.5, 1.5, k), 6.2, 5]} scale={1.4}>
								<Satellite frame={frame} />
							</group>
							{frame >= moonAt ? (
								<group position={[6.2, 5.6, 1]}>
									<Puff t={span(frame, moonAt, 18)} size={2.2} seed="moon" />
								</group>
							) : null}
						</>
					) : null}
				</group>
			) : null}
		</Stage3D>
	);
};
