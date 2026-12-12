/**
 * LOOK OVERHAUL step 7a: new buildings with insides (docs/LOOK_OVERHAUL.md section 5.1-5.6).
 * Six walk-in sets at human scale (1 unit = 1 m), open towards +Z like the other room sets, each about 16 m wide,
 * 12 m deep and 4.5 m tall, with a ready hero spot and two camera moves in INTERIORS:
 *   Hospital, Casino, FastFood, Gym, Terminal (airport), NewsStudio.
 * Every moving part (monitor line, reels, roulette, fryer bubbles, treadmills, carousel, ticker, clock) is a pure
 * function of the frame; blinking lights change on slow steady rhythms, never for one frame. All signs are made up.
 * All opt-in; nothing here changes an existing episode.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, mc, shade, RoomShell} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, POSES, type Pose} from './Characters3D';
import {gait} from './Moves3D';
import {Jet} from './Areas3D';
import {LightPool} from './Streets3D';
import type {Cam} from './CameraFX';
import {clamp01, type Vec3} from './materials';

const FPS = 30;
const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
const Cyl: React.FC<{p: Vec3; r?: Vec3; rt: number; rb?: number; h: number; c?: string; seg?: number; m?: THREE.Material}> = ({p, r, rt, rb, h, c = '#888', seg = 16, m}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);
const Ball: React.FC<{p: Vec3; r: number; c?: string; s?: Vec3; m?: THREE.Material}> = ({p, r, c = '#888', s, m}) => (
	<mesh position={p} scale={s} castShadow receiveShadow material={m ?? mc(c)}>
		<sphereGeometry args={[r, 14, 10]} />
	</mesh>
);
const lit = (c: string, k = 1) => mc(c, 0.5, c, Math.round(clamp01(k) * 20) / 10);
const glassM = new THREE.MeshPhysicalMaterial({color: '#CFE6F0', roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false});
const mirrorM = new THREE.MeshStandardMaterial({color: '#DDE4EA', roughness: 0.04, metalness: 1});
const goldM = new THREE.MeshStandardMaterial({color: '#E0B43A', roughness: 0.25, metalness: 1});
const chromeM = new THREE.MeshStandardMaterial({color: '#C9CDD2', roughness: 0.2, metalness: 1});

/* ── floors ── */
type FloorKind = 'lino' | 'checker' | 'carpet' | 'rubber' | 'terrazzo' | 'tile' | 'studio';
const floorCache = new Map<string, THREE.MeshStandardMaterial>();
/** Patterned floor materials drawn once on a canvas and cached: hospital lino, diner checker, casino carpet, gym rubber, terminal terrazzo, white tile, studio black. */
export const floorMat = (kind: FloorKind, w = 16, d = 12) => {
	const key = `${kind}${w}${d}`;
	let m = floorCache.get(key);
	if (m) return m;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	let rep = 4;
	if (kind === 'lino') {
		g.fillStyle = '#BFD8D2';
		g.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 400; i++) {
			g.fillStyle = `rgba(255,255,255,${rnd('ln', i) * 0.25})`;
			g.fillRect(rnd('ln', i + 1) * 256, rnd('ln', i + 2) * 256, 3, 2);
		}
		g.strokeStyle = 'rgba(0,0,0,0.08)';
		g.strokeRect(0, 0, 256, 256);
		rep = 6;
	} else if (kind === 'checker') {
		for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
			g.fillStyle = (x + y) % 2 ? '#F2EEE6' : '#2A2A2E';
			g.fillRect(x * 32, y * 32, 32, 32);
		}
		rep = 3;
	} else if (kind === 'carpet') {
		g.fillStyle = '#8E1F2A';
		g.fillRect(0, 0, 256, 256);
		g.strokeStyle = '#D9A93A';
		g.lineWidth = 3;
		for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
			const cx = x * 64 + 32;
			const cy = y * 64 + 32;
			g.beginPath();
			g.moveTo(cx, cy - 22);
			g.lineTo(cx + 22, cy);
			g.lineTo(cx, cy + 22);
			g.lineTo(cx - 22, cy);
			g.closePath();
			g.stroke();
			g.fillStyle = '#2A1A4A';
			g.beginPath();
			g.arc(cx, cy, 6, 0, Math.PI * 2);
			g.fill();
		}
		rep = 5;
	} else if (kind === 'rubber') {
		g.fillStyle = '#26282C';
		g.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 900; i++) {
			g.fillStyle = ['#3E7CB1', '#5A5E66', '#8A8E96'][i % 3]!;
			g.fillRect(rnd('rb', i) * 256, rnd('rb', i + 1) * 256, 2, 2);
		}
		g.strokeStyle = 'rgba(0,0,0,0.5)';
		g.strokeRect(0, 0, 256, 256);
		rep = 8;
	} else if (kind === 'terrazzo') {
		g.fillStyle = '#E4DED2';
		g.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 500; i++) {
			g.fillStyle = ['#9EA3A8', '#C9734F', '#6B7F99', '#F2EEE6'][i % 4]!;
			g.beginPath();
			g.arc(rnd('tz', i) * 256, rnd('tz', i + 1) * 256, 1 + rnd('tz', i + 2) * 2.5, 0, Math.PI * 2);
			g.fill();
		}
		rep = 4;
	} else if (kind === 'tile') {
		g.fillStyle = '#F2F2EE';
		g.fillRect(0, 0, 256, 256);
		g.strokeStyle = '#C8C8C2';
		g.lineWidth = 3;
		for (let k = 0; k <= 256; k += 64) {
			g.beginPath();
			g.moveTo(k, 0);
			g.lineTo(k, 256);
			g.stroke();
			g.beginPath();
			g.moveTo(0, k);
			g.lineTo(256, k);
			g.stroke();
		}
		rep = 4;
	} else {
		g.fillStyle = '#18191C';
		g.fillRect(0, 0, 256, 256);
		rep = 1;
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(w / rep, d / rep);
	t.anisotropy = 8;
	m = new THREE.MeshStandardMaterial({map: t, roughness: kind === 'terrazzo' || kind === 'tile' ? 0.25 : kind === 'studio' ? 0.4 : 0.85});
	floorCache.set(key, m);
	return m;
};
const W = 16;
const D = 12;
const H = 4.5;
const Shell: React.FC<{floor: FloorKind; wall: string; lower?: string; trim?: string}> = ({floor, wall, lower, trim}) => (
	<RoomShell w={W} d={D} h={H} floor={floorMat(floor, W, D)} wall={mc(wall, 0.9)} lower={lower ? mc(lower, 0.7) : undefined} trim={trim} />
);
/** A row of ceiling light panels near the top of the open room (seen from the front they read as a ceiling). */
const CeilingLights: React.FC<{rows?: number; cols?: number; c?: string; y?: number; strength?: number}> = ({rows = 2, cols = 4, c = '#F4F8FF', y = H - 0.05, strength = 1}) => (
	<group>
		{Array.from({length: rows * cols}, (_, k) => (
			<B key={k} p={[-W / 2 + (W / cols) * ((k % cols) + 0.5), y, -D / 2 + (D / (rows + 1)) * (Math.floor(k / cols) + 0.6)]} s={[1.6, 0.06, 0.6]} m={lit(c, strength)} shadow={false} />
		))}
	</group>
);
/** A lit screen with words on it (no real logos). */
const Screen: React.FC<{p: Vec3; r?: Vec3; w: number; h: number; text: string; fg?: string; bg?: string; frame?: number}> = ({p, r, w, h, text, fg = '#FFFFFF', bg = '#1F3A5A'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0, -0.04]} s={[w + 0.08, h + 0.08, 0.06]} c="#1A1A1A" />
		<Sign p={[0, 0, 0]} w={w} h={h} text={text} opts={{fg, bg, face: 'sans', weight: 800}} lit />
	</group>
);
const Person: React.FC<{p: Vec3; f?: number; pose?: Pose; top?: string; legs?: string; hair?: React.ComponentProps<typeof Character>['hair']; frame: number; i?: number; expression?: React.ComponentProps<typeof Character>['expression']; rightHand?: React.ReactNode; leftHand?: React.ReactNode; headProp?: React.ReactNode; scale?: number}> = ({p, f = 0, pose = POSES.stand, top = '#3E7CB1', legs = '#2E3A55', hair = 'short', frame, i = 0, expression = 'neutral', rightHand, leftHand, headProp, scale}) => (
	<Character position={p} facing={f} pose={pose} top={top} legs={legs} hair={hair} expression={expression} blink={(frame + i * 23) % 90 < 3} rightHand={rightHand} leftHand={leftHand} headProp={headProp} scale={scale} skin={['#F1C9A5', '#E0AC86', '#C68B62', '#9A6644', '#6E4530'][i % 5]} />
);
const Headset: React.FC = () => (
	<group position={[0, 0.02, 0]}>
		<mesh rotation={[0, 0, 0]}>
			<torusGeometry args={[0.13, 0.012, 6, 16, Math.PI]} />
			<meshStandardMaterial color="#222" />
		</mesh>
		<B p={[0.13, -0.05, 0]} s={[0.04, 0.07, 0.07]} c="#222" />
		<B p={[-0.13, -0.05, 0]} s={[0.04, 0.07, 0.07]} c="#222" />
		<B p={[0.1, -0.12, 0.08]} s={[0.01, 0.01, 0.12]} c="#222" />
	</group>
);
/** A simple counter / desk. Front = +Z. */
const Desk: React.FC<{p: Vec3; w: number; d?: number; h?: number; c?: string; top?: string; r?: number}> = ({p, w, d = 0.8, h = 1.05, c = '#E8E2D4', top = '#6B5A44', r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, h / 2, 0]} s={[w, h, d]} c={c} />
		<B p={[0, h + 0.025, -0.05]} s={[w + 0.06, 0.05, d + 0.15]} c={top} />
	</group>
);

/* ═════════════════ 5.1 Hospital ═════════════════ */
/** Heart monitor (5.1): a green trace sweeps across with a beat spike; the dot moves smoothly, no blinking. */
export const HeartMonitor: React.FC<{p: Vec3; r?: number; frame: number; bpm?: number; flat?: boolean}> = ({p, r = 0, frame, bpm = 72, flat = false}) => {
	const n = 40;
	const period = (60 / bpm) * FPS;
	const head = (frame % 90) / 90;
	const ecg = (u: number) => {
		if (flat) return 0;
		const ph = ((u * 90) % period) / period;
		return ph > 0.42 && ph < 0.46 ? 0.6 : ph >= 0.46 && ph < 0.5 ? -0.35 : ph > 0.6 && ph < 0.7 ? 0.12 * Math.sin(((ph - 0.6) / 0.1) * Math.PI) : 0;
	};
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0, 0]} s={[0.7, 0.5, 0.18]} c="#D9DCE0" />
			<B p={[0, 0.02, 0.092]} s={[0.6, 0.38, 0.01]} c="#0C1A12" />
			{Array.from({length: n}, (_, k) => {
				const u = k / n;
				const age = (head - u + 1) % 1;
				const y = ecg(u) * 0.25;
				return age < 0.85 ? <B key={k} p={[-0.28 + u * 0.56, 0.02 + y * 0.6, 0.1]} s={[0.015, 0.012 + Math.abs(y) * 0.2, 0.004]} m={lit('#4CFF7A', 1 - age)} shadow={false} /> : null;
			})}
			<Ball p={[-0.28 + head * 0.56, 0.02 + ecg(head) * 0.15, 0.104]} r={0.012} m={lit('#C8FFD8', 1)} />
			<Sign p={[0.22, 0.15, 0.1]} w={0.12} h={0.06} text={flat ? '0' : String(bpm)} opts={{fg: '#4CFF7A', bg: '#0C1A12', face: 'mono', weight: 700}} lit />
		</group>
	);
};
/** A hospital bed with rails, a pillow, a blanket and an optional patient. Head at -Z. */
export const HospitalBed: React.FC<{p: Vec3; r?: number; frame: number; patient?: boolean; i?: number}> = ({p, r = 0, frame, patient = true, i = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.55, 0]} s={[1.0, 0.18, 2.1]} c="#E8ECEF" />
		<B p={[0, 0.68, 0.15]} s={[0.98, 0.08, 1.7]} c="#9EC3DE" />
		<B p={[0, 0.7, -0.78]} s={[0.6, 0.12, 0.35]} c="#FFFFFF" />
		<B p={[0, 0.85, -1.05]} s={[1.0, 0.75, 0.06]} c="#C9CDD2" />
		<B p={[0, 0.7, 1.05]} s={[1.0, 0.45, 0.06]} c="#C9CDD2" />
		{[-0.52, 0.52].map((x) => (
			<B key={x} p={[x, 0.82, -0.2]} s={[0.03, 0.22, 1.1]} c="#C9CDD2" />
		))}
		{[
			[-0.42, -0.95],
			[0.42, -0.95],
			[-0.42, 0.95],
			[0.42, 0.95],
		].map(([x, z], k) => (
			<group key={k}>
				<B p={[x!, 0.25, z!]} s={[0.04, 0.5, 0.04]} c="#9BA0A6" />
				<Ball p={[x!, 0.05, z!]} r={0.05} c="#2A2A2A" />
			</group>
		))}
		{patient ? <Person p={[0, 0.72, -0.2]} f={Math.PI} pose={{...POSES.sit, lift: -0.5}} frame={frame} i={i} top="#9EC3DE" hair={i % 2 ? 'bob' : 'buzz'} expression="worried" /> : null}
	</group>
);
const IVStand: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<Cyl p={[0, 1.0, 0]} rt={0.015} h={2.0} c="#C9CDD2" />
		{[0, 1, 2, 3, 4].map((k) => (
			<B key={k} p={[Math.cos((k / 5) * Math.PI * 2) * 0.2, 0.04, Math.sin((k / 5) * Math.PI * 2) * 0.2]} s={[0.25, 0.03, 0.03]} r={[0, -(k / 5) * Math.PI * 2, 0]} c="#C9CDD2" />
		))}
		<B p={[0, 1.95, 0]} s={[0.35, 0.02, 0.02]} c="#C9CDD2" />
		<B p={[0.15, 1.78, 0]} s={[0.12, 0.2, 0.05]} c="#E6F4FF" />
		<B p={[0.15, 1.3, 0.02]} s={[0.006, 0.75, 0.006]} c="#E6F4FF" shadow={false} />
	</group>
);
/** Curtain on a ceiling rail, gently swaying. Runs along X. */
const RailCurtain: React.FC<{p: Vec3; len: number; r?: number; frame: number; c?: string}> = ({p, len, r = 0, frame, c = '#7FB8B0'}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 2.6, 0]} s={[len, 0.04, 0.04]} c="#C9CDD2" />
		{Array.from({length: Math.round(len / 0.25)}, (_, k) => (
			<B key={k} p={[-len / 2 + 0.125 + k * 0.25, 1.55, Math.sin(k * 1.3) * 0.06 + Math.sin(frame * 0.03 + k) * 0.01]} s={[0.26, 2.0, 0.03]} r={[0, (k % 2 ? 0.35 : -0.35), 0]} c={shade(c, k % 2 ? 1 : 0.9)} />
		))}
	</group>
);
const Wheelchair: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.5, 0]} s={[0.5, 0.05, 0.45]} c="#2A2A2A" />
		<B p={[0, 0.8, -0.22]} s={[0.5, 0.55, 0.04]} c="#2A2A2A" />
		{[-0.3, 0.3].map((x) => (
			<mesh key={x} position={[x, 0.33, 0]} rotation={[0, Math.PI / 2, 0]}>
				<torusGeometry args={[0.3, 0.025, 6, 20]} />
				<meshStandardMaterial color="#9BA0A6" metalness={0.6} roughness={0.3} />
			</mesh>
		))}
		<B p={[0, 0.12, 0.3]} s={[0.4, 0.03, 0.12]} c="#555" />
	</group>
);
/** Hospital (5.1): a ward with beds, monitors, IV stands, curtains, gurney, crash cart, wheelchair, X-ray box;
 * a nurses' station; reception with a TAKE A NUMBER machine, waiting chairs, vending machine and wall TV. */
