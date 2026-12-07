/**
 * FICTIONAL 3D comedy sketch: Money Mistakes "You Sold Tuesday for $1 Million" (domino chain).
 * Made-up characters only (you, a buyer, a lawyer, a judge, office workers, cows, a moon with a face); no real people or brands.
 * Ten small sets, each built at the origin and switched per shot. Every shot is keyed to samples/tuesday/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, type Pose} from '../kit/Characters3D';
import {SportsCar, Phone} from '../kit/Comedy3D';
import {Briefcase, MoneyRain, CashPile} from '../kit/Money3D';
import {Planet, Stars} from '../kit/Grandma3D';
import {HouseFront, Crate} from '../kit/FutureYou3D';
import {Bed, BillingMeter, CheeseMountain, Courtroom, Cow, DayRing, Gavel, GiantCalendar, Hourglass, HourTrolley, MilkBottle, MoonFace, Nightstand, OfficeDesk, PageInHand, Paper, TrashBag, TrashBin, TrashTower, type MoonMood} from '../kit/Tuesday3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'skip', 'trash', 'pile', 'moon', 'sue', 'hours', 'win', 'cheese', 'crash', 'cows', 'milk', 'latte', 'office', 'econ', 'restart', 'paid', 'dark', 'bill', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'h1' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');
export const NIGHT: Shot[] = ['dark', 'bill'];

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const push = (c: Cam, k: number, amount = 0.1): Cam => {
	const p = c.position.map((v, i) => lerp(v, lerp(v, c.target[i]!, amount), k)) as Vec3;
	return {...c, position: p};
};

const CAMS: Record<Shot, Cam> = {
	h1: cam([0, 1.7, 7.6], [0, 1.45, 0.3], 44),
	skip: cam([0, 1.6, 8.5], [0, 0, 0], 40),
	trash: cam([3.8, 1.7, 7.0], [1.1, 1.0, 1.4], 42),
	pile: cam([6.5, 1.6, 10.5], [1.6, 3.2, 1.4], 48),
	moon: cam([4.2, 0.6, 7.5], [1.6, 22, 1.4], 62),
	sue: cam([0.2, 1.75, 5.4], [0.2, 1.25, -0.6], 46),
	hours: cam([-0.6, 1.6, 5.0], [0.2, 1.1, 0.8], 46),
	win: cam([-2.4, 1.8, 4.6], [-0.4, 1.3, -0.8], 46),
	cheese: cam([3.4, 2.0, 9.0], [-1.4, 1.8, 1.4], 46),
	crash: cam([0.8, 1.4, 5.8], [-1.4, 1.6, 1.4], 42),
	cows: cam([0.2, 1.4, 5.2], [0, 0.85, 0], 42),
	milk: cam([2.0, 1.4, 4.6], [0.3, 0.7, 0.2], 42),
	latte: cam([0.8, 1.55, 4.4], [0, 1.4, 0], 44),
	office: cam([3.0, 2.4, 5.6], [0, 0.9, -0.3], 44),
	econ: cam([0, 0.6, 5.6], [0, 0, 0], 40),
	restart: cam([0.3, 2.9, 7.8], [0, 1.7, 0], 44),
	paid: cam([0, 1.6, 4.0], [0, 1.45, 0], 42),
	dark: cam([1.7, 1.7, 2.4], [0, 0.65, -0.4], 46),
	bill: cam([1.8, 1.7, 2.9], [0, 1.45, -0.4], 44),
	loop: cam([0, 1.7, 7.6], [0, 1.45, 0.3], 44),
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
export const HERO_TOP = '#3FA7F5';
const You: React.FC<{position: Vec3; facing?: number; pose?: Pose; face?: Face; frame: number; right?: React.ReactNode; left?: React.ReactNode; blink?: boolean}> = ({position, facing = 0, pose = POSES.stand, face = 'neutral', frame, right, left, blink}) => (
	<Character position={position} facing={facing} outfit="generic" top={HERO_TOP} hair="short" pose={pose} expression={face} rightHand={right} leftHand={left} blink={blink ?? frame % 80 < 3} />
);
const Lawyer: React.FC<{position: Vec3; facing?: number; pose?: Pose; face?: Face; frame: number}> = ({position, facing = 0, pose = POSES.carry, face = 'smug', frame}) => (
	<Character position={position} facing={facing} outfit="executive" glasses hair="short" hairColor="#5A4636" pose={pose} expression={face} rightHand={pose === POSES.carry ? <Briefcase scale={0.8} cash={false} /> : null} blink={frame % 70 < 3} />
);

const tearPose = (k: number): Pose => ({...POSES.stand, rArm: {fwd: 1.2 + k * 1.2, out: 0.25, bend: 0.4 - k * 0.3}, spine: 0.05});
const pushPose: Pose = {...POSES.stand, lArm: {fwd: 1.25, out: 0.1, bend: 0.2}, rArm: {fwd: 1.25, out: 0.1, bend: 0.2}, spine: 0.25};
const sleepPose: Pose = {...POSES.sit, spine: 0.75, head: {turn: 0, tilt: 0.55}, lArm: {fwd: 1.2, out: 0.05, bend: 1.6}, rArm: {fwd: 1.2, out: 0.05, bend: 1.6}};
const holdUp: Pose = {...POSES.stand, rArm: {fwd: 0.3, out: 2.75, bend: 0.1}, lArm: {fwd: 0.1, out: 0.3, bend: 0.2}, spine: -0.05, head: {turn: 0, tilt: -0.25}};
const lookUp: Pose = {...POSES.shocked, head: {turn: 0, tilt: -0.6}, spine: -0.1};

/* ───────────── sets ───────────── */
const CalendarSet: React.FC<{frame: number; tear: number; giveAt: number}> = ({frame, tear, giveAt}) => {
	const g = ease.out(span(frame, giveAt, 8));
	return (
		<group>
			<GiantCalendar tear={tear} />
			<You position={[-1.15, 0, 0.9]} facing={0.45} pose={tear > 0.6 ? {...POSES.give, rArm: {fwd: 1.0, out: 0.35, bend: 0.3}} : tearPose(tear)} face={tear > 0.3 ? 'happy' : 'smug'} frame={frame} right={tear > 0.6 ? <PageInHand /> : null} />
			<Character position={[1.2, 0, 0.9]} facing={-0.5} outfit="businessperson" hair="short" hairColor="#2A2A2A" pose={g > 0 ? POSES.give : POSES.carry} expression="smug" rightHand={<Briefcase open={g} scale={1.1} />} blink={frame % 66 < 3} />
			<mesh position={[0, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[30, 30]} />
				<meshStandardMaterial color="#E9E2D3" roughness={0.95} />
			</mesh>
			<mesh position={[0, 2.5, -1.2]} receiveShadow>
				<boxGeometry args={[30, 5, 0.1]} />
				<meshStandardMaterial color="#F2C94C" roughness={0.9} />
			</mesh>
		</group>
	);
};

const SpaceSet: React.FC<{frame: number; gone: number; stop?: number}> = ({frame, gone, stop}) => {
	const f = stop !== undefined ? Math.min(frame, stop) : frame;
	return (
		<group>
			<Stars count={500} radius={60} />
			<group scale={1.5}>
				<Planet spin={f * 0.01} />
			</group>
			<group rotation={[0.25, 0, 0.12]}>
				<DayRing frame={f} r={2.6} gone={gone} />
			</group>
		</group>
	);
};

const StreetSet: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>; tl: Timeline}> = ({frame, shot, cues, tl}) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const towerH = shot === 'trash' ? 0 : shot === 'pile' ? lerp(1.2, 9, ease.inOut(span(frame, cues.pile, cues.moon - cues.pile))) : 34;
	const hitT = shot === 'moon' ? span(frame, at('moon', 'moon') - 4, 6) : 1;
	const mood: MoonMood = shot === 'moon' ? (hitT < 1 ? 'calm' : 'shocked') : 'smug';
	const drop = shot === 'cheese' ? ease.in(span(frame, at('cheese', 'cheese') - 2, 9)) : shot === 'crash' ? 1 : 0;
	const showCheese = shot === 'cheese' || shot === 'crash';
	const squash = showCheese && drop >= 1 ? 0.35 : 1;
	return (
		<group>
			<HouseFront />
			{/* bins at the kerb */}
			{[1.2, 1.9].map((x, i) => (
				<group key={x} position={[x, 0, 1.0]} rotation={[0, -0.2, 0]}>
					<TrashBin lid={0.6 + i * 0.2} />
				</group>
			))}
			{shot === 'trash' || shot === 'pile' ? (
				<group>
					{[
						[0.8, 1.6, 0],
						[2.4, 1.5, 1],
						[1.5, 1.9, 2],
						[2.9, 0.9, 0],
						[0.4, 1.0, 1],
					].map(([x, z, t], i) => (
						<group key={i} position={[x!, 0, z!]} rotation={[0, i, 0]}>
							<TrashBag tone={t} />
						</group>
					))}
				</group>
			) : null}
			{towerH > 0 && !showCheese ? (
				<group position={[1.6, 0, 1.4]}>
					<TrashTower height={towerH} width={shot === 'moon' ? 3 : 1.6} />
				</group>
			) : null}
			{shot === 'moon' ? (
				<group position={[1.6 + (hitT >= 1 ? Math.sin(frame * 2.1) * 0.15 : 0), 38, 1.4]} rotation={[0.9, -0.4, 0]}>
					<MoonFace r={4} mood={mood} frame={frame} />
				</group>
			) : null}
			{showCheese ? (
				<group>
					{/* the moon watches, smug, from the sky */}
					<group position={[-9, 10, -22]}>
						<MoonFace r={2.6} mood="smug" frame={frame} />
					</group>
					<group position={[-1.6, 0, 1.6]} scale={[1, squash, 1]}>
						<group rotation={[0, 0.6, 0]} scale={1.5}>
							<SportsCar />
						</group>
					</group>
					<group position={[-1.6, lerp(14, 0, drop), 1.4]}>
						<CheeseMountain level={1} radius={2.3} />
					</group>
					<You position={[1.6, 0, 3.1]} facing={-0.6} pose={drop >= 1 ? POSES.shocked : lookUp} face="shocked" frame={frame} />
				</group>
			) : null}
			{shot === 'trash' ? <You position={[0.3, 0, 2.4]} facing={0.6} pose={POSES.worried} face="worried" frame={frame} /> : null}
		</group>
	);
};

