/**
 * FICTIONAL 3D comedy: Money Mistakes "You Get $100,000 Every Time You Blink. Unless Someone Sees You." Made-up characters.
 * Eyes close-up blink -> sunglasses indoors (shop / grocery / lift) -> street -> bathroom mirror -> the reflection is Chewbert,
 * who lunges out of the mirror. The last PRE frames show the frame-0 eyes close-up again (loop). Keyed to samples/blink2/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES} from '../kit/Characters3D';
import {B, RoomSet, ROOMS, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact} from '../kit/CameraFX';
import {toStage} from '../kit/CameraFX';
import {Actor, walkPath} from '../kit/Motion3D';
import {POLISH} from '../kit/Style3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'glasses', 'noon', 'mirror', 'balance', 'twist'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

export const phases = (tl: Timeline) => {
	const last = tl.end - 1;
	return {
		last,
		blink1: cueOf(tl, 'hook', 'blink'),
		glasses: cueOf(tl, 'glasses'),
		print: cueOf(tl, 'glasses', 'print'),
		noon: cueOf(tl, 'noon'),
		ten: cueOf(tl, 'noon', 'ten'),
		mirror: cueOf(tl, 'mirror'),
		blink2: cueOf(tl, 'mirror', 'blink'),
		balance: cueOf(tl, 'balance'),
		zero: cueOf(tl, 'balance', 'zero'),
		twist: cueOf(tl, 'twist'),
		lunge: cueOf(tl, 'twist', 'chewbert'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));
const fromRoom = (c: {position: Vec3; target: Vec3; fov?: number}): Cam => ({p: c.position, t: c.target, fov: c.fov ?? 44});

const SHOP = ROOMS.shop.spot;
const KIT = ROOMS.kitchen.spot;
const MIR_Z = -1.6;

const Sunglasses: React.FC = () => (
	<group position={[0, 0.03, 0.12]}>
		<B p={[0, 0, 0]} s={[0.25, 0.055, 0.03]} c="#0A0A0A" />
		<B p={[0, 0.03, 0]} s={[0.27, 0.012, 0.032]} c="#0A0A0A" />
	</group>
);

/** Bathroom wall with a mirror-shaped hole; the "mirror world" sits behind it. */
const Bathroom: React.FC<{lamp: number}> = ({lamp}) => (
	<group>
		<B p={[-1.85, 1.5, MIR_Z]} s={[2.3, 3.0, 0.2]} c="#BFD3D9" />
		<B p={[1.85, 1.5, MIR_Z]} s={[2.3, 3.0, 0.2]} c="#BFD3D9" />
		<B p={[0, 0.45, MIR_Z]} s={[1.4, 0.9, 0.2]} c="#BFD3D9" />
		<B p={[0, 2.75, MIR_Z]} s={[1.4, 0.5, 0.2]} c="#BFD3D9" />
		<B p={[0, 1.7, MIR_Z + 0.02]} s={[1.52, 0.06, 0.24]} c="#CFCFCF" />
		<B p={[0, 0.9, MIR_Z + 0.02]} s={[1.52, 0.06, 0.24]} c="#CFCFCF" />
		<B p={[-0.73, 1.3, MIR_Z + 0.02]} s={[0.06, 1.6, 0.24]} c="#CFCFCF" />
		<B p={[0.73, 1.3, MIR_Z + 0.02]} s={[0.06, 1.6, 0.24]} c="#CFCFCF" />
		<B p={[0, 2.35, MIR_Z + 0.2]} s={[1.0, 0.08, 0.1]} c={lamp > 0.5 ? '#FFF6D0' : '#444'} />
		<B p={[-1.3, 0.85, MIR_Z + 0.3]} s={[0.9, 0.1, 0.5]} c="#F2F2F2" />
		<B p={[-1.3, 0.4, MIR_Z + 0.3]} s={[0.7, 0.8, 0.4]} c="#E6E6E6" />
		<B p={[0, 1.5, MIR_Z - 2.4]} s={[7, 3.6, 0.1]} c="#2C4A5A" />
		<B p={[0, 0.0, MIR_Z - 1.2]} s={[7, 0.05, 2.6]} c="#3B5E70" />
		<mesh position={[0, 1.3, MIR_Z + 0.03]}>
			<planeGeometry args={[1.4, 1.6]} />
			<meshBasicMaterial color="#CFEFFF" transparent opacity={0.1} depthWrite={false} />
		</mesh>
		<mesh position={[-0.2, 1.3, MIR_Z + 0.035]} rotation={[0, 0, 0.5]}>
			<planeGeometry args={[0.12, 1.9]} />
			<meshBasicMaterial color="#FFFFFF" transparent opacity={0.12} depthWrite={false} />
		</mesh>
	</group>
);

