/**
 * LOOK OVERHAUL step 4 showcase: movement basics (docs/LOOK_OVERHAUL.md section 8, kit/Moves3D.tsx).
 * 18 cards on a quiet Old Town street set (pavement plaza, shopfronts behind, a road in front, benches, lamps, trees),
 * so the motion reads against things that stand still. Each card: anticipation in the first 0.5 s, the move from 0.5 to
 * 1.8 s, the settle after; a follow camera keeps the subject at about half the frame height:
 *   walk to run, skid stop, sit and stand, reactions (one at a time), gestures (one at a time), plank fall, slip,
 *   launch arc (camera follows the arc), wall splat, Chewbert villain walk + lens stare, Chewbert hind-leg stand,
 *   fire + steam, sparks + sound word, money falls, wood break, screen crack, crowd cue ripple, car suspension.
 * Stills on the PC: see MOVES_STILLS below and docs/LOOK_OVERHAUL.md (fix 3).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, mixPose, POSES} from '../components/three/kit/Characters3D';
import {Actor} from '../components/three/kit/Motion3D';
import {ChewbertActor} from '../components/three/kit/MotionPlus';
import {Chewbert} from '../components/three/kit/Vending3D';
import {B, Car, Chair} from '../components/three/kit/Rooms3D';
import {BuildingRow, Hydrant, NewspaperBox, Road, Sidewalk, StreetBench, StreetLight, CitySky, RecycleBin} from '../components/three/kit/Streets3D';
import {InstancedTrees} from '../components/three/kit/Areas3D';
import {GlowPanel, screenPicture} from '../components/three/kit/Look3D';
import {
	BouncingCoins,
	CartoonFire,
	crowdCue,
	crowdPose,
	drive,
	DustRing,
	FlutterBills,
	GoatStand,
	gait,
	gesture,
	hindStand,
	kick,
	landFrame,
	launchArc,
	lensStare,
	plankFall,
	Puffs,
	reaction,
	ScreenCrack,
	sitDown,
	skidStop,
	SkidMarks,
	slip,
	SoundWord,
	Sparks,
	SpeedLines,
	standUp,
	Steam,
	Suspended,
	villainWalk,
	walkLine,
	wallSplat,
	WoodBreak,
	type GestureName,
	type ReactionKind,
} from '../components/three/kit/Moves3D';
import type {Cam} from '../components/three/kit/CameraFX';
import {ease, type Vec3} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

/** The anticipation ends and the move starts here (0.5 s). */
const GO = 15;
/**
 * A card: its length, the scene, and what the camera frames. `focus(f)` is the point to frame (it is averaged over
 * the last 12 frames, so the camera follows smoothly); `half` is half the frame height in metres at the focus (a
 * standing person is 1.8 m, so half 1.8 puts them at 50% of the frame); `yaw` is the camera's angle round the focus
 * (0 = from the front, +z); `lift` raises the camera above the focus.
 */
type Card = {label: string; len: number; focus: (f: number) => Vec3; half: number; yaw?: number; lift?: number; fov?: number; scene: (f: number) => React.ReactNode; camFx?: (c: Cam, f: number) => Cam; street?: boolean};
const EXTRA_TOPS = ['#3E7CB1', '#C0533A', '#5B8C5A', '#8E5BA8', '#E0A93B', '#D98A6C', '#4A4F5A', '#2E8B8B'];
const at = (p: Vec3, dy: number): Vec3 => [p[0], p[1] + dy, p[2]];

/* the walk-to-run path: walk in, run out */
const walkRun = (f: number) => (f < 38 ? walkLine([-3, 0, 0.2], [0, 0, 0.2], f, 0, 'walk') : walkLine([0, 0, 0.2], [4, 0, 0.2], f, 38, 'run'));
/* skid stop: a sprint in, the skid at 1 s */
const SKID = 30;
const skidPos = (f: number): Vec3 => (f < SKID ? [-5 + (f / SKID) * 4.4, 0, 0] : [-0.6 + skidStop(f, SKID).slide, 0, 0]);
/* launch arc */
const LP0: Vec3 = [-3, 0, 0];
const LV0: Vec3 = [5.5, 5.2, 0];
const LAND = landFrame(LP0, LV0, GO);
/* car: speed up, brake with nose dip, stop rock */
const ROAD_Z = 7;
const carDrive = (f: number) => drive([-12, 0, ROAD_Z], [2, 0, ROAD_Z], f, 10, {speed: 9});
/* one reaction or gesture at a time, each held a second */
const REACTS: ReactionKind[] = ['shocked', 'defeated', 'smug', 'panic', 'disbelief'];
const GESTS: GestureName[] = ['shrug', 'thumbsUp', 'facepalm', 'fingerGuns', 'slowClap'];
const EACH = 30;
/** Which one-at-a-time slot frame f is in, and a 0..1 ease. */
const slot = (f: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((f - 10) / EACH)));
const smoothstep = (x: number) => {
	const t = Math.max(0, Math.min(1, x));
	return t * t * (3 - 2 * t);
};