export const Hospital: React.FC<{frame: number; flatline?: number}> = ({frame, flatline}) => {
	const flat = flatline !== undefined && frame >= flatline;
	return (
		<group>
			<Shell floor="lino" wall="#E9F1EE" lower="#BFD8D2" trim="#FFFFFF" />
			<CeilingLights rows={2} cols={5} />
			{/* ward (left) */}
			{[-6.6, -4.2].map((x, k) => (
				<group key={x}>
					<HospitalBed p={[x, 0, -4.2]} frame={frame} i={k} />
					<HeartMonitor p={[x + 0.8, 1.5, -5.6]} frame={frame + k * 20} flat={k === 0 && flat} bpm={k ? 64 : 88} />
					<IVStand p={[x - 0.8, 0, -4.6]} />
				</group>
			))}
			<RailCurtain p={[-5.4, 0, -2.6]} len={1.0} r={Math.PI / 2} frame={frame} />
			<RailCurtain p={[-3, 0, -4.2]} len={3.2} r={Math.PI / 2} frame={frame} />
			{/* gurney and crash cart */}
			<group position={[-5.2, 0, 0.2]} rotation={[0, 1.4, 0]}>
				<B p={[0, 0.85, 0]} s={[0.7, 0.1, 2.0]} c="#E8ECEF" />
				<B p={[0, 0.45, 0]} s={[0.06, 0.8, 1.6]} c="#9BA0A6" />
				{[-0.85, 0.85].map((z) => (
					<Ball key={z} p={[0, 0.07, z]} r={0.07} c="#2A2A2A" />
				))}
			</group>
			<group position={[-7.2, 0, -1.2]}>
				<B p={[0, 0.55, 0]} s={[0.7, 1.0, 0.5]} c="#C62828" />
				{[0, 1, 2, 3].map((k) => (
					<B key={k} p={[0, 0.25 + k * 0.22, 0.255]} s={[0.6, 0.02, 0.01]} c="#8A1A1A" shadow={false} />
				))}
				<B p={[0, 1.15, 0]} s={[0.5, 0.2, 0.35]} c="#3A3F46" />
				<B p={[0, 1.15, 0.18]} s={[0.3, 0.12, 0.01]} m={lit('#FFB020', 0.6)} />
			</group>
			<Wheelchair p={[-2.6, 0, 1.0]} r={0.5} />
			<Wheelchair p={[-2.0, 0, 1.4]} r={0.3} />
			<group position={[-7.9, 2.1, 1.2]} rotation={[0, Math.PI / 2, 0]}>
				<B p={[0, 0, 0]} s={[1.0, 0.8, 0.06]} m={lit('#EAF4FF', 0.9)} />
				<B p={[0, 0, 0.035]} s={[0.25, 0.6, 0.01]} c="#7A8A9A" shadow={false} />
				<Ball p={[-0.15, 0.1, 0.04]} r={0.08} c="#5A6A7A" s={[1, 1.4, 0.1]} />
				<Ball p={[0.15, 0.1, 0.04]} r={0.08} c="#5A6A7A" s={[1, 1.4, 0.1]} />
			</group>
			{/* get-well balloon and flowers */}
			<group position={[-3.6, 0, -5.2]}>
				<B p={[0, 0.4, 0]} s={[0.5, 0.8, 0.4]} c="#E8ECEF" />
				<Cyl p={[0.1, 0.92, 0]} rt={0.06} h={0.25} c="#BFDDEA" />
				{[0, 1, 2, 3, 4].map((k) => (
					<Ball key={k} p={[0.1 + Math.cos(k) * 0.06, 1.1, Math.sin(k) * 0.06]} r={0.04} c={['#E05A8A', '#F2C14E', '#FFFFFF', '#C04040', '#8E5BA8'][k]} />
				))}
				<B p={[-0.1, 1.4, 0]} s={[0.004, 0.9, 0.004]} c="#999" shadow={false} />
				<group position={[-0.1, 1.95 + Math.sin(frame * 0.05) * 0.04, 0]} rotation={[0, 0, Math.sin(frame * 0.04) * 0.1]}>
					<Ball p={[0, 0, 0]} r={0.22} c="#F2C14E" s={[1, 1.15, 0.6]} />
					<Sign p={[0, 0, 0.135]} w={0.32} h={0.12} text="GET WELL" opts={{fg: '#C0392B', face: 'sans', weight: 900}} />
				</group>
			</group>
			{/* nurses' station (back right) */}
			<Desk p={[3.2, 0, -3.8]} w={4} c="#F2EEE6" top="#C9CDD2" />
			{[2, 4.2].map((x) => (
				<Screen key={x} p={[x, 1.38, -4.0]} w={0.5} h={0.32} text="CHARTS" bg="#20364A" />
			))}
			<Person p={[3.0, 0, -4.8]} f={0} pose={POSES.stand} top="#4FA3A0" legs="#4FA3A0" hair="bun" frame={frame} i={2} />
			<group position={[3.2, 2.2, -5.92]}>
				<B p={[0, 0, 0]} s={[3, 1.3, 0.04]} c="#FFFFFF" />
				<Sign p={[0, 0, 0.03]} w={2.8} h={1.1} text="BED 1 ... SMITH  BED 2 ... JONES  BED 3 ... YOU?" opts={{fg: '#2E5A8A', face: 'sans', weight: 700}} />
			</group>
			<group position={[6.5, 0, -5.6]}>
				<B p={[0, 1.2, 0]} s={[1.2, 1.8, 0.5]} c="#F2F2F2" />
				<mesh position={[0, 1.2, 0.26]} material={glassM}>
					<planeGeometry args={[1.0, 1.6]} />
				</mesh>
				{Array.from({length: 12}, (_, k) => (
					<Cyl key={k} p={[-0.4 + (k % 6) * 0.16, 0.7 + Math.floor(k / 6) * 0.6, 0]} rt={0.04} h={0.12} c={['#F2C14E', '#E05A47', '#FFFFFF'][k % 3]} />
				))}
				<B p={[-0.9, 1.1, 0.1]} s={[0.25, 0.3, 0.2]} c="#F2C14E" />
				<B p={[-0.9, 1.27, 0.1]} s={[0.25, 0.04, 0.2]} c="#C62828" />
			</group>
			{/* reception and waiting (front right) */}
			<Desk p={[5.4, 0, -0.2]} w={3.2} r={-Math.PI / 2} c="#E3EEF2" top="#9EC3DE" />
			<Sign p={[5.6, 3.3, -5.9]} w={2.6} h={0.5} text="RECEPTION" opts={{fg: '#FFFFFF', bg: '#2E7BC4', face: 'sans', weight: 900}} />
			<group position={[3.6, 0, 0.6]}>
				<Cyl p={[0, 0.6, 0]} rt={0.06} h={1.2} c="#C9CDD2" />
				<B p={[0, 1.3, 0]} s={[0.35, 0.3, 0.2]} c="#C62828" />
				<Sign p={[0, 1.3, 0.105]} w={0.3} h={0.12} text="TAKE A NUMBER" opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
				<Sign p={[0, 1.6, 0]} w={0.5} h={0.25} text={`NOW SERVING ${12 + Math.floor(frame / 90)}`} opts={{fg: '#FF6B4A', bg: '#111', face: 'mono', weight: 700}} lit />
			</group>
			{Array.from({length: 6}, (_, k) => (
				<group key={k} position={[0.6 + (k % 3) * 0.65, 0, 2.2 + Math.floor(k / 3) * 1.4]}>
					<B p={[0, 0.45, 0]} s={[0.55, 0.06, 0.5]} c="#2E7BC4" />
					<B p={[0, 0.75, -0.23]} s={[0.55, 0.55, 0.05]} c="#2E7BC4" />
					<B p={[0, 0.22, 0]} s={[0.05, 0.44, 0.05]} c="#9BA0A6" />
				</group>
			))}
			<Person p={[1.25, 0, 2.2]} f={0} pose={POSES.sit} top="#C0533A" hair="curly" frame={frame} i={3} expression="worried" />
			<group position={[7.5, 0, 2.0]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 0.95, 0]} s={[0.9, 1.9, 0.8]} c="#2E3440" />
				<mesh position={[-0.1, 1.15, 0.41]} material={glassM}>
					<planeGeometry args={[0.55, 1.2]} />
				</mesh>
				{Array.from({length: 12}, (_, k) => (
					<B key={k} p={[-0.3 + (k % 4) * 0.13, 0.75 + Math.floor(k / 4) * 0.35, 0.3]} s={[0.1, 0.18, 0.05]} c={['#E05A47', '#F2C14E', '#3E7CB1', '#5B8C5A'][k % 4]} />
				))}
				<B p={[0.32, 1.3, 0.41]} s={[0.12, 0.35, 0.02]} m={lit('#9FE0B0', 0.6)} />
			</group>
			<Screen p={[0.6, 3.0, -5.9]} w={1.6} h={0.9} text="WAIT TIME: YES" bg="#1F5FA8" />
			{/* signs and corridor */}
			<Sign p={[-1.2, 3.3, -5.92]} w={2.0} h={0.45} text="QUIET PLEASE" opts={{fg: '#FFFFFF', bg: '#4FA3A0', face: 'sans', weight: 900}} />
			{[-1.6, 7.6].map((x, k) => (
				<group key={x} position={[x, 0, k ? 4.4 : -5.92]} rotation={[0, k ? -Math.PI / 2 : 0, 0]}>
					<B p={[0, 1.05, 0.02]} s={[1.0, 2.1, 0.06]} c="#BFD8D2" />
					<Sign p={[0, 2.3, 0.06]} w={0.5} h={0.22} text={k ? '204' : '201'} opts={{fg: '#FFFFFF', bg: '#2E7BC4', face: 'sans', weight: 900}} />
				</group>
			))}
			{[-7.9, 7.9].map((x) => (
				<group key={x} position={[x, 1.2, -2]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
					<B p={[0, 0, 0]} s={[0.18, 0.3, 0.12]} c="#F2F2F2" />
					<Sign p={[0, 0.25, 0.065]} w={0.3} h={0.1} text="SANITISE" opts={{fg: '#2E7BC4', face: 'sans', weight: 900}} />
				</group>
			))}
			{/* the bill: a clipboard with a giant number */}
			<group position={[5.0, 1.12, -0.2]} rotation={[-1.3, 0, 0.2]}>
				<B p={[0, 0, 0]} s={[0.3, 0.4, 0.02]} c="#B58A5A" />
				<Sign p={[0, -0.02, 0.012]} w={0.27} h={0.3} text="BILL 48,000" opts={{fg: '#C62828', bg: '#FFFFFF', face: 'sans', weight: 900}} />
			</group>
			<group position={[2.9, 0.92, -5.8]}>
				<B p={[0, 0.2, 0]} s={[0.25, 0.3, 0.18]} c="#F2C14E" />
				<B p={[0, 0.37, 0]} s={[0.25, 0.04, 0.18]} c="#C62828" />
			</group>
		</group>
	);
};