const CourtSet: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>; tl: Timeline}> = ({frame, shot, cues, tl}) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const winAt = at('win', 'win');
	const gav = shot === 'win' ? Math.max(0, 1 - Math.abs(frame - winAt) / 4) : 0;
	const trolleyX = shot === 'hours' ? lerp(-5.5, -1.6, ease.out(span(frame, at('hours', 'buy') - 6, 16))) : shot === 'win' ? -1.6 : null;
	const moonMood: MoonMood = shot === 'sue' ? 'angry' : shot === 'hours' ? 'angry' : 'shocked';
	const meter = shot === 'win' ? (Math.floor(frame / 5) % 2 ? '--:--' : '  :  ') : '$950/HR';
	return (
		<group>
			<Courtroom />
			{/* judge */}
			<Character position={[0, 0.35, -3.0]} facing={0} outfit="generic" top="#161616" hair="short" hairColor="#CFCFCF" glasses pose={shot === 'win' && gav > 0 ? {...POSES.stand, rArm: {fwd: 1.5, out: 0.2, bend: 0.6 + gav}} : POSES.stand} expression={shot === 'win' ? 'shocked' : 'neutral'} blink={frame % 77 < 3} />
			<group position={[0.55, 1.37, -2.25]}>
				<Gavel hit={gav} />
			</group>
			{/* plaintiff: the moon, with its lawyer */}
			<group position={[1.3, 1.25, 0.15]} rotation={[0, -0.25, 0]}>
				<MoonFace r={0.72} mood={moonMood} frame={frame} />
			</group>
			{shot === 'sue' ? (
				<group position={[1.0, 0.79, 0.45]} rotation={[-1.45, 0, 0.2]}>
					<Paper text="COMPLAINT" scale={1.1} />
				</group>
			) : null}
			<Lawyer position={[2.55, 0, 0.75]} facing={-0.45} pose={shot === 'win' ? POSES.shocked : POSES.carry} face={shot === 'win' ? 'shocked' : 'smug'} frame={frame} />
			<group position={[3.25, 0, -0.4]} rotation={[0, -0.4, 0]}>
				<BillingMeter text={meter} />
			</group>
			{/* you */}
			<You position={trolleyX !== null && shot === 'hours' ? [trolleyX - 0.75, 0, 1.6] : [-1.3, 0, 0.85]} facing={shot === 'hours' ? Math.PI / 2 : 0.35} pose={shot === 'hours' ? pushPose : shot === 'win' ? POSES.cheer : POSES.shocked} face={shot === 'win' ? 'happy' : shot === 'hours' ? 'smug' : 'shocked'} frame={frame} />
			{trolleyX !== null ? (
				<group position={[trolleyX, 0, 1.6]} rotation={[0, -Math.PI / 2, 0]}>
					<HourTrolley />
				</group>
			) : null}
		</group>
	);
};

