/**
 * FICTIONAL 3D comedy: Money Mistakes #56 "You Get $10,000 Every Time Someone Says Bro." Hand-built close-ups.
 * Classroom, BRO = $10,000 on the wall, your friend says "bro", cash on your desk (Chewbert hides at the back desk) ->
 * the whole class chanting, $1M -> the principal: NO BRO -> Chewbert's deal -> a stadium chanting BRO, $500M ->
 * the contract: EVERY BRO, YOU PAY GOAT -> Chewbert on the cash with the board YOU 0 | GOAT 56 -> back in class, a hoof
 * slides you a new contract -> (loop) "It says" -> "you get ten thousand dollars every time someone says bro."
 * Keyed to samples/bro/timeline.json.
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
import {FlutterBills} from '../kit/Moves3D';
import {POLISH} from '../kit/Style3D';
import {Scoreboard3D} from '../kit/Scoreboard3D';
import {CashPile} from '../kit/Money3D';
import {SportsCar} from '../kit/Comedy3D';
import {Stadium, STADIUM_HERO} from '../kit/Venues3D';
import {Classroom, GoatShades, Hoof, SchoolDesk} from '../kit/Doze3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'school', 'ban', 'deal', 'stadium', 'read', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const PRE = 6;
export const GOAT_N = 56;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return {
		last,
		c,
		dollars: cueOf(tl, 'hook', 'dollars'),
		bro: cueOf(tl, 'hook', 'bro'),
		one: cueOf(tl, 'school', 'one'),
		bans: cueOf(tl, 'ban', 'bans'),
		chanting: cueOf(tl, 'stadium', 'chanting'),
		five: cueOf(tl, 'stadium', 'five'),
		pay: cueOf(tl, 'read', 'pay'),
		goat: cueOf(tl, 'reveal', 'goat'),
		slides: cueOf(tl, 'loop', 'slides'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};
type P = ReturnType<typeof phases>;
const shotAt = (p: P, f: number): Shot => SHOTS.reduce<Shot>((acc, s) => (f >= p.c[s] ? s : acc), 'hook');

const cam = (p: Vec3, t: Vec3, fov = 40): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));
/** mouth open for a quick "bro" */
const says = (f: number, at: number, len = 8) => (f >= at && f < at + len ? Math.sin(((f - at) / len) * Math.PI) : 0);

const Text: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3; lit?: boolean}> = ({p, w, h, text, bg, fg = '#FFFFFF', r, lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} res={140} />
);

const Goat: React.FC<{f: number; p: Vec3; s?: number; ry?: number; face?: GoatFace; shades?: boolean}> = ({f, p, s = 1, ry = 0, face = 'smug', shades}) => (
	<group position={p} scale={s} rotation={[0, ry, 0]}>
		<Chewbert frame={f + 36} face={face} chewing={face === 'chew'} hd />
		{shades ? <GoatShades /> : null}
	</group>
);

const Hero: React.FC<{p: Vec3; facing?: number; pose?: Pose; expression?: Expression}> = ({p, facing = 0, pose = POSES.stand, expression = 'happy'}) => (
	<Actor {...HERO} m={{position: p, facing, pose}} expression={expression} kit={{face: true, paint: true, detail: true}} />
);

/** the teacher's desk at the front of the class, with your cash on it */
const FrontDesk: React.FC<{cash?: number}> = ({cash = 1}) => (
	<group position={[-0.2, 0, 0.15]}>
		<B p={[0, 0.74, 0]} s={[1.3, 0.06, 0.62]} c="#8B5A35" />
		<B p={[0, 0.38, -0.27]} s={[1.24, 0.7, 0.04]} c="#7A4C2C" />
		{[-0.6, 0.6].map((x) => <B key={x} p={[x, 0.37, 0]} s={[0.06, 0.72, 0.58]} c="#7A4C2C" />)}
		{cash > 0 ? (
			<group position={[0, 0.77, 0.02]}>
				<CashPile level={cash} width={0.9} depth={0.45} height={0.32} seed={56} />
			</group>
		) : null}
	</group>
);

/** the big wall sign behind you: the rule, then the ban */
const WallSign: React.FC<{banned: boolean}> = ({banned}) => (
	<group>
		<B p={[0.5, 2.6, -4.79]} s={[2.3, 1.05, 0.04]} c="#111111" />
		{banned ? (
			<Text p={[0.5, 2.6, -4.76]} w={2.2} h={0.95} text="NO BRO" bg="#C1121F" lit />
		) : (
			<>
				<Text p={[0.5, 2.88, -4.76]} w={2.2} h={0.36} text="EVERY BRO" bg="#0E3B2A" fg="#FFFFFF" lit />
				<Text p={[0.5, 2.45, -4.76]} w={2.2} h={0.5} text="$10,000" bg="#0E3B2A" fg="#3DDC84" lit />
			</>
		)}
	</group>
);

