/**
 * FICTIONAL 3D comedy: Money Mistakes "You Sold Your Face for $1 Million." Made-up characters, no brands.
 * Chewbert wears your face -> takes your job/bank/birthday -> movie star: millions of JUPITER INCIDENT 2011 posters
 * (instanced) cover every wall, bus and window -> no refunds. Loop: last line stops on "you..." and the last frames are
 * the frame-0 close-up (PRE = 6 mapFrame). Keyed to samples/face/timeline.json.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES} from '../kit/Characters3D';
import {B, RoomSet, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor} from '../kit/Motion3D';
import {Debris, MoneyBurst} from '../kit/Physics3D';
import {POLISH} from '../kit/Style3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'job', 'posters', 'town', 'refund', 'loop'] as const;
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
		job: cueOf(tl, 'job'),
		bank: cueOf(tl, 'job', 'bank'),
		birthday: cueOf(tl, 'job', 'birthday'),
		posters: cueOf(tl, 'posters'),
		four: cueOf(tl, 'posters', 'four'),
		town: cueOf(tl, 'town'),
		wall: cueOf(tl, 'town', 'wall'),
		bus: cueOf(tl, 'town', 'bus'),
		window: cueOf(tl, 'town', 'window'),
		refund: cueOf(tl, 'refund'),
		nonref: cueOf(tl, 'refund', 'nonrefundable'),
		loop: cueOf(tl, 'loop'),
		scare: cueOf(tl, 'loop', 'you', 1) + 2,
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));
const hash = (n: number) => {
	const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

/* ───────────── layout ───────────── */
const YOU: Vec3 = [-1.0, 0.14, -3.4];
const LORD: Vec3 = [0.25, 0.14, -3.8];
const GS = 1.5; // Chewbert scale
const WALL_Z = -10.5;

/* ───────────── your face, worn by Chewbert ───────────── */
const skin = new THREE.MeshStandardMaterial({color: '#D9A066', roughness: 0.8, flatShading: true});
const skinDark = new THREE.MeshStandardMaterial({color: '#B97E48', roughness: 0.8, flatShading: true});
const hairM = new THREE.MeshStandardMaterial({color: '#1A1410', roughness: 0.9, flatShading: true});
const white = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.6});
const pupilM = new THREE.MeshStandardMaterial({color: '#161616', roughness: 0.5});
const lipM = new THREE.MeshStandardMaterial({color: '#7A2A22', roughness: 0.7});

/** Placed in Chewbert's local space, right in front of his head. */
export const FaceMask: React.FC<{mood?: 'smug' | 'shocked' | 'worried' | 'scare'; shades?: boolean}> = ({mood = 'smug', shades = false}) => {
	const lid = mood === 'smug' ? 0.45 : 1;
	const scare = mood === 'scare';
	return (
		<group position={[0, 0.83, 0.6]}>
			<mesh material={skin} scale={[0.23, 0.28, 0.025]}><boxGeometry args={[1, 1, 1]} /></mesh>
			<mesh material={hairM} position={[0, 0.15, 0.004]} scale={[0.245, 0.075, 0.032]}><boxGeometry args={[1, 1, 1]} /></mesh>
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.055, 0.035, 0.016]}>
					{scare && <mesh material={pupilM} position={[0, 0, 0.01]} scale={[0.07, 0.085, 0.012]}><boxGeometry args={[1, 1, 1]} /></mesh>}
					{!shades && !scare && (
						<>
							<mesh material={white} scale={[0.055, 0.035 * lid, 0.01]}><boxGeometry args={[1, 1, 1]} /></mesh>
							<mesh material={pupilM} position={[0, 0, 0.007]} scale={[0.022, 0.026 * lid, 0.008]}><boxGeometry args={[1, 1, 1]} /></mesh>
						</>
					)}
					<mesh material={hairM} position={[0, 0.036 + (mood === 'worried' ? s * -0.004 : 0), 0.004]} rotation={[0, 0, mood === 'worried' ? s * 0.25 : mood === 'smug' ? s * -0.12 : 0]} scale={[0.06, 0.012, 0.01]}><boxGeometry args={[1, 1, 1]} /></mesh>
				</group>
			))}
			{shades && <mesh material={pupilM} position={[0, 0.035, 0.022]} scale={[0.19, 0.045, 0.014]}><boxGeometry args={[1, 1, 1]} /></mesh>}
			<mesh material={skinDark} position={[0, -0.015, 0.024]} scale={[0.035, 0.06, 0.03]}><boxGeometry args={[1, 1, 1]} /></mesh>
			<mesh material={hairM} position={[0, -0.06, 0.02]} scale={[0.1, 0.016, 0.012]}><boxGeometry args={[1, 1, 1]} /></mesh>
			{scare && <mesh material={pupilM} position={[0, -0.08, 0.02]} scale={[0.1, 0.11, 0.014]}><boxGeometry args={[1, 1, 1]} /></mesh>}
			<mesh material={lipM} visible={!scare} position={[mood === 'smug' ? 0.012 : 0, -0.095, 0.016]} scale={[mood === 'shocked' ? 0.04 : 0.075, mood === 'shocked' ? 0.05 : 0.014, 0.01]}><boxGeometry args={[1, 1, 1]} /></mesh>
			{mood === 'smug' && <mesh material={lipM} position={[0.05, -0.085, 0.016]} rotation={[0, 0, 0.5]} scale={[0.03, 0.01, 0.01]}><boxGeometry args={[1, 1, 1]} /></mesh>}
		</group>
	);
};

