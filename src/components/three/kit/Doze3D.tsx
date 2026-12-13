/**
 * Sleep kit (Money Mistakes #55 "You Get $1,000,000 Every Time You Fall Asleep"). Reusable for any sleep / party /
 * school / shopping gag:
 *   doze(frame, at, wakeAt?)  0..1: eyes shut at `at`, the head drops over 6 frames with a small bounce; eases back on wake
 *   dozePose(base, k, plant)  mixes a pose toward "out cold": spine folds forward by `plant`, head drops, arms go limp
 *   <SleepZs>                 cartoon Z's that drift up from a sleeper's head (fade in/out, never pop)
 *   <Classroom>               school room: desks in rows with chairs, chalkboard, windows, clock, posters, banner
 *   <SchoolDesk>              one desk + chair (desk top 0.72 m, seat 0.45 m)
 *   <SoupBowl>                bowl of soup on a plate with a spoon; `face` 0..1 = a face is in it (soup splash ring)
 *   <BirthdayCake>            two-tier cake with candles and flickering flames; `squash` 0..1 = face-planted
 *   <PartyHat> <Balloons>     party dressing
 *   <ShoppingBags>            a pile of bright paper bags with handles (no brands)
 *   <GoatShades>              sunglasses that sit on Chewbert's head (place inside the goat's group, head still)
 *   <CreditCard>              a gold card (fits Chewbert's `mouth` slot)
 *   <Register>                shop counter with a card terminal ("APPROVED")
 * All fictional, no brands. Colours from the low-poly palette.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B} from './Rooms3D';
import {Sign} from './Buildings3D';
import {POSES, mixPose, type Limb, type Pose} from './Characters3D';
import {clamp01, ease, type Vec3} from './materials';

const limp: Limb = {fwd: 0.25, out: 0.12, bend: 0.25, twist: 0};

/** 0..1 "out cold": eyes shut at `at`, head drops over 6 frames with a 2-frame bounce; eases back from `wakeAt`. */
export const doze = (f: number, at: number, wakeAt?: number) => {
	const u = f - at;
	if (u < 0) return 0;
	let k = u < 6 ? ease.in(u / 6) : u < 9 ? 1 - 0.08 * Math.sin(((u - 6) / 3) * Math.PI) : 1;
	if (wakeAt !== undefined && f >= wakeAt) k *= 1 - ease.out(clamp01((f - wakeAt) / 6));
	return k;
};

/** pose toward "asleep": `plant` 1 = face down on a desk/table (big forward fold), 0 = head drops on the chest */
export const dozePose = (base: Pose, k: number, plant = 1): Pose => {
	const out: Pose = {...base, spine: base.spine + 0.25 + 0.75 * plant, head: {turn: 0.1, tilt: 0.55}, lArm: plant ? {fwd: 1.1, out: 0.25, bend: 1.3, twist: 0} : limp, rArm: plant ? {fwd: 1.1, out: 0.25, bend: 1.3, twist: 0} : limp};
	return mixPose(base, out, k);
};

const zMats = new Map<string, THREE.MeshBasicMaterial>();
const zMat = (key: string, color: string) => {
	let m = zMats.get(key);
	if (!m) {
		m = new THREE.MeshBasicMaterial({color, transparent: true, depthWrite: false});
		zMats.set(key, m);
	}
	return m;
};

/** one Z built from three bars */
const Zed: React.FC<{s: number; m: THREE.Material}> = ({s, m}) => (
	<group scale={s}>
		<mesh position={[0, 0.07, 0]} material={m}>
			<boxGeometry args={[0.14, 0.03, 0.02]} />
		</mesh>
		<mesh position={[0, -0.07, 0]} material={m}>
			<boxGeometry args={[0.14, 0.03, 0.02]} />
		</mesh>
		<mesh rotation={[0, 0, Math.atan2(0.14, 0.14) + 0.02]} material={m}>
			<boxGeometry args={[0.2, 0.03, 0.02]} />
		</mesh>
	</group>
);

