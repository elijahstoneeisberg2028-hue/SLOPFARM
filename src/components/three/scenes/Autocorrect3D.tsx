/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #10 "Autocorrect Bought You a Yacht" (sunny sea, one night scene).
 * One set: your superyacht at the origin (points along +X, deck at y = DECK). Everything autocorrect buys arrives and
 * stays: a second yacht, a camel (seasick), a helicopter on the roof pad, an orca in the pool, a seasick waiter, the
 * moon (SOLD), a police yacht; at the end a third yacht drops in. Every shot is keyed to a word of the narration
 * (samples/autocorrect/timeline.json). Generic figures only (no real people, brands or phones).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, type Pose} from '../kit/Characters3D';
import {Phone} from '../kit/Comedy3D';
import {Puff} from '../kit/Retro3D';
import {PriceTag} from '../kit/Home3D';
import {Camel, DECK, Helicopter, Orca, Superyacht} from '../kit/Yacht3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'h2', 'now', 'camel', 'sick', 'heli', 'orca', 'waiter', 'moon', 'plz', 'police', 'dark', 'ask', 'yes', 'lp'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	h2: cueOf(tl, 'hook', 'forty'),
	now: cueOf(tl, 'now'),
	camel: cueOf(tl, 'camel'),
	sick: cueOf(tl, 'sick'),
	heli: cueOf(tl, 'heli'),
	orca: cueOf(tl, 'orca'),
	waiter: cueOf(tl, 'waiter'),
	moon: cueOf(tl, 'moon'),
	plz: cueOf(tl, 'police'),
	police: cueOf(tl, 'police', 'police'),
	dark: cueOf(tl, 'dark'),
	ask: cueOf(tl, 'ask'),
	yes: cueOf(tl, 'yes'),
	lp: cueOf(tl, 'loop'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');

/** Night amount for the frame (the loop shot stays dark until "yacht"). */
export const nightAt = (tl: Timeline, frame: number): number => {
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	if (shot === 'dark' || shot === 'ask' || shot === 'yes') return 1;
	if (shot === 'lp') return frame < cueOf(tl, 'loop', 'yacht') + 2 ? 1 : 0;
	return 0;
};

// ── set ──
const HERO_TOP = '#3FA7F5';
const BOW: Vec3 = [3.1, DECK, 0.4];
const CAMEL: Vec3 = [3.95, DECK, -0.55];
const WAITER: Vec3 = [1.95, DECK, 1.05];
const POOL: Vec3 = [-4.45, DECK, 0];
const PAD: Vec3 = [-1.2, DECK + 2.09, 0];
const Y2: Vec3 = [0.5, 0, -8.0];
const YP: Vec3 = [9.5, 0, -5.8];
const Y3: Vec3 = [-5.5, 0, -8.5];
const MOON: Vec3 = [-17, 22, -23.6];

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const OPEN = cam([6.2, 2.65, 4.2], [3.1, 2.05, 0.4], 40);
const NIGHT = cam([4.9, 2.6, 2.5], [3.1, 2.25, 0.4], 36);
const CAMS: Record<Shot, Cam> = {
	h1: OPEN,
	h2: cam([7, 3.6, 19], [0, 1.6, 0], 40),
	now: cam([7, 3.4, 14.5], [1, 1.6, -3.8], 46),
	camel: cam([7.4, 3.0, 5.0], [3.7, 2.15, -0.1], 44),
	sick: cam([6.6, 3.3, 3.6], [4.2, 2.6, -0.2], 40),
	heli: cam([4.6, 3.6, 10], [-0.6, 2.8, 0], 44),
	orca: cam([-1.3, 4.3, 4.4], [-4.1, 1.2, 0.1], 44),
	waiter: cam([5.8, 2.8, 5.4], [2.5, 2.0, 0.6], 42),
	moon: cam([5.6, 1.3, 3.4], [1.0, 4.4, -2.1], 56),
	plz: cam([5.4, 2.6, 3.6], [3.1, 2.1, 0.4], 40),
	police: cam([12, 7.5, 9], [7.5, 1.0, -4.5], 46),
	dark: NIGHT,
	ask: NIGHT,
	yes: cam([4.5, 2.55, 2.1], [3.1, 2.3, 0.4], 32),
	lp: OPEN,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const lookPhone: Pose = {...POSES.stand, rArm: {fwd: 0.95, out: 0.05, bend: 1.45}, lArm: {fwd: 0.15, out: 0.12, bend: 0.3}, head: {turn: 0, tilt: 0.3}};
const shockPhone: Pose = {...POSES.stand, rArm: {fwd: 0.95, out: 0.05, bend: 1.45}, lArm: {fwd: 0.5, out: 0.6, bend: 1.6}, head: {turn: 0, tilt: -0.05}};
const lookUp: Pose = {...lookPhone, head: {turn: 0.2, tilt: -0.55}};
const pointUp: Pose = {...POSES.point, rArm: {fwd: 2.5, out: 0.2, bend: 0.1}, head: {turn: 0, tilt: -0.5}};
const tray: Pose = {...POSES.stand, rArm: {fwd: 1.35, out: 0.25, bend: 1.3}, lArm: {fwd: 0.2, out: 0.1, bend: 0.3}, spine: 0.18, head: {turn: 0, tilt: 0.3}};

const Tray: React.FC = () => (
	<group position={[0, -0.02, 0.05]}>
		<mesh rotation={[Math.PI / 2, 0, 0]}>
			<cylinderGeometry args={[0.18, 0.18, 0.015, 24]} />
			<meshStandardMaterial color="#C9CED6" metalness={0.8} roughness={0.25} />
		</mesh>
		{[-0.07, 0.07].map((x) => (
			<mesh key={x} position={[x, 0.0, -0.07]} rotation={[Math.PI / 2, 0, 0]}>
				<cylinderGeometry args={[0.03, 0.02, 0.12, 12]} />
				<meshStandardMaterial color="#FFFFFF" transparent opacity={0.6} roughness={0.1} />
			</mesh>
		))}
	</group>
);

const Moon: React.FC<{sold: number; frame: number}> = ({sold, frame}) => (
	<group position={MOON}>
		<mesh>
			<sphereGeometry args={[5, 40, 28]} />
			<meshStandardMaterial color="#E9E6DA" roughness={0.95} emissive="#BDB9A8" emissiveIntensity={0.35} />
		</mesh>
		{[
			[1.6, 1.8, 4.4, 0.9],
			[-2.0, -0.6, 4.4, 1.2],
			[0.8, -2.2, 4.3, 0.7],
			[-0.6, 2.6, 4.1, 0.6],
		].map(([x, y, z, r], i) => (
			<mesh key={i} position={[x!, y!, z!]}>
				<sphereGeometry args={[r!, 16, 12]} />
				<meshStandardMaterial color="#C9C5B6" roughness={1} />
			</mesh>
		))}
		{false && sold > 0 ? (
			<group position={[0, -6.2, 5]} scale={16 * ease.back(Math.min(1, sold))}>
				<PriceTag text="SOLD" frame={frame} />
			</group>
		) : null}
	</group>
);

export const Autocorrect3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const at = (scene: string, word: string) => cueOf(tl, scene, word) + 2;
	const night = nightAt(tl, frame);

	// arrivals (each stays once it has arrived)
	const y2At = at('now', 'now');
	const camelAt = at('camel', 'camel');
	const heliAt = at('heli', 'helicopter');
	const orcaAt = at('orca', 'orca');
	const waiterAt = at('waiter', 'waiter');
	const moonAt = at('moon', 'moon');
	const policeAt = at('police', 'police');
	const y3At = at('loop', 'yacht');
	const y2T = frame >= y2At ? ease.out(span(frame, y2At, 18)) : 0;
	const heliT = frame >= heliAt ? ease.out(span(frame, heliAt - 4, 20)) : 0;
	const orcaT = frame >= orcaAt ? ease.back(span(frame, orcaAt, 8)) : 0;
	const policeT = frame >= policeAt ? ease.out(span(frame, policeAt, 20)) : 0;
	const y3T = frame >= y3At ? ease.in(span(frame, y3At - 6, 8)) : 0;
	const sick = frame >= at('sick', 'seasick') ? ease.inOut(span(frame, at('sick', 'seasick') - 4, 10)) : 0;

	let c = push(CAMS[shot], shot === 'dark' || shot === 'ask' ? ease.inOut(k) : ease.out(k), shot === 'dark' || shot === 'ask' ? 0.25 : shot === 'h2' ? 0.06 : 0.1);
	const hits: number[] = [cueOf(tl, 'hook', 'yacht') + 2, y2At + 14, camelAt, heliAt + 16, orcaAt, policeAt + 14, y3At];
	const lastHit = hits.filter((h) => frame >= h).pop() ?? -99;
	const shake = Math.max(0, 1 - (frame - lastHit) / 12) * (frame === lastHit ? 1 : 0.6) * (shot === 'lp' ? 1.2 : 0.45) + (shot === 'h1' ? Math.max(0, 1 - local / 10) * 0.3 : 0);
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};
	const bob = Math.sin(frame * 0.08) * 0.03;

	// ── you ──
	let yPose: Pose = lookPhone;
	let yFace: Face = 'worried';
	let yFacing = 0.85;
	let yPos: Vec3 = BOW;
	if (shot === 'h1' || shot === 'lp') {
		yPose = shot === 'lp' && frame >= y3At ? shockPhone : lookPhone;
		yFace = shot === 'lp' ? (frame >= y3At ? 'shocked' : 'neutral') : 'shocked';
	} else if (shot === 'h2' || shot === 'now') {
		yPose = shockPhone;
		yFace = 'shocked';
		yFacing = shot === 'now' ? 2.4 : 0.85;
	} else if (shot === 'camel' || shot === 'sick' || shot === 'waiter') {
		yPose = shot === 'waiter' ? lookPhone : shockPhone;
		yFace = shot === 'waiter' ? 'worried' : 'shocked';
		yFacing = 0.55;
	} else if (shot === 'heli') {
		yPose = lookUp;
		yFace = 'shocked';
		yFacing = -1.3;
	} else if (shot === 'orca') {
		yPos = [-2.9, DECK, 1.15];
		yPose = POSES.shocked;
		yFace = 'shocked';
		yFacing = -1.0;
	} else if (shot === 'moon') {
		yPose = pointUp;
		yFace = 'shocked';
		yFacing = -0.6;
	} else if (shot === 'police') {
		yPose = POSES.worried;
		yFace = 'worried';
		yFacing = 2.6;
	} else if (shot === 'dark' || shot === 'ask' || shot === 'yes') {
		yPose = lookPhone;
		yFace = shot === 'ask' ? 'shocked' : 'neutral';
		yFacing = 0.9;
	}
	const holdingPhone = yPose !== POSES.shocked && yPose !== pointUp && yPose !== POSES.worried;

	return (
		<Stage3D
			width={width}
			height={height}
			camera={c}
			look="day"
			dim={night ? 0.07 : 1}
			sky={night ? '#0B1022' : '#9FD8F5'}
			ground={night ? '#0A1830' : '#2F8FD0'}
			fogNear={night ? 12 : 45}
			fogFar={night ? 60 : 160}
			floor={320}
		>
			{/* your yacht */}
			<group position={[0, bob, 0]}>
				<Superyacht frame={frame} />
			</group>

			{/* the camel (stays, turns green) */}
			{frame >= camelAt ? (
				<group position={[CAMEL[0], CAMEL[1] + bob, CAMEL[2]]} rotation={[0, 0.6, 0]} scale={shot === 'camel' ? ease.back(span(frame, camelAt, 7)) : 1}>
					<Camel sick={sick} frame={frame} />
				</group>
			) : null}

			{/* the helicopter lands on the roof pad */}
			{frame >= heliAt - 4 ? (
				<group position={[PAD[0], PAD[1] + bob + lerp(7, 0, heliT), PAD[2]]} rotation={[0, 0.3, 0]}>
					<Helicopter rotor={frame * 0.9} />
				</group>
			) : null}

			{/* the orca in the pool */}
			{frame >= orcaAt ? (
				<group position={[POOL[0], POOL[1] + bob + lerp(-0.6, 0.12, orcaT), POOL[2]]} rotation={[0, Math.PI / 2 + 0.2, 0.15]} scale={0.8}>
					<Orca swish={Math.sin(frame * 0.3)} />
				</group>
			) : null}
			{shot === 'orca' ? (
				<group position={[POOL[0], POOL[1] + 0.3, POOL[2] + 0.4]}>
					<Puff t={span(frame, orcaAt, 18)} size={1.6} seed="splash" />
				</group>
			) : null}

			{/* the seasick waiter */}
			{frame >= waiterAt ? (
				<group scale={shot === 'waiter' ? ease.back(span(frame, waiterAt, 7)) : 1} position={[WAITER[0], WAITER[1] + bob, WAITER[2]]}>
					<Character position={[0, 0, 0]} facing={0.9} outfit="executive" pose={tray} expression="worried" skin="#B8DDA0" rightHand={<Tray />} blink={frame % 70 < 3} />
				</group>
			) : null}

			{/* the moon (in the sky all along; SOLD once you own it) */}
			{!night || shot === 'dark' || shot === 'ask' || shot === 'yes' || shot === 'lp' ? <Moon sold={frame >= moonAt ? (frame - moonAt) / 8 : 0} frame={frame} /> : null}

			{/* you */}
			<Character position={[yPos[0], yPos[1] + bob, yPos[2]]} facing={yFacing} outfit="generic" top={HERO_TOP} hair="short" pose={yPose} expression={yFace} rightHand={holdingPhone ? <Phone lit /> : null} blink={frame % 75 < 3} />
			{night ? <pointLight position={[yPos[0] + 0.32, yPos[1] + 1.35, yPos[2] + 0.35]} intensity={2.6} distance={2.2} decay={1.6} color={new THREE.Color('#A8D8FF')} /> : null}

			{/* second yacht */}
			{frame >= y2At ? (
				<group position={[lerp(34, Y2[0], y2T), bob * 0.7, Y2[2]]}>
					<Superyacht pool={false} />
				</group>
			) : null}
			{/* police yacht */}
			{frame >= policeAt ? (
				<group position={[lerp(36, YP[0], policeT), -bob * 0.8, YP[2]]}>
					<Superyacht police frame={frame} pool={false} pad={false} />
				</group>
			) : null}
			{/* third yacht drops in on "yacht" */}
			{frame >= y3At - 6 ? (
				<>
					<group position={[Y3[0], lerp(16, 0, y3T), Y3[2]]} rotation={[0, 0.35, (1 - y3T) * 0.2]}>
						<Superyacht pool={false} />
					</group>
					<group position={[Y3[0], 0.6, Y3[2] + 1.5]}>
						<Puff t={span(frame, y3At + 2, 20)} size={5} seed="drop" />
					</group>
				</>
			) : null}
		</Stage3D>
	);
};