/* ───────────── the JUPITER INCIDENT 2011 poster (original art) ───────────── */
let posterMat: THREE.MeshBasicMaterial | null = null;
const getPosterMat = () => {
	if (posterMat) return posterMat;
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 384;
	const g = c.getContext('2d')!;
	const bg = g.createLinearGradient(0, 0, 0, 384);
	bg.addColorStop(0, '#0B1030');
	bg.addColorStop(1, '#1B2A66');
	g.fillStyle = bg;
	g.fillRect(0, 0, 256, 384);
	g.fillStyle = '#FFFFFF';
	for (let i = 0; i < 40; i++) g.fillRect(hash(i) * 256, hash(i + 90) * 250, 2, 2);
	g.fillStyle = '#E8873A';
	g.beginPath();
	g.arc(190, 95, 58, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = '#C46A28';
	g.fillRect(140, 80, 100, 10);
	g.fillRect(138, 108, 104, 8);
	g.strokeStyle = '#9AD4FF';
	g.lineWidth = 6;
	g.beginPath();
	g.arc(105, 230, 82, 0, Math.PI * 2);
	g.stroke();
	g.fillStyle = '#EDEDED';
	g.beginPath();
	g.ellipse(105, 235, 48, 60, 0, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = '#C9C9C9';
	g.beginPath();
	g.moveTo(70, 190); g.lineTo(50, 150); g.lineTo(88, 178); g.fill();
	g.beginPath();
	g.moveTo(140, 190); g.lineTo(160, 150); g.lineTo(122, 178); g.fill();
	g.fillStyle = '#D9A066';
	g.fillRect(78, 200, 54, 66);
	g.fillStyle = '#1A1410';
	g.fillRect(76, 192, 58, 14);
	g.fillStyle = '#FFFFFF';
	g.fillRect(86, 218, 14, 9);
	g.fillRect(110, 218, 14, 9);
	g.fillStyle = '#161616';
	g.fillRect(91, 220, 6, 7);
	g.fillRect(115, 220, 6, 7);
	g.fillRect(92, 248, 26, 5);
	g.fillStyle = '#FFFFFF';
	g.font = '900 31px "Arial Black", Impact, sans-serif';
	g.textAlign = 'center';
	g.fillText('JUPITER', 128, 330);
	g.fillText('INCIDENT', 128, 360);
	g.fillStyle = '#FFD400';
	g.font = '900 38px "Arial Black", Impact, sans-serif';
	g.fillText('2011', 128, 300);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	posterMat = new THREE.MeshBasicMaterial({map: tex, side: THREE.DoubleSide, toneMapped: false});
	return posterMat;
};

type PItem = {p: Vec3; r: Vec3; s: number};
/** One draw call for thousands of posters. `items` is rebuilt every frame (pure function of the frame). */
const Posters: React.FC<{items: PItem[]}> = ({items}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	const mat = useMemo(() => getPosterMat(), []);
	useLayoutEffect(() => {
		const m = ref.current;
		if (!m) return;
		const d = new THREE.Object3D();
		items.forEach((it, i) => {
			d.position.set(...it.p);
			d.rotation.set(...it.r);
			d.scale.setScalar(it.s);
			d.updateMatrix();
			m.setMatrixAt(i, d.matrix);
		});
		m.count = items.length;
		m.instanceMatrix.needsUpdate = true;
	});
	return (
		<instancedMesh ref={ref} args={[undefined, undefined, 2600]} material={mat} frustumCulled={false}>
			<planeGeometry args={[0.6, 0.9]} />
		</instancedMesh>
	);
};

const COLS = 46;
const ROWS = 30;
const wallItems = (count: number): PItem[] => {
	const out: PItem[] = [];
	const cx = (COLS - 1) / 2;
	for (let i = 0; i < COLS * ROWS; i++) {
		const c = i % COLS;
		const r = Math.floor(i / COLS);
		const dist = Math.hypot((c - cx) / cx, (r - 6) / ROWS) / 1.3;
		const rank = (0.35 * hash(i) + 0.65 * dist) * 1;
		if (rank * COLS * ROWS > count) continue;
		out.push({p: [(c - cx) * 0.62, 0.55 + r * 0.92, WALL_Z + 0.03 * hash(i + 7)], r: [0, 0, (hash(i + 3) - 0.5) * 0.12], s: 0.95 + 0.1 * hash(i + 11)});
	}
	return out;
};


/* ───────────── the premiere crowd (instanced) ───────────── */
const BODY_COLS = ['#E74C3C', '#3E7CB1', '#27AE60', '#8E44AD', '#E67E22', '#F4F1EA', '#2C3E50', '#16A085', '#D35480', '#C0392B', '#F1C40F', '#111111'].map((c) => new THREE.Color(c));
const SKINS = ['#F2CDB0', '#E8B994', '#D99A6C', '#BE8256', '#9A6440', '#6E452C'].map((c) => new THREE.Color(c));
type Person = {x: number; z: number; side: number; ph: number; body: number; skin: number; cam: boolean; spd: number};
const PEOPLE: Person[] = (() => {
	const out: Person[] = [];
	for (const side of [-1, 1]) {
		for (let r = 0; r < 8; r++) {
			for (let k = 0; k < 21; k++) {
				const i = out.length;
				out.push({x: side * (2.0 + r * 0.78 + (hash(i + 3) - 0.5) * 0.35), z: -10 + k * 0.66 + (hash(i + 8) - 0.5) * 0.4, side, ph: hash(i + 21) * 6.28, body: Math.floor(hash(i + 31) * BODY_COLS.length), skin: Math.floor(hash(i + 41) * SKINS.length), cam: r === 0 && hash(i + 51) > 0.35, spd: 0.35 + hash(i + 61) * 0.3});
			}
		}
	}
	for (let r = 0; r < 3; r++) {
		for (let k = 0; k < 15; k++) {
			const i = out.length;
			const x = -4.6 + k * 0.66 + (hash(i + 3) - 0.5) * 0.3;
			out.push({x, z: -6.0 - r * 0.85 + (hash(i + 8) - 0.5) * 0.3, side: x < 0 ? -1 : 1, ph: hash(i + 21) * 6.28, body: Math.floor(hash(i + 31) * BODY_COLS.length), skin: Math.floor(hash(i + 41) * SKINS.length), cam: r === 0 && hash(i + 51) > 0.3, spd: 0.35 + hash(i + 61) * 0.3});
		}
	}
	return out;
})();
const flashMat = new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
const Crowd: React.FC<{fr: number; visible: boolean; disperse: number; flashes: boolean}> = ({fr, visible, disperse, flashes}) => {
	const bodies = useRef<THREE.InstancedMesh>(null);
	const heads = useRef<THREE.InstancedMesh>(null);
	const cams = useRef<THREE.InstancedMesh>(null);
	const sparks = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		const d = new THREE.Object3D();
		let nc = 0;
		let ns = 0;
		PEOPLE.forEach((p, i) => {
			const k = disperse;
			const away = k * k * (14 + 10 * hash(i + 71));
			const x = p.x + p.side * away;
			const z = p.z + (hash(i + 5) - 0.5) * k * 7;
			const sc = visible ? Math.max(0, 1 - Math.pow(Math.max(0, (k - 0.55) / 0.45), 1.5)) : 0;
			const bob = (k < 0.05 ? 0.12 * Math.abs(Math.sin(fr * p.spd + p.ph)) : 0.05 * Math.abs(Math.sin(fr * 0.9 + p.ph))) * sc;
			d.rotation.set(0, Math.atan2(-p.side, 0.0) + (k > 0.05 ? p.side * 1.2 : 0), 0);
			d.position.set(x, 0.17 + 0.45 * sc + bob, z);
			d.scale.set(sc, sc, sc);
			d.updateMatrix();
			bodies.current!.setMatrixAt(i, d.matrix);
			bodies.current!.setColorAt(i, BODY_COLS[p.body]);
			d.position.set(x, 0.17 + 1.1 * sc + bob, z);
			d.updateMatrix();
			heads.current!.setMatrixAt(i, d.matrix);
			heads.current!.setColorAt(i, SKINS[p.skin]);
			if (p.cam && sc > 0.01) {
				d.position.set(x - p.side * 0.15, 0.17 + 1.2 * sc + bob, z);
				d.rotation.set(0, 0, 0);
				d.updateMatrix();
				cams.current!.setMatrixAt(nc++, d.matrix);
				if (flashes && hash(Math.floor(fr / 2) * 13 + i) > 0.94) {
					d.position.set(x - p.side * 0.32, 0.17 + 1.2 * sc + bob, z);
					d.scale.setScalar(0.5 + 0.4 * hash(fr + i));
					d.updateMatrix();
					sparks.current!.setMatrixAt(ns++, d.matrix);
				}
			}
		});
		const z = new THREE.Matrix4().makeScale(0, 0, 0);
		for (let i = nc; i < PEOPLE.length; i++) cams.current!.setMatrixAt(i, z);
		for (let i = ns; i < PEOPLE.length; i++) sparks.current!.setMatrixAt(i, z);
		for (const m of [bodies, heads, cams, sparks]) {
			m.current!.instanceMatrix.needsUpdate = true;
			if (m.current!.instanceColor) m.current!.instanceColor.needsUpdate = true;
		}
	});
	return (
		<group>
			<instancedMesh ref={bodies} args={[undefined, undefined, PEOPLE.length]} frustumCulled={false}>
				<boxGeometry args={[0.46, 0.9, 0.3]} />
				<meshStandardMaterial roughness={0.9} flatShading />
			</instancedMesh>
			<instancedMesh ref={heads} args={[undefined, undefined, PEOPLE.length]} frustumCulled={false}>
				<icosahedronGeometry args={[0.17, 1]} />
				<meshStandardMaterial roughness={0.85} flatShading />
			</instancedMesh>
			<instancedMesh ref={cams} args={[undefined, undefined, PEOPLE.length]} frustumCulled={false}>
				<boxGeometry args={[0.2, 0.14, 0.12]} />
				<meshStandardMaterial color="#1A1A1A" roughness={0.6} />
			</instancedMesh>
			<instancedMesh ref={sparks} args={[undefined, undefined, PEOPLE.length]} material={flashMat} frustumCulled={false}>
				<icosahedronGeometry args={[0.28, 1]} />
			</instancedMesh>
		</group>
	);
};

