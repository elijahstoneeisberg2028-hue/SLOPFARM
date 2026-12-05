/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #6 "You Bought a Mansion on a Credit Card" (bright day look).
 * Sets along X; every shot is keyed to a word of the narration (samples/mansion/timeline.json).
 *   x = 0     your mansion: the card reader, the card chain, wallet → briefcase → filing cabinet, the assistant (also you)
 *   x = 25    the cards' room          x = 36  the cards' garage          x = 52  the cards' warehouse
 *   x = 80    the cards' mansion (nicer than yours, which sits at x = 72)
 *   x = 110   the cards' cruise ship
 * Generic figures and numbered generic cards only (no real people, banks or card brands).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, type Pose} from '../kit/Characters3D';
import {Sign} from '../kit/Buildings3D';
import {Briefcase, MoneyFlow, Wallet} from '../kit/Money3D';
import {Mansion, Sunglasses, Yacht} from '../kit/Comedy3D';
import {Puff} from '../kit/Retro3D';
import {CardGarage, CardHeap, CardReader, CardRoom, CardWarehouse, FilingCabinet, NumCard} from '../kit/Cards3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['s1', 'b1', 'b2', 'ch', 'w1', 'w2', 'w3', 'a1', 'f1', 'f2', 'n1', 'k1', 'r1', 'r2', 'wh', 'cm', 'ni', 'sh', 'lp'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	s1: 0,
	b1: cueOf(tl, 'bill'),
	b2: cueOf(tl, 'bill', 'with'),
	ch: cueOf(tl, 'chain'),
	w1: cueOf(tl, 'wallet'),
	w2: cueOf(tl, 'wallet', 'briefcase'),
	w3: cueOf(tl, 'wallet', 'filing'),
	a1: cueOf(tl, 'asst'),
	f1: cueOf(tl, 'fav'),
	f2: cueOf(tl, 'fav', "don't"),
	n1: cueOf(tl, 'note'),
	k1: cueOf(tl, 'c47'),
	r1: cueOf(tl, 'room'),
	r2: cueOf(tl, 'room', 'garage'),
	wh: cueOf(tl, 'ware'),
	cm: cueOf(tl, 'cm'),
	ni: cueOf(tl, 'nicer'),
	sh: cueOf(tl, 'ship'),
	lp: cueOf(tl, 'loop'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 's1');

// ── sets ──
const HERO_TOP = '#3FA7F5';
const HERO: Vec3 = [0, 0, 0];
const READER: Vec3 = [0.62, 0, 0.25];
const MY_MANSION: Vec3 = [0.6, 0, -11];
const ROOM = 25;
const GARAGE = 36;
const WARE = 52;
const CMAN: Vec3 = [80, 0, -7];
const SMALL_MANSION: Vec3 = [72.8, 0, 0];
const SHIP: Vec3 = [110, 0, -2];

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const HOME_MED = cam([0.45, 1.6, 3.7], [0.3, 1.75, -1], 46);
const CAMS: Record<Shot, Cam> = {
	s1: HOME_MED,
	b1: cam([0.0, 1.68, 2.0], [0.0, 1.62, 0], 38),
	b2: HOME_MED,
	ch: cam([0, 1.3, 5.2], [0, 1.05, 0.9], 48),
	w1: cam([0.2, 1.62, 3.0], [0.2, 1.5, 0], 42),
	w2: cam([0.2, 1.62, 3.0], [0.2, 1.5, 0], 42),
	w3: cam([0.4, 1.62, 3.6], [0.4, 1.4, 0], 44),
	a1: cam([0.85, 1.62, 4.4], [0.85, 1.4, 0], 48),
	f1: cam([0.15, 1.66, 1.7], [0.15, 1.6, 0], 38),
	f2: cam([0.5, 1.25, 4.6], [0.6, 0.95, -0.6], 48),
	n1: cam([0.45, 1.55, 3.4], [0.45, 1.3, 0], 44),
	k1: cam([0, 1.7, 4.6], [0, 1.45, 0], 44),
	r1: cam([ROOM, 1.7, 5.6], [ROOM, 1.25, -0.6], 46),
	r2: cam([GARAGE, 1.7, 7.4], [GARAGE, 1.4, -1], 46),
	wh: cam([WARE, 3.2, 16.5], [WARE, 3.0, -3.5], 46),
	cm: cam([CMAN[0], 2.6, 14], [CMAN[0], 2.2, -4], 50),
	ni: cam([76.5, 2.4, 19], [76.5, 3.0, -4], 56),
	sh: cam([SHIP[0] + 11, 13, 17], [SHIP[0] + 3.2, 2.6, -2], 46),
	lp: HOME_MED,
};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';
const swipePose: Pose = {...POSES.point, rArm: {fwd: 1.05, out: 0.35, bend: 0.35}, head: {turn: 0.5, tilt: 0.15}};
const holdOut: Pose = {...POSES.stand, rArm: {fwd: 1.2, out: 0.25, bend: 0.5}, lArm: {fwd: 0.2, out: 0.1, bend: 0.2}};
const whisper: Pose = {...POSES.stand, rArm: {fwd: 0.6, out: 0.4, bend: 2.3}, head: {turn: 0.55, tilt: 0.12}, spine: 0.06};
const shrug: Pose = {...POSES.stand, lArm: {fwd: 0.3, out: 0.7, bend: 1.4}, rArm: {fwd: 0.3, out: 0.7, bend: 1.4}, head: {turn: 0, tilt: 0.15}};
const sad: Pose = {...POSES.worried, spine: 0.25, head: {turn: 0, tilt: 0.35}};

