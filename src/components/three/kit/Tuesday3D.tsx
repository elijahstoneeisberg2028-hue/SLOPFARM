/**
 * 3D kit for Money Mistakes "You Sold Tuesday for $1 Million". FICTIONAL props only: a giant tear-off calendar,
 * a ring of weekdays round the Earth, bins + a trash tower, a moon with a face, a courtroom, hourglasses + a
 * shopping trolley, a lawyer's billing meter, cheese, a cow, milk bottles, a bed and an office desk. No brands.
 * Conventions as the rest of the kit: metres, +Y up, front faces +Z, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {labelTexture, type Vec3} from './materials';

const mat = (c: string, roughness = 0.75, metalness = 0, emissive?: string, ei = 0) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.3, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const TM = {
	paper: mat('#FBF8F1', 0.9),
	red: mat('#D8322B', 0.6),
	ring: mat('#B9BEC6', 0.3, 0.8),
	stand: mat('#4A4F57', 0.5, 0.4),
	bag: mat('#1E1F22', 0.35, 0.1),
	bagB: mat('#2C3B2E', 0.4, 0.1),
	bagC: mat('#3A3D44', 0.4, 0.1),
	bin: mat('#2F7D4A', 0.6),
	binDark: mat('#245E39', 0.6),
	moon: mat('#D9D6CC', 0.95),
	crater: mat('#B9B5AA', 0.95),
	white: mat('#FFFFFF', 0.4),
	black: mat('#111111', 0.4),
	mouth: mat('#5A2B2B', 0.7),
	woodL: mat('#B07A4A', 0.7),
	woodD: mat('#6E4529', 0.7),
	wall: mat('#E9DEC8', 0.9),
	panel: mat('#8C5A35', 0.75),
	floorWood: mat('#A7764A', 0.8),
	brass: mat('#D9B24A', 0.3, 0.9),
	glass: new THREE.MeshPhysicalMaterial({color: '#E8F6FF', roughness: 0.05, transparent: true, opacity: 0.35, envMapIntensity: 1.4}),
	sand: mat('#F4C44E', 0.6, 0, '#F2A900', 0.9),
	wire: mat('#C9CED6', 0.35, 0.8),
	cheese: mat('#F7C531', 0.55),
	cheeseHole: mat('#D9A21B', 0.7),
	cow: mat('#FAFAF7', 0.85),
	spot: mat('#1C1C1E', 0.85),
	pink: mat('#F2A7B0', 0.7),
	horn: mat('#E9DCC4', 0.6),
	bell: mat('#D9B24A', 0.3, 0.9),
	milk: mat('#FFFFFF', 0.5),
	bottle: new THREE.MeshPhysicalMaterial({color: '#FFFFFF', roughness: 0.05, transparent: true, opacity: 0.3}),
	cap: mat('#2E6FD8', 0.5),
	sheet: mat('#9CC3E6', 0.85),
	pillow: mat('#FFFFFF', 0.9),
	bedframe: mat('#6E4A33', 0.7),
	desk: mat('#D8D2C6', 0.6),
	deskLeg: mat('#5B5F66', 0.4, 0.6),
	screen: mat('#1B2430', 0.3, 0.2),
	screenOn: mat('#7FC6FF', 0.3, 0, '#5BB4FF', 1.2),
};

/* ───────────── calendar page texture (canvas) ───────────── */
const calCache = new Map<string, THREE.CanvasTexture>();
const calTex = (day: string, num: string, stamp?: string) => {
	const key = `${day}|${num}|${stamp ?? ''}`;
	const hit = calCache.get(key);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 640;
	const g = c.getContext('2d')!;
	g.fillStyle = '#FBF8F1';
	g.fillRect(0, 0, 512, 640);
	g.fillStyle = '#D8322B';
	g.fillRect(0, 0, 512, 120);
	g.fillStyle = '#FFFFFF';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.font = '900 64px sans-serif';
	g.fillText(day, 256, 64);
	g.fillStyle = '#111111';
	g.font = '900 300px sans-serif';
	g.fillText(num, 256, 380);
	if (stamp) {
		g.save();
		g.translate(256, 380);
		g.rotate(-0.28);
		g.strokeStyle = '#D8322B';
		g.lineWidth = 16;
		g.strokeRect(-210, -70, 420, 140);
		g.fillStyle = '#D8322B';
		g.font = '900 110px sans-serif';
		g.fillText(stamp, 0, 8);
		g.restore();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	calCache.set(key, t);
	return t;
};

/**
 * Giant wall calendar on a stand (≈ 1.5 × 1.9 m page, page centre at y ≈ 1.55). `tear` 0..1 rips the front page
 * off and flings it up-right; `next` shows on the page underneath.
 */
export const GiantCalendar: React.FC<{day?: string; num?: string; next?: [string, string]; tear?: number; stamp?: string}> = ({day = 'TUESDAY', num = '9', next = ['WEDNESDAY', '10'], tear = 0, stamp}) => {
	const front = useMemo(() => calTex(day, num, stamp), [day, num, stamp]);
	const under = useMemo(() => calTex(next[0], next[1]), [next[0], next[1]]);
	const t = Math.max(0, Math.min(1, tear));
	return (
		<group>
			{/* stand legs */}
			{[-0.7, 0.7].map((x) => (
				<mesh key={x} position={[x, 0.5, -0.05]} material={TM.stand} castShadow>
					<boxGeometry args={[0.06, 1.0, 0.06]} />
				</mesh>
			))}
			{/* backing board */}
			<mesh position={[0, 1.55, -0.04]} material={TM.stand} castShadow receiveShadow>
				<boxGeometry args={[1.62, 2.02, 0.04]} />
			</mesh>
			{/* page underneath */}
			<mesh position={[0, 1.55, -0.005]}>
				<planeGeometry args={[1.5, 1.9]} />
				<meshStandardMaterial map={under} roughness={0.9} />
			</mesh>
			{/* front page: hinged at the top binding, flips up and flies off */}
			{t < 1 ? (
				<group position={[0 + t * 1.6, 2.5 + t * 1.4, 0.01 + t * 0.6]} rotation={[-t * 1.9, 0, -t * 0.9]}>
					<mesh position={[0, -0.95, 0]} castShadow>
						<planeGeometry args={[1.5, 1.9]} />
						<meshStandardMaterial map={front} roughness={0.9} side={THREE.DoubleSide} />
					</mesh>
				</group>
			) : null}
			{/* binding rings */}
			{[-0.5, -0.17, 0.17, 0.5].map((x) => (
				<mesh key={x} position={[x, 2.5, 0.02]} rotation={[0, Math.PI / 2, 0]} material={TM.ring}>
					<torusGeometry args={[0.045, 0.012, 8, 16]} />
				</mesh>
			))}
		</group>
	);
};

/** A torn-off calendar page held in a hand (≈ 0.3 × 0.38 m). */
export const PageInHand: React.FC<{day?: string; num?: string}> = ({day = 'TUESDAY', num = '9'}) => {
	const tex = useMemo(() => calTex(day, num), [day, num]);
	return (
		<mesh position={[0, -0.08, 0.04]} rotation={[0.1, 0, 0]}>
			<planeGeometry args={[0.3, 0.38]} />
			<meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
		</mesh>
	);
};

/** Seven weekday cards orbiting a point (radius r). `gone` 0..1 launches TUESDAY out into space. */
export const DayRing: React.FC<{frame: number; r?: number; gone?: number}> = ({frame, r = 2.2, gone = 0}) => {
	const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
	return (
		<group>
			{days.map((d, i) => {
				const a = frame * 0.012 + (i / days.length) * Math.PI * 2;
				const out = d === 'TUE' ? gone : 0;
				const rr = r + out * 9;
				return (
					<group key={d} position={[Math.sin(a) * rr, out * 3, Math.cos(a) * rr]} rotation={[0, a + out * 6, out * 4]}>
						<DayCard label={d} red={d === 'TUE'} />
					</group>
				);
			})}
		</group>
	);
};
export const DayCard: React.FC<{label: string; red?: boolean}> = ({label, red}) => {
	const tex = useMemo(() => labelTexture(label, {fg: red ? '#FFFFFF' : '#111111', bg: red ? '#D8322B' : '#FBF8F1', face: 'sans', weight: 900, w: 256, h: 160, size: 96, border: '#111111'}), [label, red]);
	return (
		<mesh>
			<boxGeometry args={[0.8, 0.5, 0.03]} />
			<meshStandardMaterial attach="material-0" color="#DDD" />
			<meshStandardMaterial attach="material-1" color="#DDD" />
			<meshStandardMaterial attach="material-2" color="#DDD" />
			<meshStandardMaterial attach="material-3" color="#DDD" />
			<meshStandardMaterial attach="material-4" map={tex} />
			<meshStandardMaterial attach="material-5" map={tex} />
		</mesh>
	);
};

/* ───────────── trash ───────────── */
/** A tied bin bag (≈ 0.55 m tall), origin at its base. */
export const TrashBag: React.FC<{tone?: number; scale?: number}> = ({tone = 0, scale = 1}) => {
	const m = tone % 3 === 0 ? TM.bag : tone % 3 === 1 ? TM.bagB : TM.bagC;
	return (
		<group scale={scale}>
			<mesh position={[0, 0.24, 0]} scale={[1, 1.05, 0.9]} material={m} castShadow receiveShadow>
				<sphereGeometry args={[0.26, 14, 12]} />
			</mesh>
			<mesh position={[0, 0.52, 0]} material={m}>
				<coneGeometry args={[0.07, 0.12, 8]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * 0.05, 0.6, 0]} rotation={[0, 0, s * 0.7]} material={m}>
					<capsuleGeometry args={[0.02, 0.06, 4, 6]} />
				</mesh>
			))}
		</group>
	);
};

