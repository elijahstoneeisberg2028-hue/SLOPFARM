/**
 * FICTIONAL 3D comedy: Money Mistakes "You Get $100,000 Every Second You Hold Your Breath."
 * Bedroom close-up -> meeting -> lift -> street -> home; Chewbert is in the background of every scene, closer each time
 * (the "spot the goat" easter egg), then lunges past you. Posters carry meme + channel easter eggs.
 * The last PRE frames show the frame-0 shot again (loop). Keyed to samples/breath/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, person} from '../kit/Characters3D';
import {B, RoomSet, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, toStage} from '../kit/CameraFX';
import {Actor, walkPath} from '../kit/Motion3D';
import {MoneyBurst} from '../kit/Physics3D';
import {POLISH} from '../kit/Style3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'meeting', 'lift', 'street', 'home', 'hear', 'twist'] as const;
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
		meeting: cueOf(tl, 'meeting'),
		lift: cueOf(tl, 'lift'),
		street: cueOf(tl, 'street'),
		home: cueOf(tl, 'home'),
		hear: cueOf(tl, 'hear'),
		twist: cueOf(tl, 'twist'),
		million: cueOf(tl, 'meeting', 'million'),
		six: cueOf(tl, 'lift', 'six'),
		twelve: cueOf(tl, 'street', 'twelve'),
		dark: cueOf(tl, 'street', 'dark'),
		twenty: cueOf(tl, 'home', 'twenty'),
		someone: cueOf(tl, 'hear', 'someone'),
		breathing: cueOf(tl, 'hear', 'breathing'),
		lunge: cueOf(tl, 'twist', 'chewbert'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

/** money held at frame f (rolls up between the spoken amounts) */
export const moneyAt = (P: ReturnType<typeof phases>, f: number) => {
	const pts: Array<[number, number]> = [[0, 100_000], [P.million, 1_000_000], [P.six, 6_000_000], [P.twelve, 12_000_000], [P.twenty, 20_000_000], [P.hear, 20_000_000]];
	if (f >= pts[pts.length - 1]![0]) return 20_000_000;
	for (let i = 1; i < pts.length; i++) {
		const [f1, v1] = pts[i]!;
		const [f0, v0] = pts[i - 1]!;
		if (f < f1) return v0 + (v1 - v0) * clamp01((f - f0) / Math.max(1, f1 - f0));
	}
	return 20_000_000;
};

/** heartbeat frames that match tools/qwen-voice/make_music_horror.py (accelerating, stops before the stab) */
export const beatFrames = (P: ReturnType<typeof phases>): number[] => {
	const S = (P.lunge - 2) / 30;
	const out: number[] = [];
	let k = 0.3;
	while (k < S - 0.55) {
		out.push(Math.round(k * 30));
		k += 0.95 - 0.6 * (k / S);
	}
	return out;
};

const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));
const lerp3 = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

const Poster: React.FC<{p: Vec3; w: number; h: number; text: string; bg: string; fg?: string; r?: Vec3}> = ({p, w, h, text, bg, fg = '#FFFFFF', r}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} opts={{fg, bg, face: 'sans', weight: 900}} res={110} />
);

/** back wall + side walls for the custom rooms */
const Walls: React.FC<{c: string; z?: number; w?: number; h?: number}> = ({c, z = -3.2, w = 7, h = 3.4}) => (
	<group>
		<B p={[0, h / 2, z]} s={[w, h, 0.2]} c={c} />
		<B p={[-w / 2, h / 2, z / 2 + 1]} s={[0.2, h, Math.abs(z) + 4]} c={c} />
		<B p={[w / 2, h / 2, z / 2 + 1]} s={[0.2, h, Math.abs(z) + 4]} c={c} />
		<B p={[0, 0.01, z / 2 + 1]} s={[w, 0.04, Math.abs(z) + 4]} c="#8A7A66" />
	</group>
);

