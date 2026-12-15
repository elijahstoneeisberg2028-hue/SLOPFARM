/**
 * FICTIONAL 3D comedy: Money Mistakes #57 "You Get 1 Bitcoin Every Time Someone High-Fives You. Only in 2010."
 * A 2010 street, a big 2010 sign, a stranger high-fives you, gold coins pop (Chewbert waits by the lamp post at the
 * back) -> you high-five a whole line of people, coins pile up -> your hand in a cast -> Chewbert's deal -> the goat
 * high-fives the line with his hoof, a mountain of coins -> the rule sign: PAID TO: THE HAND -> Chewbert on the
 * coins, shades on, YOU 0 | GOAT 57 -> back on the 2010 street -> (loop) "and this time" -> "you get one Bitcoin...".
 * Keyed to samples/highfive/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose, person, type Expression, type Pose} from '../kit/Characters3D';
import {B, RoomSet} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {type GoatFace} from '../kit/BuyLow3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, toStage} from '../kit/CameraFX';
import {Actor} from '../kit/Motion3D';
import {POLISH} from '../kit/Style3D';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {CoinPile} from '../kit/Money3D';
import {SportsCar} from '../kit/Comedy3D';
import {GoatShades, Hoof} from '../kit/Doze3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'city', 'hand', 'deal', 'hoof', 'rule', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 57;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		fives: cueOf(tl, 'hook', 'high-fives'),
		ten: cueOf(tl, 'city', 'ten'),
		breaks: cueOf(tl, 'hand', 'breaks'),
		one: cueOf(tl, 'hoof', 'one'),
		hand: cueOf(tl, 'rule', 'hand'),
		goat: cueOf(tl, 'reveal', 'goat'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/** right hand up for a high five; k 0..1 */
const fivePose = (base: Pose, k: number): Pose => ({...base, rArm: {fwd: 0.2 + 2.3 * k, out: 0.15 + 0.25 * k, bend: 0.3 - 0.2 * k, twist: 0}});
/** the slap: up, hold, down, every `period` frames starting at `at` */
const slapK = (f: number, at: number, period: number) => {
	if (f < at - 6) return 0;
	const u = (((f - at + 6) % period) + period) % period;
	return u < 6 ? sm(u / 6) : u < 12 ? 1 : 1 - sm((u - 12) / 6);
};

const Text: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3; lit?: boolean}> = ({p, w, h, text, bg, fg = '#FFFFFF', r, lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} res={140} />
);

const Goat: React.FC<{f: number; p: Vec3; s?: number; ry?: number; face?: GoatFace; shades?: boolean}> = ({f, p, s = 1, ry = 0, face = 'smug', shades}) => (
	<group position={p} scale={s} rotation={[0, ry, 0]}>
		<Chewbert frame={f + 36} face={face} chewing={face === 'chew'} hd />
		{shades ? <GoatShades /> : null}
	</group>
);

const Hero: React.FC<{p: Vec3; facing?: number; pose?: Pose; expression?: Expression; cast?: boolean}> = ({p, facing = 0, pose = POSES.stand, expression = 'happy', cast}) => (
	<Actor {...HERO} m={{position: p, facing, pose}} expression={expression} kit={{face: true, paint: true, detail: true}} rightHand={cast ? <B p={[0, 0, 0]} s={[0.17, 0.26, 0.17]} c="#F4F4F4" /> : undefined} />
);

/** gold Bitcoin coins popping up from `src` at `at`, landing around it */
const CoinBurst: React.FC<{f: number; at: number; src: Vec3; n?: number; seed?: number; spread?: number}> = ({f, at, src, n = 10, seed = 0, spread = 0.8}) => {
	const t = f - at;
	if (t < 0) return null;
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const a = ((i * 137.5 + seed * 31) % 360) * (Math.PI / 180);
				const r = spread * (0.4 + ((i * 53 + seed * 7) % 10) / 16);
				const up = 3.2 + ((i * 29 + seed) % 7) * 0.25;
				const tt = Math.min(t, 26) / 30;
				const y = Math.max(0.03, src[1] + up * tt - 6.5 * tt * tt);
				const k = Math.min(1, t / 26);
				return (
					<group key={i} position={[src[0] + Math.cos(a) * r * k, y, src[2] + Math.sin(a) * r * k]} rotation={[t * 0.4 + i, t * 0.3, 0]}>
						<mesh>
							<cylinderGeometry args={[0.07, 0.07, 0.018, 16]} />
							<meshStandardMaterial color="#F2B705" metalness={0.6} roughness={0.3} emissive="#7A5200" emissiveIntensity={0.35} />
						</mesh>
					</group>
				);
			})}
		</group>
	);
};