/* ═════════════════ 5.2 Casino ═════════════════ */
const reelFace = (seed: number) => ['7', 'BAR', 'HAY', 'GOAT', '$'][seed % 5]!;
/** A slot machine (5.2): chase lights round the top, three reels that spin and stop one after another. */
export const SlotMachine: React.FC<{p: Vec3; r?: number; frame: number; spinAt?: number; i?: number}> = ({p, r = 0, frame, spinAt = 0, i = 0}) => {
	const t = frame - spinAt;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0.55, 0]} s={[0.8, 1.1, 0.7]} c="#2A2A40" />
			<B p={[0, 1.45, -0.05]} s={[0.8, 0.8, 0.6]} c="#C62828" />
			<B p={[0, 1.98, -0.1]} s={[0.8, 0.3, 0.5]} c="#E0B43A" />
			<Sign p={[0, 1.98, 0.155]} w={0.7} h={0.22} text="HAY JACKPOT" opts={{fg: '#C62828', bg: '#E0B43A', face: 'sans', weight: 900}} />
			{[-0.22, 0, 0.22].map((x, k) => {
				const stop = 40 + k * 14;
				const spin = t > 0 && t < stop ? (1 - smooth((t - stop + 12) / 12)) : 0;
				const sym = Math.floor((t > 0 ? Math.min(t, stop) : 0) / 3 + rnd('reel', i * 3 + k) * 5);
				return (
					<group key={k} position={[x, 1.45, 0.26]}>
						<B p={[0, 0, 0]} s={[0.18, 0.36, 0.02]} c="#F2EEE6" shadow={false} />
						<Sign p={[0, 0, 0.012]} w={0.17} h={0.14} text={reelFace(sym)} opts={{fg: '#1A1A1A', bg: '#F2EEE6', face: 'sans', weight: 900}} />
						{spin > 0.05 ? <B p={[0, 0, 0.015]} s={[0.17, 0.34, 0.005]} m={mc('#DDD8D0', 0.6)} shadow={false} /> : null}
					</group>
				);
			})}
			{Array.from({length: 10}, (_, k) => {
				const chase = (Math.sin(frame * 0.25 - k * 0.8) + 1) / 2;
				return <Ball key={k} p={[-0.36 + k * 0.08, 1.84, 0.26]} r={0.025} m={lit(k % 2 ? '#FFD34A' : '#FF5A5A', 0.3 + 0.7 * chase)} />;
			})}
			<group position={[0.46, 1.1, 0]} rotation={[t > 0 && t < 12 ? Math.sin((t / 12) * Math.PI) * 0.8 : 0, 0, 0]}>
				<Cyl p={[0, 0.25, 0]} rt={0.015} h={0.5} c="#C9CDD2" />
				<Ball p={[0, 0.52, 0]} r={0.05} c="#C62828" />
			</group>
			<B p={[0, 0.9, 0.36]} s={[0.6, 0.06, 0.1]} c="#3A3A55" />
		</group>
	);
};
/** A roulette table with a spinning wheel and a ball that circles, drops and settles. Front = +Z. */
export const RouletteTable: React.FC<{p: Vec3; r?: number; frame: number; spinAt?: number}> = ({p, r = 0, frame, spinAt = 0}) => {
	const t = Math.max(0, frame - spinAt);
	const wheelA = t * 0.05;
	const free = (u: number) => -(1 - Math.exp(-u / 60)) * 60 * 0.18;
	// after the ball drops (t 95) it rides the wheel from where it was, so its angle never jumps
	const ballA = t < 95 ? free(t) : wheelA + (free(95) - 95 * 0.05);
	const ballR = 0.38 - 0.1 * smooth((t - 70) / 20);
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0.45, 0]} s={[3.2, 0.9, 1.4]} c="#5A3A22" />
			<B p={[0.5, 0.92, 0]} s={[2.0, 0.04, 1.2]} c="#1E6B3A" />
			{Array.from({length: 24}, (_, k) => (
				<B key={k} p={[-0.3 + (k % 12) * 0.15, 0.945, -0.25 + Math.floor(k / 12) * 0.5]} s={[0.13, 0.005, 0.4]} c={k % 2 ? '#C62828' : '#1A1A1A'} shadow={false} />
			))}
			<group position={[-1.0, 0.95, 0]}>
				<Cyl p={[0, 0.04, 0]} rt={0.55} rb={0.6} h={0.12} c="#5A3A22" seg={32} />
				<group rotation={[0, wheelA, 0]}>
					{Array.from({length: 18}, (_, k) => (
						<mesh key={k} position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, (k / 18) * Math.PI * 2]}>
							<circleGeometry args={[0.45, 2, 0, (Math.PI * 2) / 18]} />
							<meshStandardMaterial color={k === 0 ? '#1E8B4A' : k % 2 ? '#C62828' : '#1A1A1A'} side={THREE.DoubleSide} />
						</mesh>
					))}
					<Cyl p={[0, 0.16, 0]} rt={0.08} h={0.1} m={goldM} />
				</group>
				<Ball p={[Math.cos(ballA) * ballR, 0.14, Math.sin(ballA) * ballR]} r={0.025} c="#FFFFFF" />
			</group>
			{[
				[0.6, -0.3, '#C62828'],
				[0.9, 0.2, '#1E5FA8'],
				[1.3, -0.1, '#E8E6E0'],
			].map(([x, z, c], k) => (
				<group key={k} position={[x as number, 0.94, z as number]}>
					{Array.from({length: 4 + k}, (_, j) => (
						<Cyl key={j} p={[0, 0.012 + j * 0.022, 0]} rt={0.04} h={0.02} c={c as string} seg={14} />
					))}
				</group>
			))}
		</group>
	);
};
/** A card table (poker or blackjack) with a dealer, chips and cards, and high stools. Front = +Z. */
export const CardTable: React.FC<{p: Vec3; r?: number; frame: number; kind?: 'poker' | 'blackjack'; i?: number}> = ({p, r = 0, frame, kind = 'poker', i = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<mesh position={[0, 0.85, 0]} scale={[1.6, 1, 1]} castShadow receiveShadow material={mc('#5A3A22')}>
			<cylinderGeometry args={[0.9, 0.85, 0.12, 32, 1, false, 0, Math.PI]} />
		</mesh>
		<mesh position={[0, 0.915, 0]} scale={[1.6, 1, 1]} rotation={[-Math.PI / 2, 0, 0]} material={mc('#1E6B3A', 0.9)}>
			<circleGeometry args={[0.8, 32, 0, Math.PI]} />
		</mesh>
		<B p={[0, 0.45, 0.2]} s={[0.3, 0.9, 0.3]} c="#3A2A1A" />
		{Array.from({length: kind === 'poker' ? 5 : 4}, (_, k) => (
			<B key={k} p={[-0.3 + k * 0.15, 0.922, -0.35]} s={[0.1, 0.004, 0.14]} r={[0, (k - 2) * 0.05, 0]} c="#FFFFFF" shadow={false} />
		))}
		{[-0.8, 0, 0.8].map((x, k) => (
			<group key={x} position={[x, 0.92, -0.55 + Math.abs(x) * 0.25]}>
				{Array.from({length: 3 + ((k + i) % 3)}, (_, j) => (
					<Cyl key={j} p={[0, 0.012 + j * 0.022, 0]} rt={0.04} h={0.02} c={['#C62828', '#1E5FA8', '#1A1A1A'][(j + k) % 3]} seg={14} />
				))}
			</group>
		))}
		{/* dealer in a vest */}
		<Person p={[0, 0, 0.75]} f={Math.PI} pose={{...POSES.stand, lArm: {fwd: 0.9, out: 0.1, bend: 0.6, twist: 0}, rArm: {fwd: 0.9 + Math.sin(frame * 0.1) * 0.08, out: 0.1, bend: 0.6, twist: 0}}} top="#8E1F2A" legs="#1A1A1A" hair="side" frame={frame} i={i + 4} />
		{[-1.0, 0, 1.0].map((x) => (
			<group key={x} position={[x, 0, -1.1 + Math.abs(x) * 0.3]}>
				<Cyl p={[0, 0.4, 0]} rt={0.04} h={0.8} c="#C9CDD2" />
				<Cyl p={[0, 0.82, 0]} rt={0.2} h={0.08} c="#8E1F2A" />
			</group>
		))}
	</group>
);
/** Casino (5.2): rows of slot machines, roulette, poker and blackjack tables, a cashier cage, a rising JACKPOT sign,
 * a bar, a velvet-rope VIP area, red carpet, chandeliers, mirrored pillars, a gold statue, a dome camera and NO CLOCKS. */
export const Casino: React.FC<{frame: number; jackpotAt?: number}> = ({frame, jackpotAt}) => {
	const jackpot = 1000000 + Math.floor(frame / 3) * 112; // rolls up every 3 frames
	return (
		<group>
			<Shell floor="carpet" wall="#3A1A2A" lower="#5A2236" trim="#E0B43A" />
			{/* slot rows */}
			{Array.from({length: 6}, (_, k) => (
				<SlotMachine key={k} p={[-7.2 + k * 0.85, 0, -5.4]} frame={frame} spinAt={(k * 23) % 60} i={k} />
			))}
			{Array.from({length: 4}, (_, k) => (
				<SlotMachine key={`b${k}`} p={[-7.4, 0, -3.8 + k * 0.85]} r={Math.PI / 2} frame={frame} spinAt={jackpotAt ?? 30 + k * 17} i={k + 6} />
			))}
			<RouletteTable p={[-1.2, 0, -1.6]} frame={frame} spinAt={10} />
			<CardTable p={[3.4, 0, -2.4]} frame={frame} kind="poker" />
			<CardTable p={[-2.8, 0, 2.6]} r={0.3} frame={frame} kind="blackjack" i={1} />
			{/* cashier cage */}
			<group position={[5.8, 0, -5.2]}>
				<B p={[0, 0.55, 0.3]} s={[3.6, 1.1, 0.5]} c="#5A3A22" />
				<B p={[0, 1.12, 0.3]} s={[3.7, 0.05, 0.6]} c="#E0B43A" />
				{Array.from({length: 18}, (_, k) => (
					<Cyl key={k} p={[-1.7 + k * 0.2, 2.0, 0.5]} rt={0.015} h={1.7} m={goldM} seg={6} />
				))}
				<Sign p={[0, 3.1, 0.55]} w={1.8} h={0.4} text="CASHIER" opts={{fg: '#E0B43A', bg: '#2A1020', face: 'serif', weight: 900}} />
				<Person p={[0.2, 0, -0.3]} f={0} pose={POSES.stand} top="#F2EEE6" hair="bob" frame={frame} i={6} />
				{Array.from({length: 9}, (_, k) => (
					<Cyl key={`c${k}`} p={[-1.2 + (k % 3) * 0.1, 1.17 + Math.floor(k / 3) * 0.022, 0.3]} rt={0.04} h={0.02} c="#E8E6E0" seg={12} />
				))}
				<Cyl p={[1.2, 1.22, 0.3]} rt={0.08} rb={0.06} h={0.18} c="#C9CDD2" />
			</group>
			{/* jackpot sign */}
			<group position={[0, 3.4, -5.9]}>
				<B p={[0, 0, -0.05]} s={[5.2, 1.0, 0.1]} c="#1A0A14" />
				<Sign p={[0, 0.2, 0]} w={3} h={0.4} text="JACKPOT" opts={{fg: '#FFD34A', bg: '#1A0A14', face: 'serif', weight: 900}} lit />
				<Sign p={[0, -0.22, 0]} w={4.4} h={0.42} text={jackpot.toLocaleString('en-US')} opts={{fg: '#FF5A5A', bg: '#1A0A14', face: 'mono', weight: 800}} lit />
			</group>
			{/* bar */}
			<group position={[6.2, 0, 1.6]} rotation={[0, -Math.PI / 2, 0]}>
				<Desk p={[0, 0, 0]} w={3.6} c="#3A1A2A" top="#E0B43A" />
				<B p={[0, 1.6, -1.2]} s={[3.6, 0.04, 0.3]} c="#5A3A22" />
				{Array.from({length: 14}, (_, k) => (
					<Cyl key={k} p={[-1.6 + k * 0.24, 1.78, -1.2]} rt={0.04} h={0.3} c={['#5B8C5A', '#C9873A', '#E8E6E0', '#8E1F2A'][k % 4]} seg={10} />
				))}
				{[-1.2, -0.4, 0.4, 1.2].map((x) => (
					<group key={x} position={[x, 0, 0.8]}>
						<Cyl p={[0, 0.4, 0]} rt={0.04} h={0.8} c="#C9CDD2" />
						<Cyl p={[0, 0.82, 0]} rt={0.2} h={0.08} c="#8E1F2A" />
					</group>
				))}
			</group>
			{/* VIP rope */}
			<group position={[3.8, 0, 2.8]}>
				{[-1.2, 0, 1.2].map((x) => (
					<group key={x} position={[x, 0, 0]}>
						<Cyl p={[0, 0.5, 0]} rt={0.04} h={1.0} m={goldM} />
						<Ball p={[0, 1.02, 0]} r={0.06} m={goldM} />
					</group>
				))}
				{[-0.6, 0.6].map((x) => (
					<mesh key={x} position={[x, 0.82, 0]} rotation={[0, 0, Math.PI]}>
						<torusGeometry args={[0.6, 0.03, 6, 16, Math.PI]} />
						<meshStandardMaterial color="#8E1F2A" roughness={0.6} />
					</mesh>
				))}
				<Sign p={[0, 1.5, 0]} w={0.6} h={0.25} text="VIP" opts={{fg: '#E0B43A', bg: '#1A0A14', face: 'serif', weight: 900}} />
			</group>
			{/* chandeliers */}
			{[-4, 0, 4].map((x) => (
				<group key={x} position={[x, 3.7, -1.5]}>
					<Cyl p={[0, 0.4, 0]} rt={0.01} h={0.8} c="#E0B43A" />
					<Cyl p={[0, 0, 0]} rt={0.6} rb={0.3} h={0.25} m={goldM} />
					{Array.from({length: 10}, (_, k) => (
						<Ball key={k} p={[Math.cos(k * 0.63) * 0.55, -0.18, Math.sin(k * 0.63) * 0.55]} r={0.06} m={lit('#FFF2C8', 1)} />
					))}
					<pointLight position={[0, -0.4, 0]} color="#FFD9A0" intensity={6} distance={9} decay={1.6} />
				</group>
			))}
			{/* mirrored pillars */}
			{[-4.6, 1.6].map((x) => (
				<B key={x} p={[x, H / 2, -0.2]} s={[0.6, H, 0.6]} m={mirrorM} />
			))}
			{/* gold statue (a generic dancer pose on a plinth) */}
			<group position={[-6.6, 0, 3.6]}>
				<B p={[0, 0.5, 0]} s={[0.9, 1.0, 0.9]} c="#2A1020" />
				<group position={[0, 1.0, 0]} scale={1.1}>
					<Character position={[0, 0, 0]} facing={0.4} pose={{...POSES.stand, lArm: {fwd: 0.2, out: 1.4, bend: 0.2, twist: 0}, rArm: {fwd: 0.4, out: 1.6, bend: 0.3, twist: 0}}} top="#E0B43A" legs="#E0B43A" skin="#E0B43A" hair="long" hairColor="#E0B43A" expression="happy" />
				</group>
			</group>
			{/* security dome and NO CLOCKS sign */}
			<group position={[1.6, H - 0.1, 1]}>
				<Ball p={[0, -0.1, 0]} r={0.18} c="#1A1A1A" s={[1, 0.7, 1]} />
				<B p={[0, 0.02, 0]} s={[0.45, 0.04, 0.45]} c="#2A2A2A" />
			</group>
			<Sign p={[-5.5, 3.0, -5.92]} w={1.8} h={0.45} text="NO CLOCKS" opts={{fg: '#FFFFFF', bg: '#8E1F2A', face: 'sans', weight: 900}} />
			{/* a player at the slots */}
			<Person p={[-5.5, 0, -4.6]} f={Math.PI} pose={{...POSES.sit, rArm: {fwd: 1.2, out: 0.2, bend: 0.3, twist: 0}}} top="#3E7CB1" hair="buzz" frame={frame} i={1} expression="smug" />
			<Cyl p={[-5.5, 0.3, -4.6]} rt={0.2} h={0.6} c="#8E1F2A" />
		</group>
	);
};

/* ═════════════════ 5.3 Fast-food restaurant ═════════════════ */
/** A deep fryer with two baskets and bubbling oil (bubbles rise and pop smoothly). */
export const Fryer: React.FC<{p: Vec3; frame: number; liftAt?: number}> = ({p, frame, liftAt}) => {
	const lift = liftAt === undefined ? 0 : smooth((frame - liftAt) / 8);
	return (
		<group position={p}>
			<B p={[0, 0.45, 0]} s={[0.9, 0.9, 0.7]} c="#C9CDD2" />
			<B p={[0, 0.91, 0]} s={[0.8, 0.02, 0.6]} c="#C99A3A" />
			{Array.from({length: 10}, (_, k) => {
				const u = ((frame * 0.07 + rnd('fry', k)) % 1);
				return <Ball key={k} p={[-0.3 + rnd('fry', k + 9) * 0.6, 0.92 + u * 0.03, -0.2 + rnd('fry', k + 19) * 0.4]} r={0.015 * Math.sin(u * Math.PI)} c="#F2D27A" />;
			})}
			{[-0.18, 0.18].map((x, k) => (
				<group key={x} position={[x, 0.88 + (k ? lift * 0.35 : 0), 0]}>
					<B p={[0, 0, 0]} s={[0.3, 0.16, 0.4]} m={mc('#9BA0A6', 0.4)} />
					{k && lift > 0.1 ? Array.from({length: 8}, (_, j) => <B key={j} p={[-0.1 + (j % 4) * 0.07, 0.08, -0.1 + Math.floor(j / 4) * 0.15]} s={[0.02, 0.1, 0.02]} c="#E8B84A" />) : null}
					<B p={[0, 0.05, 0.3]} s={[0.04, 0.04, 0.25]} c="#1A1A1A" />
				</group>
			))}
		</group>
	);
};
/** Fast-food restaurant (5.3): counter with tills, a lit menu board, self-order kiosk, order-number screen, bell and
 * bags, NOW HIRING; fryer and grill; soda fountain, trays, sauces; drive-through window; booths, a ball pit, a
 * mascot statue, a THANK YOU bin, a wet-floor sign and a tiled ceiling of lights. */
export const FastFood: React.FC<{frame: number; name?: string}> = ({frame, name = 'BROKE BURGER'}) => {
	const order = 40 + Math.floor(frame / 45);
	return (
		<group>
			<Shell floor="checker" wall="#F2C14E" lower="#C0533A" trim="#FFFFFF" />
			<CeilingLights rows={2} cols={6} c="#FFF6E2" />
			{/* counter */}
			<Desk p={[0, 0, -2.4]} w={8} c="#C0533A" top="#E8E6E0" />
			{[-2.4, 0, 2.4].map((x, k) => (
				<group key={x} position={[x, 1.1, -2.4]}>
					<B p={[0, 0.12, 0]} s={[0.4, 0.2, 0.35]} c="#2E3440" />
					<B p={[0, 0.3, -0.05]} s={[0.36, 0.25, 0.04]} r={[-0.3, 0, 0]} m={lit('#7FC6FF', 0.5)} />
					<Person p={[0, -1.1, -0.7]} f={0} pose={POSES.stand} top="#C0533A" hair="cap" frame={frame} i={k} expression={k === 1 ? 'happy' : 'deadpan'} />
				</group>
			))}
			<group position={[3.6, 1.1, -2.2]}>
				<Cyl p={[0, 0.04, 0]} rt={0.07} h={0.04} m={chromeM} />
				<Ball p={[0, 0.08, 0]} r={0.06} m={chromeM} s={[1, 0.6, 1]} />
			</group>
			{[-3.6, -3.2, -2.9].map((x, k) => (
				<B key={x} p={[x, 1.25, -2.3]} s={[0.25, 0.32, 0.16]} c={k % 2 ? '#B58A5A' : '#E8DCC8'} />
			))}
			{/* menu board */}
			<group position={[0, 3.2, -5.92]}>
				<B p={[0, 0, -0.04]} s={[9, 1.6, 0.08]} c="#1A1A1A" />
				{[
					['BURGER 4.99', -3],
					['BROKE MEAL 9.99', 0],
					['HAY FRIES 2.49', 3],
				].map(([t, x]) => (
					<Sign key={String(t)} p={[x as number, 0.3, 0]} w={2.7} h={0.45} text={t as string} opts={{fg: '#FFD34A', bg: '#1A1A1A', face: 'sans', weight: 900}} lit />
				))}
				{[-3, 0, 3].map((x, k) => (
					<group key={x} position={[x, -0.35, 0.02]}>
						<Ball p={[0, 0, 0]} r={0.28} c={['#C9873A', '#E05A47', '#F2C14E'][k]} s={[1.4, 0.7, 0.2]} />
					</group>
				))}
			</group>
			<Sign p={[0, 4.15, -5.9]} w={5} h={0.55} text={name} opts={{fg: '#FFFFFF', bg: '#C0533A', face: 'sans', weight: 900}} lit />
			<Screen p={[5.2, 3.0, -5.9]} w={1.4} h={0.8} text={`ORDER ${order}`} bg="#1A1A1A" fg="#7CFF8A" />
			<Sign p={[-5.6, 2.6, -5.92]} w={1.6} h={0.5} text="NOW HIRING" opts={{fg: '#FFFFFF', bg: '#2E8B57', face: 'sans', weight: 900}} />
			{/* kiosk */}
			<group position={[4.8, 0, -0.6]} rotation={[0, -0.4, 0]}>
				<B p={[0, 0.8, 0]} s={[0.6, 1.6, 0.25]} c="#E8E6E0" />
				<Screen p={[0, 1.3, 0.14]} w={0.5} h={0.7} text="TAP TO SPEND" bg="#C0533A" />
			</group>
			{/* kitchen behind */}
			<Fryer p={[-2.4, 0, -5.2]} frame={frame} liftAt={60} />
			<group position={[0.4, 0, -5.2]}>
				<B p={[0, 0.45, 0]} s={[1.6, 0.9, 0.7]} c="#9BA0A6" />
				<B p={[0, 0.91, 0]} s={[1.5, 0.02, 0.6]} c="#2A2A2A" />
				{[-0.5, -0.15, 0.2, 0.55].map((x, k) => (
					<Cyl key={x} p={[x, 0.94, 0]} rt={0.12} h={0.05} c={k % 2 ? '#6B3A22' : '#7A4428'} />
				))}
				{[-0.4, 0.4].map((x) => (
					<group key={x} position={[x, 1.0, 0]}>
						{Array.from({length: 3}, (_, k) => {
							const u = (frame * 0.01 + k / 3 + x) % 1;
							const sz = (0.5 + u) * Math.sin(u * Math.PI);
							return <Ball key={k} p={[Math.sin(u * 9) * 0.05, u * 0.8, 0]} r={0.12} m={mc('#EDE7DA', 1)} s={[sz, sz, sz]} />;
						})}
					</group>
				))}
			</group>
			<Person p={[-1.0, 0, -4.4]} f={Math.PI} pose={{...POSES.stand, rArm: {fwd: 1.0, out: 0.1, bend: 0.4, twist: 0}}} top="#C0533A" hair="cap" frame={frame} i={4} />
			{/* soda fountain, trays and sauces */}
			<group position={[-6.6, 0, -2.0]} rotation={[0, Math.PI / 2, 0]}>
				<B p={[0, 0.5, 0]} s={[1.6, 1.0, 0.6]} c="#2E3440" />
				<B p={[0, 1.4, -0.1]} s={[1.6, 0.8, 0.4]} c="#C9CDD2" />
				{Array.from({length: 4}, (_, k) => (
					<B key={k} p={[-0.6 + k * 0.4, 1.4, 0.11]} s={[0.3, 0.6, 0.02]} c={['#C62828', '#2E8B57', '#F2C14E', '#3E7CB1'][k]} />
				))}
				{Array.from({length: 6}, (_, k) => (
					<B key={`t${k}`} p={[-1.1, 1.02 + k * 0.03, 0]} s={[0.45, 0.02, 0.35]} c="#C0533A" />
				))}
				{['#C62828', '#F2C14E', '#E8E6E0'].map((c, k) => (
					<Cyl key={c} p={[0.6 + k * 0.15, 1.1, 0.2]} rt={0.05} h={0.2} c={c} />
				))}
			</group>
			{/* drive-through window */}
			<group position={[7.94, 1.7, -4.2]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 0, -0.02]} s={[1.6, 1.2, 0.06]} c="#C9CDD2" />
				<mesh position={[0, 0, 0.02]} material={glassM}>
					<planeGeometry args={[1.4, 1.0]} />
				</mesh>
				<Sign p={[0, 0.8, 0]} w={1.6} h={0.3} text="DRIVE THRU" opts={{fg: '#FFFFFF', bg: '#C0533A', face: 'sans', weight: 900}} />
			</group>
			<Person p={[7.0, 0, -4.2]} f={Math.PI / 2} pose={POSES.stand} top="#C0533A" hair="ponytail" frame={frame} i={5} headProp={<Headset />} />
			{/* booths */}
			{[-5.6, -2.8].map((x) => (
				<group key={x} position={[x, 0, 2.4]}>
					<B p={[0, 0.75, 0]} s={[1.0, 0.05, 1.4]} c="#E8E6E0" />
					<B p={[0, 0.37, 0]} s={[0.12, 0.74, 0.12]} c="#9BA0A6" />
					{[-0.85, 0.85].map((dz) => (
						<group key={dz}>
							<B p={[0, 0.25, dz]} s={[1.0, 0.5, 0.5]} c="#C0533A" />
							<B p={[0, 0.7, dz + Math.sign(dz) * 0.2]} s={[1.0, 0.9, 0.12]} c="#C0533A" />
						</group>
					))}
					<B p={[0.2, 0.8, 0.2]} s={[0.4, 0.04, 0.3]} c="#C0533A" />
				</group>
			))}
			<Person p={[-5.6, 0.1, 3.25]} f={Math.PI} pose={{...POSES.sit, rArm: {fwd: 1.3, out: 0.1, bend: 1.0, twist: 0}}} top="#3E7CB1" hair="curly" frame={frame} i={6} expression="happy" />
			{/* kids' ball pit */}
			<group position={[2.4, 0, 3.2]}>
				<B p={[0, 0.3, 0]} s={[2.4, 0.6, 2.0]} m={glassM} />
				{Array.from({length: 60}, (_, k) => (
					<Ball key={k} p={[-1.05 + rnd('pit', k) * 2.1, 0.08 + rnd('pit', k + 99) * 0.35, -0.85 + rnd('pit', k + 199) * 1.7]} r={0.08} c={['#E05A47', '#F2C14E', '#3E7CB1', '#5B8C5A'][k % 4]} />
				))}
			</group>
			{/* mascot statue: a big smiling burger */}
			<group position={[6.0, 0, 3.2]}>
				<B p={[0, 0.3, 0]} s={[1.0, 0.6, 1.0]} c="#E8E6E0" />
				<Ball p={[0, 1.0, 0]} r={0.5} c="#C9873A" s={[1, 0.5, 1]} />
				<Cyl p={[0, 0.95, 0]} rt={0.52} h={0.12} c="#6B3A22" />
				<Cyl p={[0, 1.03, 0]} rt={0.54} h={0.04} c="#5B8C5A" />
				<Ball p={[0, 1.25, 0]} r={0.5} c="#D9A050" s={[1, 0.6, 1]} />
				{[-0.15, 0.15].map((x) => (
					<Ball key={x} p={[x, 1.35, 0.44]} r={0.06} c="#FFFFFF" />
				))}
			</group>
			{/* bin and wet-floor sign */}
			<group position={[-7.2, 0, 4.4]}>
				<B p={[0, 0.55, 0]} s={[0.6, 1.1, 0.5]} c="#6B4A32" />
				<B p={[0, 0.85, 0.255]} s={[0.4, 0.2, 0.01]} r={[-0.4 * Math.max(0, Math.sin(frame * 0.05)) ** 4, 0, 0]} c="#3A2A1A" />
				<Sign p={[0, 0.6, 0.255]} w={0.45} h={0.12} text="THANK YOU" opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
			</group>
			<group position={[0.6, 0, 1.0]} rotation={[0, 0.4, 0]}>
				{[-1, 1].map((s) => (
					<group key={s} rotation={[s * 0.25, 0, 0]}>
						<B p={[0, 0.32, s * 0.08]} s={[0.35, 0.65, 0.02]} c="#F2C14E" />
					</group>
				))}
				<Sign p={[0, 0.4, 0.17]} r={[0.25, 0, 0]} w={0.3} h={0.15} text="WET FLOOR" opts={{fg: '#1A1A1A', face: 'sans', weight: 900}} />
			</group>
		</group>
	);
};

