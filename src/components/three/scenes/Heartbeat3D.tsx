/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Heart Skips a Beat." Made-up characters/insurer. Living room horror-movie
 * night, Chewbert the insurance agent, a ten-story roller coaster over the city, a $90M medical bill at the top, an
 * ambulance, and the BEEP back to frame 0. Keyed to samples/heartbeat/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, type Expression, type Pose} from '../kit/Characters3D';
import {B, LivingRoom} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Briefcase} from '../kit/Money3D';
import {Invoice} from '../kit/Friend3D';
import {City, CITY_STAGE, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'movies', 'scares', 'agent', 'coaster', 'bill', 'attack', 'loop'] as const;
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

const O: Vec3 = [8, 0, 20];
const H = 4.2;
const off = (x: number, y: number, z: number): Vec3 => [O[0] + x, O[1] + y, O[2] + z];
const SEAT = off(-0.6, 0, -1.7);
const TVSCREEN = off(2.69, 1.05, -0.6);

/** Roller coaster along x at z = CZ; one big ten-story hill peaking at PX. */
const CZ = 36;
const PX = 10;
const trackY = (x: number) => 1.5 + 30 * Math.exp(-Math.pow((x - PX) / 20, 2));
const Coaster: React.FC = () => {
	const segs: React.ReactNode[] = [];
	for (let x = -50; x < 70; x += 2) {
		const y0 = trackY(x);
		const y1 = trackY(x + 2);
		const a = Math.atan2(y1 - y0, 2);
		const len = Math.hypot(2, y1 - y0) + 0.05;
		for (const dz of [-0.55, 0.55]) segs.push(<B key={`r${x}${dz}`} p={[x + 1, (y0 + y1) / 2, CZ + dz]} s={[len, 0.14, 0.14]} r={[0, 0, a]} c="#E53935" />);
		segs.push(<B key={`t${x}`} p={[x + 1, (y0 + y1) / 2 - 0.08, CZ]} s={[0.18, 0.08, 1.3]} r={[0, 0, a]} c="#5A3A22" />);
		if (x % 6 === 0) {
			for (const dz of [-0.55, 0.55]) segs.push(<B key={`s${x}${dz}`} p={[x, y0 / 2, CZ + dz]} s={[0.18, y0, 0.18]} c="#F2F2F2" />);
			if (y0 > 6) segs.push(<B key={`x${x}`} p={[x, y0 / 2, CZ]} s={[0.1, 0.1, 1.2]} c="#F2F2F2" />);
		}
	}
	return <group>{segs}</group>;
};
const Cart: React.FC<{x: number; children?: React.ReactNode}> = ({x, children}) => {
	const y = trackY(x);
	const a = Math.atan2(trackY(x + 0.5) - trackY(x - 0.5), 1);
	return (
		<group position={[x, y + 0.15, CZ]} rotation={[0, 0, a]}>
			<B p={[0, 0.35, 0]} s={[2.4, 0.6, 1.4]} c="#2F80ED" />
			<B p={[1.25, 0.55, 0]} s={[0.15, 0.9, 1.4]} c="#E53935" />
			<B p={[0.2, 0.95, 0]} s={[0.1, 0.5, 1.3]} c="#222222" />
			{children}
		</group>
	);
};
/** Ambulance interior: white box with a stretcher, blue/red light bar. */
const AMB: Vec3 = [-60, 0, 70];
const Ambulance: React.FC<{frame: number}> = ({frame}) => {
	const pulse = 0.5 + 0.5 * Math.sin(frame * 0.35);
	return (
		<group position={AMB}>
			<B p={[0, -0.05, 0]} s={[2.6, 0.1, 5]} c="#B9C3CC" />
			<B p={[0, 2.3, 0]} s={[2.6, 0.1, 5]} c="#F4F6F8" />
			{[-1, 1].map((s) => <B key={s} p={[s * 1.3, 1.15, 0]} s={[0.1, 2.4, 5]} c="#EEF1F4" />)}
			<B p={[0, 1.15, -2.5]} s={[2.6, 2.4, 0.1]} c="#E6EAEE" />
			<B p={[-1.2, 1.4, -0.5]} s={[0.1, 0.5, 2.6]} c="#2F80ED" />
			<B p={[0.2, 0.45, 0]} s={[0.9, 0.12, 2.6]} c="#2B2B33" />
			<B p={[0.2, 0.58, 0]} s={[0.85, 0.1, 2.5]} c="#E9EEF2" />
			<B p={[0.2, 0.68, -1.05]} s={[0.6, 0.12, 0.35]} c="#FFFFFF" />
			<mesh position={[-0.5, 2.22, -1]}><boxGeometry args={[0.5, 0.08, 0.2]} /><meshStandardMaterial color="#FF3B3B" emissive="#FF3B3B" emissiveIntensity={0.6 + 1.4 * pulse} /></mesh>
			<mesh position={[0.5, 2.22, -1]}><boxGeometry args={[0.5, 0.08, 0.2]} /><meshStandardMaterial color="#2F80ED" emissive="#2F80ED" emissiveIntensity={0.6 + 1.4 * (1 - pulse)} /></mesh>
			<pointLight position={[0, 2, 0]} intensity={4} distance={6} color={pulse > 0.5 ? '#FF6B6B' : '#6BA8FF'} />
		</group>
	);
};