/** A wheelie bin; `lid` 0..1 forced open by the bags inside. */
export const TrashBin: React.FC<{lid?: number; full?: boolean}> = ({lid = 0, full = true}) => (
	<group>
		<mesh position={[0, 0.5, 0]} material={TM.bin} castShadow receiveShadow>
			<boxGeometry args={[0.6, 1.0, 0.65]} />
		</mesh>
		<group position={[0, 1.0, -0.33]} rotation={[-lid * 1.2, 0, 0]}>
			<mesh position={[0, 0.03, 0.34]} material={TM.binDark} castShadow>
				<boxGeometry args={[0.64, 0.06, 0.7]} />
			</mesh>
		</group>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.25, 0.08, -0.33]} rotation={[0, 0, Math.PI / 2]} material={TM.black}>
				<cylinderGeometry args={[0.08, 0.08, 0.06, 12]} />
			</mesh>
		))}
		{full ? (
			<group position={[0, 0.85, 0]}>
				<TrashBag tone={0} scale={0.8} />
				<group position={[0.12, 0.25, 0.05]} rotation={[0.3, 0, 0.4]}>
					<TrashBag tone={1} scale={0.6} />
				</group>
			</group>
		) : null}
	</group>
);

/** A wobbly column of bin bags `height` metres tall (bags jitter so it reads as a pile, not a pillar). */
export const TrashTower: React.FC<{height: number; width?: number; seed?: string}> = ({height, width = 1.2, seed = 'tt'}) => {
	const per = 0.42;
	const n = Math.max(1, Math.floor(height / per));
	const rows = Math.min(n, 400);
	return (
		<group>
			{Array.from({length: rows}, (_, i) => {
				const y = i * per;
				const shrink = 1 - (i / Math.max(rows, 1)) * 0.45;
				const k = i < 6 ? 4 : 2;
				return Array.from({length: k}, (_, j) => {
					const a = (j / k) * Math.PI * 2 + random(`${seed}a${i}`) * 2;
					const rr = width * 0.35 * shrink * (0.6 + random(`${seed}r${i}${j}`) * 0.5);
					return (
						<group key={`${i}-${j}`} position={[Math.sin(a) * rr + Math.sin(i * 0.37) * 0.25, y, Math.cos(a) * rr]} rotation={[random(`${seed}x${i}${j}`) - 0.5, a, random(`${seed}z${i}${j}`) - 0.5]}>
							<TrashBag tone={i + j} scale={shrink * (0.9 + random(`${seed}s${i}${j}`) * 0.4)} />
						</group>
					);
				});
			})}
		</group>
	);
};

