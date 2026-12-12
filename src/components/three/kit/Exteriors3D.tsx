/**
 * LOOK OVERHAUL step 7b: new building types for the city (docs/LOOK_OVERHAUL.md 6B item 37), at street scale
 * (1 unit = 1 m, fronts face +Z, base at y = 0), so they drop into CityBlock / MainStreet next to StreetBuilding:
 *   Tall:      GlassTower (blue or green glass), LandmarkTower (stepped, with a spire and a slow red light)
 *   Mid-size:  OfficeBlock (with a made-up logo), WalkUps (a row of brick walk-ups); the Mall is in Areas3D
 *   Civic:     HospitalBuilding (red cross, ambulance bay), PoliceStation, FireStation (bay doors, a truck),
 *              School (flag, bus), Church (steeple, round window, bell that swings)
 *   Car/food:  ParkingGarage (open decks with cars, a ramp), DriveThru (fast food with a drive-through lane and a
 *              queue of cars that inches forward), GasStation (canopy, pumps, a price board)
 * Windows use the shared facade textures (cached), so a whole street of these costs a few materials.
 * Every moving bit is a pure function of the frame; lights fade over several frames. All names are made up.
 * All opt-in; nothing here changes an existing episode.
 */
import React from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, mc, shade, Car} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, POSES} from './Characters3D';
import {Flag} from './PhysicsPlus';
import {facadeMat, Van, Bush, PlanterTree, StreetLight, Bollard, JOKE_SHOPS, type WallKind} from './Streets3D';
import {clamp01, type Vec3} from './materials';

const FPS = 30;
const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
const lit = (c: string, k = 1) => mc(c, 0.5, c, Math.round(clamp01(k) * 20) / 10);
const FLOOR = 3.4;
const Cyl: React.FC<{p: Vec3; r?: Vec3; rt: number; rb?: number; h: number; c?: string; seg?: number; m?: THREE.Material}> = ({p, r, rt, rb, h, c = '#888', seg = 16, m}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);
const glassTint = (c: string) => new THREE.MeshPhysicalMaterial({color: c, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false});
const shopGlass = glassTint('#BFDDEA');

/**
 * A box whose four sides carry the facade texture with the right window count for each side's width, and a plain
 * roof. Everything tall here is built from these.
 */
export const FacadeBox: React.FC<{p: Vec3; w: number; d: number; h: number; wall?: WallKind; color?: string; glass?: string; night?: boolean; seed?: string; roof?: string; floorH?: number; colW?: number}> = ({p, w, d, h, wall = 'concrete', color = '#C9C2B6', glass, night = false, seed = 'fb', roof = '#5A5F66', floorH = FLOOR, colW = 2}) => {
	const rows = Math.max(1, Math.round(h / floorH));
	const front = facadeMat({wall, color, cols: Math.max(1, Math.round(w / colW)), rows, night, seed, glass});
	const side = facadeMat({wall, color, cols: Math.max(1, Math.round(d / colW)), rows, night, seed: `${seed}s`, glass});
	const top = mc(roof, 0.9);
	return (
		<mesh position={[p[0], p[1] + h / 2, p[2]]} castShadow receiveShadow material={[side, side, top, top, front, front]}>
			<boxGeometry args={[w, h, d]} />
		</mesh>
	);
};
/** A slow aircraft-warning light: fades up and down over 2 s, never a one-frame blink. */
const Beacon: React.FC<{p: Vec3; frame: number; phase?: number}> = ({p, frame, phase = 0}) => {
	const k = 0.5 - 0.5 * Math.cos(((frame / FPS + phase) / 2) * Math.PI * 2);
	return <B p={p} s={[0.4, 0.4, 0.4]} m={lit('#FF3030', 0.15 + 0.85 * k)} shadow={false} />;
};

/* ── tall ── */
/** A glass skyscraper (37, tall) in blue or green glass, with set-backs, roof plant and a warning light. */
export const GlassTower: React.FC<{p?: Vec3; r?: number; w?: number; d?: number; floors?: number; tint?: 'blue' | 'green'; night?: boolean; frame?: number; seed?: string; crown?: boolean}> = ({p = [0, 0, 0], r = 0, w = 22, d = 22, floors = 30, tint = 'blue', night = false, frame = 0, seed = 'gt', crown = true}) => {
	const glass = tint === 'blue' ? '#4F86B8' : '#4FA08C';
	const h1 = floors * 0.62 * FLOOR;
	const h2 = floors * 0.38 * FLOOR;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<FacadeBox p={[0, 0, 0]} w={w} d={d} h={h1} wall="glass" color={glass} glass={glass} night={night} seed={seed} colW={1.6} />
			<FacadeBox p={[0, h1, 0]} w={w * 0.78} d={d * 0.78} h={h2} wall="glass" color={glass} glass={glass} night={night} seed={`${seed}u`} colW={1.6} />
			{/* the lobby band at street level, darker and see-through */}
			<B p={[0, 2.2, d / 2 + 0.05]} s={[w * 0.9, 4.4, 0.1]} m={shopGlass} shadow={false} />
			<B p={[0, 4.6, d / 2 + 0.6]} s={[w * 0.5, 0.3, 1.2]} c="#2E3440" />
			{crown ? (
				<group position={[0, h1 + h2, 0]}>
					<B p={[0, 1.5, 0]} s={[w * 0.4, 3, d * 0.4]} c="#7A8088" />
					{[-1, 1].map((s) => (
						<Cyl key={s} p={[s * w * 0.15, 3.6, 0]} rt={1.0} h={1.4} c="#9BA0A6" />
					))}
					<Cyl p={[0, 6, 0]} rt={0.15} h={6} c="#C9CDD2" />
					<Beacon p={[0, 9.1, 0]} frame={frame} />
				</group>
			) : null}
		</group>
	);
};
/** The landmark tower (37, tall): a stepped stone-and-glass tower that narrows into a long spire. At night: floodlit
 *  from below, lit windows, glowing upper ledges and spire (fix 5.4). */
