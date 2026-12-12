/**
 * LOOK OVERHAUL step 3 showcase: every room dressed with its prop list (docs/LOOK_OVERHAUL.md section 4).
 * 12 cards, 2 s each, a slow push-in on each set with the hero standing in it:
 *   bedroom, kitchen, living room, office, shop (Rooms3D, `dressed`), bank, laundromat, museum (RoomsPlus + dressing),
 *   courtroom (Tuesday3D + dressing), classroom (hero at the board), bus, lift (filmed from inside the car).
 * Stills on the PC: node tools/stills.cjs DressedRoomsShowcase out/rooms 0.4 40 100 160 220 280 340 400 460 520 580 640 700
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {RoomSet, ROOMS, roomStage, type Mood, type RoomKind} from '../components/three/kit/Rooms3D';
import {BankHall, Laundromat, Museum} from '../components/three/kit/RoomsPlus';
import {Courtroom} from '../components/three/kit/Tuesday3D';
import {BankDressing, BusKit, ClassroomKit, CourtroomDressing, LaundromatDressing, LiftKit, MuseumDressing} from '../components/three/kit/RoomProps3D';
import {ease, type Vec3} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 60;
type Cam = {position: Vec3; target: Vec3; fov?: number};
type Card = {label: string; mood: Mood; stage: RoomKind; spot: Vec3; facing: number; from: Cam; to: Cam; set: (frame: number) => React.ReactNode};
const room = (kind: RoomKind, mood: Mood, label: string): Card => ({
	label,
	mood,
	stage: kind,
	spot: ROOMS[kind].spot,
	facing: ROOMS[kind].facing,
	from: ROOMS[kind].wide[0],
	to: ROOMS[kind].wide[1],
	set: (frame) => <RoomSet kind={kind} mood={mood} frame={frame} dressed />,
});
const cam = (position: Vec3, target: Vec3, fov = 48): Cam => ({position, target, fov});
const push = (c: Cam, k = 0.85): Cam => ({...c, position: c.position.map((v, i) => c.target[i]! + (v - c.target[i]!) * k) as Vec3});
const wideCard = (label: string, mood: Mood, c: Cam, spot: Vec3, set: Card['set'], facing = 0): Card => ({label, mood, stage: 'office', spot, facing, from: c, to: push(c), set});

const CARDS: Card[] = [
	room('bedroom', 'evening', 'BEDROOM'),
	room('kitchen', 'day', 'KITCHEN'),
	room('living', 'evening', 'LIVING ROOM'),
	room('office', 'day', 'OFFICE'),
	room('shop', 'day', 'SHOP'),
	wideCard('BANK', 'day', cam([0.4, 1.9, 6.4], [0.2, 1.3, -1.2]), [0.2, 0, 0.6], (f) => (
		<>
			<BankHall frame={f} />
			<BankDressing frame={f} />
		</>
	)),
	wideCard('LAUNDROMAT', 'day', cam([0.4, 1.9, 6.4], [0, 1.1, -1.2]), [0.2, 0, 0.4], (f) => (
		<>
			<Laundromat frame={f} />
			<LaundromatDressing frame={f} />
		</>
	)),
	wideCard('MUSEUM', 'evening', cam([0.6, 2.0, 7.4], [0, 1.4, -1.6]), [0.9, 0, 0.6], (f) => (
		<>
			<Museum frame={f} />
			<MuseumDressing frame={f} />
		</>
	)),
	wideCard('COURTROOM', 'day', cam([1.0, 2.3, 7.6], [0.6, 1.3, -1.6]), [0.6, 0, 1.2], (f) => (
		<>
			<Courtroom />
			<CourtroomDressing frame={f} />
		</>
	)),
	// fix 5.2: the hero stands at the front by the board, the camera is raised to look over the desks
	wideCard('CLASSROOM', 'day', cam([0.8, 2.9, 5.8], [0.6, 1.2, -2.2], 40), [1.95, 0, -2.4], (f) => <ClassroomKit frame={f} board="MONEY 101" />, -0.1),
	wideCard('BUS', 'day', cam([0.0, 1.65, 3.4], [-0.2, 1.3, -3.0], 56), [0.0, 0, 0.9], (f) => <BusKit frame={f} route="NEXT: BANK ST" stop={f % 60 > 30} />),
	// fix 5.1: the camera is inside the car, in the back corner, looking at the hero by the buttons with the floor
	// display over the door; a ceiling light inside, since the shot's key light can't reach through the walls
	wideCard(
		'LIFT',
		'evening',
		cam([-0.6, 1.7, -0.58], [0.4, 1.55, 0.6], 80),
		[0.3, 0, 0.22],
		(f) => (
			<>
				<LiftKit frame={f} doors={0} floor="7" lit={[1, 7]} />
				<pointLight position={[0, 2.2, 0]} color="#F4F7FF" intensity={7} distance={4} decay={1.5} />
			</>
		),
		-2.3,
	),
];
export const DRESSED_ROOMS_SHOWCASE_FRAMES = PER * CARDS.length;

const lerp = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	const c = CARDS[i]!;
	const t = ease.inOut(f / PER);
	const camera = {position: lerp(c.from.position, c.to.position, t), target: lerp(c.from.target, c.to.target, t), fov: c.from.fov};
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Stage3D width={1080} height={1920} camera={camera} {...roomStage(c.stage, c.mood)} grade="home" lighting="shot">
				{c.set(frame)}
				<Character {...HERO} position={c.spot} facing={c.facing} pose={POSES.stand} expression="neutral" blink={f % 70 < 3} />
			</Stage3D>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 104, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{c.label}</div>
		</AbsoluteFill>
	);
};

export const DressedRoomsShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
