/**
 * FICTIONAL 3D comedy: Money Mistakes "You Put a Toll Revolving Door at a Marathon." Made-up characters only.
 * A glass revolving door on the marathon start line (the city highway), a crowd of runners crammed through it,
 * quarters shooting into your bucket, the door powering the city, Chewbert the grid inspector jamming a broom in,
 * the door taking off like a helicopter, cash raining on Chewbert's lawn, and the door landing back = frame 0.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, type Expression, type Pose} from '../kit/Characters3D';
import {B} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {MoneyRain} from '../kit/Money3D';
import {City, CITY_STAGE, type Cam} from '../kit/City3D';
import {handheld, impact, opener, snapZoom, toStage} from '../kit/CameraFX';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'runners', 'power', 'agent', 'broom', 'launch', 'lawn', 'loop'] as const;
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

const DOOR: Vec3 = [0, 0, 7];
const YOU: Vec3 = [3.1, 0, 10.2];
const BUCKET: Vec3 = [2.3, 0, 10.7];
const LAWN: Vec3 = [30, 0, 26];
const R = 1.7;

/* ───────── crowd of runners (instanced) ───────── */
const SHIRTS = ['#E53935', '#1E88E5', '#43A047', '#FDD835', '#8E24AA', '#FB8C00', '#00ACC1', '#F4F1EA', '#EC407A'];
const SKIN = ['#F1C9A5', '#D9A47A', '#A8714A', '#7A4B2E', '#E8B892'];
const NCROWD = 360;
const crowdPos = (i: number): [number, number] => {
	const row = Math.floor(i / 24);
	const col = i % 24;
	return [-3.2 - row * 1.05 - random(`rx${i}`) * 0.5, 1.4 + col * 0.6 + (random(`rz${i}`) - 0.5) * 0.3];
};
const Crowd: React.FC<{frame: number; door: Vec3; ang: number; inDoor: boolean}> = ({frame, door, ang, inDoor}) => {
	const shirt = useRef<THREE.InstancedMesh>(null);
	const legs = useRef<THREE.InstancedMesh>(null);
	const head = useRef<THREE.InstancedMesh>(null);
	const geos = useMemo(() => ({
		shirt: new THREE.BoxGeometry(0.48, 0.62, 0.3).translate(0, 1.12, 0),
		legs: new THREE.BoxGeometry(0.4, 0.8, 0.26).translate(0, 0.4, 0),
		head: new THREE.BoxGeometry(0.32, 0.34, 0.32).translate(0, 1.62, 0),
	}), []);
	const mats = useMemo(() => ({
		shirt: new THREE.MeshStandardMaterial({roughness: 0.8}),
		legs: new THREE.MeshStandardMaterial({color: '#2B2F3A', roughness: 0.9}),
		head: new THREE.MeshStandardMaterial({roughness: 0.8}),
	}), []);
	const N = NCROWD + 8;
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const e = new THREE.Euler();
		const c = new THREE.Color();
		for (let i = 0; i < N; i++) {
			let x: number, z: number, y = 0, ry = -Math.PI / 2;
			if (i < NCROWD) {
				[x, z] = crowdPos(i);
				const push = Math.max(0, 1 - Math.abs(z - door[2]) / 7) * 1.2;
				x += push * (1 - Math.min(1, (-x - 3) / 25));
				y = Math.abs(Math.sin(frame * 0.5 + i * 1.7)) * 0.12;
				ry += (random(`ry${i}`) - 0.5) * 0.5;
			} else {
				if (!inDoor) { m.makeScale(0, 0, 0); for (const r of [shirt, legs, head]) r.current?.setMatrixAt(i, m); continue; }
				const j = i - NCROWD;
				const a = ang + (j % 4) * (Math.PI / 2) + Math.PI / 4;
				const rr = j < 4 ? 0.75 : 1.25;
				x = door[0] + Math.cos(a) * rr;
				z = door[2] + Math.sin(a) * rr;
				y = door[1];
				ry = -a;
			}
			e.set(0, ry, 0);
			q.setFromEuler(e);
			m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
			shirt.current!.setMatrixAt(i, m);
			legs.current!.setMatrixAt(i, m);
			head.current!.setMatrixAt(i, m);
			shirt.current!.setColorAt(i, c.set(SHIRTS[Math.floor(random(`sh${i}`) * SHIRTS.length)]!));
			head.current!.setColorAt(i, c.set(SKIN[Math.floor(random(`sk${i}`) * SKIN.length)]!));
		}
		for (const r of [shirt, legs, head]) { r.current!.instanceMatrix.needsUpdate = true; if (r.current!.instanceColor) r.current!.instanceColor.needsUpdate = true; }
	});
	return (
		<group>
			<instancedMesh ref={shirt} args={[geos.shirt, mats.shirt, N]} castShadow frustumCulled={false} userData={{noOcclude: true}} />
			<instancedMesh ref={legs} args={[geos.legs, mats.legs, N]} frustumCulled={false} userData={{noOcclude: true}} />
			<instancedMesh ref={head} args={[geos.head, mats.head, N]} frustumCulled={false} userData={{noOcclude: true}} />
		</group>
	);
};