const CARDS: Card[] = [
	{
		label: 'WALK TO RUN',
		len: 75,
		focus: (f) => at(walkRun(f).position, 0.9),
		half: 1.8,
		yaw: 0.35,
		scene: (f) => {
			const w = walkRun(f);
			return (
				<>
					<Actor {...HERO} m={w} expression="neutral" />
					<SpeedLines p={w.position} dir={w.facing} frame={f} k={f > 44 ? 0.8 : 0} />
				</>
			);
		},
	},
	{
		label: 'SKID STOP',
		len: 75,
		focus: (f) => at(skidPos(f), 0.9),
		half: 1.8,
		yaw: 0.35,
		scene: (f) => {
			const run = walkLine([-5, 0, 0], [0, 0, 0], f, 0, 'sprint');
			const sk = skidStop(f, SKID);
			const p = skidPos(f);
			const m = f < SKID ? {...run, pose: gait(f / 9, 'sprint')} : {position: p, facing: Math.PI / 2, pose: sk.pose};
			return (
				<>
					<Actor {...HERO} m={{...m, position: p}} expression={f < SKID ? 'neutral' : 'shocked'} />
					<SkidMarks from={[-0.6, 0, 0]} to={[0.0, 0, 0]} frame={f} at={SKID} dur={8} track={0.25} />
					<Puffs center={[p[0], 0, 0]} frame={f} at={SKID + 2} n={5} size={0.3} seed="skidpuff" />
				</>
			);
		},
	},
	{
		label: 'SIT AND STAND',
		len: 90,
		focus: () => [0, 0.85, 0],
		half: 1.4,
		yaw: 0.6,
		scene: (f) => {
			const down = sitDown(f, GO);
			const up = standUp(f, 55);
			const pose = f < 55 ? down.pose : up.pose;
			return (
				<>
					<StreetBench p={[0, 0, -0.2 - (f < 55 ? down.chair : 0.03)]} />
					<Character {...HERO} position={[0, 0, (f < 55 ? down.back : -0.2 + up.forward) + 0.2]} facing={0} pose={pose} expression="neutral" blink={f % 70 < 3} />
				</>
			);
		},
	},
	{
		label: 'REACTIONS',
		len: 10 + REACTS.length * EACH,
		focus: () => [0, 1.3, 0],
		half: 0.95,
		yaw: 0.15,
		scene: (f) => {
			const k = slot(f, REACTS.length);
			const r = reaction(REACTS[k]!, f - (10 + k * EACH), 4);
			// ease out of the last reaction's end pose over 6 frames, so a new one never snaps from it in one frame
			const prev = k > 0 ? reaction(REACTS[k - 1]!, EACH - 1, 4).pose : r.pose;
			const pose = mixPose(prev, r.pose, smoothstep((f - (10 + k * EACH)) / 6));
			return <Character {...HERO} position={[0, r.lift, 0]} facing={0} pose={pose} expression={r.expression} squash={r.squash} blink={r.blink} />;
		},
	},
	{
		label: 'GESTURES',
		len: 10 + GESTS.length * EACH,
		focus: () => [0, 1.2, 0],
		half: 1.05,
		yaw: 0.15,
		scene: (f) => {
			const k = slot(f, GESTS.length);
			const g = GESTS[k]!;
			const prev = k > 0 ? gesture(GESTS[k - 1]!, EACH - 1, 3) : POSES.stand;
			const pose = mixPose(prev, gesture(g, f - (10 + k * EACH), 3), smoothstep((f - (10 + k * EACH)) / 6));
			return <Character {...HERO} position={[0, 0, 0]} facing={0} pose={pose} expression={g === 'facepalm' ? 'deadpan' : 'happy'} />;
		},
	},
	{
		label: 'PLANK FALL',
		len: 75,
		focus: (f) => [0.5 * Math.min(1, Math.max(0, (f - GO) / 20)), 0.8 - 0.3 * Math.min(1, Math.max(0, (f - GO) / 20)), 0],
		half: 1.4,
		yaw: 0.5,
		camFx: (c, f) => kick(c, f, GO + 14),
		scene: (f) => (
			<>
				<Actor {...HERO} m={plankFall([0, 0, 0], Math.PI / 2, f, GO)} expression="deadpan" />
				<DustRing center={[1.0, 0, 0]} frame={f} at={GO + 14} radius={1.3} />
			</>
		),
	},
	{
		label: 'THE SLIP',
		len: 75,
		focus: () => [0.1, 0.6, 0],
		half: 1.3,
		yaw: 0.55,
		camFx: (c, f) => kick(c, f, GO + 10),
		scene: (f) => (
			<>
				<mesh position={[0.2, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
					<circleGeometry args={[0.35, 20]} />
					<meshStandardMaterial color="#9FD3F2" roughness={0.05} />
				</mesh>
				<Actor {...HERO} m={slip([0, 0, 0], Math.PI / 2, f, GO)} expression={f > GO ? 'shocked' : 'neutral'} />
				<Puffs center={[0.4, 0, 0]} frame={f} at={GO + 10} n={6} size={0.3} />
			</>
		),
	},
	{
		label: 'LAUNCH ARC',
		len: 90,
		focus: (f) => at(launchArc(LP0, LV0, f, GO).position, 0.8),
		half: 2.0,
		yaw: 0.2,
		camFx: (c, f) => kick(c, f, LAND),
		scene: (f) => {
			const m = launchArc(LP0, LV0, f, GO);
			return (
				<>
					<Actor {...HERO} m={m} expression="shocked" />
					<Puffs center={LP0} frame={f} at={GO} n={5} size={0.32} />
					<DustRing center={[LP0[0] + LV0[0] * ((LAND - GO) / 30), 0, 0]} frame={f} at={LAND} radius={1.4} />
					<SoundWord p={[LP0[0] + 0.6, 2.0, 0.3]} text="BONK!" frame={f} at={GO} />
				</>
			);
		},
	},
	{
		label: 'WALL SPLAT',
		len: 75,
		focus: () => [0, 1.0, -0.9],
		half: 1.4,
		yaw: 0.6,
		camFx: (c, f) => kick(c, f, GO + 4),
		scene: (f) => (
			<>
				<mesh position={[0, 1.5, -1.25]} receiveShadow>
					<boxGeometry args={[4, 3, 0.2]} />
					<meshStandardMaterial color="#D9CFC0" roughness={0.9} />
				</mesh>
				<Actor {...HERO} m={wallSplat([0, 0.9, -1.15], Math.PI, f, GO + 4)} expression="deadpan" />
			</>
		),
	},
	{
		label: 'VILLAIN WALK',
		len: 90,
		focus: (f) => at(villainWalk([-1.5, 0, 0], [0.2, 0, 0.3], f, 6).position, 0.5),
		half: 0.95,
		yaw: 0.45,
		lift: 0.2,
		scene: (f) => {
			const m = villainWalk([-1.5, 0, 0], [0.2, 0, 0.3], f, 6);
			const st = lensStare(f, 56, -1.1);
			return <ChewbertActor m={{...m, headTurn: st.headTurn}} frame={f} chewing={st.chewing} />;
		},
	},
	{
		label: 'HIND-LEG DEAL',
		len: 90,
		focus: (f) => [0, 0.55 + 0.25 * hindStand(f, GO, 45).rise, 0],
		half: 1.0,
		yaw: 0.5,
		scene: (f) => {
			const h = hindStand(f, GO, 45);
			return (
				<group rotation={[0, 0.5, 0]}>
					<GoatStand rise={h.rise} wobble={h.wobble}>
						<Chewbert frame={f} chewing={false} />
					</GoatStand>
				</group>
			);
		},
	},
	{
		label: 'FIRE + STEAM',
		len: 75,
		focus: () => [0, 0.55, 0],
		half: 0.75,
		yaw: 0,
		lift: 0.25,
		scene: (f) => (
			<>
				<B p={[0, 0.2, 0]} s={[1.8, 0.4, 0.8]} c="#6E6A64" />
				<CartoonFire p={[-0.45, 0.4, 0]} frame={f} size={0.55} />
				<mesh position={[0.45, 0.51, 0]}>
					<cylinderGeometry args={[0.12, 0.1, 0.22, 18]} />
					<meshStandardMaterial color="#F4F1EA" />
				</mesh>
				<Steam p={[0.45, 0.66, 0]} frame={f} n={4} h={0.8} size={0.09} />
			</>
		),
	},
	{
		label: 'SPARKS + CLANG',
		len: 75,
		focus: () => [0, 0.9, 0],
		half: 0.85,
		yaw: 0.2,
		scene: (f) => (
			<>
				<mesh position={[0, 0.5, 0]}>
					<boxGeometry args={[0.7, 1.0, 0.7]} />
					<meshStandardMaterial color="#8A8F98" metalness={0.8} roughness={0.3} />
				</mesh>
				<Sparks center={[0, 1.0, 0.3]} frame={f} at={GO + 5} n={18} />
				<Sparks center={[0, 1.0, 0.3]} frame={f} at={GO + 33} n={18} seed="sp2" />
				<SoundWord p={[0, 1.45, 0.5]} text="CLANG!" frame={f} at={GO + 5} />
			</>
		),
	},
	{
		label: 'MONEY FALLS',
		len: 75,
		focus: () => [0.2, 1.0, 0],
		half: 1.3,
		yaw: 0.1,
		scene: (f) => (
			<>
				<FlutterBills center={[-0.3, 0, 0]} frame={f} at={6} n={30} height={2.6} spread={1.0} />
				<BouncingCoins center={[0.7, 0, 0.4]} frame={f} at={GO} n={10} />
			</>
		),
	},
	{
		label: 'WOOD BREAK',
		len: 75,
		focus: () => [0, 0.55, 0],
		half: 0.9,
		yaw: 0.35,
		scene: (f) => (
			<WoodBreak
				center={[0, 0.5, 0]}
				frame={f}
				at={GO + 10}
				whole={
					<mesh position={[0, 0, 0]} castShadow>
						<boxGeometry args={[1.0, 1.0, 0.6]} />
						<meshStandardMaterial color="#A0683E" roughness={0.8} />
					</mesh>
				}
			/>
		),
	},
	{
		label: 'SCREEN CRACK',
		len: 75,
		focus: () => [0, 1.2, 0],
		half: 0.75,
		yaw: 0.15,
		scene: (f) => (
			<group>
				<B p={[0, 0.4, -0.05]} s={[0.12, 0.8, 0.12]} c="#2A2E34" />
				<group position={[0, 1.2, 0]}>
					<mesh position={[0, 0, -0.03]}>
						<boxGeometry args={[1.3, 0.8, 0.05]} />
						<meshStandardMaterial color="#111" />
					</mesh>
					<ScreenCrack w={1.2} h={0.7} frame={f} at={GO + 10}>
						<GlowPanel position={[0, 0, 0.001]} size={[1.2, 0.7]} picture={screenPicture('chart', '#3FB27F')} spill={0} />
					</ScreenCrack>
				</group>
			</group>
		),
	},
	{
		label: 'CROWD RIPPLE',
		len: 75,
		focus: () => [0, 1.1, -1.6],
		half: 2.4,
		yaw: 0,
		lift: 1.6,
		scene: (f) =>
			Array.from({length: 12}, (_, i) => {
				const x = (i % 3) * 0.95 - 0.95;
				const z = Math.floor(i / 3) * -1.1;
				const start = crowdCue(GO, Math.hypot(x, z) * 0.8, i);
				return <Character key={i} {...HERO} top={EXTRA_TOPS[i % EXTRA_TOPS.length]} hair={i % 2 ? 'short' : HERO.hair} position={[x, 0, z]} facing={0} pose={crowdPose('cheer', f, start, i)} expression={f > start ? 'happy' : 'neutral'} />;
			}),
	},
	{
		label: 'CAR SUSPENSION',
		len: 100,
		focus: (f) => at(carDrive(f).position, 0.5),
		half: 3.0,
		yaw: 0.9,
		lift: 0.8,
		scene: (f) => {
			const d = carDrive(f);
			return (
				<group position={[0, -0.15, 0]}>
					<group position={d.position} rotation={[0, d.heading - Math.PI / 2, 0]}>
						<Suspended pitch={-d.pitch} height={0.5}>
							<Car p={[0, 0, 0]} c="#3E7CB1" />
						</Suspended>
					</group>
					<SkidMarks from={[-1.6, 0, ROAD_Z]} to={[1.5, 0, ROAD_Z]} frame={f} at={62} dur={14} track={1.6} />
				</group>
			);
		},
	},
];
const STARTS = CARDS.reduce<number[]>((a, c, i) => [...a, i === 0 ? 0 : a[i - 1]! + CARDS[i - 1]!.len], []);
export const MOVES_SHOWCASE_FRAMES = STARTS[STARTS.length - 1]! + CARDS[CARDS.length - 1]!.len;
/** One still per card, in the middle of the move (55% of the way in). */
export const MOVES_STILLS = CARDS.map((c, i) => STARTS[i]! + Math.round(c.len * 0.55));

/** The follow camera: the focus averaged over the last 12 frames, at a distance that makes `half` the half-height. */
const followCam = (c: Card, f: number): Cam => {
	let x = 0;
	let y = 0;
	let z = 0;
	for (let k = 0; k < 12; k++) {
		const p = c.focus(Math.max(0, f - k));
		x += p[0] / 12;
		y += p[1] / 12;
		z += p[2] / 12;
	}
	const fov = c.fov ?? 40;
	const d = c.half / Math.tan(((fov / 2) * Math.PI) / 180);
	const yaw = c.yaw ?? 0.3;
	const lift = c.lift ?? 0.35;
	return {p: [x + Math.sin(yaw) * d, y + lift, z + Math.cos(yaw) * d], t: [x, y, z], fov};
};

/** The street set: a pavement plaza (its top at y = 0), shopfronts behind, a road in front, street furniture, trees. */
const TREE_SPOTS: Vec3[] = [-14, -8, 8, 14].map((x) => [x, 0, 3.2] as Vec3);
const StreetSet: React.FC<{frame: number}> = ({frame}) => (
	<group>
		<CitySky time="midday" />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow>
			<planeGeometry args={[400, 400]} />
			<meshStandardMaterial color="#9C978C" roughness={1} />
		</mesh>
		<group position={[0, -0.15, 0]}>
			<Sidewalk p={[0, 0, 0]} len={70} w={8} seed="mvP" kerbSide={1} />
			<group position={[0, 0, ROAD_Z]}>
				<Road len={90} width={6} lanes={2} seed="mvR" manholes={2} />
			</group>
			<BuildingRow p={[0, 0, -4.6]} len={70} frame={frame} seed="mvB" minFloors={3} maxFloors={5} walls={['brick', 'plaster', 'brick']} />
		</group>
		<StreetBench p={[-4.2, 0, -3.0]} />
		<StreetBench p={[4.6, 0, -3.0]} />
		<Hydrant p={[-6, 0, 3.4]} />
		<NewspaperBox p={[5.6, 0, -3.2]} />
		<RecycleBin p={[-5.4, 0, -3.3]} />
		{[-10, 10].map((x) => (
			<StreetLight key={x} p={[x, 0, 3.6]} />
		))}
		<InstancedTrees spots={TREE_SPOTS} seed="mvT" />
	</group>
);

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	let i = 0;
	while (i < CARDS.length - 1 && frame >= STARTS[i + 1]!) i++;
	const c = CARDS[i]!;
	const f = frame - STARTS[i]!;
	const base = followCam(c, f);
	const fx = c.camFx ? c.camFx(base, f) : base;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Stage3D width={1080} height={1920} camera={{position: fx.p, target: fx.t, fov: fx.fov}} look="day" sky="#BFD8EA" ground="#9C978C" grade="midday" lighting="shot" floor={0} haze={0.1} fogFar={300} far={600}>
				<StreetSet frame={frame} />
				{c.scene(f)}
			</Stage3D>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 104, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{c.label}</div>
		</AbsoluteFill>
	);
};

export const MovesShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