const FarmSet: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>}> = ({frame, shot, cues}) => {
	const walk = shot === 'milk' ? (frame - cues.milk) * 0.35 : 0;
	const away = shot === 'milk' ? (frame - cues.milk) * 0.03 : 0;
	return (
		<group>
			{/* barn */}
			<group position={[0, 0, -3.2]}>
				<mesh position={[0, 1.4, 0]} castShadow receiveShadow>
					<boxGeometry args={[4.4, 2.8, 2.4]} />
					<meshStandardMaterial color="#B8352E" roughness={0.85} />
				</mesh>
				<mesh position={[0, 1.1, 1.21]}>
					<boxGeometry args={[1.6, 2.2, 0.02]} />
					<meshStandardMaterial color="#F4EEE2" roughness={0.9} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 1.15, 3.35, 0]} rotation={[0, 0, s * -0.75]} castShadow>
						<boxGeometry args={[3.2, 0.12, 2.6]} />
						<meshStandardMaterial color="#4A4040" roughness={0.85} />
					</mesh>
				))}
				<group position={[0, 2.45, 1.25]}>
					<Paper text="CLOSED" scale={1.6} />
				</group>
			</group>
			{/* fence */}
			{Array.from({length: 9}, (_, i) => (
				<mesh key={i} position={[-4 + i, 0.45, -1.4]} castShadow>
					<boxGeometry args={[0.08, 0.9, 0.08]} />
					<meshStandardMaterial color="#8A6A48" roughness={0.8} />
				</mesh>
			))}
			{[0.35, 0.75].map((y) => (
				<mesh key={y} position={[0, y, -1.4]}>
					<boxGeometry args={[8.2, 0.06, 0.04]} />
					<meshStandardMaterial color="#8A6A48" roughness={0.8} />
				</mesh>
			))}
			{/* the cows */}
			{[
				[-1.4, 0.2, 0.5],
				[0.1, -0.1, -0.2],
				[1.5, 0.3, -0.5],
			].map(([x, z, f], i) => (
				<group key={i} position={[x! + (shot === 'milk' ? -away * (i - 1) * 0.6 : 0), 0, z! - away]} rotation={[0, f! + (shot === 'milk' ? Math.PI : 0), 0]}>
					<Cow frame={frame + i * 9} face="sad" headDrop={shot === 'cows' ? 0.6 + Math.sin(frame * 0.1 + i) * 0.1 : 0.3} walk={walk + i} blink={(frame + i * 13) % 60 < 3} />
				</group>
			))}
			{shot === 'milk' ? (
				<group position={[0.55, 0, 1.35]} rotation={[0, -0.4, 0]}>
					<Crate />
					{[-0.17, 0, 0.17].map((x) => (
						<group key={x} position={[x, 0.45, 0]}>
							<MilkBottle full={0} />
						</group>
					))}
				</group>
			) : null}
		</group>
	);
};