/* ═════════════════ 5.4 Gym ═════════════════ */
/** A treadmill with a moving belt (stripes slide) and a small screen at its -Z end; a runner faces -Z. */
export const Treadmill: React.FC<{p: Vec3; r?: number; frame: number; speed?: number; screen?: string}> = ({p, r = 0, frame, speed = 3, screen = 'CALORIES 2'}) => {
	const off = ((frame * speed) / FPS) % 0.4;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0.12, 0]} s={[0.8, 0.24, 1.9]} c="#2A2A2A" />
			<B p={[0, 0.25, 0]} s={[0.6, 0.02, 1.7]} c="#151515" shadow={false} />
			{Array.from({length: 5}, (_, k) => {
				const z = -0.8 + ((k * 0.4 + off) % 1.6);
				return <B key={k} p={[0, 0.262, z]} s={[0.6, 0.004, 0.05]} c="#3A3A3A" shadow={false} />;
			})}
			{[-0.38, 0.38].map((x) => (
				<B key={x} p={[x, 0.75, -0.75]} s={[0.05, 1.0, 0.05]} c="#9BA0A6" />
			))}
			<B p={[0, 1.25, -0.8]} s={[0.8, 0.3, 0.12]} c="#2E3440" />
			<Sign p={[0, 1.25, -0.735]} w={0.4} h={0.18} text={screen} opts={{fg: '#7CFF8A', bg: '#0C1A12', face: 'mono', weight: 700}} lit />
		</group>
	);
};
const Dumbbell: React.FC<{p: Vec3; r?: Vec3; s?: number; c?: string}> = ({p, r, s = 1, c = '#2A2A2A'}) => (
	<group position={p} rotation={r} scale={s}>
		<Cyl p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.02} h={0.32} m={chromeM} />
		{[-0.13, 0.13].map((x) => (
			<Cyl key={x} p={[x, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.07} h={0.07} c={c} seg={6} />
		))}
	</group>
);
/** Gym (5.4): treadmills, bench press, squat rack, pull-up bar, a fan, dumbbells, plates, kettlebells, mats, a
 * swinging punching bag, a mirror wall, rubber floor, posters, a speaker and TV, front desk with a key-card
 * scanner, lockers, towels, a water fountain, a shake bar, and a guy dripping sweat. */