/* ───────────── the moon, with a face ───────────── */
export type MoonMood = 'calm' | 'shocked' | 'angry' | 'smug';
/** The moon as a character: radius `r`, faces +Z. */
export const MoonFace: React.FC<{r?: number; mood?: MoonMood; frame?: number; blink?: boolean}> = ({r = 1, mood = 'calm', frame = 0, blink = false}) => {
	const craters = useMemo(
		() =>
			Array.from({length: 14}, (_, i) => {
				const u = random(`mc${i}`) * Math.PI * 2;
				const v = 0.25 + random(`mv${i}`) * 1.2;
				return {u, v, s: 0.08 + random(`ms${i}`) * 0.14};
			}),
		[],
	);
	const eyeY = mood === 'shocked' ? 1.35 : 1;
	const brow = mood === 'angry' ? 0.45 : mood === 'smug' ? -0.15 : mood === 'shocked' ? -0.3 : 0;
	const browY = mood === 'shocked' ? 0.42 : 0.33;
	const shake = mood === 'angry' ? Math.sin(frame * 1.7) * 0.01 : 0;
	return (
		<group scale={r}>
			<mesh material={TM.moon} castShadow receiveShadow>
				<sphereGeometry args={[1, 40, 30]} />
			</mesh>
			{craters.map((c, i) => {
				// keep craters off the face area (front cap)
				const p = new THREE.Vector3(Math.sin(c.v) * Math.sin(c.u), Math.cos(c.v), Math.sin(c.v) * Math.cos(c.u));
				if (p.z > 0.55 && Math.abs(p.y) < 0.6) p.set(-p.x, p.y, -p.z);
				const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p);
				return (
					<mesh key={i} position={p.clone().multiplyScalar(0.99)} quaternion={q} material={TM.crater}>
						<cylinderGeometry args={[c.s, c.s * 0.8, 0.04, 16]} />
					</mesh>
				);
			})}
			{/* face */}
			<group position={[shake, 0, 0]}>
				{[-1, 1].map((s) => (
					<group key={s} position={[s * 0.3, 0.12, 0.9]} scale={[1, blink ? 0.12 : eyeY, 1]}>
						<mesh material={TM.white}>
							<sphereGeometry args={[0.17, 16, 12]} />
						</mesh>
						<mesh position={[mood === 'smug' ? s * 0.03 : 0, mood === 'smug' ? -0.04 : 0, 0.14]} material={TM.black}>
							<sphereGeometry args={[0.075, 12, 10]} />
						</mesh>
					</group>
				))}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.3, browY, 0.93]} rotation={[0, 0, s * brow]} material={TM.black}>
						<boxGeometry args={[0.3, 0.06, 0.06]} />
					</mesh>
				))}
				{mood === 'shocked' ? (
					<mesh position={[0, -0.33, 0.92]} scale={[1, 1.3, 0.4]} material={TM.mouth}>
						<sphereGeometry args={[0.13, 14, 10]} />
					</mesh>
				) : mood === 'smug' ? (
					<mesh position={[0.06, -0.3, 0.93]} rotation={[0, 0, -0.15]} material={TM.mouth}>
						<torusGeometry args={[0.16, 0.035, 8, 20, Math.PI * 0.9]} />
					</mesh>
				) : (
					<mesh position={[0, mood === 'angry' ? -0.38 : -0.3, 0.93]} rotation={[0, 0, mood === 'angry' ? 0 : Math.PI]} material={TM.mouth}>
						<torusGeometry args={[0.15, 0.035, 8, 20, Math.PI]} />
					</mesh>
				)}
			</group>
		</group>
	);
};

