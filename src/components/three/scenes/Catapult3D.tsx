/**
 * FICTIONAL 3D comedy: Money Mistakes "The Commuter Catapult." Made-up characters only. A catapult on the highway
 * verge flings commuters ($10 each) over the jammed traffic into an office, the boss onto the roof, a whole bus;
 * Chewbert from air traffic control aims it at you, launches you over the city and you land back in the seat.
 * Ragdolls via kit/Motion3D + kit/Physics3D. Keyed to samples/catapult/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, person, type Expression} from '../kit/Characters3D';
import {B} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {City, Traffic, CITY_GOLDEN, type Cam} from '../kit/City3D';
import {handheld, impact, opener, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, tumble, type Motion} from '../kit/Motion3D';
import {Debris, MoneyBurst, launch} from '../kit/Physics3D';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'work', 'boss', 'bus', 'million', 'chewbert', 'license', 'lever', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));

/* catapult on the +z verge, firing toward -z over the highway */
const CAT: Vec3 = [-4, 0, 22];
const PIVOT: Vec3 = [CAT[0], 1.7, CAT[2]];
const ARM = 3.2;
const COCK = -0.3; // arm angle from +z toward up (bucket back & low)
const FIRE = Math.PI - 0.7;
const bucketAt = (th: number): Vec3 => [PIVOT[0], PIVOT[1] + Math.sin(th) * ARM, PIVOT[2] + Math.cos(th) * ARM];
const RELEASE = bucketAt(Math.PI / 2 + 0.35);
const SEAT = bucketAt(COCK);
const YOU: Vec3 = [CAT[0] + 2.6, 0, CAT[2] + 1.4];
const OFFICE: Vec3 = [-6, 0, -25]; // centre of footprint; front face at z = -22
const WINDOW: Vec3 = [-4, 7.5, -22];
const ROOF_Y = 14;
const G = 9.8;

/** Fire the arm: cocked -> swing over 5 frames from `at`, hold. Before `cock` frames earlier it re-cocks. */
const armAngle = (frame: number, at: number) => (frame < at ? COCK : lerp(COCK, FIRE, ease.out(Math.min(1, (frame - at) / 5))));
/** Velocity (m/s) that carries a body from p to q in t seconds under gravity g*mult. */
const aimV = (p: Vec3, q: Vec3, t: number, mult = 1): Vec3 => [(q[0] - p[0]) / t, (q[1] - p[1]) / t + 0.5 * G * mult * t, (q[2] - p[2]) / t];
/** Tumble from the release point to `target` (body centre) in `flight` frames; holds at the target afterwards. */
const throwTo = (target: Vec3, frame: number, at: number, flight: number): Motion & {hit: boolean} => {
	const feet: Vec3 = [RELEASE[0], RELEASE[1] - 0.9, RELEASE[2]];
	const v = aimV(RELEASE, target, flight / 30);
	const f = Math.min(frame, at + flight);
	const m = tumble(feet, v, f, at, {ground: -50, spin: [9, 0, 3]});
	return {...m, hit: frame >= at + flight};
};