const CafeSet: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<mesh position={[0, 1.6, -0.6]} receiveShadow castShadow>
			<boxGeometry args={[8, 3.2, 0.2]} />
			<meshStandardMaterial color="#5B3A29" roughness={0.85} />
		</mesh>
		<mesh position={[-1.3, 1.25, -0.48]}>
			<boxGeometry args={[2.2, 1.5, 0.04]} />
			<meshStandardMaterial color="#1D2A3A" roughness={0.2} metalness={0.5} />
		</mesh>
		<mesh position={[1.15, 1.05, -0.48]}>
			<boxGeometry args={[1.0, 2.1, 0.05]} />
			<meshStandardMaterial color="#2B1D15" roughness={0.7} />
		</mesh>
		{/* awning */}
		<mesh position={[0, 2.55, -0.1]} rotation={[0.45, 0, 0]} castShadow>
			<boxGeometry args={[5.2, 0.06, 1.0]} />
			<meshStandardMaterial color="#2E8B57" roughness={0.8} />
		</mesh>
		<group position={[0, 2.95, -0.47]}>
			<Paper text="COFFEE" scale={2.2} />
		</group>
		<group position={[1.15, 1.35, -0.43]} rotation={[0, 0, Math.sin(frame * 0.12) * 0.05]}>
			<Paper text="CLOSED" scale={0.9} />
		</group>
		<group position={[-1.3, 1.3, -0.44]}>
			<Paper text="NO MILK" scale={1.3} />
		</group>
		<mesh position={[0, -0.001, 1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[30, 12]} />
			<meshStandardMaterial color="#B9B5AD" roughness={0.95} />
		</mesh>
		<Character position={[0.1, 0, 0.9]} facing={0.25} outfit="businessperson" hair="short" hairColor="#3A2A1A" pose={POSES.worried} expression="worried" rightHand={
			<mesh position={[0, -0.06, 0.03]}>
				<cylinderGeometry args={[0.04, 0.032, 0.11, 14]} />
				<meshStandardMaterial color="#FFFFFF" roughness={0.6} />
			</mesh>
		} blink={frame % 60 < 3} />
	</group>
);