/** the contract, close up */
const Contract: React.FC<{f: number; p: P}> = ({f, p}) => {
	const flip = f >= p.pay - 2;
	return (
		<group position={[0, 1.75, 0]} rotation={[0, 0, -0.04]}>
			<B p={[0, 0, -0.02]} s={[1.0, 1.3, 0.02]} c="#F4F1EA" />
			<Text p={[0, 0.48, 0]} w={0.9} h={0.18} text="GOAT DEAL" bg="#F4F1EA" fg="#111111" />
			<Text p={[0, 0.2, 0]} w={0.9} h={0.16} text="EVERY BRO:" bg="#F4F1EA" fg="#333333" />
			<Text p={[0, -0.04, 0]} w={0.94} h={0.15} text={flip ? 'YOU PAY GOAT' : 'GOAT PAYS YOU'} bg={flip ? '#FFE3E3' : '#F4F1EA'} fg={flip ? '#C1121F' : '#1B7A3E'} />
			<Text p={[0, -0.28, 0]} w={0.9} h={0.18} text="$10,000" bg="#F4F1EA" fg="#111111" />
			<Text p={[0.18, -0.52, 0]} w={0.5} h={0.12} text="X  CHEWBERT" bg="#F4F1EA" fg="#555555" />
		</group>
	);
};

const KIDS: Array<[number, number]> = [[-1.5, -1.6], [-0.5, -1.7], [0.5, -1.6], [1.5, -1.7], [-1.0, -2.9], [0.0, -3.0], [1.0, -2.9]];