const Catapult: React.FC<{th: number; children?: React.ReactNode}> = ({th, children}) => {
	const b = bucketAt(th);
	return (
		<group>
			<B p={[CAT[0], 0.45, CAT[2]]} s={[2.2, 0.5, 4.2]} c="#8A5A36" />
			{[-1, 1].flatMap((sx) => [-1.5, 1.5].map((dz) => (
				<mesh key={`${sx}${dz}`} position={[CAT[0] + sx * 1.2, 0.45, CAT[2] + dz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.45, 0.45, 0.2, 12]} /><meshStandardMaterial color="#3A2A1C" /></mesh>
			)))}
			{[-1, 1].map((sx) => <B key={sx} p={[CAT[0] + sx * 0.8, 1.2, CAT[2]]} s={[0.22, 1.6, 0.22]} c="#6E4528" />)}
			<B p={[CAT[0], 1.7, CAT[2]]} s={[1.9, 0.18, 0.18]} c="#555555" />
			<group position={PIVOT} rotation={[-th, 0, 0]}>
				<B p={[0, 0, ARM / 2]} s={[0.22, 0.22, ARM]} c="#7A4B2E" />
			</group>
			<group position={b}>
				<B p={[0, -0.1, 0]} s={[1.1, 0.12, 1.1]} c="#5A3A22" />
				{[-1, 1].map((s) => <B key={`x${s}`} p={[s * 0.55, 0.15, 0]} s={[0.08, 0.5, 1.1]} c="#5A3A22" />)}
				{[-1, 1].map((s) => <B key={`z${s}`} p={[0, 0.15, s * 0.55]} s={[1.1, 0.5, 0.08]} c="#5A3A22" />)}
				{children}
			</group>
			<group position={[CAT[0] + 1.6, 0, CAT[2] + 2.4]}>
				<B p={[0, 1.0, 0]} s={[0.1, 2.0, 0.1]} c="#888888" />
				<group position={[0, 2.1, 0.06]}><Sign w={1.6} h={0.55} text="SKIP TRAFFIC $10" lit opts={{fg: '#111111', bg: '#FFD400', face: 'sans', weight: 900}} res={140} /></group>
			</group>
		</group>
	);
};
const Office: React.FC = () => (
	<group position={OFFICE}>
		<B p={[0, ROOF_Y / 2, 0]} s={[12, ROOF_Y, 6]} c="#C9D3DC" />
		{[2.5, 5, 7.5, 10, 12.5].flatMap((y) => [-4.5, -2, 2, 4.5].map((x) => <B key={`${x}${y}`} p={[x, y, 3.02]} s={[1.6, 1.4, 0.04]} c={Math.abs(x - 2) < 0.1 && y === 7.5 ? '#111418' : '#3E6A8E'} />))}
		<group position={[0, ROOF_Y - 1.2, 3.05]}><Sign w={6} h={1} text="OFFICE TOWER" lit opts={{fg: '#FFFFFF', bg: '#1E2430', face: 'sans', weight: 900}} res={160} /></group>
		<B p={[3.5, ROOF_Y + 1, -1]} s={[1.6, 2, 1.6]} c="#8E9AA6" />
	</group>
);
const Bus: React.FC = () => (
	<group>
		<B p={[0, 1.4, 0]} s={[2.5, 2.6, 9]} c="#F2C230" />
		{[-3, -1.5, 0, 1.5, 3].flatMap((z) => [-1, 1].map((s) => <B key={`${z}${s}`} p={[s * 1.26, 1.9, z]} s={[0.04, 0.8, 1.1]} c="#2B3A4A" />))}
		{[-3, 3].flatMap((z) => [-1, 1].map((s) => <mesh key={`w${z}${s}`} position={[s * 1.2, 0.45, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.45, 0.45, 0.3, 12]} /><meshStandardMaterial color="#1E1E1E" /></mesh>))}
	</group>
);