/* ───────── the revolving door ───────── */
const glass = new THREE.MeshStandardMaterial({color: '#BFE6FF', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide});
const Door: React.FC<{p: Vec3; ang: number; tilt?: number; sparks?: number; frame: number; bills?: boolean}> = ({p, ang, tilt = 0, sparks = 0, frame, bills}) => (
	<group position={p} rotation={[tilt, 0, tilt * 0.6]}>
		<mesh position={[0, 0.06, 0]} userData={{noOcclude: true}}><cylinderGeometry args={[R + 0.15, R + 0.15, 0.12, 24]} /><meshStandardMaterial color="#8C939C" metalness={0.7} roughness={0.3} /></mesh>
		<mesh position={[0, 2.75, 0]} userData={{noOcclude: true}}><cylinderGeometry args={[R + 0.2, R + 0.2, 0.35, 24]} /><meshStandardMaterial color="#B8BEC6" metalness={0.8} roughness={0.25} /></mesh>
		{/* curved glass shell, two open quadrants */}
		{[0, Math.PI].map((a) => (
			<mesh key={a} position={[0, 1.4, 0]} rotation={[0, a, 0]} material={glass} userData={{noOcclude: true}}><cylinderGeometry args={[R, R, 2.6, 20, 1, true, 0.5, Math.PI - 1]} /></mesh>
		))}
		<group rotation={[0, ang, 0]}>
			<B p={[0, 1.4, 0]} s={[0.12, 2.6, 0.12]} c="#C9CED6" />
			{[0, 1, 2, 3].map((i) => (
				<group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
					<mesh position={[R / 2, 1.4, 0]} material={glass} userData={{noOcclude: true}}><boxGeometry args={[R - 0.05, 2.5, 0.04]} /></mesh>
					<B p={[R / 2, 2.62, 0]} s={[R - 0.05, 0.06, 0.08]} c="#C9CED6" />
					<B p={[R / 2, 0.2, 0]} s={[R - 0.05, 0.06, 0.08]} c="#C9CED6" />
				</group>
			))}
			{bills ? Array.from({length: 14}, (_, i) => (
				<mesh key={i} position={[Math.cos(i * 1.9) * (0.4 + (i % 4) * 0.3), 0.5 + ((i * 0.37) % 2), Math.sin(i * 1.9) * (0.4 + (i % 4) * 0.3)]} rotation={[i + frame * 0.3, i * 2, 0]}><planeGeometry args={[0.34, 0.16]} /><meshStandardMaterial color="#6FBF5A" side={THREE.DoubleSide} /></mesh>
			)) : null}
		</group>
		{sparks > 0 ? Array.from({length: 16}, (_, i) => {
			const on = random(`sp${i}${Math.floor(frame / 2)}`) < sparks;
			const a = random(`sa${i}${Math.floor(frame / 2)}`) * Math.PI * 2;
			return on ? <mesh key={i} position={[Math.cos(a) * (R + 0.1), 0.3 + random(`sy${i}${frame}`) * 2.4, Math.sin(a) * (R + 0.1)]}><boxGeometry args={[0.05, 0.4, 0.05]} /><meshStandardMaterial color="#9FE8FF" emissive="#7FD8FF" emissiveIntensity={3} /></mesh> : null;
		}) : null}
	</group>
);

