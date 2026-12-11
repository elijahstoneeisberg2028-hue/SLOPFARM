/**
 * Big places and big crowds (owner's review, Dec 11): a stadium with a running track (the biggest scale-up place),
 * a crowd of hundreds drawn as instanced figures (one draw call per body part), and a sign written for each joke.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';
import {Sign} from './Buildings3D';
import {B, mc} from './Rooms3D';

/* ───────── crowds of hundreds ───────── */
export type MassMode = 'idle' | 'cheer' | 'chant' | 'stare' | 'turn' | 'run' | 'stroll';
/** One person in a mass crowd: where they stand and which way they face at rest. */
export type Spot = {p: Vec3; yaw: number};

const SHIRTS = ['#E05A47', '#2F80ED', '#3DAA6B', '#B967DB', '#F2994A', '#56CCF2', '#EB5757', '#F2C94C', '#FFFFFF', '#3A3F4B', '#9B9B9B', '#1F6E8C'];
const SKINS = ['#F1C9A5', '#E0AC86', '#C68B62', '#A86E4A', '#7E4E33', '#5C3A26'];
const HAIRC = ['#1E1A17', '#3B2A1E', '#6B4A2B', '#C9A15A', '#8C8C8C', '#2A1F1A'];
const PANTS = ['#2E3440', '#3B4A6B', '#4A4036', '#1F2328', '#5A5F66'];

const geo = {
	legs: new THREE.CylinderGeometry(0.15, 0.13, 0.8, 6),
	body: new THREE.CylinderGeometry(0.19, 0.23, 0.68, 7),
	head: new THREE.SphereGeometry(0.13, 8, 6),
	hair: new THREE.SphereGeometry(0.137, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
	arm: new THREE.CylinderGeometry(0.045, 0.045, 0.6, 5),
};
const whiteMat = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.85, envMapIntensity: 0.3});

const M = new THREE.Matrix4();
const L = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const T = new THREE.Matrix4();
const E = new THREE.Euler();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

/**
 * Hundreds of people as instanced figures (legs, body, head, hair, two arms). Modes: idle sway, cheer (bounce, arms
 * up), chant (arms pump in time), stare (face the focus), turn (everyone turns to look, nearest first), run (all run
 * the same way), stroll. `at` is the frame the mode starts; before it everyone idles.
 */
type Look = {shirt: THREE.Color; skin: THREE.Color; hair: THREE.Color; pants: THREE.Color; h: number; ph: number; delay: number};
type Part = 'legs' | 'body' | 'head' | 'hair' | 'armL' | 'armR';
/** Each person's colours, height and timing (seeded, so the same crowd every render). */
export const massLooks = (n: number, seed: string): Look[] =>
	Array.from({length: n}, (_, i) => {
		const r = (k: string) => random(`${seed}${i}${k}`);
		return {
			shirt: new THREE.Color(SHIRTS[Math.floor(r('s') * SHIRTS.length)]!),
			skin: new THREE.Color(SKINS[Math.floor(r('k') * SKINS.length)]!),
			hair: new THREE.Color(HAIRC[Math.floor(r('h') * HAIRC.length)]!),
			pants: new THREE.Color(PANTS[Math.floor(r('p') * PANTS.length)]!),
			h: 0.92 + r('t') * 0.16,
			ph: r('ph') * 6.28,
			delay: r('d') * 6,
		};
	});