/** the rule, close up */
const Rule: React.FC<{f: number; p: P}> = ({f, p}) => {
	const flip = f >= p.hand - 2;
	return (
		<group position={[0, 1.75, 0]} rotation={[0, 0, -0.04]}>
			<B p={[0, 0, -0.02]} s={[1.0, 1.3, 0.02]} c="#F4F1EA" />
			<Text p={[0, 0.48, 0]} w={0.9} h={0.18} text="THE RULE" bg="#F4F1EA" fg="#111111" />
			<Text p={[0, 0.2, 0]} w={0.9} h={0.15} text="EVERY HIGH FIVE:" bg="#F4F1EA" fg="#333333" />
			<Text p={[0, -0.04, 0]} w={0.9} h={0.2} text="1 BITCOIN" bg="#F4F1EA" fg="#B07A00" />
			<Text p={[0, -0.3, 0]} w={0.94} h={0.15} text={flip ? 'PAID TO: THE HAND' : 'PAID TO: YOU'} bg={flip ? '#FFE3E3' : '#F4F1EA'} fg={flip ? '#C1121F' : '#1B7A3E'} />
		</group>
	);
};

const LINE = [0, 1, 2, 3, 4, 5];

export const HighFive3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - (f < 0 ? 0 : p.c[shot]));
	const nxt = SHOTS[SHOTS.indexOf(shot) + 1];
	const len = Math.max(1, (nxt ? p.c[nxt] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'street' | 'deal' | 'rule' = 'street';
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]} = {
		sky: '#8FD0F5',
		dim: 0.95,
		sun: {color: '#FFF1D6', position: [5, 9, 7], intensity: 2.3},
		hemi: ['#CDE8FF', '#7A7A6A', 0.95],
	};
	const kids: React.ReactNode[] = [];

	const HERO_P: Vec3 = [-0.3, 0, -0.2];
	const PAL_P: Vec3 = [0.42, 0, -0.45];
	// the 2010 street: a big 2010 sign, Chewbert by the lamp post at the back (easter egg)
	const street2010 = () => {
		kids.push(
			<group key="sign2010">
				<B p={[0.2, 1.6, -3.6]} s={[0.08, 3.2, 0.08]} c="#555A60" />
				<B p={[0.2, 2.95, -3.56]} s={[1.9, 0.82, 0.06]} c="#111111" />
				<Text p={[0.2, 3.13, -3.52]} w={1.8} h={0.36} text="YEAR: 2010" bg="#111111" fg="#FFD400" lit />
				<Text p={[0.2, 2.78, -3.52]} w={1.8} h={0.3} text="HIGH FIVE = 1 BTC" bg="#111111" fg="#3DDC84" lit />
			</group>,
			<B key="lamp" p={[1.6, 1.4, -5.2]} s={[0.07, 2.8, 0.07]} c="#3A3D44" />,
			<Goat key="hide" f={f} p={[1.45, 0, -5.0]} s={0.55} ry={-0.4} face="smug" />,
		);
	};
	const hookCam = (ff: number) => mixCam(cam([0.1, 1.55, 2.6], [0.05, 1.6, -1.2], 46), cam([0.1, 1.52, 2.25], [0.05, 1.6, -1.2], 44), sm((ff + PRE) / 80));

	if (shot === 'hook' || shot === 'loop') {
		street2010();
		const endLoop = shot === 'loop' ? sm((f - (p.last - PRE - 18)) / 16) : 0;
		camera = shot === 'hook' ? hookCam(f) : mixCam(cam([0.6, 1.7, 3.2], [0.0, 1.5, -1.5], 48), hookCam(-PRE), endLoop);
		// slaps every 18 frames from the first "high-fives"; frame 0 is mid-slap (the loop lands here too)
		const k = shot === 'hook' ? Math.max(slapK(f, -3, 200), f >= p.fives - 6 ? slapK(f, p.fives, 18) : 0) : 0;
		kids.push(
			<Hero key="hero" p={HERO_P} facing={0.55} pose={fivePose(POSES.stand, k)} expression="happy" />,
			<Actor key="pal" {...person('hf57-pal')} m={{position: PAL_P, facing: -0.9, pose: fivePose(POSES.stand, k)}} expression="happy" />,
			<group key="pile" position={[-0.55, 0, 0.35]}>
				<CoinPile level={1} radius={0.32} height={0.18} count={160} coinRadius={0.06} seed={57} />
			</group>,
		);
		if (shot === 'hook') {
			kids.push(<CoinBurst key="c0" f={f} at={-4} src={[0.05, 1.95, -0.3]} n={8} seed={1} />);
			for (const at of [p.fives, p.fives + 18, p.fives + 36]) kids.push(<CoinBurst key={'c' + at} f={f} at={at} src={[0.05, 1.95, -0.3]} n={9} seed={at} />);
		}
	} else if (shot === 'city') {
		street2010();
		// down the line: everybody's hand is up
		camera = mixCam(cam([2.2, 1.6, 2.4], [-0.2, 1.3, -1.0], 48), cam([1.9, 1.55, 2.0], [-0.4, 1.3, -1.0], 46), sm(u));
		const walk = sm(u * 1.2);
		const hx = 1.2 - 2.6 * walk;
		kids.push(<Hero key="hero" p={[hx, 0, 0.1]} facing={-1.2} pose={fivePose(POSES.stand, slapK(f, p.c.city, 10))} expression="happy" />);
		LINE.forEach((i) => kids.push(<Actor key={`l${i}`} {...person(`hf57-${i}`)} m={{position: [1.3 - i * 0.55, 0, -0.55], facing: 0.15, pose: fivePose(POSES.stand, 1)}} expression="happy" />));
		for (const at of [p.c.city + 4, p.c.city + 14, p.c.city + 24, p.c.city + 34, p.ten]) kids.push(<CoinBurst key={'cc' + at} f={f} at={at} src={[1.2 - 2.6 * sm(((at - p.c.city) / len) * 1.2) - 0.25, 1.9, -0.2]} n={8} seed={at} />);
		kids.push(
			<group key="pile" position={[-1.4, 0, 0.6]}>
				<CoinPile level={1} radius={0.4 + 0.5 * sm((f - p.ten) / 20)} height={0.25 + 0.3 * sm((f - p.ten) / 20)} count={260} coinRadius={0.06} seed={58} />
			</group>,
		);
	} else if (shot === 'hand') {
		street2010();
		camera = mixCam(cam([0.1, 1.6, 2.4], [-0.25, 1.4, -0.2], 42), cam([0.1, 1.58, 2.1], [-0.25, 1.4, -0.2], 40), sm(u));
		const crack = f >= p.breaks;
		kids.push(<Hero key="hero" p={HERO_P} facing={0} pose={fivePose(POSES.stand, 0.9)} expression={crack ? 'shocked' : 'worried'} cast={crack} />);
	} else if (shot === 'deal') {
		set = 'deal';
		camera = mixCam(cam([0, 1.0, 2.1], [0, 0.78, 0], 38), cam([0, 0.98, 1.75], [0, 0.8, 0], 34), sm(u));
		stage = {sky: '#120A18', dim: 0.3, hemi: ['#5A3A7A', '#1A1008', 0.5]};
		kids.push(
			<group key="g" scale={1.1}>
				<Chewbert frame={f + 36} face="smug" chewing headTurn={0.08 * Math.sin(f * 0.15)} hd />
			</group>,
			<spotLight key="spot" position={[1.2, 2.2, 3]} angle={0.5} penumbra={0.7} intensity={7} distance={10} decay={1.4} color="#FFC890" />,
			<Text key="deal" p={[0.62, 0.55, 0.45]} r={[0, -0.25, 0]} w={0.42} h={0.55} text="DEAL. SIGN HERE" bg="#F4F1EA" fg="#111111" />,
		);
	} else if (shot === 'hoof') {
		street2010();
		// the goat works the line with his hoof; you watch in the cast
		camera = mixCam(cam([0.6, 1.55, 3.6], [0.2, 1.0, -0.6], 50), cam([0.6, 1.5, 3.2], [0.2, 1.0, -0.6], 48), sm(u));
		const slap = slapK(f, p.c.hoof + 6, 9);
		kids.push(
			<Goat key="g" f={f} p={[0.1, 0, 0.9]} s={1.0} ry={-0.5} face="smug" />,
			<Hoof key="hoof" p={[0.42, 1.05 + 0.55 * slap, 0.65]} r={[0, -1.2, 1.2]} card={false} />,
			<Hero key="hero" p={[-1.1, 0, -0.9]} facing={0.5} pose={fivePose(POSES.stand, 0.6)} expression="happy" cast />,
		);
		LINE.slice(0, 4).forEach((i) => kids.push(<Actor key={`l${i}`} {...person(`hf57-${i}`)} m={{position: [0.55 + i * 0.5, 0, -0.75 - i * 0.25], facing: -0.5, pose: fivePose(POSES.stand, 1)}} expression="happy" />));
		for (const at of [p.c.hoof + 8, p.c.hoof + 17, p.c.hoof + 26, p.one, p.one + 8]) kids.push(<CoinBurst key={'h' + at} f={f} at={at} src={[0.4, 1.7, -0.4]} n={10} seed={at} />);
		kids.push(
			<group key="pile" position={[-0.25, 0, -0.9]}>
				<CoinPile level={1} radius={0.5 + 0.6 * sm((f - p.one) / 16)} height={0.3 + 0.5 * sm((f - p.one) / 16)} count={320} coinRadius={0.06} seed={59} />
			</group>,
		);
	} else if (shot === 'rule') {
		set = 'rule';
		camera = mixCam(cam([0, 1.3, 3.1], [0, 1.3, 0], 44), cam([0, 1.3, 2.8], [0, 1.3, 0], 42), sm(u));
		stage = {sky: '#141018', dim: 0.5, hemi: ['#FFE6C8', '#1A1008', 0.75]};
		kids.push(<Rule key="r" f={f} p={p} />, <pointLight key="l" position={[0.5, 2.0, 1.4]} intensity={2.5} distance={5} decay={1.3} color="#FFF1D6" />);
	} else {
		// reveal: Chewbert on the coins, shades on, the board beside him
		camera = mixCam(cam([0.55, 1.4, -1.45], [0.0, 1.05, -4.6], 48), cam([0.5, 1.37, -1.75], [0.0, 1.05, -4.6], 45), sm((f - p.c.reveal) / 36));
		kids.push(
			<group key="car" position={[-1.5, 0.14, -6.8]} rotation={[0, 0.35, 0]}>
				<SportsCar scale={0.6} />
			</group>,
			<group key="pile" position={[0.4, 0.0, -4.3]}>
				<CoinPile level={1} radius={0.7} height={0.42} count={360} coinRadius={0.06} seed={11} />
			</group>,
			<Goat key="g" f={f} p={[0.4, 0.4, -4.3]} s={1.0} ry={0.2} face="smug" shades />,
			<group key="board" position={[-0.55, 0.14, -5.6]} scale={0.5} rotation={[0, 0.2, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 6) / 8)} />
			</group>,
			<CoinBurst key="rv" f={f} at={p.goat} src={[0.4, 0.8, -4.3]} n={12} seed={5} />,
		);
	}

	camera = handheld(camera, f, 0.25, 57);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={300} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.12, vignette: 0.35, grade: 0.5}} avoid={false}>
			{set === 'street' && <RoomSet kind="street" mood="day" frame={f} clear />}
			{set === 'deal' && (
				<group>
					<B p={[0, 0.01, -2]} s={[7, 0.04, 7]} c="#1A1210" />
					<B p={[0, 1.6, -5.5]} s={[7, 3.2, 0.2]} c="#24163A" />
				</group>
			)}
			{set === 'rule' && <B p={[0, 1.4, -1.2]} s={[6, 4, 0.1]} c="#2A2030" />}
			{kids}
		</Stage3D>
	);
};
