/**
 * FICTIONAL 3D comedy: Money Mistakes "You Bought a Speed Bump to Charge a Toll." Made-up characters only. Set in the
 * reusable CITY (kit/City3D): 8-lane highway, skyline, traffic that launches over your bump, a 40-mile jam, Chewbert
 * the road inspector, a sawn-out sinkhole. Keyed to samples/speedbump/timeline.json. The last PRE frames render
 * frame 0 (you in the lawn chair by the bump), so the loop is seamless.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, runPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, Car} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {MoneyRain} from '../kit/Money3D';
import {Invoice} from '../kit/Friend3D';
import {City, Traffic, CITY_STAGE, mixCam, flyIn, type Cam} from '../kit/City3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'launch', 'more', 'hotdogs', 'inspector', 'deed', 'saw', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});

const CHAIR: Vec3 = [-3, 0, 16.4];
const BUCKET: Vec3 = [-1.9, 0, 16.7];
const SQ: Vec3 = [10, 0, 16.4]; // your deed square, where the sinkhole opens
const TRUCK_END: Vec3 = [16, 0, 16.6];
const BUMPS = [-160, -120, -80, -40, 40, 80, 120, 160, 200, 240];

const START = cam([5, 1.7, 19.6], [-10, 1.0, 11], 50);

const SpeedBump: React.FC<{x: number}> = ({x}) => (
	<group position={[x, 0, 7.9]}>
		<B p={[0, 0.17, 0]} s={[0.9, 0.34, 14.6]} c="#F2C230" />
		{[-6, -3, 0, 3, 6].map((z) => <B key={z} p={[0, 0.345, z]} s={[0.92, 0.01, 1.2]} c="#1E1E1E" />)}
	</group>
);
const LawnChair: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0.42, 0]} s={[0.6, 0.06, 0.55]} c="#3E8ED0" />
		<B p={[0, 0.75, -0.28]} s={[0.6, 0.65, 0.05]} c="#3E8ED0" r={[-0.2, 0, 0]} />
		{[-0.28, 0.28].map((x) => <B key={x} p={[x, 0.21, 0]} s={[0.03, 0.42, 0.55]} c="#C9CED6" r={[0.4, 0, 0]} />)}
	</group>
);
const Bucket: React.FC<{p: Vec3; fill: number}> = ({p, fill}) => (
	<group position={p}>
		<mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.28, 0.22, 0.5, 16, 1, true]} /><meshStandardMaterial color="#D0D4DA" side={2} metalness={0.5} roughness={0.4} /></mesh>
		{fill > 0 ? <mesh position={[0, 0.05 + 0.42 * fill, 0]}><cylinderGeometry args={[0.27, 0.27, 0.04, 16]} /><meshStandardMaterial color="#F2C230" metalness={0.8} roughness={0.25} /></mesh> : null}
	</group>
);
const Truck: React.FC<{p: Vec3; bumps: number}> = ({p, bumps}) => (
	<group position={p} scale={1.25} rotation={[0, Math.PI, 0]}>
		<Car p={[0, 0, 0]} c="#E8792B" />
		<group position={[0, 0.7, -0.87]} rotation={[0, Math.PI, 0]}><Sign w={2.6} h={0.32} text="ROAD INSPECTOR" lit opts={{fg: '#FFFFFF', bg: '#1E2430', face: 'sans', weight: 900}} res={160} /></group>
		<B p={[-0.15, 1.35, 0]} s={[0.9, 0.12, 1.2]} c="#C0392B" />
		<group position={[0, 0.7, 0.87]}><Sign w={2.6} h={0.32} text="ROAD INSPECTOR" lit opts={{fg: '#FFFFFF', bg: '#1E2430', face: 'sans', weight: 900}} res={160} /></group>
		{Array.from({length: bumps}, (_, i) => <B key={i} p={[-1.3, 0.95 + i * 0.12, 0]} s={[0.8, 0.1, 1.5]} c="#F2C230" />)}
	</group>
);

export const SpeedBump3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const fr = ending ? 0 : frame;
	const shot: Shot = ending ? 'hook' : shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : endStart;
	const k = sm((fr - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const blink = frame % 80 < 3 && frame > 4 && frame < last - 4;

	/* traffic: free-flow launching over the bump until "Traffic", then a dead-stop jam */
	const jamAt = at('more', 'Traffic');
	const jam = fr >= jamAt ? 1 : 0;
	const dist = jam ? 3 : fr * 0.9;
	const launch = jam ? undefined : 0.5;
	const bumpsOn = fr >= at('more', 'ten') ? BUMPS.length : 0;

	/* truck drives in on the shoulder */
	const truckX = shot === 'inspector' ? lerp(70, TRUCK_END[0], ease.out(span(fr, cues.inspector, Math.max(1, at('inspector', 'Chewbert') - cues.inspector)))) : idx >= SHOTS.indexOf('deed') ? TRUCK_END[0] : 70;
	const truckP: Vec3 = shot === 'hook' || shot === 'launch' || shot === 'more' || shot === 'hotdogs' ? [60, 0, -16.6] : [truckX, 0, TRUCK_END[2]];

	/* saw + sinkhole */
	const cut = shot === 'saw' ? span(fr, cues.saw, Math.max(1, at('saw', 'drop') - cues.saw)) : 0;
	const dropT = shot === 'saw' && fr >= at('saw', 'drop') ? fr - at('saw', 'drop') : shot === 'loop' ? 99 : -1;
	const sink = dropT < 0 ? 0 : Math.min(6, 0.012 * dropT * dropT * 3);
	const holeOpen = dropT >= 0;

	/* camera */
	let c: Cam;
	if (ending) c = START;
	else if (shot === 'hook') c = mixCam(START, cam([3.4, 1.5, 18.9], [-8, 1.0, 12], 44), k);
	else if (shot === 'launch') {
		const coins = at('launch', 'Coins');
		if (fr < coins) {
			const u = sm((fr - cues.launch) / Math.max(1, coins - cues.launch));
			c = cam([-28, 3 + 20 * u, 34], [lerp(4, 70, u), lerp(2, 90, u), 9], 52);
		} else c = mixCam(cam([-4.6, 1.9, 21.5], [-2.0, 0.6, 16.6], 46), cam([-4.0, 1.6, 20.5], [-1.9, 0.5, 16.6], 42), sm((fr - coins) / 30));
	} else if (shot === 'more') { const e = ease.out(k); c = cam([lerp(-5, -20, e), lerp(2.2, 120, Math.sqrt(e)), lerp(21, 170, e)], [lerp(-2, 20, e), lerp(1, 0, e), lerp(15, -20, e)], lerp(48, 50, e)); }
	else if (shot === 'hotdogs') {
		const x = lerp(-33, -23, k);
		c = cam([x + 6.5, 1.9, 7.6], [x - 0.5, 1.3, 7.6], 50);
	} else if (shot === 'inspector') {
		const ch = at('inspector', 'Chewbert');
		c = fr < ch ? cam([4, 2.0, 25], [13, 1.5, 16.5], 48) : mixCam(cam([11, 3.0, 22.5], [TRUCK_END[0], 2.9, 16.6], 40), cam([12.5, 3.1, 21.2], [TRUCK_END[0], 3.0, 16.6], 34), sm((fr - ch) / 20));
	} else if (shot === 'deed') c = mixCam(cam([13, 2.0, 31], [13, 2.2, 16.5], 52), cam([13, 2.0, 29.5], [13, 2.3, 16.5], 50), k);
	else if (shot === 'saw') c = holeOpen ? cam([SQ[0] - 1.5, 7.5, 21], [SQ[0], 0, SQ[2]], 50) : cam([SQ[0] - 3, 6.5, 24], [SQ[0] + 1, 0.4, SQ[2]], 48);
	else {
		const u = k;
		const M = cam([SQ[0] - 0.5, 2.4, 23.5], [SQ[0] + 1.5, 0.5, 16.5], 50);
		c = u < 0.6 ? M : flyIn(M, START, sm((u - 0.6) / 0.4));
	}
	const kicks = [at('hook', 'Genius'), at('launch', 'orbit'), at('more', 'ten'), at('hotdogs', 'Forty'), at('inspector', 'Chewbert'), at('deed', 'owns'), at('saw', 'drop')];
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const camera = {position: c.p, target: c.t, fov: c.fov * (1 - 0.14 * punch)};

	/* bucket fill: coins from "Coins" on, full by "more"; emptied in the sinkhole */
	const fill = shot === 'hook' ? 0 : shot === 'launch' ? sm((fr - at('launch', 'Coins')) / 40) : idx < SHOTS.indexOf('saw') ? 1 : 1;

	/* you */
	let you: React.ReactNode;
	let youP: Vec3 = CHAIR;
	let pose: Pose = POSES.sit;
	let expr: Expression = 'smug';
	let face = -0.5;
	let held: React.ReactNode = null;
	let fallS = 1;
	if (shot === 'hook' || shot === 'launch' || shot === 'more') {
		youP = [CHAIR[0], 0.05, CHAIR[2] + 0.05];
		face = 1.0;
		expr = shot === 'launch' ? 'happy' : 'smug';
		pose = shot === 'launch' && fr >= at('launch', 'Coins') ? {...POSES.sit, lArm: POSES.cheer.lArm, rArm: POSES.cheer.rArm} : POSES.sit;
	} else if (shot === 'hotdogs') {
		youP = [lerp(-33, -23, k), 0, 7.6];
		face = Math.PI / 2;
		face = Math.PI / 2;
		pose = runPose(fr * 0.35, 0.35);
		expr = 'happy';
	} else if (shot === 'inspector' || shot === 'deed') {
		youP = [SQ[0], 0, SQ[2]];
		face = 0.8;
		pose = shot === 'deed' ? POSES.holdMoney : POSES.shocked;
		expr = shot === 'deed' ? (fr >= at('deed', 'owns') ? 'shocked' : 'smug') : 'shocked';
		if (shot === 'deed') held = <group position={[SQ[0] + 0.35, 1.45, SQ[2] + 0.45]} rotation={[0, 0.8, 0]}><Invoice title="DEED" item="THE ASPHALT" amount="YOURS" scale={2.2} /></group>;
	} else if (shot === 'saw') {
		youP = [SQ[0], 0.03, SQ[2]];
		fallS = holeOpen ? Math.max(0.02, 1 - sink / 2.5) : 1;
		face = 0.6;
		pose = holeOpen ? POSES.panic : POSES.shocked;
		expr = 'shocked';
	} else {
		/* loop: climb out, grab the last bump off the truck, sprint back toward the chair */
		const u = k;
		const climb = sm(u / 0.3);
		youP = u < 0.3 ? [SQ[0], 0.03, SQ[2]] : u < 0.5 ? [lerp(SQ[0], TRUCK_END[0] - 3.2, sm((u - 0.3) / 0.2)), 0, SQ[2] + 0.6] : [lerp(TRUCK_END[0] - 3.2, CHAIR[0], sm((u - 0.5) / 0.5)), 0, SQ[2] + 0.6];
		fallS = u < 0.3 ? 0.25 + 0.75 * climb : 1;
		face = u < 0.3 ? 0.6 : u < 0.5 ? Math.PI / 2 : -Math.PI / 2;
		pose = u < 0.3 ? POSES.panic : runPose(fr * 0.8);
		expr = u < 0.3 ? 'worried' : 'smug';
		if (u >= 0.5) held = <B p={[youP[0], 1.9, youP[2]]} s={[0.9, 0.22, 2.2]} c="#F2C230" />;
	}
	you = <Character {...HERO} position={youP} facing={face + (fallS < 1 && shot === 'saw' ? (1 - fallS) * 6 : 0)} scale={fallS} pose={pose} expression={expr} blink={blink} />;

	/* Chewbert on the truck roof (inspector/deed), on a toolbox with the saw (saw/loop) */
	let chew: React.ReactNode = null;
	if (shot === 'inspector' || shot === 'deed') {
		chew = (
			<group position={[truckP[0] - 0.2, 1.72 * 1.25, truckP[2]]} rotation={[0, -0.9, 0]} scale={1.3}>
				<Chewbert frame={fr + 36} chewing face="smug" />
				<B p={[0, 0.98, 0.05]} s={[0.36, 0.12, 0.36]} c="#F2C230" />
			</group>
		);
		if (shot === 'deed' && fr >= at('deed', 'owns') - 2) {
			const s = ease.out(span(fr, at('deed', 'owns') - 2, 7));
			chew = (
				<group>
					{chew}
					<group position={[truckP[0] - 2.6, 3.6, truckP[2] + 1.2]} rotation={[0, -0.25, 0]} scale={4.2 * s}>
						<Invoice title="DEED" item="THE DIRT UNDER IT" amount="CHEWBERT" stamp="MINE" />
					</group>
				</group>
			);
		}
	} else if (shot === 'saw' || shot === 'loop') {
		const sawP: Vec3 = [SQ[0] + 2.4, 0, SQ[2] + 0.6];
		chew = (
			<group>
				<B p={[sawP[0], 0.2, sawP[2]]} s={[0.8, 0.4, 0.5]} c="#C0392B" />
				<group position={[sawP[0], 0.4, sawP[2]]} rotation={[0, -1.6, 0]} scale={1.3}>
					<Chewbert frame={fr + 36} chewing face="smug" />
				</group>
				{shot === 'saw' && !holeOpen ? (
					<group position={[sawP[0] - 0.9, 0.55, sawP[2] - 0.1]} rotation={[0, 0, -0.4 + Math.sin(fr * 1.7) * 0.04]}>
						<B p={[0, 0, 0]} s={[0.5, 0.25, 0.22]} c="#E8792B" />
						<B p={[-0.55, -0.05, 0]} s={[0.7, 0.08, 0.04]} c="#C9CED6" />
					</group>
				) : null}
			</group>
		);
	}

	/* the cut square: kerf line grows around SQ, then the slab drops */
	const half = 1.5;
	const kerf = (len: number, key: string, p: Vec3, s: Vec3) => (len > 0 ? <B key={key} p={p} s={s} c="#111111" /> : null);
	const per = cut * 4;
	const sq = (
		<group>
			{!holeOpen ? (
				<group>
					{kerf(Math.min(1, per), 'a', [SQ[0] - half + half * Math.min(1, per), 0.012, SQ[2] - half], [2 * half * Math.min(1, per), 0.02, 0.08])}
					{kerf(per - 1, 'b', [SQ[0] + half, 0.012, SQ[2] - half + half * Math.min(1, per - 1)], [0.08, 0.02, 2 * half * Math.min(1, Math.max(0, per - 1))])}
					{kerf(per - 2, 'c', [SQ[0] + half - half * Math.min(1, per - 2), 0.012, SQ[2] + half], [2 * half * Math.min(1, Math.max(0, per - 2)), 0.02, 0.08])}
					{kerf(per - 3, 'd', [SQ[0] - half, 0.012, SQ[2] + half - half * Math.min(1, per - 3)], [0.08, 0.02, 2 * half * Math.min(1, Math.max(0, per - 3))])}
				</group>
			) : (
				<group>
					<B p={[SQ[0], 0.012, SQ[2]]} s={[2 * half, 0.01, 2 * half]} c="#050505" shadow={false} />
					{shot === 'saw' && sink < 2.4 ? <B p={[SQ[0], 0.02, SQ[2]]} s={[(2 * half - 0.05) * (1 - sink / 2.5), 0.01, (2 * half - 0.05) * (1 - sink / 2.5)]} c="#4A4D53" /> : null}
				</group>
			)}
		</group>
	);

	/* hot dog cart */
	const cart =
		shot === 'hotdogs' ? (
			<group position={[youP[0] - 1.4, 0, 7.6]}>
				<B p={[0, 0.55, 0]} s={[1.4, 0.8, 0.8]} c="#D0D4DA" />
				<mesh position={[0, 2.1, 0]}><coneGeometry args={[1.1, 0.5, 8]} /><meshStandardMaterial color="#E53935" /></mesh>
				<B p={[0, 1.4, 0]} s={[0.05, 1.4, 0.05]} c="#888888" />
				<group position={[0, 1.15, 0.42]}>
					<B p={[0, 0, -0.01]} s={[1.3, 0.38, 0.02]} c="#FFD400" />
					<Sign w={1.2} h={0.3} text={fr >= at('hotdogs', 'Forty') ? 'HOT DOGS $40' : 'HOT DOGS'} lit opts={{fg: '#C8102E', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
				</group>
				<group position={[0.2, 1.0, 0]} rotation={[0, 0, 0]}>
					<mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.06, 0.3, 4, 8]} /><meshStandardMaterial color="#B5542C" /></mesh>
				</group>
			</group>
		) : null;

	const coinsOn = shot === 'launch' && fr >= at('launch', 'Coins');
	return (
		<Stage3D width={width} height={height} camera={camera} {...CITY_STAGE}>
			<City frame={fr} />
			<Traffic dist={dist} jam={jam} launch={launch} />
			<SpeedBump x={0} />
			{bumpsOn ? BUMPS.map((x) => <SpeedBump key={x} x={x} />) : null}
			<LawnChair p={CHAIR} />
			<Bucket p={BUCKET} fill={fill} />
			<Truck p={truckP} bumps={shot === 'loop' && k >= 0.5 ? 0 : 1} />
			{sq}
			{cart}
			{you}
			{held}
			{chew}
			{coinsOn ? <group position={[BUCKET[0], 0, BUCKET[2]]}><MoneyRain frame={fr} start={at('launch', 'Coins') - 20} area={{width: 1.2, depth: 0.9, top: 5}} density={1.2} coins={1} fall={30} linger={4} scale={6} /></group> : null}
		</Stage3D>
	);
};
