/**
 * LOOK OVERHAUL step 8: THE GOAT VAULT, part 2 of 2 (docs/LOOK_OVERHAUL.md section 5.7). Zones 4-6 (the Money
 * Factory, the Vault, the Hangar), the arrival dive (40), the fixed camera spots ("How we use it": throne wide,
 * throne close, deal desk, control wall, vault door, hangar, plus outside and factory) and the one-line
 * <GoatVault zone=... frame=... /> that builds any zone. Part 1 (materials, outside, Grand Hall, Deal Room,
 * Control Room, easter eggs) is in Lair3D.tsx.
 *
 * Every loop that recycles a thing (bills on the conveyor, sheets off the press, coins in the sorter, forklifts)
 * fades or hides it before it jumps back, so nothing pops for a single frame. All opt-in.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B, Car, mc} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, HERO, POSES} from './Characters3D';
import {Goat} from './BuyLow3D';
import {Instanced, type Inst} from './Areas3D';
import {CeilingHaze} from './Look3D';
import type {Cam} from './CameraFX';
import {clamp01, type Vec3} from './materials';
import {
	AimSpot,
	Ball,
	ControlRoom,
	Cyl,
	DealRoom,
	DustMotes,
	FPS,
	GoatMountain,
	GrandHall,
	HALL,
	Henchgoat,
	HIDDEN,
	inMat,
	LM,
	PettingZoo,
	beamMat,
	flicker,
	glow,
	rnd,
	rockMat,
	roomFaces,
	smooth,
} from './Lair3D';

/* ═════════════════ zone 4: the Money Factory ═════════════════ */
/** A conveyor belt along +X carrying a row of things; `items(u, k)` draws one at position u (0..1 along the belt). */
const Conveyor: React.FC<{p: Vec3; len: number; frame: number; speed?: number; n?: number; item: (k: number) => React.ReactNode; fadeEnds?: boolean}> = ({p, len, frame, speed = 0.6, n = 10, item, fadeEnds = true}) => {
	const shift = (frame / FPS) * speed;
	return (
		<group position={p}>
			<B p={[0, 0.9, 0]} s={[len, 0.12, 1.2]} c="#2A2E34" />
			<B p={[0, 0.97, 0]} s={[len, 0.02, 1.0]} c="#1A1A1A" shadow={false} />
			{Array.from({length: Math.floor(len / 2)}, (_, k) => (
				<B key={k} p={[-len / 2 + 1 + k * 2, 0.45, 0]} s={[0.12, 0.9, 1.1]} m={LM.darkSteel} />
			))}
			{Array.from({length: n}, (_, k) => {
				const u = ((k / n + shift / len) % 1 + 1) % 1;
				const fade = fadeEnds ? smooth(u / 0.06) * smooth((1 - u) / 0.06) : 1;
				return (
					<group key={k} position={[-len / 2 + u * len, 1.0, 0]} scale={fade}>
						{item(k)}
					</group>
				);
			})}
		</group>
	);
};
/** The shredder at the end of the belt: a giant gold goat mouth that chews (jaw opens and shuts on a slow beat). */
const GoatMouthShredder: React.FC<{p: Vec3; frame: number}> = ({p, frame}) => {
	const jaw = 0.25 + 0.2 * Math.max(0, Math.sin(frame * 0.18));
	return (
		<group position={p} rotation={[0, -Math.PI / 2, 0]}>
			<B p={[0, 1.6, -0.6]} s={[3, 3.2, 1.6]} m={LM.goldDark} />
			<group position={[0, 2.4, 0.3]}>
				<B p={[0, 0.3, 0]} s={[2.6, 0.6, 1.2]} m={LM.gold} />
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 1.0, 1.1, -0.2]} rotation={[0.4, 0, s * 0.6]} material={LM.goldDark}>
						<torusGeometry args={[0.6, 0.14, 8, 14, Math.PI]} />
					</mesh>
				))}
				{[-1, 1].map((s) => (
					<Ball key={`e${s}`} p={[s * 0.6, 0.45, 0.62]} r={0.14} m={glow('#FF3A2A', 0.6 + 0.3 * Math.sin(frame * 0.1))} />
				))}
			</group>
			<group position={[0, 1.8, 0.3]} rotation={[jaw, 0, 0]}>
				<B p={[0, -0.25, 0.3]} s={[2.4, 0.4, 1.2]} m={LM.gold} />
				{Array.from({length: 6}, (_, k) => (
					<mesh key={k} position={[-1 + k * 0.4, -0.02, 0.8]} material={mc('#EDE7DA')}>
						<coneGeometry args={[0.1, 0.25, 4]} />
					</mesh>
				))}
			</group>
			{Array.from({length: 6}, (_, k) => (
				<mesh key={k} position={[-1 + k * 0.4, 2.2, 0.85]} rotation={[0, 0, Math.PI]} material={mc('#EDE7DA')}>
					<coneGeometry args={[0.1, 0.25, 4]} />
				</mesh>
			))}
			<B p={[0, 2.0, 0.2]} s={[2.2, 0.5, 0.8]} c="#0A0806" shadow={false} />
			{/* shredded strips falling out the bottom into a bin */}
			<B p={[0, 0.4, 1.4]} s={[2.4, 0.8, 1.2]} m={LM.darkSteel} />
			{Array.from({length: 12}, (_, k) => {
				const t = ((frame + k * 7) % 40) / 40;
				return <B key={k} p={[-0.9 + (k % 6) * 0.35, 1.5 - t * 0.7, 1.0 + Math.floor(k / 6) * 0.2]} s={[0.04, 0.3 * Math.sin(t * Math.PI), 0.005]} m={LM.note} shadow={false} r={[0, 0, Math.sin(k + frame * 0.1) * 0.2]} />;
			})}
		</group>
	);
};
/** A printing press stamping sheets of GOAT BUCKS: the platen pumps; finished sheets slide out onto a stack that never overflows. */
const PrintingPress: React.FC<{p: Vec3; r?: number; frame: number; i?: number}> = ({p, r = 0, frame, i = 0}) => {
	const cyc = 36;
	const t = ((frame + i * 11) % cyc) / cyc;
	const press = Math.sin(t * Math.PI) ** 2;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0.5, 0]} s={[2.4, 1.0, 1.6]} c="#2E4A3A" />
			{[-1, 1].map((s) => (
				<B key={s} p={[s * 1.1, 1.8, 0]} s={[0.2, 2.6, 1.4]} c="#2E4A3A" />
			))}
			<B p={[0, 3.0, 0]} s={[2.4, 0.3, 1.4]} c="#2E4A3A" />
			<B p={[0, 2.2 - press * 1.05, 0]} s={[1.9, 0.3, 1.2]} m={LM.steel} />
			<Cyl p={[0, 2.6 - press * 0.5, 0]} rt={0.12} h={0.8} m={LM.steel} />
			<B p={[0, 1.02, 0]} s={[1.6, 0.02, 1.0]} m={LM.note} shadow={false} />
			{/* the sheet sliding out to the side, fading as it lands on the stack */}
			<group position={[1.3 + t * 1.2, 1.02 - t * 0.5, 0]} scale={smooth(t / 0.1) * smooth((1 - t) / 0.12)}>
				<B p={[0, 0, 0]} s={[1.0, 0.01, 0.7]} m={LM.note} shadow={false} />
				<Sign p={[0, 0.008, 0]} r={[-Math.PI / 2, 0, 0]} w={0.9} h={0.22} text="GOAT BUCKS" opts={{fg: '#1E3A1E', face: 'serif', weight: 900}} res={96} />
			</group>
			<B p={[2.6, 0.35, 0]} s={[1.1, 0.7, 0.8]} m={LM.note} />
			<Sign p={[0, 2.6, 0.72]} w={2} h={0.34} text="GOAT BUCKS" opts={{fg: '#F2C230', bg: '#1E2A22', face: 'serif', weight: 900}} lit />
		</group>
	);
};
/** A coin sorter: coins roll down a spiral chute into tubes by size, each one fading out as it drops into its tube. */
const CoinSorter: React.FC<{p: Vec3; frame: number}> = ({p, frame}) => (
	<group position={p}>
		<B p={[0, 1.0, 0]} s={[1.6, 2.0, 1.0]} m={LM.darkSteel} />
		<mesh position={[0, 2.8, 0]} material={LM.steel}>
			<coneGeometry args={[0.9, 1.2, 20, 1, true]} />
		</mesh>
		{[-0.5, 0, 0.5].map((x, k) => (
			<group key={x} position={[x, 0, 0.55]}>
				<mesh position={[0, 0.9, 0]} material={LM.glass}>
					<cylinderGeometry args={[0.14, 0.14, 1.6, 14, 1, true]} />
				</mesh>
				<Cyl p={[0, 0.2 + (0.5 + 0.1 * k) * 0.6, 0]} rt={0.12} h={(0.5 + 0.1 * k) * 1.2} m={LM.gold} />
			</group>
		))}
		{Array.from({length: 8}, (_, k) => {
			const t = ((frame + k * 9) % 72) / 72;
			const a = t * Math.PI * 4;
			return <Cyl key={k} p={[Math.cos(a) * 0.7 * (1 - t), 3.2 - t * 1.4, Math.sin(a) * 0.7 * (1 - t)]} r={[Math.PI / 2, a, 0]} rt={0.09 * smooth(t / 0.1) * smooth((1 - t) / 0.1)} h={0.02} m={LM.gold} seg={12} />;
		})}
	</group>
);
/** A goat driving a little forklift with a pallet of cash in its mouth-height forks, looping around a closed track. */
const ForkliftGoat: React.FC<{frame: number; i: number; track: Vec3[]; period?: number}> = ({frame, i, track, period = 300}) => {
	const n = track.length;
	const u = (((frame + i * period * 0.5) % period) / period) * n;
	const k0 = Math.floor(u) % n;
	const k1 = (k0 + 1) % n;
	const f = u - Math.floor(u);
	const a = track[k0]!;
	const b = track[k1]!;
	const pos: Vec3 = [a[0] + (b[0] - a[0]) * f, 0, a[2] + (b[2] - a[2]) * f];
	// facing eases between segments so the turn is not a snap
	const yawOf = (s: Vec3, e: Vec3) => Math.atan2(e[0] - s[0], e[2] - s[2]);
	const ya = yawOf(a, b);
	const yb = yawOf(b, track[(k1 + 1) % n]!);
	let d = yb - ya;
	while (d > Math.PI) d -= Math.PI * 2;
	while (d < -Math.PI) d += Math.PI * 2;
	const yaw = ya + d * smooth((f - 0.8) / 0.2);
	return (
		<group position={pos} rotation={[0, yaw, 0]}>
			<B p={[0, 0.45, 0]} s={[1.1, 0.5, 1.6]} c="#F2C14E" />
			<B p={[0, 1.3, -0.4]} s={[1.0, 0.08, 0.9]} c="#2A2A2A" />
			{[-0.45, 0.45].map((x) => (
				<B key={x} p={[x, 0.85, -0.75]} s={[0.06, 0.9, 0.06]} c="#2A2A2A" />
			))}
			{[-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => <Cyl key={`${x}${z}`} p={[x * 1.1, 0.22, z * 1.1]} r={[0, 0, Math.PI / 2]} rt={0.22} h={0.14} c="#151515" />))}
			{[-0.2, 0.2].map((x) => (
				<B key={x} p={[x, 0.3, 1.2]} s={[0.08, 0.04, 0.9]} m={LM.steel} />
			))}
			<group position={[0, 0.34, 1.2]}>
				<B p={[0, 0.05, 0]} s={[0.9, 0.1, 0.8]} c="#A6804E" />
				<B p={[0, 0.35, 0]} s={[0.8, 0.5, 0.7]} m={LM.note} />
				<B p={[0, 0.35, 0]} s={[0.12, 0.51, 0.71]} c="#F2EEE6" shadow={false} />
			</group>
			<group position={[0, 0.55, -0.2]} scale={0.8}>
				<Henchgoat p={[0, 0, 0]} frame={frame} i={i + 40} hat="hard" />
			</group>
		</group>
	);
};
/** A pressure gauge that reads MAX GREED: the needle sits near the red and wobbles smoothly. */
const GreedGauge: React.FC<{p: Vec3; r?: number; frame: number; i?: number}> = ({p, r = 0, frame, i = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.42} h={0.1} m={LM.steel} />
		<mesh position={[0, 0, 0.052]} material={mc('#F4F0E6')}>
			<circleGeometry args={[0.36, 28]} />
		</mesh>
		<mesh position={[0, 0, 0.054]} rotation={[0, 0, -Math.PI * 0.75]} material={mc('#D23A2A')}>
			<ringGeometry args={[0.26, 0.34, 20, 1, 0, Math.PI * 0.4]} />
		</mesh>
		<group position={[0, 0, 0.06]} rotation={[0, 0, -2.0 + 0.08 * Math.sin(frame * 0.21 + i) + 0.04 * Math.sin(frame * 0.53 + i)]}>
			<B p={[0, 0.14, 0]} s={[0.02, 0.28, 0.01]} c="#1A1A1A" shadow={false} />
		</group>
		<Sign p={[0, -0.16, 0.058]} w={0.5} h={0.09} text="MAX GREED" opts={{fg: '#B31B1B', face: 'sans', weight: 900}} res={96} />
	</group>
);
/**
 * Zone 4, the Money Factory (20-25): a conveyor of bills into a goat-mouth shredder, printing presses making GOAT
 * BUCKS, coin sorters, forklift goats in hard hats, catwalks with a goat in a hard hat on patrol, and steam pipes
 * with MAX GREED gauges. Hall 40 x 30 x 14 m.
 */