export const LandmarkTower: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; scale?: number}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, scale = 1}) => {
	const steps = [
		{w: 30, h: 60},
		{w: 24, h: 50},
		{w: 18, h: 40},
		{w: 12, h: 30},
		{w: 7, h: 18},
	];
	let y = 0;
	return (
		<group position={p} rotation={[0, r, 0]} scale={scale}>
			{steps.map((st, k) => {
				const y0 = y;
				y += st.h;
				return (
					<group key={k}>
						<FacadeBox p={[0, y0, 0]} w={st.w} d={st.w} h={st.h} wall={k < 2 ? 'concrete' : 'glass'} color={k < 2 ? '#D9D0BE' : '#7FA6C4'} glass="#7FA6C4" night={night} seed={`lm${k}`} />
						{/* stone setback ledge with a lit edge at night */}
						<B p={[0, y, 0]} s={[st.w + 0.6, 0.6, st.w + 0.6]} m={night ? lit('#FFE2A8', k >= 3 ? 1 : 0.6) : mc('#E8E0D0')} />
					</group>
				);
			})}
			<Cyl p={[0, y + 22, 0]} rt={0.25} rb={2.2} h={44} m={mc('#C9CDD2', 0.25, night ? '#FFF2D0' : '#000000', night ? 0.9 : 0)} seg={8} />
			<Beacon p={[0, y + 44.4, 0]} frame={frame} />
			{night ? <pointLight position={[0, y + 10, 0]} color="#FFE2A8" intensity={80} distance={120} decay={1.4} /> : null}
			{/* fix 5.4: warm floodlights at the foot of each face, washing the stone up the first two steps */}
			{night
				? [0, 1, 2, 3].map((q) => {
						const a = (q * Math.PI) / 2;
						const out = steps[0]!.w / 2 + 5;
						return (
							<group key={q} rotation={[0, a, 0]}>
								<B p={[0, 0.4, out - 1.5]} s={[steps[0]!.w * 0.8, 0.8, 0.6]} m={lit('#FFE7B8', 1)} shadow={false} />
								<pointLight position={[0, 2, out]} color="#FFDCA0" intensity={140} distance={110} decay={1.3} />
								<pointLight position={[0, 62, steps[1]!.w / 2 + 6]} color="#FFE2B0" intensity={70} distance={70} decay={1.4} />
							</group>
						);
					})
				: null}
		</group>
	);
};

