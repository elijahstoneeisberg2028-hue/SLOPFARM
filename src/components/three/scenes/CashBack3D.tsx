/**
 * FICTIONAL 3D comedy: Money Mistakes "Cash Back" (the store offered cash back; very fast cash back). Made-up characters
 * only (you, Chewbert the goat, a cashier, a bank teller); unbranded everything. Keyed to samples/cash-back/timeline.json.
 * One street set (a corner shop with a big window, a fountain in front, the shop interior behind the window, a town and a
 * bank far behind) plus a bank lobby. Frame 0 is already 6 frames into the register blast (fireball in the shop, coins
 * and glass flying at the camera, you ragdolling out of the window); the ending replays the same blast from its start,
 * so the last frame is frame 0. Everything in the blast is a pure function of `bt` (frames since the blast started).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, person, walkPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, tm, speckTex, tileTex, Plant, ShopShelf, DrinkFridges} from '../kit/Rooms3D';
import {BankLobby, TellerCounter} from '../kit/Bank3D';
import {Chewbert} from '../kit/Vending3D';
import {Puff} from '../kit/Retro3D';
import {Fireball} from '../kit/Santa3D';
import {Sign} from '../kit/Buildings3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'fountain', 'receipt', 'eat', 'customer', 'ask', 'fires', 'flies', 'deposit', 'fact', 'back', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
/** Frames of the blast already shown on frame 0; the ending starts the blast this many frames before the last frame. */
export const PRE = 6;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const smooth = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));

/* the shop: facade front face at z -3, window x -1.3..1.3, y 0.55..2.25; interior behind it */
const FZ = -3.0;
const WIN = {x0: -1.3, x1: 1.3, y0: 0.55, y1: 2.25};
const REG: Vec3 = [0.6, 1.0, -4.6];
const YOU_AT_REG: Vec3 = [0.6, 0, -3.85];
const CASHIER: Vec3 = [0.6, 0, -5.25];
const CRATES: Vec3 = [0.6, 0, -3.75];
const FTN: Vec3 = [-0.2, 0, -0.3];
const YOU_FTN: Vec3 = [-0.2, 0.12, -0.35];
const CHEW_RIM: Vec3 = [0.55, 0.45, 0.42];
const BANK_FRONT: Vec3 = [-14, 0, -40];
/** the register's flight from the shop roof to the bank front (t 0..1) */
const FLY_FROM: Vec3 = [0.6, 6.5, -7.6];
const FLY_TO: Vec3 = [BANK_FRONT[0] + 0.5, 3.2, BANK_FRONT[2] + 2.4];
const flyPos = (t: number): Vec3 => [lerp(FLY_FROM[0], FLY_TO[0], t), lerp(FLY_FROM[1], FLY_TO[1], t) + 9 * Math.sin(t * Math.PI), lerp(FLY_FROM[2], FLY_TO[2], t)];

/** you, blown out of the shop: x/z rush out of the window, y = a tall arc that drops you into the fountain at p = 1 */
const flightPos = (p: number): Vec3 => {
	const q = Math.max(0, Math.min(1, p));
	const out = 1 - Math.pow(1 - q, 5);
	const arc = Math.pow(4 * q * (1 - q), 1.5);
	return [lerp(YOU_AT_REG[0], YOU_FTN[0], out), lerp(0.9, YOU_FTN[1], q) + 4.2 * arc, lerp(YOU_AT_REG[2], YOU_FTN[2], out)];
};

/** camera of the blast: looks into the window, then tilts up after you as you sail over the street */
const BLAST0 = cam([0.35, 1.35, 2.5], [0.3, 1.5, -3.2], 50);
const blastCam = (bt: number, fl: number): Cam => {
	const w = 0.55 * smooth((bt - 8) / 34);
	const hp = flightPos(bt / fl);
	return {
		p: [BLAST0.p[0], BLAST0.p[1] + 0.9 * w, BLAST0.p[2] + 2.2 * w],
		t: [lerp(BLAST0.t[0], hp[0], 0.8 * w), lerp(BLAST0.t[1], hp[1] + 0.3, 0.85 * w), lerp(BLAST0.t[2], hp[2], 0.8 * w)],
		fov: BLAST0.fov + 4 * w,
	};
};