export const Gym: React.FC<{frame: number}> = ({frame}) => {
	const bagSwing = Math.sin(frame * 0.09) * 0.12 * (0.6 + 0.4 * Math.sin(frame * 0.013));
	const runPhase = ((frame * 2.8) / FPS / 3.2) % 1;
	return (
		<group>
			<Shell floor="rubber" wall="#E8E6E0" lower="#3A3F46" trim="#F2C14E" />
			<CeilingLights rows={2} cols={5} />
			{/* mirror wall at the back */}
			<B p={[0, 2.0, -5.97]} s={[12, 2.6, 0.02]} m={mirrorM} shadow={false} />
			{/* treadmills */}
			{[-6, -4.8, -3.6].map((x, k) => (
				<Treadmill key={x} p={[x, 0, -4.4]} r={0} frame={frame} speed={k === 0 ? 2.8 : 0} screen={k === 0 ? 'CALORIES 2' : 'IDLE'} />
			))}
			<group position={[-6, 0.27, -4.2]}>
				<Character position={[0, 0, 0]} facing={Math.PI} pose={gait(runPhase, 'run', 0.7)} top="#5A6A7A" legs="#22262E" hair="buzz" expression="worried" blink={frame % 80 < 3} />
				{/* sweat drops falling, smooth loops */}
				{Array.from({length: 6}, (_, k) => {
					const u = (frame * 0.035 + k / 6) % 1;
					return <Ball key={k} p={[(rnd('sw', k) - 0.5) * 0.3, 1.75 - u * 1.5, 0.15 + rnd('sw', k + 7) * 0.1]} r={0.02 * Math.sin(u * Math.PI)} c="#BFE6FF" />;
				})}
			</group>
			{/* bench press and squat rack */}
			<group position={[-0.8, 0, -4.2]}>
				<B p={[0, 0.45, 0]} s={[0.35, 0.08, 1.3]} c="#C62828" />
				<B p={[0, 0.22, 0]} s={[0.12, 0.44, 0.9]} c="#2A2A2A" />
				{[-0.5, 0.5].map((x) => (
					<B key={x} p={[x, 0.75, -0.5]} s={[0.06, 1.5, 0.06]} c="#9BA0A6" />
				))}
				<Cyl p={[0, 1.2, -0.5]} r={[0, 0, Math.PI / 2]} rt={0.02} h={1.8} m={chromeM} />
				{[-0.75, 0.75].map((x) => (
					<Cyl key={x} p={[x, 1.2, -0.5]} r={[0, 0, Math.PI / 2]} rt={0.22} h={0.06} c="#1A1A1A" />
				))}
			</group>
			<group position={[1.6, 0, -4.8]}>
				{[-0.7, 0.7].map((x) =>
					[-0.4, 0.4].map((z) => <B key={`${x}${z}`} p={[x, 1.2, z]} s={[0.08, 2.4, 0.08]} c="#2E3440" />),
				)}
				<B p={[0, 2.38, 0]} s={[1.5, 0.08, 0.9]} c="#2E3440" />
				<Cyl p={[0, 1.5, 0.4]} r={[0, 0, Math.PI / 2]} rt={0.02} h={2.0} m={chromeM} />
				{[-0.85, 0.85].map((x) => (
					<Cyl key={x} p={[x, 1.5, 0.4]} r={[0, 0, Math.PI / 2]} rt={0.25} h={0.08} c="#1A1A1A" />
				))}
				<Cyl p={[0, 2.25, 0.4]} r={[0, 0, Math.PI / 2]} rt={0.02} h={1.4} m={chromeM} />
			</group>
			{/* dumbbell rack, plates, kettlebells, mats, rope */}
			<group position={[4.6, 0, -5.4]}>
				<B p={[0, 0.5, 0]} s={[3.0, 0.05, 0.5]} c="#2E3440" />
				<B p={[0, 0.25, 0]} s={[3.0, 0.05, 0.5]} c="#2E3440" />
				{[-1.4, 1.4].map((x) => (
					<B key={x} p={[x, 0.3, 0]} s={[0.06, 0.6, 0.5]} c="#2E3440" />
				))}
				{Array.from({length: 8}, (_, k) => (
					<Dumbbell key={k} p={[-1.2 + k * 0.34, 0.6, 0]} s={0.7 + k * 0.06} />
				))}
				{Array.from({length: 6}, (_, k) => (
					<Dumbbell key={`l${k}`} p={[-1.1 + k * 0.42, 0.35, 0]} s={1.0} c="#C62828" />
				))}
			</group>
			{Array.from({length: 4}, (_, k) => (
				<Cyl key={k} p={[7.4, 0.25 + k * 0.08, -3.6]} rt={0.28 - k * 0.03} h={0.06} c="#1A1A1A" />
			))}
			{[0, 1, 2].map((k) => (
				<group key={k} position={[6.2 + k * 0.35, 0, -2.6]}>
					<Ball p={[0, 0.14, 0]} r={0.13 + k * 0.02} c="#2A2A2A" />
					<mesh position={[0, 0.28 + k * 0.02, 0]}>
						<torusGeometry args={[0.07, 0.02, 6, 12, Math.PI]} />
						<meshStandardMaterial color="#2A2A2A" />
					</mesh>
				</group>
			))}
			{['#8E5BA8', '#2E8B8B', '#E05A8A'].map((c, k) => (
				<B key={c} p={[1.0 + k * 0.9, 0.01, -1.4]} s={[0.6, 0.01, 1.7]} c={c} shadow={false} />
			))}
			<group position={[3.4, 0.02, -1.0]}>
				<mesh rotation={[-Math.PI / 2, 0, 0]}>
					<torusGeometry args={[0.35, 0.008, 4, 24]} />
					<meshStandardMaterial color="#C62828" />
				</mesh>
			</group>
			{/* punching bag */}
			<group position={[-2.4, 4.4, -1.6]} rotation={[bagSwing, 0, bagSwing * 0.4]}>
				<B p={[0, -0.6, 0]} s={[0.01, 1.2, 0.01]} c="#555" shadow={false} />
				<Cyl p={[0, -1.85, 0]} rt={0.22} h={1.3} c="#C62828" />
			</group>
			{/* pull-up bar and fan */}
			<group position={[-7.6, 0, -1.4]}>
				{[-0.6, 0.6].map((z) => (
					<B key={z} p={[0, 1.2, z]} s={[0.08, 2.4, 0.08]} c="#2E3440" />
				))}
				<Cyl p={[0.0, 2.35, 0]} r={[Math.PI / 2, 0, 0]} rt={0.02} h={1.3} m={chromeM} />
			</group>
			<group position={[-7.4, 0, 1.6]}>
				<Cyl p={[0, 0.7, 0]} rt={0.03} h={1.4} c="#9BA0A6" />
				<group position={[0, 1.5, 0]} rotation={[0, Math.PI / 2 + Math.sin(frame * 0.02) * 0.5, 0]}>
					<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.35} h={0.12} m={mc('#DDE0E4', 0.4)} />
					<group rotation={[0, 0, frame * 0.6]}>
						{[0, 1, 2].map((k) => (
							<B key={k} p={[0, 0, 0.07]} s={[0.55, 0.1, 0.01]} r={[0, 0, (k * Math.PI * 2) / 3]} c="#9BA0A6" shadow={false} />
						))}
					</group>
				</group>
			</group>
			{/* posters, speaker and TV */}
			<Sign p={[-7.92, 2.6, -3.6]} r={[0, Math.PI / 2, 0]} w={1.6} h={0.8} text="NO PAIN NO GAIN" opts={{fg: '#FFFFFF', bg: '#C62828', face: 'sans', weight: 900}} />
			<Sign p={[7.92, 2.6, -1.2]} r={[0, -Math.PI / 2, 0]} w={1.6} h={0.8} text="NO GAIN NO PAIN?" opts={{fg: '#1A1A1A', bg: '#F2C14E', face: 'sans', weight: 900}} />
			<group position={[7.7, 3.4, -4.6]}>
				<B p={[0, 0, 0]} s={[0.3, 0.5, 0.3]} c="#1A1A1A" />
				<Cyl p={[0, 0.06, 0.155]} r={[Math.PI / 2, 0, 0]} rt={0.1} h={0.02} c="#333" />
			</group>
			<Screen p={[0, 3.6, -5.88]} w={1.8} h={1.0} text="SPORTS" bg="#1E6B3A" />
			{/* front desk, lockers, towels, fountain, shake bar */}
			<Desk p={[5.4, 0, 2.6]} w={3} c="#2E3440" top="#F2C14E" />
			<group position={[4.4, 1.1, 2.8]}>
				<B p={[0, 0.12, 0]} s={[0.15, 0.24, 0.1]} c="#2A2A2A" />
				<B p={[0, 0.2, 0.052]} s={[0.08, 0.04, 0.005]} m={lit('#4CFF7A', 0.5 + 0.5 * smooth(((frame % 60) - 30) / 6) * smooth((60 - (frame % 60)) / 6))} />
			</group>
			<Person p={[5.6, 0, 1.8]} f={0} pose={POSES.stand} top="#F2C14E" hair="ponytail" frame={frame} i={2} expression="happy" />
			{Array.from({length: 4}, (_, k) => (
				<B key={k} p={[6.4, 1.15 + k * 0.08, 2.6]} s={[0.4, 0.07, 0.3]} c="#F2F2F2" />
			))}
			<group position={[7.94, 0, 0.6]} rotation={[0, -Math.PI / 2, 0]}>
				{Array.from({length: 6}, (_, k) => (
					<group key={k} position={[-1.5 + k * 0.6, 0, 0.25]}>
						<B p={[0, 1.0, 0]} s={[0.56, 2.0, 0.5]} c={['#3E7CB1', '#2E6BA0'][k % 2]} />
						<B p={[0.18, 1.1, 0.255]} s={[0.04, 0.12, 0.01]} c="#C9CDD2" />
						{[0, 1, 2].map((j) => (
							<B key={j} p={[0, 1.75 + j * 0.05, 0.255]} s={[0.3, 0.01, 0.005]} c="#2A4A6A" shadow={false} />
						))}
					</group>
				))}
			</group>
			<group position={[-5.0, 0, -5.8]}>
				<B p={[0, 0.5, 0]} s={[0.4, 1.0, 0.3]} c="#C9CDD2" />
				<B p={[0, 1.02, 0.03]} s={[0.36, 0.06, 0.28]} m={chromeM} />
			</group>
			<group position={[-4.4, 0, 3.2]}>
				<Desk p={[0, 0, 0]} w={2.2} c="#5B8C5A" top="#E8E6E0" />
				<Sign p={[0, 0.6, 0.41]} w={1.8} h={0.3} text="PROTEIN BAR" opts={{fg: '#FFFFFF', bg: '#5B8C5A', face: 'sans', weight: 900}} />
				{['#8E5BA8', '#C9873A', '#E05A8A'].map((c, k) => (
					<Cyl key={c} p={[-0.6 + k * 0.6, 1.25, 0]} rt={0.07} rb={0.05} h={0.3} c={c} />
				))}
			</group>
		</group>
	);
};