export const Heartbeat3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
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
	const at = (s: string, w: string, n = 0) => cueOf(tl, s, w, n) + 2;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9));
	const jump = (c: number) => (fr >= c ? Math.exp(-(fr - c) / 5) * Math.min(1, (fr - c + 1) / 2) : 0);

	let camera: Cam;
	let you: React.ReactNode = null;
	let extra: React.ReactNode = null;
	let expr: Expression = 'happy';
	let pose: Pose = POSES.sit;
	const indoor = shot === 'hook' || shot === 'movies' || shot === 'scares' || shot === 'agent';
	const amb = shot === 'attack' || shot === 'loop';
	const scary = shot === 'hook' || shot === 'scares';
	const tv = (
		<group position={TVSCREEN} rotation={[0, -Math.PI / 2, 0]}>
			<Sign w={1.4} h={0.76} text={scary ? 'BOO!' : 'HAUNTED 4'} lit opts={{fg: scary ? '#FF2A2A' : '#9AA4B2', bg: '#050507', face: 'sans', weight: 900}} res={200} />
		</group>
	);

	if (indoor) {
		let lift = 0;
		if (shot === 'hook') { lift = 0.25 * Math.exp(-fr / 6); expr = 'shocked'; pose = POSES.panic; }
		if (shot === 'movies') { expr = fr >= at('movies', 'All') ? 'happy' : 'smug'; }
		if (shot === 'scares') {
			const j = Math.max(jump(at('scares', 'Jumpscare')), jump(at('scares', 'Jumpscare', 1)));
			lift = 0.6 * j;
			expr = j > 0.15 ? 'shocked' : 'happy';
			pose = j > 0.15 ? POSES.panic : POSES.cheer;
		}
		if (shot === 'agent') { expr = fr >= at('agent', 'Chewbert') ? 'worried' : 'happy'; pose = POSES.sit; }
		you = <Character {...HERO} position={[SEAT[0], SEAT[1] + lift, SEAT[2]]} facing={0.35} pose={pose} expression={expr} blink={blink} talk={mouth * 0.6} />;
		extra = (
			<>
				{tv}
				{Array.from({length: shot === 'hook' || shot === 'scares' ? 14 : 0}, (_, i) => (
					<mesh key={i} position={[SEAT[0] + Math.cos(i * 2.4) * 0.6, 1.4 + (i % 5) * 0.18 + 0.4 * Math.sin(fr * 0.08 + i), SEAT[2] + 0.4 + Math.sin(i * 1.3) * 0.4]}><icosahedronGeometry args={[0.05, 0]} /><meshStandardMaterial color="#FFF3C4" /></mesh>
				))}
				{shot === 'agent' ? (
					<group position={off(lerp(3.2, 1.2, sm((fr - at('agent', 'Chewbert') + 6) / 8)), 0, 0.8)} rotation={[0, -Math.PI / 2 - 0.4, 0]} scale={1.3}>
						<Chewbert frame={fr} chewing face="smug" />
						<group position={[0.35, 0.45, 0.35]} rotation={[0, Math.PI / 2, 0]}><Briefcase open={0} cash={false} symbol="$" scale={0.6} /></group>
					</group>
				) : null}
			</>
		);
		if (shot === 'hook') camera = snapZoom(cam(off(1.0, 1.5, 1.5), off(-0.6, 1.25, -1.7), 60), fr, 0, 0.85, 6);
		else if (shot === 'movies') camera = cam(off(1.6, 1.8, 2.2), off(-0.2, 0.9, -1.2), lerp(56, 50, k));
		else if (shot === 'scares') {
			const tvShot = (fr >= at('scares', 'Jumpscare') - 6 && fr < at('scares', 'Jumpscare')) || (fr >= at('scares', 'Jumpscare', 1) - 6 && fr < at('scares', 'Jumpscare', 1));
			camera = tvShot ? cam(off(0.6, 1.1, -1.2), TVSCREEN, 40) : cam(off(0.8, 1.2, 0.8), off(-0.6, 1.0, -1.7), 46);
			camera = impact(camera, fr, at('scares', 'Jumpscare'), 0.8, 10);
			camera = impact(camera, fr, at('scares', 'Jumpscare', 1), 0.8, 10);
		} else camera = snapZoom(cam(off(1.4, 1.8, 2.8), off(0.6, 0.8, -0.6), 56), fr, at('agent', 'Chewbert'), 0.8, 4);
		camera = handheld(camera, fr, 0.5, 1);
	} else if (shot === 'coaster' || shot === 'bill') {
		const x = shot === 'coaster' ? lerp(-30, PX - 0.6, sm(k * 1.05)) : PX;
		const billIn = shot === 'bill' ? sm((fr - at('bill', 'medical') + 6) / 8) : 0;
		const shocked = shot === 'bill' && fr >= at('bill', 'Ninety');
		extra = (
			<>
				<Coaster />
				<Cart x={x}>
					<Character {...HERO} position={[-0.3, 0.1, 0.3]} facing={Math.PI / 2 - 0.3} pose={shot === 'bill' && billIn > 0.5 ? POSES.holdMoney : POSES.sit} expression={shocked ? 'shocked' : shot === 'coaster' ? 'neutral' : 'worried'} blink={blink} talk={mouth * 0.5} />
					<group position={[-0.3, 0.6, -0.35]} rotation={[0, Math.PI / 2, 0]} scale={1.1}><Chewbert frame={fr} chewing face="smug" /></group>
					{shot === 'bill' ? <group position={[0.15, 1.3 + 0.2 * billIn, 0.3]} rotation={[0, Math.PI / 2 - 0.2, 0]} scale={0.2 + billIn}><Invoice title="MEDICAL BILL" item="YOUR HEART" amount={fr >= at('bill', 'Ninety') ? '$90,000,000' : '...'} scale={1.6} /></group> : null}
				</Cart>
			</>
		);
		const y = trackY(x);
		if (shot === 'coaster') camera = cam([x + 5, y + 6, CZ + 11], [x, y + 0.6, CZ], lerp(55, 46, k));
		else camera = snapZoom(cam([PX + 2.2, y + 2.3, CZ + 3.2], [PX - 0.2, y + 1.3, CZ], 50), fr, at('bill', 'Ninety'), 0.75, 4);
		camera = handheld(camera, fr, 0.7, 2);
	} else {
		/* ambulance */
		const skip = shot === 'loop' ? jump(at('loop', 'skips')) : 0;
		you = <group position={[AMB[0] + 0.2, 0.62 + 0.4 * skip, AMB[2] + 0.2]} rotation={[-Math.PI / 2, 0, 0]}><Character {...HERO} position={[0, 0, 0]} facing={0} pose={POSES.stand} expression={shot === 'loop' && skip > 0.1 ? 'shocked' : 'worried'} blink={blink} talk={mouth * 0.5} /></group>;
		extra = (
			<>
				<Ambulance frame={fr} />
				<group position={[AMB[0] - 0.8, 0.05, AMB[2] - 0.6]} rotation={[0, Math.PI / 2, 0]} scale={1.2}><Chewbert frame={fr} chewing face="smug" /></group>
			</>
		);
		camera = shot === 'attack' ? cam([AMB[0] + 0.9, 1.7, AMB[2] + 2.3], [AMB[0], 0.8, AMB[2] - 0.4], 60) : snapZoom(cam([AMB[0] + 0.6, 1.5, AMB[2] - 0.2], [AMB[0] + 0.2, 0.8, AMB[2] - 1.2], 50), fr, at('loop', 'skips'), 0.7, 4);
		camera = handheld(camera, fr, 0.9, 3);
	}

	const dimmed = indoor || amb;
	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...CITY_STAGE} {...(dimmed ? {dim: 0.45, envIntensity: 0.3, polish: {bloom: 0.12, vignette: 0.35, grain: 0.2, grade: 0.45}} : {})}>
			<City frame={fr} />
			{indoor ? <group position={O}><LivingRoom mood="evening" frame={fr} tv={false} /></group> : null}
			{indoor ? <B p={off(0, H + 0.06, 0)} s={[6, 0.12, 5]} c="#EFE7D8" /> : null}
			{you}
			{extra}
		</Stage3D>
	);
};
