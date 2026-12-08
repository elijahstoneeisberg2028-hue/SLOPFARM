/**
 * FICTIONAL 3D comedy: Money Mistakes "You Bought Bitcoin in 2012. Chewbert Bought the Rest." Made-up characters only
 * (you, Chewbert the goat); unbranded. Keyed to samples/bitcoin12/timeline.json. Frame 0 = you at the laptop, Chewbert smiling
 * behind you; the ending replays that shot (PRE frames before the last frame) so the last frame is frame 0.
 */
import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, RoomLight, RoomShell, tm, speckTex, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Stick} from '../kit/Tattoo3D';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['origin', 'empire', 'control', 'portal', 'discovery', 'solution', 'reset', 'twist', 'encounter', 'mission', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'origin' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'origin');
export const PRE = 6;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

const YOU: Vec3 = [-0.5, 0.0, -2.0];
const CH: Vec3 = [0.6, 0.6, -2.4];
const START = cam([-0.1, 1.45, 1.5], [-0.1, 1.15, -2.1], 46);
const CAMS: Record<Shot, [Cam, Cam]> = {
	origin: [START, cam([-0.1, 1.4, 1.1], [0.0, 1.15, -2.1], 44)],
	empire: [cam([0.0, 0.7, 1.4], [0.0, 0.9, -2.0], 50), cam([0.3, 0.9, 0.7], [0.0, 1.1, -2.0], 46)],
	control: [cam([0.0, 1.0, 1.6], [0.0, 1.3, -2.2], 56), cam([0.0, 1.7, 1.0], [0.0, 1.2, -2.2], 52)],
	portal: [cam([0.2, 1.4, 1.8], [0.0, 1.3, -2.2], 52), cam([0.0, 1.35, 1.2], [0.0, 1.35, -2.3], 50)],
	discovery: [cam([0.0, 1.4, 1.0], [-0.1, 1.15, -2.0], 46), cam([0.0, 1.3, 0.7], [0.0, 1.15, -2.0], 40)],
	solution: [cam([0.3, 1.5, 1.2], [0.0, 1.1, -2.0], 48), cam([0.0, 1.4, 0.8], [0.0, 1.1, -2.0], 44)],
	reset: [cam([0.0, 1.5, 1.8], [0.0, 1.2, -2.0], 52), cam([0.0, 1.45, 1.4], [0.0, 1.2, -2.0], 48)],
	twist: [cam([0.1, 1.3, 1.3], [0.2, 1.1, -2.0], 48), cam([0.2, 1.2, 0.9], [0.4, 1.2, -2.2], 44)],
	encounter: [cam([0.0, 1.5, 1.8], [-0.3, 1.2, -2.0], 52), cam([-0.1, 1.45, 1.4], [-0.4, 1.2, -2.0], 48)],
	mission: [cam([-0.1, 1.5, 1.4], [-0.4, 1.2, -2.0], 48), cam([-0.2, 1.45, 1.1], [-0.5, 1.15, -2.0], 44)],
	loop: [cam([-0.2, 1.45, 1.1], [-0.4, 1.15, -2.0], 44), START],
};

