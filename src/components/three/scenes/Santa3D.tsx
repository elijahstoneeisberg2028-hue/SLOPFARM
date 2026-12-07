/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #11 "Santa Under Oath". Folklore characters only (Santa, an Easter Bunny
 * agent, elves, reindeer, a generic committee); no real people or brands. Four sets, one per beat, each built at the
 * origin (so the stage's shadow camera covers it): the candlelit date, Easter Island, the North Pole workshop (quit,
 * riot, back) and the hearing room. Every shot is keyed to a word of samples/santa/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, walkPose, type Pose} from '../kit/Characters3D';
import {Phone} from '../kit/Comedy3D';
import {GiftBox} from '../kit/Friend3D';
import {Puff} from '../kit/Retro3D';
import {BunnyEars, CandyCane, DateSet, ElfHead, Fire, Fireball, HearingRoom, HeldList, Island, Napkin, NaughtyList, Reindeer, SantaHead, Sleigh, Snow, StoneHead, Workshop} from '../kit/Santa3D';
import {arc, ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'bun', 'isl', 'swear', 'quit', 'riot', 'back', 'oath', 'list', 'her', 'once', 'call', 'lp'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	bun: cueOf(tl, 'hook', 'she'),
	isl: cueOf(tl, 'island'),
	swear: cueOf(tl, 'swear'),
	quit: cueOf(tl, 'quit'),
	riot: cueOf(tl, 'riot'),
	back: cueOf(tl, 'back'),
	oath: cueOf(tl, 'oath'),
	list: cueOf(tl, 'list'),
	her: cueOf(tl, 'her'),
	once: cueOf(tl, 'once'),
	call: cueOf(tl, 'loop'),
	lp: cueOf(tl, 'loop', 'date'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');
/** Which set a shot is on. */
export const SET: Record<Shot, 'date' | 'island' | 'pole' | 'hearing'> = {h1: 'date', bun: 'date', isl: 'island', swear: 'pole', quit: 'pole', riot: 'pole', back: 'pole', oath: 'hearing', list: 'hearing', her: 'hearing', once: 'hearing', call: 'hearing', lp: 'date'};

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const DATE = cam([0.95, 1.5, 2.15], [-0.1, 1.08, -0.6], 40);
const CAMS: Record<Shot, Cam> = {
	h1: DATE,
	bun: cam([-0.45, 1.38, -0.8], [0, 1.22, 0.92], 40),
	isl: cam([3.5, 2.2, 13], [0, 1.8, -1], 50),
	swear: cam([0.4, 1.75, 4.2], [0, 1.3, 0.6], 38),
	quit: cam([0.3, 1.65, 3.4], [0, 1.3, 0.8], 38),
	riot: cam([1.2, 2.6, 11], [0, 2.0, 1], 48),
	back: cam([1.0, 2.2, 10.5], [0, 1.6, 2.5], 44),
	oath: cam([0.5, 1.45, -2.4], [0, 1.1, 0.5], 40),
	list: cam([0.6, 2.4, -3.1], [0.1, -0.1, -2.05], 52),
	her: cam([0, 1.25, -1.6], [0, 1.18, 0.62], 30),
	once: cam([0, 1.24, -1.05], [0, 1.18, 0.62], 30),
	call: cam([0.4, 1.35, -1.9], [0, 1.15, 0.6], 34),
	lp: DATE,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const SANTA_TOP = '#141414'; // the black leather jacket
const SANTA_SKIN = '#F2C9A8';
const SANTA_PANTS = '#B81D24';

const sitDraw: Pose = {...POSES.sit, rArm: {fwd: 1.0, out: 0.05, bend: 0.75}, lArm: {fwd: 0.7, out: 0.1, bend: 1.0}, head: {turn: 0, tilt: 0.25}};
const sitTalk: Pose = {...POSES.sit, rArm: {fwd: 1.1, out: 0.15, bend: 1.2}, lArm: {fwd: 0.6, out: 0.1, bend: 0.9}, head: {turn: 0, tilt: 0}};
const sitPrim: Pose = {...POSES.sit, rArm: {fwd: 0.7, out: 0.05, bend: 1.3}, lArm: {fwd: 0.7, out: 0.05, bend: 1.3}, head: {turn: 0, tilt: 0.05}};
const shrug: Pose = {...POSES.stand, lArm: {fwd: 0.3, out: 0.75, bend: 1.5, twist: 1.57}, rArm: {fwd: 0.3, out: 0.75, bend: 1.5, twist: 1.57}, head: {turn: 0, tilt: -0.08}, spine: -0.04};
const holdList: Pose = {...POSES.stand, lArm: {fwd: 0.9, out: 0.25, bend: 0.9}, rArm: {fwd: 1.0, out: 0.05, bend: 1.2}, head: {turn: 0, tilt: 0.45}, spine: 0.06};
const sitOath: Pose = {...POSES.sit, rArm: {fwd: 0.6, out: 0.35, bend: 2.0, twist: 1.57}, lArm: {fwd: 0.55, out: 0.1, bend: 0.9}, head: {turn: 0, tilt: -0.05}};
const sitStiff: Pose = {...POSES.sit, rArm: {fwd: 0.55, out: 0.12, bend: 0.9}, lArm: {fwd: 0.55, out: 0.12, bend: 0.9}, head: {turn: 0, tilt: 0.02}};
const sitPhone: Pose = {...POSES.sit, rArm: {fwd: 0.35, out: 0.35, bend: 2.3, twist: 1.2}, lArm: {fwd: 0.55, out: 0.1, bend: 0.9}, head: {turn: 0.15, tilt: 0.05}};

const Santa: React.FC<{position: Vec3; facing: number; pose: Pose; face: Face; frame: number; hat?: boolean; rightHand?: React.ReactNode; leftHand?: React.ReactNode}> = ({position, facing, pose, face, frame, hat = true, rightHand, leftHand}) => (
	<Character position={position} facing={facing} outfit="generic" top={SANTA_TOP} skin={SANTA_SKIN} leather legs="#1A1A1C" hair="none" pose={pose} expression={face} headProp={<SantaHead hat={hat} />} rightHand={rightHand} leftHand={leftHand} blink={frame % 80 < 3} scale={1.05} />
);

const ELVES: Array<{x: number; z: number; seed: string}> = [
	{x: -4.2, z: 3.2, seed: 'a'},
	{x: -2.6, z: 4.4, seed: 'b'},
	{x: -1.0, z: 3.6, seed: 'c'},
	{x: 1.2, z: 4.2, seed: 'd'},
	{x: 2.8, z: 3.4, seed: 'e'},
	{x: 4.3, z: 4.6, seed: 'f'},
	{x: 0.2, z: 5.6, seed: 'g'},
];

const Elf: React.FC<{position: Vec3; pose: Pose; face: Face; facing?: number; frame: number; rightHand?: React.ReactNode}> = ({position, pose, face, facing = 0, frame, rightHand}) => (
	<Character position={position} facing={facing} outfit="generic" top="#1E9E4A" skin="#F4CFB0" hair="none" pose={pose} expression={face} headProp={<ElfHead />} rightHand={rightHand} blink={frame % 64 < 3} scale={0.58} />
);

export const Santa3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const at = (scene: string, word: string) => cueOf(tl, scene, word) + 2;
	const set = SET[shot];

	// camera: gentle push per shot; slow creep for the hearing close-ups; shake for the riot and the ears
	const slowShots: Shot[] = ['oath', 'her', 'once'];
	let c = push(CAMS[shot], slowShots.includes(shot) ? ease.inOut(k) : ease.out(k), shot === 'her' ? 0.35 : slowShots.includes(shot) ? 0.15 : shot === 'riot' ? 0.05 : 0.1);
	const earsAt = at('hook', 'bunny');
	const booms = [at('riot', 'elves'), at('riot', 'riot'), at('riot', 'riot') + 10, at('riot', 'riot') + 18, cues.back - 8];
	const lastBoom = booms.filter((b) => frame >= b).pop() ?? -99;
	let shake = shot === 'riot' ? Math.max(0.25, 1 - (frame - lastBoom) / 10) * 1.6 : 0;
	if (shot === 'bun' && frame >= earsAt) shake += Math.max(0, 1 - (frame - earsAt) / 8) * 0.5;
	if (shot === 'h1') shake += Math.max(0, 1 - local / 10) * 0.25;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};

	const env =
		set === 'date'
			? {look: 'day' as const, dim: 0.55, sky: '#2A1216', ground: '#4A2E1E', fogNear: 6, fogFar: 22}
			: set === 'island'
				? {look: 'day' as const, dim: 1, sky: '#8FD3F5', ground: '#2F8FD0', fogNear: 40, fogFar: 140}
				: set === 'pole'
					? {look: 'day' as const, dim: shot === 'riot' ? 0.55 : shot === 'back' ? 0.45 : 0.95, sky: shot === 'riot' ? '#3A1E18' : shot === 'back' ? '#5B5652' : '#BFDDF0', ground: '#F4F7FA', fogNear: 18, fogFar: 70}
					: {look: 'day' as const, dim: 0.38, sky: '#120E0C', ground: '#3A2A20', fogNear: 8, fogFar: 26};

	return (
		<Stage3D width={width} height={height} camera={c} look={env.look} dim={env.dim} sky={env.sky} ground={env.ground} fogNear={env.fogNear} fogFar={env.fogFar} floor={set === 'island' ? 320 : 60}>
			{set === 'date' ? <DateScene frame={frame} shot={shot} earsAt={earsAt} drawing={frame < cueOf(tl, 'hook', 'she')} /> : null}
			{set === 'island' ? <IslandScene frame={frame} landAt={at('island', 'sleighs')} /> : null}
			{set === 'pole' ? <PoleScene frame={frame} shot={shot} tl={tl} cues={cues} /> : null}
			{set === 'hearing' ? <HearingScene frame={frame} shot={shot} tl={tl} cues={cues} /> : null}
		</Stage3D>
	);
};

/* ── the date ── (DateSet rotated so the chairs sit at ±X: Santa at +X, the date at −X) */
const DateScene: React.FC<{frame: number; shot: Shot; earsAt: number; drawing: boolean}> = ({frame, shot, earsAt, drawing}) => {
	const ears = shot === 'bun' ? ease.back(span(frame, earsAt, 6)) : 0;
	const santaFace: Face = shot === 'lp' ? 'happy' : shot === 'bun' && frame >= earsAt ? 'shocked' : 'happy';
	const herFace: Face = shot === 'bun' && frame >= earsAt ? 'smug' : 'happy';
	return (
		<group>
			<group rotation={[0, Math.PI, 0]}>
				<DateSet frame={frame} napkin={false} />
			</group>
			<group position={[0.08, 0.775, -0.3]} rotation={[0, 0.25, 0]}>
				<Napkin />
			</group>
			<Santa position={[0, 0, -0.92]} facing={0.2} pose={drawing || shot === 'lp' ? sitDraw : sitTalk} face={santaFace} frame={frame} />
			<Character position={[0, 0, 0.92]} facing={Math.PI} outfit="generic" top="#E8487F" hair="bun" hairColor="#3A2418" pose={sitPrim} expression={herFace} headProp={<BunnyEars up={ears} frame={frame} />} blink={frame % 70 < 3} />
		</group>
	);
};

/* ── Easter Island ── */
const IslandScene: React.FC<{frame: number; landAt: number}> = ({frame, landAt}) => {
	const heads: Array<[number, number, number]> = [
		[-6.5, -3.5, 0.25],
		[-2.2, -3.0, 0.1],
		[2.2, -3.0, -0.1],
		[6.5, -3.5, -0.25],
	];
	return (
		<group>
			<Island />
			{heads.map(([x, z, r], i) => (
				<group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
					<StoneHead smile={frame >= landAt + 8 ? ease.out(span(frame, landAt + 8, 10)) : 0} />
				</group>
			))}
			{[-5.4, -1.8, 1.8, 5.4].map((x, i) => {
				const tl = landAt - 4 + i * 3;
				const t = frame >= tl ? ease.in(span(frame, tl, 8)) : 0;
				return frame >= tl ? (
					<group key={x}>
						<group position={[x, lerp(9, 0, t), 1.6 + (i % 2) * 0.6]} rotation={[0, 0.25 - i * 0.15, (1 - t) * 0.4]}>
							<Sleigh egg={i} />
						</group>
						<group position={[x, 0, 2.2]}>
							<Puff t={span(frame, tl + 8, 16)} size={1.8} seed={`land${i}`} />
						</group>
					</group>
				) : null;
			})}
		</group>
	);
};

/* ── North Pole: swear, quit, riot, back ── */
const PoleScene: React.FC<{frame: number; shot: Shot; tl: Timeline; cues: Record<Shot, number>}> = ({frame, shot, tl, cues}) => {
	const at = (scene: string, word: string) => cueOf(tl, scene, word) + 2;
	const riot = shot === 'riot';
	const back = shot === 'back';
	const burn = riot ? span(frame, at('riot', 'riot'), 12) : back ? 1 : 0;
	const santaAt: Vec3 = shot === 'swear' || shot === 'quit' ? [0, 0, 0.6] : [0, 0, 2.6];
	// "back": Santa walks in from the left towards the door
	const walkT = back ? ease.out(span(frame, cues.back, 34)) : 0;
	const walkPos: Vec3 = [lerp(-5, -0.6, walkT), 0, lerp(5, 3.2, walkT)];
	const writeAt = at('quit', 'list');
	return (
		<group>
			<Snow />
			<group position={[0, 0, -3]}>
				<Workshop burn={burn} />
				{riot || back
					? [-2.6, 0, 2.4].map((x, i) => (
							<group key={x} position={[x, back ? 3.6 : 3.8, 1.0]}>
								<Fire frame={frame} size={back ? 0.7 : 1.6} seed={`roof${i}`} />
							</group>
						))
					: null}
				{back
					? [-2.5, 0.5, 2.5].map((x, i) => (
							<group key={x} position={[x, 4.2 + ((frame * 0.03 + i * 0.4) % 1.2), 0]}>
								<Puff t={((frame * 0.02 + i * 0.33) % 1) * 0.9 + 0.05} size={2.2} seed={`smoke${i}`} />
							</group>
						))
					: null}
			</group>
			{/* trees */}
			{[-6.5, 6.8].map((x) => (
				<group key={x} position={[x, 0, -2]}>
					<mesh position={[0, 1.4, 0]}>
						<coneGeometry args={[1.2, 2.8, 12]} />
						<meshStandardMaterial color={burn > 0.5 ? '#2A2523' : '#1F6E3A'} roughness={0.9} />
					</mesh>
				</group>
			))}

			{shot === 'swear' ? (
				<>
					<Santa position={santaAt} facing={0} pose={shrug} face="smug" frame={frame} />
					{/* the napkin sticking out of the jacket pocket */}
					<group position={[0.2, 0.98, 0.78]} rotation={[0.1, 0, -0.25]}>
						<group rotation={[Math.PI / 2, 0, 0]}>
							<Napkin />
						</group>
					</group>
				</>
			) : null}
			{shot === 'quit' ? (
				<>
					<Santa position={santaAt} facing={0} pose={holdList} face="worried" frame={frame} />
					<group position={[0.3, 0.95, 1.05]} rotation={[-0.3, 0, 0.08]}>
						<group scale={1.25}>
							<HeldList santa={frame >= writeAt ? 1 : 0} />
						</group>
					</group>
				</>
			) : null}
			{riot ? <RiotLayer frame={frame} start={cues.riot} boomAt={at('riot', 'riot')} /> : null}
			{back ? (
				<>
					<Santa position={walkPos} facing={walkT < 1 ? 2.3 : Math.PI} pose={walkT < 1 ? walkPose(frame * 0.35) : POSES.stand} face="neutral" frame={frame} />
					{ELVES.slice(0, 5).map((e, i) => (
						<Elf key={e.seed} position={[e.x * 0.8, 0, e.z * 0.7 - 0.5]} pose={POSES.stand} face="shocked" facing={-0.6 + i * 0.25} frame={frame} rightHand={i % 2 ? <CandyCane /> : null} />
					))}
					<group position={[2.5, 0, 2.5]}>
						<Fire frame={frame} size={0.5} seed="ember" />
					</group>
				</>
			) : null}
		</group>
	);
};

const RiotLayer: React.FC<{frame: number; start: number; boomAt: number}> = ({frame, start, boomAt}) => {
	const blasts: Array<[number, Vec3, number]> = [
		[start + 4, [-2.4, 2.4, -1.0], 2.6],
		[boomAt, [1.8, 3.0, -0.8], 3.4],
		[boomAt + 10, [-0.2, 1.4, 0.6], 2.2],
		[boomAt + 18, [3.6, 1.2, 1.5], 2.4],
		[boomAt + 26, [-3.8, 1.0, 1.8], 2.4],
	];
	return (
		<group>
			{blasts.map(([t0, p, s], i) => (
				<group key={i} position={p}>
					<Fireball t={span(frame, t0, 22)} size={s} seed={`b${i}`} />
				</group>
			))}
			{/* elves going wild: jumping, arms up, throwing flaming candy canes */}
			{ELVES.map((e, i) => {
				const hop = Math.abs(Math.sin(frame * 0.45 + i)) * 0.35;
				return <Elf key={e.seed} position={[e.x, hop, e.z]} pose={i % 2 ? POSES.cheer : POSES.panic} face={i % 3 === 0 ? 'angry' : 'shocked'} facing={Math.sin(frame * 0.2 + i) * 0.6} frame={frame} rightHand={i % 2 ? <CandyCane frame={frame} fire /> : null} />;
			})}
			{/* flaming candy canes flying */}
			{[0, 1, 2, 3].map((i) => {
				const t = ((frame - start + i * 9) % 30) / 30;
				const p = arc([-3 + i * 2, 1.2, 4], [-1 + i * 1.5, 1.0, -1.5], 2.5, t);
				return (
					<group key={i} position={p} rotation={[t * 8, 0, t * 6]}>
						<CandyCane frame={frame} fire />
					</group>
				);
			})}
			{/* presents bursting */}
			{[-1.8, 0.6, 2.6].map((x, i) => {
				const t0 = start + 6 + i * 8;
				return (
					<group key={x} position={[x, 0, 2.0]}>
						{frame < t0 ? <GiftBox w={0.6} h={0.6} color={['#D71F26', '#1E9E4A', '#2F7BF6'][i]} /> : null}
						<Fireball t={span(frame, t0, 18)} size={1.3} seed={`gift${i}`} />
					</group>
				);
			})}
			{/* a reindeer runs past, tail on fire */}
			<group position={[lerp(-9, 9, span(frame, start + 4, 40)), 0, 6.2]}>
				<Reindeer frame={frame} run nose onFire />
			</group>
		</group>
	);
};

/* ── the hearing ── */
const HearingScene: React.FC<{frame: number; shot: Shot; tl: Timeline; cues: Record<Shot, number>}> = ({frame, shot, tl, cues}) => {
	const at = (scene: string, word: string) => cueOf(tl, scene, word) + 2;
	const oathUp = shot === 'oath' && frame >= at('oath', 'oath') - 6;
	const unroll = shot === 'list' ? ease.out(span(frame, cues.list, 20)) * 1.6 : shot === 'her' || shot === 'once' ? 1.6 : 0;
	const pose: Pose = shot === 'call' ? sitPhone : oathUp ? sitOath : sitStiff;
	const face: Face = shot === 'once' ? 'worried' : shot === 'her' ? 'neutral' : shot === 'call' ? 'happy' : 'neutral';
	// sweat drop on "her"/"once"
	const sweatT = shot === 'her' ? span(frame, cues.her + 18, 30) : shot === 'once' ? 1 : 0;
	return (
		<group>
			<HearingRoom frame={frame} flashes={shot === 'oath' || shot === 'list'} />
			<Santa position={[0, 0, 0.62]} facing={Math.PI} pose={pose} face={face} frame={frame} rightHand={shot === 'call' ? <Phone lit /> : null} />
			{unroll > 0 ? (
				<group position={[0.1, 0, -0.45]} rotation={[0, Math.PI, 0]}>
					<NaughtyList len={unroll} santa />
				</group>
			) : null}
			{sweatT > 0 ? (
				<mesh position={[-0.12, 1.33 - sweatT * 0.12, 0.47]}>
					<sphereGeometry args={[0.018, 10, 8]} />
					<meshStandardMaterial color="#9FD8FF" roughness={0.1} metalness={0.2} transparent opacity={0.9} />
				</mesh>
			) : null}
			{/* a lamp on Santa so the dark room still reads */}
			<pointLight position={[0, 2.3, -0.9]} intensity={7} distance={5} decay={1.5} color="#FFF0D6" />
		</group>
	);
};