const Lift: React.FC<{fr: number}> = ({fr}) => (
	<group>
		<B p={[0, 1.3, -1.3]} s={[2.0, 2.7, 0.1]} c="#B7BCC4" />
		<B p={[0, 1.2, -1.24]} s={[0.04, 2.3, 0.04]} c="#7B8089" />
		<B p={[-1.0, 1.3, -0.4]} s={[0.1, 2.7, 1.8]} c="#A4A9B2" />
		<B p={[1.0, 1.3, -0.4]} s={[0.1, 2.7, 1.8]} c="#A4A9B2" />
		<B p={[0, 2.65, -0.4]} s={[2.0, 0.1, 1.8]} c="#E8E2C8" />
		<B p={[0, 0.01, -0.4]} s={[2.0, 0.04, 1.8]} c="#6D6A66" />
		<Sign p={[0, 2.35, -1.22]} w={0.6} h={0.22} text={String(2 + Math.floor(fr / 9))} lit opts={{fg: '#FF3B3B', bg: '#111111', face: 'sans', weight: 900}} res={80} />
		{/* easter eggs on the lift walls */}
		<Poster p={[-0.93, 1.5, -0.5]} r={[0, Math.PI / 2, 0]} w={0.55} h={0.7} text="AURA +1000" bg="#5B2A86" />
		<Poster p={[0.93, 1.45, -0.7]} r={[0, -Math.PI / 2, 0]} w={0.6} h={0.4} text="THIS LIFT IS NPC" bg="#222222" />
	</group>
);

/** the puffed cheeks that go from tan to purple as you hold on */
const Cheeks: React.FC<{k: number; col: string}> = ({k, col}) => (
	<group position={[0, -0.06, 0.1]}>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.085, 0, 0.0]} scale={0.03 + 0.035 * k}>
				<sphereGeometry args={[1, 14, 10]} />
				<meshStandardMaterial color={col} roughness={0.7} />
			</mesh>
		))}
	</group>
);

const mixHex = (a: string, b: string, k: number) => {
	const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
	const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
	return '#' + pa.map((x, i) => Math.round(x + (pb[i]! - x) * k).toString(16).padStart(2, '0')).join('');
};