/* ═════════════════ 5.5 Airport terminal ═════════════════ */
const FLIGHTS = ['GOAT AIR 7  BAAHAMAS  ON TIME', 'HAY 404  NOWHERE  DELAYED', 'NOPE 12  BANKRUPT  BOARDING', 'CASH 88  PAYDAY  CANCELLED', 'BROKE 3  HOME  LATE'];
/** A departures board whose rows roll over one at a time every 2 s (each row fades over 6 frames). */
export const DeparturesBoard: React.FC<{p: Vec3; r?: number; frame: number; rows?: number}> = ({p, r = 0, frame, rows = 5}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0, -0.05]} s={[5.2, 0.5 + rows * 0.36, 0.1]} c="#101418" />
		<Sign p={[0, (rows * 0.36) / 2 + 0.05, 0]} w={2.4} h={0.32} text="DEPARTURES" opts={{fg: '#FFD34A', bg: '#101418', face: 'sans', weight: 900}} lit />
		{Array.from({length: rows}, (_, k) => {
			const step = Math.floor(frame / 60);
			const t = (frame % 60) / 6;
			// a row's words change only on its own flip, never all at once
			const flipping = k === step % rows && t < 1;
			// the row folds shut and opens again over 6 frames; the new words appear at the fold, when it is thinnest
			const flips = (step >= k ? Math.floor((step - k) / rows) + 1 : 0) - (flipping && t < 0.5 ? 1 : 0);
			const which = (k + Math.max(0, flips) * 2) % FLIGHTS.length;
			const flip = flipping ? 1 - Math.sin(Math.PI * t) : 1;
			return (
				<group key={k} position={[0, (rows * 0.36) / 2 - 0.3 - k * 0.36, 0]} scale={[1, 0.15 + 0.85 * flip, 1]}>
					<Sign p={[0, 0, 0]} w={5} h={0.3} text={FLIGHTS[which]!} opts={{fg: '#F2F2F2', bg: '#1A2028', face: 'mono', weight: 700}} lit />
				</group>
			);
		})}
	</group>
);
/** A suitcase. */
const Suitcase: React.FC<{p: Vec3; r?: number; c: string; s?: number}> = ({p, r = 0, c, s = 1}) => (
	<group position={p} rotation={[0, r, 0]} scale={s}>
		<B p={[0, 0.25, 0]} s={[0.45, 0.5, 0.25]} c={c} />
		<B p={[0, 0.53, 0]} s={[0.15, 0.04, 0.05]} c="#1A1A1A" />
	</group>
);
/** Baggage carousel: an oval belt with suitcases going round (each moves by distance, so none ever jumps). */
export const Carousel: React.FC<{p: Vec3; frame: number; n?: number}> = ({p, frame, n = 9}) => {
	const L = 2.6;
	const R = 1.1;
	const per = 2 * L + 2 * Math.PI * R;
	const at = (s: number): [number, number, number] => {
		const u = ((s % per) + per) % per;
		if (u < L) return [-L / 2 + u, R, 0];
		if (u < L + Math.PI * R) {
			const a = (u - L) / R;
			return [L / 2 + Math.sin(a) * R, Math.cos(a) * R, a];
		}
		if (u < 2 * L + Math.PI * R) return [L / 2 - (u - L - Math.PI * R), -R, Math.PI];
		const a = (u - 2 * L - Math.PI * R) / R;
		return [-L / 2 - Math.sin(a) * R, -Math.cos(a) * R, Math.PI + a];
	};
	return (
		<group position={p}>
			<B p={[0, 0.25, 0]} s={[L + 0.4, 0.5, R * 2 - 0.6]} c="#9BA0A6" />
			{[-1, 1].map((s) => (
				<Cyl key={s} p={[s * (L / 2), 0.25, 0]} rt={R - 0.3} h={0.5} c="#9BA0A6" seg={24} />
			))}
			<B p={[0, 0.48, 0]} s={[L, 0.04, R * 2 + 0.5]} c="#2A2A2A" />
			{[-1, 1].map((s) => (
				<Cyl key={`b${s}`} p={[s * (L / 2), 0.48, 0]} rt={R + 0.25} h={0.04} c="#2A2A2A" seg={28} />
			))}
			{Array.from({length: n}, (_, k) => {
				const [x, z, a] = at((frame * 0.6) / FPS + (k * per) / n);
				return <Suitcase key={k} p={[x, 0.5, z]} r={-a} c={['#C0392B', '#3E7CB1', '#2E3440', '#5B8C5A', '#8E5BA8', '#E0A93B'][k % 6]!} s={0.9 + rnd('sc', k) * 0.3} />;
			})}
		</group>
	);
};
/** A looping walker along X between two points (pilot, crew, cleaner), turning round smoothly at each end. */
const Pacer: React.FC<{a: number; b: number; z: number; frame: number; i: number; speed?: number; top: string; hair: React.ComponentProps<typeof Character>['hair']; hatColor?: string; rightHand?: React.ReactNode; slow?: boolean}> = ({a, b, z, frame, i, speed = 1.1, top, hair, rightHand}) => {
	const len = Math.abs(b - a);
	const per = 2 * len + 2; // 1 m worth of time to turn at each end
	const s = (((speed * frame) / FPS + i * 3) % per + per) % per;
	let x: number;
	let facing: number;
	if (s < len) {
		x = a + s;
		facing = Math.PI / 2;
	} else if (s < len + 1) {
		x = b;
		facing = Math.PI / 2 + Math.PI * smooth(s - len);
	} else if (s < 2 * len + 1) {
		x = b - (s - len - 1);
		facing = -Math.PI / 2;
	} else {
		x = a;
		facing = -Math.PI / 2 + Math.PI * smooth(s - 2 * len - 1);
	}
	const moving = (s < len) || (s >= len + 1 && s < 2 * len + 1);
	const phase = ((speed * frame) / FPS / 1.4 + i * 0.3) % 1;
	return <Person p={[x, 0, z]} f={facing} pose={moving ? gait(phase, 'walk', 1) : POSES.stand} top={top} legs="#1E2430" hair={hair} frame={frame} i={i} rightHand={rightHand} />;
};
/** Airport terminal (5.5): check-in desks with belts, a departures board, trolleys, security scanners with trays and
 * a metal detector, a baggage carousel, a lost baggage office, a gate desk and joined seats, charging points, windows
 * onto planes, duty-free, a coffee kiosk, a moving walkway, signs, a pilot and crew, and a cleaner with a machine. */