const CAMS: Record<Exclude<Shot, 'hook' | 'flies'>, [Cam, Cam]> = {
	fountain: [cam([0.9, 1.45, 2.9], [-0.1, 1.0, -0.6], 46), cam([0.8, 1.4, 2.6], [-0.1, 0.95, -0.6], 46)],
	receipt: [cam([2.2, 2.4, 6.5], [-0.4, 0.7, -0.6], 50), cam([1.6, 2.8, 7.2], [-2.2, 0.5, 1.6], 52)],
	eat: [cam([1.9, 1.35, 3.1], [0.35, 1.05, 0.2], 46), cam([1.75, 1.35, 2.85], [0.35, 1.08, 0.2], 46)],
	customer: [cam([2.8, 1.85, -3.35], [0.4, 1.2, -4.5], 54), cam([2.7, 1.85, -3.4], [0.4, 1.2, -4.5], 54)],
	ask: [cam([2.4, 1.7, -3.35], [0.5, 1.25, -4.5], 50), cam([2.2, 1.65, -3.4], [0.5, 1.25, -4.5], 50)],
	fires: [cam([2.9, 1.75, -3.3], [0.4, 1.3, -4.5], 56), cam([2.9, 1.95, -3.3], [0.3, 1.8, -4.9], 58)],
	deposit: [cam([0.7, 1.6, 2.4], [0.15, 1.3, -0.7], 44), cam([0.65, 1.58, 2.15], [0.15, 1.3, -0.7], 44)],
	fact: [cam([-0.4, 1.6, 3.0], [0.15, 1.25, -0.8], 44), cam([-0.4, 1.58, 2.75], [0.15, 1.25, -0.8], 44)],
	back: [cam([1.6, 1.5, 3.6], [0.1, 1.25, -1.6], 46), cam([1.4, 1.5, 3.2], [0.2, 1.3, -2.2], 46)],
	loop: [cam([0.7, 1.45, 1.4], [0.45, 1.35, -3.6], 46), BLAST0],
};

const CASHIER_LOOK = {...person('cashier7'), top: '#2E86AB'};
const TELLER_LOOK = {...person('teller3'), outfit: 'banker' as const};

/** a cash register: drawer slides out toward +z, a screen on a post faces the customer (+z) */
const Register: React.FC<{lines: string[]; open?: number; glow?: number; tag?: string; screenColor?: string}> = ({lines, open = 0, glow = 0, tag, screenColor = '#7CF29A'}) => (
	<group>
		<B p={[0, 0.11, 0]} s={[0.48, 0.22, 0.42]} c="#2A2A2E" />
		<B p={[0, 0.06, 0.2 + 0.18 * open]} s={[0.42, 0.1, 0.34]} c="#3B3B42" />
		{open > 0.2 ? [-0.12, 0, 0.12].map((x) => <B key={x} p={[x, 0.115, 0.2 + 0.18 * open]} s={[0.1, 0.02, 0.24]} c="#E8C25A" />) : null}
		<B p={[0, 0.22, -0.1]} s={[0.05, 0.16, 0.05]} c="#2A2A2E" />
		<group position={[0, 0.4, -0.08]} rotation={[-0.2, 0, 0]}>
			<B p={[0, 0, 0]} s={[0.44, 0.24, 0.04]} c="#18181C" />
			<B p={[0, 0, 0.021]} s={[0.4, 0.2, 0.002]} c="#0E1A12" />
			{lines.map((l, i) => (
				<Sign key={i} p={[0, lines.length === 1 ? 0 : 0.045 - i * 0.09, 0.024]} w={0.38} h={lines.length === 1 ? 0.12 : 0.08} text={l} lit opts={{fg: i === 0 ? screenColor : '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
			))}
		</group>
		{tag ? (
			<group position={[0.2, 0.3, 0.2]} rotation={[0, 0, -0.3]}>
				<Sign p={[0, 0, 0]} w={0.2} h={0.1} text={tag} lit opts={{fg: '#FFFFFF', bg: '#E74C3C', face: 'sans', weight: 900}} res={96} />
			</group>
		) : null}
		{glow > 0 ? <pointLight position={[0, 0.3, 0.5]} intensity={6 * glow} distance={3} color="#FF7A1A" /> : null}
	</group>
);

const Crate: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0.25, 0]} s={[0.55, 0.5, 0.55]} c="#C89B63" />
		<B p={[0, 0.25, 0.276]} s={[0.5, 0.06, 0.01]} c="#9C7442" />
		<B p={[0, 0.25, -0.276]} s={[0.5, 0.06, 0.01]} c="#9C7442" />
	</group>
);

