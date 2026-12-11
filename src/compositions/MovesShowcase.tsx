/**
 * LOOK OVERHAUL step 4 showcase: movement basics (docs/LOOK_OVERHAUL.md section 8, kit/Moves3D.tsx).
 * 16 cards, 2.5 s each, on a plain daylight lot so the motion reads:
 *   walk to run, skid stop, sit and stand, reactions, gestures, plank fall, slip, launch arc, wall splat,
 *   Chewbert villain walk + lens stare, Chewbert hind-leg stand, effects (fire, steam, sparks, sound word),
 *   money (fluttering bills, bouncing coins), breakage (wood, screen), crowd cue ripple, car suspension and skid.
 * Stills on the PC: node tools/stills.cjs MovesShowcase out/moves 0.4 40 115 190 265 340 415 490 565 640 715 790 865 940 1015 1090 1165
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {Actor} from '../components/three/kit/Motion3D';
import {ChewbertActor, goatStill} from '../components/three/kit/MotionPlus';
import {Chewbert} from '../components/three/kit/Vending3D';
import {Car, Chair} from '../components/three/kit/Rooms3D';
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

const PER = 75;
type Card = {label: string; cam: Cam; scene: (f: number) => React.ReactNode; camFx?: (c: Cam, f: number) => Cam};
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const EXTRA_TOPS = ['#3E7CB1', '#C0533A', '#5B8C5A', '#8E5BA8', '#E0A93B', '#D98A6C', '#4A4F5A', '#2E8B8B'];

const CARDS: Card[] = [
	{
		label: 'WALK TO RUN',
		cam: cam([4.5, 1.8, 6.5], [0, 1.0, 0]),
		scene: (f) => {
			const w = f < 38 ? walkLine([-3, 0, 0.2], [0, 0, 0.2], f, 0, 'walk') : walkLine([0, 0, 0.2], [4, 0, 0.2], f, 38, 'run');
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
		cam: cam([3.6, 1.6, 5.4], [0.4, 0.9, 0]),
		scene: (f) => {
			const run = walkLine([-5, 0, 0], [0, 0, 0], f, 0, 'sprint');
			const sk = skidStop(f, 22);
			const m = f < 22 ? {...run, pose: gait(f / 9, 'sprint')} : {position: [run.position[0] + sk.slide, 0, 0] as Vec3, facing: Math.PI / 2, pose: sk.pose};
			const p: Vec3 = f < 22 ? [-5 + (f / 22) * 4.4, 0, 0] : [-0.6 + sk.slide, 0, 0];
			return (
				<>
					<Actor {...HERO} m={{...m, position: p}} expression={f < 22 ? 'neutral' : 'shocked'} />
					<SkidMarks from={[-0.6, 0, 0]} to={[0.0, 0, 0]} frame={f} at={22} dur={8} track={0.25} />
					<Puffs center={[p[0], 0, 0]} frame={f} at={24} n={4} size={0.18} seed="skidpuff" />
				</>
			);
		},
	},
	{
		label: 'SIT AND STAND',
		cam: cam([2.8, 1.5, 3.8], [0, 0.8, 0]),
		scene: (f) => {
			const down = sitDown(f, 6);
			const up = standUp(f, 44);
			const pose = f < 44 ? down.pose : up.pose;
			return (
				<>
					<Chair p={[0, 0, -0.2 - (f < 44 ? down.chair : 0.03)]} />
					<Character {...HERO} position={[0, 0, (f < 44 ? down.back : -0.2 + up.forward) + 0.2]} facing={0} pose={pose} expression="neutral" blink={f % 70 < 3} />
				</>
			);
		},
	},
	{
		label: 'REACTIONS',
		cam: cam([0, 1.5, 7.2], [0, 1.0, 0]),
		scene: (f) =>
			(['shocked', 'defeated', 'smug', 'panic', 'disbelief'] as ReactionKind[]).map((k, i) => {
				const r = reaction(k, f, 12 + i * 3);
				return <Character key={k} {...HERO} top={EXTRA_TOPS[i]} position={[(i - 2) * 1.2, r.lift, 0]} facing={0} pose={r.pose} expression={r.expression} squash={r.squash} blink={r.blink} />;
			}),
	},
	{
		label: 'GESTURES',
		cam: cam([0, 1.5, 7.2], [0, 1.0, 0]),
		scene: (f) =>
			(['shrug', 'thumbsUp', 'facepalm', 'fingerGuns', 'slowClap'] as GestureName[]).map((g, i) => (
				<Character key={g} {...HERO} top={EXTRA_TOPS[i + 2]} position={[(i - 2) * 1.2, 0, 0]} facing={0} pose={gesture(g, f, 10 + i * 4)} expression={g === 'facepalm' ? 'deadpan' : 'happy'} />
			)),
	},
	{
		label: 'PLANK FALL',
		cam: cam([3.8, 1.4, 4.2], [0, 0.6, -0.5]),
		camFx: (c, f) => kick(c, f, 26),
		scene: (f) => (
			<>
				<Actor {...HERO} m={plankFall([0, 0, 0], Math.PI / 2, f, 12)} expression="deadpan" />
				<DustRing center={[0, 0, -1.4]} frame={f} at={26} radius={1.2} />
			</>
		),
	},
	{
		label: 'THE SLIP',
		cam: cam([4.0, 1.4, 3.6], [0, 0.6, 0]),
		camFx: (c, f) => kick(c, f, 28),
		scene: (f) => (
			<>
				<mesh position={[0.2, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
					<circleGeometry args={[0.35, 20]} />
					<meshStandardMaterial color="#9FD3F2" roughness={0.05} />
				</mesh>
				<Actor {...HERO} m={slip([0, 0, 0], Math.PI / 2, f, 18)} expression={f > 18 ? 'shocked' : 'neutral'} />
				<Puffs center={[0.4, 0, 0]} frame={f} at={28} n={5} size={0.2} />
			</>
		),
	},
	{
		label: 'LAUNCH ARC',
		cam: cam([0.5, 2.2, 9.5], [0.5, 1.4, 0]),
		camFx: (c, f) => kick(c, f, landFrame([-3, 0, 0], [5.5, 5.2, 0], 8)),
		scene: (f) => {
			const lf = landFrame([-3, 0, 0], [5.5, 5.2, 0], 8);
			return (
				<>
					<Actor {...HERO} m={launchArc([-3, 0, 0], [5.5, 5.2, 0], f, 8)} expression="shocked" />
					<Puffs center={[-3, 0, 0]} frame={f} at={8} n={4} />
					<DustRing center={[-3 + 5.5 * ((lf - 8) / 30), 0, 0]} frame={f} at={lf} />
					<SoundWord p={[-2.6, 2.2, 0.3]} text="BONK!" frame={f} at={8} />
				</>
			);
		},
	},
	{
		label: 'WALL SPLAT',
		cam: cam([2.6, 1.8, 4.2], [0, 1.2, -1.0]),
		camFx: (c, f) => kick(c, f, 6),
		scene: (f) => (
			<>
				<mesh position={[0, 1.5, -1.25]} receiveShadow>
					<boxGeometry args={[4, 3, 0.2]} />
					<meshStandardMaterial color="#D9CFC0" roughness={0.9} />
				</mesh>
				<Actor {...HERO} m={wallSplat([0, 0.9, -1.15], Math.PI, f, 6)} expression="deadpan" />
			</>
		),
	},
	{
		label: 'VILLAIN WALK',
		cam: cam([2.2, 1.0, 4.4], [0, 0.6, 0]),
		scene: (f) => {
			const m = villainWalk([-1.5, 0, 0], [0.2, 0, 0.3], f, 0);
			const st = lensStare(f, 42, -1.1);
			return <ChewbertActor m={{...m, headTurn: st.headTurn}} frame={f} chewing={st.chewing} />;
		},
	},
	{
		label: 'HIND-LEG DEAL',
		cam: cam([2.0, 1.1, 3.6], [0, 0.8, 0]),
		scene: (f) => {
			const h = hindStand(f, 8, 40);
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
		label: 'EFFECTS',
		cam: cam([0, 1.5, 6.0], [0, 0.9, 0]),
		scene: (f) => (
			<>
				<CartoonFire p={[-1.8, 0, 0]} frame={f} size={0.6} />
				<mesh position={[0, 0.4, 0]}>
					<cylinderGeometry args={[0.12, 0.1, 0.22, 18]} />
					<meshStandardMaterial color="#F4F1EA" />
				</mesh>
				<Steam p={[0, 0.55, 0]} frame={f} />
				<mesh position={[1.8, 0.6, 0]}>
					<boxGeometry args={[0.5, 0.5, 0.5]} />
					<meshStandardMaterial color="#8A8F98" metalness={0.8} roughness={0.3} />
				</mesh>
				<Sparks center={[1.8, 0.9, 0.2]} frame={f} at={20} />
				<Sparks center={[1.8, 0.9, 0.2]} frame={f} at={50} seed="sp2" />
				<SoundWord p={[1.6, 1.8, 0.4]} text="CLANG!" frame={f} at={20} />
			</>
		),
	},
	{
		label: 'MONEY FALLS',
		cam: cam([0, 1.6, 5.6], [0, 1.0, 0]),
		scene: (f) => (
			<>
				<FlutterBills center={[-0.6, 0, 0]} frame={f} at={0} n={28} height={2.6} />
				<BouncingCoins center={[1.0, 0, 0.4]} frame={f} at={6} n={9} />
			</>
		),
	},
	{
		label: 'BREAKAGE',
		cam: cam([0, 1.5, 5.4], [0, 0.9, 0]),
		scene: (f) => (
			<>
				<WoodBreak
					center={[-1.2, 0.5, 0]}
					frame={f}
					at={24}
					whole={
						<mesh position={[0, 0, 0]} castShadow>
							<boxGeometry args={[1.0, 1.0, 0.6]} />
							<meshStandardMaterial color="#A0683E" roughness={0.8} />
						</mesh>
					}
				/>
				<group position={[1.3, 1.2, 0]}>
					<mesh position={[0, 0, -0.03]}>
						<boxGeometry args={[1.3, 0.8, 0.05]} />
						<meshStandardMaterial color="#111" />
					</mesh>
					<ScreenCrack w={1.2} h={0.7} frame={f} at={30}>
						<GlowPanel position={[0, 0, 0.001]} size={[1.2, 0.7]} picture={screenPicture('chart', '#3FB27F')} spill={0} />
					</ScreenCrack>
				</group>
			</>
		),
	},
	{
		label: 'CROWD RIPPLE',
		cam: cam([0, 2.0, 7.6], [0, 1.0, -1.0]),
		scene: (f) =>
			Array.from({length: 10}, (_, i) => {
				const x = (i % 5) * 1.1 - 2.2;
				const z = Math.floor(i / 5) * -1.2;
				const start = crowdCue(14, Math.hypot(x + 2.2, z), i);
				return <Character key={i} {...HERO} top={EXTRA_TOPS[i % EXTRA_TOPS.length]} hair={i % 2 ? 'short' : HERO.hair} position={[x, 0, z]} facing={0} pose={crowdPose('cheer', f, start, i)} expression={f > start ? 'happy' : 'neutral'} />;
			}),
	},
	{
		label: 'CAR SUSPENSION',
		cam: cam([0, 2.4, 10], [0, 0.8, 0]),
		scene: (f) => {
			const d = drive([-9, 0, 0], [1.5, 0, 0], f, 0, {speed: 9});
			const brakeAt = 40;
			return (
				<>
					<group position={d.position} rotation={[0, d.heading - Math.PI / 2, 0]}>
						<Suspended pitch={-d.pitch} height={0.5}>
							<Car p={[0, 0, 0]} c="#3E7CB1" />
						</Suspended>
					</group>
					<SkidMarks from={[-1.6, 0, 0]} to={[1.0, 0, 0]} frame={f} at={brakeAt} dur={14} track={1.6} />
				</>
			);
		},
	},
];
export const MOVES_SHOWCASE_FRAMES = PER * CARDS.length;

const lerp = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	const c = CARDS[i]!;
	const t = ease.inOut(f / PER);
	const pushed: Cam = {...c.cam, p: lerp(c.cam.p, c.cam.t, 0.08 * t)};
	const fx = c.camFx ? c.camFx(pushed, f) : pushed;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Stage3D width={1080} height={1920} camera={{position: fx.p, target: fx.t, fov: fx.fov}} look="day" sky="#BFD8EA" ground="#CFC6B6" grade="midday" lighting="shot">
				{c.scene(f)}
				{i === 9 || i === 10 ? null : <ChewbertActor m={goatStill([3.2, 0, -2.5], -0.6)} frame={frame} />}
				{i === 3 || i === 4 || i === 14 ? null : <Character {...HERO} top="#8E5BA8" position={[-3.4, 0, -2.6]} facing={0.5} pose={POSES.stand} expression="neutral" blink={frame % 80 < 3} />}
			</Stage3D>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 104, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{c.label}</div>
		</AbsoluteFill>
	);
};

export const MovesShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