export const MoneyFactory: React.FC<{frame: number}> = ({frame}) => {
	const W = 40;
	const D = 30;
	const H = 14;
	const track: Vec3[] = [
		[-12, 0, 6],
		[10, 0, 6],
		[10, 0, 10],
		[-12, 0, 10],
	];
	const patrol = Math.sin(frame * 0.01) * 12;
	return (
		<group>
			<mesh position={[0, H / 2, 0]} material={roomFaces(inMat('#4A4440'), inMat('#2A2624'), inMat('#5A5650', 0.7), inMat('#46403C'))} receiveShadow>
				<boxGeometry args={[W, H, D]} />
			</mesh>
			{/* yellow floor lines */}
			{[4.5, 11.5].map((z) => (
				<B key={z} p={[0, 0.01, z]} s={[30, 0.01, 0.15]} c="#E8C020" shadow={false} />
			))}
			<Conveyor
				p={[-2, 0, -6]}
				len={22}
				frame={frame}
				speed={1.2}
				n={14}
				item={(k) => (
					<group rotation={[0, (k * 0.7) % 1, 0]}>
						<B p={[0, 0.03, 0]} s={[0.7, 0.05, 0.32]} m={k % 2 ? LM.note : LM.noteDark} />
						<B p={[0, 0.03, 0]} s={[0.1, 0.055, 0.33]} c="#F2EEE6" shadow={false} />
					</group>
				)}
			/>
			<GoatMouthShredder p={[11, 0, -6]} frame={frame} />
			<PrintingPress p={[-14, 0, -12]} frame={frame} />
			<PrintingPress p={[-6, 0, -12]} frame={frame} i={1} />
			<PrintingPress p={[2, 0, -12]} frame={frame} i={2} />
			<CoinSorter p={[15, 0, -12]} frame={frame} />
			<CoinSorter p={[15, 0, 2]} frame={frame + 30} />
			<ForkliftGoat frame={frame} i={0} track={track} />
			<ForkliftGoat frame={frame} i={1} track={track} />
			{/* catwalk */}
			<group position={[0, 6, -2]}>
				<B p={[0, 0, 0]} s={[34, 0.12, 1.6]} m={LM.darkSteel} />
				{[-0.8, 0.8].map((z) => (
					<group key={z}>
						<B p={[0, 1.0, z]} s={[34, 0.06, 0.06]} c="#E8C020" />
						{Array.from({length: 18}, (_, k) => (
							<B key={k} p={[-17 + k * 2, 0.5, z]} s={[0.06, 1.0, 0.06]} m={LM.darkSteel} />
						))}
					</group>
				))}
				{Array.from({length: 6}, (_, k) => (
					<B key={k} p={[-15 + k * 6, -3, -0.8]} s={[0.2, 6, 0.2]} m={LM.darkSteel} />
				))}
				<Henchgoat p={[patrol, 0.06, 0]} f={(Math.PI / 2) * Math.max(-1, Math.min(1, Math.cos(frame * 0.01) * 6))} frame={frame} i={30} hat="hard" />
			</group>
			{/* pipes along the back wall with gauges and steam */}
			{[3, 4.2, 5.4].map((y, k) => (
				<Cyl key={y} p={[0, y + 4, -D / 2 + 0.6 + k * 0.1]} r={[0, 0, Math.PI / 2]} rt={0.22 + k * 0.05} h={W - 2} c={['#8A5A3A', '#7E848C', '#4A6A4A'][k]} />
			))}
			{[-12, -2, 8].map((x, k) => (
				<GreedGauge key={x} p={[x, 6.2, -D / 2 + 1.1]} frame={frame} i={k} />
			))}
			{[-8, 4, 14].map((x, k) => (
				<Steam key={x} p={[x, 9.6, -D / 2 + 0.8]} frame={frame} i={k} />
			))}
			<Sign p={[0, 11, -D / 2 + 0.05]} w={12} h={1.6} text="MONEY FACTORY" opts={{fg: '#F2C230', bg: '#2A2624', face: 'sans', weight: 900}} lit />
			{Array.from({length: 4}, (_, k) => (
				<group key={k} position={[-15 + k * 10, H - 1.2, 0]}>
					<B p={[0, 0, 0]} s={[1.6, 0.2, 0.6]} m={glow('#FFF2D0', 0.8)} shadow={false} />
				</group>
			))}
			<pointLight position={[0, H - 2, 4]} color="#FFE8C0" intensity={140} distance={50} decay={1.4} />
			<CeilingHaze y={H - 1.5} size={44} color="#D8D0C0" opacity={0.08} />
		</group>
	);
};
/** A soft puff of steam rising from a pipe valve: each puff grows and fades out before the next. */
const Steam: React.FC<{p: Vec3; frame: number; i?: number}> = ({p, frame, i = 0}) => (
	<group position={p}>
		{Array.from({length: 4}, (_, k) => {
			const t = ((frame + k * 15 + i * 23) % 60) / 60;
			return (
				<mesh key={k} position={[Math.sin(k + i) * 0.2, t * 1.8, 0.2]} scale={(0.3 + t * 0.9) * Math.sin(t * Math.PI)} material={beamMat('#E8E8E8', 0.35, false)}>
					<sphereGeometry args={[0.4, 10, 8]} />
				</mesh>
			);
		})}
	</group>
);