/* ── mid-size ── */
/** An office block (37, mid-size) with a made-up logo on the crown, a revolving-door lobby and planters out front. */
export const OfficeBlock: React.FC<{p?: Vec3; r?: number; w?: number; d?: number; floors?: number; logo?: string; color?: string; night?: boolean; frame?: number; seed?: string}> = ({p = [0, 0, 0], r = 0, w = 20, d = 16, floors = 10, logo = 'NOPE CORP', color = '#C9C2B6', night = false, frame = 0, seed = 'ob'}) => {
	const h = floors * FLOOR;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<FacadeBox p={[0, 0, 0]} w={w} d={d} h={h} wall="concrete" color={color} glass="#6E8FAF" night={night} seed={seed} />
			<B p={[0, h + 1.2, 0]} s={[w * 0.6, 2.4, d * 0.6]} c={shade(color, 0.8)} />
			{/* logo: a simple ring mark and the name */}
			<group position={[0, h - 1.6, d / 2 + 0.15]}>
				<mesh position={[-w * 0.28, 0, 0]}>
					<torusGeometry args={[0.9, 0.22, 8, 24]} />
					<meshStandardMaterial color="#E0B43A" emissive={night ? '#E0B43A' : '#000000'} emissiveIntensity={night ? 1 : 0} />
				</mesh>
				<Sign p={[w * 0.08, 0, 0]} w={w * 0.55} h={1.6} text={logo} opts={{fg: night ? '#FFF2C8' : '#2E3440', face: 'sans', weight: 900}} lit={night} />
			</group>
			{/* lobby */}
			<B p={[0, 2.0, d / 2 + 0.05]} s={[w * 0.6, 4, 0.1]} m={shopGlass} shadow={false} />
			<group position={[0, 0, d / 2 + 0.6]}>
				<Cyl p={[0, 1.3, 0]} rt={1.1} h={2.6} m={shopGlass} seg={20} />
				<group rotation={[0, frame * 0.02, 0]}>
					{[0, 1, 2, 3].map((k) => (
						<B key={k} p={[0, 1.3, 0]} s={[2.1, 2.4, 0.04]} r={[0, (k * Math.PI) / 4, 0]} m={shopGlass} shadow={false} />
					))}
				</group>
				<B p={[0, 2.7, 0]} s={[2.4, 0.15, 2.4]} c="#3A3F46" />
			</group>
			{[-w * 0.38, w * 0.38].map((x, k) => (
				<PlanterTree key={x} p={[x, 0, d / 2 + 2]} shape={k ? 1 : 2} frame={frame} />
			))}
		</group>
	);
};
/** A row of brick walk-ups (37, mid-size): stoops, a shop or two on the ground floor, fire escapes. */
export const WalkUps: React.FC<{p?: Vec3; r?: number; n?: number; night?: boolean; frame?: number; seed?: string}> = ({p = [0, 0, 0], r = 0, n = 4, night = false, frame = 0, seed = 'wu'}) => (
	<group position={p} rotation={[0, r, 0]}>
		{Array.from({length: n}, (_, k) => {
			const w = 7;
			const floors = 3 + Math.floor(rnd(seed, k) * 3);
			const color = ['#9A4A3A', '#7A3E34', '#B5653E', '#8A5A44'][k % 4]!;
			const x = (k - (n - 1) / 2) * w;
			const shop = rnd(seed, k + 50) < 0.4;
			return (
				<group key={k} position={[x, 0, 0]}>
					<FacadeBox p={[0, 0, 0]} w={w - 0.1} d={12} h={floors * 3.1} wall="brick" color={color} night={night} seed={`${seed}${k}`} floorH={3.1} colW={2.2} />
					<B p={[0, floors * 3.1 + 0.3, 6.05]} s={[w, 0.6, 0.3]} c={shade(color, 0.7)} />
					{shop ? (
						<group position={[0, 0, 6.05]}>
							<B p={[0, 1.6, 0]} s={[w * 0.8, 2.6, 0.1]} m={shopGlass} shadow={false} />
							<Sign p={[0, 3.3, 0.05]} w={w * 0.8} h={0.6} text={JOKE_SHOPS[(k * 5 + 3) % JOKE_SHOPS.length]!} opts={{fg: '#FFFFFF', bg: '#2E3440', face: 'sans', weight: 900}} lit={night} />
						</group>
					) : (
						<group position={[1.6, 0, 6]}>
							{[0, 1, 2, 3].map((s) => (
								<B key={s} p={[0, 0.1 + s * 0.2, 1.2 - s * 0.3]} s={[1.6, 0.2, 0.3]} c="#8A847A" />
							))}
							<B p={[0, 1.6, 0.05]} s={[1.1, 2.2, 0.1]} c="#2E3A55" />
						</group>
					)}
				</group>
			);
		})}
	</group>
);

