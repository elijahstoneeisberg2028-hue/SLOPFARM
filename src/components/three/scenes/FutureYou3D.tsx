/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #13 "You Borrowed a Billion Dollars From Future You".
 * Made-up characters only (you at every age, a baby you); no real people or brands.
 * One set at the origin: your house front (door at x = 0, z = -2.2), the path out to +Z, and your new jet parked
 * on the lawn to the right. Every shot is keyed to a word of samples/future-you/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, type Pose} from '../kit/Characters3D';
import {Sunglasses} from '../kit/Comedy3D';
import {CashPile, MoneyBag} from '../kit/Money3D';
import {Puff} from '../kit/Retro3D';
import {Airliner} from '../kit/BuyLow3D';
import {Cane, Crate, HouseFront, LaundryLine, Ponytail, Wheels} from '../kit/FutureYou3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'jet', 'knock', 'his', 'who', 'pony', 'old', 'dark', 'baby', 'fact', 'fjet', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	jet: cueOf(tl, 'jet'),
	knock: cueOf(tl, 'knock'),
	his: cueOf(tl, 'his'),
	who: cueOf(tl, 'who'),
	pony: cueOf(tl, 'pony'),
	old: cueOf(tl, 'old'),
	dark: cueOf(tl, 'dark'),
	baby: cueOf(tl, 'baby'),
	fact: cueOf(tl, 'fact'),
	fjet: cueOf(tl, 'fjet'),
	loop: cueOf(tl, 'loop'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');
export const NIGHT: Shot[] = ['dark', 'baby', 'loop'];
/** Age of the "you" who is paying, per shot (the on-screen tag). null = hide. */
export const PAYER: Record<Shot, string | null> = {h1: null, jet: 'FUTURE YOU', knock: 'YOU, AGE 50', his: 'YOU, AGE 60', who: 'YOU, AGE 99', pony: 'YOU, AGE 70', old: 'YOU, AGE 102', dark: '???', baby: 'YOU, AGE 1', fact: null, fjet: null, loop: 'YOU, AGE 50'};

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const CAMS: Record<Shot, Cam> = {
	h1: cam([0.2, 1.5, 5.8], [0.15, 1.15, 0.8], 40),
	jet: cam([3.4, 1.5, 7.2], [5.5, 1.25, 1.8], 42),
	knock: cam([2.5, 1.65, 0.9], [0, 1.3, -1.8], 40),
	his: cam([2.3, 1.7, 2.0], [0.05, 1.2, -1.1], 42),
	who: cam([1.9, 2.6, -1.4], [0.4, 0.9, 2.2], 48),
	pony: cam([2.9, 1.85, 0.75], [0.0, 1.35, 0.2], 36),
	old: cam([4.3, 1.9, 5.0], [6.1, 1.55, 1.5], 40),
	dark: cam([1.4, 0.95, 0.6], [0, 0.55, -1.7], 40),
	baby: cam([0.3, 0.72, -0.4], [0, 0.55, -1.5], 38),
	fact: cam([-4.5, 7, 9.5], [1.8, 0.4, 0.8], 46),
	fjet: cam([-5.5, 3.0, 19], [7.2, 1.0, 2.5], 40),
	loop: cam([0.7, 1.6, 1.6], [0, 1.4, -1.8], 40),
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
export const HERO_TOP = '#3FA7F5';

/* the queue of future yous, oldest at the back */
const LINE: Array<{p: Vec3; age: number; hair: string; top: string; hunch: number; cane?: boolean; pony?: boolean}> = [
	{p: [0.05, 0, -1.3], age: 50, hair: '#7E7A76', top: '#5E93C2', hunch: 0.04},
	{p: [0.15, 0, -0.5], age: 60, hair: '#9A9692', top: '#6C9BC4', hunch: 0.08},
	{p: [0.0, 0, 0.25], age: 70, hair: '#B9B6B1', top: '#7BA4C6', hunch: 0.12, pony: true},
	{p: [0.2, 0, 1.0], age: 78, hair: '#CFCCC8', top: '#88ABC7', hunch: 0.18, cane: true},
	{p: [0.05, 0, 1.75], age: 85, hair: '#DEDBD7', top: '#93B0C6', hunch: 0.22, cane: true},
	{p: [0.45, 0, 2.5], age: 90, hair: '#ECEAE6', top: '#9DB4C4', hunch: 0.27, cane: true},
	{p: [0.95, 0, 3.2], age: 95, hair: '#F6F5F2', top: '#A7B8C2', hunch: 0.32, cane: true},
	{p: [1.55, 0, 3.8], age: 99, hair: '#FFFFFF', top: '#B0BCC1', hunch: 0.36, cane: true},
];
const oldPose = (hunch: number, frame = 0, i = 0): Pose => ({...POSES.stand, spine: hunch, head: {turn: 0, tilt: -hunch * 0.6}, rArm: {fwd: 0.35, out: 0.12, bend: 0.4}, lArm: {fwd: 0.05 + Math.sin(frame * 0.1 + i) * 0.03, out: 0.1, bend: 0.3}});
const angry: Pose = {...POSES.stand, rArm: {fwd: 1.1, out: 0.2, bend: 0.4}, lArm: {fwd: 0.4, out: 0.35, bend: 1.4}, spine: 0.1, head: {turn: 0, tilt: -0.05}};
const knockPose = (frame: number): Pose => ({...POSES.stand, rArm: {fwd: 1.5, out: 0.1, bend: 1.4 + Math.max(0, Math.sin(frame * 1.1)) * 0.5}, spine: 0.05});
const wave = (frame: number): Pose => ({...POSES.sit, rArm: {fwd: 0.3, out: 2.4 + Math.sin(frame * 0.4) * 0.3, bend: 0.4}, spine: 0.25, head: {turn: 0, tilt: -0.1}});

const You: React.FC<{position: Vec3; facing: number; pose: Pose; face: Face; frame: number; hair?: string; top?: string; scale?: number; head?: React.ReactNode; right?: React.ReactNode; left?: React.ReactNode}> = ({position, facing, pose, face, frame, hair, top = HERO_TOP, scale = 1, head, right, left}) => (
	<Character position={position} facing={facing} scale={scale} outfit="generic" top={top} hair="short" hairColor={hair} pose={pose} expression={face} headProp={head} rightHand={right} leftHand={left} blink={(frame + position[2] * 13) % 75 < 3} />
);

const Jet: React.FC<{frame: number; x?: number; z?: number; rusty?: boolean; tilt?: number}> = ({frame, x = 6.5, z = 0.5, rusty, tilt = 0}) => (
	<group position={[x, 0, z]} rotation={[0, 0, tilt]}>
		<group position={[0, 0.55, 0]} scale={0.45}>
			<Airliner frame={frame} faceAt={null} rusty={rusty} still />
		</group>
		<group position={[0, 0, -0.22]}>
			<Wheels />
		</group>
	</group>
);

export const FutureYou3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const at = (scene: string, word: string, nth = 0) => cueOf(tl, scene, word, nth) + 2;
	const night = NIGHT.includes(shot);

	let c = push(CAMS[shot], ease.out(k), shot === 'who' ? -0.25 : shot === 'fact' ? 0.08 : 0.1);
	const knockAt = shot === 'knock' ? at('knock', 'knocks') : shot === 'dark' ? at('dark', 'knocks') : -99;
	let shake = Math.max(0, 1 - (frame - knockAt) / 10) * (frame >= knockAt ? 0.35 : 0);
	if (shot === 'h1') shake += Math.max(0, 1 - local / 10) * 0.25;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.05 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.04 * shake, c.position[2]]};

	// who is standing in the queue
	const shown = shot === 'knock' ? 1 : shot === 'his' ? 2 : shot === 'who' || shot === 'pony' || shot === 'fact' ? LINE.length : 0;
	const popIn = (i: number) => (shot === 'who' && i >= 2 ? ease.back(span(frame, cues.who + 4 + (i - 2) * 4, 6)) : shot === 'his' && i === 1 ? ease.back(span(frame, cues.his + 6, 6)) : 1);
	const doorOpen = shot === 'knock' ? ease.out(span(frame, at('knock', 'knocks') + 10, 8)) : shot === 'his' || shot === 'who' || shot === 'pony' || shot === 'fact' ? 1 : 0;
	const old = LINE[0]!;
	const rustyX = shot === 'fjet' ? lerp(22, 6.6, ease.out(span(frame, cues.fjet - 4, 34))) : 6.6;

	return (
		<Stage3D width={width} height={height} camera={c} look="day" dim={night ? 0.4 : 1} sky={night ? '#0F1630' : '#9ED6F7'} ground={night ? '#2E4A2C' : '#7FBF5E'} fogNear={night ? 10 : 30} fogFar={night ? 40 : 120} floor={80}>
			<HouseFront open={doorOpen} night={night} />
			<Jet frame={frame} />
			{shot === 'fjet' ? (
				<group>
					<Jet frame={frame} x={rustyX} z={4.3} rusty tilt={0.04} />
					{shot === 'fjet'
						? [0, 1, 2].map((i) => (
								<group key={i} position={[rustyX + 3.4, 1.0 + i * 0.2, 4.1]}>
									<Puff t={((frame * 0.03 + i * 0.33) % 1) * 0.9 + 0.05} size={1.2} seed={`exh${i}`} />
								</group>
							))
						: null}
				</group>
			) : null}

			{/* the 102-year-old lives on the wing: crate, laundry */}
			{shot !== 'h1' && shot !== 'jet' ? (
				<group>
					<group position={[6.15, 0.55, 1.75]}>
						<Crate />
						<Character position={[0, 0, 0.05]} facing={0.5} outfit="generic" top="#C9B8D8" hair="short" hairColor="#FFFFFF" pose={shot === 'old' ? wave(frame) : {...POSES.sit, spine: 0.3}} expression={shot === 'old' ? 'happy' : 'neutral'} blink={frame % 70 < 3} />
					</group>
					<LaundryLine from={[5.2, 1.35, 0.15]} to={[7.6, 1.15, 2.4]} frame={frame} />
				</group>
			) : null}

			{/* hook + jet: young you with the money */}
			{shot === 'h1' ? (
				<group>
					<You position={[-0.35, 0, 1.6]} facing={0.15} pose={POSES.holdMoney} face="happy" frame={frame} right={<MoneyBag scale={0.7} bounce={frame / 40} />} />
					<group position={[0.75, 0, 1.3]}>
						<CashPile level={1} width={0.9} depth={0.6} height={0.8} />
					</group>
				</group>
			) : null}
			{shot === 'jet' ? <You position={[5.0, 0, 3.1]} facing={0.35} pose={frame >= at('jet', 'genius') - 4 ? POSES.cheer : POSES.smug} face="happy" frame={frame} head={<Sunglasses />} /> : null}

			{/* the door: young you answers, the queue of future yous */}
			{(shot === 'knock' && doorOpen > 0.25) || shot === 'his' ? <You position={[0, 0, -2.0]} facing={0} pose={POSES.shocked} face="shocked" frame={frame} head={<Sunglasses />} /> : null}
			{LINE.slice(0, shown).map((y, i) => {
				const s = popIn(i);
				if (s <= 0.01) return null;
				const first = i === 0;
				const facing = Math.PI + (first && shot === 'knock' ? -0.7 : Math.sin(i * 1.7) * 0.25);
				const pose = first ? (shot === 'knock' && frame < at('knock', 'knocks') + 10 ? knockPose(frame) : angry) : oldPose(y.hunch, frame, i);
				return (
					<group key={i} position={y.p} scale={[1, s, 1]}>
						<You position={[0, 0, 0]} facing={facing} pose={pose} face={first ? 'angry' : i % 3 === 0 ? 'worried' : 'angry'} frame={frame} hair={y.hair} top={y.top} head={y.pony ? <Ponytail /> : null} right={y.cane ? <Cane /> : null} />
					</group>
				);
			})}

			{/* 3 a.m.: a baby knocks */}
			{shot === 'dark' || shot === 'baby' ? (
				<You position={[0, 0, -1.55]} facing={shot === 'baby' ? 0 : Math.PI} pose={shot === 'baby' ? {...POSES.give, rArm: {fwd: 1.3, out: 0.15, bend: 0.2}} : knockPose(frame)} face={shot === 'baby' ? 'angry' : 'neutral'} frame={frame} top="#A9D8FA" scale={0.45} />
			) : null}

			{/* the loop: now YOU are fifty and broke, knocking */}
			{shot === 'loop' ? <You position={[0, 0, -1.3]} facing={Math.PI} pose={frame > cues.loop + 30 ? knockPose(frame) : {...POSES.worried}} face="worried" frame={frame} hair={old.hair} top={old.top} /> : null}
		</Stage3D>
	);
};