/* ═════════════════ zone 5: the Vault ═════════════════ */
/**
 * The vault door (26): a round steel door the size of a building (radius 9 m) with a goat-horn handle and rings of
 * locks. `unlockAt` spins the lock rings in turn and then the door swings open on its hinge over 3 s.
 */
export const VaultDoor: React.FC<{p?: Vec3; frame: number; unlockAt?: number}> = ({p = [0, 0, 0], frame, unlockAt}) => {
	const t = unlockAt === undefined ? -1 : frame - unlockAt;
	const ring = (k: number) => (t < 0 ? 0 : smooth((t - k * 15) / 30) * Math.PI * (k % 2 ? -2 : 2));
	const handle = t < 0 ? 0 : smooth((t - 45) / 20) * Math.PI;
	const swing = t < 0 ? 0 : smooth((t - 70) / 90) * 1.7;
	const R = 9;
	return (
		<group position={p}>
			{/* the frame in the rock */}
			<mesh position={[0, R + 0.5, -0.4]} material={LM.darkSteel}>
				<torusGeometry args={[R + 0.4, 0.9, 12, 64]} />
			</mesh>
			<mesh position={[0, R + 0.5, -1.2]} material={mc('#050505')}>
				<circleGeometry args={[R, 48]} />
			</mesh>
			<group position={[-R, R + 0.5, 0]} rotation={[0, swing, 0]}>
				<group position={[R, 0, 0]}>
					<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={R} h={1.6} m={LM.steel} seg={64} />
					{[0, 1, 2].map((k) => (
						<group key={k} position={[0, 0, 0.82 + k * 0.05]} rotation={[0, 0, ring(k)]}>
							<mesh material={k === 1 ? LM.gold : LM.darkSteel}>
								<ringGeometry args={[R * (0.85 - k * 0.22), R * (0.95 - k * 0.22), 64]} />
							</mesh>
							{Array.from({length: 12}, (_, j) => {
								const a = (j / 12) * Math.PI * 2;
								const rr = R * (0.9 - k * 0.22);
								return <Ball key={j} p={[Math.cos(a) * rr, Math.sin(a) * rr, 0.05]} r={0.22} m={LM.steel} />;
							})}
						</group>
					))}
					{/* goat-horn handle */}
					<group position={[0, 0, 1.0]} rotation={[0, 0, handle]}>
						<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.7} h={0.4} m={LM.gold} />
						{[-1, 1].map((s) => (
							<mesh key={s} position={[s * 1.6, 0.6, 0.2]} rotation={[0, 0, s > 0 ? 0.2 : Math.PI - 0.2]} material={LM.gold}>
								<torusGeometry args={[1.4, 0.24, 10, 20, Math.PI * 0.8]} />
							</mesh>
						))}
					</group>
					{/* the locking bolts on the edge */}
					{Array.from({length: 10}, (_, j) => {
						const a = (j / 10) * Math.PI * 2;
						const out = 0.6 * (1 - smooth((t - 35) / 15));
						return <Cyl key={j} p={[Math.cos(a) * (R + out * 0.5), Math.sin(a) * (R + out * 0.5), 0]} r={[0, 0, a + Math.PI / 2]} rt={0.35} h={1.2} m={LM.steel} />;
					})}
				</group>
			</group>
			{/* hinge */}
			{[-1, 1].map((s) => (
				<Cyl key={s} p={[-R - 0.3, R + 0.5 + s * 5, 0.3]} rt={0.6} h={2.4} m={LM.darkSteel} />
			))}
		</group>
	);
};
/** The red laser grid (29) that slowly sways and crosses, every beam always on (no blinking). */
const LaserGrid: React.FC<{p: Vec3; w: number; h: number; frame: number}> = ({p, w, h, frame}) => (
	<group position={p}>
		{Array.from({length: 9}, (_, k) => {
			const y = 0.4 + (k / 8) * (h - 0.8) + Math.sin(frame * 0.03 + k) * 0.35;
			const tilt = Math.sin(frame * 0.02 + k * 1.3) * 0.12;
			return (
				<group key={k} position={[0, y, (k % 3) * 1.2]} rotation={[0, 0, tilt]}>
					<mesh rotation={[0, 0, Math.PI / 2]} material={beamMat('#FF1A1A', 0.9)}>
						<cylinderGeometry args={[0.025, 0.025, w, 6]} />
					</mesh>
					<mesh rotation={[0, 0, Math.PI / 2]} material={beamMat('#FF3A3A', 0.15)}>
						<cylinderGeometry args={[0.09, 0.09, w, 8]} />
					</mesh>
				</group>
			);
		})}
		{[-w / 2, w / 2].map((x) => (
			<B key={x} p={[x, h / 2, 1.2]} s={[0.3, h, 3]} m={LM.darkSteel} />
		))}
	</group>
);
/**
 * Zone 5, the Vault (26-29): the giant door, a swimming pool full of gold coins with a diving board (Chewbert
 * dives at `diveAt`), walls of safe-deposit boxes labelled YOU, ALSO YOU and YOU AGAIN, and the laser grid.
 * Chamber 44 x 40 x 22 m. The door is in the back wall; the camera usually looks at it from the pool side.
 */