/** A sheet of paper with a heading (complaint, invoice…), ≈ 0.42 × 0.56 m, faces +Z. */
export const Paper: React.FC<{text: string; scale?: number}> = ({text, scale = 1}) => {
	const tex = useMemo(() => labelTexture(text, {fg: '#D8322B', bg: '#FBF8F1', face: 'sans', weight: 900, w: 512, h: 160, size: 84}), [text]);
	return (
		<group scale={scale}>
			<mesh material={TM.paper} castShadow>
				<boxGeometry args={[0.42, 0.56, 0.005]} />
			</mesh>
			<mesh position={[0, 0.17, 0.004]}>
				<planeGeometry args={[0.4, 0.125]} />
				<meshStandardMaterial map={tex} transparent />
			</mesh>
			{[0.02, -0.05, -0.12, -0.19].map((y) => (
				<mesh key={y} position={[0, y, 0.004]} material={TM.crater}>
					<planeGeometry args={[0.32, 0.018]} />
				</mesh>
			))}
		</group>
	);
};

/* ───────────── courtroom ───────────── */
/** A courtroom at the origin: judge's bench at the back (z ≈ -2.6, top 1.3), two tables at z ≈ 0.2 (x = ±1.3). */
export const Courtroom: React.FC = () => {
	const sign = useMemo(() => labelTexture('COURT', {fg: '#D9B24A', bg: '#3B2416', face: 'serif', weight: 800, w: 512, h: 128, size: 88}), []);
	return (
		<group>
			<mesh position={[0, 0.002, -0.5]} rotation={[-Math.PI / 2, 0, 0]} material={TM.floorWood} receiveShadow>
				<planeGeometry args={[14, 10]} />
			</mesh>
			<mesh position={[0, 2.5, -3.6]} material={TM.wall} receiveShadow>
				<boxGeometry args={[14, 5, 0.2]} />
			</mesh>
			<mesh position={[0, 1.0, -3.48]} material={TM.panel}>
				<boxGeometry args={[14, 2, 0.06]} />
			</mesh>
			{/* bench */}
			<mesh position={[0, 0.65, -2.6]} material={TM.woodD} castShadow receiveShadow>
				<boxGeometry args={[3.4, 1.3, 0.9]} />
			</mesh>
			<mesh position={[0, 1.33, -2.2]} material={TM.woodL} castShadow>
				<boxGeometry args={[3.5, 0.08, 0.2]} />
			</mesh>
			<mesh position={[0, 3.3, -3.45]}>
				<planeGeometry args={[2.2, 0.55]} />
				<meshStandardMaterial map={sign} />
			</mesh>
			{/* two tables */}
			{[-1.3, 1.3].map((x) => (
				<group key={x} position={[x, 0, 0.2]}>
					<mesh position={[0, 0.74, 0]} material={TM.woodL} castShadow receiveShadow>
						<boxGeometry args={[1.6, 0.06, 0.8]} />
					</mesh>
					<mesh position={[0, 0.37, -0.36]} material={TM.woodD} castShadow>
						<boxGeometry args={[1.6, 0.74, 0.05]} />
					</mesh>
				</group>
			))}
		</group>
	);
};