const OfficeSet: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<mesh position={[0, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[30, 30]} />
			<meshStandardMaterial color="#9AA3AE" roughness={0.95} />
		</mesh>
		<mesh position={[0, 1.8, -3.2]} receiveShadow>
			<boxGeometry args={[14, 3.6, 0.1]} />
			<meshStandardMaterial color="#DDE3EA" roughness={0.9} />
		</mesh>
		{[
			[-1.6, -1.6],
			[0, -1.6],
			[1.6, -1.6],
			[-1.6, 0.2],
			[0, 0.2],
			[1.6, 0.2],
		].map(([x, z], i) => (
			<group key={i} position={[x!, 0, z!]}>
				<OfficeDesk on={false} />
				<Character position={[0, 0, 0.55]} facing={Math.PI} outfit={i % 2 ? 'businessperson' : 'executive'} hair="short" hairColor={['#2A2A2A', '#6B4A2E', '#B9B6B1'][i % 3]} pose={{...sleepPose, head: {turn: Math.sin(i) * 0.3, tilt: 0.55 + Math.sin(frame * 0.08 + i) * 0.05}}} expression="neutral" blink />
				<mesh position={[0, 0.25, 0.65]}>
					<boxGeometry args={[0.45, 0.5, 0.45]} />
					<meshStandardMaterial color="#2F3338" roughness={0.6} />
				</mesh>
			</group>
		))}
	</group>
);