/** cartoon Z's drifting up from `p` (a sleeper's head) from frame `at` until `until`, one every `every` frames */
export const SleepZs: React.FC<{p: Vec3; frame: number; at: number; until?: number; every?: number; color?: string; size?: number; face?: number}> = ({p, frame, at, until = 1e9, every = 13, color = '#CFE0FF', size = 1, face = 0}) => {
	const t = frame - at;
	if (t < 0) return null;
	const items: React.ReactNode[] = [];
	for (let i = 0; i <= Math.floor(t / every); i++) {
		const born = at + i * every;
		if (born > until) break;
		const a = frame - born;
		const life = 42;
		if (a < 0 || a > life) continue;
		const u = a / life;
		const op = Math.min(1, a / 6) * (1 - clamp01((a - (life - 12)) / 12));
		const m = zMat(`${color}|${i % 6}`, color);
		m.opacity = op;
		items.push(
			<group key={i} position={[0.08 * (i % 2 ? 1 : -0.4) + 0.06 * Math.sin(u * 5 + i), 0.12 + 0.55 * ease.out(u), 0]} rotation={[0, face, 0.25 * Math.sin(u * 3 + i)]}>
				<Zed s={size * (0.6 + 0.6 * u) * (i % 3 === 2 ? 0.75 : 1)} m={m} />
			</group>,
		);
	}
	return <group position={p}>{items}</group>;
};

/** one school desk with its chair (local front = +Z: the pupil sits at -Z of the desk, facing +Z) */
export const SchoolDesk: React.FC<{p: Vec3; r?: number; c?: string}> = ({p, r = 0, c = '#C89B62'}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.72, 0]} s={[0.7, 0.04, 0.48]} c={c} />
		{[-0.3, 0.3].flatMap((x) => [-0.2, 0.2].map((z) => <B key={`${x}${z}`} p={[x, 0.35, z]} s={[0.04, 0.7, 0.04]} c="#5E6670" />))}
		<B p={[0, 0.6, 0.02]} s={[0.62, 0.02, 0.4]} c="#5E6670" />
		{/* chair behind the desk */}
		<B p={[0, 0.45, -0.42]} s={[0.42, 0.04, 0.4]} c="#3E6FB5" />
		<B p={[0, 0.72, -0.62]} s={[0.42, 0.36, 0.04]} c="#3E6FB5" />
		{[-0.18, 0.18].flatMap((x) => [-0.25, -0.58].map((z) => <B key={`c${x}${z}`} p={[x, 0.22, z]} s={[0.03, 0.44, 0.03]} c="#5E6670" />))}
	</group>
);

/** the classroom: pupils face +Z (towards the camera side); the chalkboard is on the left wall, windows on the right */
export const Classroom: React.FC<{board?: string}> = ({board = '2 + 2 = ?'}) => (
	<group>
		<B p={[0, -0.01, -1.5]} s={[8, 0.02, 9]} c="#B98C5C" shadow={false} />
		<B p={[0, 1.6, -5.0]} s={[8, 3.2, 0.2]} c="#D8E4CF" />
		<B p={[-3.9, 1.6, -1.5]} s={[0.2, 3.2, 9]} c="#D8E4CF" />
		<B p={[3.9, 1.6, -1.5]} s={[0.2, 3.2, 9]} c="#D8E4CF" />
		<B p={[0, 0.5, -4.88]} s={[8, 1.0, 0.04]} c="#9FB89A" />
		{/* back wall: banner, cork board, clock, posters */}
		<Sign p={[0, 2.55, -4.86]} w={2.4} h={0.38} text="CLASS 9B" opts={{fg: '#FFFFFF', bg: '#2F6FB5', face: 'sans', weight: 900}} res={100} />
		<B p={[-1.6, 1.75, -4.87]} s={[1.5, 0.9, 0.04]} c="#B5835A" />
		{[[-1.95, 1.9, '#F4D35E'], [-1.5, 1.6, '#EE6C4D'], [-1.2, 1.95, '#7FC8A9'], [-1.75, 1.5, '#FFFFFF']].map(([x, y, c], i) => (
			<B key={i} p={[x as number, y as number, -4.84]} s={[0.3, 0.36, 0.01]} c={c as string} r={[0, 0, (i - 1.5) * 0.08]} />
		))}
		<group position={[1.3, 2.05, -4.86]}>
			<mesh rotation={[Math.PI / 2, 0, 0]}>
				<cylinderGeometry args={[0.24, 0.24, 0.05, 20]} />
				<meshStandardMaterial color="#FFFFFF" roughness={0.6} />
			</mesh>
			<B p={[0, 0.06, 0.03]} s={[0.025, 0.14, 0.01]} c="#222222" />
			<B p={[0.05, 0, 0.03]} s={[0.11, 0.02, 0.01]} c="#222222" r={[0, 0, 0.5]} />
		</group>
		{[2.3, 3.0].map((x, i) => <B key={x} p={[x, 1.6, -4.86]} s={[0.5, 0.7, 0.01]} c={i ? '#5FA8D3' : '#E76F51'} />)}
		{/* chalkboard on the left wall */}
		<group position={[-3.78, 1.6, -1.5]} rotation={[0, Math.PI / 2, 0]}>
			<B p={[0, 0, -0.02]} s={[3.2, 1.3, 0.06]} c="#6B4A2E" />
			<Sign p={[0, 0, 0.02]} w={3.0} h={1.12} text={board} opts={{fg: '#F2F2EA', bg: '#2E4A3A', face: 'sans', weight: 700}} res={110} />
		</group>
		{/* windows on the right wall */}
		{[-3, -0.6, 1.8].map((z) => (
			<group key={z} position={[3.78, 1.7, z]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 0, -0.01]} s={[1.5, 1.4, 0.02]} c="#A9D8F2" />
				<B p={[0, 0, 0.02]} s={[1.6, 0.06, 0.04]} c="#F4F1EA" />
				<B p={[0, 0, 0.02]} s={[0.06, 1.5, 0.04]} c="#F4F1EA" />
			</group>
		))}
		<pointLight position={[0, 2.9, -1.5]} intensity={2.2} distance={9} decay={1.3} color="#FFF4DE" />
	</group>
);