/* ── civic ── */
/** A red cross made of two bars, lit at night. */
const RedCross: React.FC<{p: Vec3; size?: number; night?: boolean}> = ({p, size = 3, night = false}) => (
	<group position={p}>
		<B p={[0, 0, 0]} s={[size * 1.15, size * 1.15, 0.1]} c="#FFFFFF" />
		<B p={[0, 0, 0.08]} s={[size, size * 0.3, 0.08]} m={night ? lit('#E02828', 0.8) : mc('#D02828')} />
		<B p={[0, 0, 0.08]} s={[size * 0.3, size, 0.08]} m={night ? lit('#E02828', 0.8) : mc('#D02828')} />
	</group>
);
/** Hospital exterior (37, civic): a white block with a red cross, an EMERGENCY canopy and an ambulance bay. */
export const HospitalBuilding: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; ambulance?: boolean}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, ambulance = true}) => (
	<group position={p} rotation={[0, r, 0]}>
		<FacadeBox p={[0, 0, 0]} w={34} d={22} h={8 * FLOOR} wall="concrete" color="#EEF2F0" glass="#8FB4C8" night={night} seed="hosp" />
		<FacadeBox p={[22, 0, 2]} w={12} d={18} h={3 * FLOOR} wall="concrete" color="#E2EAE6" glass="#8FB4C8" night={night} seed="hosp2" />
		<RedCross p={[0, 8 * FLOOR - 3, 11.1]} size={4} night={night} />
		<Sign p={[0, 8 * FLOOR + 1.2, 0]} w={18} h={2.2} text="GENERAL HOSPITAL" opts={{fg: '#2E7BC4', face: 'sans', weight: 900}} lit={night} />
		{/* emergency canopy and bay */}
		<group position={[22, 0, 11]}>
			<B p={[0, 4.2, 3]} s={[10, 0.5, 6]} c="#D02828" />
			{[-4.6, 4.6].map((x) => (
				<B key={x} p={[x, 2.0, 5.6]} s={[0.4, 4, 0.4]} c="#C9CDD2" />
			))}
			<Sign p={[0, 4.2, 6.05]} w={7} h={0.45} text="EMERGENCY" opts={{fg: '#FFFFFF', bg: '#D02828', face: 'sans', weight: 900}} lit={night} />
			<B p={[0, 1.6, 0.05]} s={[4, 3.2, 0.1]} m={shopGlass} shadow={false} />
			{ambulance ? <Van p={[1.5, 0, 4]} r={Math.PI / 2} kind="ambulance" frame={frame} sirens={false} night={night} /> : null}
		</group>
		<Flag p={[-14, 0, 14]} frame={frame} color="#2E7BC4" pole={8} />
	</group>
);
/** Police station (37, civic): a stone-and-brick front with a blue lamp, steps, two patrol cars and a flag. */
export const PoliceStation: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<FacadeBox p={[0, 0, 0]} w={26} d={18} h={3 * FLOOR} wall="brick" color="#8A5A44" night={night} seed="pol" />
		<B p={[0, 3 * FLOOR + 0.5, 0]} s={[26.6, 1, 18.6]} c="#D9D0BE" />
		<B p={[0, 2.4, 9.1]} s={[8, 4.8, 0.3]} c="#D9D0BE" />
		{[0, 1, 2].map((s) => (
			<B key={s} p={[0, 0.12 + s * 0.24, 10.6 - s * 0.4]} s={[7, 0.24, 1.2]} c="#BFB8A8" />
		))}
		<B p={[0, 1.8, 9.3]} s={[2.6, 3.0, 0.1]} m={shopGlass} shadow={false} />
		<Sign p={[0, 4.2, 9.3]} w={6} h={0.7} text="POLICE" opts={{fg: '#FFFFFF', bg: '#1E3A6E', face: 'sans', weight: 900}} lit={night} />
		{/* the blue lamp by the door */}
		{[-2, 2].map((x) => (
			<group key={x} position={[x, 3.2, 9.6]}>
				<B p={[0, 0, 0]} s={[0.45, 0.6, 0.45]} m={lit('#4A7CFF', night ? 1 : 0.4)} />
				<B p={[0, 0.35, 0]} s={[0.55, 0.1, 0.55]} c="#1A1A1A" />
			</group>
		))}
		{[-8, 7].map((x, k) => (
			<Van key={x} p={[x, 0, 14]} r={k ? Math.PI : 0} kind="police" frame={frame} night={night} />
		))}
		<Flag p={[-11, 0, 11]} frame={frame} color="#2E3A55" pole={8} />
	</group>
);
/** Fire station (37, civic): red bay doors (one open, set by `open`), a fire truck that can roll out, a hose tower. */
export const FireStation: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; open?: number; rollOut?: number}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, open = 1, rollOut = 0}) => {
	const door = smooth(open);
	return (
		<group position={p} rotation={[0, r, 0]}>
			<FacadeBox p={[0, 0, 0]} w={24} d={16} h={2 * 4.2} wall="brick" color="#A8443A" night={night} seed="fire" floorH={4.2} />
			<FacadeBox p={[14, 0, -3]} w={5} d={5} h={18} wall="brick" color="#A8443A" night={night} seed="firet" floorH={4.5} />
			<Sign p={[0, 7.6, 8.1]} w={12} h={1.0} text="FIRE STATION 9" opts={{fg: '#FFFFFF', bg: '#A8443A', face: 'serif', weight: 900}} lit={night} />
			{[-5.5, 5.5].map((x, k) => (
				<group key={x} position={[x, 0, 8.05]}>
					<B p={[0, 2.4, -0.02]} s={[8.4, 4.8, 0.05]} c="#1A1A1A" />
					{/* the door slides up into the wall as `open` rises; the left bay is always open */}
					{Array.from({length: 8}, (_, j) => {
						const shut = k === 0 ? 0 : 1 - door;
						const y = 4.5 - j * 0.6 * shut;
						return shut > 0.01 ? <B key={j} p={[0, y - 0.3, 0.02]} s={[8, 0.58, 0.06]} c={j % 2 ? '#C8463A' : '#B83C32'} /> : null;
					})}
				</group>
			))}
			<group position={[-5.5, 0, 4 + rollOut]}>
				<Van p={[0, 0, 0]} r={-Math.PI / 2} kind="fire" frame={frame} night={night} sirens={rollOut > 0} />
			</group>
			<B p={[0, 0.01, 14]} s={[24, 0.02, 12]} c="#6A6E74" shadow={false} />
			{[-5.5, 5.5].map((x) => (
				<B key={x} p={[x, 0.025, 14]} s={[0.2, 0.01, 12]} c="#E8C84A" shadow={false} />
			))}
		</group>
	);
};
/** School (37, civic): a long two-storey block, a clock, a flag, a yellow bus at the kerb and a fenced yard. */
export const School: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; name?: string}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, name = 'GOATSWORTH ELEMENTARY'}) => {
	const sec = frame / FPS;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<FacadeBox p={[0, 0, 0]} w={40} d={14} h={2 * 3.6} wall="brick" color="#B5653E" night={night} seed="sch" floorH={3.6} colW={2.6} />
			<B p={[0, 3.6 * 2 + 2, 0]} s={[12, 4, 14.2]} c="#B5653E" />
			<mesh position={[0, 3.6 * 2 + 4.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mc('#5A3A2A')}>
				<coneGeometry args={[9, 3.2, 4]} />
			</mesh>
			<Sign p={[0, 3.6 * 2 + 1.0, 7.15]} w={11} h={0.9} text={name} opts={{fg: '#FFFFFF', bg: '#2E3A55', face: 'serif', weight: 900}} />
			<group position={[0, 3.6 * 2 + 2.8, 7.15]}>
				<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={1} h={0.1} c="#F2F2F2" seg={28} />
				<group rotation={[0, 0, -((sec / 3600 + 8 / 12) * Math.PI * 2)]}>
					<B p={[0, 0.3, 0.07]} s={[0.08, 0.6, 0.02]} c="#1A1A1A" shadow={false} />
				</group>
				<group rotation={[0, 0, -((sec / 60 + 12) / 60) * Math.PI * 2]}>
					<B p={[0, 0.42, 0.08]} s={[0.05, 0.84, 0.02]} c="#1A1A1A" shadow={false} />
				</group>
			</group>
			<Flag p={[-16, 0, 11]} frame={frame} color="#C62828" pole={9} />
			{/* yard fence and bus */}
			{Array.from({length: 30}, (_, k) => (
				<B key={k} p={[-20 + k * 1.4, 0.6, 16]} s={[0.06, 1.2, 0.06]} c="#9BA0A6" />
			))}
			<B p={[0.3, 1.1, 16]} s={[42, 0.05, 0.05]} c="#9BA0A6" />
			<Van p={[10, 0, 20]} r={0} kind="bus" frame={frame} night={night} label="SCHOOL BUS" />
			<group position={[-10, 0, 10]}>
				{[0, 1, 2].map((k) => {
					const ph = (frame / FPS / 1.4 + k * 0.33) % 1;
					return <Character key={k} position={[k * 1.4, 0.35 * Math.abs(Math.sin(ph * Math.PI * 2)), Math.sin(k) * 1.2]} facing={k * 1.2} scale={0.7} pose={k === 1 ? POSES.cheer : POSES.stand} top={['#E05A47', '#3E7CB1', '#F2C14E'][k]} hair={(['bob', 'buzz', 'ponytail'] as const)[k]} expression="happy" />;
				})}
			</group>
		</group>
	);
};
/** Church (37, civic): stone nave, a steeple with a bell that swings when `ring` is on, and a round coloured window. */
export const Church: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; ring?: boolean}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, ring = false}) => {
	const swing = ring ? Math.sin(frame * 0.12) * 0.5 : 0;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 4.5, -4]} s={[12, 9, 22]} c="#C9C2B0" />
			<mesh position={[0, 9 + 2.6, -4]} rotation={[0, 0, 0]} castShadow material={mc('#5A4A44')} scale={[1, 1, 22 / 12]}>
				<cylinderGeometry args={[0.01, 6.6 * 1.0, 5.2, 4, 1, false, Math.PI / 4]} />
			</mesh>
			{/* steeple */}
			<B p={[0, 8, 7.5]} s={[5, 16, 5]} c="#D4CDB8" />
			<group position={[0, 16.5, 7.5]}>
				{[-1, 1].map((s) => (
					<B key={`x${s}`} p={[s * 2.3, 1.5, 0]} s={[0.4, 3, 5]} c="#D4CDB8" />
				))}
				{[-1, 1].map((s) => (
					<B key={`z${s}`} p={[0, 1.5, s * 2.3]} s={[5, 3, 0.4]} c="#D4CDB8" />
				))}
				<B p={[0, 0.1, 0]} s={[4.2, 0.2, 4.2]} c="#BFB8A8" />
				<group position={[0, 2.6, 0]} rotation={[swing, 0, 0]}>
					<mesh position={[0, -0.9, 0]} castShadow material={mc('#B88A3A', 0.35)}>
						<cylinderGeometry args={[0.35, 0.9, 1.4, 18, 1, true]} />
					</mesh>
				</group>
				<mesh position={[0, 3 + 4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mc('#5A4A44')}>
					<coneGeometry args={[3.6, 8, 4]} />
				</mesh>
				<B p={[0, 11.6, 0]} s={[0.15, 1.6, 0.15]} c="#E0B43A" />
			</group>
			{/* round window and doors */}
			<group position={[0, 7, 10.02]}>
				<Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={1.2} h={0.05} m={lit('#6A4AC4', night ? 0.9 : 0.25)} seg={24} />
				{Array.from({length: 8}, (_, k) => (
					<B key={k} p={[0, 0, 0.04]} s={[0.06, 2.3, 0.02]} r={[0, 0, (k * Math.PI) / 8]} c="#2A2A2A" shadow={false} />
				))}
			</group>
			<B p={[0, 1.8, 10.05]} s={[2.4, 3.6, 0.1]} c="#5A3A22" />
			{[-4, 4].map((x) => (
				<B key={x} p={[x, 4.5, 7.05]} s={[1.0, 3.6, 0.1]} m={lit(x < 0 ? '#C4504A' : '#4A7CC4', night ? 0.7 : 0.2)} />
			))}
			<Bush p={[-3, 0, 11]} s={1.2} />
			<Bush p={[3, 0, 11]} s={1.2} green={1} />
		</group>
	);
};