const PlazaSet: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>}> = ({frame, shot, cues}) => (
	<group>
		<mesh position={[0, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[40, 40]} />
			<meshStandardMaterial color="#C9C2B4" roughness={0.95} />
		</mesh>
		{/* podium */}
		<mesh position={[0, 0.2, 0]} castShadow receiveShadow>
			<boxGeometry args={[2.4, 0.4, 1.6]} />
			<meshStandardMaterial color="#1B2A4A" roughness={0.6} />
		</mesh>
		<You position={[0, 0.4, 0.1]} facing={0} pose={shot === 'paid' ? POSES.cheer : holdUp} face="happy" frame={frame} right={shot === 'restart' ? <group position={[0, -0.05, 0]}><Hourglass scale={1.3} /></group> : null} />
		{shot === 'restart'
			? [
					[-2.5, 1.8],
					[-1.6, 2.7],
					[2.5, 1.8],
					[1.6, 2.7],
					[-3.2, 3.4],
					[3.2, 3.4],
				].map(([x, z], i) => (
					<Character key={i} position={[x!, 0, z!]} facing={Math.atan2(-x!, -z!)} outfit={i % 2 ? 'businessperson' : 'banker'} hair="short" hairColor={['#2A2A2A', '#6B4A2E', '#B9B6B1'][i % 3]} pose={{...POSES.give, rArm: {fwd: 1.4, out: 0.1, bend: 0.2}}} expression="worried" blink={(frame + i * 7) % 50 < 3} />
				))
			: null}
		{shot === 'paid' ? (
			<group>
				<MoneyRain frame={frame - cues.paid} area={{width: 4, depth: 2, top: 4}} density={1.4} />
				{[-0.9, 0.9].map((x) => (
					<group key={x} position={[x, 0.4, 0.4]}>
						<CashPile level={1} width={0.6} depth={0.4} height={0.5} />
					</group>
				))}
			</group>
		) : null}
	</group>
);

const BedroomSet: React.FC<{frame: number; shot: Shot; cues: Record<Shot, number>; tl: Timeline}> = ({frame, shot, cues, tl}) => {
	const lit = shot === 'bill' || frame >= cueOf(tl, 'dark', 'bills');
	return (
		<group>
			<mesh position={[0, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[12, 12]} />
				<meshStandardMaterial color="#3A3650" roughness={0.95} />
			</mesh>
			<mesh position={[0, 1.6, -1.25]} receiveShadow>
				<boxGeometry args={[8, 3.2, 0.1]} />
				<meshStandardMaterial color="#4B5878" roughness={0.95} />
			</mesh>
			{/* window with the moon, still mad */}
			<mesh position={[-1.7, 1.7, -1.19]}>
				<boxGeometry args={[1.1, 1.1, 0.02]} />
				<meshStandardMaterial color="#0C1430" roughness={0.3} />
			</mesh>
			<group position={[-1.75, 1.75, -1.6]}>
				<MoonFace r={0.32} mood="smug" frame={frame} />
			</group>
			<Bed />
			<group position={[0.85, 0, -0.75]}>
				<Nightstand />
				{shot === 'dark' ? (
					<group position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0.3]} scale={1.6}>
						<Phone lit={lit} />
					</group>
				) : null}
			</group>
			{lit ? <pointLight position={[0.7, 0.9, -0.5]} intensity={shot === 'bill' ? 4 : 2.5} distance={3} color="#9FD0FF" /> : null}
			{shot === 'dark' ? (
				<group position={[0, 0.66, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
					<You position={[0, 0, 0]} pose={POSES.stand} face="neutral" frame={frame} blink />
				</group>
			) : (
				<You position={[0, 0.5, -0.45]} facing={0.2} pose={{...POSES.sit, lLeg: {fwd: 1.5, bend: 0}, rLeg: {fwd: 1.5, bend: 0}, rArm: {fwd: 0.75, out: 0.2, bend: 0.5}}} face="shocked" frame={frame} right={<Phone lit />} />
			)}
		</group>
	);
};

/* ───────────── the scene ───────────── */
export const Tuesday3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const night = NIGHT.includes(shot);

	let c = push(CAMS[shot], ease.out(k), shot === 'pile' ? -0.35 : 0.12);
	const kick = shot === 'cheese' ? at('cheese', 'cheese') + 7 : shot === 'win' ? at('win', 'win') : shot === 'sue' ? at('sue', 'sues') : -99;
	const shake = Math.max(0, 1 - (frame - kick) / 10) * (frame >= kick ? 0.4 : 0) + Math.max(0, 1 - local / 6) * 0.15;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.06 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.05 * shake, c.position[2]]};

	const set = shot === 'h1' || shot === 'loop' ? 'cal' : shot === 'skip' || shot === 'econ' ? 'space' : ['trash', 'pile', 'moon', 'cheese', 'crash'].includes(shot) ? 'street' : ['sue', 'hours', 'win'].includes(shot) ? 'court' : shot === 'cows' || shot === 'milk' ? 'farm' : shot === 'latte' ? 'cafe' : shot === 'office' ? 'office' : shot === 'restart' || shot === 'paid' ? 'plaza' : 'bed';
	const stage = {
		cal: {sky: '#F2C94C', ground: '#E9E2D3', floor: 0, fogNear: 30, fogFar: 120, dim: 1},
		space: {sky: '#05060C', ground: '#05060C', floor: 0, fogNear: 200, fogFar: 400, dim: shot === 'econ' ? lerp(1, 0.45, ease.out(span(frame, at('econ', 'stops'), 14))) : 1},
		street: {sky: '#9ED6F7', ground: '#7FBF5E', floor: 120, fogNear: 60, fogFar: 260, dim: 1},
		court: {sky: '#E9DEC8', ground: '#A7764A', floor: 0, fogNear: 30, fogFar: 120, dim: 1},
		farm: {sky: '#9ED6F7', ground: '#7FBF5E', floor: 80, fogNear: 30, fogFar: 140, dim: 1},
		cafe: {sky: '#9ED6F7', ground: '#B9B5AD', floor: 0, fogNear: 30, fogFar: 120, dim: 1},
		office: {sky: '#DDE3EA', ground: '#9AA3AE', floor: 0, fogNear: 30, fogFar: 120, dim: 0.85},
		plaza: {sky: '#9ED6F7', ground: '#C9C2B4', floor: 0, fogNear: 30, fogFar: 140, dim: 1},
		bed: {sky: '#0C1022', ground: '#3A3650', floor: 0, fogNear: 20, fogFar: 80, dim: 0.35},
	}[set];
	const tear = shot === 'h1' ? ease.out(span(frame, 13, 12)) : 0;
	const gone = shot === 'skip' ? ease.in(span(frame, at('skip', 'skips') - 2, 14)) : 1;

	return (
		<Stage3D width={width} height={height} camera={c} look="day" dim={stage.dim} sky={stage.sky} ground={stage.ground} fogNear={stage.fogNear} fogFar={stage.fogFar} floor={stage.floor}>
			{set === 'cal' ? <CalendarSet frame={frame} tear={tear} giveAt={shot === 'h1' ? at('hook', '1000000') - 8 : 99999} /> : null}
			{set === 'space' ? <SpaceSet frame={frame} gone={gone} stop={shot === 'econ' ? at('econ', 'stops') : undefined} /> : null}
			{set === 'street' ? <StreetSet frame={frame} shot={shot} cues={cues} tl={tl} /> : null}
			{set === 'court' ? <CourtSet frame={frame} shot={shot} cues={cues} tl={tl} /> : null}
			{set === 'farm' ? <FarmSet frame={frame} shot={shot} cues={cues} /> : null}
			{set === 'cafe' ? <CafeSet frame={frame} /> : null}
			{set === 'office' ? <OfficeSet frame={frame} /> : null}
			{set === 'plaza' ? <PlazaSet frame={frame} shot={shot} cues={cues} /> : null}
			{set === 'bed' ? <BedroomSet frame={frame} shot={shot} cues={cues} tl={tl} /> : null}
		</Stage3D>
	);
};