export const VaultZone: React.FC<{frame: number; unlockAt?: number; diveAt?: number}> = ({frame, unlockAt, diveAt}) => {
	const W = 44;
	const D = 40;
	const H = 22;
	const coins = useMemo<Inst[]>(
		() =>
			Array.from({length: 1400}, (_, k) => ({
				p: [(rnd('pool', k) - 0.5) * 15.4, 0.02 + rnd('pool', k + 1) * 0.3, (rnd('pool', k + 2) - 0.5) * 9.4],
				s: [0.34, 0.05, 0.34],
				r: [rnd('pool', k + 3) * 0.8, 0, rnd('pool', k + 4) * 0.8],
				c: k % 4 ? '#E8B830' : '#F7D060',
			})),
		[],
	);
	const dive = diveAt === undefined ? -1 : frame - diveAt;
	const diveP = (): {p: Vec3; rot: number; vis: boolean} => {
		if (dive < 0) return {p: [0, 3.15, 8.4], rot: 0, vis: true};
		const s = dive / FPS;
		if (s < 0.5) return {p: [0, 3.15 + Math.sin((s / 0.5) * Math.PI) * 0.3, 8.4 - s * 1.2], rot: 0, vis: true};
		const u = s - 0.5;
		const y = 3.15 + 4 * u - 4.9 * u * u;
		return {p: [0, Math.max(-0.6, y), 7.8 - u * 3], rot: Math.min(Math.PI * 0.6, u * 2.2), vis: y > -0.6};
	};
	const d = diveP();
	// the diver reaches the coin surface (y 0.7) about 1.2 s after leaving the board
	const splash = dive < 0 ? -1 : dive - Math.round(FPS * (0.5 + (4 + Math.sqrt(16 + 4 * 4.9 * 2.45)) / (2 * 4.9)));
	return (
		<group>
			<mesh position={[0, H / 2, 0]} material={roomFaces(rockMat(), rockMat(), inMat('#14121A', 0.2, 0.4), rockMat())} receiveShadow>
				<boxGeometry args={[W, H, D]} />
			</mesh>
			<VaultDoor p={[0, 0, -D / 2 + 1.2]} frame={frame} unlockAt={unlockAt} />
			{/* safe-deposit walls (28) */}
			{[-1, 1].map((s) => (
				<group key={s} position={[s * (W / 2 - 0.4), 0, 0]} rotation={[0, -s * (Math.PI / 2), 0]}>
					{Array.from({length: 8 * 14}, (_, k) => {
						const col = k % 14;
						const row = Math.floor(k / 14);
						const label = ['YOU', 'ALSO YOU', 'YOU AGAIN'][(col + row) % 3]!;
						return (
							<group key={k} position={[-13 + col * 2, 1 + row * 1.4, 0]}>
								<B p={[0, 0, 0]} s={[1.9, 1.3, 0.3]} m={LM.steel} />
								<Cyl p={[0.6, 0, 0.17]} r={[Math.PI / 2, 0, 0]} rt={0.08} h={0.06} m={LM.gold} />
								{row < 4 ? <Sign p={[-0.2, 0.3, 0.16]} w={1.1} h={0.2} text={label} opts={{fg: '#1A1A1A', bg: '#E6E2D8', face: 'sans', weight: 900}} res={64} /> : null}
							</group>
						);
					})}
				</group>
			))}
			{/* the coin pool (27) */}
			<group position={[0, 0, 4]}>
				<B p={[0, 0.25, 0]} s={[16.4, 0.5, 10.4]} m={LM.marble} />
				<B p={[0, 0.3, 0]} s={[15.6, 0.5, 9.6]} m={LM.gold} />
				<group position={[0, 0.5, 0]}>
					<Instanced items={coins} shape="cyl" color="#FFFFFF" shadow={false} />
				</group>
				{[-7.8, 7.8].map((x) => (
					<group key={x} position={[x, 0.5, -3]}>
						{[-0.3, 0.3].map((z) => (
							<Cyl key={z} p={[0, 0.7, z]} rt={0.04} h={1.4} m={LM.steel} />
						))}
					</group>
				))}
				{/* diving board */}
				<group position={[0, 0, 6.4]}>
					<B p={[0, 1.4, 0.6]} s={[1.2, 2.8, 1.2]} c="#E6E2D8" />
					<B p={[0, 2.9, -1.0]} s={[0.8, 0.12, 3.8]} c="#2E8BC0" />
					<group position={[d.p[0], d.p[1], d.p[2] - 6.4]} rotation={[d.rot, Math.PI, 0]}>
						{d.vis ? (
							<group scale={1}>
								<Henchgoat p={[0, 0, 0]} frame={frame} i={60} face={dive >= 0 ? 'shout' : 'smug'} />
							</group>
						) : null}
					</group>
				</group>
				{/* the splash of coins when the diver lands */}
				{splash >= 0 && splash < 40
					? Array.from({length: 18}, (_, k) => {
							const u = splash / FPS;
							const a = (k / 18) * Math.PI * 2;
							const v = 3 + rnd('spl', k) * 2;
							const y = 0.6 + v * u - 4.9 * u * u;
							if (y < 0.5) return null;
							return <Cyl key={k} p={[Math.cos(a) * u * 2, y, 3.4 + Math.sin(a) * u * 2]} r={[u * 6 + k, 0, k]} rt={0.17} h={0.05} m={LM.gold} seg={12} />;
						})
					: null}
			</group>
			<LaserGrid p={[0, 0, -10]} w={W - 4} h={5} frame={frame} />
			{/* light: cold from the top, gold bounce from the pool, red from the lasers */}
			<AimSpot p={[0, H - 1, 6]} at={[0, 0, -D / 2 + 2]} angle={0.5} intensity={1200} color="#DDE6FF" shadow />
			<pointLight position={[0, 2, 4]} color="#FFB040" intensity={80} distance={30} decay={1.5} />
			<pointLight position={[0, 2.5, -9]} color="#FF2A2A" intensity={30} distance={18} decay={1.6} />
			<DustMotes frame={frame} center={[0, 10, -4]} seed="vdust" />
		</group>
	);
};