export const Catapult3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const fr = ending ? 0 : frame;
	const shot: Shot = ending ? 'hook' : shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : endStart;
	const k = Math.max(0, Math.min(1, (fr - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9)) * 0.6;

	let th = COCK;
	let camera: Cam;
	const actors: React.ReactNode[] = [];
	let extra: React.ReactNode = null;
	let you: Motion = {position: YOU, facing: -2.6, pose: POSES.holdMoney};
	let yourExpr: Expression = 'happy';
	let inSeat = false;

	if (shot === 'hook' || shot === 'work') {
		/* commuter fired 6 frames before frame 0, flies into the office window */
		const fire = -6;
		th = armAngle(fr, fire);
		const c = throwTo([WINDOW[0], WINDOW[1], WINDOW[2] + 0.2], fr, fire, cues.work + 30);
		if (!(shot === 'work' && c.hit)) actors.push(<Actor key="c1" {...person('commuter1')} outfit="businessperson" m={c} expression="shocked" />);
		else actors.push(<Actor key="c1" {...person('commuter1')} outfit="businessperson" m={{position: [WINDOW[0], WINDOW[1] - 1.2, WINDOW[2] - 0.6], facing: Math.PI, pose: POSES.sit}} expression="happy" />);
		if (shot === 'work') extra = <Debris center={WINDOW} n={18} frame={fr} at={cues.work + 30} opts={{speed: 4, up: 3, radius: 0.05, seed: 'glass'}} piece={() => <B p={[0, 0, 0]} s={[0.25, 0.25, 0.02]} c="#9FD3FF" />} />;
		if (shot === 'hook') {
			camera = opener('push', YOU, fr, {yaw: 2.3, dist: 5.5, height: 0.4, look: 1.6, fov: 54, dur: 18});
			camera = {...camera, t: [lerp(YOU[0], RELEASE[0], 0.6), lerp(2.2, 3.5, Math.min(1, fr / 18)), lerp(YOU[2], RELEASE[2] - 3, 0.6)]};
		} else {
			const tgt = c.hit ? WINDOW : c.position;
			camera = impact(cam([WINDOW[0] + 7, 5.5, WINDOW[2] + 14], [tgt[0], Math.max(3, tgt[1] + 0.5), tgt[2]], 48), fr, cues.work + 30, 1.2, 12);
		}
	} else if (shot === 'boss') {
		const fire = cues.boss + 2;
		th = armAngle(fr, fire);
		const feet: Vec3 = [RELEASE[0], RELEASE[1] - 0.9, RELEASE[2]];
		const landC: Vec3 = [OFFICE[0] - 1, ROOF_Y + 0.18, OFFICE[2] - 0.5];
		const T = Math.max(20, at('boss', 'roof') - fire) / 30;
		const m = tumble(feet, aimV(RELEASE, landC, T), fr, fire, {ground: ROOF_Y, spin: [8, 0, 2]});
		actors.push(<Actor key="boss" {...person('boss')} outfit="executive" m={m} expression="shocked" />);
		camera = m.airborne || fr < fire
			? cam([OFFICE[0] + 10, ROOF_Y + 6, OFFICE[2] + 22], [m.position[0], m.position[1] + 1, m.position[2]], 50)
			: impact(cam([OFFICE[0] + 5, ROOF_Y + 3.5, OFFICE[2] + 7], [landC[0], ROOF_Y + 0.4, landC[2]], 48), fr, at('boss', 'roof'), 1.2, 12);
	} else if (shot === 'bus') {
		const fire = cues.bus + 2;
		const b = launch([CAT[0], 0, CAT[2] - 6], fr, fire, {up: 16, forward: 9, heading: -Math.PI / 2, spin: [1.6, 0, 0.5], ground: -50});
		const spill = at('bus', 'Exact');
		extra = <group position={b.p} rotation={b.r}><Bus /></group>;
		if (fr >= spill) {
			const bs = launch([CAT[0], 0, CAT[2] - 6], spill, fire, {up: 16, forward: 9, heading: -Math.PI / 2, ground: -50});
			for (let i = 0; i < 6; i++) {
				const v: Vec3 = [Math.cos(i * 1.7) * 4, 16 - G * ((spill - fire) / 30) + 2 + (i % 3), -9 + Math.sin(i * 1.3) * 3];
				actors.push(<Actor key={`p${i}`} {...person(`pass${i}`)} m={tumble([bs.p[0], bs.p[1], bs.p[2]], v, fr, spill, {ground: -50, spin: [6 + i, 0, 2]})} expression="shocked" />);
			}
		}
		camera = cam([28, 10, 34], [CAT[0], Math.max(4, b.p[1] * 0.8), CAT[2] - 14], 55);
	} else if (shot === 'million') {
		you = {position: YOU, facing: 2.4, pose: POSES.cheer};
		extra = (
			<>
				<MoneyBurst center={[YOU[0], 2.4, YOU[2]]} frame={fr} at={at('million', 'million') - 2} power={1.4} bills={40} coins={20} scale={2} />
				{Array.from({length: 14}, (_, i) => <Actor key={`q${i}`} {...person(`q${i}`)} outfit={i % 3 ? 'businessperson' : 'worker'} m={{position: [CAT[0] + 3.5 + (i % 7) * 0.9, 0, CAT[2] + 4 + Math.floor(i / 7) * 1.2], facing: -Math.PI / 2, pose: POSES.stand}} expression="neutral" />)}
			</>
		);
		camera = snapZoom(cam([YOU[0] + 3.5, 2.0, YOU[2] + 6.5], [YOU[0] - 0.5, 1.5, YOU[2]], 54), fr, at('million', 'million'), 0.8, 4);
	} else if (shot === 'chewbert' || shot === 'license') {
		const lic = shot === 'license';
		inSeat = lic && fr >= at('license', 'aims');
		you = inSeat ? {position: SEAT, facing: Math.PI, pose: POSES.sit} : {position: YOU, facing: 2.0, pose: lic ? POSES.worried : POSES.stand};
		yourExpr = shot === 'chewbert' && fr < at('chewbert', 'Chewbert') ? 'smug' : 'worried';
		extra = (
			<group position={[CAT[0] + 0.9, 0.7, CAT[2] - 0.6]} rotation={[0, Math.PI / 2 + 0.4, 0]} scale={1.3}>
				<Chewbert frame={fr} chewing face="smug" />
				<B p={[0, 0.98, 0.32]} s={[0.4, 0.05, 0.05]} c="#222222" />
				{[-1, 1].map((s) => <B key={s} p={[s * 0.2, 0.92, 0.32]} s={[0.06, 0.12, 0.12]} c="#222222" />)}
				{[-1, 1].map((s) => <B key={`b${s}`} p={[s * 0.3, 0.55 + 0.15 * Math.sin(fr * 0.3 + s), 0.45]} s={[0.05, 0.4, 0.05]} r={[0.3, 0, s * 0.4]} c="#FF7A1A" />)}
			</group>
		);
		camera = lic
			? cam([SEAT[0] + 3.2, SEAT[1] + 1.4, SEAT[2] + 3.6], [SEAT[0] + 0.6, SEAT[1] + 0.3, SEAT[2] - 0.6], 50)
			: snapZoom(cam([CAT[0] + 4.5, 2.0, CAT[2] + 4.5], [CAT[0] + 0.9, 1.6, CAT[2] - 0.3], 52), fr, at('chewbert', 'Chewbert'), 0.8, 4);
	} else {
		/* lever + loop: you launched high over the city, land back in the seat */
		const fire = cues.lever + 2;
		const land = at('lever', 'land');
		th = armAngle(fr, fire);
		const mult = 3;
		const T = Math.max(24, land - fire) / 30;
		const back = shot === 'loop' || fr >= land;
		if (!back) {
			th = armAngle(fr, fire);
			const m = tumble([RELEASE[0], RELEASE[1] - 0.9, RELEASE[2]], aimV(RELEASE, [SEAT[0], SEAT[1] + 0.4, SEAT[2]], T, mult), fr, fire, {ground: -50, gravity: mult, spin: [7, 1, 3]});
			you = m;
			yourExpr = 'shocked';
			extra = <MoneyBurst center={[RELEASE[0], RELEASE[1] + 6, RELEASE[2] - 1]} frame={fr} at={fire + 8} power={1.2} bills={24} coins={10} ground={0} seed="pockets" scale={1.6} />;
			camera = cam([m.position[0] + 9, m.position[1] + 4, m.position[2] + 12], [m.position[0], m.position[1] + 0.8, m.position[2]], 58);
		} else {
			th = COCK;
			inSeat = true;
			you = {position: SEAT, facing: Math.PI, pose: POSES.sit, squash: shot === 'lever' ? Math.exp(-(fr - land) / 3) * -0.3 : 0};
			yourExpr = shot === 'loop' ? 'worried' : 'shocked';
			extra = (
				<group position={[SEAT[0] + 1.3, 0, SEAT[2] + 0.6]} rotation={[0, -Math.PI / 2 - 0.3, 0]} scale={1.3}>
					<Chewbert frame={fr} chewing face="smug" />
					{shot === 'loop' ? <B p={[0, 0.7, 0.6]} s={[0.4, 0.2, 0.02]} c="#7FC46A" /> : null}
				</group>
			);
			camera = impact(cam([SEAT[0] + 3, SEAT[1] + 1.6, SEAT[2] + 3.8], [SEAT[0] + 0.5, SEAT[1] + 0.5, SEAT[2]], 50), fr, land, 1.3, 12);
		}
	}
	camera = handheld(camera!, fr, 0.6, 3);

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...CITY_GOLDEN}>
			<City frame={fr} golden />
			<Traffic dist={fr * 0.15} jam={1} />
			<Office />
			<Catapult th={th}>{null}</Catapult>
			{inSeat ? null : null}
			<Actor {...HERO} m={you} expression={yourExpr} blink={blink} talk={mouth} />
			{shot === 'hook' ? <group position={[YOU[0] - 0.3, 1.45, YOU[2] - 0.35]} rotation={[0, -2.6, 0.2]}><B p={[0, 0, 0]} s={[0.36, 0.17, 0.01]} c="#7FC46A" /></group> : null}
			{actors}
			{extra}
		</Stage3D>
	);
};