/* ── car and food ── */
/** Parking garage (37): open concrete decks with cars on each level, a ramp and a sign that says how full it is. */
export const ParkingGarage: React.FC<{p?: Vec3; r?: number; levels?: number; night?: boolean; frame?: number; seed?: string}> = ({p = [0, 0, 0], r = 0, levels = 4, night = false, frame = 0, seed = 'pg'}) => {
	const W = 36;
	const Dd = 24;
	const LH = 3.0;
	return (
		<group position={p} rotation={[0, r, 0]}>
			{Array.from({length: levels + 1}, (_, l) => (
				<group key={l} position={[0, l * LH, 0]}>
					<B p={[0, 0.2, 0]} s={[W, 0.4, Dd]} c="#A8A39A" />
					{l > 0 ? <B p={[0, 0.85, Dd / 2 - 0.1]} s={[W, 0.9, 0.2]} c="#BDB8AE" /> : null}
					{l < levels
						? Array.from({length: 6}, (_, k) => <B key={k} p={[-W / 2 + 1 + k * ((W - 2) / 5), LH / 2 + 0.2, Dd / 2 - 1]} s={[0.6, LH, 0.6]} c="#9A958C" />)
						: null}
					{l < levels
						? Array.from({length: 9}, (_, k) =>
								rnd(seed, l * 20 + k) < 0.7 ? <Car key={k} p={[-W / 2 + 3 + k * 3.6, 0.4, Dd / 2 - 4.5]} r={[0, Math.PI / 2, 0]} c={['#C0392B', '#2E5A8A', '#F2F2F2', '#2A2A2A', '#7A8088', '#E0A93B'][(l * 9 + k) % 6]!} /> : null,
							)
						: null}
					{night && l < levels ? <B p={[0, LH - 0.05, 0]} s={[W - 2, 0.05, 0.3]} m={lit('#F4F8FF', 0.8)} shadow={false} /> : null}
				</group>
			))}
			{/* the ramp up the side */}
			<mesh position={[W / 2 + 3, LH / 2, 0]} rotation={[Math.atan2(LH, Dd), 0, 0]} castShadow receiveShadow material={mc('#A8A39A')}>
				<boxGeometry args={[6, 0.4, Math.hypot(Dd, LH)]} />
			</mesh>
			<group position={[W / 2 - 2, 2, Dd / 2 + 0.3]}>
				<B p={[0, 0, 0]} s={[3.6, 1.4, 0.2]} c="#1E3A6E" />
				<Sign p={[0, 0.25, 0.11]} w={3.2} h={0.5} text="PARKING" opts={{fg: '#FFFFFF', bg: '#1E3A6E', face: 'sans', weight: 900}} lit={night} />
				<Sign p={[0, -0.35, 0.11]} w={2.6} h={0.45} text={`${120 + Math.floor(frame / 150) * 7} PER HOUR`} opts={{fg: '#FFD34A', bg: '#101418', face: 'mono', weight: 800}} lit />
			</group>
			<group position={[W / 2 + 3, 0, Dd / 2 + 1]}>
				<B p={[-2.2, 0.6, 0]} s={[0.5, 1.2, 0.5]} c="#E0A93B" />
				<group position={[-2, 1.1, 0]} rotation={[0, 0, Math.PI / 2 * smooth(((frame % 180) - 60) / 20) * (1 - smooth(((frame % 180) - 130) / 20))]}>
					<B p={[2, 0, 0]} s={[4, 0.12, 0.12]} c="#F2F2F2" />
				</group>
			</group>
		</group>
	);
};
/**
 * Fast food with a drive-through (37). The queue of cars creeps forward one car length every few seconds, each car
 * easing in and out, and the speaker box glows while someone orders.
 */