/* ═════════════════ zone 6: the Hangar ═════════════════ */
/** The Goat Mobile (30): a gold sports car with horns on the hood. */
export const GoatMobile: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<group scale={[1.2, 1.1, 1.15]}>
			<Car p={[0, 0, 0]} c="#E8B830" />
		</group>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[1.9, 1.05, s * 0.45]} rotation={[s * 0.3, 0, -0.9]} material={mc('#EDE7DA')}>
				<torusGeometry args={[0.35, 0.07, 8, 14, Math.PI * 0.8]} />
			</mesh>
		))}
		<Sign p={[2.18, 0.6, 0]} r={[0, Math.PI / 2, 0]} w={0.9} h={0.18} text="GOAT 1" opts={{fg: '#1A1A1A', bg: '#F4F0E6', face: 'sans', weight: 900}} res={64} />
	</group>
);
/** The Goat Copter (31): a gold helicopter with a net of hay hanging under it; rotors turn when `spin`. */
export const GoatCopter: React.FC<{p: Vec3; r?: number; frame: number; spin?: number}> = ({p, r = 0, frame, spin = 0}) => {
	const rot = spin * frame * 0.9;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<Ball p={[0, 1.6, 0]} r={1.3} m={LM.gold} s={[1.5, 1, 1]} />
			<mesh position={[1.1, 1.75, 0]} material={LM.glass} scale={[1, 0.8, 0.9]}>
				<sphereGeometry args={[0.9, 16, 12]} />
			</mesh>
			<B p={[-3, 1.8, 0]} s={[3.6, 0.35, 0.35]} m={LM.gold} />
			<group position={[-4.8, 2.0, 0.2]} rotation={[0, 0, rot * 1.6]}>
				<B p={[0, 0, 0]} s={[0.12, 1.6, 0.04]} c="#2A2A2A" />
			</group>
			{[-0.7, 0.7].map((z) => (
				<B key={z} p={[0, 0.15, z]} s={[2.8, 0.1, 0.1]} m={LM.darkSteel} />
			))}
			<Cyl p={[0, 2.8, 0]} rt={0.1} h={0.4} m={LM.darkSteel} />
			<group position={[0, 3.0, 0]} rotation={[0, rot, 0]}>
				{[0, 1, 2, 3].map((k) => (
					<B key={k} p={[0, 0, 0]} s={[7, 0.05, 0.3]} r={[0, (k * Math.PI) / 2, 0]} c="#2A2A2A" />
				))}
			</group>
			{/* the hay net */}
			<group position={[0, -0.9, 0]}>
				{[-0.5, 0.5].map((x) => (
					<B key={x} p={[x, 0.5, 0]} s={[0.02, 1.0, 0.02]} c="#6A5A3A" />
				))}
				<Ball p={[0, -0.3, 0]} r={0.75} m={LM.hay} s={[1.2, 0.8, 1]} />
				<mesh position={[0, -0.3, 0]} scale={[1.22, 0.82, 1.02]}>
					<sphereGeometry args={[0.76, 10, 8]} />
					<meshStandardMaterial color="#5A4A2A" wireframe />
				</mesh>
			</group>
			<Sign p={[-1.2, 1.7, 0.99]} w={1.4} h={0.3} text="GOAT AIR" opts={{fg: '#1A1A1A', face: 'sans', weight: 900}} res={64} />
		</group>
	);
};
/**
 * The Goat Rocket (32): TO THE MOON painted on the side. At `launchAt` it rumbles (a smooth low sway, never a
 * per-frame shake), lights its engine, and climbs out through the opening roof with growing smoke underneath.
 */