/** bowl of soup on a plate with a spoon; `face` 0..1 sends a ring of soup up (a face just landed in it) */
export const SoupBowl: React.FC<{p: Vec3; face?: number; soup?: string}> = ({p, face = 0, soup = '#D9822B'}) => (
	<group position={p}>
		<mesh position={[0, 0.008, 0]}>
			<cylinderGeometry args={[0.17, 0.15, 0.016, 18]} />
			<meshStandardMaterial color="#F4F1EA" roughness={0.5} />
		</mesh>
		<mesh position={[0, 0.055, 0]}>
			<cylinderGeometry args={[0.125, 0.07, 0.08, 16, 1, true]} />
			<meshStandardMaterial color="#E8E2D6" roughness={0.5} side={THREE.DoubleSide} />
		</mesh>
		<mesh position={[0, 0.085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
			<circleGeometry args={[0.118, 16]} />
			<meshStandardMaterial color={soup} roughness={0.35} />
		</mesh>
		<B p={[0.2, 0.02, 0.02]} s={[0.03, 0.01, 0.16]} c="#C9CDD2" r={[0, 0.2, 0]} />
		{face > 0.01
			? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
					const a = (i / 8) * Math.PI * 2;
					const r = 0.1 + 0.12 * face;
					return <B key={i} p={[Math.cos(a) * r, 0.09 + 0.12 * Math.sin(Math.PI * face), Math.sin(a) * r]} s={[0.035, 0.035, 0.035]} c={soup} />;
				})
			: null}
	</group>
);