const Lift: React.FC<{fr: number}> = ({fr}) => (
	<group>
		<B p={[0, 1.3, -1.3]} s={[2.0, 2.7, 0.1]} c="#B7BCC4" />
		<B p={[0, 1.2, -1.24]} s={[0.04, 2.3, 0.04]} c="#7B8089" />
		<B p={[-1.0, 1.3, -0.4]} s={[0.1, 2.7, 1.8]} c="#A4A9B2" />
		<B p={[1.0, 1.3, -0.4]} s={[0.1, 2.7, 1.8]} c="#A4A9B2" />
		<B p={[0, 2.65, -0.4]} s={[2.0, 0.1, 1.8]} c="#E8E2C8" />
		<Sign p={[0, 2.35, -1.22]} w={0.6} h={0.22} text={String(7 - Math.floor(fr / 12) % 6)} lit opts={{fg: '#FF3B3B', bg: '#111111', face: 'sans', weight: 900}} res={80} />
	</group>
);

export const Blink2_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const P = phases(tl);
	const fr = P.mapFrame(raw);
	const cues = shotCues(tl);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const local = Math.max(0, fr - cues[shot]);

	/* blinking */
	const blinkNow = (at: number) => fr >= at && fr < at + 4;
	const periodic = fr % 14 < 3;
	const blink = shot === 'hook' ? blinkNow(P.blink1) : shot === 'glasses' || shot === 'noon' ? periodic : shot === 'mirror' ? blinkNow(P.blink2) : false;
	const sunglasses = shot === 'glasses' || shot === 'noon';

	/* glasses scene: three quick cuts (shop / grocery / lift) */
	const gLen = Math.max(9, P.noon - P.glasses);
	const gSub = shot === 'glasses' ? Math.min(2, Math.floor(((fr - P.glasses) / gLen) * 3)) : 0;

	/* ── per-shot hero + camera ── */
	let camera: Cam;
	let heroPos: Vec3 = [SHOP[0], 0, SHOP[2]];
	let heroFacing = 0;
	let heroPose = POSES.stand;
	let room: 'shop' | 'kitchen' | 'street' | 'lift' | 'bath' = 'shop';

	const hx = SHOP[0];
	const hz = SHOP[2];
	const eyes = cam([hx + 0.02, 1.62, hz + 0.6], [hx, 1.6, hz], 28);
	if (shot === 'hook') {
		camera = mixCam(eyes, cam([hx + 0.25, 1.62, hz + 1.5], [hx, 1.5, hz], 38), sm((fr + 4) / 80));
	} else if (shot === 'glasses') {
		if (gSub === 0) {
			room = 'shop';
			camera = mixCam(cam([hx + 0.5, 1.6, hz + 1.7], [hx, 1.55, hz], 38), cam([hx + 0.3, 1.6, hz + 1.3], [hx, 1.55, hz], 36), sm(local / 40));
		} else if (gSub === 1) {
			room = 'kitchen';
			heroPos = [KIT[0], 0, KIT[2]];
			camera = mixCam(cam([KIT[0] + 0.6, 1.6, KIT[2] + 1.8], [KIT[0], 1.55, KIT[2]], 40), cam([KIT[0] + 0.3, 1.6, KIT[2] + 1.4], [KIT[0], 1.55, KIT[2]], 38), sm((fr - P.glasses - gLen / 3) / 30));
		} else {
			room = 'lift';
			heroPos = [0, 0, -0.5];
			camera = mixCam(cam([0.5, 1.65, 1.5], [0, 1.55, -0.5], 40), cam([0.2, 1.65, 1.1], [0, 1.55, -0.5], 38), sm((fr - P.glasses - (2 * gLen) / 3) / 30));
		}
	} else if (shot === 'noon') {
		room = 'street';
		const w = walkPath([[-3.2, 0.14, -4.2], [3.2, 0.14, -4.2]], fr, P.noon, {speed: 2.2, run: false});
		heroPos = w.position;
		heroFacing = w.facing;
		heroPose = w.pose;
		camera = cam([w.position[0] + 0.5, 1.7, -1.4], [w.position[0] + 0.3, 1.45, -4.2], 52);
	} else {
		room = 'bath';
		heroPos = [0, 0, -0.5];
		heroFacing = Math.PI;
		const base = cam([1.35, 1.75, 1.7], [0, 1.45, MIR_Z], 44);
		camera = mixCam(base, cam([0.75, 1.68, 0.5], [0, 1.4, MIR_Z], 36), sm((fr - cues.mirror) / (P.lunge - cues.mirror)));
		if (shot === 'twist') camera = impact(camera, fr, P.lunge + 6, 1.6, 10);
	}
	camera = handheld(camera, fr, shot === 'hook' ? 0.2 : shot === 'balance' ? 0.9 : shot === 'twist' ? 1.4 : 0.4, 49);

	const mood = room === 'bath' ? 'night' : 'day';
	const stage = roomStage(room === 'street' ? 'street' : room === 'kitchen' ? 'kitchen' : room === 'bath' ? 'bedroom' : 'shop', mood);
	const flick = Math.sin(fr * 1.9) * Math.sin(fr * 0.43) > 0.5;
	const lampOn = shot === 'mirror' || (shot === 'balance' && fr < P.zero && !flick);

	/* the reflection / Chewbert in the mirror */
	const reflectionOn = (shot === 'mirror') || (shot === 'balance' && fr < P.zero);
	const lungeK = shot === 'twist' ? clamp01((fr - P.lunge) / Math.max(4, P.last - PRE - P.lunge)) : 0;
	const lk = lungeK * 0.7;
	const lungeE = lk * lk * (3 - 2 * lk);
	const lsc = 1.6 + lungeE * 3.2;
	const lp: Vec3 = [1.0 * lungeE, lungeE * (1.6 - 0.9 * lsc), -2.1 + lungeE * 3.4];

	return (
		<Stage3D
			width={width}
			height={height}
			camera={toStage(camera)}
			{...stage}
			sky={room === 'bath' ? '#101820' : stage.sky ?? '#BFE3F2'}
			polish={{...POLISH, bloom: 0.12, vignette: 0.4, grade: 0.4}}
			avoid={false}
		>
			{room === 'shop' && <RoomSet kind="shop" mood="day" frame={fr} />}
			{room === 'kitchen' && <RoomSet kind="kitchen" mood="day" frame={fr} />}
			{room === 'street' && <RoomSet kind="street" mood="day" frame={fr} />}
			{room === 'lift' && <Lift fr={fr} />}
			{room === 'bath' && <Bathroom lamp={lampOn ? 1 : 0} />}

			{/* you */}
			<Actor
				{...HERO}
				m={{position: heroPos, facing: heroFacing, pose: heroPose}}
				expression={shot === 'balance' || shot === 'twist' ? 'shocked' : shot === 'mirror' ? 'worried' : 'smug'}
				blink={blink}
				headProp={sunglasses ? <Sunglasses /> : undefined}
			/>

			{/* reflection (mirror image of you, behind the glass) */}
			{room === 'bath' && reflectionOn && (
				<Actor
					{...HERO}
					m={{position: [0, 0, MIR_Z - 1.1], facing: 0, pose: heroPose}}
					expression={'smug'}
					blink={shot === 'mirror' ? blinkNow(P.blink2 + 9) : false}
				/>
			)}

			{/* Chewbert in the mirror, then out of it */}
			{room === 'bath' && shot === 'twist' && (
				<group position={lp} rotation={[0, 0.55 * lungeE, 0]} scale={lsc}>
					<Chewbert frame={fr + 36} face={'shocked'} chewing={false} />
				</group>
			)}
		</Stage3D>
	);
};