export const GoatRocket: React.FC<{p: Vec3; frame: number; launchAt?: number}> = ({p, frame, launchAt}) => {
	const t = launchAt === undefined ? -1 : frame - launchAt;
	const s = Math.max(0, (t - 45) / FPS);
	const y = 1.5 * s * s * s + 2 * s * s;
	const fire = t < 0 ? 0 : smooth(t / 20);
	const sway = t > 0 ? Math.sin(t * 0.35) * 0.02 * smooth(t / 15) * (1 - smooth((t - 45) / 15)) : 0;
	return (
		<group position={p}>
			{/* launch pad and smoke */}
			<B p={[0, 0.3, 0]} s={[8, 0.6, 8]} m={LM.darkSteel} />
			{t > 0
				? Array.from({length: 14}, (_, k) => {
						const a = (k / 14) * Math.PI * 2;
						const g = smooth((t - 10 - k) / 50);
						return (
							<mesh key={k} position={[Math.cos(a) * (2 + g * 6), 1 + g * 1.5, Math.sin(a) * (2 + g * 6)]} scale={smooth((t - 10 - k) / 20) * (0.5 + g * 2.4)} material={beamMat('#D8D4CC', 0.7, false)}>
								<sphereGeometry args={[1, 12, 10]} />
							</mesh>
						);
					})
				: null}
			<group position={[0, 0.6 + y, 0]} rotation={[sway, 0, sway * 0.7]}>
				<Cyl p={[0, 7, 0]} rt={1.6} h={12} c="#F4F2EC" seg={28} />
				<mesh position={[0, 15, 0]} castShadow material={mc('#C0392B', 0.4)}>
					<coneGeometry args={[1.6, 4, 28]} />
				</mesh>
				{[-1, 1].map((s2) => (
					<mesh key={s2} position={[s2 * 0.6, 16.6, 0]} rotation={[0, 0, -s2 * 0.4]} material={LM.gold}>
						<torusGeometry args={[0.6, 0.12, 8, 12, Math.PI * 0.9]} />
					</mesh>
				))}
				{[0, 1, 2, 3].map((k) => (
					<group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
						<B p={[1.9, 1.8, 0]} s={[1.2, 3, 0.15]} c="#C0392B" />
					</group>
				))}
				<Cyl p={[0, 0.6, 0]} rt={1.0} rb={1.3} h={1.2} m={LM.darkSteel} />
				<group position={[0, 6.2, 1.61]}>
					<Sign p={[0, 0, 0]} w={2.2} h={6} text="TO THE MOON" opts={{fg: '#C0392B', face: 'sans', weight: 900}} />
				</group>
				<mesh position={[0, 10, 1.55]} material={LM.glass}>
					<circleGeometry args={[0.5, 20]} />
				</mesh>
				{fire > 0.01 ? (
					<group position={[0, -0.6, 0]} scale={[fire, fire * (1 + 0.1 * flicker(frame)), fire]}>
						<mesh position={[0, -1.6, 0]} rotation={[Math.PI, 0, 0]} material={glow('#FF8A2A', 1)}>
							<coneGeometry args={[1.0, 3.4, 16]} />
						</mesh>
						<mesh position={[0, -1.0, 0]} rotation={[Math.PI, 0, 0]} material={glow('#FFF0A0', 1)}>
							<coneGeometry args={[0.6, 2, 16]} />
						</mesh>
						<pointLight position={[0, -2, 0]} color="#FFA040" intensity={200 * fire} distance={40} decay={1.5} />
					</group>
				) : null}
			</group>
		</group>
	);
};
/**
 * Zone 6, the Hangar (30-32): a big rock hangar with the Goat Mobile, the Goat Copter and the Goat Rocket, yellow
 * runway lights chasing towards the mountain-mouth door, and a roof that slides open for the rocket at `launchAt`.
 * Hangar 70 x 50 x 32 m.
 */