const flameMat = new THREE.MeshBasicMaterial({color: '#FFB23E'});
/** two-tier birthday cake with candles; `squash` 0..1 = a face landed in the top (top tier squashes, candles fall out) */
export const BirthdayCake: React.FC<{p: Vec3; frame: number; squash?: number; candles?: number}> = ({p, frame, squash = 0, candles = 6}) => {
	const s = 1 - 0.45 * squash;
	return (
		<group position={p}>
			<mesh position={[0, 0.01, 0]}>
				<cylinderGeometry args={[0.32, 0.3, 0.02, 20]} />
				<meshStandardMaterial color="#F4F1EA" roughness={0.4} />
			</mesh>
			<mesh position={[0, 0.1, 0]}>
				<cylinderGeometry args={[0.26, 0.26, 0.16, 20]} />
				<meshStandardMaterial color="#F7B6C8" roughness={0.7} flatShading />
			</mesh>
			<group position={[0, 0.18, 0]} scale={[1 + 0.25 * squash, s, 1 + 0.25 * squash]}>
				<mesh position={[0, 0.07, 0]}>
					<cylinderGeometry args={[0.17, 0.17, 0.14, 18]} />
					<meshStandardMaterial color="#FFF1E0" roughness={0.7} flatShading />
				</mesh>
				{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
					const a = (i / 10) * Math.PI * 2;
					return <B key={i} p={[Math.cos(a) * 0.17, 0.11, Math.sin(a) * 0.17]} s={[0.04, 0.06 + 0.03 * (i % 2), 0.02]} c="#F7B6C8" r={[0, -a, 0]} shadow={false} />;
				})}
			</group>
			{Array.from({length: candles}, (_, i) => {
				const a = (i / candles) * Math.PI * 2 + 0.3;
				const tip = squash * (0.6 + 0.4 * ((i * 37) % 10) / 10);
				const fl = 1 + 0.12 * Math.sin(frame * 0.5 + i * 1.7) + 0.06 * Math.sin(frame * 1.3 + i);
				return (
					<group key={i} position={[Math.cos(a) * 0.1, 0.18 + 0.14 * s, Math.sin(a) * 0.1]} rotation={[tip * 1.2 * Math.sin(a), 0, tip * 1.2 * Math.cos(a)]}>
						<B p={[0, 0.045, 0]} s={[0.014, 0.09, 0.014]} c={['#5FA8D3', '#F4D35E', '#7FC8A9'][i % 3]!} shadow={false} />
						{squash < 0.2 ? (
							<mesh position={[0, 0.11, 0]} scale={[1, fl, 1]} material={flameMat}>
								<coneGeometry args={[0.012, 0.04, 6]} />
							</mesh>
						) : null}
					</group>
				);
			})}
			{squash < 0.2 ? <pointLight position={[0, 0.45, 0]} color="#FFB25A" intensity={0.8} distance={1.6} decay={2} /> : null}
		</group>
	);
};

/** striped cone party hat */
export const PartyHat: React.FC<{p: Vec3; c?: string; tilt?: number; s?: number}> = ({p, c = '#E63946', tilt = 0, s = 1}) => (
	<group position={p} rotation={[0, 0, tilt]} scale={s}>
		<mesh position={[0, 0.11, 0]}>
			<coneGeometry args={[0.085, 0.22, 10]} />
			<meshStandardMaterial color={c} roughness={0.6} flatShading />
		</mesh>
		<mesh position={[0, 0.06, 0]}>
			<cylinderGeometry args={[0.062, 0.07, 0.03, 10]} />
			<meshStandardMaterial color="#F4D35E" roughness={0.6} />
		</mesh>
		<mesh position={[0, 0.23, 0]}>
			<sphereGeometry args={[0.025, 8, 6]} />
			<meshStandardMaterial color="#FFFFFF" roughness={0.8} />
		</mesh>
	</group>
);

/** a bunch of balloons on strings, bobbing */
export const Balloons: React.FC<{p: Vec3; frame: number; seed?: number}> = ({p, frame, seed = 0}) => (
	<group position={p}>
		{['#E63946', '#F4D35E', '#5FA8D3', '#7FC8A9'].map((c, i) => {
			const x = (i - 1.5) * 0.18 + 0.03 * Math.sin(frame * 0.05 + i + seed);
			const y = 1.5 + (i % 2) * 0.2 + 0.03 * Math.sin(frame * 0.07 + i * 2 + seed);
			return (
				<group key={c}>
					<mesh position={[x, y, 0]} scale={[1, 1.18, 1]}>
						<sphereGeometry args={[0.13, 12, 10]} />
						<meshStandardMaterial color={c} roughness={0.35} />
					</mesh>
					<B p={[x * 0.5, y / 2, 0]} s={[0.006, y - 0.12, 0.006]} c="#DDDDDD" r={[0, 0, -x * 0.35]} shadow={false} />
				</group>
			);
		})}
	</group>
);