const Bucket: React.FC<{p: Vec3; fill: number}> = ({p, fill}) => (
	<group position={p}>
		<mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.28, 0.22, 0.5, 16, 1, true]} /><meshStandardMaterial color="#D0D4DA" side={2} metalness={0.5} roughness={0.4} /></mesh>
		<mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.22, 0.22, 0.02, 16]} /><meshStandardMaterial color="#9AA0A8" /></mesh>
		{fill > 0 ? <mesh position={[0, 0.05 + 0.42 * fill, 0]}><cylinderGeometry args={[0.26, 0.26, 0.04, 16]} /><meshStandardMaterial color="#C9CED6" metalness={0.9} roughness={0.25} /></mesh> : null}
		<group position={[0, 0.75, 0.3]}><Sign w={0.7} h={0.22} text="TOLL 25¢" lit opts={{fg: '#111111', bg: '#FFD400', face: 'sans', weight: 900}} res={120} /></group>
		<B p={[0, 0.5, 0.29]} s={[0.04, 0.5, 0.04]} c="#888888" />
	</group>
);
/** Quarters flying from the door exit into the bucket: one every 2 frames, 9-frame arcs. */
const Coins: React.FC<{frame: number; from: Vec3}> = ({frame, from}) => (
	<group>
		{Array.from({length: 5}, (_, i) => {
			const born = Math.floor(frame / 2) * 2 - i * 2;
			const u = (frame - born) / 9;
			if (u < 0 || u > 1) return null;
			const x = lerp(from[0], BUCKET[0], u);
			const z = lerp(from[2], BUCKET[2], u);
			const y = lerp(from[1], 0.45, u) + Math.sin(u * Math.PI) * 1.4;
			return <mesh key={i} position={[x, y, z]} rotation={[frame * 0.6 + i, i, 0]}><cylinderGeometry args={[0.09, 0.09, 0.02, 14]} /><meshStandardMaterial color="#D9DDE3" metalness={0.9} roughness={0.2} /></mesh>;
		})}
	</group>
);
const Banner: React.FC = () => (
	<group position={[-2.6, 0, 8]}>
		{[-7.2, 7.2].map((z) => <B key={z} p={[0, 2.8, z]} s={[0.25, 5.6, 0.25]} c="#E8E8E8" />)}
		<B p={[0, 5.3, 0]} s={[0.12, 1.1, 14.6]} c="#E53935" />
		<group position={[0.08, 5.3, 0]} rotation={[0, Math.PI / 2, 0]}><Sign w={7} h={1} text="START · CITY MARATHON" lit opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={180} /></group>
	</group>
);
const House: React.FC = () => (
	<group position={LAWN}>
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><planeGeometry args={[16, 12]} /><meshStandardMaterial color="#6DBE4F" /></mesh>
		<B p={[0, 1.7, -4]} s={[7, 3.4, 4]} c="#F2E3C6" />
		{[-1, 1].map((s) => <B key={s} p={[s * 1.8, 3.9, -4]} s={[4.1, 0.2, 4.6]} r={[0, 0, -s * 0.55]} c="#7A4B3A" />)}
		<B p={[0, 1.0, -1.98]} s={[1.0, 2.0, 0.06]} c="#8E5B3A" />
		{Array.from({length: 15}, (_, i) => <B key={i} p={[-7 + i, 0.45, 5.6]} s={[0.12, 0.9, 0.08]} c="#FFFFFF" />)}
		<B p={[0, 0.75, 5.6]} s={[15, 0.08, 0.06]} c="#FFFFFF" />
		<B p={[3, 0.6, 5.2]} s={[0.08, 1.2, 0.08]} c="#666666" />
		<group position={[3, 1.3, 5.2]}><B p={[0, 0, 0]} s={[0.5, 0.35, 0.3]} c="#3E7CB1" /><group position={[0, 0, 0.16]}><Sign w={0.48} h={0.14} text="CHEWBERT" lit opts={{fg: '#FFFFFF', bg: '#3E7CB1', face: 'sans', weight: 900}} res={100} /></group></group>
	</group>
);
const Broom: React.FC<{p: Vec3; r: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		<mesh position={[0, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 2.4, 8]} /><meshStandardMaterial color="#B5834F" /></mesh>
		<B p={[0, -1.3, 0]} s={[0.4, 0.3, 0.12]} c="#E2C26A" />
	</group>
);