/** Floating name tag above a head (same look as #5's "ALSO YOU"). */
const Tag: React.FC<{at: Vec3; text: string; pop?: number; color?: string}> = ({at, text, pop = 1, color = '#FFD400'}) =>
	pop <= 0 ? null : (
		<group position={[at[0], 1.84, at[2]]} scale={ease.back(Math.min(1, pop))}>
			<Sign w={0.075 * text.length + 0.12} h={0.13} text={text} opts={{fg: '#111', bg: color, face: 'sans', weight: 900, border: '#111'}} lit />
		</group>
	);

const Shades: React.FC = () => (
	<group position={[0, -0.02, -0.15]} scale={1.35}>
		<Sunglasses />
	</group>
);

export const Mansion3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	let c = push(CAMS[shot], ease.out(k), shot === 'wh' ? 0.18 : 0.1);
	const shake = shot === 'k1' ? Math.max(0, 1 - local / 16) * 1.2 : shot === 'b1' ? Math.max(0, 1 - local / 8) * 0.4 : shot === 'w3' ? Math.max(0, 1 - local / 10) * 0.5 : shot === 'r2' ? Math.max(0, 1 - local / 14) * 0.6 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};

	const atHome = idx <= SHOTS.indexOf('k1') || shot === 'lp';

	// ── hero ──
	let hPose: Pose = POSES.stand;
	let hFace: Face = 'happy';
	let hFacing = 0.3;
	let hPos: Vec3 = HERO;
	let swipeCard = 0; // card number in the reader
	let swipeT = 0;
	if (shot === 's1' || shot === 'lp' || shot === 'b2') {
		hPose = swipePose;
		hFace = shot === 'b2' ? 'smug' : 'happy';
		hFacing = 0.85;
		swipeCard = shot === 'b2' ? 2 : 1;
		swipeT = shot === 'lp' ? span(frame, cueOf(tl, 'loop', 'credit'), 10) : shot === 's1' ? span(frame, cueOf(tl, 'hook', 'credit'), 10) : span(local, 2, 12);
	} else if (shot === 'b1') {
		hPose = POSES.shocked;
		hFace = 'shocked';
		hFacing = 0;
	} else if (shot === 'ch') {
		hPose = shrug;
		hFace = 'neutral';
		hPos = [-100, 0, 0];
		hFacing = 0.6;
	} else if (shot === 'w1' || shot === 'w2') {
		hPose = holdOut;
		hFace = shot === 'w2' ? 'worried' : 'smug';
		hFacing = 0.1;
	} else if (shot === 'w3' || shot === 'a1') {
		hPose = shot === 'a1' ? POSES.point : POSES.shocked;
		hFace = shot === 'a1' ? 'smug' : 'shocked';
		hFacing = shot === 'a1' ? 0.9 : 0.3;
	} else if (shot === 'f1') {
		hPose = whisper;
		hFace = 'smug';
		hFacing = 0.35;
	} else if (shot === 'f2') {
		hPose = whisper;
		hFace = 'worried';
		hFacing = 0.35;
	} else if (shot === 'n1') {
		hPose = mixPose(POSES.cheer, POSES.stand, 0.4);
		hFace = 'happy';
		hFacing = 0.6;
	} else if (shot === 'k1') {
		hPose = POSES.panic;
		hFace = 'shocked';
		hFacing = 0;
	}

	// card counter thrown into the chain (two's / three / four)
	const chainAt = [cueOf(tl, 'chain', "two's"), cueOf(tl, 'chain', 'three'), cueOf(tl, 'chain', 'four')];

	// storage fill levels
	const roomFill = shot === 'r1' ? lerp(0.25, 0.7, ease.out(span(local, 0, 40))) : 0.7;
	const garageBulge = shot === 'r2' ? ease.back(span(local, 2, 14)) : 0;
	const wareFill = shot === 'wh' ? lerp(0.1, 0.95, ease.inOut(span(frame, cues.wh + 4, Math.max(10, cueOf(tl, 'ware', 'tuesday') - cues.wh)))) : 0.95;

	return (
		<Stage3D width={width} height={height} camera={c} look="day" fogNear={40} fogFar={120} floor={320}>
			{/* ── your mansion ── */}
			<group position={MY_MANSION} scale={3.6}>
				<Mansion />
			</group>
			{atHome ? (
				<>
					<Character position={hPos} facing={hFacing} outfit="generic" top={HERO_TOP} hair="short" pose={hPose} expression={hFace} blink={frame % 75 < 3} />
					{shot === 's1' || shot === 'b2' || shot === 'lp' || shot === 'b1' ? (
						<group position={READER} rotation={[0, -0.5, 0]}>
							<CardReader approved={swipeT >= 1} />
						</group>
					) : null}
					{swipeCard ? (
						<group position={[READER[0] - 0.12, 1.32 - 0.2 * ease.inOut(swipeT), READER[2] + 0.12]} rotation={[0, -0.5, 0]} scale={0.55}>
							<NumCard n={swipeCard} />
						</group>
					) : null}
				</>
			) : null}

			{/* the chain: card 2, 3, 4 hop in; each pays the one before */}
			{shot === 'ch'
				? [2, 3, 4].map((n, i) => {
						const t = frame - chainAt[i]!;
						if (t < 0) return null;
						const x = -0.85 + i * 0.85;
						const hop = Math.abs(Math.sin(frame * 0.25 + i)) * 0.08;
						return (
							<group key={n} position={[x, 0.95 + hop, 0.9]} scale={1.8 * ease.back(Math.min(1, t / 6))}>
								<NumCard n={n} eyes look={[-0.8, 0]} glare={n === 2} />
							</group>
						);
					})
				: null}
			{shot === 'ch' ? (
				<>
					<MoneyFlow from={[0, 1.3, 0.9]} to={[-0.85, 1.3, 0.9]} frame={frame} start={chainAt[1]! + 4} count={4} interval={3} flight={10} lift={0.3} />
					<MoneyFlow from={[0.85, 1.3, 0.9]} to={[0, 1.3, 0.9]} frame={frame} start={chainAt[2]! + 4} count={4} interval={3} flight={10} lift={0.3} />
				</>
			) : null}

			{/* wallet → briefcase → filing cabinet */}
			{shot === 'w1' ? (
				<group position={[0.28, 1.15, 0.42]} rotation={[0.2, -0.2, 0]} scale={2.4 + 0.4 * ease.out(span(local, 0, 20))}>
					<Wallet open={0.6} notes={6} />
				</group>
			) : null}
			{shot === 'w2' ? (
				<group position={[0.3, 0.75, 0.45]} rotation={[0, -0.3, 0]} scale={1.5}>
					<Briefcase open={0.35 + 0.1 * Math.sin(frame * 0.8)} cash={false} />
					<group position={[0, 0.3, 0]}>
						<CardHeap width={0.4} depth={0.25} maxHeight={0.12} count={20} seed="bc" frame={frame} tumble={false} />
					</group>
				</group>
			) : null}
			{shot === 'w3' || shot === 'a1' ? (
				<group position={[0.8, 0, 0.15]} rotation={[0, -0.25, 0]}>
					<FilingCabinet burst={shot === 'w3' ? ease.back(span(local, 2, 10)) : 1} frame={frame} />
				</group>
			) : null}
			{shot === 'w3' ? (
				<group position={[0.8, 0, 0.15]}>
					<Puff t={span(local, 0, 14)} size={1.0} seed="fc" />
				</group>
			) : null}
			{shot === 'a1' ? (
				<>
					<Character position={[1.45, 0, 0.35]} facing={-0.5} outfit="executive" hair="short" pose={POSES.holdMoney} expression="neutral" blink={frame % 60 < 3} />
					<group position={[1.3, 1.05, 0.75]} rotation={[0, -0.4, 0]} scale={0.7}>
						<NumCard n={9} />
					</group>
					<Tag at={[1.45, 0, 0.35]} text="ALSO YOU" pop={(local - 4) / 6} color="#FF9F1C" />
				</>
			) : null}

			{/* the favourite: card seven (the others are watching) */}
			{shot === 'f1' || shot === 'f2' ? (
				<group position={[0.3, 1.32, 0.35]} rotation={[0, -0.5, 0.05 * Math.sin(frame * 0.3)]} scale={0.75}>
					<NumCard n={7} eyes look={[-0.9, 0.2]} />
				</group>
			) : null}
			{shot === 'f2'
				? [2, 3, 4, 5, 6].map((n, i) => (
						<group key={n} position={[-0.6 + i * 0.62, 0, -1.2 - (i % 2) * 0.25]} rotation={[0, -0.15, 0]} scale={1.7}>
							<NumCard n={n} eyes glare look={[-0.7, 0]} />
						</group>
					))
				: null}

			{/* a thank-you note from card twenty */}
			{shot === 'n1' ? (
				<group position={[0.85, 0.85 + Math.abs(Math.sin(frame * 0.2)) * 0.08, 0.4]} rotation={[0, -0.5, 0]} scale={2.0}>
					<NumCard n={20} eyes look={[-0.8, 0.3]} />
				</group>
			) : null}

			{/* card forty-seven: you're up to your waist */}
			{shot === 'k1' ? (
				<>
					<group position={[0, 0, 0.1]}>
						<CardHeap width={3.2} depth={2.2} maxHeight={1.05} level={ease.out(span(local, 0, 10))} count={260} seed="k47" frame={frame} />
					</group>
					<group position={[0.45, 1.75 + 0.05 * Math.sin(frame * 0.3), 0.6]} rotation={[0, -0.25, 0.08]} scale={1.6 * ease.back(Math.min(1, (local - 3) / 6))}>
						<NumCard n={47} eyes look={[-0.6, -0.4]} />
					</group>
				</>
			) : null}

			{/* ── the cards' room ── */}
			<group position={[ROOM, 0, -1.2]}>
				<CardRoom width={4.4} depth={3} height={2.7} fill={roomFill} frame={frame} sign="CARDS ONLY" />
			</group>
			<group position={[ROOM + 0.2, 0, 0.6]} rotation={[0, -0.3, 0]}>
				<FilingCabinet burst={1} frame={frame} />
			</group>

			{/* ── the cards' garage ── */}
			<group position={[GARAGE, 0, 0]}>
				<CardGarage bulge={garageBulge} frame={frame} />
			</group>

			{/* ── the cards' warehouse ── */}
			<group position={[WARE, 0, 0]}>
				<CardWarehouse fill={wareFill} frame={frame} />
			</group>

			{/* ── the cards' mansion (nicer than yours) ── */}
			<group position={CMAN} scale={5}>
				<Mansion />
			</group>
			<group position={[CMAN[0], 0, CMAN[2] + 3.4]}>
				<CardHeap width={2.8} depth={2.4} maxHeight={1.2} count={150} seed="cman" frame={frame} />
			</group>
			{[
				[CMAN[0] - 3.2, 2.2],
				[CMAN[0] + 2.8, 2.6],
				[CMAN[0] - 1.1, 3.6],
				[CMAN[0] + 1.3, 4.0],
			].map(([x, z], i) => (
				<group key={i} position={[x!, 0.02 + Math.abs(Math.sin(frame * 0.22 + i)) * 0.25, z!]} rotation={[0, (i % 2 ? -1 : 1) * 0.25, 0]} scale={3}>
					<NumCard n={[33, 58, 71, 90][i]!} eyes look={[0, -0.2]}>
						<Shades />
					</NumCard>
				</group>
			))}
			{/* golden statue of card #1 on the lawn */}
			<group position={[CMAN[0] - 4.3, 0, CMAN[2] + 6.2]}>
				<mesh position={[0, 0.5, 0]} castShadow>
					<boxGeometry args={[1.2, 1.0, 1.2]} />
					<meshStandardMaterial color="#F3F1EC" roughness={0.4} />
				</mesh>
				<group position={[0, 1.0, 0]} scale={4}>
					<NumCard n={1} />
				</group>
			</group>
			<group position={SMALL_MANSION} scale={1.6}>
				<Mansion />
			</group>
			{shot === 'ni' ? <Character position={[74.6, 0, 7.5]} facing={0.25} outfit="generic" top={HERO_TOP} hair="short" pose={sad} expression="worried" /> : null}

			{/* ── the cards' cruise ship ── */}
			<mesh position={[SHIP[0] + 6, 0.03, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[56, 60]} />
				<meshStandardMaterial color="#3BA7E0" roughness={0.15} metalness={0.1} />
			</mesh>
			<group position={SHIP} scale={5.5}>
				<Yacht bob={Math.sin(frame * 0.12)} />
			</group>
			<group position={[SHIP[0] + 4.6, 2.45 + Math.sin(frame * 0.12) * 0.22, SHIP[2] - 0.4]}>
				<CardHeap width={2.6} depth={1.8} maxHeight={1.3} count={180} seed="ship" frame={frame} tumble={false} />
			</group>
			{[2.4, 4.0, 5.8].map((x, i) => (
				<group key={i} position={[SHIP[0] + x, 2.45 + Math.sin(frame * 0.12) * 0.22, SHIP[2] + 0.75 + (i === 1 ? 0.35 : 0)]} rotation={[-0.25, 0.55, 0]} scale={3.4}>
					<NumCard n={[101, 250, 777][i]!} eyes look={[0, 0.3]}>
						<Shades />
					</NumCard>
				</group>
			))}
		</Stage3D>
	);
};