/** a pile of shopping bags (bright paper, rope handles, no brands) */
export const ShoppingBags: React.FC<{p: Vec3; n?: number; seed?: number; r?: number}> = ({p, n = 6, seed = 0, r = 0}) => {
	const bags = useMemo(
		() =>
			Array.from({length: n}, (_, i) => {
				const h = (k: number) => {
					const x = Math.sin((i + 1) * 91.7 + seed * 13.1 + k * 7.3) * 43758.5;
					return x - Math.floor(x);
				};
				const w = 0.28 + 0.12 * h(1);
				const ht = 0.34 + 0.16 * h(2);
				return {x: (h(3) - 0.5) * 0.9, z: (h(4) - 0.5) * 0.5, w, ht, ry: (h(5) - 0.5) * 0.9, c: ['#E63946', '#F4D35E', '#2A9D8F', '#9B5DE5', '#F15BB5', '#FF8C42'][i % 6]!, stack: i >= 4 ? 0.36 : 0};
			}),
		[n, seed],
	);
	return (
		<group position={p} rotation={[0, r, 0]}>
			{bags.map((b, i) => (
				<group key={i} position={[b.x, b.stack, b.z]} rotation={[0, b.ry, 0]}>
					<B p={[0, b.ht / 2, 0]} s={[b.w, b.ht, 0.16]} c={b.c} />
					<B p={[0, b.ht + 0.01, 0]} s={[b.w * 0.96, 0.02, 0.14]} c="#F4F1EA" shadow={false} />
					{[-1, 1].map((sx) => (
						<mesh key={sx} position={[sx * b.w * 0.22, b.ht + 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
							<torusGeometry args={[0.04, 0.007, 4, 10, Math.PI]} />
							<meshStandardMaterial color="#3A2A1A" roughness={0.8} />
						</mesh>
					))}
				</group>
			))}
		</group>
	);
};

/** sunglasses for Chewbert: put inside the goat's own group (they sit on the head; keep headTurn/headTilt at 0) */
export const GoatShades: React.FC<{s?: number}> = ({s = 1}) => (
	<group position={[0, 0.875 * s, 0.505 * s]} scale={s}>
		{[-1, 1].map((x) => (
			<mesh key={x} position={[x * 0.07, 0, 0]} rotation={[0, x * 0.35, 0]}>
				<boxGeometry args={[0.1, 0.06, 0.015]} />
				<meshStandardMaterial color="#111114" roughness={0.15} metalness={0.4} />
			</mesh>
		))}
		<B p={[0, 0.012, 0.004]} s={[0.06, 0.012, 0.012]} c="#111114" shadow={false} />
		{[-1, 1].map((x) => (
			<B key={`a${x}`} p={[x * 0.125, 0.012, -0.07]} s={[0.01, 0.012, 0.15]} c="#111114" r={[0, x * 0.2, 0]} shadow={false} />
		))}
	</group>
);

/** a gold credit card (no brand); fits Chewbert's `mouth` slot */
export const CreditCard: React.FC<{s?: number}> = ({s = 1}) => (
	<group scale={s} rotation={[Math.PI / 2 - 0.2, 0, 0]}>
		<B p={[0, 0, 0.03]} s={[0.12, 0.004, 0.076]} c="#E0B23A" shadow={false} />
		<B p={[-0.03, 0.003, 0.04]} s={[0.022, 0.002, 0.016]} c="#9C7A2A" shadow={false} />
	</group>
);

/** a shop counter with a card terminal; `ok` 0..1 shows "APPROVED" */
export const Register: React.FC<{p: Vec3; ok?: number}> = ({p, ok = 0}) => (
	<group position={p}>
		<B p={[0, 0.5, 0]} s={[2.2, 1.0, 0.7]} c="#2B2D42" />
		<B p={[0, 1.02, 0]} s={[2.3, 0.04, 0.8]} c="#EDF2F4" />
		<group position={[0.15, 1.04, 0.05]} rotation={[-0.5, 0, 0]}>
			<B p={[0, 0.09, 0]} s={[0.19, 0.24, 0.05]} c="#1B1B1E" />
			<Sign p={[0, 0.14, 0.027]} w={0.15} h={0.05} text={ok > 0.5 ? 'PAID' : 'TAP'} lit opts={{fg: ok > 0.5 ? '#3DDC84' : '#FFFFFF', bg: '#0B1A12', face: 'sans', weight: 900}} res={120} />
		</group>
	</group>
);

/** a goat hoof (for "someone" paying: only the hoof is in frame), holding a card */
export const Hoof: React.FC<{p: Vec3; r?: Vec3; card?: boolean}> = ({p, r, card = true}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0, -0.35]} s={[0.1, 0.1, 0.7]} c="#E8E0D2" />
		<B p={[-0.025, 0, 0.03]} s={[0.045, 0.09, 0.07]} c="#3A2E28" />
		<B p={[0.025, 0, 0.03]} s={[0.045, 0.09, 0.07]} c="#3A2E28" />
		{card ? <B p={[0, 0.06, 0.08]} s={[0.12, 0.004, 0.076]} c="#E0B23A" r={[0.3, 0, 0]} /> : null}
	</group>
);

export {POSES};