type MassOpts = {frame: number; mode: MassMode; at: number; focus?: Vec3; scale: number; runDir: Vec3};
/** Writes one body part of every person into an instanced mesh (pure apart from the mesh, so it can be checked in node). */
export const fillMass = (mesh: THREE.InstancedMesh, part: Part, spots: Spot[], looks: Look[], o: MassOpts) => {
	const {frame, mode, at, focus, scale, runDir} = o;
	const on = frame >= at;
	const u = frame - at;
	for (let i = 0; i < spots.length; i++) {
		const s = spots[i]!;
		const lk = looks[i]!;
		let [x, y, z] = s.p;
		let yaw = s.yaw;
		let bounce = 0;
		let armUp = 0.12; // arm angle from hanging (radians)
		const sway = Math.sin(frame * 0.05 + lk.ph) * 0.04;
		const toFocus = focus ? Math.atan2(focus[0] - x, focus[2] - z) : yaw;
		if (on) {
			if (mode === 'cheer') {
				bounce = Math.abs(Math.sin(frame * 0.33 + lk.ph)) * 0.12;
				armUp = 2.6 + Math.sin(frame * 0.4 + lk.ph) * 0.25;
			} else if (mode === 'chant') {
				const beat = Math.max(0, Math.sin(frame * 0.42));
				armUp = 0.5 + 2.2 * beat;
				yaw = toFocus;
			} else if (mode === 'stare') {
				yaw = toFocus;
			} else if (mode === 'turn') {
				// nearest people turn first, then the turn ripples back through the crowd
				const d = focus ? Math.hypot(focus[0] - x, focus[2] - z) : 0;
				const k = Math.min(1, Math.max(0, (u - d * 0.6 - lk.delay * 0.5) / 6));
				let dy = toFocus - s.yaw;
				dy = Math.atan2(Math.sin(dy), Math.cos(dy));
				yaw = s.yaw + dy * k * k * (3 - 2 * k);
			} else if (mode === 'run' || mode === 'stroll') {
				const sp = mode === 'run' ? 5 + lk.delay * 0.2 : 1.2 + lk.delay * 0.05;
				const go = (sp * Math.max(0, u - lk.delay)) / 30;
				x += runDir[0] * go;
				z += runDir[2] * go;
				yaw = Math.atan2(runDir[0], runDir[2]);
				bounce = Math.abs(Math.sin(go * (mode === 'run' ? 2.6 : 4.4) + lk.ph)) * (mode === 'run' ? 0.1 : 0.04);
				armUp = 0.12 + Math.abs(Math.sin(go * 2.6 + lk.ph)) * (mode === 'run' ? 0.9 : 0.2);
			}
		}
		const k = scale * lk.h;
		Q.setFromEuler(E.set(0, yaw + (on && mode !== 'idle' ? 0 : sway), 0));
		M.compose(V.set(x, y + bounce, z), Q, S.set(k, k, k));
		if (part === 'legs') L.makeTranslation(0, 0.4, 0);
		else if (part === 'body') L.makeTranslation(0, 1.12, 0);
		else if (part === 'head') L.makeTranslation(0, 1.6, 0);
		else if (part === 'hair') L.compose(V.set(0, 1.62, -0.012), Q2.setFromEuler(E.set(-0.35, 0, 0)), ONE);
		else {
			const side = part === 'armL' ? 1 : -1;
			const a = side * (armUp + (part === 'armL' ? 0 : 0.08));
			// shoulder pivot, then the arm hangs 0.3 m below it
			L.compose(V.set(side * 0.25, 1.38, 0), Q2.setFromEuler(E.set(0, 0, a)), ONE).multiply(T.makeTranslation(0, -0.3, 0));
		}
		mesh.setMatrixAt(i, M.multiply(L));
		const c = part === 'legs' ? lk.pants : part === 'body' || part === 'armL' || part === 'armR' ? lk.shirt : part === 'hair' ? lk.hair : lk.skin;
		mesh.setColorAt(i, c);
	}
	mesh.instanceMatrix.needsUpdate = true;
	if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
	mesh.computeBoundingSphere();
};

/**
 * Hundreds of people as instanced figures (legs, body, head, hair, two arms). Modes: idle sway, cheer (bounce, arms
 * up), chant (arms pump in time), stare (face the focus), turn (everyone turns to look, nearest first), run (all run
 * the same way), stroll. `at` is the frame the mode starts; before it everyone idles.
 */
export const MassCrowd: React.FC<{spots: Spot[]; frame: number; mode?: MassMode; at?: number; focus?: Vec3; seed?: string; scale?: number; runDir?: Vec3}> = ({spots, frame, mode = 'idle', at = 0, focus, seed = 'mc', scale = 1, runDir = [1, 0, 0]}) => {
	const n = spots.length;
	const looks = useMemo(() => massLooks(n, seed), [n, seed]);
	if (n === 0) return null;
	const o: MassOpts = {frame, mode, at, focus, scale, runDir};
	const parts: Part[] = ['legs', 'body', 'head', 'hair', 'armL', 'armR'];
	const geoOf = (p: Part) => (p === 'armL' || p === 'armR' ? geo.arm : geo[p]);
	return (
		<group userData={{noOcclude: true}}>
			{parts.map((p) => (
				<instancedMesh key={p} args={[geoOf(p), whiteMat, n]} ref={(m) => m && fillMass(m, p, spots, looks, o)} userData={{noOcclude: true}} frustumCulled={false} castShadow={p === 'body'} />
			))}
		</group>
	);
};