const GOLD = '#F2B705';
const Glow: React.FC<{p: Vec3; s: Vec3; c: string; i?: number; r?: Vec3}> = ({p, s, c, i = 1.6, r}) => (
	<mesh position={p} rotation={r}><boxGeometry args={s} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={i} /></mesh>
);
const Coin: React.FC<{p: Vec3}> = ({p}) => (
	<mesh position={p}><cylinderGeometry args={[0.1, 0.1, 0.03, 14]} /><meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.35} emissive={GOLD} emissiveIntensity={0.25} /></mesh>
);
const Pile: React.FC<{p: Vec3; n?: number}> = ({p, n = 22}) => (
	<group position={p}>
		{Array.from({length: n}).map((_, i) => {
			const l = Math.floor(Math.sqrt(i));
			const a = random(`pa${i}`) * 6.28;
			return <Coin key={i} p={[Math.cos(a) * (0.32 - l * 0.045) * random(`pr${i}`), 0.03 + (i % 5) * 0.03, Math.sin(a) * (0.2 - l * 0.02) * random(`pr${i}`)]} />;
		})}
	</group>
);
const Ring: React.FC<{p: Vec3; r: number; spin: number}> = ({p, r, spin}) => (
	<group position={p}>
		<mesh rotation={[0, 0, spin]}><torusGeometry args={[Math.max(0.01, r), 0.07, 10, 40]} /><meshStandardMaterial color="#39FF88" emissive="#39FF88" emissiveIntensity={2.2} /></mesh>
		<mesh position={[0, 0, -0.02]}><circleGeometry args={[Math.max(0.01, r), 32]} /><meshStandardMaterial color="#0B6B3A" emissive="#12C966" emissiveIntensity={1.1} /></mesh>
	</group>
);
const Hammer: React.FC<{ang: number}> = ({ang}) => (
	<group rotation={[0, 0, ang]}>
		<Stick a={[0, 0, 0]} b={[0, 0.55, 0]} r={0.025} c="#8B5A35" />
		<B p={[0, 0.6, 0]} s={[0.26, 0.14, 0.14]} c="#6B7078" />
	</group>
);
const Laptop: React.FC<{p: Vec3; label: string}> = ({p, label}) => (
	<group position={p} rotation={[0, 0.45, 0]}>
		<B p={[0, 0, 0]} s={[0.5, 0.03, 0.34]} c="#C7CBD2" />
		<group position={[0, 0.17, -0.15]} rotation={[-0.15, 0, 0]}>
			<B p={[0, 0, 0]} s={[0.5, 0.33, 0.02]} c="#C7CBD2" />
			<Glow p={[0, 0, 0.012]} s={[0.44, 0.27, 0.004]} c="#0F2A1A" i={0.6} />
			<Sign p={[0, 0, 0.018]} w={0.4} h={0.12} text={label} lit opts={{fg: '#3DDC84', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
		</group>
	</group>
);
const Tower: React.FC<{p: Vec3; h: number; c: string; sign?: string}> = ({p, h, c, sign}) => (
	<group position={p}>
		<B p={[0, h / 2, 0]} s={[0.22, h, 0.22]} c={c} />
		{sign ? <Sign p={[0, h * 0.7, 0.115]} w={0.2} h={0.07} text={sign} lit opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={64} /> : null}
		<B p={[0.08, h + 0.07, 0]} s={[0.012, 0.14, 0.012]} c="#DDDDDD" />
		<B p={[0.14, h + 0.12, 0]} s={[0.1, 0.06, 0.01]} c="#FFFFFF" />
	</group>
);

export const Bitcoin12_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const rawShot = shotAt(cues, frame);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const idx = SHOTS.indexOf(rawShot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[rawShot]) / Math.max(1, next - cues[rawShot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const s: Shot = ending ? 'origin' : rawShot;
	const fr = ending ? 0 : frame;
	const loc = (sh: Shot) => fr - cues[sh];

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[rawShot];
		const kc = rawShot === 'origin' ? sm((frame - 14) / Math.max(1, cues.empire - 14)) : rawShot === 'discovery' ? sm((frame - at('discovery', 'Genius') + 4) / 14) : rawShot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const hit = at('solution', 'Destroy') + 6;
	const kicks = [at('origin', 'million'), at('portal', 'portal'), at('discovery', 'Genius'), hit, at('twist', 'copy'), at('encounter', 'portal')];
	const punch = ending ? 0 : Math.max(...kicks.map((kf) => pk(frame, kf)));
	const camera = {position: c.p, target: c.t, fov: c.fov - 5 * punch};
	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 90 < 3;

	/* ---- who is where ---- */
	const seatedOther = s === 'mission' || s === 'loop' || s === 'origin'; // the seated you at the laptop
	const showOriginalYou = s === 'portal' || s === 'discovery' || s === 'solution' || s === 'reset' || s === 'twist' || s === 'encounter' || s === 'mission' || s === 'loop';
	const onChair = s === 'origin';
	const deskOn = s === 'origin' || s === 'mission' || s === 'loop';
	const chewShown = s === 'origin' || s === 'empire' || s === 'control' || s === 'portal' || (s === 'solution' && fr < at('solution', 'disappears') + 8) || (s === 'loop' && fr >= at('loop', 'whisper') + 4);
	const chewScale = s === 'empire' ? 0.95 : s === 'control' ? 1.25 : s === 'solution' ? 1.2 * (1 - sm((fr - at('solution', 'disappears')) / 8)) : s === 'loop' ? sm((fr - at('loop', 'whisper') - 4) / 8) : s === 'portal' ? 1.2 : 1;
	const chewPos: Vec3 = s === 'empire' ? [0, 0.7, -2.2] : s === 'control' ? [0, 0.8, -2.3] : s === 'portal' ? [0.95, 0.6, -2.2] : s === 'solution' ? [0.6, 0.6, -2.3] : CH;
	const chewFace = s === 'portal' || s === 'solution' ? 'worried' : 'smug';

	/* ---- hero pose ---- */
	let heroPos: Vec3 = [YOU[0], 0, YOU[2]];
	let heroPose: Pose = POSES.sit;
	let heroExpr: Expression = 'happy';
	let heroShown = true;
	let heroY = 0.5;
	if (s === 'empire') { heroShown = false; }
	if (s === 'control') { heroShown = false; }
	if (s === 'portal') { heroPos = [-0.55, 0, -1.5]; heroY = 0; heroPose = POSES.shocked; heroExpr = 'shocked'; }
	if (s === 'discovery') { heroPos = [-0.55, 0, -1.7]; heroY = 0; const g = fr >= at('discovery', 'Genius') - 4; heroPose = g ? POSES.smug : POSES.point; heroExpr = g ? 'smug' : 'worried'; }
	if (s === 'solution') { heroPos = [-0.45, 0, -1.4]; heroY = 0; heroPose = POSES.cheer; heroExpr = fr >= hit ? 'shocked' : 'angry'; }
	if (s === 'reset') { heroPos = [-0.1, 0, -1.4]; heroY = 0; heroPose = POSES.stand; heroExpr = 'neutral'; }
	if (s === 'twist') { heroPos = [-0.5, 0, -1.4]; heroY = 0; heroPose = POSES.worried; heroExpr = 'shocked'; }
	if (s === 'encounter') { heroPos = [0.25, 0, -1.4]; heroY = 0; heroPose = POSES.give; heroExpr = 'happy'; }
	if (s === 'mission') { heroPos = [0.6, 0, -1.4]; heroY = 0; heroPose = POSES.point; heroExpr = 'smug'; }
	if (s === 'loop') { heroPos = [0.6, 0, -1.4]; heroY = 0; heroPose = POSES.point; heroExpr = 'neutral'; heroShown = fr < at('loop', 'whisper') - 2; }
	if (s === 'origin') { heroPose = mixPose(POSES.sit, POSES.sit, 0); }

	/* the seated you (the other you) */
	const otherShown = s === 'origin' || s === 'mission' || s === 'loop' || (s === 'encounter' && fr >= at('encounter', 'stumbles'));
	const stumble = s === 'encounter' ? sm((fr - at('encounter', 'stumbles')) / 14) : 1;
	const otherPos: Vec3 = s === 'encounter' ? [lerp(-1.4, -0.5, stumble), 0, lerp(-1.6, -1.4, stumble)] : [YOU[0], 0, YOU[2]];
	const otherSeated = s === 'origin' || s === 'mission' || s === 'loop';
	const otherPose: Pose = otherSeated ? POSES.sit : mixPose(POSES.worried, POSES.stand, stumble);
	const otherExpr: Expression = s === 'loop' ? 'neutral' : s === 'mission' ? 'worried' : s === 'encounter' ? 'shocked' : 'happy';

	/* portal ring */
	const ringOn = s === 'portal' || s === 'encounter';
	const ringR = s === 'portal' ? 1.15 * sm((fr - at('portal', 'portal') + 4) / 14) : s === 'encounter' ? 0.55 * sm((fr - at('encounter', 'portal') + 6) / 10) * (1 - sm((fr - at('encounter', 'idea') - 6) / 10)) : 0;
	const ringPos: Vec3 = s === 'portal' ? [0.0, 1.4, -2.3] : [-1.5, 1.0, -1.7];

	/* grid of tiny yous + goats inside the portal */
	const gridShown = s === 'portal';
	const gridN = Math.min(24, Math.floor(Math.max(0, fr - at('portal', 'universe') + 2) * 1.6));
	const grid: React.ReactNode[] = [];
	if (gridShown) {
		for (let i = 0; i < gridN; i++) {
			const gx = -0.7 + (i % 6) * 0.28;
			const gy = 1.9 - Math.floor(i / 6) * 0.3;
			grid.push(
				<group key={i} position={[gx * 0.62, gy - 0.45, -2.15]}>
					<B p={[0, 0, 0]} s={[0.1, 0.12, 0.05]} c={i % 2 ? '#F5C518' : '#F4F1EA'} />
					<B p={[0, 0.1, 0]} s={[0.08, 0.08, 0.05]} c={i % 2 ? '#F2CDB0' : '#F4F1EA'} />
				</group>,
			);
		}
	}

	/* genesis block + shards */
	const cubeOn = s === 'discovery' || (s === 'solution' && fr < hit) || (s === 'twist' && false);
	const cubeScale = s === 'discovery' ? sm((fr - cues.discovery) / 8) : 1;
	const cubeSpin = fr * 0.05;
	const shards: React.ReactNode[] = [];
	if (s === 'solution' && fr >= hit) {
		const t0 = fr - hit;
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * 6.28;
			const sp = 0.6 + random(`sh${i}`) * 0.8;
			shards.push(<Glow key={i} p={[Math.cos(a) * sp * t0 * 0.025, 1.25 + Math.sin(a) * sp * t0 * 0.02 - t0 * t0 * 0.0016, -1.9 + (random(`sz${i}`) - 0.5) * 0.4]} s={[0.06, 0.06, 0.06]} c="#FFD84A" r={[t0 * 0.2 + i, i, 0]} i={1.3} />);
		}
	}
	const copyOn = s === 'twist';
	const copyScale = sm((fr - at('twist', 'copy') + 2) / 8);
	const shadowRise = s === 'twist' ? sm((fr - at('twist', 'copy')) / 22) : 0;
	const hammerAng = s === 'solution' ? lerp(1.3, -0.4, sm((fr - hit + 6) / 6)) : 1.3;

	/* red wasteland */
	const wasteland = s === 'control';
	const empire = s === 'empire';
	const gold = s === 'empire' && fr >= at('empire', 'government');

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('office', wasteland ? 'night' : 'day')} sky={wasteland ? '#5A1414' : '#BFE3F2'} floor={0}>
			<RoomShell w={5.6} d={5} h={3.0} floor={tm('btfloor', tileTex('#6B4A2E', '#7C5836', '#5A3D24', 8, 6))} wall={tm('btwall', speckTex(wasteland ? '#5A2222' : '#D9E4EE', 0.03))} lower={tm('btlow', speckTex(wasteland ? '#3A1010' : '#35527A', 0.03))} trim="#FFFFFF" />
			{/* desk, chair, laptop */}
			{deskOn ? (<group>
			<B p={[-0.5, 0.7, -1.6]} s={[1.7, 0.06, 0.7]} c="#8B5A35" />
			<B p={[-1.25, 0.35, -1.6]} s={[0.06, 0.7, 0.6]} c="#6F4526" />
			<B p={[0.25, 0.35, -1.6]} s={[0.06, 0.7, 0.6]} c="#6F4526" />
			<B p={[YOU[0], 0.28, YOU[2]]} s={[0.6, 0.5, 0.6]} c="#2A2D33" />
			<Laptop p={[-1.0, 0.74, -1.55]} label={s === 'origin' ? 'BTC  $1' : 'BTC'} />
			</group>) : null}
			{/* Chewbert + coins */}
			{s === 'origin' || s === 'loop' ? <Pile p={[0.35, 0.0, -2.15]} n={s === 'loop' ? Math.floor(22 * sm((fr - at('loop', 'whisper')) / 10)) : 22} /> : null}
			{s === 'origin' ? <B p={[CH[0], 0.3, CH[2]]} s={[0.7, 0.6, 0.6]} c="#9B6B3E" /> : null}
			{s === 'loop' ? <B p={[CH[0], 0.3, CH[2]]} s={[0.7 * chewScale, 0.6 * chewScale, 0.6 * chewScale]} c="#9B6B3E" /> : null}
			{(empire || wasteland) ? <B p={[0, 0.35, -2.1]} s={[1.1, 0.7, 0.8]} c={GOLD} /> : null}
			{chewShown ? (
				<group position={chewPos} rotation={[0, s === 'origin' || s === 'loop' ? -0.5 : 0, 0]} scale={chewScale}>
					<Chewbert frame={edge ? 36 : frame + 36} chewing={false} face={chewFace as 'smug'} />
				</group>
			) : null}
			{/* miniature countries */}
			{empire ? (
				<group position={[0, 0, -0.9]}>
					{[-0.9, -0.55, -0.2, 0.15, 0.5, 0.85].map((x, i) => (
						<Tower key={i} p={[x, 0, (i % 2) * 0.2]} h={0.3 + (i % 3) * 0.12} c={gold ? GOLD : ['#3E7CB1', '#C8102E', '#27AE60', '#8E44AD', '#E67E22', '#16A085'][i]!} sign={i % 2 === 0 ? 'BANK' : undefined} />
					))}
				</group>
			) : null}
			{/* chewbert-branded wasteland */}
			{wasteland ? (
				<group>
					{Array.from({length: 9}).map((_, i) => (
						<group key={i} position={[-1.8 + i * 0.45, 0, -0.9 - (i % 3) * 0.35]} rotation={[0, 0, (random(`wt${i}`) - 0.5) * 0.3]}>
							<B p={[0, 0.3 + (i % 4) * 0.12, 0]} s={[0.32, 0.6 + (i % 4) * 0.24, 0.3]} c="#2A1A1A" />
							<Sign p={[0, 0.3 + (i % 4) * 0.12, 0.155]} w={0.28} h={0.08} text="CHEW" lit opts={{fg: '#FF3B3B', bg: 'transparent', face: 'sans', weight: 900}} res={64} />
						</group>
					))}
					<pointLight position={[0, 2.0, 0.5]} intensity={3.0} distance={7} decay={1.3} color="#FF3B3B" />
				</group>
			) : null}
			{ringOn ? <Ring p={ringPos} r={ringR} spin={fr * 0.1} /> : null}
			{grid}
			{cubeOn ? (
				<group position={[0, 0, -1.9]}>
					<B p={[0, 0.5, 0]} s={[0.3, 1.0, 0.3]} c="#3A3F4A" />
					<Glow p={[0, 1.25, 0]} s={[0.26 * cubeScale, 0.26 * cubeScale, 0.26 * cubeScale]} c="#FFD84A" r={[0.5, cubeSpin, 0.3]} i={2.2} />
					<pointLight position={[0, 1.4, 0.4]} intensity={2.4} distance={4} decay={1.5} color="#FFD84A" />
				</group>
			) : null}
			{shards}
			{s === 'solution' && fr < hit + 12 ? <group position={[-0.1, 1.15, -1.5]}><Hammer ang={hammerAng} /></group> : null}
			{copyOn ? (
				<group>
					<group position={[0.55, 0, -1.9]} scale={copyScale}>
						<B p={[0, 0.5, 0]} s={[0.3, 1.0, 0.3]} c="#3A3F4A" />
						<Glow p={[0, 1.25, 0]} s={[0.26, 0.26, 0.26]} c="#FFD84A" r={[0.5, fr * 0.05, 0.3]} i={2.2} />
						<pointLight position={[0, 1.4, 0.4]} intensity={2.4} distance={4} decay={1.5} color="#FFD84A" />
					</group>
					{/* Chewbert's shadow rises behind you */}
					<group position={[0.9, -0.6 + shadowRise * 1.5, -2.3]} scale={1.8}>
						<B p={[0, 0.4, 0]} s={[0.5, 0.7, 0.3]} c="#0B0B0F" />
						<B p={[0, 0.9, 0.05]} s={[0.34, 0.34, 0.3]} c="#0B0B0F" />
						<B p={[-0.14, 1.12, 0.05]} s={[0.05, 0.22, 0.05]} c="#0B0B0F" r={[0, 0, 0.3]} />
						<B p={[0.14, 1.12, 0.05]} s={[0.05, 0.22, 0.05]} c="#0B0B0F" r={[0, 0, -0.3]} />
						<Glow p={[-0.07, 0.92, 0.22]} s={[0.05, 0.03, 0.02]} c="#FF2020" i={3} />
						<Glow p={[0.07, 0.92, 0.22]} s={[0.05, 0.03, 0.02]} c="#FF2020" i={3} />
					</group>
				</group>
			) : null}
			{showOriginalYou && heroShown ? (
				<group position={[0, heroY, 0]}>
					<Character {...HERO} hair="short" position={heroPos} facing={s === 'mission' || s === 'loop' ? -0.8 : s === 'encounter' ? -0.5 : 0.1} pose={heroPose} expression={heroExpr} blink={blink} />
				</group>
			) : null}
			{onChair && !ending ? null : null}
			{(onChair || ending) ? (
				<group position={[0, 0.5, 0]}>
					<Character {...HERO} hair="short" position={[YOU[0], 0, YOU[2]]} facing={0.1} pose={POSES.sit} expression="happy" blink={blink} />
				</group>
			) : null}
			{!onChair && otherShown && !ending ? (
				<group position={[0, otherSeated ? 0.5 : 0, 0]}>
					<Character {...HERO} hair="short" position={otherPos} facing={otherSeated ? 0.1 : 0.4} pose={otherPose} expression={otherExpr} blink={blink} />
				</group>
			) : null}
			<RoomLight mood={wasteland ? 'night' : 'day'} />
			<pointLight position={[0, 2.6, 0.5]} intensity={2.0} distance={6} decay={1.4} color="#FFF4E0" />
		</Stage3D>
	);
};