export const Terminal: React.FC<{frame: number}> = ({frame}) => {
	const walkOff = ((frame * 0.7) / FPS) % 0.5;
	return (
		<group>
			<Shell floor="terrazzo" wall="#E8ECEF" trim="#C9CDD2" />
			<CeilingLights rows={2} cols={6} />
			{/* windows onto the tarmac along the back wall, with planes outside */}
			<group position={[0, 0, -6.05]}>
				<mesh position={[0, 2.3, 0.02]} material={mc('#BFE0F4', 0.2, '#BFE0F4', 0.6)}>
					<planeGeometry args={[14, 3.2]} />
				</mesh>
				{Array.from({length: 8}, (_, k) => (
					<B key={k} p={[-7 + k * 2, 2.3, 0.05]} s={[0.1, 3.2, 0.1]} c="#5A5F66" />
				))}
				<B p={[0, 0.65, 0.05]} s={[14, 0.1, 0.1]} c="#5A5F66" />
			</group>
			<group position={[-2, -0.1, -30]} rotation={[0, 0.3, 0]} scale={0.8}>
				<Jet c="#F2F2F2" tail="#C0392B" />
			</group>
			<group position={[14, -0.1, -40]} rotation={[0, -0.2, 0]} scale={0.8}>
				<Jet c="#E8EEF4" tail="#2F80ED" />
			</group>
			<B p={[0, -0.12, -40]} s={[120, 0.02, 60]} c="#6E7176" />
			<DeparturesBoard p={[-3.5, 3.3, -5.85]} frame={frame} />
			{/* check-in desks with belts (left) */}
			{[-7, -5.6, -4.2].map((x, k) => (
				<group key={x} position={[x, 0, -3.4]}>
					<Desk p={[0, 0, 0]} w={1.2} c="#2E5A8A" top="#E8E6E0" />
					<B p={[0.75, 0.3, 0.1]} s={[0.4, 0.3, 0.9]} c="#2A2A2A" />
					<Screen p={[0, 1.45, -0.2]} w={0.5} h={0.3} text={`DESK ${k + 1}`} bg="#2E5A8A" />
					{k === 1 ? <Suitcase p={[0.75, 0.45, 0.1]} c="#C0392B" /> : null}
				</group>
			))}
			{/* trolleys */}
			{[-6.5, -6.2].map((x, k) => (
				<group key={x} position={[x, 0, -1.4 + k * 0.1]} rotation={[0, 0.2, 0]}>
					<B p={[0, 0.3, 0]} s={[0.5, 0.04, 0.8]} m={chromeM} />
					<B p={[0, 0.6, -0.4]} s={[0.5, 0.6, 0.04]} m={chromeM} />
					{[-0.2, 0.2].map((wx) => [-0.35, 0.35].map((wz) => <Ball key={`${wx}${wz}`} p={[wx, 0.05, wz]} r={0.05} c="#1A1A1A" />))}
				</group>
			))}
			{/* security */}
			<group position={[0.2, 0, -3.6]}>
				<B p={[0, 0.45, 0]} s={[0.8, 0.9, 2.6]} c="#E8E6E0" />
				<B p={[0, 1.05, 0]} s={[0.9, 0.6, 1.0]} c="#3A5A7A" />
				<B p={[0, 0.91, 1.0]} s={[0.6, 0.02, 0.6]} c="#2A2A2A" />
				{[0, 1, 2].map((k) => (
					<B key={k} p={[0, 0.94, 1.6 - k * 0.04]} s={[0.55, 0.08, 0.4]} c="#7A8088" />
				))}
				<group position={[1.4, 0, 0]}>
					{[-0.45, 0.45].map((z) => (
						<B key={z} p={[0, 1.1, z]} s={[0.15, 2.2, 0.15]} c="#C9CDD2" />
					))}
					<B p={[0, 2.25, 0]} s={[0.2, 0.2, 1.05]} c="#C9CDD2" />
					<B p={[0, 2.25, 0.4]} s={[0.05, 0.1, 0.15]} m={lit('#4CFF7A', 0.8)} />
				</group>
			</group>
			{/* carousel and lost baggage */}
			<Carousel p={[4.6, 0, -3.4]} frame={frame} />
			<group position={[7.94, 0, -4.4]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 1.05, 0.02]} s={[1.6, 2.1, 0.06]} c="#C9CDD2" />
				<Sign p={[0, 2.5, 0.06]} w={1.8} h={0.3} text="LOST BAGGAGE" opts={{fg: '#FFFFFF', bg: '#2E5A8A', face: 'sans', weight: 900}} />
				<Sign p={[0, 1.4, 0.06]} w={1.2} h={0.25} text="NOT OUR FAULT" opts={{fg: '#C62828', bg: '#FFFFFF', face: 'sans', weight: 800}} />
			</group>
			{/* gate desk and seats (front) */}
			<Desk p={[4.6, 0, 1.4]} w={2.0} c="#2E5A8A" top="#E8E6E0" />
			<Screen p={[4.6, 2.2, 0.9]} w={1.2} h={0.6} text="GATE 9" bg="#FFD34A" fg="#1A1A1A" />
			{[0, 1].map((row) => (
				<group key={row} position={[0.4, 0, 2.6 + row * 1.6]}>
					<B p={[0, 0.25, 0]} s={[3.6, 0.04, 0.12]} c="#5A5F66" />
					{Array.from({length: 6}, (_, k) => (
						<group key={k} position={[-1.5 + k * 0.6, 0, 0]}>
							<B p={[0, 0.45, 0]} s={[0.5, 0.06, 0.48]} c="#2E5A8A" />
							<B p={[0, 0.75, -0.24]} s={[0.5, 0.55, 0.05]} c="#2E5A8A" />
							<B p={[0, 0.22, 0]} s={[0.05, 0.44, 0.05]} c="#9BA0A6" />
						</group>
					))}
				</group>
			))}
			<Person p={[0.4, 0, 2.6]} f={0} pose={POSES.sit} top="#C0533A" hair="beanie" frame={frame} i={1} expression="deadpan" />
			<group position={[-1.6, 0, 1.6]}>
				<B p={[0, 0.5, 0]} s={[0.3, 1.0, 0.3]} c="#2E3440" />
				{[0, 1, 2, 3].map((k) => (
					<B key={k} p={[0.155, 0.4 + k * 0.12, 0]} s={[0.01, 0.04, 0.08]} c="#4CFF7A" />
				))}
				<Sign p={[0, 1.1, 0.155]} w={0.28} h={0.1} text="CHARGE" opts={{fg: '#FFFFFF', bg: '#2E3440', face: 'sans', weight: 800}} />
			</group>
			{/* duty-free and coffee */}
			<group position={[-6.4, 0, 2.6]}>
				<B p={[0, 0.5, 0]} s={[2.4, 1.0, 1.0]} c="#E8DCC8" />
				{Array.from({length: 10}, (_, k) => (
					<Cyl key={k} p={[-1.0 + k * 0.22, 1.13, 0]} rt={0.05} h={0.26} c={['#C9873A', '#5B8C5A', '#8E5BA8', '#E8E6E0'][k % 4]} seg={10} />
				))}
				<Sign p={[0, 2.4, -0.4]} w={2.0} h={0.4} text="DUTY FREE" opts={{fg: '#FFFFFF', bg: '#8E5BA8', face: 'sans', weight: 900}} />
			</group>
			<group position={[-3.4, 0, 4.4]}>
				<Desk p={[0, 0, 0]} w={1.6} c="#6B4A32" top="#E8E6E0" />
				<Sign p={[0, 2.2, 0]} w={1.4} h={0.35} text="COFFEE 9.00" opts={{fg: '#FFFFFF', bg: '#6B4A32', face: 'sans', weight: 900}} />
				<Cyl p={[0.4, 1.2, 0]} rt={0.05} h={0.12} c="#F2EEE6" />
			</group>
			{/* moving walkway */}
			<group position={[0, 0.06, 0.2]}>
				<B p={[0, 0, 0]} s={[6, 0.12, 1.1]} c="#5A5F66" />
				{Array.from({length: 12}, (_, k) => (
					<B key={k} p={[-3 + ((k * 0.5 + walkOff) % 6), 0.065, 0]} s={[0.04, 0.005, 1.0]} c="#3A3F46" shadow={false} />
				))}
				{[-0.6, 0.6].map((z) => (
					<B key={z} p={[0, 0.5, z]} s={[6, 0.08, 0.1]} c="#1A1A1A" />
				))}
			</group>
			<Sign p={[0, 3.6, 1]} w={3.4} h={0.5} text="GATES 1-9  →" opts={{fg: '#1A1A1A', bg: '#FFD34A', face: 'sans', weight: 900}} />
			{/* pilot, crew and a cleaner */}
			<Pacer a={-5} b={5} z={-1.0} frame={frame} i={0} top="#1E2A44" hair="side" rightHand={<Suitcase p={[0, -0.55, 0]} c="#1A1A1A" s={0.7} />} />
			<Pacer a={-4.4} b={5.6} z={-1.6} frame={frame} i={1} top="#1E2A44" hair="bun" />
			<Pacer a={-3} b={3} z={-0.4} frame={frame} i={2} speed={0.5} top="#4FA3A0" hair="cap" />
			<group position={[0, 0, 0]}>
				{(() => {
					const len = 6;
					const per = 2 * len + 2;
					const s = ((0.5 * frame) / FPS + 6) % per;
					const x = s < len ? -3 + s : s < len + 1 ? 3 : s < 2 * len + 1 ? 3 - (s - len - 1) : -3;
					return (
						<group position={[x + 0.6, 0, -0.4]}>
							<B p={[0, 0.35, 0]} s={[0.6, 0.5, 0.5]} c="#E0A93B" />
							<Cyl p={[0, 0.05, 0]} rt={0.3} h={0.06} c="#2A2A2A" />
							<Cyl p={[-0.35, 0.8, 0]} rt={0.02} h={0.9} r={[0, 0, 0.4]} c="#9BA0A6" />
						</group>
					);
				})()}
			</group>
		</group>
	);
};

/* ═════════════════ 5.6 TV studio / newsroom ═════════════════ */
/** A studio camera on a wheeled pedestal with a red tally light. Faces -Z (towards the desk). */
export const StudioCamera: React.FC<{p: Vec3; r?: number; live?: boolean}> = ({p, r = 0, live = false}) => (
	<group position={p} rotation={[0, r, 0]}>
		{[0, 1, 2].map((k) => (
			<group key={k} rotation={[0, (k * Math.PI * 2) / 3, 0]}>
				<B p={[0, 0.08, 0.3]} s={[0.08, 0.06, 0.6]} c="#2A2A2A" />
				<Ball p={[0, 0.05, 0.6]} r={0.05} c="#1A1A1A" />
			</group>
		))}
		<Cyl p={[0, 0.7, 0]} rt={0.06} h={1.2} c="#3A3F46" />
		<B p={[0, 1.4, 0]} s={[0.35, 0.35, 0.7]} c="#2E3440" />
		<Cyl p={[0, 1.4, -0.45]} r={[Math.PI / 2, 0, 0]} rt={0.12} h={0.3} c="#1A1A1A" />
		<B p={[0, 1.5, 0.4]} s={[0.4, 0.3, 0.08]} c="#1A1A1A" />
		<B p={[0, 1.62, -0.2]} s={[0.06, 0.04, 0.06]} m={live ? lit('#FF2A2A', 1) : mc('#5A1A1A', 0.4)} />
		{[-0.4, 0.4].map((x) => (
			<B key={x} p={[x * 0.6, 1.35, 0.55]} s={[0.03, 0.03, 0.5]} r={[0.3, 0, 0]} c="#9BA0A6" />
		))}
	</group>
);
/** A wall clock with moving hands; the seconds hand sweeps smoothly. */
export const WallClock: React.FC<{p: Vec3; r?: Vec3; frame: number; size?: number}> = ({p, r, frame, size = 0.35}) => {
	const sec = frame / FPS;
	return (
		<group position={p} rotation={r}>
			<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={size} h={0.05} c="#F2F2F2" seg={32} />
			<mesh position={[0, 0, 0.026]} rotation={[0, 0, 0]}>
				<torusGeometry args={[size, 0.02, 6, 32]} />
				<meshStandardMaterial color="#1A1A1A" />
			</mesh>
			{Array.from({length: 12}, (_, k) => (
				<B key={k} p={[Math.sin((k / 12) * Math.PI * 2) * size * 0.85, Math.cos((k / 12) * Math.PI * 2) * size * 0.85, 0.03]} s={[0.02, 0.05, 0.005]} r={[0, 0, -(k / 12) * Math.PI * 2]} c="#1A1A1A" shadow={false} />
			))}
			{[
				[0.55, 0.035, -((sec / 3600 + 10 / 12) * Math.PI * 2)],
				[0.8, 0.025, -((sec / 60 + 0.2) * Math.PI * 2) / 60],
				[0.85, 0.01, -(sec / 60) * Math.PI * 2],
			].map(([len, wdt, a], k) => (
				<group key={k} rotation={[0, 0, a!]}>
					<B p={[0, (size * len!) / 2, 0.035 + k * 0.004]} s={[wdt!, size * len!, 0.005]} c={k === 2 ? '#C62828' : '#1A1A1A'} shadow={false} />
				</group>
			))}
		</group>
	);
};
/** News studio (5.6): a news desk with a logo, two anchors, headline screens, a breaking-news ticker, weather map,
 * green screen, cameras on wheels, teleprompter, ceiling light grid, boom mic, cables, ON AIR light, control room
 * behind glass with a director in headphones, a makeup chair, a coffee cup and a clock. */