/** A gavel lying across a block; `hit` 0..1 raises it (1 = up). */
export const Gavel: React.FC<{hit?: number}> = ({hit = 0}) => (
	<group>
		<mesh position={[0, 0.02, 0]} material={TM.woodD}>
			<cylinderGeometry args={[0.07, 0.08, 0.04, 16]} />
		</mesh>
		<group position={[0.18, 0.05, 0]} rotation={[0, 0, hit * 1.1]}>
			<mesh position={[-0.12, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={TM.woodL}>
				<cylinderGeometry args={[0.012, 0.012, 0.24, 8]} />
			</mesh>
			<mesh position={[-0.24, 0.04, 0]} material={TM.woodD}>
				<cylinderGeometry args={[0.04, 0.04, 0.12, 12]} />
			</mesh>
		</group>
	</group>
);

/** A brass hourglass (≈ 0.34 m tall) with glowing sand; origin at its base. */
export const Hourglass: React.FC<{scale?: number}> = ({scale = 1}) => (
	<group scale={scale}>
		{[0, 0.32].map((y) => (
			<mesh key={y} position={[0, y + 0.01, 0]} material={TM.brass}>
				<cylinderGeometry args={[0.12, 0.12, 0.02, 16]} />
			</mesh>
		))}
		{[-1, 1].map((s) =>
			[-1, 1].map((t) => (
				<mesh key={`${s}${t}`} position={[s * 0.09, 0.17, t * 0.09]} material={TM.brass}>
					<cylinderGeometry args={[0.008, 0.008, 0.31, 6]} />
				</mesh>
			)),
		)}
		<mesh position={[0, 0.245, 0]} material={TM.glass}>
			<coneGeometry args={[0.085, 0.13, 16, 1, true]} />
		</mesh>
		<mesh position={[0, 0.095, 0]} rotation={[Math.PI, 0, 0]} material={TM.glass}>
			<coneGeometry args={[0.085, 0.13, 16, 1, true]} />
		</mesh>
		<mesh position={[0, 0.06, 0]} material={TM.sand}>
			<coneGeometry args={[0.07, 0.07, 16]} />
		</mesh>
		<mesh position={[0, 0.27, 0]} rotation={[Math.PI, 0, 0]} material={TM.sand}>
			<coneGeometry args={[0.05, 0.05, 16]} />
		</mesh>
	</group>
);

/** A shopping trolley heaped with hourglasses; handle at +Z, origin at the floor. */
export const HourTrolley: React.FC<{count?: number}> = ({count = 14}) => (
	<group>
		<mesh position={[0, 0.72, 0]} castShadow>
			<boxGeometry args={[0.62, 0.5, 0.9]} />
			<meshStandardMaterial color="#C9CED6" metalness={0.8} roughness={0.35} wireframe />
		</mesh>
		<mesh position={[0, 0.47, 0]} material={TM.wire}>
			<boxGeometry args={[0.6, 0.02, 0.88]} />
		</mesh>
		<mesh position={[0, 1.05, 0.52]} rotation={[0, 0, Math.PI / 2]} material={TM.red}>
			<cylinderGeometry args={[0.025, 0.025, 0.62, 10]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.3, 0.75, 0.48]} rotation={[0.3, 0, 0]} material={TM.wire}>
				<cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
			</mesh>
		))}
		{[-1, 1].map((s) =>
			[-1, 1].map((t) => (
				<group key={`${s}${t}`} position={[s * 0.27, 0.06, t * 0.38]}>
					<mesh position={[0, 0.2, 0]} material={TM.wire}>
						<cylinderGeometry args={[0.012, 0.012, 0.4, 6]} />
					</mesh>
					<mesh rotation={[0, 0, Math.PI / 2]} material={TM.black}>
						<cylinderGeometry args={[0.06, 0.06, 0.04, 12]} />
					</mesh>
				</group>
			)),
		)}
		{Array.from({length: count}, (_, i) => (
			<group key={i} position={[(random(`hx${i}`) - 0.5) * 0.45, 0.5 + Math.floor(i / 6) * 0.2, (random(`hz${i}`) - 0.5) * 0.7]} rotation={[(random(`hr${i}`) - 0.5) * 0.8, random(`hy${i}`) * 3, (random(`hq${i}`) - 0.5) * 0.8]}>
				<Hourglass scale={0.9} />
			</group>
		))}
	</group>
);

