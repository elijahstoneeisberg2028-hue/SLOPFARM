/**
 * STYLE TEST (not an episode): Tuesday lines 2–7 ("Earth skips Tuesday" → "So you buy every hour") re-staged as ONE
 * continuous world with a moving camera, real action and information shown inside the scene (no overlay cards).
 * FICTIONAL: made-up characters only (you, a lawyer, a moon with a face). Keyed to samples/tuesday/timeline.json.
 */
import React from 'react';
import * as THREE from 'three';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, walkPose, type Pose} from '../kit/Characters3D';
import {Road, SportsCar} from '../kit/Comedy3D';
import {Briefcase} from '../kit/Money3D';
import {Stars} from '../kit/Grandma3D';
import {Clouds} from '../kit/BuyLow3D';
import {HouseFront} from '../kit/FutureYou3D';
import {Sign} from '../kit/Buildings3D';
import {GiantCalendar, Hourglass, MoonFace, Paper, TrashBag, TrashBin, type MoonMood} from '../kit/Tuesday3D';
import {arc, ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

const HERO_TOP = '#3FA7F5';
const TOWER: Vec3 = [2.2, 0, 3.6];
const MOON: Vec3 = [2.2, 63.8, -0.6];
const MOON_R = 3;
const TOP = 60;
const PHONE_FACING = 0.65;
const PHONE: Vec3 = [2.2 + Math.sin(PHONE_FACING) * 0.42, TOP + 0.1 + 1.3, 3.6 + Math.cos(PHONE_FACING) * 0.42];
const PHONE_CAM: Vec3 = [PHONE[0] + 0.62, PHONE[1] + 0.15, PHONE[2] + 1.26];

type Cam = {p: Vec3; t: Vec3; fov: number};
type Key = Cam & {f: number; e?: 'inOut' | 'lin' | 'out'};
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const along = (keys: Key[], f: number): Cam => {
	if (f <= keys[0]!.f) return keys[0]!;
	for (let i = 1; i < keys.length; i++) {
		const a = keys[i - 1]!;
		const b = keys[i]!;
		if (f <= b.f) {
			const raw = (f - a.f) / Math.max(1, b.f - a.f);
			const k = b.e === 'lin' ? raw : b.e === 'out' ? ease.out(raw) : ease.inOut(raw);
			return {p: v3(a.p, b.p, k), t: v3(a.t, b.t, k), fov: lerp(a.fov, b.fov, k)};
		}
	}
	return keys[keys.length - 1]!;
};

/* ── small world props ── */
export const Tree: React.FC<{p: Vec3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh position={[0, 0.7, 0]} castShadow>
			<cylinderGeometry args={[0.09, 0.13, 1.4, 8]} />
			<meshStandardMaterial color="#7A5232" roughness={0.9} />
		</mesh>
		{[
			[0, 1.75, 0, 0.75],
			[0.25, 2.3, 0.1, 0.55],
			[-0.2, 2.15, -0.15, 0.5],
		].map(([x, y, z, r], i) => (
			<mesh key={i} position={[x!, y!, z!]} castShadow>
				<icosahedronGeometry args={[r!, 0]} />
				<meshStandardMaterial color={i ? '#4E9E45' : '#3F8C3A'} roughness={0.85} flatShading />
			</mesh>
		))}
	</group>
);
export const Lamp: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<mesh position={[0, 1.6, 0]} castShadow>
			<cylinderGeometry args={[0.04, 0.05, 3.2, 8]} />
			<meshStandardMaterial color="#3B3F46" roughness={0.6} />
		</mesh>
		<mesh position={[0, 3.2, 0.2]}>
			<boxGeometry args={[0.18, 0.1, 0.45]} />
			<meshStandardMaterial color="#3B3F46" roughness={0.6} />
		</mesh>
	</group>
);
export const Mailbox: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<mesh position={[0, 0.5, 0]}>
			<boxGeometry args={[0.06, 1.0, 0.06]} />
			<meshStandardMaterial color="#6B4A2E" />
		</mesh>
		<mesh position={[0, 1.08, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
			<cylinderGeometry args={[0.13, 0.13, 0.42, 14, 1, false, 0, Math.PI]} />
			<meshStandardMaterial color="#2F6FB5" />
		</mesh>
	</group>
);

/** Bags stacked into a column; the taper depends on absolute height, so the tower doesn't shimmer as it grows. */
const Tower: React.FC<{h: number; frame: number}> = ({h, frame}) => {
	const per = 0.4;
	const rows = Math.max(1, Math.min(170, Math.floor(h / per)));
	const sway = h > 12 ? Math.sin(frame * 0.18) * Math.min(0.5, (h - 12) * 0.01) : 0;
	return (
		<group>
			{Array.from({length: rows}, (_, i) => {
				const y = i * per;
				const shrink = Math.max(0.55, 1 - y / 70);
				const k = i < 3 ? 5 : 3;
				const lean = sway * (y / Math.max(1, h)) ** 2;
				return Array.from({length: k}, (_, j) => {
					const a = (j / k) * Math.PI * 2 + random(`ta${i}`) * 2;
					const rr = (i < 3 ? 0.75 : 0.42) * shrink * (0.6 + random(`tr${i}${j}`) * 0.5);
					return (
						<group key={`${i}-${j}`} position={[Math.sin(a) * rr + Math.sin(i * 0.37) * 0.18 + lean, y, Math.cos(a) * rr]} rotation={[random(`tx${i}${j}`) - 0.5, a, random(`tz${i}${j}`) - 0.5]}>
							<TrashBag tone={i + j} scale={shrink * (0.9 + random(`ts${i}${j}`) * 0.4)} />
						</group>
					);
				});
			})}
		</group>
	);
};

/** A big phone you hold toward the camera: the bank lives here, not in an overlay. */
const BigPhone: React.FC<{done: boolean}> = ({done}) => (
	<group>
		<mesh castShadow>
			<boxGeometry args={[0.22, 0.42, 0.025]} />
			<meshStandardMaterial color="#15171C" roughness={0.4} />
		</mesh>
		<mesh position={[0, 0, 0.0135]}>
			<planeGeometry args={[0.2, 0.38]} />
			<meshBasicMaterial color={done ? '#E9FBEF' : '#EAF4FF'} toneMapped={false} />
		</mesh>
		<Sign p={[0, 0.12, 0.015]} w={0.18} h={0.05} text={done ? 'PURCHASED' : 'BUY ALL HOURS?'} lit opts={{fg: '#111', face: 'sans', weight: 900, size: done ? 62 : 50}}  />
		<Sign p={[0, 0.03, 0.015]} w={0.18} h={0.06} text={done ? '24 / 24' : '$1,000,000'} lit opts={{fg: done ? '#1A9C4A' : '#111', face: 'sans', weight: 900, size: 70}} />
		<Sign p={[0, -0.08, 0.015]} w={0.18} h={0.045} text={done ? 'BANK: $0' : 'BANK: $1,000,000'} lit opts={{fg: done ? '#D62020' : '#444', face: 'sans', weight: 800, size: done ? 60 : 46}} />
		<mesh position={[0, -0.15, 0.015]}>
			<planeGeometry args={[0.15, 0.045]} />
			<meshBasicMaterial color={done ? '#1A9C4A' : '#2F7BF6'} toneMapped={false} />
		</mesh>
	</group>
);

const RateBoard: React.FC = () => (
	<group position={[0, 0.12, 0.08]}>
		<mesh castShadow>
			<boxGeometry args={[0.62, 0.36, 0.02]} />
			<meshStandardMaterial color="#FBF8F1" roughness={0.8} />
		</mesh>
		<Sign p={[0, 0.07, 0.012]} w={0.56} h={0.12} text="BILLING" opts={{fg: '#555', face: 'sans', weight: 900}} />
		<Sign p={[0, -0.07, 0.012]} w={0.56} h={0.16} text="$950 / HOUR" opts={{fg: '#D62020', face: 'sans', weight: 900, size: 72}} />
	</group>
);

const surf: Pose = {...POSES.stand, lArm: {fwd: 0.2, out: 1.45, bend: 0.15}, rArm: {fwd: 0.2, out: 1.45, bend: 0.15}, lLeg: {fwd: 0.35, bend: 0.4}, rLeg: {fwd: -0.25, bend: 0.4}, spine: 0.12, head: {turn: 0, tilt: -0.1}, lift: -0.05};
const lookUp: Pose = {...POSES.shocked, head: {turn: 0, tilt: -0.45}, spine: -0.1};
const phoneUp: Pose = {...POSES.stand, rArm: {fwd: 1.25, out: 0.1, bend: 0.75}, lArm: {fwd: 0.1, out: 0.15, bend: 0.2}, head: {turn: 0, tilt: 0.2}};

export const TuesdayStyleTest3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const at = (s: string, w?: string) => (w ? cueOf(tl, s, w) + 2 : cueOf(tl, s));

	/* beats */
	const fSkips = at('skip', 'skips');
	const fTrash = at('trash');
	const fDay = at('trash', 'day');
	const fPile = at('pile');
	const fMoonLine = at('moon');
	const fMoon = at('moon', 'moon');
	const fSue = at('sue');
	const fSues = at('sue', 'sues');
	const fHours = at('hours');
	const fBuy = at('hours', 'buy');
	const fEvery = at('hours', 'every');

	/* the tower height */
	const h = frame < fPile ? 0.8 : frame < fMoonLine ? lerp(0.8, 9, ease.inOut(span(frame, fPile, fMoonLine - fPile))) : lerp(9, TOP, Math.pow(span(frame, fMoonLine, fMoon - fMoonLine), 1.6));
	const topY = h + 0.1;
	const hit = frame >= fMoon ? Math.max(0, 1 - (frame - fMoon) / 10) : 0;

	/* camera: one continuous path */
	const ride = (f: number): Cam => {
		const hh = lerp(9, TOP, Math.pow(span(f, fMoonLine, fMoon - fMoonLine), 1.6));
		return {p: [8.2, hh + 0.6, 14.2], t: [2.2, hh + 1.6, 3.2], fov: 50};
	};
	const keys: Key[] = [
		{f: 60, p: [-2.1, 2.0, 7.0], t: [-2.6, 2.0, 1.2], fov: 40},
		{f: fSkips + 6, p: [-2.0, 2.2, 7.0], t: [-1.9, 3.4, 1.0], fov: 42, e: 'out'},
		{f: fTrash - 2, p: [-1.6, 2.3, 7.2], t: [0.2, 6.5, -2.0], fov: 46},
		{f: fTrash + 5, p: [5.0, 1.9, 10.0], t: [1.0, 1.1, 1.2], fov: 42, e: 'out'},
		{f: fDay + 2, p: [5.2, 1.9, 9.6], t: [1.7, 1.1, 2.4], fov: 42, e: 'lin'},
		{f: fPile + 2, p: [5.8, 2.1, 10.8], t: [2.2, 1.6, 3.2], fov: 46},
		{f: fMoonLine, ...ride(fMoonLine), e: 'inOut'},
		...[0.25, 0.5, 0.75, 0.9].map((q) => ({f: Math.round(lerp(fMoonLine, fMoon, q)), ...ride(lerp(fMoonLine, fMoon, q)), e: 'lin' as const})),
		{f: fMoon + 1, p: [7.6, 60.6, 14.8], t: [2.2, 61.4, 2.4], fov: 50, e: 'out'},
		{f: fSue + 2, p: [6.6, 60.8, 12.8], t: [2.2, 61.5, 2.0], fov: 48},
		{f: fSues + 6, p: [4.8, 61.0, 9.6], t: [2.2, 61.4, 3.2], fov: 42, e: 'out'},
		{f: fHours + 2, p: [6.8, 61.8, 11.6], t: [2.6, 62.0, 2.6], fov: 48},
		{f: fHours + 16, p: [6.2, 60.8, 10.2], t: [2.6, 61.0, 3.4], fov: 44},
		{f: fBuy - 2, p: [5.8, 60.8, 9.8], t: [2.6, 61.0, 3.5], fov: 42},
		{f: fBuy + 7, p: PHONE_CAM, t: [PHONE[0], PHONE[1] - 0.12, PHONE[2]], fov: 34, e: 'out'},
		{f: fEvery + 5, p: PHONE_CAM, t: [PHONE[0], PHONE[1] - 0.12, PHONE[2]], fov: 34},
		{f: fEvery + 16, p: [7.2, 61.6, 12.4], t: [2.4, 61.2, 3.0], fov: 48},
		{f: 260, p: [7.5, 61.8, 13.0], t: [2.4, 61.2, 3.0], fov: 48},
	];
	let cam = along(keys, frame);
	const shake = hit * 0.35 + (frame >= fSues + 4 ? Math.max(0, 1 - (frame - fSues - 4) / 8) * 0.25 : 0) + (frame >= fHours + 10 ? Math.max(0, 1 - (frame - fHours - 10) / 8) * 0.25 : 0);
	cam = {...cam, p: [cam.p[0] + Math.sin(frame * 2.7) * 0.08 * shake, cam.p[1] + Math.cos(frame * 3.3) * 0.07 * shake, cam.p[2]]};

	/* sky: day → dusk → space as the camera climbs */
	const cy = cam.p[1];
	const sky = new THREE.Color('#9ED6F7').lerp(new THREE.Color('#3A5FA8'), Math.min(1, Math.max(0, (cy - 6) / 30))).lerp(new THREE.Color('#070B1E'), Math.min(1, Math.max(0, (cy - 36) / 20)));
	const skyHex = '#' + sky.getHexString();

	/* calendar page: rips off on "skips" and flies away */
	const tear = ease.out(span(frame, fSkips, 6));
	const flyK = span(frame, fSkips + 5, 22);

	/* you */
	const walkK = span(frame, fTrash + 1, fDay - fTrash);
	const startP: Vec3 = [0, 0, -1.7];
	const curbP: Vec3 = [1.45, 0, 2.7];
	const liftK = ease.out(span(frame, fPile + 2, 6));
	let youP: Vec3;
	let youFacing: number;
	let youPose: Pose;
	let youFace: 'neutral' | 'happy' | 'shocked' | 'worried' | 'smug' | 'angry' = 'neutral';
	let youRight: React.ReactNode = null;
	if (frame < fPile + 2) {
		youP = v3(startP, curbP, ease.inOut(walkK));
		youFacing = 0.33;
		youPose = walkK > 0 && walkK < 1 ? {...walkPose(frame * 0.42), rArm: {fwd: 0.25, out: 0.2, bend: 0.3}} : POSES.stand;
		youRight = frame < fDay + 2 ? <group position={[0, -0.22, 0]}><TrashBag tone={2} scale={0.55} /></group> : null;
		youFace = frame >= fDay + 6 ? 'worried' : 'neutral';
	} else {
		youP = arc(curbP, [TOWER[0], topY, TOWER[2]], 0.6, liftK);
		youP = [youP[0], frame < fPile + 8 ? youP[1] : topY, youP[2]];
		youFacing = frame < fMoon - 4 ? 0.55 : frame < fHours ? 2.5 : 0.65;
		youPose = frame < fMoon - 4 ? mixPose(POSES.shocked, surf, span(frame, fPile + 4, 6)) : frame < fSues + 4 ? lookUp : frame < fBuy ? POSES.worried : phoneUp;
		youFace = frame < fMoon - 4 ? 'shocked' : frame < fBuy ? 'shocked' : frame < fEvery ? 'smug' : 'happy';
		youRight = null;
	}
	/* the bag you throw onto the pile */
	const throwK = span(frame, fDay + 2, 7);

	/* bags raining onto the growing pile */
	const rain = frame >= fPile && frame < fMoonLine + 4;
	/* the lawsuit flies out of the moon's mouth into your face */
	const mouth: Vec3 = [MOON[0], MOON[1] - MOON_R * 0.45, MOON[2] + MOON_R * 0.85];
	const faceAt: Vec3 = [youP[0] + Math.sin(youFacing) * 0.18, youP[1] + 1.55, youP[2] + Math.cos(youFacing) * 0.18];
	const suitK = span(frame, fSues - 2, 7);
	const suitP = arc(mouth, faceAt, 0.5, ease.in(suitK));
	/* the lawyer drops from the moon */
	const lawK = span(frame, fHours + 1, 9);
	const lawEnd: Vec3 = [TOWER[0] + 0.75, topY - 0.05, TOWER[2] + 0.1];
	const lawP = arc([MOON[0] + 1.2, MOON[1] + MOON_R, MOON[2]], lawEnd, 1.2, ease.in(lawK));
	const moonMood: MoonMood = frame < fMoon ? 'calm' : frame < fSue ? 'shocked' : frame < fEvery + 4 ? 'angry' : 'shocked';

	return (
		<Stage3D width={width} height={height} camera={{position: cam.p, target: cam.t, fov: cam.fov}} look="day" sky={skyHex} ground="#7FBF5E" floor={160} fogNear={40} fogFar={cy > 20 ? 220 : 140}>
			{/* ── the street ── */}
			<HouseFront open={frame >= fTrash - 2 ? Math.min(1, (frame - fTrash + 2) / 5) : 0} />
			{[-11.5, 11.5].map((x) => (
				<group key={x} position={[x, 0, -0.6]}>
					<HouseFront />
				</group>
			))}
			<mesh position={[0, 0.015, 5.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[80, 1.6]} />
				<meshStandardMaterial color="#C9C4BA" roughness={0.95} />
			</mesh>
			<group position={[0, 0, 7.6]}>
				<Road length={90} width={3.6} />
			</group>
			<mesh position={[0, 0.01, 1.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[1.0, 6.2]} />
				<meshStandardMaterial color="#D8D2C6" roughness={0.95} />
			</mesh>
			{[[-5.2, 0, 3.4], [6.2, 0, 2.6], [-8.6, 0, 1.8], [9.4, 0, 3.2], [-16, 0, 3.0], [16.5, 0, 2.4], [-3.0, 0, 11.6], [7.5, 0, 12.0]].map((p, i) => (
				<Tree key={i} p={p as Vec3} s={0.95 + random(`tree${i}`) * 0.5} />
			))}
			<Lamp p={[-6.5, 0, 5.9]} />
			<Lamp p={[9.0, 0, 5.9]} />
			<Mailbox p={[-1.0, 0, 4.4]} />
			<group position={[-7, 0, 7.9]} rotation={[0, Math.PI / 2, 0]} scale={1.4}>
				<SportsCar />
			</group>

			{/* the calendar on the lawn */}
			<group position={[-2.6, 0, 1.2]} scale={1.25}>
				<GiantCalendar tear={Math.min(0.98, tear)} />
			</group>
			{flyK > 0 && flyK < 1 ? (
				<group position={arc([-0.6, 4.6, 2.2], [9, 24, -18], 6, flyK)} rotation={[frame * 0.35, frame * 0.22, frame * 0.5]}>
					<mesh>
						<planeGeometry args={[1.9, 2.4]} />
						<meshStandardMaterial color="#FBF8F1" side={THREE.DoubleSide} roughness={0.9} />
					</mesh>
					<Sign p={[0, 0.55, 0.01]} w={1.7} h={0.45} text="TUESDAY" opts={{fg: '#D62020', face: 'sans', weight: 900}} />
				</group>
			) : null}

			{/* bins at the kerb */}
			{[1.0, 3.4].map((x, i) => (
				<group key={x} position={[x, 0, 3.7]} rotation={[0, i ? -0.3 : 0.25, 0]}>
					<TrashBin lid={0.7} />
				</group>
			))}
			<group position={TOWER}>
				<Tower h={h} frame={frame} />
			</group>
			{throwK > 0 && throwK < 1 ? (
				<group position={arc([curbP[0] + 0.25, 1.0, curbP[2] + 0.2], [TOWER[0], 0.9, TOWER[2]], 0.6, throwK)} rotation={[throwK * 4, 0, throwK * 2]}>
					<TrashBag tone={2} scale={0.6} />
				</group>
			) : null}
			{rain
				? Array.from({length: 22}, (_, i) => {
						const s = fPile + i * 1.3;
						const k = span(frame, s, 7);
						if (k <= 0 || k >= 1) return null;
						const a = random(`rb${i}`) * Math.PI * 2;
						const from: Vec3 = [TOWER[0] + Math.sin(a) * (3 + random(`rd${i}`) * 3), topY + 9 + random(`rh${i}`) * 4, TOWER[2] + Math.cos(a) * (3 + random(`rd${i}`) * 3)];
						const to: Vec3 = [TOWER[0] + Math.sin(a) * 0.3, topY, TOWER[2] + Math.cos(a) * 0.3];
						return (
							<group key={i} position={arc(from, to, 1.5, k)} rotation={[k * 5, i, k * 3]}>
								<TrashBag tone={i} scale={0.8} />
							</group>
						);
					})
				: null}
			{/* speed streaks while the tower rockets up */}
			{frame >= fMoonLine && frame < fMoon
				? Array.from({length: 14}, (_, i) => {
						const a = random(`sk${i}`) * Math.PI * 2;
						const r = 1.6 + random(`sr${i}`) * 2.5;
						const y = topY - ((frame * 2.2 + random(`sy${i}`) * 12) % 12);
						return (
							<mesh key={i} position={[TOWER[0] + Math.sin(a) * r, y, TOWER[2] + Math.cos(a) * r]}>
								<boxGeometry args={[0.03, 2.2, 0.03]} />
								<meshBasicMaterial color="#FFFFFF" transparent opacity={0.55} />
							</mesh>
						);
					})
				: null}

			{/* sky stuff */}
			<Clouds frame={frame} y={24} spread={22} count={22} />
			<Clouds frame={frame} y={38} spread={26} count={14} seed="c2" />
			{cy > 26 ? <Stars count={500} radius={110} /> : null}
			<group position={[MOON[0] + Math.sin(frame * 2.3) * 0.25 * hit, MOON[1] + hit * 0.5, MOON[2]]} rotation={[0.22 + hit * 0.25, 0, Math.sin(frame * 1.7) * 0.1 * hit]}>
				<MoonFace r={MOON_R} mood={moonMood} frame={frame} />
			</group>
			{suitK > 0 && frame < fHours ? (
				<group position={suitK < 1 ? suitP : faceAt} rotation={[0, youFacing + Math.PI, suitK < 1 ? frame * 0.6 : 0.1]}>
					<Paper text="LAWSUIT" scale={1.3} />
				</group>
			) : null}

			{/* you */}
			<Character position={youP} facing={youFacing} outfit="generic" top={HERO_TOP} hair="short" pose={youPose} expression={youFace} rightHand={youRight} blink={frame % 80 < 3} />

			{frame >= fBuy - 2 && frame < fHours + 80 ? (
				<group position={[PHONE[0], PHONE[1] + (1 - ease.out(span(frame, fBuy - 2, 5))) * -0.5, PHONE[2]]} rotation={[0, Math.atan2(PHONE_CAM[0] - PHONE[0], PHONE_CAM[2] - PHONE[2]), 0]}>
					<BigPhone done={frame >= fEvery} />
				</group>
			) : null}

			{lawK >= 1 && frame < fEvery + 4 ? (
				<group position={[lawEnd[0] + 0.55, lawEnd[1] + 1.05, lawEnd[2] + 0.3]} rotation={[0, Math.atan2(6.2 - lawEnd[0], 10.2 - lawEnd[2]), 0]} scale={1.2}>
					<RateBoard />
				</group>
			) : null}

			{/* the lawyer */}
			{lawK > 0 ? (
				<Character position={lawP} facing={-0.4} outfit="executive" glasses hair="short" hairColor="#5A4636" pose={lawK < 1 ? POSES.panic : frame >= fEvery + 4 ? POSES.shocked : {...POSES.stand, lArm: {fwd: 0.9, out: -0.2, bend: 0.4}}} expression={frame >= fEvery + 4 ? 'shocked' : 'smug'} rightHand={null} leftHand={lawK < 1 ? <Briefcase scale={0.7} cash={false} /> : null} blink={frame % 70 < 3} />
			) : null}

			{/* every hour you just bought, raining onto the tower */}
			{frame >= fEvery
				? Array.from({length: 26}, (_, i) => {
						const s = fEvery + i * 0.6;
						const k = ease.in(span(frame, s, 9));
						if (k <= 0) return null;
						const a = random(`hg${i}`) * Math.PI * 2;
						const r = 0.25 + random(`hr${i}`) * 1.1;
						const land: Vec3 = [TOWER[0] + Math.sin(a) * r, topY - 0.2 - random(`hy${i}`) * 0.8, TOWER[2] + Math.cos(a) * r];
						const from: Vec3 = [land[0], land[1] + 7, land[2]];
						return (
							<group key={i} position={v3(from, land, k)} rotation={[random(`hx${i}`) * (k < 1 ? frame * 0.3 : 1.2), a, random(`hz${i}`)]}>
								<Hourglass scale={1.1} />
							</group>
						);
					})
				: null}
		</Stage3D>
	);
};