export const Revolving3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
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
	const t = fr - cues[shot];
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9)) * 0.6;

	/* door state per shot */
	let doorP: Vec3 = DOOR;
	let ang = fr * 0.32;
	let tilt = 0;
	let sparks = 0;
	let bills = false;
	let inDoor = true;
	let coins = shot === 'hook' || shot === 'runners';
	let fill = Math.min(1, 0.15 + fr * 0.004);
	let rain: React.ReactNode = null;
	if (shot === 'power') { ang = fr * 0.9; sparks = 0.6; coins = fr < at('power', 'millions'); if (fr >= at('power', 'millions')) rain = <group position={[YOU[0], 0, YOU[2]]}><MoneyRain frame={fr} start={at('power', 'millions') - 24} area={{width: 3, depth: 2.4, top: 6}} density={2} fall={26} linger={10} scale={6} /></group>; }
	if (shot === 'agent') { ang = fr * 0.9; sparks = 0.5; }
	if (shot === 'broom') { const j = at('broom', 'jams'); ang = fr < j ? fr * 0.9 : j * 0.9 + Math.sin((fr - j) * 1.6) * 0.04; sparks = fr >= j ? 1 : 0.4; tilt = fr >= j ? Math.sin((fr - j) * 2.1) * 0.03 : 0; }
	if (shot === 'launch') {
		const up = sm(k * 1.1);
		doorP = [lerp(DOOR[0], DOOR[0] + 6, up), Math.pow(k, 1.6) * 30, lerp(DOOR[2], DOOR[2] + 5, up)];
		ang = fr * 1.6;
		sparks = 0.5;
		bills = true;
		tilt = 0.12 * Math.sin(fr * 0.3);
		fill = 0;
	}
	if (shot === 'lawn') {
		doorP = [lerp(LAWN[0] - 8, LAWN[0] + 4, k), 16, lerp(LAWN[2] - 4, LAWN[2], k)];
		ang = fr * 1.6;
		tilt = 0.25;
		bills = true;
		fill = 0;
		rain = <group position={[LAWN[0], 0, LAWN[2] + 1]}><MoneyRain frame={fr} start={cues.lawn - 20} area={{width: 12, depth: 8, top: 15}} density={5} fall={34} linger={40} scale={9} /></group>;
	}
	if (shot === 'loop') {
		const land = Math.min(1, k / 0.62);
		doorP = [DOOR[0], lerp(24, 0, ease.in(land)), DOOR[2]];
		ang = fr * (land < 1 ? 1.2 : 0.32);
		fill = 0;
		coins = land >= 1;
		tilt = land < 1 ? 0.08 * Math.sin(fr * 0.4) : 0;
	}
	if (shot === 'runners' || shot === 'hook') inDoor = true;

	/* you */
	let pose: Pose = POSES.holdMoney;
	let expr: Expression = 'happy';
	if (shot === 'runners') { pose = POSES.cheer; expr = 'happy'; }
	if (shot === 'power') { pose = fr >= at('power', 'millions') ? POSES.cheer : POSES.shocked; expr = fr >= at('power', 'millions') ? 'happy' : 'shocked'; }
	if (shot === 'agent') { pose = POSES.stand; expr = fr >= at('agent', 'Chewbert') ? 'worried' : 'smug'; }
	if (shot === 'broom') { pose = POSES.shocked; expr = 'shocked'; }
	if (shot === 'launch') { pose = POSES.panic; expr = 'shocked'; }
	if (shot === 'loop') { pose = k > 0.62 ? POSES.shocked : POSES.worried; expr = k > 0.62 ? 'shocked' : 'worried'; }
	const you = <Character {...HERO} position={YOU} facing={shot === 'launch' ? 0.45 : 0.75} pose={pose} expression={expr} blink={blink} talk={mouth} />;

	/* Chewbert in rubber boots with a broom */
	const chewOn = (shot === 'agent' && fr >= at('agent', 'Chewbert') - 6) || shot === 'broom' || shot === 'launch';
	const walkIn = shot === 'agent' ? sm((fr - at('agent', 'Chewbert') + 6) / 10) : 1;
	const CH: Vec3 = [lerp(10, 3.4, walkIn), 0, 6.3];
	const chew = chewOn ? (
		<group position={CH} rotation={[0, -Math.PI / 2 - 0.5, 0]} scale={1.25}>
			<Chewbert frame={fr} chewing face={shot === 'launch' ? 'shocked' : 'smug'} walk={shot === 'agent' && walkIn < 1 ? fr * 0.3 : 0} />
			{[[-0.12, 0.25], [0.12, 0.25], [-0.12, -0.25], [0.12, -0.25]].map(([x, z], i) => <B key={i} p={[x!, 0.09, z!]} s={[0.13, 0.18, 0.13]} c="#1C1C1C" />)}
		</group>
	) : null;
	const broomJ = shot === 'broom' ? sm((fr - at('broom', 'jams') + 5) / 5) : 0;
	const broom = shot === 'agent' && chewOn ? <Broom p={[CH[0] - 0.4, 1.3, CH[2] + 0.1]} r={[0, 0, 0.3]} /> : shot === 'broom' ? <Broom p={[lerp(CH[0] - 0.4, 1.9, broomJ), 1.2, lerp(CH[2] + 0.1, 6.7, broomJ)]} r={[0, 0.6, lerp(0.3, 1.25, broomJ)]} /> : null;

	/* cameras */
	let camera: Cam;
	const doorTop: Vec3 = [doorP[0], doorP[1] + 1.4, doorP[2]];
	if (shot === 'hook') {
		camera = opener('push', YOU, fr, {yaw: 0.55, dist: 6.5, height: 0.8, look: 1.35, fov: 52, dur: 18});
		camera = {...camera, t: [lerp(YOU[0], DOOR[0] + 1, Math.min(1, fr / 16)), camera.t[1], lerp(YOU[2], DOOR[2] + 1.2, Math.min(1, fr / 16))]};
	} else if (shot === 'runners') camera = cam([lerp(-6, -14, k), 11, 22], [-14, 0, 8], 52);
	else if (shot === 'power') camera = fr < at('power', 'millions') ? cam([16, 16, 30], [-3, 0, -6], 55) : snapZoom(cam([6, 2.0, 15], [YOU[0], 1.3, YOU[2]], 50), fr, at('power', 'millions'), 0.85, 4);
	else if (shot === 'agent') camera = snapZoom(cam([7, 1.6, 12], [3, 1.0, 6], 54), fr, at('agent', 'Chewbert'), 0.8, 4);
	else if (shot === 'broom') camera = impact(cam([6.5, 1.8, 11.5], [2.2, 1.1, 6.4], 50), fr, at('broom', 'jams'), 1.3, 14);
	else if (shot === 'launch') camera = cam([6, 1.2, 16], doorTop, lerp(55, 62, k));
	else if (shot === 'lawn') camera = cam([LAWN[0] - 4, 9, LAWN[2] + 20], [LAWN[0], 4, LAWN[2] - 1], 55);
	else camera = impact(cam([6.5, 2.4, 15], [DOOR[0] + 0.5, lerp(5, 1.3, Math.min(1, k / 0.62)), DOOR[2]], 54), fr, cues.loop + Math.round((next - cues.loop) * 0.62), 1.4, 12);
	camera = handheld(camera, fr, shot === 'lawn' ? 0.5 : 0.7, 2);

	const exitP: Vec3 = [DOOR[0] + R * 0.9, 1.1, DOOR[2] + R * 0.6];
	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...CITY_STAGE}>
			<City frame={fr} />
			<Banner />
			<Crowd frame={fr} door={doorP} ang={ang} inDoor={inDoor} />
			<Door p={doorP} ang={ang} tilt={tilt} sparks={sparks} frame={fr} bills={bills} />
			{shot === 'launch' || shot === 'lawn' || (shot === 'loop' && k < 0.62) ? <mesh position={[DOOR[0], 0.02, DOOR[2]]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[R + 0.15, 24]} /><meshStandardMaterial color="#3A3A3A" /></mesh> : null}
			{shot === 'power' ? <B p={[DOOR[0], 0.08, -20]} s={[0.12, 0.12, 54]} c="#FFE14D" /> : null}
			<Bucket p={BUCKET} fill={fill} />
			{coins ? <Coins frame={fr} from={exitP} /> : null}
			<House />
			{you}
			{chew}
			{broom}
			{rain}
		</Stage3D>
	);
};