/** The lawyer's billing meter on a pole: a red-on-black display (≈ 0.9 m wide, top at 2.1 m). */
export const BillingMeter: React.FC<{text: string; label?: string}> = ({text, label = 'BILLING'}) => {
	const tex = useMemo(() => labelTexture(text, {fg: '#FF3B2F', bg: '#0B0B0D', face: 'mono', weight: 900, w: 512, h: 192, size: 120}), [text]);
	const lab = useMemo(() => labelTexture(label, {fg: '#FFFFFF', bg: '#2A2D33', face: 'sans', weight: 900, w: 512, h: 96, size: 64}), [label]);
	return (
		<group>
			<mesh position={[0, 0.85, 0]} material={TM.stand}>
				<cylinderGeometry args={[0.03, 0.03, 1.7, 8]} />
			</mesh>
			<mesh position={[0, 0.02, 0]} material={TM.stand}>
				<cylinderGeometry args={[0.25, 0.25, 0.04, 16]} />
			</mesh>
			<mesh position={[0, 1.85, 0]} material={TM.stand} castShadow>
				<boxGeometry args={[0.98, 0.5, 0.1]} />
			</mesh>
			<mesh position={[0, 1.8, 0.052]}>
				<planeGeometry args={[0.9, 0.34]} />
				<meshStandardMaterial map={tex} emissive="#FF2A1F" emissiveIntensity={0.35} emissiveMap={tex} />
			</mesh>
			<mesh position={[0, 2.03, 0.052]}>
				<planeGeometry args={[0.9, 0.12]} />
				<meshStandardMaterial map={lab} />
			</mesh>
		</group>
	);
};

/* ───────────── cheese ───────────── */
/** A wedge of cheese (a slice of a wheel), ≈ 0.5 m long at scale 1; origin at its base. */
export const CheeseWedge: React.FC<{scale?: number}> = ({scale = 1}) => (
	<group scale={scale}>
		<mesh position={[0, 0.12, 0]} material={TM.cheese} castShadow receiveShadow>
			<cylinderGeometry args={[0.5, 0.5, 0.24, 20, 1, false, 0, 0.8]} />
		</mesh>
		{[
			[0.25, 0.18, 0.1],
			[0.38, 0.08, 0.2],
			[0.18, 0.06, 0.05],
		].map(([r, y, a], i) => (
			<mesh key={i} position={[Math.sin(a! + 0.25) * r!, y!, Math.cos(a! + 0.25) * r!]} material={TM.cheeseHole}>
				<sphereGeometry args={[0.035 + i * 0.008, 10, 8]} />
			</mesh>
		))}
	</group>
);

