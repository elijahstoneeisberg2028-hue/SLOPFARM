/**
 * FICTIONAL 3D comedy sketch: Money Mistakes #5 "You Bought a Bank With Its Own Loan" (bright day look).
 * Three little sets along X; every shot is keyed to a word of the narration (samples/bank/timeline.json).
 *   x = 0    the bank lobby: teller counter, loan officer, you (customer) and — later — you (the bank)
 *   x = 20   the vault: wide open, completely empty, one moth
 *   x = 40   outside: the bank, a crowd running at the doors, then the building gives up
 * Generic figures and a generic "BANK" only (no real people, banks or brands).
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, Crowd, POSES, mixPose, walkPose, type Pose} from '../kit/Characters3D';
import {Bank, Sign} from '../kit/Buildings3D';
import {MoneyFlow, Safe} from '../kit/Money3D';
import {Phone} from '../kit/Comedy3D';
import {Moth, Puff} from '../kit/Retro3D';
import {BankLobby, LoanForm, RingingPhone, TellerCounter, WallPortrait} from '../kit/Bank3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['h1', 'h2', 'y1', 'y2', 'y3', 'o1', 'o2', 'c1', 'n1', 'f1', 'f2', 'f3', 'e1', 'w1', 'w2', 'r1', 'v1', 'v2', 're', 're2', 'lb', 'lp'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => ({
	h1: 0,
	h2: cueOf(tl, 'hook', 'to'),
	y1: cueOf(tl, 'yes'),
	y2: cueOf(tl, 'yes', 'you'),
	y3: cueOf(tl, 'yes', "you're"),
	o1: cueOf(tl, 'owe'),
	o2: cueOf(tl, 'owe', 'you', 1),
	c1: cueOf(tl, 'call'),
	n1: cueOf(tl, 'no'),
	f1: cueOf(tl, 'fee'),
	f2: cueOf(tl, 'fee', 'then'),
	f3: cueOf(tl, 'fee', 'profit'),
	e1: cueOf(tl, 'emp'),
	w1: cueOf(tl, 'cow'),
	w2: cueOf(tl, 'cow', 'you'),
	r1: cueOf(tl, 'run'),
	v1: cueOf(tl, 'none'),
	v2: cueOf(tl, 'none', 'you'),
	re: cueOf(tl, 'real'),
	re2: cueOf(tl, 'real', "that's"),
	lb: cueOf(tl, 'lbo'),
	lp: cueOf(tl, 'loop'),
});
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'h1');

// ── sets ──
const VAULT = 20;
const EXT = 40;
const HERO_TOP = '#3FA7F5';
const A_POS: Vec3 = [-0.45, 0, 0.78]; // you, the customer
const B_POS: Vec3 = [0.45, 0, -0.5]; // you, the bank
const OFFICER: Vec3 = [0.3, 0, -0.5];
const PORTRAIT: Vec3 = [-2.65, 2.5, -2.4];
const SAFE_V: Vec3 = [VAULT, 0, -0.6];
const BANK_X: Vec3 = [EXT, 0, -1.5];
const BANK_SCALE = 1.6;

type Cam = {position: Vec3; target: Vec3; fov: number};
const cam = (position: Vec3, target: Vec3, fov: number): Cam => ({position, target, fov});
const drift = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
const push = (c: Cam, k: number, amount = 0.12): Cam => drift(c, {...c, position: [lerp(c.position[0], c.target[0], amount), lerp(c.position[1], c.target[1], amount), lerp(c.position[2], c.target[2], amount)]}, k);

const LOBBY_MED = cam([-0.05, 1.65, 3.7], [-0.05, 1.6, 0.1], 44);
const CAMS: Record<Shot, Cam> = {
	h1: LOBBY_MED,
	h2: cam([0, 2.1, 6.4], [0, 2.1, -1.2], 46),
	y1: cam([OFFICER[0] - 0.2, 1.75, 2.0], [OFFICER[0], 1.72, OFFICER[2]], 38),
	y2: LOBBY_MED,
	y3: cam([0.2, 1.7, 3.6], [0.2, 1.55, -0.3], 40),
	o1: cam([A_POS[0] - 0.1, 1.7, A_POS[2] + 2.4], [A_POS[0], 1.68, A_POS[2]], 38),
	o2: LOBBY_MED,
	c1: LOBBY_MED,
	n1: cam([B_POS[0] - 0.1, 1.78, 1.6], [B_POS[0], 1.76, B_POS[2]], 38),
	f1: LOBBY_MED,
	f2: LOBBY_MED,
	f3: cam([0, 1.55, 3.9], [0, 1.3, 0.1], 42),
	e1: cam([PORTRAIT[0] + 0.2, 2.0, 1.7], [PORTRAIT[0] + 0.2, 2.0, PORTRAIT[2]], 44),
	w1: cam([-0.3, 1.9, 6.6], [-0.3, 1.3, -0.3], 44),
	w2: cam([-0.3, 1.9, 6.6], [-0.3, 1.3, -0.3], 44),
	r1: cam([EXT, 2.4, 11.5], [EXT, 2.0, 0], 46),
	v1: cam([VAULT, 1.6, 5.2], [VAULT, 1.3, -0.4], 46),
	v2: cam([EXT, 2.4, 11.5], [EXT, 2.0, 0], 46),
	re: cam([EXT, 1.6, 8.4], [EXT, 1.5, 3.6], 40),
	re2: cam([EXT, 1.6, 8.4], [EXT, 1.5, 3.6], 40),
	lb: cam([EXT, 1.8, 9.6], [EXT, 1.6, 3.0], 44),
	lp: LOBBY_MED,
};

const crossed: Pose = {...POSES.stand, lArm: {fwd: 0.75, out: -0.05, bend: 1.95}, rArm: {fwd: 0.85, out: -0.05, bend: 1.9}};
const onPhone: Pose = {...POSES.stand, rArm: {fwd: 0.15, out: 0.75, bend: 2.6}, head: {turn: 0.25, tilt: 0.12}};
const clap = (frame: number, seed = 0): Pose => {
	const k = 0.5 + 0.5 * Math.sin(frame * 1.3 + seed);
	return {...POSES.stand, lArm: {fwd: 1.0, out: 0.02 + 0.16 * k, bend: 1.2}, rArm: {fwd: 1.0, out: 0.02 + 0.16 * k, bend: 1.2}, head: {turn: 0, tilt: -0.1}, lift: 0.02 * k};
};
const shrug: Pose = {...POSES.stand, lArm: {fwd: 0.3, out: 0.7, bend: 1.4}, rArm: {fwd: 0.3, out: 0.7, bend: 1.4}, head: {turn: 0, tilt: 0.15}, spine: -0.04};

type Face = 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry';

/** Little floating name tag above a head. */
const Tag: React.FC<{at: Vec3; text: string; pop?: number; color?: string}> = ({at, text, pop = 1, color = '#FFD400'}) =>
	pop <= 0 ? null : (
		<group position={[at[0], 1.84, at[2]]} scale={ease.back(Math.min(1, pop))}>
			<Sign w={0.075 * text.length + 0.12} h={0.13} text={text} opts={{fg: '#111', bg: color, face: 'sans', weight: 900, border: '#111'}} lit />
		</group>
	);