/** People spread over a ground area in loose rows (a street or square full of people), facing `yaw`. */
export const areaSpots = (center: Vec3, size: [number, number], n: number, yaw: number, seed = 'area', keepOut: Array<[Vec3, number]> = []): Spot[] => {
	const out: Spot[] = [];
	const cols = Math.max(1, Math.round(Math.sqrt((n * size[0]) / size[1])));
	const rows = Math.ceil(n / cols);
	for (let i = 0; i < cols * rows && out.length < n; i++) {
		const c = i % cols;
		const r = Math.floor(i / cols);
		const jx = (random(`${seed}x${i}`) - 0.5) * 0.45;
		const jz = (random(`${seed}z${i}`) - 0.5) * 0.45;
		const p: Vec3 = [center[0] + ((c + 0.5) / cols - 0.5) * size[0] + jx * (size[0] / cols), center[1], center[2] + ((r + 0.5) / rows - 0.5) * size[1] + jz * (size[1] / rows)];
		if (keepOut.some(([q, rad]) => Math.hypot(p[0] - q[0], p[2] - q[2]) < rad)) continue;
		out.push({p, yaw: yaw + (random(`${seed}y${i}`) - 0.5) * 0.7});
	}
	return out;
};

/* ───────── the stadium and running track ───────── */
/** Track layout: two straights joined by half circles. The hero stands in the middle of the near straight. */
export const TRACK = {r0: 16, width: 7.2, half: 20, lanes: 6} as const;
export const STADIUM_HERO: Vec3 = [0, 0, TRACK.r0 + TRACK.width / 2];

const ringGeo = (r0: number, r1: number, start: number) => new THREE.RingGeometry(r0, r1, 48, 1, start, Math.PI);

/** The seats: tiers of steps around the far straight and both ends, filled with hundreds of people. */
const standSpots = (tiers: number, seed: string): Spot[] => {
	const {r0, width, half} = TRACK;
	const base = r0 + width + 2.2;
	const out: Spot[] = [];
	for (let k = 0; k < tiers; k++) {
		const rad = base + k * 0.9 + 0.45;
		const y = k * 0.55 + 0.3;
		// far straight (z < 0), facing the track (+z)
		for (let x = -half; x <= half; x += 0.72) {
			if (random(`${seed}f${k}${x}`) < 0.08) continue; // a few empty seats
			out.push({p: [x + (random(`${seed}j${k}${x}`) - 0.5) * 0.2, y, -rad], yaw: 0});
		}
		// both ends: half circles round (±half, 0), facing the centre
		for (const sx of [-1, 1]) {
			const steps = Math.floor((Math.PI * rad) / 0.72);
			for (let j = 0; j <= steps; j++) {
				const a = -Math.PI / 2 + (j / steps) * Math.PI; // from the far side round to the near side
				const ang = sx > 0 ? -a : Math.PI + a;
				const x = sx * half + Math.cos(ang) * rad * sx * sx;
				const z = Math.sin(ang) * rad;
				if (z > r0 + width) continue; // keep the near side open for the camera
				if (random(`${seed}e${sx}${k}${j}`) < 0.08) continue;
				out.push({p: [x, y, z], yaw: Math.atan2(sx * half - x, -z)});
			}
		}
	}
	return out;
};

