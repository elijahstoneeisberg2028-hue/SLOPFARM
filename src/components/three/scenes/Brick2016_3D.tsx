/**
 * FICTIONAL 3D comedy: Money Mistakes "Brick Coin 2016." Made-up characters and coin only. You go back to 2016 with
 * $10,000 to buy Bitcoin, misclick Brick Coin, it mails you bricks until your house is a brick cube; in 2026 its
 * founder Chewbert wrecking-balls you out, buys every brick back for $10,000 (bitten cash), eats the house, and you
 * dive back to 2016 with that same bitten stack: the last frame IS frame 0 (cash slam). Easter eggs: Chewbert dancing
 * on the desktop wallpaper for ~1.2 s, the bite mark on the frame-0 cash, the THANK YOU note on the brick pallet.
 * Screen UI (desktop taskbar, browser) is drawn by compositions/Brick2016.tsx using `phases`.
 */
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, type Expression} from '../kit/Characters3D';
import {B, RoomSet, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {TimeMachine} from '../kit/Retro3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, tumble, type Motion} from '../kit/Motion3D';
import {Debris} from '../kit/Physics3D';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'type', 'click', 'gift', 'years', 'now', 'chewbert', 'buy', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;
/** Shared timing for the 3D scene and the 2D screen overlays. `fr` = loop-mapped frame (last PRE frames -> -PRE..0). */
export const phases = (tl: Timeline) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const last = tl.end - 1;
	const wall0 = at('hook', 'buying') - 6; // wallpaper flash starts
	return {
		at,
		last,
		wall0,
		snap: wall0 + 36, // browser hard-snaps over the wallpaper (~1.2 s flash)
		celeb: at('type', 'celebrate') - 3, // cut from browser to you celebrating
		clickStart: cueOf(tl, 'click'),
		brick: at('click', 'Brick'),
		gift: cueOf(tl, 'gift'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const G = 9.8;

/* ── bedroom set (origin) ── */
const DESK: Vec3 = [1.3, 0, -1.95];
const DESK_Y = 0.76;
const SEAT: Vec3 = [1.3, 0, -1.05];
const CASH_AT: Vec3 = [1.0, DESK_Y + 0.05, -1.75];
/* ── wallpaper set ── */
const WALL: Vec3 = [300, 0, 0];
/* ── lawn set ── */
const L: Vec3 = [100, 0, 0];
const CUBE = {w: 9, d: 8, h: 6.6};
const FRONT_Z = L[2] + CUBE.d / 2;
const TM: Vec3 = [L[0] + 8.5, 0, L[2] + 7];

let BRICK_TEX: THREE.Texture | null = null;
const brickTex = () => {
	if (BRICK_TEX) return BRICK_TEX;
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = '#D9CFC0';
	g.fillRect(0, 0, 256, 256);
	const rows = 8;
	const h = 256 / rows;
	for (let r = 0; r < rows; r++) {
		const off = r % 2 ? 32 : 0;
		for (let x = -64; x < 256; x += 64) {
			const shade = 150 + ((r * 7 + x) % 5) * 9;
			g.fillStyle = `rgb(${shade + 30},${Math.round(shade * 0.42)},${Math.round(shade * 0.3)})`;
			g.fillRect(x + off + 3, r * h + 3, 58, h - 6);
		}
	}
	BRICK_TEX = new THREE.CanvasTexture(c);
	BRICK_TEX.wrapS = BRICK_TEX.wrapT = THREE.RepeatWrapping;
	BRICK_TEX.colorSpace = THREE.SRGBColorSpace;
	return BRICK_TEX;
};
const BrickBox: React.FC<{p: Vec3; s: Vec3; rep?: number}> = ({p, s, rep = 0.6}) => {
	const mats = React.useMemo(() => {
		const mk = (u: number, v: number) => {
			const t = brickTex().clone();
			t.needsUpdate = true;
			t.repeat.set(u * rep, v * rep);
			return new THREE.MeshStandardMaterial({map: t, roughness: 0.9});
		};
		const x = mk(s[2], s[1]);
		const y = mk(s[0], s[2]);
		const z = mk(s[0], s[1]);
		return [x, x, y, y, z, z];
	}, [s[0], s[1], s[2], rep]);
	return (
		<mesh position={p} material={mats} castShadow receiveShadow>
			<boxGeometry args={s} />
		</mesh>
	);
};
const Brick: React.FC = () => <B p={[0, 0, 0]} s={[0.4, 0.2, 0.2]} c="#B5532F" />;

/** $10,000 bundle; `bite` = a goat bite missing from one corner (the loop Easter egg). */
export const CashStack: React.FC<{bite?: boolean; s?: number}> = ({bite = true, s = 1}) => (
	<group scale={s}>
		{bite ? (
			<>
				<B p={[-0.03, 0, 0]} s={[0.26, 0.09, 0.5]} c="#7FC46A" />
				<B p={[0.13, 0, -0.06]} s={[0.06, 0.09, 0.38]} c="#7FC46A" />
				{[0, 1, 2].map((i) => <B key={i} p={[0.13, 0, 0.15 + i * 0.03]} s={[0.04, 0.09, 0.02]} c="#7FC46A" />)}
			</>
		) : <B p={[0, 0, 0]} s={[0.32, 0.09, 0.5]} c="#7FC46A" />}
		<B p={[0, 0, 0]} s={[0.33, 0.095, 0.08]} c="#F2E8C9" />
	</group>
);
const Goggles: React.FC = () => (
	<group position={[0, 0.03, 0.2]}>
		<B p={[0, 0, 0]} s={[0.36, 0.13, 0.05]} c="#F4F4F4" />
		{[-1, 1].map((s) => <B key={s} p={[s * 0.085, 0, 0.03]} s={[0.13, 0.09, 0.02]} c="#111111" />)}
	</group>
);
const Desk2016: React.FC<{frame: number; awake: boolean}> = ({frame, awake}) => (
	<group>
		<B p={[DESK[0], DESK_Y - 0.03, DESK[2]]} s={[1.5, 0.06, 0.75]} c="#6B4A2E" />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[DESK[0] + sx * 0.68, DESK_Y / 2, DESK[2] + sz * 0.3]} s={[0.06, DESK_Y, 0.06]} c="#4A321E" />))}
		{/* CRT monitor */}
		<B p={[DESK[0] + 0.2, DESK_Y + 0.27, DESK[2] - 0.12]} s={[0.56, 0.48, 0.44]} c="#D9D2BE" />
		<mesh position={[DESK[0] + 0.2, DESK_Y + 0.29, DESK[2] + 0.105]}>
			<planeGeometry args={[0.44, 0.34]} />
			<meshBasicMaterial color={awake ? '#5CC8FF' : '#16191C'} toneMapped={false} />
		</mesh>
		<B p={[DESK[0] - 0.25, DESK_Y + 0.02, DESK[2] + 0.2]} s={[0.42, 0.03, 0.15]} c="#E6E0CF" />
		{/* fidget spinner */}
		<group position={[DESK[0] + 0.55, DESK_Y + 0.02, DESK[2] + 0.22]} rotation={[0, frame * 0.6, 0]}>
			{[0, 1, 2].map((i) => <mesh key={i} position={[Math.cos(i * 2.09) * 0.05, 0, Math.sin(i * 2.09) * 0.05]}><cylinderGeometry args={[0.03, 0.03, 0.015, 12]} /><meshStandardMaterial color="#29B6F6" /></mesh>)}
		</group>
		{/* chair */}
		<B p={[SEAT[0], 0.45, SEAT[2]]} s={[0.55, 0.08, 0.55]} c="#222222" />
		<B p={[SEAT[0], 0.22, SEAT[2]]} s={[0.08, 0.44, 0.08]} c="#444444" />
		<B p={[SEAT[0], 0.85, SEAT[2] + 0.28]} s={[0.55, 0.7, 0.07]} c="#222222" />
		{/* 2016 poster */}
		<group position={[-0.1, 2.0, -2.47]}><Sign w={0.9} h={1.2} text="2016" lit opts={{fg: '#FFE94D', bg: '#7A1FA2', face: 'sans', weight: 900}} res={120} /></group>
	</group>
);
const Pallet: React.FC = () => (
	<group>
		<B p={[0, 0.07, 0]} s={[1.6, 0.14, 1.2]} c="#B08A57" />
		<BrickBox p={[0, 0.62, 0]} s={[1.5, 0.95, 1.1]} rep={1.6} />
		<group position={[0, 0.65, 0.57]}><Sign w={1.1} h={0.42} text="THANK YOU — CHEWBERT" lit opts={{fg: '#111111', bg: '#FFFFFF', face: 'sans', weight: 900}} res={130} /></group>
	</group>
);
const House: React.FC = () => (
	<group position={L}>
		<B p={[0, 1.6, 0]} s={[6, 3.2, 5.5]} c="#F2E3C6" />
		<mesh position={[0, 4.1, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[4.6, 1.9, 4]} /><meshStandardMaterial color="#A33B2B" flatShading /></mesh>
		<B p={[0, 1.0, 2.77]} s={[1, 2, 0.05]} c="#6B4A2E" />
		{[-1.9, 1.9].map((x) => <B key={x} p={[x, 1.9, 2.77]} s={[1.1, 0.9, 0.05]} c="#9FD3FF" />)}
	</group>
);
const Lawn: React.FC = () => (
	<group>
		<B p={[L[0], -0.05, L[2]]} s={[220, 0.1, 220]} c="#7DBA5A" shadow={false} />
		<B p={[L[0], 0.01, L[2] + 16]} s={[220, 0.02, 6]} c="#5E6268" shadow={false} />
		{[-16, -11, 13, 18].map((x, i) => (
			<group key={x} position={[L[0] + x, 0, L[2] - 6 + (i % 2) * 5]}>
				<B p={[0, 1, 0]} s={[0.35, 2, 0.35]} c="#6B4A2E" />
				<mesh position={[0, 3, 0]}><icosahedronGeometry args={[1.6, 0]} /><meshStandardMaterial color="#4FA24A" flatShading /></mesh>
			</group>
		))}
		{[-30, -20, 22, 32].map((x) => <B key={`n${x}`} p={[L[0] + x, 2.5, L[2] - 14]} s={[7, 5, 6]} c="#E8D9C0" />)}
	</group>
);
/** Wrecking-ball crane parked right of the cube; `swing` 0 = pulled back, 1 = hitting the front wall. */
const Crane: React.FC<{swing: number; frame: number}> = ({swing, frame}) => {
	const base: Vec3 = [L[0] + 9, 0, L[2] + 9];
	const pivot: Vec3 = [L[0] + 1, 10, FRONT_Z + 1.5];
	const ang = lerp(1.0, 0.0, swing);
	const len = 7.6;
	const ball: Vec3 = [pivot[0] + Math.sin(ang) * len, pivot[1] - Math.cos(ang) * len, pivot[2] + Math.sin(ang) * 0.2];
	const dir = new THREE.Vector3(ball[0] - pivot[0], ball[1] - pivot[1], ball[2] - pivot[2]);
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
	return (
		<group>
			<B p={[base[0], 0.9, base[2]]} s={[3.4, 1.4, 4.4]} c="#F2B01E" />
			<B p={[base[0], 2.4, base[2] + 0.8]} s={[2, 1.6, 2]} c="#F2B01E" />
			<B p={[base[0] + 0.01, 2.5, base[2] + 1.81]} s={[1.6, 0.9, 0.02]} c="#9FD3FF" />
			<mesh position={[(base[0] + pivot[0]) / 2, (2 + pivot[1]) / 2, (base[2] + pivot[2]) / 2]} rotation={[0, 0, Math.atan2(pivot[1] - 2, base[0] - pivot[0]) - Math.PI / 2]}>
				<boxGeometry args={[0.4, Math.hypot(pivot[1] - 2, base[0] - pivot[0]) + 0.6, 0.4]} />
				<meshStandardMaterial color="#E0A21A" />
			</mesh>
			<mesh position={[(pivot[0] + ball[0]) / 2, (pivot[1] + ball[1]) / 2, (pivot[2] + ball[2]) / 2]} quaternion={q}>
				<cylinderGeometry args={[0.05, 0.05, len, 6]} />
				<meshStandardMaterial color="#333333" />
			</mesh>
			<mesh position={ball} castShadow><sphereGeometry args={[1.0, 16, 12]} /><meshStandardMaterial color="#2A2A2A" metalness={0.6} roughness={0.4} /></mesh>
			{/* Chewbert in a tiny suit on the cab */}
			<group position={[base[0], 3.2, base[2] + 0.8]} rotation={[0, -0.5, 0]} scale={1.5}>
				<Chewbert frame={frame} chewing face="smug" />
				<B p={[0, 0.42, 0.18]} s={[0.36, 0.24, 0.4]} c="#1E2430" />
				<B p={[0, 0.5, 0.39]} s={[0.05, 0.14, 0.02]} c="#D7263D" />
			</group>
		</group>
	);
};

export const Brick2016_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const P = phases(tl);
	const cues = shotCues(tl);
	const fr = P.mapFrame(frame);
	const ending = fr < 0 || frame > P.last - PRE;
	const shot: Shot = ending ? 'hook' : shotAt(cues, fr);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : P.last - PRE;
	const k = Math.max(0, Math.min(1, (fr - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = P.at;
	const blink = ((fr % 80) + 80) % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9)) * 0.6;

	let camera: Cam;
	let you: Motion = {position: SEAT, facing: Math.PI, pose: POSES.sit};
	let yourExpr: Expression = 'happy';
	let goggles = false;
	let set: 'room' | 'wall' | 'lawn' = 'room';
	let cubeH = 0;
	let houseVisible = false;
	let cashOnDesk = false;
	let cashY = CASH_AT[1];
	let awake = false;
	let bedSquash = 1;
	const extra: React.ReactNode[] = [];

	if (shot === 'hook' && fr < P.wall0) {
		/* frame 0: cash slams on the desk (falling from fr -6), monitor wakes */
		cashOnDesk = true;
		cashY = CASH_AT[1] + (fr < 0 ? Math.pow(-fr / PRE, 2) * 0.9 : Math.abs(Math.sin(Math.min(fr, 9) * 0.7)) * 0.08 * Math.exp(-fr / 4));
		awake = fr >= 3;
		yourExpr = 'smug';
		you = {position: SEAT, facing: Math.PI, pose: POSES.give};
		for (let i = 0; i < 2; i++) {
			const t = ((fr + 40 + i * 13) % 26) / 26;
			extra.push(<mesh key={`sw${i}`} position={[SEAT[0] - 0.14 + i * 0.28, 1.62 - t * 0.25, SEAT[2] - 0.1]}><sphereGeometry args={[0.025, 8, 6]} /><meshStandardMaterial color="#BFE8FF" transparent opacity={0.85} /></mesh>);
		}
		camera = impact(cam([-0.35, 1.55, -2.25], [1.2, 1.05, -1.35], 56), fr, 0, 1.0, 10);
	} else if (shot === 'hook' && fr < P.snap) {
		set = 'wall';
		camera = cam([WALL[0], 0.75, 3.4], [WALL[0], 0.55, 0], 32);
	} else if (shot === 'hook' || (shot === 'type' && fr < P.celeb)) {
		awake = true;
		camera = cam([1.5, 1.35, -1.2], [1.45, 1.05, -2.0], 40); // hidden behind the 2D browser
	} else if (shot === 'type') {
		awake = true;
		goggles = true;
		yourExpr = 'happy';
		you = {position: SEAT, facing: Math.PI + Math.sin(fr * 0.5) * 0.9, pose: Math.floor(fr / 5) % 2 ? POSES.cheer : POSES.smug};
		camera = snapZoom(cam([-0.4, 1.65, -2.3], [1.3, 1.25, -1.05], 56), fr, P.celeb + 3, 0.8, 4);
	} else if (shot === 'click') {
		awake = true;
		goggles = true;
		camera = cam([1.5, 1.35, -1.2], [1.45, 1.05, -2.0], 40);
	} else if (shot === 'gift') {
		awake = true;
		goggles = true;
		const drop = at('gift', 'ton') - 7;
		const t = Math.max(0, fr - drop) / 30;
		const y = Math.max(0.55, 4.6 - 0.5 * G * 2 * t * t);
		const landed = y <= 0.55;
		bedSquash = landed ? 0.35 : 1;
		you = {position: [SEAT[0] - 0.3, 0, SEAT[2] + 0.4], facing: -0.6, pose: landed ? POSES.panic : POSES.shocked};
		yourExpr = 'shocked';
		if (fr >= drop) extra.push(<group key="pallet" position={[-1.0, y - 0.55 + (landed ? 0.1 : 0), -1.4]} rotation={[0, 0.15, landed ? 0 : 0.1]}><Pallet /></group>);
		extra.push(<Debris key="dust" center={[-1.0, 0.7, -1.4]} n={16} frame={fr} at={drop + 7} opts={{speed: 3, up: 3, radius: 0.08, seed: 'bed'}} piece={() => <Brick />} />);
		camera = impact(mixCam(cam([2.2, 1.9, 2.6], [-0.4, 1.0, -1.3], 50), cam([1.8, 1.8, 2.1], [-0.6, 0.9, -1.4], 48), sm(k)), fr, drop + 7, 1.2, 12);
	} else {
		set = 'lawn';
		if (shot === 'years') {
			houseVisible = true;
			cubeH = CUBE.h * ease.out(Math.min(1, k * 1.15));
			const ds = [0.15, 0.35, 0.55, 0.75].map((q) => Math.round(cues.years + q * (next - cues.years)));
			ds.forEach((d, i) => extra.push(<Debris key={`spill${i}`} center={[L[0] + (i % 2 ? 1.9 : -1.9), 1.9, L[2] + CUBE.d / 2 + 0.2]} n={10} frame={fr} at={d} opts={{speed: 3, up: 2, radius: 0.1, seed: `sp${i}`}} piece={() => <Brick />} />));
			camera = mixCam(cam([L[0] + 8, 5, L[2] + 30], [L[0], 3, L[2]], 52), cam([L[0] + 5, 8, L[2] + 27], [L[0], 3.4, L[2]], 52), sm(k));
		} else if (shot === 'now') {
			cubeH = CUBE.h;
			you = {position: [L[0] + 1.2, 0.2, FRONT_Z - 0.08], facing: 0, pose: POSES.worried};
			yourExpr = 'worried';
			camera = mixCam(cam([L[0] + 1.6, 2.0, FRONT_Z + 4.5], [L[0] + 1.2, 1.7, FRONT_Z], 44), cam([L[0] + 1.4, 1.9, FRONT_Z + 2.6], [L[0] + 1.2, 1.75, FRONT_Z], 42), sm(k));
		} else if (shot === 'chewbert') {
			cubeH = CUBE.h;
			const hit = at('chewbert', 'knocks');
			const swing = fr < hit - 10 ? 0 : sm((fr - (hit - 10)) / 10);
			extra.push(<Crane key="crane" swing={swing} frame={fr} />);
			extra.push(<Debris key="wall" center={[L[0] + 1.2, 1.6, FRONT_Z]} n={30} frame={fr} at={hit} opts={{speed: 6, up: 4, radius: 0.1, seed: 'wall', cone: 1.2}} piece={() => <Brick />} />);
			if (fr < hit) you = {position: [L[0] + 1.2, 0.2, FRONT_Z - 0.35], facing: 0, pose: POSES.stand};
			else you = tumble([L[0] + 1.2, 0.2, FRONT_Z - 0.2], [-3, 6, 7], fr, hit, {ground: 0, spin: [6, 1, 2], getUp: 22});
			yourExpr = 'shocked';
			const chew = at('chewbert', 'Chewbert');
			camera = fr < chew
				? impact(cam([L[0] - 6, 4, FRONT_Z + 15], [L[0] + 1.5, 3, FRONT_Z + 1], 52), fr, hit, 1.4, 14)
				: snapZoom(cam([L[0] + 6.5, 4.6, L[2] + 14.5], [L[0] + 9, 3.9, L[2] + 9.8], 42), fr, chew, 0.8, 4);
		} else if (shot === 'buy') {
			const grand = at('buy', 'grand');
			const eats = at('buy', 'eats');
			const bite = Math.max(0, fr - eats) / Math.max(1, next - eats);
			cubeH = CUBE.h * (1 - ease.inOut(Math.min(1, bite * 1.1)));
			const cp: Vec3 = [L[0] + 2.8, 0, FRONT_Z + 4];
			you = {position: [L[0] - 0.2, 0, FRONT_Z + 4.4], facing: 1.4, pose: fr >= grand ? POSES.holdMoney : POSES.worried};
			yourExpr = fr >= grand ? 'happy' : 'worried';
			extra.push(
				<group key="cb" position={fr < eats ? cp : [L[0] + 1.5, 0, FRONT_Z + 0.6]} rotation={[0, fr < eats ? -1.4 : Math.PI, 0]} scale={1.5}>
					<Chewbert frame={fr} chewing={fr >= grand} face="smug" mouth={fr < grand ? <group rotation={[0, Math.PI / 2, 0]}><CashStack s={0.6} /></group> : undefined} />
					<B p={[0, 0.42, 0.18]} s={[0.36, 0.24, 0.4]} c="#1E2430" />
				</group>,
			);
			if (fr >= grand) extra.push(<group key="cash" position={[L[0] + 0.2, 1.15, FRONT_Z + 4.75]} rotation={[0, 1.4, 0]}><CashStack s={0.8} /></group>);
			if (fr >= eats) extra.push(<Debris key="chunks" center={[L[0], Math.max(0.5, cubeH), FRONT_Z - 1]} n={20} frame={fr} at={eats} opts={{speed: 4, up: 3, radius: 0.1, seed: 'eat'}} piece={() => <Brick />} />);
			camera = mixCam(cam([L[0] + 1, 2.6, FRONT_Z + 11], [L[0] + 1.2, 1.6, FRONT_Z + 3], 48), cam([L[0] - 2, 5, FRONT_Z + 15], [L[0], 2.6, FRONT_Z], 52), sm((fr - eats) / 20));
		} else {
			/* loop: grab the cash, dive into the time machine, push into the swirl */
			const dive = cues.loop + 6;
			const tmIn: Vec3 = [TM[0], 1.3, TM[2] + 0.2];
			const start: Vec3 = [TM[0] - 3, 0, TM[2] + 2.2];
			const T = Math.max(12, P.last - PRE - 4 - dive) / 30;
			const v: Vec3 = [(tmIn[0] - start[0]) / T, (tmIn[1] - 0.9 - start[1]) / T + 0.5 * G * T, (tmIn[2] - start[2]) / T];
			you = fr < dive ? {position: start, facing: 1.0, pose: POSES.holdMoney} : tumble(start, v, fr, dive, {ground: -50, spin: [5, 0, 0]});
			yourExpr = 'happy';
			const end = P.last - PRE;
			extra.push(<group key="tm" position={TM} rotation={[0, -0.25, 0]} scale={2.4}><TimeMachine active={1} frame={fr} year="2016" open={1} /></group>);
			camera = mixCam(cam([TM[0] - 5, 2.6, TM[2] + 7], [TM[0] - 1.5, 1.3, TM[2]], 48), cam([TM[0] + 0.2, 1.35, TM[2] + 1.6], [TM[0], 1.3, TM[2]], 30), sm((fr - dive) / Math.max(1, end - dive)));
		}
	}
	camera = handheld(camera!, fr, 0.5, 3);

	const dance = Math.sin(fr * 1.7);
	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...roomStage('bedroom', 'day')} sky="#9ED3F0" floor={0}>
			{set === 'room' ? (
				<>
					<group scale={[1, 1, 1]}><RoomSet kind="bedroom" mood="day" frame={fr} /></group>
					<Desk2016 frame={fr} awake={awake} />
					{bedSquash < 1 ? <B p={[-1.0, 0.12, -1.4]} s={[1.8, 0.24, 2.2]} c="#3D6CC0" /> : null}
					{cashOnDesk ? <group position={[CASH_AT[0], cashY, CASH_AT[2]]} rotation={[0, 0.35, 0]}><CashStack s={1.2} /></group> : null}
				</>
			) : null}
			{set === 'wall' ? (
				<group position={WALL}>
					<B p={[0, 1, -1.5]} s={[14, 10, 0.1]} c="#38B6FF" shadow={false} />
					<group position={[0, -0.05 + Math.abs(dance) * 0.06, 0]} rotation={[0.25 * dance, Math.PI + 0.35, 0.3 * dance]} scale={1.6}>
						<Chewbert frame={fr} chewing={false} face="smug" />
					</group>
				</group>
			) : null}
			{set === 'lawn' ? (
				<>
					<Lawn />
					{houseVisible && cubeH < 4.8 ? <House /> : null}
					{cubeH > 0.01 ? <BrickBox p={[L[0], cubeH / 2, L[2]]} s={[CUBE.w, cubeH, CUBE.d]} /> : null}
				</>
			) : null}
			{set === 'wall' ? null : (
				<Actor {...HERO} m={you} expression={yourExpr} blink={blink} talk={mouth} headProp={goggles ? <Goggles /> : undefined} />
			)}
			{extra}
		</Stage3D>
	);
};