export const DriveThru: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; name?: string; cars?: number}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, name = 'BROKE BURGER', cars = 4}) => {
	const cyc = 150;
	const step = Math.floor(frame / cyc);
	const mv = smooth(((frame % cyc) - 90) / 40);
	const lane = (s: number): {x: number; z: number; yaw: number} => {
		// lane path: along +Z down the right side, round the back corner, then -X along the back towards the window
		if (s < 14) return {x: 12, z: 10 - s, yaw: Math.PI / 2};
		const u = s - 14;
		return {x: 12 - u, z: -4, yaw: Math.PI};
	};
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 2.4, -2]} s={[16, 4.8, 10]} c="#F2C14E" />
			<B p={[0, 5.1, -2]} s={[16.6, 0.6, 10.6]} c="#C0533A" />
			<B p={[0, 1.6, 3.05]} s={[10, 2.8, 0.1]} m={shopGlass} shadow={false} />
			<Sign p={[0, 6.4, 3.2]} w={10} h={1.6} text={name} opts={{fg: '#FFFFFF', bg: '#C0533A', face: 'sans', weight: 900}} lit={night} />
			{/* the tall sign by the road */}
			<group position={[-12, 0, 8]}>
				<Cyl p={[0, 5, 0]} rt={0.3} h={10} c="#9BA0A6" />
				<B p={[0, 10.5, 0]} s={[5, 2.4, 0.6]} c="#C0533A" />
				<Sign p={[0, 10.5, 0.31]} w={4.6} h={1.8} text="OPEN LATE" opts={{fg: '#FFD34A', bg: '#C0533A', face: 'sans', weight: 900}} lit={night} />
			</group>
			{/* drive-through window, menu board and speaker on the right side */}
			<B p={[8.05, 1.8, -4]} s={[0.1, 1.4, 1.8]} m={shopGlass} shadow={false} />
			<Sign p={[8.1, 3.0, -4]} r={[0, Math.PI / 2, 0]} w={2.6} h={0.4} text="DRIVE THRU" opts={{fg: '#FFFFFF', bg: '#C0533A', face: 'sans', weight: 900}} />
			<group position={[14.4, 0, 2]} rotation={[0, -Math.PI / 2, 0]}>
				<B p={[0, 1.6, 0]} s={[2.6, 1.8, 0.2]} c="#1A1A1A" />
				<Sign p={[0, 1.6, 0.11]} w={2.4} h={1.6} text="MEAL 9.99  FRIES 2.49  REGRET FREE" opts={{fg: '#FFD34A', bg: '#1A1A1A', face: 'sans', weight: 800}} lit />
				<B p={[1.6, 1.0, 0]} s={[0.4, 0.6, 0.3]} m={lit('#7CFF8A', 0.2 + 0.6 * (1 - mv))} />
			</group>
			<B p={[12, 0.01, 3]} s={[4, 0.02, 14]} c="#55595F" shadow={false} />
			<B p={[6, 0.01, -4]} s={[16, 0.02, 4]} c="#55595F" shadow={false} />
			{/* the queue: car i sits at slot (i - mv); the front car moves off and a new one joins at the back */}
			{Array.from({length: cars + 1}, (_, i) => {
				const slot = i - mv;
				if (slot < -1 || slot > cars) return null;
				const s = 18 - slot * 5.4;
				const {x, z, yaw} = lane(Math.max(0, s));
				const sink = slot < 0 ? -2.2 * smooth(-slot) : slot > cars - 1 ? -2.2 * smooth(slot - cars + 1) : 0;
				const colour = ['#C0392B', '#2E5A8A', '#F2F2F2', '#5B8C5A', '#7A8088', '#E0A93B'][(step + i) % 6]!;
				return <Car key={(step + i) % (cars + 1)} p={[x, sink, z]} r={[0, yaw, 0]} c={colour} />;
			})}
			{[-6, 6].map((x) => (
				<StreetLight key={x} p={[x, 0, 6]} on={night ? 1 : 0} />
			))}
		</group>
	);
};
/** Gas station (37): a canopy on posts with lights under it, four pumps, a small shop and a price board that creeps up. */
export const GasStation: React.FC<{p?: Vec3; r?: number; night?: boolean; frame?: number; name?: string; filling?: boolean}> = ({p = [0, 0, 0], r = 0, night = false, frame = 0, name = 'FILL-ER-UP-ISH', filling = true}) => {
	const price = (5.49 + Math.floor(frame / 120) * 0.1).toFixed(2);
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 5.2, 4]} s={[18, 0.8, 10]} c="#F2F2F2" />
			<B p={[0, 5.2, 9.05]} s={[18, 0.8, 0.1]} c="#2E8B57" />
			<Sign p={[0, 5.2, 9.12]} w={8} h={0.6} text={name} opts={{fg: '#FFFFFF', bg: '#2E8B57', face: 'sans', weight: 900}} lit={night} />
			{night
				? [-5, 0, 5].map((x) => <B key={x} p={[x, 4.78, 4]} s={[2.4, 0.04, 1.2]} m={lit('#F4F8FF', 1)} shadow={false} />)
				: null}
			{[-6, 6].map((x) =>
				[1.5, 6.5].map((z) => <B key={`${x}${z}`} p={[x, 2.4, z]} s={[0.4, 4.8, 0.4]} c="#C9CDD2" />),
			)}
			{[-3, 3].map((x) => (
				<group key={x} position={[x, 0, 4]}>
					<B p={[0, 0.15, 0]} s={[1.2, 0.3, 4.4]} c="#BFB8A8" />
					{[-1, 1].map((s) => (
						<group key={s} position={[0, 0, s * 1.2]}>
							<B p={[0, 1.1, 0]} s={[0.7, 1.6, 0.5]} c="#E8E6E0" />
							<B p={[0, 1.5, 0.26]} s={[0.4, 0.3, 0.01]} m={lit('#7CFF8A', 0.4)} />
							<B p={[0.38, 1.2, 0]} s={[0.06, 0.5, 0.06]} c="#2E8B57" />
						</group>
					))}
				</group>
			))}
			{filling ? (
				<group>
					<Car p={[-4.6, 0, 4]} r={[0, Math.PI / 2, 0]} c="#2E5A8A" />
					<Character position={[-3.8, 0, 2.6]} facing={-Math.PI / 2} pose={{...POSES.stand, rArm: {fwd: 0.9, out: 0.2, bend: 0.3, twist: 0}}} top="#3E7CB1" legs="#2E3A55" hair="cap" expression={frame % 240 > 120 ? 'shocked' : 'neutral'} blink={frame % 90 < 3} />
				</group>
			) : null}
			{/* shop and price board */}
			<group position={[0, 0, -6]}>
				<B p={[0, 2, 0]} s={[12, 4, 6]} c="#E8E6E0" />
				<B p={[0, 1.6, 3.05]} s={[8, 2.6, 0.1]} m={shopGlass} shadow={false} />
				<Sign p={[0, 3.6, 3.1]} w={5} h={0.5} text="SNACKS & REGRETS" opts={{fg: '#2E8B57', face: 'sans', weight: 900}} />
			</group>
			<group position={[11, 0, 9]}>
				<Cyl p={[0, 3, 0]} rt={0.2} h={6} c="#9BA0A6" />
				<B p={[0, 6.6, 0]} s={[3, 2.6, 0.4]} c="#2E8B57" />
				<Sign p={[0, 7.4, 0.21]} w={2.6} h={0.6} text="REGULAR" opts={{fg: '#FFFFFF', bg: '#2E8B57', face: 'sans', weight: 900}} />
				<Sign p={[0, 6.4, 0.21]} w={2.6} h={1.0} text={price} opts={{fg: '#FFD34A', bg: '#101418', face: 'mono', weight: 900}} lit />
			</group>
			{[-8, 8].map((x) => (
				<Bollard key={x} p={[x, 0, 9.4]} c="#E0A93B" />
			))}
		</group>
	);
};