export const Stadium: React.FC<{frame: number; crowd?: MassMode; crowdAt?: number; focus?: Vec3; board?: string; tiers?: number}> = ({frame, crowd = 'idle', crowdAt = 0, focus, board = '9.58', tiers = 9}) => {
	const {r0, width, half, lanes} = TRACK;
	const spots = useMemo(() => standSpots(tiers, 'stadium'), [tiers]);
	const laneW = width / lanes;
	const flat: [number, number, number] = [-Math.PI / 2, 0, 0];
	const base = r0 + width + 2.2;
	return (
		<group>
			{/* ground round the stadium */}
			<mesh rotation={flat} position={[0, -0.02, 0]} receiveShadow material={mc('#5E8F4E')}>
				<planeGeometry args={[400, 400]} />
			</mesh>
			{/* infield grass with mowing stripes */}
			{Array.from({length: 8}, (_, i) => (
				<mesh key={i} rotation={flat} position={[-half + (i + 0.5) * ((2 * half) / 8), 0.005, 0]} receiveShadow material={mc(i % 2 ? '#4FA04A' : '#5BB054')}>
					<planeGeometry args={[(2 * half) / 8, 2 * r0]} />
				</mesh>
			))}
			{[-1, 1].map((sx) => (
				<mesh key={sx} rotation={flat} position={[sx * half, 0.005, 0]} receiveShadow material={mc('#55A850')}>
					<circleGeometry args={[r0, 40, sx > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI]} />
				</mesh>
			))}
			{/* the red track: two straights and two half rings */}
			{[-1, 1].map((sz) => (
				<mesh key={`s${sz}`} rotation={flat} position={[0, 0.01, sz * (r0 + width / 2)]} receiveShadow material={mc('#B8452E')}>
					<planeGeometry args={[2 * half, width]} />
				</mesh>
			))}
			{[-1, 1].map((sx) => (
				<mesh key={`e${sx}`} rotation={flat} position={[sx * half, 0.01, 0]} receiveShadow geometry={ringGeo(r0, r0 + width, sx > 0 ? -Math.PI / 2 : Math.PI / 2)} material={mc('#B8452E')} />
			))}
			{/* lane lines */}
			{Array.from({length: lanes + 1}, (_, k) => {
				const r = r0 + k * laneW;
				return (
					<group key={k}>
						{[-1, 1].map((sz) => (
							<mesh key={sz} rotation={flat} position={[0, 0.02, sz * r]} material={mc('#F4F1EA')}>
								<planeGeometry args={[2 * half, 0.05]} />
							</mesh>
						))}
						{[-1, 1].map((sx) => (
							<mesh key={`r${sx}`} rotation={flat} position={[sx * half, 0.02, 0]} geometry={ringGeo(r - 0.025, r + 0.025, sx > 0 ? -Math.PI / 2 : Math.PI / 2)} material={mc('#F4F1EA')} />
						))}
					</group>
				);
			})}
			{/* finish line (checkered) just behind the hero, and lane numbers */}
			{Array.from({length: 2 * lanes * 2}, (_, i) => {
				const row = i % 2;
				const k = Math.floor(i / 2);
				return (
					<mesh key={`f${i}`} rotation={flat} position={[-1.4 + row * 0.3, 0.025, r0 + (k + 0.5) * (width / (2 * lanes))]} material={mc((k + row) % 2 ? '#111111' : '#FFFFFF')}>
						<planeGeometry args={[0.3, width / (2 * lanes)]} />
					</mesh>
				);
			})}
			{Array.from({length: lanes}, (_, k) => (
				<Sign key={`n${k}`} p={[-3.2, 0.03, r0 + (k + 0.5) * laneW]} r={[-Math.PI / 2, 0, Math.PI / 2]} w={0.9} h={0.9} text={`${k + 1}`} opts={{fg: '#FFFFFF', face: 'sans'}} />
			))}
			{/* stands: tiers along the far straight and round both ends (the near side stays open for the camera) */}
			{Array.from({length: tiers}, (_, k) => {
				const rad = base + k * 0.9;
				const y = k * 0.55;
				const col = k % 2 ? '#7C8490' : '#8E96A1';
				const segs = 18;
				return (
					<group key={`t${k}`}>
						<B p={[0, y / 2 + 0.15, -(rad + 0.45)]} s={[2 * half + 0.4, y + 0.3, 0.9]} c={col} />
						{[-1, 1].flatMap((sx) =>
							Array.from({length: segs}, (_, j) => {
								const a = -Math.PI / 2 + ((j + 0.5) / segs) * Math.PI;
								const ang = sx > 0 ? -a : Math.PI + a;
								const rr = rad + 0.45;
								const x = sx * half + Math.cos(ang) * rr;
								const z = Math.sin(ang) * rr;
								if (z > r0 + width) return null;
								return <B key={`${sx}${j}`} p={[x, y / 2 + 0.15, z]} s={[(Math.PI * rr) / segs + 0.12, y + 0.3, 0.9]} r={[0, -ang + Math.PI / 2, 0]} c={col} />;
							}),
						)}
					</group>
				);
			})}
			{/* a back wall behind the top row */}
			<B p={[0, tiers * 0.55 + 1, -(base + tiers * 0.9 + 0.6)]} s={[2 * half + 2, 3, 0.4]} c="#5B6470" />
			<MassCrowd spots={spots} frame={frame} mode={crowd} at={crowdAt} focus={focus} seed="stands" />
			{/* big screen over the far stands */}
			<group position={[0, tiers * 0.55 + 5.5, -(base + tiers * 0.9 + 0.4)]}>
				<B p={[0, 0, 0]} s={[12, 5.2, 0.5]} c="#1B1E24" />
				<Sign p={[0, 0, 0.27]} w={11.2} h={4.4} text={board} opts={{fg: '#FFD84A', bg: '#0B0D12', face: 'mono'}} lit />
				{[-1, 1].map((sx) => <B key={sx} p={[sx * 4.5, -4, -0.1]} s={[0.5, 4, 0.5]} c="#3A3F48" />)}
			</group>
			{/* floodlight towers */}
			{[
				[-half - r0 - 6, -(r0 + 10)],
				[half + r0 + 6, -(r0 + 10)],
				[-half - r0 - 8, r0 + 14],
				[half + r0 + 8, r0 + 14],
			].map(([x, z], i) => (
				<group key={`l${i}`} position={[x!, 0, z!]}>
					<B p={[0, 14, 0]} s={[0.6, 28, 0.6]} c="#9AA1AB" />
					<B p={[0, 28.6, 0]} s={[3.6, 2, 0.4]} c="#2C3038" r={[0, Math.atan2(-x!, -z!), 0]} />
					<B p={[0, 28.6, 0.05]} s={[3.2, 1.6, 0.42]} m={mc('#FFFFFF', 0.4, '#FFF6D8', 0.8)} r={[0, Math.atan2(-x!, -z!), 0]} />
				</group>
			))}
			{/* hurdles on the far straight */}
			{[-12, -4, 4, 12].map((x) => (
				<group key={`h${x}`} position={[x, 0, -(r0 + width / 2)]}>
					{[-1.2, 1.2].map((dz) => <B key={dz} p={[0, 0.4, dz]} s={[0.05, 0.8, 0.05]} c="#DDDDDD" />)}
					<B p={[0, 0.82, 0]} s={[0.06, 0.12, 2.5]} c="#E8E8E8" />
				</group>
			))}
		</group>
	);
};