export const NewsStudio: React.FC<{frame: number; headline?: string; ticker?: string; onAir?: boolean}> = ({frame, headline = 'LOCAL MAN BROKE AGAIN', ticker = 'BREAKING  ·  GOAT SEEN NEAR BANK  ·  PRICES UP AGAIN  ·  EXPERTS SAY: NOPE  ·  ', onAir = true}) => {
	const scroll = ((frame * 0.05) % 14) - 7;
	const cables = useMemo(() => {
		const out: THREE.TubeGeometry[] = [];
		for (let k = 0; k < 3; k++) {
			const pts: THREE.Vector3[] = [];
			for (let j = 0; j <= 8; j++) pts.push(new THREE.Vector3(-4 + k * 3 + Math.sin(j * 0.9 + k) * 0.4, 0.015, 4 - j * 0.9));
			out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.02, 5, false));
		}
		return out;
	}, []);
	return (
		<group>
			<Shell floor="studio" wall="#1A2030" trim="#2E3440" />
			{/* light grid */}
			<group position={[0, H - 0.2, -1]}>
				{[-2, 0, 2].map((z) => (
					<B key={z} p={[0, 0, z]} s={[14, 0.08, 0.08]} c="#3A3F46" />
				))}
				{Array.from({length: 12}, (_, k) => (
					<group key={k} position={[-6 + (k % 6) * 2.4, -0.2, -2 + Math.floor(k / 6) * 4]} rotation={[0.5, 0, 0]}>
						<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={0.14} rb={0.18} h={0.35} c="#2A2A2A" />
						<Cyl p={[0, 0, 0.18]} r={[Math.PI / 2, 0, 0]} rt={0.12} h={0.01} m={lit('#FFF4D8', 0.8)} />
					</group>
				))}
			</group>
			{/* back wall screens */}
			<Screen p={[-3.6, 2.6, -5.85]} w={3.2} h={1.8} text={headline} bg="#B31B1B" />
			<Screen p={[0.2, 2.6, -5.85]} w={3.2} h={1.8} text="LIVE" bg="#1F5FA8" />
			{/* news desk */}
			<group position={[-1.6, 0, -3.2]}>
				<mesh position={[0, 0.5, 0]} castShadow receiveShadow material={mc('#2E5A8A', 0.3)} scale={[1, 1, 0.5]}>
					<cylinderGeometry args={[2.4, 2.4, 1.0, 32, 1, false, -Math.PI / 2.8, Math.PI / 1.4]} />
				</mesh>
				<B p={[0, 1.02, 0.4]} s={[3.6, 0.05, 1.0]} c="#E8ECEF" />
				<Sign p={[0, 0.55, 1.22]} w={1.6} h={0.45} text="GOAT NEWS" opts={{fg: '#FFFFFF', bg: '#2E5A8A', face: 'sans', weight: 900}} lit />
				{[-0.8, 0.8].map((x, k) => (
					<group key={x}>
						<Cyl p={[x, 0.3, -0.4]} rt={0.25} h={0.08} c="#1A1A1A" />
						<B p={[x, 0.8, -0.65]} s={[0.5, 0.8, 0.08]} c="#1A1A1A" />
						<Person p={[x, 0.05, -0.4]} f={0} pose={{...POSES.sit, lArm: {fwd: 0.9, out: 0.1, bend: 1.0, twist: 0}, rArm: {fwd: 0.9, out: 0.1, bend: 1.0, twist: 0}}} top={k ? '#8E1F2A' : '#2E3440'} hair={k ? 'bob' : 'side'} frame={frame} i={k + 1} expression={k ? 'happy' : 'deadpan'} />
					</group>
				))}
				<Cyl p={[1.4, 1.1, 0.3]} rt={0.045} rb={0.04} h={0.12} c="#F2EEE6" />
			</group>
			{/* ticker */}
			<group position={[-1.6, 1.45, -5.8]}>
				<B p={[0, 0, -0.04]} s={[7.2, 0.4, 0.06]} c="#B31B1B" />
				{[-1, 0, 1].map((k) => (
					<Sign key={k} p={[scroll + k * 14, 0, 0]} w={14} h={0.32} text={ticker} opts={{fg: '#FFFFFF', bg: '#B31B1B', face: 'sans', weight: 800}} lit />
				))}
			</group>
			{/* weather map and green screen */}
			<group position={[5.0, 2.0, -5.9]}>
				<B p={[0, 0, -0.03]} s={[2.4, 1.6, 0.05]} c="#1A1A1A" />
				<B p={[0, 0, 0]} s={[2.3, 1.5, 0.01]} m={lit('#6FB0E8', 0.5)} />
				{[
					[-0.5, 0.2, '#5B8C5A'],
					[0.4, -0.2, '#5B8C5A'],
				].map(([x, y, c], k) => (
					<Ball key={k} p={[x as number, y as number, 0.01]} r={0.35} c={c as string} s={[1.4, 1, 0.05]} />
				))}
				<Sign p={[0.6, 0.4, 0.03]} w={0.6} h={0.3} text="RAIN?" opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
			</group>
			<B p={[7.92, 2.0, -2.6]} s={[0.04, 4, 4]} m={mc('#2BBF4A', 0.9)} />
			<B p={[6.0, 0.005, -2.6]} s={[3.8, 0.01, 4]} m={mc('#2BBF4A', 0.9)} shadow={false} />
			{/* cameras, teleprompter, boom mic */}
			<StudioCamera p={[-3.2, 0, 1.4]} r={0.2} live={onAir} />
			<StudioCamera p={[0.6, 0, 1.6]} r={-0.15} />
			{/* teleprompter, off to the side so it never covers the desk sign (fix 6.4) */}
			<group position={[-3.0, 0, 0.1]}>
				<Cyl p={[0, 0.6, 0]} rt={0.05} h={1.2} c="#3A3F46" />
				<B p={[0, 1.35, 0]} s={[0.5, 0.35, 0.05]} r={[-0.6, 0, 0]} m={lit('#EAF2FF', 0.4)} />
				<Sign p={[0, 1.36, 0.03]} r={[-0.6, 0, 0]} w={0.45} h={0.2} text="SMILE. SAY NUMBERS." opts={{fg: '#1A1A1A', face: 'sans', weight: 800}} />
			</group>
			<group position={[2.6, 0, -1.2]}>
				<Cyl p={[0, 0.9, 0]} rt={0.04} h={1.8} c="#3A3F46" />
				<group position={[0, 1.8, 0]} rotation={[0, 0.9 + Math.sin(frame * 0.02) * 0.08, 0.25]}>
					<B p={[-1.5, 0, 0]} s={[3, 0.04, 0.04]} c="#9BA0A6" />
					<Cyl p={[-3.05, -0.1, 0]} r={[0, 0, Math.PI / 2]} rt={0.07} h={0.3} c="#8A8E94" />
				</group>
			</group>
			{cables.map((g, k) => (
				<mesh key={k} geometry={g} material={mc('#151515', 0.6)} />
			))}
			{/* ON AIR light */}
			<group position={[-6.4, 3.6, -5.9]}>
				<B p={[0, 0, -0.03]} s={[1.3, 0.45, 0.08]} c="#1A1A1A" />
				<Sign p={[0, 0, 0.02]} w={1.2} h={0.36} text="ON AIR" opts={{fg: onAir ? '#FFFFFF' : '#5A2A2A', bg: onAir ? '#E02020' : '#2A1010', face: 'sans', weight: 900}} lit={onAir} />
			</group>
			{/* control room behind glass (left) */}
			<group position={[-6.4, 0, -1.6]}>
				<B p={[0, 0.55, 0]} s={[2.6, 1.1, 2.4]} c="#2E3440" />
				<B p={[1.32, 2.4, 0]} s={[0.06, 2.6, 2.6]} m={glassM} />
				<B p={[1.32, 1.1, 0]} s={[0.1, 0.1, 2.6]} c="#3A3F46" />
				{Array.from({length: 6}, (_, k) => (
					<Screen key={k} p={[-1.0, 1.6 + Math.floor(k / 3) * 0.5, -0.8 + (k % 3) * 0.8]} r={[0, Math.PI / 2, 0]} w={0.7} h={0.42} text={['CAM 1', 'CAM 2', 'GFX', 'LIVE', 'ADS', 'WEATHER'][k]!} bg={k === 3 ? '#B31B1B' : '#20364A'} />
				))}
				<Person p={[0.2, 1.1, 0]} f={Math.PI / 2} pose={{...POSES.sit, rArm: {fwd: 0.4 + Math.max(0, Math.sin(frame * 0.07)) * 1.2, out: 0.2, bend: 0.3, twist: 0}}} top="#3A3F46" hair="buzz" frame={frame} i={4} expression="angry" headProp={<Headset />} />
			</group>
			{/* makeup chair and clock */}
			<group position={[6.4, 0, 2.6]}>
				<Cyl p={[0, 0.4, 0]} rt={0.05} h={0.8} c="#C9CDD2" />
				<B p={[0, 0.85, 0]} s={[0.6, 0.12, 0.6]} c="#1A1A1A" />
				<B p={[0, 1.25, -0.26]} s={[0.6, 0.8, 0.1]} c="#1A1A1A" />
				<group position={[0, 1.8, -0.9]}>
					<B p={[0, 0, 0]} s={[1.2, 0.9, 0.04]} m={mirrorM} />
					{Array.from({length: 8}, (_, k) => (
						<Ball key={k} p={[-0.6 + (k % 4) * 0.4, k < 4 ? 0.5 : -0.5, 0.03]} r={0.05} m={lit('#FFF4D8', 1)} />
					))}
				</group>
			</group>
			<WallClock p={[2.6, 3.6, -5.9]} frame={frame} />
			{onAir ? <LightPool p={[-1.6, 0, -2.6]} size={[6, 4]} color="rgba(255,244,216,0.6)" strength={0.6} /> : null}
		</group>
	);
};

/* ═════════════════ registry ═════════════════ */
export type InteriorKind = 'hospital' | 'casino' | 'fastfood' | 'gym' | 'terminal' | 'news';
/** One line per interior: <Interior kind="casino" frame={frame} />. */
export const Interior: React.FC<{kind: InteriorKind; frame: number}> = ({kind, frame}) => {
	switch (kind) {
		case 'hospital':
			return <Hospital frame={frame} />;
		case 'casino':
			return <Casino frame={frame} />;
		case 'fastfood':
			return <FastFood frame={frame} />;
		case 'gym':
			return <Gym frame={frame} />;
		case 'terminal':
			return <Terminal frame={frame} />;
		case 'news':
			return <NewsStudio frame={frame} />;
	}
};
/** Where to stand the hero in each interior, the sky colour for Stage3D, and two ready camera moves (wide, close). */
export const INTERIORS: Record<InteriorKind, {spot: Vec3; facing: number; sky: string; wide: [Cam, Cam]; close: [Cam, Cam]}> = {
	hospital: {spot: [1.2, 0, 0.8], facing: -0.2, sky: '#DDEFEA', wide: [{p: [2, 2.4, 12], t: [0, 1.4, -2], fov: 50}, {p: [1.4, 2.2, 10.5], t: [0, 1.4, -2], fov: 50}], close: [{p: [1.8, 1.6, 3.2], t: [1.2, 1.5, 0.8], fov: 40}, {p: [1.7, 1.6, 2.9], t: [1.2, 1.5, 0.8], fov: 40}]},
	casino: {spot: [0.4, 0, 1.0], facing: 0.1, sky: '#2A1020', wide: [{p: [-2, 2.6, 12], t: [0, 1.4, -2], fov: 50}, {p: [-1.4, 2.4, 10.5], t: [0, 1.4, -2], fov: 50}], close: [{p: [0.9, 1.6, 3.4], t: [0.4, 1.5, 1.0], fov: 40}, {p: [0.8, 1.6, 3.1], t: [0.4, 1.5, 1.0], fov: 40}]},
	fastfood: {spot: [-0.6, 0, -1.0], facing: 0, sky: '#FFF1D0', wide: [{p: [1.5, 2.4, 12], t: [0, 1.6, -2], fov: 50}, {p: [1.0, 2.2, 10.5], t: [0, 1.6, -2], fov: 50}], close: [{p: [-0.2, 1.6, 1.4], t: [-0.6, 1.5, -1.0], fov: 40}, {p: [-0.25, 1.6, 1.1], t: [-0.6, 1.5, -1.0], fov: 40}]},
	// fix 6.3: the wide shot starts nearer, so the hero stands in the middle distance (about a third of the frame)
	gym: {spot: [1.0, 0, 0.4], facing: -0.3, sky: '#DDE0E4', wide: [{p: [-0.4, 2.0, 6.6], t: [0.5, 1.25, -1.2], fov: 48}, {p: [-0.2, 1.9, 5.8], t: [0.5, 1.25, -1.2], fov: 48}], close: [{p: [1.6, 1.6, 2.8], t: [1.0, 1.5, 0.4], fov: 40}, {p: [1.5, 1.6, 2.5], t: [1.0, 1.5, 0.4], fov: 40}]},
	terminal: {spot: [2.0, 0, 0.9], facing: -0.4, sky: '#BFE0F4', wide: [{p: [0, 2.8, 12.5], t: [0, 1.8, -3], fov: 52}, {p: [0.6, 2.6, 11], t: [0, 1.8, -3], fov: 52}], close: [{p: [2.4, 1.6, 3.3], t: [2.0, 1.5, 0.9], fov: 40}, {p: [2.3, 1.6, 3.0], t: [2.0, 1.5, 0.9], fov: 40}]},
	// fix 6.4: higher and centred on the desk, wide enough for both wall screens and the whole GOAT NEWS desk sign
	news: {spot: [1.0, 0, -1.0], facing: -0.3, sky: '#101420', wide: [{p: [-0.9, 3.0, 9.4], t: [-1.2, 1.7, -4], fov: 54}, {p: [-1.0, 2.9, 8.6], t: [-1.2, 1.7, -4], fov: 54}], close: [{p: [-1.6, 1.4, 0.2], t: [-1.6, 1.25, -3.6], fov: 38}, {p: [-1.6, 1.4, -0.2], t: [-1.6, 1.25, -3.6], fov: 38}]},
};
