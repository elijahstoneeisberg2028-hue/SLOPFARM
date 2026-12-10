/**
 * FICTIONAL 3D comedy: Money Mistakes "The 2010 Pizza Tip." Made-up characters, no brands.
 * Night street (truck, dumpster, doorstep) + a 2010 kitchen. The star prop is a GLOWING gold Bitcoin drive:
 * emissive body, additive halo, its own point light and orbiting sparkles, so it pops through bloom on frame 0.
 * Hook: extreme close-up of the drive in Chewbert's teeth on the garbage-truck roof -> crunch on "eat".
 * Loop: the compactor spits the drive up, it arcs into Chewbert's mouth and the camera lands on the frame-0 close-up.
 * Last PRE frames map to negative frames = the start of the hook. Keyed to samples/pizzabtc/timeline.json.
 */
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose} from '../kit/Characters3D';
import {B, RoomSet, ROOMS, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {PizzaBox} from '../kit/Card3D';
import {Phone} from '../kit/Comedy3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor} from '../kit/Motion3D';
import {Debris} from '../kit/Physics3D';
import {POLISH} from '../kit/Style3D';
import {arc, clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'rewind', 'tip', 'driver', 'goat', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

export const phases = (tl: Timeline) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const last = tl.end - 1;
	return {
		at,
		last,
		crunch: at('hook', 'eat'),
		rewind: cueOf(tl, 'rewind'),
		tip: cueOf(tl, 'tip'),
		slap: at('tip', 'tipped'),
		driver: cueOf(tl, 'driver'),
		toss: at('driver', 'tips'),
		goat: cueOf(tl, 'goat'),
		grab: at('goat', 'grab'),
		snatch: at('goat', 'chewbert'),
		throws: at('goat', 'throws'),
		loop: cueOf(tl, 'loop'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/* ───────────── layout (street set: road z -3.5..3.5, sidewalk z ≈ -5) ───────────── */
const TRUCK: Vec3 = [1.2, 0, -1.9]; // truck centre; cab at -x, hopper at +x
const ROOF_Y = 2.62;
const GOAT_ROOF: Vec3 = [TRUCK[0] + 0.5, ROOF_Y, TRUCK[2]];
const HOPPER: Vec3 = [TRUCK[0] + 2.35, 1.4, TRUCK[2]];
const DUMP: Vec3 = [5.2, 0.14, -4.6];
const DOOR: Vec3 = [-3.2, 0.14, -4.6];
/** Where the drive sits in Chewbert's mouth on the roof (world, approx). */
const GOAT_S = 1.5;
const MOUTH_ROOF: Vec3 = [GOAT_ROOF[0] + GOAT_S * 0.087, ROOF_Y + GOAT_S * 0.77, GOAT_ROOF[2] + GOAT_S * 0.573];

/* ───────────── the glowing Bitcoin drive ───────────── */
const haloMat = new THREE.MeshBasicMaterial({color: '#FFC23A', transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false});
const haloMat2 = new THREE.MeshBasicMaterial({color: '#FFE9A0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false});
const sparkMat = new THREE.MeshBasicMaterial({color: '#FFF3C4'});

/** Gold drive with a lit BTC label, additive halo, point light and orbiting sparkles. `split` 0..1 cracks it in half. */
const BtcDrive: React.FC<{fr: number; glow?: number; split?: number; scale?: number}> = ({fr, glow = 1, split = 0, scale = 1}) => {
	const pulse = 1 + 0.12 * Math.sin(fr * 0.45);
	const half = (side: -1 | 1) => (
		<group position={[side * (0.055 + split * 0.12), split * 0.05, 0]} rotation={[0, 0, side * split * 0.9]}>
			<B p={[0, 0, 0]} s={[0.11, 0.05, 0.12]} m={new THREE.MeshStandardMaterial({color: '#FFC93C', emissive: '#FF9F00', emissiveIntensity: 2.4 * glow, metalness: 0.6, roughness: 0.25})} />
		</group>
	);
	return (
		<group scale={scale}>
			{half(-1)}
			{half(1)}
			{split < 0.2 && <Sign p={[0, 0, 0.062]} w={0.2} h={0.05} text="BTC" lit opts={{fg: '#7A3E00', bg: 'transparent', face: 'sans', weight: 900}} res={120} />}
			{glow > 0.02 && (
				<>
					<mesh material={haloMat} scale={0.15 * pulse * glow}><sphereGeometry args={[1, 18, 12]} /></mesh>
					<mesh material={haloMat2} scale={0.09 * pulse * glow}><sphereGeometry args={[1, 14, 10]} /></mesh>
					{[0, 1, 2, 3, 4, 5].map((i) => {
						const a = fr * 0.22 + (i * Math.PI) / 3;
						const r = 0.2 + 0.05 * Math.sin(fr * 0.3 + i);
						return <mesh key={i} material={sparkMat} position={[Math.cos(a) * r, 0.04 * Math.sin(a * 2), Math.sin(a) * r]} scale={0.012 * glow}><octahedronGeometry args={[1, 0]} /></mesh>;
					})}
				</>
			)}
		</group>
	);
};

/* ───────────── garbage truck ───────────── */
const GarbageTruck: React.FC<{fr: number; blade?: number}> = ({fr, blade = 0}) => (
	<group>
		{/* cab */}
		<B p={[-2.05, 1.15, 0]} s={[1.5, 1.9, 2.2]} c="#F2F0E8" />
		<B p={[-2.78, 1.5, 0]} s={[0.06, 0.75, 1.9]} c="#7FB8D8" />
		<B p={[-2.8, 0.55, 0]} s={[0.08, 0.3, 2.1]} c="#2A2D34" />
		<B p={[-2.79, 0.75, 0.82]} s={[0.04, 0.16, 0.3]} c="#FFF2B0" m={new THREE.MeshStandardMaterial({color: '#FFF2B0', emissive: '#FFE680', emissiveIntensity: 1.5})} />
		<B p={[-2.79, 0.75, -0.82]} s={[0.04, 0.16, 0.3]} m={new THREE.MeshStandardMaterial({color: '#FFF2B0', emissive: '#FFE680', emissiveIntensity: 1.5})} />
		{/* body */}
		<B p={[0.35, 1.5, 0]} s={[3.3, 2.25, 2.3]} c="#2F8F4E" />
		<B p={[0.35, 1.0, 1.16]} s={[3.1, 0.12, 0.02]} c="#F5C518" />
		<B p={[0.35, 1.0, -1.16]} s={[3.1, 0.12, 0.02]} c="#F5C518" />
		{/* roof beacon */}
		<B p={[-2.05, 2.15, 0]} s={[0.3, 0.12, 0.3]} m={new THREE.MeshStandardMaterial({color: '#FF9A1F', emissive: '#FF7A00', emissiveIntensity: Math.sin(fr * 0.5) > 0 ? 2 : 0.3})} />
		{/* rear hopper + compactor blade */}
		<B p={[2.25, 1.0, 0]} s={[0.55, 1.6, 2.2]} c="#24733D" />
		<B p={[2.3, 1.85 - blade * 0.55, 0]} s={[0.5, 0.12, 2.0]} c="#8C949E" />
		<B p={[2.55, 0.75, 0]} s={[0.06, 0.6, 2.0]} c="#1B1F24" />
		{/* wheels */}
		{[-2.0, -0.2, 1.3].map((x) => [-1.05, 1.05].map((z) => (
			<mesh key={`${x}${z}`} position={[x, 0.42, z]} rotation={[Math.PI / 2, 0, 0]}>
				<cylinderGeometry args={[0.42, 0.42, 0.3, 14]} />
				<meshStandardMaterial color="#1D1F24" roughness={0.9} />
			</mesh>
		)))}
	</group>
);

/* ───────────── dumpster ───────────── */
const Dumpster: React.FC<{lid?: number}> = ({lid = 0}) => (
	<group>
		<B p={[0, 0.65, 0]} s={[2.0, 1.2, 1.3]} c="#2D5E8C" />
		<B p={[0, 1.26, 0]} s={[2.04, 0.04, 1.34]} c="#234C73" />
		<group position={[0, 1.27, -0.65]} rotation={[-lid * 1.9, 0, 0]}>
			<B p={[0, 0.02, 0.66]} s={[2.0, 0.05, 1.32]} c="#1E2A36" />
		</group>
		<B p={[0, 0.7, 0.66]} s={[1.2, 0.3, 0.02]} c="#F2F2F2" />
		{[-0.8, 0.8].map((x) => [-0.5, 0.5].map((z) => <B key={`${x}${z}`} p={[x, 0.04, z]} s={[0.14, 0.1, 0.14]} c="#111" />))}
	</group>
);

/** Tiny orange sanitation vest for Chewbert (wraps his body). */
const Vest: React.FC = () => (
	<group position={[0, 0.5, 0.05]}>
		<B p={[0, 0, 0]} s={[0.34, 0.2, 0.46]} c="#FF7A1A" />
		<B p={[0, 0.02, 0]} s={[0.35, 0.04, 0.47]} m={new THREE.MeshStandardMaterial({color: '#E9F0F2', emissive: '#C8D2D6', emissiveIntensity: 0.6})} />
	</group>
);

export const PizzaBtc3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const P = phases(tl);
	const fr = P.mapFrame(raw);
	const cues = shotCues(tl);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const local = fr - cues[shot];
	const kitchen = shot === 'rewind';

	/* ── drive state ── */
	const crunched = shot === 'hook' && fr >= P.crunch;
	const split = crunched ? ease.out(clamp01((fr - P.crunch) / 6)) : 0;

	/* ── truck: parked for hook/loop, drives in during goat ── */
	const truckX = shot === 'goat' ? TRUCK[0] - 14 * (1 - sm((fr - cues.goat) / Math.max(8, P.throws - cues.goat - 6))) : TRUCK[0];
	const blade = shot === 'loop' ? sm((fr - cues.loop) / 6) * (1 - sm((fr - cues.loop - 8) / 6)) : 0;

	/* ── loop: compactor spits the drive up into Chewbert's mouth ── */
	const loopDur = Math.max(1, P.last - PRE - cues.loop);
	const lt = shot === 'loop' ? clamp01((fr - cues.loop - 6) / Math.max(6, loopDur - 10)) : 0;
	const loopDrive = arc([HOPPER[0], HOPPER[1] + 0.3, HOPPER[2]], MOUTH_ROOF, 1.6, ease.inOut(lt));

	/* ── goat shot: grab, snatch, throw ── */
	const throwT = shot === 'goat' ? clamp01((fr - P.throws) / 12) : 0;
	const throwDrive = arc([DUMP[0] - 0.6, 1.9, DUMP[2] + 0.2], [HOPPER[0], HOPPER[1] + 0.2, HOPPER[2]], 1.2, ease.inOut(throwT));

	/* ── driver toss ── */
	const tossT = shot === 'driver' ? clamp01((fr - P.toss) / 14) : 0;
	const tossBox = arc([DOOR[0] + 0.75, 1.15, DOOR[2] + 0.55], [DUMP[0], 1.5, DUMP[2]], 1.3, ease.inOut(tossT));

	/* ── cameras ── */
	const close0 = cam([MOUTH_ROOF[0] + 0.55, MOUTH_ROOF[1] - 1.15, MOUTH_ROOF[2] + 2.5], [MOUTH_ROOF[0], MOUTH_ROOF[1] - 0.22, MOUTH_ROOF[2]], 40);
	const close1 = cam([MOUTH_ROOF[0] + 0.45, MOUTH_ROOF[1] - 0.85, MOUTH_ROOF[2] + 1.9], [MOUTH_ROOF[0], MOUTH_ROOF[1] - 0.22, MOUTH_ROOF[2]], 40);
	const hookWide = cam([TRUCK[0] + 3.6, 2.4, TRUCK[2] + 5.4], [TRUCK[0] + 1.4, 2.4, TRUCK[2] + 0.4], 50);
	let camera: Cam;
	if (shot === 'hook') {
		// frame 0: already pushing in on the glowing drive; after the crunch, snap back to show you + truck
		const pre = mixCam(close0, close1, sm((fr + PRE) / (P.crunch + PRE)));
		camera = fr < P.crunch + 6 ? pre : mixCam(close1, hookWide, ease.out(clamp01((fr - P.crunch - 6) / 10)));
		camera = impact(camera, fr, P.crunch, 1.6, 12);
	} else if (shot === 'rewind') {
		const k = ROOMS.kitchen;
		camera = mixCam(cam([k.spot[0] + 1.3, 1.55, k.spot[2] + 2.3], [k.spot[0] + 0.2, 1.2, k.spot[2]], 46), cam([k.spot[0] + 1.0, 1.5, k.spot[2] + 1.8], [k.spot[0] + 0.2, 1.25, k.spot[2]], 44), sm(local / 70));
		camera = snapZoom(camera, fr, cues.rewind, 0.85, 4);
	} else if (shot === 'tip') {
		camera = mixCam(cam([DOOR[0] + 2.4, 2.4, DOOR[2] + 2.4], [DOOR[0] + 0.65, 1.2, DOOR[2] + 0.4], 48), cam([DOOR[0] + 2.2, 2.3, DOOR[2] + 2.1], [DOOR[0] + 0.65, 1.2, DOOR[2] + 0.4], 46), sm(local / 40));
		camera = impact(camera, fr, P.slap, 0.8, 8);
	} else if (shot === 'driver') {
		const near = cam([DOOR[0] + 0.15, 1.7, DOOR[2] + 1.9], [DOOR[0] + 1.25, 1.55, DOOR[2] + 0.6], 40);
		const wide = cam([DOOR[0] + 4.4, 2.6, DOOR[2] + 8.2], [(DOOR[0] + DUMP[0]) / 2 + 0.5, 1.2, DUMP[2]], 50);
		camera = mixCam(near, wide, sm((fr - P.toss + 4) / 10));
		camera = impact(camera, fr, P.toss + 14, 1.2, 10);
	} else if (shot === 'goat') {
		camera = mixCam(cam([DUMP[0] + 1.6, 2.4, DUMP[2] + 3.4], [DUMP[0] - 0.3, 1.8, DUMP[2]], 46), cam([DUMP[0] + 3.0, 3.0, DUMP[2] + 3.8], [DUMP[0] - 0.9, 1.7, DUMP[2] + 0.8], 52), sm((fr - P.snatch) / 14));
		camera = mixCam(camera, cam([HOPPER[0] + 4.2, 3.2, HOPPER[2] + 5.2], [HOPPER[0] - 0.6, 1.7, HOPPER[2]], 52), sm((fr - P.throws) / 10));
	} else {
		// loop: follow the drive up, land on the frame-0 close-up
		camera = mixCam(hookWide, close0, ease.inOut(clamp01((fr - cues.loop) / loopDur)));
	}
	camera = handheld(camera, fr, shot === 'hook' && fr < P.crunch ? 0.25 : 0.45, 46);

	/* ── characters ── */
	const heroInDump = shot === 'goat';
	const popUp = heroInDump ? ease.back(clamp01((fr - cues.goat) / 8)) : 0;
	const heroPos: Vec3 = kitchen
		? [ROOMS.kitchen.spot[0], 0, ROOMS.kitchen.spot[2]]
		: shot === 'tip' || shot === 'driver'
			? [DOOR[0], DOOR[1], DOOR[2] + 0.2]
			: heroInDump
				? [DUMP[0], DUMP[1] - 1.1 + popUp * 1.2, DUMP[2]]
				: [TRUCK[0] + 2.6, 0, TRUCK[2] + 2.2];
	const heroFacing = kitchen ? 0.25 : shot === 'tip' || shot === 'driver' ? 1.2 : heroInDump ? -0.4 : -0.9;
	const holdsDrive = kitchen || (shot === 'tip' && fr < P.slap) || (heroInDump && fr >= P.grab && fr < P.snatch);
	const heroPose =
		shot === 'hook' || shot === 'loop'
			? POSES.shocked
			: kitchen
				? mixPose(POSES.holdMoney, POSES.worried, 0.4)
				: shot === 'tip'
					? fr < P.slap ? POSES.holdMoney : POSES.give
					: shot === 'driver'
						? POSES.worried
						: fr < P.snatch ? POSES.cheer : POSES.shocked;
	const heroFace = shot === 'goat' && fr >= P.grab && fr < P.snatch ? 'happy' : shot === 'tip' ? 'smug' : shot === 'rewind' ? 'worried' : 'shocked';

	const goatOnRoof = shot === 'hook' || shot === 'loop';
	const goatPos: Vec3 = goatOnRoof ? GOAT_ROOF : [DUMP[0] - 0.4, DUMP[1] + 1.29, DUMP[2] - 0.2];
	const goatHasDrive = (shot === 'hook' && fr < P.crunch + 2) || (shot === 'goat' && fr >= P.snatch && fr < P.throws) || (shot === 'loop' && lt >= 1);

	const sky = kitchen ? '#1C2238' : '#0A0F22';
	const stage = kitchen ? roomStage('kitchen', 'evening') : roomStage('street', 'night');

	return (
		<Stage3D
			width={width}
			height={height}
			camera={toStage(camera)}
			{...stage}
			sky={sky}
			dim={kitchen ? stage.dim : 0.3}
			hemi={kitchen ? undefined : ['#2A3A6A', '#0B0D14', 0.32]}
			sun={kitchen ? undefined : {color: '#9DB4FF', intensity: 0.5}}
			polish={{...POLISH, bloom: 0.26, vignette: 0.5, grade: 0.5}}
			avoid={!(shot === 'hook' || shot === 'loop')}
		>
			{kitchen ? (
				<group>
					<RoomSet kind="kitchen" mood="evening" frame={fr} />
					{/* counter-top props: pizza boxes + the 2026 mistakes */}
					<group position={[ROOMS.kitchen.spot[0] + 0.75, 0.92, ROOMS.kitchen.spot[2] - 0.15]}>
						<PizzaBox s={1} />
						<group position={[0, 0.07, 0]}><PizzaBox s={1} /></group>
						<group position={[0.42, 0.01, 0.18]} rotation={[-Math.PI / 2, 0, 0.4]}><Phone /></group>
					</group>
					<Sign p={[ROOMS.kitchen.spot[0] + 0.9, 1.75, ROOMS.kitchen.spot[2] - 0.95]} w={0.5} h={0.42} text="2026" opts={{fg: '#B3122E', bg: '#FFFFFF', face: 'sans', weight: 900}} res={120} />
				</group>
			) : (
				<group>
					<RoomSet kind="street" mood="night" frame={fr} />
					<group position={[truckX, TRUCK[1], TRUCK[2]]}>
						<GarbageTruck fr={fr} blade={blade} />
					</group>
					<group position={DUMP}>
						<Dumpster lid={shot === 'goat' || (shot === 'driver' && fr >= P.toss - 6) ? 1 : 0} />
					</group>
					{/* doorstep light */}
					<pointLight position={[DOOR[0], 2.6, DOOR[2] + 0.8]} color="#FFD9A0" intensity={0.6} distance={5} />
				</group>
			)}

			{/* you */}
			<Actor
				{...HERO}
				m={{position: heroPos, facing: heroFacing, pose: heroPose}}
				expression={heroFace}
				rightHand={holdsDrive ? <BtcDrive fr={fr} scale={0.9} /> : undefined}
			/>

			{/* pizza driver */}
			{(shot === 'tip' || shot === 'driver') && (
				<Actor
					outfit="generic"
					top="#C62828"
					legs="#2B2B2B"
					hair="cap"
					hatColor="#C62828"
					facial="mustache"
					m={{position: [DOOR[0] + 1.25, DOOR[1], DOOR[2] + 0.6], facing: -1.3, pose: shot === 'driver' && fr >= P.toss - 2 ? POSES.point : POSES.give}}
					expression={shot === 'driver' ? 'smug' : 'neutral'}
					rightHand={tossT === 0 ? (
						<group>
							<PizzaBox s={1} />
							{fr >= P.slap && <group position={[0, 0.1, 0]}><BtcDrive fr={fr} scale={0.9} /></group>}
						</group>
					) : undefined}
				/>
			)}
			{shot === 'driver' && tossT > 0 && tossT < 1 && (
				<group position={tossBox} rotation={[tossT * 4, tossT * 2, 0]}>
					<PizzaBox s={1} />
					<group position={[0, 0.1, 0]}><BtcDrive fr={fr} scale={0.9} /></group>
				</group>
			)}

			{/* Chewbert */}
			{!kitchen && shot !== 'tip' && shot !== 'driver' && (shot !== 'goat' || fr >= P.snatch - 6) && (
				<group position={goatPos} rotation={[0, goatOnRoof ? 0.15 : -0.5, 0]} scale={goatOnRoof ? GOAT_S : 1.15}>
					<Chewbert
						frame={fr + 36}
						face={crunched || shot === 'goat' ? 'smug' : 'chew'}
						chewing={!crunched}
						mouth={goatHasDrive ? <BtcDrive fr={fr} glow={0.55} split={split} scale={0.6} /> : undefined}
					/>
					{shot === 'goat' && <Vest />}
				</group>
			)}

			{/* loose drive: thrown into the truck, then spat back up in the loop */}
			{shot === 'goat' && throwT > 0 && throwT < 1 && <group position={throwDrive}><BtcDrive fr={fr} /></group>}
			{shot === 'loop' && lt > 0 && lt < 1 && <group position={loopDrive}><BtcDrive fr={fr} /></group>}

			{/* crunch: gold shards + sparks fly at the camera */}
			{shot === 'hook' && fr >= P.crunch && (
				<Debris
					center={MOUTH_ROOF}
					n={26}
					frame={fr}
					at={P.crunch}
					opts={{speed: 2.2, up: 2.4, gravity: 0.5, drag: 1.1, ground: ROOF_Y, seed: 'crunch'}}
					piece={(i) => (
						<mesh scale={i % 3 === 0 ? 0.03 : 0.018}>
							<octahedronGeometry args={[1, 0]} />
							<meshStandardMaterial color={i % 2 ? '#FFD447' : '#FFF1B8'} emissive={i % 2 ? '#FFA000' : '#FFE27A'} emissiveIntensity={2.4} />
						</mesh>
					)}
				/>
			)}
		</Stage3D>
	);
};