/** A heap of cheese wedges; `level` 0..1 grows it (height ≈ 3.2 × level). */
export const CheeseMountain: React.FC<{level?: number; seed?: string; radius?: number}> = ({level = 1, seed = 'cm', radius = 2.4}) => {
	const n = Math.floor(110 * Math.max(0, Math.min(1, level)));
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const f = i / 110;
				const y = Math.pow(f, 0.85) * 3.2;
				const rr = radius * (1 - y / 3.6) * Math.sqrt(random(`${seed}r${i}`));
				const a = random(`${seed}a${i}`) * Math.PI * 2;
				return (
					<group key={i} position={[Math.sin(a) * rr, y, Math.cos(a) * rr]} rotation={[(random(`${seed}x${i}`) - 0.5) * 1.4, a, (random(`${seed}z${i}`) - 0.5) * 1.4]}>
						<CheeseWedge scale={1 + random(`${seed}s${i}`) * 0.5} />
					</group>
				);
			})}
		</group>
	);
};

/* ───────────── the cow (≈ 1.25 m to the top of the head, faces +Z) ───────────── */
export type CowFace = 'neutral' | 'sad' | 'angry' | 'shocked';
export const Cow: React.FC<{frame?: number; face?: CowFace; walk?: number; headDrop?: number; blink?: boolean}> = ({frame = 0, face = 'neutral', walk = 0, headDrop = 0, blink = false}) => {
	const legs: Array<[number, number, number]> = [
		[-0.17, 0.3, 0],
		[0.17, 0.3, Math.PI],
		[-0.17, -0.3, Math.PI],
		[0.17, -0.3, 0],
	];
	const spots = useMemo(() => Array.from({length: 6}, (_, i) => ({a: random(`cs${i}`) * Math.PI * 2, y: (random(`cy${i}`) - 0.5) * 0.5, s: 0.1 + random(`cz${i}`) * 0.08})), []);
	const eyeS: Vec3 = blink ? [1, 0.12, 1] : face === 'shocked' ? [1.3, 1.3, 1] : face === 'sad' ? [1, 0.7, 1] : [1, 1, 1];
	const brow = face === 'angry' ? 0.4 : face === 'sad' ? -0.45 : 0;
	return (
		<group>
			{legs.map(([x, z, ph], i) => (
				<group key={i} position={[x, 0.55, z]} rotation={[Math.sin(walk + ph) * 0.4, 0, 0]}>
					<mesh position={[0, -0.26, 0]} material={TM.cow} castShadow>
						<cylinderGeometry args={[0.06, 0.05, 0.52, 10]} />
					</mesh>
					<mesh position={[0, -0.53, 0]} material={TM.spot}>
						<cylinderGeometry args={[0.055, 0.06, 0.06, 10]} />
					</mesh>
				</group>
			))}
			<mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.95]} material={TM.cow} castShadow receiveShadow>
				<capsuleGeometry args={[0.27, 0.55, 8, 16]} />
			</mesh>
			{spots.map((s, i) => (
				<mesh key={i} position={[Math.sin(s.a) * 0.27, 0.8 + Math.cos(s.a) * 0.2, s.y]} scale={[0.25, 1, 1]} rotation={[0, s.a > Math.PI ? 0 : Math.PI, 0]} material={TM.spot}>
					<sphereGeometry args={[s.s, 10, 8]} />
				</mesh>
			))}
			{/* udder + tail */}
			<mesh position={[0, 0.5, -0.2]} material={TM.pink}>
				<sphereGeometry args={[0.1, 10, 8]} />
			</mesh>
			<mesh position={[0, 0.72, -0.62]} rotation={[0.3 + Math.sin(frame * 0.2) * 0.2, 0, 0]} material={TM.cow}>
				<cylinderGeometry args={[0.015, 0.015, 0.45, 6]} />
			</mesh>
			{/* head */}
			<group position={[0, 1.0 - headDrop * 0.25, 0.5]} rotation={[headDrop * 0.5, 0, 0]}>
				<mesh scale={[0.95, 1, 1.15]} material={TM.cow} castShadow>
					<sphereGeometry args={[0.2, 18, 14]} />
				</mesh>
				<mesh position={[0, -0.09, 0.17]} scale={[1.15, 0.8, 0.8]} material={TM.pink}>
					<sphereGeometry args={[0.13, 16, 12]} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.05, -0.08, 0.27]} material={TM.mouth}>
						<sphereGeometry args={[0.018, 8, 6]} />
					</mesh>
				))}
				{[-1, 1].map((s) => (
					<group key={s} position={[s * 0.09, 0.06, 0.16]} scale={eyeS}>
						<mesh material={TM.white}>
							<sphereGeometry args={[0.045, 12, 10]} />
						</mesh>
						<mesh position={[0, face === 'sad' ? -0.012 : 0, 0.035]} material={TM.black}>
							<sphereGeometry args={[0.022, 10, 8]} />
						</mesh>
					</group>
				))}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.09, 0.125, 0.18]} rotation={[0, 0, s * brow]} material={TM.black}>
						<boxGeometry args={[0.09, 0.016, 0.02]} />
					</mesh>
				))}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.22, 0.06 - (face === 'sad' ? 0.06 : 0), -0.02]} rotation={[0, 0, s * (face === 'sad' ? -1.1 : -0.4)]} scale={[1, 0.4, 0.6]} material={TM.cow}>
						<sphereGeometry args={[0.09, 10, 8]} />
					</mesh>
				))}
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.1, 0.2, -0.03]} rotation={[0, 0, s * -0.5]} material={TM.horn}>
						<coneGeometry args={[0.025, 0.12, 8]} />
					</mesh>
				))}
				{/* bell */}
				<mesh position={[0, -0.26, 0.05]} material={TM.bell}>
					<coneGeometry args={[0.05, 0.08, 12]} />
				</mesh>
			</group>
		</group>
	);
};