/** thin paper strip through a list of points, cut at `len` metres from the start */
const Ribbon: React.FC<{pts: Vec3[]; len: number; from?: number}> = ({pts, len, from = 0}) => {
	const segs: React.ReactNode[] = [];
	let acc = 0;
	for (let i = 0; i + 1 < pts.length; i++) {
		const a = new THREE.Vector3(...pts[i]!);
		const b = new THREE.Vector3(...pts[i + 1]!);
		const L = a.distanceTo(b);
		const s0 = Math.max(acc, from);
		const s1 = Math.min(acc + L, len);
		if (s1 > s0) {
			const pa = a.clone().lerp(b, (s0 - acc) / L);
			const pb = a.clone().lerp(b, (s1 - acc) / L);
			const mid = pa.clone().add(pb).multiplyScalar(0.5);
			const dir = pb.clone().sub(pa);
			const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
			segs.push(
				<mesh key={i} position={mid.toArray()} quaternion={q}>
					<boxGeometry args={[0.5, 0.02, dir.length() + 0.01]} />
					<meshStandardMaterial color="#FBFAF4" roughness={0.8} />
				</mesh>,
			);
		}
		acc += L;
	}
	return <group>{segs}</group>;
};
const ribbonLength = (pts: Vec3[]) => pts.slice(1).reduce((s, p, i) => s + new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...pts[i]!)), 0);
/** register -> out of the window -> past the fountain -> down the road to the horizon */
const RIBBON_PTS: Vec3[] = [[0.6, 1.3, -4.5], [0.6, 1.55, -4.2], [0.6, 1.2, -3.0], [0.55, 0.03, -2.3], [0.5, 0.47, -1.05], [0.5, 0.47, 0.75], [0.5, 0.03, 1.4], [0.5, 0.05, 3.3], [-90, 0.05, 3.3]];
/** in the eat shot the strip climbs into Chewbert's mouth on the fountain rim and the tail beyond it is reeled in */
const MOUTH_RIM: Vec3 = [CHEW_RIM[0], CHEW_RIM[1] + 0.72, CHEW_RIM[2] + 0.5];
const EAT_HEAD: Vec3[] = [[0.6, 1.3, -4.5], [0.6, 1.55, -4.2], [0.6, 1.2, -3.0], [0.55, 0.03, -2.3], [0.5, 0.47, -1.05], [0.5, 0.47, 0.6], MOUTH_RIM];
const EAT_TAIL: Vec3[] = [MOUTH_RIM, [0.5, 0.47, 0.95], [0.5, 0.03, 1.4], [0.5, 0.05, 3.3], [-90, 0.05, 3.3]];

/** a little town between the shop and the bank (seeded boxes) */
const TOWN = (() => {
	const out: Array<{p: Vec3; s: Vec3; c: string; roof: string}> = [];
	const cols = ['#E8B04B', '#D9654B', '#6FA8DC', '#93C47D', '#C27BA0', '#F6E3B4', '#E06666', '#8E7CC3'];
	for (let gx = -6; gx <= 5; gx++)
		for (let gz = 0; gz < 9; gz++) {
			const x = gx * 6 + (random(`tx${gx}${gz}`) - 0.5) * 2;
			const z = -11 - gz * 6.5 + (random(`tz${gx}${gz}`) - 0.5) * 2;
			if (Math.abs(x - BANK_FRONT[0]) < 7 && Math.abs(z - BANK_FRONT[2]) < 7) continue;
			const w = 3.5 + random(`tw${gx}${gz}`) * 2;
			const h = 3 + random(`th${gx}${gz}`) * 6;
			out.push({p: [x, h / 2, z], s: [w, h, 3.5 + random(`td${gx}${gz}`) * 1.5], c: cols[Math.floor(random(`tc${gx}${gz}`) * cols.length)]!, roof: '#5B4A42'});
		}
	return out;
})();