/* ───────── signs written for each joke ───────── */
/**
 * A sign written for this joke ("WORLD RECORD", "SOLD OUT", "BANKRUPT"): a board on two posts standing beside the
 * hero, facing the camera. Text starting with "$" draws a price tag hanging from a little stand instead.
 */
export const JokeSign: React.FC<{text: string; p: Vec3; yaw?: number; frame?: number; at?: number}> = ({text, p, yaw = 0, frame = 0, at = 0}) => {
	// it pops up on the hit word (a quick overshoot), so the sign lands with the joke; before that it isn't there
	const u = frame - at;
	if (u < 0) return null;
	const k = u < 6 ? 0.2 + 0.8 * (1 - Math.pow(1 - u / 6, 3)) * 1.08 : u < 9 ? 1.08 - 0.08 * ((u - 6) / 3) : 1;
	if (text.startsWith('$')) {
		const w = Math.max(0.55, 0.16 * text.length);
		return (
			<group position={p} rotation={[0, yaw, 0]} scale={[k, k, k]} userData={{keepInView: true}}>
				<B p={[0, 0.5, 0]} s={[0.05, 1.0, 0.05]} c="#6B6F76" />
				<B p={[0, 0.02, 0]} s={[0.35, 0.04, 0.35]} c="#4A4E55" />
				<B p={[0, 0.95, 0]} s={[0.04, 0.04, 0.3]} c="#6B6F76" />
				<group position={[0, 0.78, 0.17]} rotation={[0, 0, 0.12]}>
					<B p={[0, 0, -0.01]} s={[w, 0.32, 0.015]} c="#FFF4D6" />
					<Sign p={[0, 0, 0.003]} w={w * 0.92} h={0.28} text={text} opts={{fg: '#B3261E', face: 'sans', weight: 800}} />
				</group>
			</group>
		);
	}
	const w = Math.max(1.3, 0.2 * text.length + 0.4);
	return (
		<group position={p} rotation={[0, yaw, 0]} scale={[k, k, k]} userData={{keepInView: true}}>
			{[-1, 1].map((s) => <B key={s} p={[s * (w / 2 - 0.12), 0.75, -0.03]} s={[0.07, 1.5, 0.07]} c="#5A4632" />)}
			<B p={[0, 1.55, -0.05]} s={[w, 0.62, 0.06]} c="#B3261E" />
			<B p={[0, 1.55, -0.015]} s={[w - 0.1, 0.52, 0.02]} c="#FFF4D6" />
			<Sign p={[0, 1.55, 0.0]} w={w - 0.18} h={0.44} text={text} opts={{fg: '#B3261E', face: 'sans', weight: 800}} />
		</group>
	);
};