export const Bro3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const p = phases(tl);
	const f = p.mapFrame(raw);
	const shot: Shot = f < 0 ? 'hook' : shotAt(p, f);
	const local = Math.max(0, f - (f < 0 ? 0 : p.c[shot]));
	const nxt = SHOTS[SHOTS.indexOf(shot) + 1];
	const len = Math.max(1, (nxt ? p.c[nxt] : p.last) - p.c[shot]);
	const u = local / len;

	let camera: Cam;
	let set: 'class' | 'deal' | 'stadium' | 'contract' | 'street' = 'class';
	let stage: {sky: string; dim: number; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]; fogNear?: number; fogFar?: number} = {
		sky: '#BFE3F2',
		dim: 0.9,
		sun: {color: '#FFF4DE', position: [6, 8, 4], intensity: 1.7},
		hemi: ['#E0F0FF', '#8A6A4A', 0.95],
	};
	const kids: React.ReactNode[] = [];
	const burst = (center: Vec3, at: number, key: string, n = 12, spread = 1.0) =>
		f >= at && kids.push(<FlutterBills key={key} center={[center[0], 0, center[2]]} frame={f} at={at} n={n} height={2.4} spread={spread} seed={'br' + key} />);

	const HERO_P: Vec3 = [-0.2, 0, -0.45];
	const FRIEND_P: Vec3 = [0.75, 0, -0.75];
	// frame 0 and the last frame: your face, the cash, the wall sign, the friend mid-"bro"
	const hookCam = (ff: number) => mixCam(cam([0.05, 1.5, 2.35], [0.0, 1.45, -0.8], 46), cam([0.05, 1.48, 2.0], [0.0, 1.45, -0.8], 44), sm((ff + PRE) / 80));

	if (shot === 'hook' || shot === 'loop' || shot === 'school' || shot === 'ban') {
		set = 'class';
		const banned = shot === 'ban' && f >= p.bans;
		kids.push(<WallSign key="ws" banned={banned} />);
		// Chewbert hides at the back desk the whole time (easter egg for the rewatch)
		kids.push(<SchoolDesk key="gd" p={[2.55, 0, -3.7]} />, <Goat key="hide" f={f} p={[2.55, 0.47, -3.62]} s={0.6} ry={-0.35} face="smug" />);
		if (shot === 'hook' || shot === 'loop') {
			const endLoop = shot === 'loop' ? sm((f - (p.last - PRE - 16)) / 14) : 0;
			if (shot === 'hook' || f < 0) camera = hookCam(f);
			else camera = mixCam(cam([0.5, 1.4, 1.7], [-0.15, 1.05, 0.0], 44), hookCam(-PRE), endLoop);
			// the friend says "bro" on the word; in the loop he says it again right before the seam
			const talk = says(f, p.bro - 2) + (shot === 'loop' || f < 0 ? 0 : 0);
			const cashIn = shot === 'hook' ? 1 : 1;
			kids.push(
				<FrontDesk key="desk" cash={cashIn} />,
				<Hero key="hero" p={HERO_P} pose={mixPose(POSES.holdMoney, POSES.cheer, shot === 'hook' ? sm((f - p.bro) / 5) * (1 - sm((f - p.bro - 14) / 8)) : 0)} expression="happy" />,
				<Actor key="fr" {...person('bro56-friend')} m={{position: FRIEND_P, facing: -0.55, pose: POSES.point}} expression="happy" talk={talk} />,
			);
			if (shot === 'hook') {
				for (const at of [-12, p.bro]) kids.push(<FlutterBills key={'h' + at} center={[-0.2, 0, 0.1]} frame={f} at={at} n={8} height={1.7} spread={0.6} seed={'brh' + at} />);
			}
			if (shot === 'loop' && f >= 0) {
				// a hoof slides the new contract across the desk to you
				const slide = sm((f - p.slides + 2) / 10) * (1 - sm((f - (p.last - PRE - 12)) / 8));
				kids.push(
					<Hoof key="hoof" p={[0.75 - 0.55 * slide, 0.86, 0.35]} r={[0.2, -1.3, 0]} card={false} />,
					<group key="ctr" position={[0.75 - 0.6 * slide, 0.78, 0.35]} rotation={[-Math.PI / 2, 0, 0.3]}>
						<B p={[0, 0, 0]} s={[0.34, 0.44, 0.008]} c="#F4F1EA" />
					</group>,
				);
			}
		} else if (shot === 'school') {
			// the whole class says it, over and over; cash everywhere
			camera = mixCam(cam([0.0, 1.75, 2.9], [0.0, 1.25, -1.8], 50), cam([0.0, 1.7, 2.45], [0.0, 1.25, -1.8], 47), sm(u));
			kids.push(<FrontDesk key="desk" cash={1} />, <Hero key="hero" p={HERO_P} pose={POSES.cheer} expression="happy" />);
			KIDS.forEach(([x, z], i) => {
				const ph = Math.floor((f + i * 3) / 7) % 2;
				kids.push(<Actor key={`k${i}`} {...person(`bro56-${i}`)} m={{position: [x, 0, z], facing: 0, pose: ph ? POSES.cheer : POSES.point}} expression="happy" talk={ph ? 0.8 : 0.1} />);
			});
			for (const at of [p.c.school + 4, p.c.school + 16, p.c.school + 28, p.one]) burst([((at % 5) - 2) * 0.6, 0, -1.2], at, 's' + at, 12, 1.4);
		} else {
			// the principal walks in: NO BRO
			camera = mixCam(cam([0.6, 1.55, 2.4], [0.1, 1.5, -1.5], 46), cam([0.55, 1.52, 2.1], [0.1, 1.5, -1.5], 44), sm(u));
			const walk = sm((f - p.c.ban) / 12);
			kids.push(
				<FrontDesk key="desk" cash={1} />,
				<Hero key="hero" p={HERO_P} pose={f >= p.bans ? POSES.shocked : POSES.cheer} expression={f >= p.bans ? 'shocked' : 'happy'} />,
				<Actor key="pr" outfit="investor" skin="#C68B59" top="#2B2D42" legs="#2B2D42" hair="bald" facial="mustache" m={{position: [1.6 - 0.6 * walk, 0, -0.9], facing: -0.7, pose: f >= p.bans ? POSES.point : POSES.stand}} expression="angry" talk={says(f, p.bans - 2, 10)} />,
			);
			KIDS.slice(0, 4).forEach(([x, z], i) => kids.push(<Actor key={`k${i}`} {...person(`bro56-${i}`)} m={{position: [x, 0, z], facing: 0, pose: f >= p.bans ? POSES.shocked : POSES.cheer}} expression={f >= p.bans ? 'shocked' : 'happy'} />));
		}
		camera = camera!;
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
	} else if (shot === 'stadium') {
		set = 'stadium';
		const h = STADIUM_HERO;
		const wide = f < p.five - 3;
		// over your shoulder at 50,000 people chanting BRO, then round to your face as the money lands
		camera = wide
			? mixCam(cam([h[0] - 0.9, 2.7, h[2] + 3.8], [h[0] + 0.3, 2.4, -14], 55), cam([h[0] - 0.8, 2.6, h[2] + 3.3], [h[0] + 0.3, 2.4, -14], 52), sm((f - p.c.stadium) / Math.max(1, p.five - 3 - p.c.stadium)))
			: mixCam(cam([h[0] - 0.5, 2.0, h[2] - 3.2], [h[0] + 0.35, 1.45, h[2]], 46), cam([h[0] - 0.45, 1.98, h[2] - 2.8], [h[0] + 0.35, 1.45, h[2]], 44), sm((f - p.five + 3) / 30));
		stage = {sky: '#0B1230', dim: 0.65, sun: {color: '#E8F0FF', position: [0, 40, 30], intensity: 2.3}, hemi: ['#6A80C8', '#2A4A2A', 0.85], fogNear: 140, fogFar: 700};
		kids.push(
			<Stadium key="st" frame={f} crowd="chant" crowdAt={p.chanting - 4} focus={h} board="BRO" />,
			<B key="pod" p={[h[0], 0.1, h[2]]} s={[1.6, 0.2, 0.9]} c="#3A2A6A" />,
			<Hero key="hero" p={[h[0], 0.2, h[2]]} facing={Math.PI} pose={POSES.cheer} expression="happy" />,
			<Goat key="g" f={f} p={[h[0] + 0.75, 0.2, h[2] + 0.05]} s={0.85} ry={Math.PI + 0.35} face="smug" />,
		);
		if (!wide) burst([h[0], 0, h[2]], p.five, 'st', 16, 1.2);
	} else if (shot === 'read') {
		set = 'contract';
		// the small print, then your face
		camera = mixCam(cam([0, 1.3, 3.1], [0, 1.3, 0], 44), cam([0, 1.3, 2.8], [0, 1.3, 0], 42), sm(u));
		stage = {sky: '#141018', dim: 0.5, hemi: ['#FFE6C8', '#1A1008', 0.75]};
		kids.push(<Contract key="c" f={f} p={p} />, <pointLight key="l" position={[0.5, 2.0, 1.4]} intensity={2.5} distance={5} decay={1.3} color="#FFF1D6" />);
	} else {
		// reveal: Chewbert on your cash, shades on, the board beside him
		set = 'street';
		camera = mixCam(cam([0.55, 1.4, -1.45], [0.0, 1.05, -4.6], 48), cam([0.5, 1.37, -1.75], [0.0, 1.05, -4.6], 45), sm((f - p.c.reveal) / 36));
		stage = {sky: '#9ED3F0', dim: 0.9, sun: {color: '#FFF1D6', position: [5, 9, 7], intensity: 2.2}, hemi: ['#CDE8FF', '#7A7A6A', 0.9]};
		kids.push(
			<group key="car" position={[-1.5, 0.14, -6.8]} rotation={[0, 0.35, 0]}>
				<SportsCar scale={0.6} />
			</group>,
			<group key="pile" position={[0.4, 0.14, -4.3]}>
				<CashPile level={1} width={1.1} depth={0.8} height={0.3} seed={11} />
			</group>,
			<Goat key="g" f={f} p={[0.4, 0.42, -4.3]} s={1.0} ry={0.2} face="smug" shades />,
			<group key="board" position={[-0.55, 0.14, -5.6]} scale={0.5} rotation={[0, 0.2, 0]}>
				<Scoreboard3D goat={GOAT_N} lit={clamp01((f - p.goat + 6) / 8)} />
			</group>,
		);
		burst([0.4, 0, -4.3], p.goat, 'rv', 10, 0.9);
	}

	camera = handheld(camera, f, 0.25, 56);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} lowPoly look="day" floor={0} far={700} envIntensity={0.35} {...stage} polish={{...POLISH, bloom: 0.12, vignette: 0.35, grade: 0.5}} avoid={false}>
			{set === 'class' && <Classroom board="BRO" />}
			{set === 'street' && <RoomSet kind="street" mood="day" frame={f} clear />}
			{set === 'deal' && (
				<group>
					<B p={[0, 0.01, -2]} s={[7, 0.04, 7]} c="#1A1210" />
					<B p={[0, 1.6, -5.5]} s={[7, 3.2, 0.2]} c="#24163A" />
				</group>
			)}
			{set === 'contract' && <B p={[0, 1.4, -1.2]} s={[6, 4, 0.1]} c="#2A2030" />}
			{kids}
		</Stage3D>
	);
};
