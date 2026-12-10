/**
 * FICTIONAL 3D comedy: "The 1-Second Auction." Made-up characters and rules only.
 * Escalating risk-reward game show: $10K (shoe) -> $1M (anvil over phone) -> $100M (blink penalty) -> $1B (label swap).
 * Chewbert swaps the green CLAIM and red TRAP plates during the Tier 3/4 eye close-up (replay trigger).
 * Last frame matches frame 0 via PRE = 6 mapFrame. Keyed to samples/auction/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose} from '../kit/Characters3D';
import {B} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {CashPile, GoldBarStack} from '../kit/Money3D';
import {Phone} from '../kit/Comedy3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, type Motion} from '../kit/Motion3D';
import {Debris, MoneyBurst} from '../kit/Physics3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};

export const SHOTS = ['hook', 'tier1', 'tier2', 'tier3', 'slam', 'reveal', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};

export const shotAt = (cues: Record<Shot, number>, frame: number): Shot =>
	SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');

export const PRE = 6;

/** Shared timing anchors for Auction3D and Auction.tsx HUD overlays. */
export const phases = (tl: Timeline) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const last = tl.end - 1;
	const tier3Start = cueOf(tl, 'tier3');
	const slamStart = cueOf(tl, 'slam');
	// Hidden label-swap occurs 22 frames before slamStart while camera is tight on the hero's eyes
	const swapStart = Math.max(tier3Start + 10, slamStart - 22);
	return {
		at,
		last,
		tier1Start: cueOf(tl, 'tier1'),
		tier2Start: cueOf(tl, 'tier2'),
		tier3Start,
		swapStart,
		slamStart,
		buttonHit: at('slam', 'slam'),
		revealStart: cueOf(tl, 'reveal'),
		loopReset: at('loop', 'unless'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

/** Brief cameras sat too close for 9:16; push every shot back along its view line. */
const PULL = 2.6;
/** v2 repost: every shot orbits ~9 degrees around its subject for a fresh angle. */
const YAW = 0.16;
const cam = (p: Vec3, t: Vec3, fov = 44): Cam => {
	const dx = (p[0] - t[0]) * PULL, dz = (p[2] - t[2]) * PULL;
	const c = Math.cos(YAW), s = Math.sin(YAW);
	return {p: [t[0] + dx * c + dz * s, t[1] + (p[1] - t[1]) * PULL, t[2] - dx * s + dz * c], t, fov};
};
const sm = (x: number) => ease.inOut(clamp01(x));

/** Low-poly sneaker prop for the Tier 1 catch. */
const SneakerProp: React.FC = () => (
	<group>
		<B p={[0, 0.025, 0.02]} s={[0.11, 0.05, 0.24]} c="#FFFFFF" />
		<B p={[0, 0.065, -0.01]} s={[0.1, 0.07, 0.16]} c="#E63946" />
		<B p={[0, 0.075, 0.05]} s={[0.095, 0.04, 0.08]} c="#F1FAEE" />
	</group>
);

/** Low-poly iron anvil suspended over the hero's phone in Tier 2+. */
const AnvilProp: React.FC<{y: number}> = ({y}) => (
	<group position={[-0.74, y, 0.62]}>
		{/* Rope up to ceiling */}
		<B p={[0, 0.75, 0]} s={[0.02, 1.5, 0.02]} c="#C2A378" />
		{/* Anvil body */}
		<B p={[0, 0, 0]} s={[0.34, 0.14, 0.18]} c="#2B2D42" />
		<B p={[0, -0.1, 0]} s={[0.22, 0.08, 0.14]} c="#1D1E2C" />
		<B p={[0.22, 0.02, 0]} s={[0.14, 0.08, 0.1]} c="#2B2D42" />
	</group>
);

export const Auction3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const rawFrame = useCurrentFrame();
	const P = phases(tl);
	const fr = P.mapFrame(rawFrame);
	const cues = shotCues(tl);
	const shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const local = Math.max(0, fr - cues[shot]);

	// Swap animation progress (0 = normal, 1 = labels swapped)
	const swapT = fr >= P.swapStart && fr < P.loopReset ? ease.inOut(clamp01((fr - P.swapStart) / 14)) : 0;

	// Button depression progress when slammed
	const pressed = fr >= P.buttonHit && fr < P.loopReset;
	const pressDepth = pressed ? 0.045 : 0.015 * Math.sin(fr * 0.35);

	// Hero pose & expression
	let heroExpression: 'neutral' | 'happy' | 'worried' | 'shocked' | 'angry' | 'smug' = 'worried';
	let heroPose = POSES.holdMoney;
	if (shot === 'hook') {
		heroExpression = 'worried';
		heroPose = mixPose(POSES.point, POSES.holdMoney, 0.5);
	} else if (shot === 'tier1') {
		heroExpression = 'smug';
		heroPose = POSES.holdMoney;
	} else if (shot === 'tier2') {
		heroExpression = 'shocked';
		heroPose = POSES.shocked;
	} else if (shot === 'tier3') {
		heroExpression = 'worried';
		heroPose = POSES.panic;
	} else if (shot === 'slam') {
		heroExpression = pressed ? 'happy' : 'shocked';
		heroPose = pressed ? POSES.point : POSES.panic;
	} else if (shot === 'reveal') {
		heroExpression = 'angry';
		heroPose = POSES.shocked;
	} else if (shot === 'loop') {
		heroExpression = 'worried';
		heroPose = mixPose(POSES.point, POSES.holdMoney, 0.5);
	}

	const heroMotion: Motion = {
		position: [-0.48, 0, 0.25],
		facing: 0.22,
		pose: heroPose,
		squash: pressed ? -0.1 * Math.max(0, 1 - (fr - P.buttonHit) / 8) : 0,
	};

	// Camera choreography: every cut keeps subjects framed in the y = 340..1050px safe zone
	let camera: Cam = cam([-0.08, 1.32, 2.25], [-0.08, 1.02, 0.45], 42);
	if (shot === 'hook') {
		// Tight macro-style opener on button console + hovering hand + Chewbert
		const t = sm(local / 40);
		camera = mixCam(cam([-0.06, 1.2, 2.0], [-0.06, 0.94, 0.52], 34), cam([-0.04, 1.28, 1.85], [-0.04, 0.98, 0.48], 38), t);
	} else if (shot === 'tier1') {
		camera = cam([0.05, 1.36, 2.55], [0.02, 1.05, 0.35], 44);
		camera = snapZoom(camera, fr, cues.tier1, 0.88, 5);
	} else if (shot === 'tier2') {
		camera = mixCam(cam([-0.15, 1.48, 2.65], [-0.15, 1.18, 0.4], 46), cam([-0.22, 1.38, 2.35], [-0.25, 1.08, 0.45], 42), sm(local / 60));
		camera = impact(camera, fr, cues.tier2, 1.1, 10);
	} else if (shot === 'tier3') {
		// Tight push onto hero's straining eyes while Chewbert swaps the labels in lower foreground
		camera = mixCam(cam([-0.25, 1.44, 2.15], [-0.25, 1.22, 0.38], 38), cam([-0.32, 1.48, 1.78], [-0.35, 1.32, 0.32], 32), sm(local / 75));
	} else if (shot === 'slam') {
		camera = cam([-0.1, 1.3, 1.75], [-0.12, 0.96, 0.5], 36);
		camera = snapZoom(camera, fr, P.buttonHit, 0.76, 4);
		camera = impact(camera, fr, P.buttonHit, 1.8, 14);
	} else if (shot === 'reveal') {
		// Whip down onto swapped plates + crowned Chewbert
		camera = mixCam(cam([0.02, 1.26, 1.68], [0.02, 0.94, 0.52], 34), cam([0.12, 1.34, 1.95], [0.08, 1.02, 0.45], 38), sm(local / 50));
	} else if (shot === 'loop') {
		const t = sm(local / Math.max(1, P.last - cues.loop));
		camera = mixCam(cam([0.08, 1.32, 1.95], [0.02, 1.0, 0.48], 38), cam([-0.06, 1.2, 2.0], [-0.06, 0.94, 0.52], 34), t);
	}
	camera = handheld(camera, fr, 0.4, 45);

	// Anvil drops onto phone right at buttonHit
	const anvilY = pressed ? 0.96 : 2.15 + 0.03 * Math.sin(fr * 0.25);

	// Plate horizontal positions swap smoothly during swapT
	const leftPlateX = -0.22 + swapT * 0.34;
	const rightPlateX = 0.12 - swapT * 0.34;

	return (
		<Stage3D
			width={width}
			height={height}
			camera={toStage(camera)}
			look="studio"
			lowPoly
			dim={0.95}
			envIntensity={1.2}
			floor={20}
			fogNear={12}
			fogFar={45}
			far={80}
			avoid={false}
			alarm={pressed ? Math.max(0, 1 - (fr - P.buttonHit) / 28) : shot === 'tier3' ? 0.35 : 0}
		>
			{/* Dark game-show studio backdrop wall & rim frame */}
			<B p={[0, 1.6, -1.6]} s={[6.5, 4.2, 0.2]} c="#151924" />
			<B p={[0, 2.35, -1.48]} s={[4.4, 0.08, 0.08]} c={pressed ? '#FF3B3B' : '#FFD400'} />

			{/* Heavy industrial game console table */}
			<B p={[-0.05, 0.42, 0.52]} s={[1.55, 0.84, 0.72]} c="#232938" />
			<B p={[-0.05, 0.85, 0.52]} s={[1.62, 0.05, 0.78]} c="#3A4256" />

			{/* Hero ("You") standing behind left side of console */}
			<Actor {...HERO} m={heroMotion} expression={heroExpression} blink={shot === 'tier3' && Math.sin(fr * 2.4) > 0.95} />

			{/* Crate podium + Chewbert on right side of console */}
			<group position={[0.56, 0, 0.35]}>
				<B p={[0, 0.26, 0]} s={[0.66, 0.52, 0.66]} c="#5C4033" />
				<group position={[0, 0.52, 0]} rotation={[0, -0.42, 0]} scale={0.95}>
					<Chewbert
						frame={fr}
						face={shot === 'reveal' || pressed ? 'smug' : 'chew'}
						chewing={shot === 'tier1' || shot === 'hook'}
						headTurn={shot === 'tier3' ? -0.35 : -0.15}
						mouth={shot === 'tier1' ? <SneakerProp /> : undefined}
					/>
					{/* Tiny gold crown on Chewbert when he wins */}
					{(shot === 'reveal' || pressed) && (
						<group position={[0, 1.02, 0.38]}>
							<B p={[0, 0, 0]} s={[0.16, 0.08, 0.16]} c="#FFD400" />
							<B p={[-0.06, 0.06, 0.06]} s={[0.03, 0.05, 0.03]} c="#FFD400" />
							<B p={[0.06, 0.06, 0.06]} s={[0.03, 0.05, 0.03]} c="#FFD400" />
							<B p={[0, 0.06, -0.06]} s={[0.03, 0.05, 0.03]} c="#FFD400" />
						</group>
					)}
				</group>
			</group>

			{/* GREEN ARCADE BUTTON (left station) */}
			<group position={[-0.22, 0.88, 0.52]}>
				<B p={[0, 0.02, 0]} s={[0.26, 0.04, 0.26]} c="#11151C" />
				<mesh position={[0, 0.065 - pressDepth, 0]}>
					<cylinderGeometry args={[0.095, 0.105, 0.06, 12]} />
					<meshStandardMaterial
						color={pressed ? '#FF3B3B' : '#3DDC84'}
						emissive={pressed ? '#FF1E1E' : '#19A858'}
						emissiveIntensity={0.45}
						roughness={0.25}
					/>
				</mesh>
			</group>

			{/* RED TRAP LEVER (right station) */}
			<group position={[0.12, 0.88, 0.52]}>
				<B p={[0, 0.02, 0]} s={[0.24, 0.04, 0.24]} c="#11151C" />
				<group position={[0, 0.04, 0]} rotation={[pressed ? 0.55 : -0.35, 0, 0]}>
					<B p={[0, 0.09, 0]} s={[0.024, 0.18, 0.024]} c="#D9E2EC" />
					<mesh position={[0, 0.19, 0]}>
						<sphereGeometry args={[0.042, 10, 10]} />
						<meshStandardMaterial color="#FF3B3B" emissive="#B81414" emissiveIntensity={0.4} />
					</mesh>
				</group>
			</group>

			{/* SWAPPABLE FRONT LABEL PLATES (the replay clue) */}
			{/* Plate A: starts under left button, slides right during swapT */}
			<group position={[leftPlateX, 0.81, 0.92]}>
				<Sign
					p={[0, 0, 0]}
					w={0.31}
					h={0.11}
					text={pressed ? 'PAID GOAT' : 'CLAIM $$$'}
					lit
					opts={{fg: '#111111', bg: '#3DDC84', face: 'sans', weight: 900}}
					res={120}
				/>
			</group>
			{/* Plate B: starts under right lever, slides left under the green button during swapT */}
			<group position={[rightPlateX, 0.81, 0.93]}>
				<Sign
					p={[0, 0, 0]}
					w={0.31}
					h={0.11}
					text={pressed ? 'OWE -$1B' : 'TRAP 2X'}
					lit
					opts={{fg: '#FFFFFF', bg: '#FF3B3B', face: 'sans', weight: 900}}
					res={120}
				/>
			</group>

			{/* TIER 2+ PROP: smartphone + suspended anvil */}
			{fr >= cues.tier2 && (
				<group>
					<group position={[-0.74, 0.89, 0.62]} rotation={[-Math.PI / 2, 0, 0.2]} scale={0.9}>
						<Phone />
					</group>
					<AnvilProp y={anvilY} />
				</group>
			)}

			{/* Growing cash & gold reward stack on back-left table */}
			<group position={[-0.55, 0.88, 0.28]}>
				<CashPile
					level={pressed ? 0 : fr >= cues.tier3 ? 0.95 : fr >= cues.tier2 ? 0.6 : 0.35}
					width={0.45}
					depth={0.35}
					height={0.38}
					showEmpty={pressed}
					seed="auction-pile"
				/>
				{fr >= cues.tier3 && !pressed && <group position={[0.05, 0.36, 0]}><group scale={0.25}><GoldBarStack base={3} level={1} /></group></group>}
			</group>

			{/* Cash burst on slam */}
			<MoneyBurst center={[-0.15, 1.15, 0.45]} frame={fr} at={P.buttonHit} bills={32} coins={16} power={1.1} seed="auc1" />

			{/* Anvil impact sparks */}
			{pressed && (
				<Debris
					center={[-0.74, 0.92, 0.62]}
					n={18}
					frame={fr}
					at={P.buttonHit}
					opts={{gravity: 0.4, drag: 1.2, speed: 1.8}}
					piece={(i) => (
						<mesh>
							<boxGeometry args={[0.035, 0.035, 0.035]} />
							<meshStandardMaterial color={i % 2 === 0 ? '#FFD400' : '#FF3B3B'} />
						</mesh>
					)}
				/>
			)}
		</Stage3D>
	);
};