export const CashBack3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = smooth((frame - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	/* the blast clock: frame 0 is PRE frames in; the ending restarts it PRE frames before the last frame */
	const endStart = last - PRE;
	const bt = frame >= endStart ? frame - endStart : shot === 'hook' || shot === 'fountain' ? frame + PRE : -1;
	const land = at('fountain', 'fountain');
	const FL = land + PRE; // blast frames until you hit the water
	const flying = bt >= 0 && bt < FL;

	/* camera */
	let camera: {position: Vec3; target: Vec3; fov: number};
	if (shot === 'hook' || frame >= endStart) {
		const c = blastCam(Math.max(0, bt), FL);
		camera = {position: c.p, target: c.t, fov: c.fov};
	} else if (shot === 'flies') {
		/* chase: behind and above the register, easing to a stop facing the bank as it hits */
		const t = Math.min(1, (frame - cues.flies) / Math.max(1, cueOf(tl, 'flies', 'bank') + 2 - cues.flies));
		const lag = flyPos(Math.max(0, t - 0.12));
		const fp = flyPos(t);
		camera = {position: [lag[0] + 4.5, lag[1] + 2.2, lag[2] + 9], target: [fp[0], fp[1] - 0.5, fp[2]], fov: 50};
	} else {
		const [ca, cb] = CAMS[shot as Exclude<Shot, 'hook' | 'flies'>];
		const kc = shot === 'loop' ? smooth((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : k;
		camera = {position: v3(ca.p, cb.p, kc), target: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	/* smooth zoom punches (no flash, no shake); the blast punch runs on bt so it loops */
	const kicks = [land, at('receipt', 'miles'), at('eat', 'miles'), at('customer', 'customer'), at('ask', 'Everything'), at('fires', 'fires'), at('fires', 'heavy'), at('flies', 'bank'), at('deposit', 'deposit')];
	const punchAt = (f: number, kf: number) => (f >= kf - 2 && f < kf + 18 ? (f < kf + 4 ? smooth((f - kf + 2) / 6) : 1 - smooth((f - kf - 4) / 14)) : 0);
	const punch = Math.max(bt >= 0 ? punchAt(bt, 2) : 0, ...kicks.map((kf) => punchAt(frame, kf)));
	camera = {...camera, fov: camera.fov - 4 * punch};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 80 < 3;
	const You = (pp: Vec3, rot: [number, number, number], pose: Pose, expr: Expression, s = 1) => (
		<group position={pp} rotation={rot} scale={s}>
			<Character {...HERO} position={[0, 0, 0]} facing={0} pose={pose} expression={expr} blink={blink} />
		</group>
	);
	const Chew = (pp: Vec3, facing: number, o: {mouth?: React.ReactNode; face?: 'neutral' | 'smug' | 'shocked' | 'chew'; chewing?: boolean; headTurn?: number; headTilt?: number; belly?: number} = {}) => (
		<group position={pp} rotation={[0, facing, 0]}>
			<Chewbert frame={edge ? 36 : frame + 36} chewing={o.chewing ?? true} mouth={o.mouth} face={o.face} headTurn={o.headTurn ?? 0} headTilt={o.headTilt ?? 0} />
			{o.belly ? (
				<mesh position={[0, 0.42, 0.02]} scale={[0.17 + 0.2 * o.belly, 0.15 + 0.17 * o.belly, 0.26 + 0.16 * o.belly]}>
					<sphereGeometry args={[1, 18, 14]} />
					<meshStandardMaterial color="#EFECE6" roughness={0.9} flatShading />
				</mesh>
			) : null}
		</group>
	);

	const mats = useMemo(
		() => ({
			gold: new THREE.MeshStandardMaterial({color: '#F2C230', metalness: 0.7, roughness: 0.3, emissive: '#5A3A00', emissiveIntensity: 0.4}),
			glass: new THREE.MeshStandardMaterial({color: '#BFE8FF', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, emissive: '#7FC8F0', emissiveIntensity: 0.25}),
			water: new THREE.MeshStandardMaterial({color: '#4FA8DC', roughness: 0.15, metalness: 0.1, emissive: '#1D5F8A', emissiveIntensity: 0.25}),
			drop: new THREE.MeshStandardMaterial({color: '#A8DBF5', roughness: 0.1, transparent: true, opacity: 0.85}),
			stone: new THREE.MeshStandardMaterial({color: '#BDB6A8', roughness: 0.9, flatShading: true}),
		}),
		[],
	);

	/* ---- blast debris (pure functions of bt) ---- */
	const T = bt / 30;
	const coins =
		bt >= 0 && bt < 70
			? Array.from({length: 64}, (_, i) => {
					const vz = 3.5 + random(`cz${i}`) * 6.5;
					const vx = (random(`cx${i}`) - 0.5) * 5;
					const vy = 0.5 + random(`cy${i}`) * 5.5;
					const y = REG[1] + 0.2 + vy * T - 4.5 * T * T;
					if (y < 0.03) return null;
					return (
						<mesh key={i} position={[REG[0] + vx * T, y, REG[2] + 0.3 + vz * T]} rotation={[bt * 0.4 + i, bt * 0.25, 0]} material={mats.gold}>
							<cylinderGeometry args={[0.07, 0.07, 0.015, 14]} />
						</mesh>
					);
				})
			: null;
	const shards =
		bt >= 2 && bt < 60
			? Array.from({length: 34}, (_, i) => {
					const t = (bt - 2) / 30;
					const x0 = lerp(WIN.x0, WIN.x1, random(`gx${i}`));
					const y0 = lerp(WIN.y0, WIN.y1, random(`gy${i}`));
					const vz = 2.5 + random(`gz${i}`) * 5;
					const vx = (x0 - 0.3) * 1.2 + (random(`gvx${i}`) - 0.5) * 1.5;
					const vy = 0.3 + random(`gvy${i}`) * 2.5;
					const y = y0 + vy * t - 4.9 * t * t;
					if (y < 0.02) return null;
					const s = 0.08 + random(`gs${i}`) * 0.16;
					return (
						<mesh key={i} position={[x0 + vx * t, y, FZ + 0.05 + vz * t]} rotation={[bt * 0.3 + i, bt * 0.2 + i * 2, i]} material={mats.glass}>
							<boxGeometry args={[s, s * 1.3, 0.01]} />
						</mesh>
					);
				})
			: null;
	/* glass + coins lying on the ground after the blast */
	const debris = shot !== 'back' && shot !== 'loop' && shot !== 'hook' && shot !== 'deposit' && shot !== 'fact' ? (
		<group>
			{Array.from({length: 22}, (_, i) => (
				<mesh key={`g${i}`} position={[lerp(-1.8, 2.0, random(`dg${i}`)), 0.006, FZ + 0.3 + random(`dz${i}`) * 1.6]} rotation={[-Math.PI / 2, 0, i]} material={mats.glass}>
					<planeGeometry args={[0.12 + random(`ds${i}`) * 0.12, 0.16]} />
				</mesh>
			))}
			{Array.from({length: 26}, (_, i) => (
				<mesh key={`c${i}`} position={[lerp(-2.2, 2.4, random(`dc${i}`)), 0.008, FZ + 0.4 + random(`dcz${i}`) * 2.0]} material={mats.gold}>
					<cylinderGeometry args={[0.07, 0.07, 0.015, 14]} />
				</mesh>
			))}
		</group>
	) : null;

	/* ---- you ---- */
	let you: React.ReactNode = null;
	const indoorShot = shot === 'customer' || shot === 'ask' || shot === 'fires';
	if (flying) {
		const p = bt / FL;
		const pos = flightPos(p);
		const spinY = bt < PRE ? Math.PI * (1 - bt / PRE) : -(bt - PRE) * 0.045;
		const flail = mixPose(POSES.shocked, POSES.panic, 0.5 + 0.5 * Math.sin(bt * 0.18));
		you = You([pos[0], pos[1] - 0.9, pos[2]], [-Math.max(0, bt - 2) * 0.075, spinY, Math.sin(bt * 0.06) * 0.5], flail, 'shocked');
	} else if (shot === 'fountain' || shot === 'receipt' || shot === 'eat') {
		you = You(YOU_FTN, [0, 0.25, 0], POSES.sit, shot === 'eat' ? 'shocked' : 'worried');
	} else if (shot === 'back') {
		const w = smooth((frame - cues.back) / Math.max(1, cues.loop - cues.back - 4));
		const pos = v3([-0.4, 0, 0.8], [0.6, 0, -2.4], w);
		you = You(pos, [0, Math.PI + 0.25, 0], walkPose(frame * 0.32, 0.9), 'angry');
	} else if (shot === 'loop') {
		you = You(YOU_AT_REG, [0, Math.PI, 0], frame >= at('loop', 'Slower') ? POSES.give : POSES.stand, 'angry');
	}

	/* ---- the register: in place, firing, flying to the bank, landed at the bank, or new ---- */
	const recoil = shot === 'fires' ? smooth((frame - at('fires', 'heavy') + 2) / 26) : 0;
	const regFlyT = shot === 'flies' ? Math.min(1, (frame - cues.flies) / Math.max(1, at('flies', 'bank') - cues.flies)) : 0;
	const regGone = (shot === 'fires' && recoil >= 1) || shot === 'flies' || shot === 'deposit' || shot === 'fact';
	const newReg = shot === 'back' || shot === 'loop';
	const regLines = shot === 'customer' ? ['CUSTOMER:', 'CHEWBERT'] : shot === 'ask' ? (frame >= at('ask', 'Everything') - 2 ? ['CASH BACK:', 'EVERYTHING'] : ['CASH BACK?', '$ ___']) : shot === 'fires' ? ['CASH BACK:', 'EVERYTHING'] : shot === 'loop' && frame >= at('loop', 'cash') - 2 ? ['CASH BACK?', '$50'] : ['THANK YOU', ':)'];
	const swell = shot === 'ask' ? smooth((frame - at('ask', 'Everything') + 2) / 10) : shot === 'fires' ? 1 - recoil : 0;
	const regNode =
		bt >= 0 && bt < 3
			? null
			: regGone
				? null
				: (
						<group position={[REG[0], REG[1] + 6 * recoil * recoil, REG[2] - 3 * recoil]} rotation={[-recoil * 5, recoil * 2, 0]} scale={1 + 0.22 * swell}>
							<Register lines={regLines} open={swell} glow={swell} tag={newReg ? 'NEW' : undefined} />
						</group>
					);

	/* firing at Chewbert: a stream of coins that bounce off his face */
	const fireT = shot === 'fires' ? frame - at('fires', 'fires') : -1;
	const stream =
		fireT >= 0 && recoil < 0.5
			? Array.from({length: 26}, (_, i) => {
					const life = 14;
					const age = (fireT + i * 2.3) % life;
					if (fireT + i * 2.3 < life * 0) return null;
					const u = age / life;
					const start: Vec3 = [REG[0], REG[1] + 0.25, REG[2] + 0.3];
					const hit: Vec3 = [CRATES[0], 1.25, CRATES[2] - 0.45];
					const bounce = u > 0.5 ? (u - 0.5) * 2 : 0;
					const pos: Vec3 = u <= 0.5 ? v3(start, hit, u * 2) : [hit[0] + (random(`bx${i}`) - 0.5) * 1.6 * bounce, hit[1] + 0.6 * bounce - 2.2 * bounce * bounce, hit[2] - 0.4 * bounce];
					return (
						<mesh key={i} position={pos} rotation={[age * 0.5, i, 0]} material={mats.gold}>
							<cylinderGeometry args={[0.06, 0.06, 0.014, 12]} />
						</mesh>
					);
				})
			: null;

	/* ---- the receipt ---- */
	const fullLen = ribbonLength(RIBBON_PTS);
	const printLen = shot === 'receipt' ? Math.max(0, (frame - at('receipt', 'receipt') - 2) * 1.6) ** 1.35 : 0;
	const eatLen = ribbonLength(EAT_TAIL);
	const eaten = shot === 'eat' ? smooth((frame - at('eat', 'eats') + 2) / Math.max(1, at('eat', 'miles') - at('eat', 'eats') + 6)) : shot === 'customer' || shot === 'ask' || shot === 'fires' ? 1 : 0;

	/* ---- sets ---- */
	const bankSet = shot === 'deposit' || shot === 'fact';
	let content: React.ReactNode;
	if (bankSet) {
		const stamp = shot === 'fact' || frame >= at('deposit', 'deposit') - 2;
		content = (
			<group>
				<BankLobby sign="CITY BANK" width={9} />
				<group position={[0, 0, -0.6]}>
					<TellerCounter width={2.6} />
				</group>
				<Character {...TELLER_LOOK} position={[-0.35, 0, -1.25]} facing={0.2} pose={stamp ? POSES.point : POSES.stand} expression={stamp ? 'smug' : 'shocked'} blink={blink} />
				<group position={[0.35, 1.15, -0.45]} rotation={[0.15, -0.35, 0.12]}>
					<Register lines={['ERROR', '?!']} screenColor="#FF5A4A" />
				</group>
				{stamp ? (
					<group position={[0.35, 1.52, -0.18]} rotation={[0, -0.2, -0.12]} scale={shot === 'fact' ? 1 : 1 + 0.6 * (1 - ease.out(span(frame, at('deposit', 'deposit') - 2, 6)))}>
						<B p={[0, 0, -0.01]} s={[0.78, 0.2, 0.01]} c="#C8102E" />
						<Sign p={[0, 0, 0.001]} w={0.72} h={0.16} text="DEPOSITED" lit opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
					</group>
				) : null}
				<group position={[0.4, 1.1, -0.3]}>
					<Puff t={shot === 'deposit' ? span(frame, cues.deposit - 22, 30) : 0.95} size={0.5} seed="bankhit" />
				</group>
				{Array.from({length: 14}, (_, i) => (
					<B key={i} p={[lerp(-0.8, 1.6, random(`rb${i}`)), 0.06, lerp(-0.1, 0.9, random(`rbz${i}`))]} s={[0.18, 0.12, 0.14]} r={[0, i, 0]} c={i % 3 ? '#B9A58B' : '#8E7A62'} />
				))}
				<RoomLight mood="day" />
			</group>
		);
	} else {
		/* register in flight over town */
		const fp = flyPos(regFlyT);
		const hitBank = shot === 'flies' && frame >= at('flies', 'bank') - 2;
		const glassIn = (shot === 'back' || shot === 'loop') && !(bt >= 2);
		content = (
			<group>
				{/* ground, road, neighbours */}
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={tm('cbpave', tileTex('#D6D0C3', undefined, '#B7B0A1', 40, 40))}>
					<planeGeometry args={[200, 200]} />
				</mesh>
				<B p={[0, 0.005, 4.6]} s={[200, 0.01, 4.5]} c="#4A4E56" shadow={false} />
				{Array.from({length: 20}, (_, i) => <B key={i} p={[-40 + i * 4.5, 0.012, 4.6]} s={[2, 0.01, 0.14]} c="#F4F1EA" shadow={false} />)}
				<B p={[-6.6, 2.6, -4.5]} s={[6.2, 5.2, 3]} c="#E8B04B" />
				<B p={[6.6, 3.0, -4.5]} s={[6.2, 6.0, 3]} c="#93C47D" />
				{[-8.5, -6.6, -4.7].map((x) => [1.6, 3.4].map((y) => <B key={`${x}${y}`} p={[x, y, -2.98]} s={[1.0, 1.0, 0.04]} c="#CFE8F7" />))}
				{[4.7, 6.6, 8.5].map((x) => [1.6, 3.4, 5.0].map((y) => <B key={`${x}${y}`} p={[x, y, -2.98]} s={[1.0, 1.0, 0.04]} c="#CFE8F7" />))}
				{/* the shop facade with its window hole */}
				<B p={[-2.4, 1.7, FZ - 0.1]} s={[2.2, 3.4, 0.2]} c="#2E86AB" />
				<B p={[2.4, 1.7, FZ - 0.1]} s={[2.2, 3.4, 0.2]} c="#2E86AB" />
				<B p={[0, 0.275, FZ - 0.1]} s={[2.6, 0.55, 0.2]} c="#2E86AB" />
				<B p={[0, 2.825, FZ - 0.1]} s={[2.6, 1.15, 0.2]} c="#2E86AB" />
				<B p={[0, WIN.y0 - 0.03, FZ + 0.02]} s={[2.7, 0.06, 0.12]} c="#F4F1EA" />
				<B p={[0, WIN.y1 + 0.03, FZ + 0.02]} s={[2.7, 0.06, 0.12]} c="#F4F1EA" />
				<B p={[2.35, 1.05, FZ + 0.01]} s={[0.95, 2.1, 0.06]} c="#1F5F7A" />
				<B p={[2.0, 1.05, FZ + 0.05]} s={[0.05, 0.25, 0.05]} c="#E8C25A" />
				<B p={[0, 2.62, FZ + 0.02]} s={[2.5, 0.42, 0.04]} c="#FFD400" />
				<Sign p={[0, 2.62, FZ + 0.045]} w={2.36} h={0.34} text="FAST CASH BACK" lit opts={{fg: '#C8102E', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
				{glassIn ? (
					<group>
						<mesh position={[0, (WIN.y0 + WIN.y1) / 2, FZ]} material={mats.glass}>
							<planeGeometry args={[WIN.x1 - WIN.x0, WIN.y1 - WIN.y0]} />
						</mesh>
						<Sign p={[-0.85, 1.95, FZ + 0.01]} r={[0, 0, 0.12]} w={0.62} h={0.22} text="NEW GLASS" lit opts={{fg: '#FFFFFF', bg: '#E74C3C', face: 'sans', weight: 900}} res={128} />
					</group>
				) : null}
				{/* the shop inside */}
				<group position={[0, 0, -5.25]}>
					<RoomShell w={7} d={4.5} h={3.4} floor={tm('cbfloor', tileTex('#F2F0EA', '#DCD8CE', '#C4BFB2', 7, 5))} wall={tm('cbwall', speckTex('#F3E9D2', 0.04))} lower={tm('cblow', speckTex('#2E7D5B', 0.04))} trim="#F4F1EA" />
				</group>
				<DrinkFridges p={[-1.4, 0, -7.2]} count={4} />
				<ShopShelf p={[-2.9, 0, -5.4]} r={[0, Math.PI / 2, 0]} seed="cb1" />
				<ShopShelf p={[2.9, 0, -6.2]} r={[0, -Math.PI / 2, 0]} seed="cb2" />
				<Plant p={[-3.0, 0, -3.5]} s={0.9} />
				<B p={[0.2, 0.5, REG[2]]} s={[2.4, 1.0, 0.62]} c="#C0392B" />
				<B p={[0.2, 1.0, REG[2]]} s={[2.46, 0.05, 0.68]} c="#ECEAE4" />
				{regNode}
				<group position={CASHIER} rotation={[shot === 'customer' ? 0.42 * smooth((frame - at('customer', 'customer') + 6) / 8) : 0, 0, 0]}>
					<Character {...CASHIER_LOOK} position={[0, 0, 0]} facing={0} pose={(bt >= 0 && bt < 40) || shot === 'fires' ? POSES.shocked : shot === 'loop' ? POSES.worried : POSES.stand} expression={(bt >= 0 && bt < 40) || shot === 'fires' || shot === 'loop' ? 'shocked' : 'happy'} blink={blink} />
				</group>
				<RoomLight mood="day" />
				<pointLight position={[0, 2.9, -4.6]} intensity={2.2} distance={6} decay={1.5} color="#FFE7C2" />
				{/* the blast */}
				{bt >= 0 && bt < 40 ? (
					<group position={[REG[0], REG[1] - 0.3, REG[2] + 0.3]}>
						<Fireball t={bt / 26} size={1.5} seed="regboom" />
					</group>
				) : null}
				{bt >= 1 && bt < 36 ? (
					<group position={[0.3, 0.9, FZ + 0.2]}>
						<Fireball t={(bt - 1) / 24} size={1.1} seed="winboom" />
					</group>
				) : null}
				{bt >= 10 && bt < 70 ? (
					<group position={[0.3, 1.4, FZ + 0.1]}>
						<Puff t={(bt - 10) / 60} size={1.6} seed="smoke" />
					</group>
				) : null}
				{coins}
				{shards}
				{debris}
				{/* fountain */}
				<group position={FTN}>
					<mesh position={[0, 0.225, 0]} material={mats.stone}>
						<cylinderGeometry args={[1.0, 1.05, 0.45, 18, 1, true]} />
					</mesh>
					<mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.stone}>
						<ringGeometry args={[0.88, 1.02, 18]} />
					</mesh>
					<mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.water}>
						<circleGeometry args={[0.9, 24]} />
					</mesh>
					<mesh position={[-0.55, 0.45, 0.1]} material={mats.stone}>
						<cylinderGeometry args={[0.09, 0.12, 0.3, 10]} />
					</mesh>
					<mesh position={[-0.55, 0.62, 0.1]} material={mats.stone}>
						<cylinderGeometry args={[0.3, 0.12, 0.1, 14]} />
					</mesh>
					{Array.from({length: 18}, (_, i) => {
						const u = ((frame * 0.035 + i / 18) % 1);
						const a = (i % 6) * (Math.PI / 3);
						return (
							<mesh key={i} position={[-0.55 + Math.cos(a) * 0.5 * u, 0.7 + 0.4 * u - 0.75 * u * u, 0.1 + Math.sin(a) * 0.5 * u]} scale={0.035} material={mats.drop}>
								<sphereGeometry args={[1, 8, 6]} />
							</mesh>
						);
					})}
				</group>
				{/* landing splash, then your change raining into the water */}
				{(shot === 'fountain' || shot === 'hook') && frame >= land - 1 && frame < land + 24
					? Array.from({length: 22}, (_, i) => {
							const t = (frame - land + 1) / 30;
							const a = (i / 22) * Math.PI * 2;
							const v = 1.2 + random(`sp${i}`) * 1.4;
							const y = 0.4 + (2.4 + random(`spy${i}`) * 1.6) * t - 4.9 * t * t;
							if (y < 0.34) return null;
							return (
								<mesh key={i} position={[YOU_FTN[0] + Math.cos(a) * v * t, y, YOU_FTN[2] + Math.sin(a) * v * t]} scale={0.05} material={mats.drop}>
									<sphereGeometry args={[1, 8, 6]} />
								</mesh>
							);
						})
					: null}
				{shot === 'fountain'
					? Array.from({length: 12}, (_, i) => {
							const t0 = at('fountain', 'change') - 8 + i * 2.5;
							const t = (frame - t0) / 30;
							if (t < 0) return null;
							const y = Math.max(0.36, 3.0 - 4.9 * t * t);
							return (
								<mesh key={i} position={[YOU_FTN[0] + (random(`ch${i}`) - 0.5) * 1.0, y, YOU_FTN[2] + (random(`chz${i}`) - 0.5) * 0.8 + 0.2]} rotation={[y < 0.4 ? Math.PI / 2 : frame * 0.3, i, 0]} material={mats.gold}>
									<cylinderGeometry args={[0.07, 0.07, 0.015, 14]} />
								</mesh>
							);
						})
					: null}
				{/* the receipt: printing out, then eaten */}
				{shot === 'receipt' ? <Ribbon pts={RIBBON_PTS} len={Math.min(fullLen, printLen)} /> : null}
				{shot === 'eat' ? (
					<group>
						<Ribbon pts={EAT_HEAD} len={999} />
						<Ribbon pts={EAT_TAIL} len={eatLen} from={eatLen * eaten} />
					</group>
				) : null}
				{shot === 'eat'
					? Chew(CHEW_RIM, 0, {face: 'chew', chewing: true, headTilt: 0.35, belly: eaten})
					: indoorShot
						? Chew([CRATES[0], 0.5, CRATES[2]], Math.PI, {face: shot === 'customer' ? 'smug' : 'chew', chewing: shot !== 'fires' || recoil < 0.2, belly: 1})
						: null}
				{indoorShot ? <Crate p={CRATES} /> : null}
				{/* the town and the bank, for the flight */}
				{TOWN.map((b, i) => (
					<group key={i}>
						<B p={b.p} s={b.s} c={b.c} />
						<B p={[b.p[0], b.s[1] + 0.08, b.p[2]]} s={[b.s[0] + 0.2, 0.16, b.s[2] + 0.2]} c={b.roof} />
					</group>
				))}
				<group position={BANK_FRONT}>
					<B p={[0, 3, -2]} s={[9, 6, 4]} c="#EDE6D6" />
					<B p={[0, 6.4, -1.8]} s={[9.6, 0.8, 4.4]} c="#D8CCB0" />
					{[-3.2, -1.6, 0, 1.6, 3.2].map((x) => (
						<B key={x} p={[x, 2.6, 0.2]} s={[0.45, 5.2, 0.45]} c="#F7F3EA" />
					))}
					<B p={[0, 5.6, 0.25]} s={[7.6, 0.9, 0.1]} c="#2E3A55" />
					<Sign p={[0, 5.6, 0.31]} w={7.2} h={0.8} text="CITY BANK" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
					{hitBank ? (
						<group position={[0.5, 3, 1]}>
							<Puff t={span(frame, at('flies', 'bank') - 2, 30)} size={4} seed="bankpuff" />
						</group>
					) : null}
				</group>
				{shot === 'flies' && !hitBank ? (
					<group>
						<group position={fp} rotation={[regFlyT * 9, regFlyT * 5, 0]} scale={2.2}>
							<Register lines={['CASH BACK:', 'EVERYTHING']} open={1} glow={1} />
						</group>
						{Array.from({length: 10}, (_, i) => {
							const tt = Math.max(0, regFlyT - i * 0.025);
							return (
								<group key={i} position={flyPos(tt)}>
									<Puff t={0.25 + i * 0.06} size={0.7 + i * 0.12} seed={`trail${i}`} />
								</group>
							);
						})}
					</group>
				) : null}
				{you}
			</group>
		);
	}

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(bankSet ? 'office' : 'street', 'day')} sky={bankSet ? '#E9E2D2' : '#9ED3F0'} floor={0}>
			{content}
		</Stage3D>
	);
};