/** A glass milk bottle (≈ 0.3 m), `full` 0..1. */
export const MilkBottle: React.FC<{full?: number}> = ({full = 0}) => (
	<group>
		<mesh position={[0, 0.12, 0]} material={TM.bottle}>
			<cylinderGeometry args={[0.07, 0.07, 0.24, 16]} />
		</mesh>
		<mesh position={[0, 0.27, 0]} material={TM.bottle}>
			<cylinderGeometry args={[0.035, 0.065, 0.07, 16]} />
		</mesh>
		<mesh position={[0, 0.31, 0]} material={TM.cap}>
			<cylinderGeometry args={[0.037, 0.037, 0.02, 16]} />
		</mesh>
		{full > 0.02 ? (
			<mesh position={[0, 0.01 + 0.11 * full, 0]} material={TM.milk}>
				<cylinderGeometry args={[0.065, 0.065, 0.22 * full, 16]} />
			</mesh>
		) : null}
	</group>
);

/* ───────────── bedroom + office ───────────── */
/** A single bed (head at -Z), mattress top at 0.55; `blanket` covers a lying character. */
export const Bed: React.FC = () => (
	<group>
		<mesh position={[0, 0.2, 0]} material={TM.bedframe} castShadow receiveShadow>
			<boxGeometry args={[1.1, 0.3, 2.1]} />
		</mesh>
		<mesh position={[0, 0.7, -1.03]} material={TM.bedframe} castShadow>
			<boxGeometry args={[1.14, 1.0, 0.08]} />
		</mesh>
		<mesh position={[0, 0.45, 0]} material={TM.pillow} receiveShadow>
			<boxGeometry args={[1.0, 0.2, 2.0]} />
		</mesh>
		<mesh position={[0, 0.6, -0.78]} scale={[1, 0.35, 0.6]} material={TM.pillow} castShadow>
			<sphereGeometry args={[0.35, 16, 10]} />
		</mesh>
		<mesh position={[0, 0.6, 0.3]} material={TM.sheet} castShadow>
			<boxGeometry args={[1.06, 0.16, 1.4]} />
		</mesh>
	</group>
);

/** A bedside table (top at 0.55). */
export const Nightstand: React.FC = () => (
	<mesh position={[0, 0.275, 0]} material={TM.bedframe} castShadow receiveShadow>
		<boxGeometry args={[0.45, 0.55, 0.4]} />
	</mesh>
);

/** An office desk with a monitor (desk top at 0.74, front +Z). */
export const OfficeDesk: React.FC<{on?: boolean}> = ({on = true}) => (
	<group>
		<mesh position={[0, 0.74, 0]} material={TM.desk} castShadow receiveShadow>
			<boxGeometry args={[1.3, 0.05, 0.7]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 0.6, 0.37, 0]} material={TM.deskLeg}>
				<boxGeometry args={[0.04, 0.74, 0.6]} />
			</mesh>
		))}
		<mesh position={[0, 1.05, -0.22]} material={TM.screen} castShadow>
			<boxGeometry args={[0.6, 0.38, 0.03]} />
		</mesh>
		<mesh position={[0, 1.05, -0.204]} material={on ? TM.screenOn : TM.screen}>
			<planeGeometry args={[0.55, 0.33]} />
		</mesh>
		<mesh position={[0, 0.82, -0.22]} material={TM.deskLeg}>
			<boxGeometry args={[0.05, 0.14, 0.05]} />
		</mesh>
	</group>
);