export const Breath3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const P = phases(tl);
	const fr = P.mapFrame(raw);
	const cues = shotCues(tl);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const local = Math.max(0, fr - cues[shot]);
	const prog = clamp01(fr / P.hear); // 0 -> 1: how long you have held it

	const skin = mixHex('#E0A878', '#9A3158', Math.pow(prog, 0.8));
	const cheekK = clamp01(prog * 3);

	/* ── per-shot hero + camera ── */
	let camera: Cam;
	let heroPos: Vec3 = [0, 0, 0];
	let heroFacing = 0;
	let heroPose = POSES.stand;
	const goatPos: {p: Vec3; s: number; show: boolean; walk?: number} = {p: [0, 0, 0], s: 1, show: false};
	let room: 'bed' | 'office' | 'lift' | 'street' | 'home' = 'bed';

	if (shot === 'hook') {
		room = 'bed';
		camera = mixCam(cam([0.14, 1.62, 1.05], [0, 1.58, 0], 30), cam([0.45, 1.6, 1.9], [0, 1.5, 0], 40), sm((fr + 4) / 90));
		goatPos.show = true; goatPos.p = [-1.9, 0, -2.6]; goatPos.s = 0.5; // tiny, far corner
	} else if (shot === 'meeting') {
		room = 'office';
		heroPos = [0.35, 0, 0.1];
		camera = mixCam(cam([0.8, 1.6, 2.2], [0.1, 1.45, -0.5], 46), cam([0.6, 1.6, 1.7], [0.2, 1.5, -0.4], 42), sm(local / 70));
		goatPos.show = true; goatPos.p = [2.4, 0, -2.7]; goatPos.s = 0.6;
	} else if (shot === 'lift') {
		room = 'lift';
		heroPos = [-0.28, 0, -0.5];
		camera = mixCam(cam([0.0, 1.65, 1.6], [-0.08, 1.5, -0.5], 44), cam([-0.05, 1.65, 1.3], [-0.08, 1.52, -0.5], 40), sm(local / 80));
		goatPos.show = true; goatPos.p = [0.3, 0, -0.62]; goatPos.s = 1.0; // standing in the lift beside you
	} else if (shot === 'street') {
		room = 'street';
		const w = walkPath([[-3.2, 0.14, -4.2], [3.2, 0.14, -4.2]], fr, P.street, {speed: 1.6, run: false});
		heroPos = w.position; heroFacing = w.facing; heroPose = w.pose;
		camera = cam([w.position[0] + 0.5, 1.7, -1.4], [w.position[0] + 0.3, 1.45, -4.2], 52);
		goatPos.show = true; goatPos.p = [w.position[0] - 2.6, 0.14, -4.2]; goatPos.s = 0.9; goatPos.walk = fr * 0.5; // following you
	} else {
		room = 'home';
		heroPos = [0, 0, 0];
		const t = clamp01((fr - P.home) / Math.max(1, P.lunge - P.home));
		camera = mixCam(cam([0.0, 1.6, 2.0], [0.0, 1.5, -0.6], 40), cam([0.0, 1.63, 1.15], [0.0, 1.58, -0.2], 34), sm(t));
		if (shot === 'twist') camera = impact(camera, fr, P.lunge, 0.9, 8);
		goatPos.show = shot === 'hear' ? fr >= P.someone : shot === 'twist';
		goatPos.p = [0.46, 0, -1.9]; goatPos.s = 1.5;
	}
	const cut = shot === 'twist' && fr >= P.lunge + 1;
	if (cut) {
		const z = clamp01((fr - P.lunge - 1) / 3);
		camera = cam([0.0, 1.34, 1.05 - 0.3 * z], [0, 1.3, -0.5], 40);
	}
	const amp = shot === 'hook' ? 0.2 : shot === 'meeting' ? 0.3 : shot === 'lift' ? 0.5 : shot === 'street' ? 0.7 : shot === 'home' ? 0.9 : shot === 'hear' ? 1.3 : 1.9;
	camera = handheld(camera, fr, amp, 49);

	const dark = room === 'home';
	const stage = roomStage(room === 'street' ? 'street' : 'shop', dark ? 'night' : 'day');

	/* the lunge: Chewbert from the doorway behind you, past you, into the lens */
	const lungeK = shot === 'twist' ? clamp01((fr - P.lunge) / Math.max(4, P.last - PRE - P.lunge)) : 0;
	const lk = lungeK * 0.85;
	const lungeE = lk * lk * (3 - 2 * lk);
	const lsc = goatPos.s + lungeE * 3.2;
	const lp: Vec3 = [goatPos.p[0] * (1 - lungeE) - 0.12 * lungeE, (1 - (1 - lungeE) * (1 - lungeE)) * (1.62 - 1.35 * lsc) * (lungeE > 0 ? 1 : 0), goatPos.p[2] + lungeE * 0.8];
	const breathe = 1 + 0.025 * Math.sin(fr * 0.9);

	/* little money bursts while you hold on */
	const bursts: number[] = [];
	if (shot === 'hook') {
		const every = shot === 'hook' ? 14 : 22;
		const base = Math.floor(fr / every) * every;
		for (const at of [base - every, base]) if (at >= 0) bursts.push(at);
	}

	const boss = person('boss');

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...stage} sky={dark ? '#101018' : stage.sky ?? '#BFE3F2'} polish={{...POLISH, bloom: 0.12, vignette: 0.4, grade: 0.4}} avoid={false}>
			{/* ── sets ── */}
			{room === 'bed' && (
				<group>
					<Walls c="#C9B8D6" z={-2.6} />
					<Poster p={[-0.55, 1.75, -2.47]} w={0.5} h={0.62} text="6 7" bg="#D6402B" />
					<Poster p={[0.35, 1.9, -2.47]} w={0.7} h={0.42} text="AURA +1000" bg="#5B2A86" />
					<Poster p={[1.1, 1.55, -2.47]} w={0.5} h={0.6} text="CHILL GUY" bg="#2E7D5B" />
					<Poster p={[-1.5, 1.4, -2.47]} w={0.55} h={0.45} text="JUPITER INCIDENT 2011" bg="#0F1E52" fg="#FFD400" />
				</group>
			)}
			{room === 'office' && (
				<group>
					<Walls c="#9FB3C8" z={-3.2} />
					<B p={[0, 0.72, -1.15]} s={[3.2, 0.08, 1.2]} c="#6B4A2E" />
					<B p={[-1.4, 0.36, -1.15]} s={[0.08, 0.72, 1.0]} c="#4A3220" />
					<B p={[1.4, 0.36, -1.15]} s={[0.08, 0.72, 1.0]} c="#4A3220" />
					<B p={[1.2, 1.6, -3.07]} s={[1.9, 1.1, 0.04]} c="#F4F4F0" />
					<Poster p={[1.2, 1.62, -3.03]} w={1.7} h={0.9} text="Q4 GOAL: MEWING" bg="#F4F4F0" fg="#1B5FD0" />
					<Poster p={[-1.5, 1.8, -3.07]} w={0.7} h={0.9} text="6 7" bg="#D6402B" />
					<Poster p={[-0.55, 1.9, -3.07]} w={0.7} h={0.5} text="SKIBIDI" bg="#2A2A2A" fg="#FFD400" />
					<Poster p={[-0.55, 1.3, -3.07]} w={0.7} h={0.45} text="GENIUS." bg="#0A0A0A" fg="#FFD400" />
					<Actor {...boss} m={{position: [-1.15, 0, -1.7], facing: 0.9, pose: POSES.stand}} expression="worried" />
				</group>
			)}
			{room === 'lift' && <Lift fr={fr} />}
			{room === 'street' && (
				<group>
					<RoomSet kind="street" mood="day" frame={fr} />
					<B p={[1.9, 1.35, -3.4]} s={[1.7, 2.3, 0.12]} c="#2B2B33" />
					<Poster p={[1.9, 1.75, -3.33]} w={1.5} h={0.8} text="WANTED: CHEWBERT" bg="#F2C230" fg="#222222" />
					<Poster p={[1.9, 0.95, -3.33]} w={1.5} h={0.6} text="OHIO. NEXT EXIT." bg="#C0392B" />
					<B p={[-2.4, 1.2, -3.4]} s={[1.3, 2.1, 0.12]} c="#2B2B33" />
					<Poster p={[-2.4, 1.5, -3.33]} w={1.1} h={1.2} text="BITCOIN 8¢ (2010)" bg="#1A6F3A" />
				</group>
			)}
			{room === 'home' && (
				<group>
					<Walls c="#3B3550" z={-3.2} />
					<B p={[0.9, 1.1, -3.07]} s={[1.0, 2.2, 0.06]} c="#14121C" />
					<Poster p={[-1.5, 1.8, -3.07]} w={0.9} h={1.2} text="WANTED: CHEWBERT" bg="#F2C230" fg="#222222" />
					<Poster p={[-0.4, 1.9, -3.07]} w={0.6} h={0.45} text="NPC" bg="#333333" />
					<Poster p={[-0.4, 1.3, -3.07]} w={0.6} h={0.5} text="DON'T LOOK BEHIND YOU" bg="#7A0F1C" />
				</group>
			)}

			{/* ── money while you hold on ── */}
			{bursts.map((at) => (
				<MoneyBurst key={at} center={[0, 1.9, -0.3]} frame={fr} at={at} bills={shot === 'hook' ? 8 : 6} coins={3} power={0.7} seed={'br' + at} />
			))}

			{cut && (
				<group position={[0, 0, -0.5]} scale={1.5 + 0.12 * clamp01((fr - P.lunge - 1) / 3)} rotation={[0, 0.12 * Math.sin(fr * 2.3), 0]}>
					<Chewbert frame={fr + 36} face="shocked" chewing={false} />
				</group>
			)}

			{/* ── you: stare-eyed, puffed, getting purple ── */}
			{!cut && <Actor
				{...HERO}
				skin={skin}
				m={{position: heroPos, facing: heroFacing, pose: heroPose}}
				expression="worried"
				blink={false}
				headProp={<Cheeks k={cheekK} col={skin} />}
			/>}

			{/* ── Chewbert: background easter egg, closer each scene ── */}
			{goatPos.show && room !== 'bed' && shot !== 'twist' && (
				<group position={goatPos.p} scale={goatPos.s * breathe} rotation={[0, shot === 'street' ? -1.4 : 0, 0]}>
					<Chewbert frame={fr + 36} face="neutral" chewing={false} walk={goatPos.walk ?? 0} />
				</group>
			)}
			{goatPos.show && room === 'bed' && (
				<group position={goatPos.p} scale={goatPos.s}>
					<Chewbert frame={fr + 36} face="neutral" chewing={false} />
				</group>
			)}
			{shot === 'twist' && !cut && (
				<group position={lp} rotation={[0, 0.55 * lungeE, 0]} scale={lsc}>
					<Chewbert frame={fr + 36} face="shocked" chewing={false} />
				</group>
			)}
		</Stage3D>
	);
};