const beamMat = new THREE.MeshBasicMaterial({color: '#BFD8FF', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false});
const Spotlights: React.FC<{fr: number; on: number}> = ({fr, on}) => {
	if (on <= 0.02) return null;
	return (
		<group>
			{[[-4, -9], [4, -9], [-4.5, -3], [4.5, -3], [0, -12]].map(([x, z], i) => (
				<mesh key={i} position={[x!, 4.2, z!]} rotation={[Math.sin(fr * 0.05 + i) * 0.25, 0, -Math.sign(x!) * (0.35 + 0.1 * Math.sin(fr * 0.07 + i * 2))]} scale={[1, 1, 1]} material={beamMat}>
					<coneGeometry args={[1.5 * on, 8.4, 20, 1, true]} />
				</mesh>
			))}
		</group>
	);
};

export const Face3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const P = phases(tl);
	const fr = P.mapFrame(raw);
	const cues = shotCues(tl);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const local = Math.max(0, fr - cues[shot]);

	const walkK = shot === 'posters' ? sm((fr - P.posters) / Math.max(30, P.town - P.posters - 6)) : 0;
	const scareK = shot === 'loop' ? clamp01((fr - P.scare + 1) / 3) : 0;
	const disperse = shot === 'refund' || shot === 'loop' ? clamp01((fr - P.refund - 14) / Math.max(10, P.scare - P.refund - 22)) : 0;
	const crowdOn = shot !== 'town';
	const spots = shot === 'refund' || shot === 'loop' ? 1 - disperse : 1;
	/* poster counts */
	const grow = shot === 'posters' ? sm((fr - P.four) / 40) : fr > P.town || shot === 'town' || shot === 'refund' || shot === 'loop' ? 1 : 0;
	const wallCount = shot === 'hook' || shot === 'job' ? 150 : Math.round(150 + (COLS * ROWS - 150) * (fr > P.refund && shot !== 'posters' ? 1 : grow));
	const items: PItem[] = wallItems(wallCount);

	/* posters (and bills) whoosh past the camera while Chewbert struts down the carpet */
	if (shot === 'posters' && fr >= P.posters) {
		const t = fr - P.posters;
		for (let i = 0; i < 420; i++) {
			const t0 = i * 0.16;
			if (t < t0) continue;
			const k = (t - t0) / 34;
			if (k > 1) continue;
			const side = hash(i + 1) < 0.5 ? -1 : 1;
			items.push({p: [side * (0.9 + hash(i + 6) * 2.6) + 0.2, 0.4 + hash(i + 5) * 3.6, -7 + k * 10], r: [k * 5 * (hash(i + 2) - 0.5), k * 6 * (hash(i + 4) - 0.5), k * 8 * (hash(i + 8) - 0.5)], s: 0.7 + 0.5 * hash(i + 9)});
		}
	}

	/* bus + window (town) */
	const busX = 5.2;
	const winX = 10.5;
	if (shot === 'town' || shot === 'refund' || shot === 'loop') {
		for (let i = 0; i < 8; i++) items.push({p: [busX - 1.5 + i * 0.43, 0.95, -3.4 + 0.02], r: [0, 0, 0], s: 0.62});
		for (let i = 0; i < 6; i++) items.push({p: [winX - 0.6 + (i % 3) * 0.6, 2.5 - Math.floor(i / 3) * 0.86, -4.52], r: [0, 0, 0], s: 0.9});
	}

	/* ── cameras ── */
	const hookHead = [0.2, 1.4, -3.28] as Vec3;
	const close0 = cam([0.75, 1.5, -1.45], hookHead, 42);
	const wide0 = cam([1.3, 1.9, 0.6], [0.0, 1.3, -3.8], 48);
	let camera: Cam;
	if (shot === 'hook') {
		camera = mixCam(close0, cam([1.0, 1.6, -0.6], [0.15, 1.3, -3.4], 46), sm((fr + 4) / 70));
	} else if (shot === 'job') {
		camera = mixCam(cam([0.7, 1.5, -1.8], hookHead, 42), cam([0.4, 2.0, 0.9], [0.1, 1.8, -3.5], 54), sm(local / 70));
		camera = snapZoom(camera, fr, P.bank, 0.85, 5);
	} else if (shot === 'posters') {
		camera = mixCam(cam([0.9, 1.5, 2.2], [0.2, 1.1, -3.4], 56), cam([0.4, 1.7, 3.2], [0.2, 1.0, -1.8], 56), walkK);
		camera = impact(camera, fr, P.four + 8, 0.8, 10);
	} else if (shot === 'town') {
		const a = cam([0.2, 3.0, 2.0], [0.2, 4.2, -5.0], 60);
		const b = cam([busX + 0.2, 1.8, 0.3], [busX, 1.0, -3.4], 50);
		const c = cam([winX + 0.1, 2.2, -1.0], [winX, 2.3, -4.5], 44);
		camera = fr < P.bus ? a : fr < P.window ? mixCam(b, cam([busX + 0.5, 1.7, 0.1], [busX + 0.2, 1.0, -3.4], 50), sm((fr - P.bus) / 20)) : mixCam(b, c, sm((fr - P.bus) / Math.max(10, P.window - P.bus + 4)));
		camera = impact(camera, fr, P.window + 2, 1.5, 12);
	} else if (shot === 'refund') {
		camera = mixCam(cam([-0.4, 1.6, 0.8], [-0.35, 1.2, -3.6], 54), cam([-0.2, 1.5, 0.3], [-0.2, 1.2, -3.6], 52), sm(local / 60));
	} else {
		camera = mixCam(cam([0.6, 1.6, 0.0], [0.1, 1.3, -3.6], 52), close0, sm(local / Math.max(8, P.last - cues.loop - PRE - 2)));
	}
	camera = shot === 'loop' && scareK > 0 ? impact(camera, fr, P.scare, 2.2, 6) : camera;
	camera = handheld(camera, fr, shot === 'loop' && scareK > 0 ? 3.2 : shot === 'refund' || shot === 'loop' ? 0.7 : 0.35, 48);

	/* ── characters ── */
	const youFace = shot === 'refund' ? 'worried' : 'shocked';
	const youPos: Vec3 = shot === 'refund' ? [-1.1, 0.14, -3.4] : YOU;
	const shades = shot === 'posters' || shot === 'town';
	const mood: 'smug' | 'shocked' | 'worried' = shot === 'refund' ? 'smug' : 'smug';

	const scareE = Math.pow(scareK, 0.7) * 0.36;
	const gsc = GS * (1 + scareE * 0.6);
	const lordPos: Vec3 = shot === 'loop' ? [0.2 + scareE * 0.6, 1.4 - 0.84 * gsc, -3.8 + scareE * 1.3] : shot === 'posters' ? [0.2, 0.14 + 0.025 * Math.abs(Math.sin(fr * 0.5)), -9.0 + 8.5 * walkK] : LORD;
	const stage = roomStage('street', 'night');
	const winBroken = shot === 'town' && fr >= P.window + 2;

	return (
		<Stage3D
			width={width}
			height={height}
			camera={toStage(camera)}
			{...stage}
			sky="#10162E"
			polish={{...POLISH, bloom: 0.1, vignette: 0.36, grade: 0.4}}
			avoid={false}
		>
			<RoomSet kind="street" mood="night" frame={fr} clear />
			<B p={[0, 5, WALL_Z - 0.2]} s={[30, 12, 0.3]} c="#3A3F5A" />
			<Posters items={items} />
				<Crowd fr={fr} visible={crowdOn} disperse={disperse} flashes={shot === 'hook' || shot === 'job' || shot === 'posters'} />
				<Spotlights fr={fr} on={spots} />

			{shot === 'posters' && (
				<group>
					<B p={[0.2, 0.17, -4.5]} s={[1.7, 0.04, 14]} c="#B3122E" />
					{[-1, 1].flatMap((sd) => [-10.4, -8.6, -6.8, -5.0, -3.2, -1.4, 0.4].map((z) => (
						<group key={sd + '_' + z} position={[0.2 + sd * 1.0, 0.17, z]}>
							<B p={[0, 0.3, 0]} s={[0.05, 0.6, 0.05]} c="#D4AF37" />
							<B p={[0, 0.62, 0]} s={[0.12, 0.08, 0.12]} c="#D4AF37" />
						</group>
					)))}
					{[0, 1, 2, 3, 4].map((i) => {
						const at = P.posters + 8 + i * 16;
						const k = clamp01((at - P.posters) / Math.max(30, P.town - P.posters - 6));
						return fr >= at && fr < at + 40 ? <MoneyBurst key={i} center={[0.2 + (i % 2 ? 0.7 : -0.7), 1.2, -9.0 + 8.0 * sm(k)]} frame={fr} at={at} bills={16} coins={6} power={1.0} seed={'carpet' + i} /> : null;
					})}
				</group>
			)}

			{/* bus + window set pieces */}
			{(shot === 'town' || shot === 'refund' || shot === 'loop') && (
				<group>
					<B p={[busX, 0.95, -3.7]} s={[3.8, 1.5, 1.1]} c="#F5C32A" />
					<B p={[busX, 0.25, -3.1]} s={[3.8, 0.2, 0.2]} c="#222222" />
					<B p={[winX, 1.6, -4.7]} s={[3.4, 4.4, 0.25]} c="#8E5B3A" />
					<B p={[winX, 2.4, -4.55]} s={[2.0, 1.9, 0.04]} c={winBroken ? '#1A1F2B' : '#A8D5E8'} />
				</group>
			)}
			{shot === 'town' && winBroken && (
				<Debris
					center={[winX, 2.4, -4.3]}
					n={26}
					frame={fr}
					at={P.window + 2}
					opts={{speed: 2.4, up: 1.6, gravity: 0.5, drag: 1.2, ground: 0.14, seed: 'glass'}}
					piece={() => (
						<mesh scale={[0.07, 0.01, 0.1]}>
							<boxGeometry args={[1, 1, 1]} />
							<meshStandardMaterial color="#CFEFFF" transparent opacity={0.8} />
						</mesh>
					)}
				/>
			)}

			{/* you */}
			<Actor {...HERO} m={{position: youPos, facing: 1.2, pose: shot === 'hook' ? POSES.shocked : POSES.shocked}} expression={youFace} />

			{/* Chewbert wearing your face */}
			<group position={lordPos} rotation={[0, shot === 'refund' ? -0.55 : scareE * 0.45, (shot === 'refund' || shot === 'loop') ? 0.16 * sm((fr - P.refund) / Math.max(1, P.scare - P.refund)) : 0]} scale={gsc}>
				<Chewbert frame={fr + 36} face={'neutral'} chewing={false} walk={shot === 'posters' ? fr * 0.55 : 0} />
				<FaceMask mood={scareK > 0 ? 'scare' : mood} shades={shades} />
				{shot === 'refund' && fr < P.nonref && null}
			</group>

			{/* job / bank / birthday signs over Chewbert */}
			{shot === 'job' && (
				<group>
					{[
						['YOUR JOB', cues.job, '#1F6FEB'],
						['YOUR BANK', P.bank, '#2E9E5B'],
						['YOUR BIRTHDAY', P.birthday, '#D6336C'],
					].map(([t, at, col], i) =>
						fr >= (at as number) ? (
							<group key={i} position={[(i - 1) * 0.1 - 0.05, 2.7 - i * 0.02, -3.3]} scale={1 + 0.35 * Math.max(0, 1 - (fr - (at as number)) / 6)}>
								<Sign p={[0, -i * 0.01, 0]} w={1.9} h={0.42} text={t as string} opts={{fg: '#FFFFFF', bg: col as string, face: 'sans', weight: 900}} res={110} />
							</group>
						) : null
					)}
				</group>
			)}
			{shot === 'job' && fr >= P.bank && fr < P.bank + 20 && <MoneyBurst center={[0.3, 1.2, -3.0]} frame={fr} at={P.bank} bills={14} coins={6} power={0.8} seed="face1" />}

			{/* refund desk + stamp */}
			{shot === 'refund' && (
				<group>
					<Sign p={[-0.4, 3.0, -4.6]} w={1.8} h={0.4} text="REFUNDS" opts={{fg: '#FFD400', bg: '#1A1530', face: 'sans', weight: 900}} res={110} />
					{fr >= P.nonref && (
						<group position={[-0.4, 2.2, -3.0]} rotation={[0, 0, -0.12]} scale={1 + 0.4 * Math.max(0, 1 - (fr - P.nonref) / 6)}>
							<Sign p={[0, 0, 0]} w={2.1} h={0.45} text="NON-REFUNDABLE" opts={{fg: '#FFFFFF', bg: '#C62828', face: 'sans', weight: 900}} res={120} />
						</group>
					)}
				</group>
			)}
		</Stage3D>
	);
};