/** Cardboard box of desk stuff (the fired officer's). */
const Box: React.FC = () => (
	<group>
		<mesh castShadow>
			<boxGeometry args={[0.4, 0.24, 0.3]} />
			<meshStandardMaterial color="#C99A5B" roughness={0.9} />
		</mesh>
		<mesh position={[0.08, 0.17, 0]} rotation={[0, 0, 0.3]}>
			<cylinderGeometry args={[0.04, 0.04, 0.14, 10]} />
			<meshStandardMaterial color="#3FBF6A" roughness={0.7} />
		</mesh>
	</group>
);

export const BankLoan3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const local = frame - cues[shot];
	const k = Math.min(1, local / Math.max(1, next - cues[shot]));

	let c = push(CAMS[shot], ease.out(k), shot === 're' || shot === 're2' ? 0.22 : 0.1);
	if (shot === 'h2') c = drift(CAMS.h1, CAMS.h2, ease.inOut(Math.min(1, local / 14)));
	const shake = shot === 'o2' ? Math.max(0, 1 - local / 14) : shot === 'v2' ? Math.max(0, 1 - local / 30) * 1.3 : shot === 'y2' ? Math.max(0, 1 - local / 8) * 0.6 : shot === 'n1' ? Math.max(0, 1 - local / 8) * 0.5 : 0;
	c = {...c, position: [c.position[0] + Math.sin(frame * 2.7) * 0.08 * shake, c.position[1] + Math.cos(frame * 3.3) * 0.06 * shake, c.position[2]]};

	const inLobby = !['r1', 'v1', 'v2', 're', 're2', 'lb'].includes(shot);
	const isLoop = shot === 'lp';

	// ── officer (hook → fired) ──
	const officerVisible = idx <= SHOTS.indexOf('y3') || isLoop;
	let offPos: Vec3 = OFFICER;
	let offPose: Pose = POSES.stand;
	let offFace: Face = 'happy';
	let offFacing = -0.35;
	let offBox = false;
	if (shot === 'y1') {
		const stamp = Math.abs(Math.sin(local * 0.35));
		offPose = {...POSES.point, rArm: {fwd: 1.1 - 0.5 * stamp, out: 0.1, bend: 0.4}, spine: 0.15};
		offFace = 'happy';
		offFacing = -0.2;
	} else if (shot === 'y2') {
		offPose = POSES.shocked;
		offFace = 'shocked';
		offFacing = -0.5;
	} else if (shot === 'y3') {
		const t = span(local, 2, 40);
		offPos = [lerp(OFFICER[0] + 0.3, 2.6, t), 0, OFFICER[2] - 0.2];
		offPose = mixPose(walkPose(frame * 0.3), POSES.carry, 0.6);
		offFace = 'worried';
		offFacing = Math.PI / 2;
		offBox = true;
	}

	// ── you, the customer (A) ──
	let aPos: Vec3 = A_POS;
	let aPose: Pose = POSES.holdMoney;
	let aFace: Face = 'happy';
	let aFacing = 0.35;
	let aHand: React.ReactNode = null;
	let aShow = inLobby;
	let aForm = false;
	if (shot === 'h1' || shot === 'lp') {
		aPose = {...POSES.point, rArm: {fwd: 2.2, out: 0.25, bend: 0.1}};
		aFace = 'happy';
		aFacing = 0.25;
	} else if (shot === 'h2') {
		aPose = {...POSES.point, rArm: {fwd: 2.3, out: 0.2, bend: 0}};
		aFace = 'smug';
		aFacing = 0.2;
	} else if (shot === 'y1') {
		aPose = POSES.cheer;
		aFace = 'happy';
	} else if (shot === 'y2') {
		aPose = POSES.point;
		aFace = 'smug';
		aFacing = 0.9;
	} else if (shot === 'y3') {
		aShow = false;
	} else if (shot === 'o1') {
		aPose = POSES.worried;
		aFace = 'worried';
		aFacing = 0.1;
	} else if (shot === 'o2') {
		aPose = POSES.shocked;
		aFace = 'shocked';
		aFacing = 0.6;
	} else if (shot === 'c1') {
		aPose = onPhone;
		aFace = 'neutral';
		aFacing = 0.45;
		aHand = <Phone />;
	} else if (shot === 'n1') {
		aShow = true;
		aPose = POSES.worried;
		aFace = 'worried';
	} else if (shot === 'f1') {
		aPose = POSES.worried;
		aFace = 'worried';
		aFacing = 0.6;
	} else if (shot === 'f2') {
		aPose = POSES.give;
		aFace = 'worried';
		aFacing = 0.9;
	} else if (shot === 'f3') {
		aPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.1}, 0.5 + 0.5 * Math.sin(frame * 0.7));
		aFace = 'happy';
		aFacing = 0.3;
	} else if (shot === 'e1' || shot === 'w1' || shot === 'w2') {
		aShow = false;
	}

	// ── you, the bank (B) ──
	const bOn = idx >= SHOTS.indexOf('y3') && !isLoop && inLobby;
	let bPos: Vec3 = B_POS;
	let bPose: Pose = POSES.smug;
	let bFace: Face = 'smug';
	let bFacing = -0.35;
	if (shot === 'y3') {
		bPos = [-0.25, 0, -0.5];
		bFacing = 0;
	} else if (shot === 'o2') {
		bPose = POSES.point;
		bFacing = -0.6;
	} else if (shot === 'c1') {
		bPose = mixPose(POSES.stand, POSES.shocked, 0.4);
		bFace = 'neutral';
		bFacing = -0.2;
	} else if (shot === 'n1') {
		bPose = {...crossed, head: {turn: Math.sin(local * 0.55) * 0.4, tilt: 0}};
		bFace = 'angry';
		bFacing = -0.15;
	} else if (shot === 'f1') {
		bPose = POSES.give;
		bFace = 'smug';
		bFacing = -0.7;
	} else if (shot === 'f2') {
		bPose = POSES.holdMoney;
		bFace = 'happy';
	} else if (shot === 'f3') {
		bPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.1}, 0.5 + 0.5 * Math.sin(frame * 0.7 + 1));
		bFace = 'happy';
		bFacing = -0.2;
	} else if (shot === 'e1') {
		bPos = [PORTRAIT[0] + 0.8, 0, PORTRAIT[2] + 0.75];
		bPose = {...POSES.point, rArm: {fwd: 1.9, out: 0.35, bend: 0}};
		bFacing = -0.5;
	} else if (shot === 'w1' || shot === 'w2') {
		bPos = [-0.3, 0, 1.5];
		bPose = mixPose(POSES.cheer, {...POSES.cheer, lift: 0.08}, 0.5 + 0.5 * Math.sin(frame * 0.6));
		bFace = 'happy';
		bFacing = 0;
	}

	const you = (pos: Vec3, facing: number, pose: Pose, face: Face, opts: {suit?: boolean; hand?: React.ReactNode; key?: string} = {}) => (
		<Character key={opts.key} position={pos} facing={facing} outfit={opts.suit ? 'executive' : 'generic'} top={HERO_TOP} hair="short" pose={pose} expression={face} rightHand={opts.hand} blink={(frame + (opts.key?.length ?? 0) * 7) % 70 < 3} />
	);

	// coworkers: all you
	const COWORKERS: Vec3[] = [
		[-1.75, 0, 0.75],
		[-1.05, 0, 0.55],
		[0.45, 0, 0.55],
		[1.15, 0, 0.75],
	];
	const tagPop = (at: number) => (frame - at) / 6;

	// ── outside ──
	const runStart = cues.r1;
	const collapse = idx >= SHOTS.indexOf('v2') ? ease.inOut(span(frame, cues.v2 + 4, 60)) : 0;
	const crowdFace = idx >= SHOTS.indexOf('v2') ? 'shocked' : 'angry';

	return (
		<Stage3D width={width} height={height} camera={c} look="day" fogNear={28} fogFar={90}>
			{/* ── lobby ── */}
			<BankLobby sign={isLoop ? 'OTHER BANK' : 'BANK'} />
			<TellerCounter width={2.6} />
			<group position={PORTRAIT}>
				<WallPortrait />
			</group>
			{officerVisible ? (
				<Character
					position={isLoop ? OFFICER : offPos}
					facing={isLoop ? -0.35 : offFacing}
					outfit="banker"
					hair={isLoop ? 'bun' : 'none'}
					skin={isLoop ? '#D8B48C' : '#C9A27E'}
					pose={isLoop ? POSES.stand : offPose}
					expression={isLoop ? 'happy' : offFace}
				/>
			) : null}
			{offBox ? (
				<group position={[offPos[0] + 0.32, 1.0, offPos[2]]} rotation={[0, Math.PI / 2, 0]}>
					<Box />
				</group>
			) : null}
			{aShow ? you(aPos, aFacing, aPose, aFace, {hand: aHand, key: 'a'}) : null}
			{aForm ? (
				<group position={[A_POS[0] + 0.12, 1.24, A_POS[2] + 0.42]} rotation={[-0.08, 0.3, 0]} scale={0.62}>
					<LoanForm purpose={isLoop ? 'BUY THE BANK ACROSS THE STREET' : 'BUY THIS BANK'} />
				</group>
			) : null}
			{bOn ? you(bPos, bFacing, bPose, bFace, {suit: true, key: 'b'}) : null}
			{shot === 'y3' ? (
				<group position={[-0.25, 0, -0.5]}>
					<Puff t={span(local, 0, 14)} size={1.2} seed="b" />
				</group>
			) : null}
			{/* tags: who is who */}
			{shot === 'o2' || shot === 'c1' || shot === 'f1' || shot === 'f2' || shot === 'f3' ? (
				<>
					<Tag at={A_POS} text="YOU" pop={shot === 'o2' ? tagPop(cues.o2 + 2) : 1} />
					<Tag at={B_POS} text="ALSO YOU" pop={shot === 'o2' ? tagPop(cues.o2 + 8) : 1} color="#FF9F1C" />
				</>
			) : null}
			{shot === 'c1' ? (
				<group position={[B_POS[0] - 0.15, 1.2, -0.25]}>
					<RingingPhone frame={frame} ringing={local > 4} scale={1.6} />
				</group>
			) : null}
			{shot === 'f2' || shot === 'f3' ? <MoneyFlow from={[A_POS[0] + 0.2, 1.3, A_POS[2] - 0.1]} to={[B_POS[0] - 0.1, 1.3, B_POS[2] + 0.2]} frame={frame} start={cues.f2 + 4} count={6} interval={4} flight={14} lift={0.35} /> : null}
			{shot === 'w1' || shot === 'w2'
				? COWORKERS.map((p, i) => (
						<React.Fragment key={i}>
							{you(p, (i < 2 ? 0.25 : -0.25), clap(frame, i * 1.7), 'happy', {key: `cw${i}`})}
							{shot === 'w2' ? <Tag at={p} text="YOU" pop={tagPop(cues.w2 + 2 + i * 3)} /> : null}
						</React.Fragment>
					))
				: null}
			{shot === 'w2' ? <Tag at={[-0.3, 0, 1.5]} text="YOU" pop={tagPop(cues.w2 + 14)} color="#FF9F1C" /> : null}

			{/* ── vault ── */}
			<mesh position={[VAULT, 2, -1.6]} receiveShadow>
				<boxGeometry args={[8, 4, 0.2]} />
				<meshStandardMaterial color="#8C939C" roughness={0.8} metalness={0.2} />
			</mesh>
			<mesh position={[VAULT, 0.01, 0.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[8, 5]} />
				<meshStandardMaterial color="#B9BEC5" roughness={0.6} />
			</mesh>
			<group position={SAFE_V}>
				<Safe open={1} contents={false} scale={2.3} />
			</group>
			{shot === 'v1' ? (
				<>
					<group position={[VAULT + lerp(-0.15, 0.4, span(local, 6, 50)) + Math.sin(frame * 0.4) * 0.08, 1.0 + span(local, 6, 50) * 1.1, SAFE_V[2] + 0.6 + span(local, 6, 50) * 1.4]}>
						<Moth frame={frame} scale={2.4} />
					</group>
					{you([VAULT - 1.15, 0, 0.6], 0.35, POSES.shocked, 'shocked', {key: 'va'})}
					{you([VAULT + 1.15, 0, 0.6], -0.35, POSES.panic, 'shocked', {suit: true, key: 'vb'})}
				</>
			) : null}

			{/* ── outside ── */}
			<group position={BANK_X} scale={BANK_SCALE}>
				<Bank build={1} collapse={collapse} sign="BANK" frame={frame} lightsOn={0.8} crowdGlow={idx >= SHOTS.indexOf('r1') ? 1 : 0} />
			</group>
			<Crowd count={14} center={[EXT, 0, 7.2]} spread={[5.5, 2.5]} seed="bankrun" frame={frame} target={[EXT, 0, 1.9]} startFrame={runStart} duration={34} mode="run" expression={crowdFace} />
			{shot === 're' || shot === 're2' || shot === 'lb' ? you([EXT, 0, 4.4], 0, shot === 'lb' ? shrug : POSES.worried, shot === 'lb' ? 'neutral' : 'worried', {key: 'out'}) : null}
		</Stage3D>
	);
};