export const Hangar: React.FC<{frame: number; launchAt?: number; spin?: number}> = ({frame, launchAt, spin = 0}) => {
	const W = 70;
	const D = 50;
	const H = 32;
	const roof = launchAt === undefined ? 0 : smooth((frame - launchAt) / 40);
	return (
		<group>
			{/* walls (roof made separately so it can slide) */}
			<mesh position={[0, H / 2, 0]} material={roomFaces(rockMat(), HIDDEN, inMat('#3A3E44', 0.6, 0.3), rockMat())} receiveShadow>
				<boxGeometry args={[W, H, D]} />
			</mesh>
			{[-1, 1].map((s) => (
				<B key={s} p={[s * (W / 4 + roof * 6), H - 0.4, -8]} s={[W / 2, 0.8, 24]} m={LM.darkSteel} />
			))}
			<B p={[0, H - 0.4, 14]} s={[W, 0.8, 22]} m={LM.darkSteel} />
			{roof > 0.01 ? (
				<mesh position={[0, H + 0.5, -8]} rotation={[Math.PI / 2, 0, 0]} material={beamMat('#BFD4F0', 0.5 * roof, false)}>
					<planeGeometry args={[roof * 12, 24]} />
				</mesh>
			) : null}
			{/* runway with chasing lights */}
			<B p={[12, 0.01, 0]} s={[8, 0.02, D - 4]} c="#2A2C30" shadow={false} />
			{[8.4, 15.6].map((x) =>
				Array.from({length: 12}, (_, k) => {
					const ph = ((frame * 0.15 - k * 0.6) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
					const on = 0.25 + 0.75 * Math.max(0, Math.cos(ph)) ** 4;
					return <Ball key={`${x}${k}`} p={[x, 0.08, D / 2 - 3 - k * 3.8]} r={0.14} m={glow('#FFD23A', on)} />;
				}),
			)}
			{Array.from({length: 10}, (_, k) => (
				<B key={k} p={[12, 0.025, D / 2 - 4 - k * 4.4]} s={[0.25, 0.01, 2]} c="#F4F2EC" shadow={false} />
			))}
			<GoatMobile p={[-20, 0, 8]} r={0.5} />
			<GoatCopter p={[-14, 0, -12]} r={0.3} frame={frame} spin={spin} />
			<GoatRocket p={[12, 0, -8]} frame={frame} launchAt={launchAt} />
			<Sign p={[0, H - 4, -D / 2 + 0.05]} w={16} h={2.4} text="HANGAR 1" opts={{fg: '#F2C230', bg: '#24262A', face: 'sans', weight: 900}} lit />
			{[-1, 1].map((s) => (
				<Henchgoat key={s} p={[s * 4 + 4, 0, 10]} f={s * 0.6 + Math.PI} frame={frame} i={70 + s} hat="hard" />
			))}
			{Array.from({length: 4}, (_, k) => (
				<pointLight key={k} position={[-24 + k * 16, H - 3, 0]} color="#FFE8C0" intensity={140} distance={50} decay={1.4} />
			))}
			<CeilingHaze y={H - 3} size={80} color="#C8D0D8" opacity={0.08} />
		</group>
	);
};

/* ═════════════════ the arrival dive (40) ═════════════════ */
/** Where the tunnel, the shaft and the hall sit inside the mountain in the arrival set. */
const DIVE = {mouth: [0, 46, 122] as Vec3, tunnelEnd: [0, 46, 4] as Vec3, hallShaft: [0, 30, 4] as Vec3};
const DIVE_PATH: {p: Vec3; t: Vec3; fov: number}[] = [
	{p: [0, 70, 420], t: [0, 50, 120], fov: 40},
	{p: [0, 52, 230], t: [0, 46, 120], fov: 42},
	{p: [0, 47, 140], t: [0, 46, 80], fov: 50},
	{p: [0, 46, 70], t: [0, 46, 4], fov: 55},
	{p: [0, 44, 8], t: [0, 0, 2], fov: 60},
	{p: [0, 24, 6], t: [0, 0, -14], fov: 55},
	{p: [0, 9, 18], t: [0, 5, HALL.throneZ], fov: 40},
];
/** The camera for the arrival dive at progress u (0..1): city view, through the mouth door, down the tunnel, then a drop into the hall. */
export const diveCam = (u: number): Cam => {
	const pts = DIVE_PATH;
	const curveP = new THREE.CatmullRomCurve3(pts.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal');
	const curveT = new THREE.CatmullRomCurve3(pts.map((k) => new THREE.Vector3(...k.t)), false, 'centripetal');
	const x = clamp01(u);
	const e = x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
	const p = curveP.getPoint(e);
	const t = curveT.getPoint(e);
	const seg = e * (pts.length - 1);
	const i = Math.min(pts.length - 2, Math.floor(seg));
	const f = seg - i;
	return {p: [p.x, p.y, p.z], t: [t.x, t.y, t.z], fov: pts[i]!.fov + (pts[i + 1]!.fov - pts[i]!.fov) * f};
};
/** The arrival set: mountain (door opening), the tunnel lit with gold strips, the shaft of falling bills, and the Grand Hall below. */
export const ArrivalDive: React.FC<{frame: number; u: number; doorAt?: number}> = ({frame, u, doorAt = 0}) => {
	const door = smooth((frame - doorAt) / 30);
	const [mx, my, mz] = DIVE.mouth;
	const tl = mz - DIVE.tunnelEnd[2];
	return (
		<group>
			{u < 0.62 ? <GoatMountain frame={frame} door={door} night /> : null}
			{/* tunnel */}
			<group position={[mx, my, (mz + DIVE.tunnelEnd[2]) / 2]}>
				<mesh material={roomFaces(rockMat(), inMat('#1A1614'), inMat('#2A2422', 0.4), HIDDEN)}>
					<boxGeometry args={[14, 10, tl]} />
				</mesh>
				{Array.from({length: 14}, (_, k) => (
					<group key={k}>
						{[-1, 1].map((s) => (
							<B key={s} p={[s * 6.9, -2, tl / 2 - 4 - k * (tl / 14)]} s={[0.1, 0.4, 3]} m={glow('#FFC24A', 0.9)} shadow={false} />
						))}
					</group>
				))}
				{u > 0.15 && u < 0.75
					? Array.from({length: 3}, (_, k) => <pointLight key={k} position={[0, 3, tl / 2 - 20 - k * 40]} color="#FFC24A" intensity={60} distance={40} decay={1.5} />)
					: null}
			</group>
			{/* the shaft, from the tunnel end down to the hall ceiling, full of falling bills */}
			<group position={[0, (DIVE.tunnelEnd[1] + DIVE.hallShaft[1]) / 2, DIVE.tunnelEnd[2]]}>
				<mesh material={inMat('#2A2422')}>
					<cylinderGeometry args={[6, 6, DIVE.tunnelEnd[1] - DIVE.hallShaft[1] + 12, 24, 1, true]} />
				</mesh>
			</group>
			<ShaftBills frame={frame} center={[0, DIVE.hallShaft[1] - 6, DIVE.tunnelEnd[2]]} top={DIVE.tunnelEnd[1] + 4 - (DIVE.hallShaft[1] - 6)} />
			{u > 0.45 ? <GrandHall frame={frame} lightsAt={undefined} /> : null}
		</group>
	);
};

/** Bills falling for ever down the shaft: each one fades in at the top and out at the bottom before it starts again. */
const ShaftBills: React.FC<{frame: number; center: Vec3; top: number; n?: number; r?: number}> = ({frame, center, top, n = 80, r = 5}) => (
	<group position={center}>
		{Array.from({length: n}, (_, k) => {
			const v = 0.25 + rnd('shaft', k) * 0.15;
			const u = (((frame * v) / top + rnd('shaft', k + 1)) % 1 + 1) % 1;
			const a = rnd('shaft', k + 2) * Math.PI * 2;
			const rr = Math.sqrt(rnd('shaft', k + 3)) * r;
			return (
				<group key={k} position={[Math.cos(a) * rr + Math.sin(frame * 0.05 + k) * 0.4, top * (1 - u), Math.sin(a) * rr]} rotation={[Math.sin(frame * 0.12 + k) * 0.9, k, Math.cos(frame * 0.1 + k) * 0.9]} scale={2.2 * smooth(u / 0.08) * smooth((1 - u) / 0.08)}>
					<B p={[0, 0, 0]} s={[0.156, 0.004, 0.066]} m={k % 2 ? LM.note : LM.noteDark} shadow={false} />
				</group>
			);
		})}
	</group>
);

/* ═════════════════ the one-liner and its camera spots ═════════════════ */
export type LairZone = 'outside' | 'entrance' | 'hall' | 'deal' | 'control' | 'factory' | 'vault' | 'hangar';
/** Fixed spots ("How we use it"), each a camera pair [from, to] for a slow push. */
export const LAIR_CAMS: Record<string, {zone: LairZone; a: Cam; b: Cam}> = {
	outside: {zone: 'outside', a: {p: [60, 60, 420], t: [0, 70, 100], fov: 40}, b: {p: [40, 58, 360], t: [0, 68, 100], fov: 40}},
	entrance: {zone: 'entrance', a: {p: [7, 3.4, 12], t: [0, 0.8, 0], fov: 40}, b: {p: [5, 2.8, 9], t: [0.6, 0.6, 0], fov: 40}},
	throneWide: {zone: 'hall', a: {p: [0, 9, 30], t: [0, 7, HALL.throneZ], fov: 50}, b: {p: [0, 8, 22], t: [0, 7, HALL.throneZ], fov: 50}},
	throneClose: {zone: 'hall', a: {p: [0, 6.4, HALL.throneZ + 9], t: [0, 5.4, HALL.throneZ], fov: 32}, b: {p: [0, 6.0, HALL.throneZ + 7.6], t: [0, 5.3, HALL.throneZ], fov: 30}},
	dealDesk: {zone: 'deal', a: {p: [0, 1.6, 4.6], t: [0, 1.2, -2.4], fov: 42}, b: {p: [0.4, 1.5, 3.8], t: [0, 1.2, -2.4], fov: 40}},
	controlWall: {zone: 'control', a: {p: [2, 2.4, 6], t: [0, 3.4, -5.9], fov: 50}, b: {p: [0.5, 2.2, 4.8], t: [0, 3.4, -5.9], fov: 48}},
	factory: {zone: 'factory', a: {p: [-6, 7, 16], t: [2, 2, -6], fov: 50}, b: {p: [-3, 6, 13], t: [2, 2, -6], fov: 48}},
	vaultDoor: {zone: 'vault', a: {p: [0, 6, 19], t: [0, 8, -18], fov: 50}, b: {p: [0, 5.5, 15], t: [0, 8.5, -18], fov: 48}},
	hangar: {zone: 'hangar', a: {p: [-28, 10, 22], t: [4, 8, -8], fov: 50}, b: {p: [-24, 9, 19], t: [6, 9, -8], fov: 48}},
};
/** Fog/background colour and grade per zone. */
export const LAIR_SKY: Record<LairZone, string> = {outside: '#1A2244', entrance: '#BFDDF2', hall: '#1A1210', deal: '#120C0A', control: '#0E1218', factory: '#2A2420', vault: '#0E0C12', hangar: '#1A1C20'};

export type GoatVaultProps = {
	zone: LairZone;
	frame: number;
	/** Grand Hall: the GOAT score and the events (41-44, 46). */
	goat?: number;
	turnAt?: number;
	tickAt?: number;
	cheerAt?: number;
	moneyAt?: number;
	lightsAt?: number;
	/** Deal Room: the scroll (0..1) and the trap door (45). */
	unroll?: number;
	trapAt?: number;
	/** Control Room: lever pulled (0..1) and the alarm start (44). */
	pull?: number;
	alarmAt?: number;
	/** Vault: unlock the door, Chewbert's dive. */
	unlockAt?: number;
	diveAt?: number;
	/** Hangar: rocket launch, copter rotors. */
	launchAt?: number;
	spin?: number;
	/** Outside: mouth door 0..1, the trough lift. */
	door?: number;
	liftAt?: number;
};
/** Build any zone of the Goat Vault with one line. Pair with LAIR_CAMS for the camera and LAIR_SKY for the background. */
export const GoatVault: React.FC<GoatVaultProps> = (pr) => {
	const {zone, frame} = pr;
	switch (zone) {
		case 'outside':
			return <GoatMountain frame={frame} night door={pr.door ?? 0} moon silhouette />;
		case 'entrance':
			return <PettingZoo frame={frame} liftAt={pr.liftAt} />;
		case 'hall':
			return <GrandHall frame={frame} goat={pr.goat} turnAt={pr.turnAt} tickAt={pr.tickAt} cheerAt={pr.cheerAt} moneyAt={pr.moneyAt} lightsAt={pr.lightsAt} />;
		case 'deal':
			return <DealRoom frame={frame} unroll={pr.unroll} trapAt={pr.trapAt} />;
		case 'control':
			return <ControlRoom frame={frame} pull={pr.pull} alarmAt={pr.alarmAt} cheerAt={pr.cheerAt} />;
		case 'factory':
			return <MoneyFactory frame={frame} />;
		case 'vault':
			return <VaultZone frame={frame} unlockAt={pr.unlockAt} diveAt={pr.diveAt} />;
		case 'hangar':
			return <Hangar frame={frame} launchAt={pr.launchAt} spin={pr.spin} />;
	}
};
export {Character, HERO, POSES, Goat};