/* ── registry ── */
export type ExteriorKind = 'glassBlue' | 'glassGreen' | 'landmark' | 'office' | 'walkups' | 'hospital' | 'police' | 'fire' | 'school' | 'church' | 'garage' | 'drivethru' | 'gas';
/** One line per building: <Exterior kind="fire" p={[0, 0, -20]} frame={frame} night />. */
export const Exterior: React.FC<{kind: ExteriorKind; p?: Vec3; r?: number; frame?: number; night?: boolean}> = ({kind, ...rest}) => {
	switch (kind) {
		case 'glassBlue':
			return <GlassTower {...rest} tint="blue" />;
		case 'glassGreen':
			return <GlassTower {...rest} tint="green" seed="gtg" />;
		case 'landmark':
			return <LandmarkTower {...rest} />;
		case 'office':
			return <OfficeBlock {...rest} />;
		case 'walkups':
			return <WalkUps {...rest} />;
		case 'hospital':
			return <HospitalBuilding {...rest} />;
		case 'police':
			return <PoliceStation {...rest} />;
		case 'fire':
			return <FireStation {...rest} />;
		case 'school':
			return <School {...rest} />;
		case 'church':
			return <Church {...rest} />;
		case 'garage':
			return <ParkingGarage {...rest} />;
		case 'drivethru':
			return <DriveThru {...rest} />;
		case 'gas':
			return <GasStation {...rest} />;
	}
};
/** A good camera for each exterior, from street height, looking at its front (+Z). Positions are relative to the building. */
export const EXTERIOR_CAMS: Record<ExteriorKind, {p: Vec3; t: Vec3; fov: number}> = {
	glassBlue: {p: [16, 2, 46], t: [0, 40, 0], fov: 55},
	glassGreen: {p: [16, 2, 46], t: [0, 40, 0], fov: 55},
	landmark: {p: [30, 4, 120], t: [0, 110, 0], fov: 50},
	office: {p: [10, 2, 34], t: [0, 14, 0], fov: 50},
	walkups: {p: [6, 1.8, 26], t: [0, 6, 0], fov: 50},
	hospital: {p: [26, 2, 48], t: [8, 12, 0], fov: 50},
	police: {p: [8, 1.8, 30], t: [0, 5, 4], fov: 50},
	fire: {p: [6, 1.8, 30], t: [0, 4, 6], fov: 50},
	school: {p: [12, 2, 42], t: [0, 6, 4], fov: 50},
	church: {p: [10, 1.8, 36], t: [0, 12, 4], fov: 50},
	garage: {p: [30, 3, 40], t: [4, 6, 4], fov: 50},
	drivethru: {p: [24, 3, 26], t: [6, 2, 0], fov: 50},
	gas: {p: [14, 2, 28], t: [0, 3, 2], fov: 50},
};
