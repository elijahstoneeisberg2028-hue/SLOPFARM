/**
 * LOOK OVERHAUL step 6: city areas, speed and steadiness, presets (docs/LOOK_OVERHAUL.md section 6E-6F, items 54-65).
 * Each area is a ready set at human scale (1 unit = 1 m) built from Streets3D pieces plus its own landmarks, and every
 * area has a one-line preset: <CityBlock area="oldtown" time="night" frame={frame} cam={cam.p} />.
 *
 * 6E areas:  Downtown (towers, plaza and fountain, a bank, the stock exchange), OldTown (brick walk-ups, fire escapes,
 *            a narrow street, wires overhead, corner shops), SuburbPlus (fences, driveways with cars, sprinklers, a
 *            basketball hoop, a garden gnome), Park (paths, duck pond, playground, picnic tables, hot dog stand, joggers),
 *            Waterfront (pier, boats, lighthouse, seawall, next to the beach), IndustrialPlus (moving train, gantry crane,
 *            container stacks, junkyard), HighwayPlus (overpass, exit signs, toll booth), Landmarks (airport with planes,
 *            city hall with steps, a giant mall, a TV station; the stadium is already in Venues3D).
 * 6F speed:  Instanced (one draw call for any number of boxes, cylinders or spheres), InstancedTrees, InstancedCars,
 *            nearCam / AutoLod (full detail close, boxes far: StreetBuilding's `far`), and every thin line drawn thick
 *            enough not to shimmer (wires 3 cm tubes, railings 5 cm, lane lines 15 cm).
 * Presets:   CityBlock, AREA_CAMS (a good opening camera for each area), areaGrade.
 *
 * All opt-in; nothing here changes an existing episode.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, mc, shade, Car} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, POSES, type Pose} from './Characters3D';
import {Suburb, Beach, Industrial} from './CityLife';
import {Fountain, Flag} from './PhysicsPlus';
import {gait} from './Moves3D';
import {
	BuildingRow,
	CitySky,
	cityGrade,
	Clouds,
	FACADE_COLORS,
	Hydrant,
	LightPool,
	ParkedCars,
	PlanterTree,
	PolesAndWires,
	Road,
	Sidewalk,
	SidewalkLife,
	StreetBench,
	StreetBuilding,
	StreetLight,
	StreetTraffic,
	SunDisc,
	Van,
	type CityTime,
} from './Streets3D';
import type {GradeName} from './Look3D';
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
const Ball: React.FC<{p: Vec3; r: number; c?: string; s?: Vec3}> = ({p, r, c = '#888', s}) => (
	<mesh position={p} scale={s} castShadow receiveShadow material={mc(c)}>
		<sphereGeometry args={[r, 14, 10]} />
	</mesh>
);
const Ground: React.FC<{c: string; size?: number; y?: number; p?: Vec3}> = ({c, size = 400, y = -0.01, p = [0, 0, 0]}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[p[0], y, p[2]]} receiveShadow material={mc(c, 0.95)}>
		<planeGeometry args={[size, size]} />
	</mesh>
);

/* ═════════════════ 6F speed and steadiness ═════════════════ */
export type Inst = {p: Vec3; s?: Vec3; r?: Vec3; c?: string};
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const sphGeo = new THREE.SphereGeometry(0.5, 12, 8);
const coneGeo = new THREE.ConeGeometry(0.5, 1, 10);
const instMat = new THREE.MeshStandardMaterial({roughness: 0.8});
/**
 * Any number of boxes, cylinders, spheres or cones in one draw call (6F 63). Unit-sized shapes scaled by `s`.
 * Colours per copy. Matrices are rebuilt only when the list changes (pass a memoised list for static sets).
 */
export const Instanced: React.FC<{items: Inst[]; shape?: 'box' | 'cyl' | 'sphere' | 'cone'; color?: string; shadow?: boolean}> = ({items, shape = 'box', color = '#FFFFFF', shadow = true}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	const geo = shape === 'box' ? boxGeo : shape === 'cyl' ? cylGeo : shape === 'sphere' ? sphGeo : coneGeo;
	useLayoutEffect(() => {
		const m = ref.current;
		if (!m) return;
		const o = new THREE.Object3D();
		const col = new THREE.Color();
		items.forEach((it, i) => {
			o.position.set(it.p[0], it.p[1], it.p[2]);
			o.rotation.set(it.r?.[0] ?? 0, it.r?.[1] ?? 0, it.r?.[2] ?? 0);
			o.scale.set(it.s?.[0] ?? 1, it.s?.[1] ?? 1, it.s?.[2] ?? 1);
			o.updateMatrix();
			m.setMatrixAt(i, o.matrix);
			m.setColorAt(i, col.set(it.c ?? color));
		});
		m.count = items.length;
		m.instanceMatrix.needsUpdate = true;
		if (m.instanceColor) m.instanceColor.needsUpdate = true;
		m.computeBoundingSphere();
	}, [items, color]);
	return <instancedMesh ref={ref} args={[geo, instMat, Math.max(1, items.length)]} castShadow={shadow} receiveShadow frustumCulled={false} key={items.length} />;
};
/** Many trees in 3 draw calls (trunks, crowns, second crowns). Seeded sizes and two greens. */
export const InstancedTrees: React.FC<{spots: Vec3[]; seed?: string; scale?: number; shadow?: boolean}> = ({spots, seed = 'it', scale = 1, shadow = true}) => {
	const {trunks, crowns, tops} = useMemo(() => {
		const tr: Inst[] = [];
		const cr: Inst[] = [];
		const tp: Inst[] = [];
		spots.forEach((p, i) => {
			const k = scale * (0.8 + rnd(seed, i) * 0.5);
			tr.push({p: [p[0], p[1] + 1.2 * k, p[2]], s: [0.22 * k, 2.4 * k, 0.22 * k], c: '#6B4A32'});
			cr.push({p: [p[0], p[1] + 3.0 * k, p[2]], s: [2.2 * k, 2.0 * k, 2.2 * k], c: rnd(seed, i + 9) < 0.5 ? '#4E8A3E' : '#6BAA4F'});
			tp.push({p: [p[0] + 0.4 * k, p[1] + 3.6 * k, p[2] - 0.2 * k], s: [1.3 * k, 1.2 * k, 1.3 * k], c: rnd(seed, i + 19) < 0.5 ? '#5C9A47' : '#78B65A'});
		});
		return {trunks: tr, crowns: cr, tops: tp};
	}, [spots, seed, scale]);
	return (
		<>
			<Instanced items={trunks} shape="cyl" shadow={shadow} />
			<Instanced items={crowns} shape="sphere" shadow={shadow} />
			<Instanced items={tops} shape="sphere" shadow={shadow} />
		</>
	);
};
/** Far-away cars as simple coloured boxes in 2 draw calls (6F 63), e.g. a car park or far traffic. Front = +X. */
export const InstancedCars: React.FC<{spots: Array<{p: Vec3; yaw?: number}>; seed?: string}> = ({spots, seed = 'ic'}) => {
	const {bodies, cabs} = useMemo(() => {
		const colors = ['#C0392B', '#3E7CB1', '#F2EEE6', '#2E3440', '#5B8C5A', '#D9B23A', '#8E5BA8', '#9EA3A8'];
		const b: Inst[] = [];
		const c: Inst[] = [];
		spots.forEach(({p, yaw = 0}, i) => {
			const col = colors[Math.floor(rnd(seed, i) * colors.length) % colors.length]!;
			b.push({p: [p[0], p[1] + 0.55, p[2]], s: [3.6, 0.7, 1.7], r: [0, yaw, 0], c: col});
			c.push({p: [p[0] - Math.cos(yaw) * 0.2, p[1] + 1.1, p[2] + Math.sin(yaw) * 0.2], s: [2.0, 0.5, 1.5], r: [0, yaw, 0], c: shade(col, 0.6)});
		});
		return {bodies: b, cabs: c};
	}, [spots, seed]);
	return (
		<>
			<Instanced items={bodies} />
			<Instanced items={cabs} shadow={false} />
		</>
	);
};
/** True when `p` is within `dist` of the camera (use to choose full detail or a cheap stand-in, 6F 62). */
export const nearCam = (p: Vec3, cam: Vec3 | undefined, dist = 45) => !cam || Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]) < dist;
/** Full detail when the camera is close, the cheap version otherwise. With no camera it always draws full detail. */
export const AutoLod: React.FC<{p: Vec3; cam?: Vec3; dist?: number; near: React.ReactNode; far: React.ReactNode}> = ({p, cam, dist = 45, near, far}) => <>{nearCam(p, cam, dist) ? near : far}</>;

/* ═════════════════ shared landmarks ═════════════════ */
/**
 * A columned hall (bank, stock exchange, city hall): wide steps, a row of columns, a pediment with a name, big doors.
 * Front = +Z, origin at the bottom of the steps' middle.
 */
export const ColumnHall: React.FC<{p?: Vec3; r?: number; w?: number; d?: number; h?: number; name?: string; color?: string; columns?: number; steps?: number; dome?: boolean; flag?: boolean; frame?: number; night?: boolean}> = ({p = [0, 0, 0], r = 0, w = 22, d = 18, h = 12, name = 'CITY HALL', color = '#E8E2D4', columns = 8, steps = 8, dome = false, flag = true, frame = 0, night = false}) => {
	const stepH = 0.2;
	const stepD = 0.45;
	const top = steps * stepH;
	const back = -steps * stepD;
	return (
		<group position={p} rotation={[0, r, 0]}>
			{Array.from({length: steps}, (_, k) => (
				<B key={k} p={[0, stepH * (k + 0.5), -k * stepD - (d + steps * stepD - k * stepD) / 2]} s={[w + 2 - k * 0.1, stepH, d + steps * stepD - k * stepD]} c={shade(color, 0.92 - (k % 2) * 0.03)} />
			))}
			<B p={[0, top + h / 2, back - d / 2 - 1]} s={[w - 1, h, d - 2]} c={shade(color, 0.95)} />
			{/* big doors */}
			<B p={[0, top + 2.4, back - 2.02]} s={[3.2, 4.8, 0.1]} c="#5A4030" />
			<B p={[0, top + 2.4, back - 1.96]} s={[0.05, 4.8, 0.05]} c="#2A1E14" />
			{night ? <LightPool p={[0, top, back + 0.5]} size={[8, 5]} strength={0.8} /> : null}
			{/* columns */}
			{Array.from({length: columns}, (_, k) => {
				const x = -w / 2 + 1 + (k * (w - 2)) / (columns - 1);
				return (
					<group key={k} position={[x, top, back - 0.6]}>
						<B p={[0, 0.2, 0]} s={[1.2, 0.4, 1.2]} c={shade(color, 1.02)} />
						<Cyl p={[0, h / 2, 0]} rt={0.42} rb={0.5} h={h - 0.6} c={color} seg={16} />
						<B p={[0, h - 0.2, 0]} s={[1.2, 0.4, 1.2]} c={shade(color, 1.02)} />
					</group>
				);
			})}
			{/* entablature and pediment */}
			<B p={[0, top + h + 0.5, back - d / 2]} s={[w + 0.4, 1.0, d + 0.4]} c={shade(color, 1.03)} />
			<Sign p={[0, top + h + 0.5, back + 0.21]} w={Math.min(w - 2, 0.9 * name.length + 1)} h={0.75} text={name} opts={{fg: '#3A3A3A', face: 'serif', weight: 800}} />
			{/* pediment: a triangular prism, apex up */}
			<mesh position={[0, top + h + 1.0 + 0.8, back - 0.4]} rotation={[-Math.PI / 2, 0, 0]} scale={[(w / 2 + 0.2) / 0.866, 1, 1.6]} castShadow material={mc(shade(color, 1.04))}>
				<cylinderGeometry args={[1, 1, 1.2, 3]} />
			</mesh>
			{dome ? (
				<group position={[0, top + h + 1, back - d / 2]}>
					<Cyl p={[0, 1.5, 0]} rt={4} h={3} c={color} seg={24} />
					<mesh position={[0, 3, 0]} castShadow material={mc('#8FB0A0', 0.6)}>
						<sphereGeometry args={[4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
					</mesh>
					<Cyl p={[0, 7.6, 0]} rt={0.1} h={1.6} c="#C9B36A" />
				</group>
			) : null}
			{flag ? <Flag p={[w / 2 - 1, top + h + 1, back - 1]} frame={frame} color="#3E7CB1" pole={4} /> : null}
		</group>
	);
};
/** A stock exchange (6E 54): columned hall with a wide news ticker of made-up symbols running across the front. */
export const StockExchange: React.FC<{p?: Vec3; r?: number; frame?: number; night?: boolean}> = ({p = [0, 0, 0], r = 0, frame = 0, night = false}) => {
	const tick = 'GOAT ▲2.1   HAY ▼0.4   NOPE ▲9.9   DEBT ▲3.3   BROKE ▼1.2   CASH-ISH ▲0.7   ';
	const scroll = ((frame * 0.08) % 24) - 12;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<ColumnHall name="STOCK EXCHANGE" w={26} h={13} columns={8} frame={frame} night={night} color="#ECE6D8" />
			<group position={[0, 1.6 + 13 - 1.0, -8 * 0.45 + 0.1]}>
				<B p={[0, 0, -0.05]} s={[18, 1.1, 0.1]} c="#101418" />
				{[-1, 0, 1].map((k) => (
					<Sign key={k} p={[scroll + k * 24, 0, 0.01]} w={24} h={0.8} text={tick} opts={{fg: '#7CFF8A', bg: '#101418', face: 'mono', weight: 700}} lit />
				))}
			</group>
		</group>
	);
};

/* ═════════════════ 6E areas ═════════════════ */
type AreaProps = {frame: number; time?: CityTime; cam?: Vec3};

/** Downtown (6E 54): glass towers, a plaza with a fountain and benches, a bank, the stock exchange, busy traffic. */
export const Downtown: React.FC<AreaProps> = ({frame, time = 'midday', cam}) => {
	const night = time === 'night';
	const towers = useMemo(
		() =>
			Array.from({length: 10}, (_, i) => ({
				p: [-60 + (i % 5) * 30 + rnd('dt', i) * 6, 0, -40 - Math.floor(i / 5) * 32] as Vec3,
				floors: 12 + Math.floor(rnd('dt', i + 20) * 16),
				glass: ['#4F86A8', '#5E9C8E', '#6B7F99', '#3E6E8E'][i % 4]!,
				wall: (i % 3 === 0 ? 'concrete' : 'glass') as 'concrete' | 'glass',
			})),
		[],
	);
	return (
		<group>
			<Ground c="#B9B4AA" />
			<Road len={140} width={14} lanes={4} seed="dt" />
			<Sidewalk p={[0, 0, -9.5]} len={140} w={5} seed="dtN" kerbSide={1} />
			<Sidewalk p={[0, 0, 9.5]} len={140} w={5} seed="dtS" kerbSide={-1} />
			<StreetTraffic frame={frame} len={140} z={1.8} dir={1} n={7} stopAt={1e6} seed="dtE" night={night} />
			<StreetTraffic frame={frame} len={140} z={1.8} dir={-1} n={7} stopAt={1e6} seed="dtW" night={night} />
			<StockExchange p={[-26, 0.15, -12]} frame={frame} night={night} />
			<ColumnHall p={[24, 0.15, -12]} name="BANK OF NOPE" w={20} h={10} columns={6} frame={frame} night={night} color="#E2DCCF" flag={false} />
			{towers.map((t, i) => (
				<StreetBuilding key={i} p={t.p} w={18} d={18} floors={t.floors} wall={t.wall} glass={t.glass} color={FACADE_COLORS.grey} shop={false} night={night} frame={frame} seed={`dtT${i}`} roof={{helipad: i === 2}} far={!nearCam(t.p, cam, 70)} />
			))}
			{/* plaza with fountain (south side) */}
			<group position={[0, 0.15, 20]}>
				<B p={[0, 0.005, 0]} s={[30, 0.01, 18]} c="#D9D2C4" shadow={false} />
				{Array.from({length: 6}, (_, k) => (
					<B key={k} p={[-12.5 + k * 5, 0.012, 0]} s={[0.12, 0.004, 18]} c="#C2BAAA" shadow={false} />
				))}
				<Fountain p={[0, 0, 0]} frame={frame} radius={3.2} jet={4} />
				{[-8, 8].map((x) => (
					<StreetBench key={x} p={[x, 0, -3]} r={0} />
				))}
				{[-12, 12].map((x) => (
					<PlanterTree key={x} p={[x, 0, 4]} shape={x > 0 ? 1 : 0} frame={frame} />
				))}
				<SidewalkLife p={[0, 0, 5]} len={28} lanes={[-1, 1]} n={10} frame={frame} seed="plaza" />
			</group>
			{[-50, -30, 30, 50].map((x) => (
				<StreetLight key={x} p={[x, 0.15, -7.2]} on={night ? 1 : 0} />
			))}
			<SidewalkLife p={[0, 0, -9.5]} len={80} lanes={[-1.2, 0.8]} n={16} frame={frame} seed="dtwalk" />
		</group>
	);
};

/** Old town (6E 55): brick walk-ups with fire escapes either side of a narrow two-lane street, wires overhead, corner shops. */
export const OldTown: React.FC<AreaProps> = ({frame, time = 'midday', cam}) => {
	const night = time === 'night';
	const farFrom = cam ? undefined : 30;
	return (
		<group>
			<Ground c="#A8A296" />
			<Road len={100} width={7} lanes={2} seed="ot" manholes={4} />
			<Sidewalk p={[0, 0, -5]} len={100} w={3} seed="otN" kerbSide={1} />
			<Sidewalk p={[0, 0, 5]} len={100} w={3} seed="otS" kerbSide={-1} />
			<BuildingRow p={[0, 0, -6.5]} len={100} night={night} frame={frame} seed="otA" minFloors={3} maxFloors={5} walls={['brick', 'brick', 'plaster', 'brick']} farFrom={farFrom} />
			<BuildingRow p={[0, 0, 6.5]} r={Math.PI} len={100} night={night} frame={frame} seed="otB" minFloors={3} maxFloors={5} walls={['brick', 'plaster', 'brick']} farFrom={farFrom} />
			{/* wires zig-zag across the street */}
			{[-30, -10, 10, 30].map((x, k) => (
				<group key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2 + (k % 2 ? 0.25 : -0.25), 0]}>
					<PolesAndWires p={[0, 1.5, 0]} len={14} gap={14} wires={2} sag={0.5} frame={frame} />
				</group>
			))}
			<PolesAndWires p={[0, 0.15, -4.2]} len={100} gap={20} frame={frame} />
			<ParkedCars p={[0, 0, 2.6]} len={80} seed="otP" vans={false} />
			<StreetTraffic frame={frame} len={110} z={-1.6} dir={-1} n={3} stopAt={1e6} seed="otT" night={night} vmax={7} />
			{[-40, -20, 0, 20, 40].map((x) => (
				<StreetLight key={x} p={[x, 0.15, -4.4]} on={night ? 1 : 0} real={night && Math.abs(x) < 5} />
			))}
			<Hydrant p={[-8, 0.15, 3.9]} />
			<SidewalkLife p={[0, 0, -5]} len={60} lanes={[-0.6, 0.6]} n={8} frame={frame} seed="otW" />
			<SidewalkLife p={[0, 0, 5]} len={60} lanes={[-0.6, 0.6]} n={6} frame={frame} seed="otE" />
		</group>
	);
};

/* ── suburb extras (6E 56) ── */
/** A lawn sprinkler sweeping back and forth with a soft arc of water drops. */
export const Sprinkler: React.FC<{p: Vec3; frame: number; reach?: number}> = ({p, frame, reach = 3}) => {
	const sweep = Math.sin(frame * 0.05) * 0.9;
	return (
		<group position={p}>
			<Cyl p={[0, 0.08, 0]} rt={0.08} h={0.16} c="#3A7A3A" />
			<group rotation={[0, sweep, 0]}>
				{Array.from({length: 14}, (_, k) => {
					const u = (k / 14 + frame * 0.02) % 1;
					const x = u * reach;
					const y = 0.2 + 4 * 0.9 * u * (1 - u);
					return (
						<mesh key={k} position={[0, y, x]}>
							<sphereGeometry args={[0.04, 6, 4]} />
							<meshStandardMaterial color="#CFEFFF" transparent opacity={0.75 * Math.sin(u * Math.PI)} depthWrite={false} />
						</mesh>
					);
				})}
			</group>
		</group>
	);
};
export const BasketballHoop: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<Cyl p={[0, 1.6, 0]} rt={0.06} h={3.2} c="#3A3F46" seg={8} />
		<B p={[0, 3.25, 0.35]} s={[1.2, 0.8, 0.05]} c="#F2F2F2" />
		<B p={[0, 3.12, 0.38]} s={[0.4, 0.3, 0.01]} c="#E05A47" shadow={false} />
		<mesh position={[0, 3.0, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
			<torusGeometry args={[0.23, 0.02, 6, 18]} />
			<meshStandardMaterial color="#E86A2A" />
		</mesh>
		<mesh position={[0, 2.82, 0.62]}>
			<cylinderGeometry args={[0.23, 0.15, 0.35, 10, 1, true]} />
			<meshStandardMaterial color="#F2F2F2" wireframe />
		</mesh>
	</group>
);
/** A garden gnome with a red hat (the suburb's mascot). */
export const GardenGnome: React.FC<{p: Vec3; r?: number; s?: number}> = ({p, r = 0, s = 1}) => (
	<group position={p} rotation={[0, r, 0]} scale={s}>
		<Cyl p={[0, 0.12, 0]} rt={0.1} rb={0.13} h={0.24} c="#3E7CB1" />
		<Ball p={[0, 0.3, 0]} r={0.08} c="#F1C9A5" />
		<Ball p={[0, 0.24, 0.05]} r={0.07} c="#F2F2F2" s={[1, 1.2, 0.8]} />
		<mesh position={[0, 0.44, 0]} castShadow material={mc('#C62828')}>
			<coneGeometry args={[0.09, 0.26, 10]} />
		</mesh>
	</group>
);
/** The suburb street (CityLife) plus driveways with cars, sprinklers, a basketball hoop and a garden gnome. */
export const SuburbPlus: React.FC<AreaProps> = ({frame, time = 'midday'}) => {
	const night = time === 'night';
	return (
		<group>
			<Suburb frame={frame} lights={night ? 0.9 : 0.2} />
			{[-1, 1].map((side) =>
				[-15, -9, -3, 3, 9, 15].map((x, i) => (
					<group key={`${side}${x}`} position={[x, 0, side * 9]} rotation={[0, side > 0 ? Math.PI : 0, 0]}>
						{(i + (side > 0 ? 1 : 0)) % 2 === 0 ? <Car p={[1.8, 0.04, 2.4]} r={[0, Math.PI / 2, 0]} c={['#C0392B', '#3E7CB1', '#F2EEE6', '#5B8C5A'][i % 4]} /> : null}
						{i % 3 === 1 ? <Sprinkler p={[-1.2, 0, 3]} frame={frame + i * 11} /> : null}
					</group>
				)),
			)}
			<BasketballHoop p={[-1.2, 0, -5.4]} r={0} />
			<GardenGnome p={[-4.4, 0, -5.8]} r={0.3} s={1.6} />
			<GardenGnome p={[8.6, 0, 6.2]} r={Math.PI - 0.4} s={1.4} />
			{[-24, -12, 0, 12, 24].map((x) => (
				<StreetLight key={x} p={[x, 0.12, -3.2]} on={night ? 1 : 0} />
			))}
		</group>
	);
};

/* ── park (6E 57) ── */
/** A duck that floats on a pond, bobbing and paddling around a small loop. */
const Duck: React.FC<{p: Vec3; frame: number; i: number}> = ({p, frame, i}) => {
	const a = frame * 0.012 + i * 1.7;
	const x = p[0] + Math.cos(a) * (1.2 + i * 0.5);
	const z = p[2] + Math.sin(a) * (0.8 + i * 0.3);
	return (
		<group position={[x, p[1] + Math.sin(frame * 0.12 + i) * 0.02, z]} rotation={[0, -a, 0]}>
			<Ball p={[0, 0.1, 0]} r={0.16} c={i % 2 ? '#F2EEE6' : '#8A6A3A'} s={[1, 0.7, 1.5]} />
			<Ball p={[0, 0.27, 0.18]} r={0.09} c={i % 2 ? '#F2EEE6' : '#2E6B3A'} />
			<B p={[0, 0.25, 0.3]} s={[0.06, 0.03, 0.1]} c="#E8A030" />
		</group>
	);
};
/** A playground swing set with one swing moving, a slide and a seesaw. Front = +Z. */
export const Playground: React.FC<{p: Vec3; frame: number}> = ({p, frame}) => {
	const sw = Math.sin(frame * 0.12) * 0.6;
	const see = Math.sin(frame * 0.06) * 0.22;
	return (
		<group position={p}>
			<B p={[0, 0.01, 0]} s={[12, 0.02, 9]} c="#D6B98A" shadow={false} />
			{[-1.6, 1.6].map((x) => (
				<group key={x}>
					<B p={[x, 1.25, -0.6]} s={[0.08, 2.6, 0.08]} r={[0.25, 0, 0]} c="#C0533A" />
					<B p={[x, 1.25, 0.6]} s={[0.08, 2.6, 0.08]} r={[-0.25, 0, 0]} c="#C0533A" />
				</group>
			))}
			<B p={[0, 2.5, 0]} s={[3.4, 0.1, 0.1]} c="#C0533A" />
			{[-0.7, 0.7].map((x, k) => (
				<group key={x} position={[x, 2.5, 0]} rotation={[k ? sw : sw * 0.2, 0, 0]}>
					<B p={[-0.2, -0.9, 0]} s={[0.02, 1.8, 0.02]} c="#555" shadow={false} />
					<B p={[0.2, -0.9, 0]} s={[0.02, 1.8, 0.02]} c="#555" shadow={false} />
					<B p={[0, -1.8, 0]} s={[0.5, 0.05, 0.2]} c="#2E2E2E" />
				</group>
			))}
			<group position={[4, 0, -1]}>
				<B p={[0.8, 0.9, 0]} s={[0.6, 1.8, 0.6]} c="#3E7CB1" />
				<B p={[-0.4, 0.9, 0]} s={[2.6, 0.06, 0.7]} r={[0, 0, 0.6]} c="#F2C14E" />
				<B p={[1.4, 0.9, 0]} s={[0.4, 1.8, 0.1]} r={[0, 0, -0.25]} c="#9BA0A6" />
			</group>
			<group position={[-4, 0.4, 2]}>
				<B p={[0, -0.2, 0]} s={[0.3, 0.4, 0.3]} c="#9BA0A6" />
				<B p={[0, 0, 0]} s={[3.2, 0.08, 0.25]} r={[0, 0, see]} c="#E05A47" />
			</group>
		</group>
	);
};
export const PicnicTable: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.75, 0]} s={[1.8, 0.06, 0.8]} c="#8A6440" />
		{[-0.65, 0.65].map((z) => (
			<B key={z} p={[0, 0.45, z]} s={[1.8, 0.05, 0.28]} c="#8A6440" />
		))}
		{[-0.7, 0.7].map((x) => (
			<group key={x}>
				<B p={[x, 0.37, 0.2]} s={[0.06, 0.85, 0.06]} r={[0.5, 0, 0]} c="#6E4E30" />
				<B p={[x, 0.37, -0.2]} s={[0.06, 0.85, 0.06]} r={[-0.5, 0, 0]} c="#6E4E30" />
			</group>
		))}
	</group>
);
/** A hot dog stand with a striped umbrella and a vendor. */
export const HotDogStand: React.FC<{p: Vec3; r?: number; frame: number}> = ({p, r = 0, frame}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.55, 0]} s={[1.6, 0.9, 0.8]} c="#E8E6E0" />
		{[-0.6, 0.6].map((x) => (
			<mesh key={x} position={[x, 0.18, 0.42]} rotation={[0, Math.PI / 2, 0]}>
				<torusGeometry args={[0.16, 0.04, 6, 14]} />
				<meshStandardMaterial color="#222" />
			</mesh>
		))}
		<Sign p={[0, 0.6, 0.41]} w={1.4} h={0.3} text="HOT DOGS" opts={{fg: '#FFFFFF', bg: '#C0392B', face: 'sans', weight: 900}} />
		<Cyl p={[0, 1.6, 0]} rt={0.03} h={2.2} c="#999" />
		{Array.from({length: 8}, (_, k) => (
			<mesh key={k} position={[0, 2.7, 0]} rotation={[0, (k / 8) * Math.PI * 2, 0]} castShadow material={mc(k % 2 ? '#F2C14E' : '#C0392B')}>
				<coneGeometry args={[1.2, 0.5, 2, 1, true, 0, Math.PI / 4]} />
			</mesh>
		))}
		<Character position={[0, 0, -0.9]} facing={0} pose={{...POSES.stand, rArm: {fwd: 0.6 + Math.max(0, Math.sin(frame * 0.08)) * 0.4, out: 0.15, bend: 0.5, twist: 0}}} top="#F2EEE6" hair="cap" expression="happy" blink={frame % 70 < 3} />
	</group>
);
/** A jogger looping a path of points (6E 57), distance-driven so feet don't slide. */
const PathJogger: React.FC<{pts: Vec3[]; frame: number; i: number; speed?: number}> = ({pts, frame, i, speed = 2.6}) => {
	const segs = pts.map((a, k) => {
		const b = pts[(k + 1) % pts.length]!;
		return {a, b, len: Math.hypot(b[0] - a[0], b[2] - a[2])};
	});
	const total = segs.reduce((s, g) => s + g.len, 0);
	let s = ((((speed * frame) / FPS + i * (total / 3)) % total) + total) % total;
	let g = segs[0]!;
	for (const sg of segs) {
		if (s <= sg.len) {
			g = sg;
			break;
		}
		s -= sg.len;
	}
	const t = s / Math.max(0.001, g.len);
	const x = g.a[0] + (g.b[0] - g.a[0]) * t;
	const z = g.a[2] + (g.b[2] - g.a[2]) * t;
	const facing = Math.atan2(g.b[0] - g.a[0], g.b[2] - g.a[2]);
	const phase = ((speed * frame) / FPS / 3.2 + i * 0.37) % 1;
	return <Character position={[x, 0.02, z]} facing={facing} pose={gait(phase, 'run', 0.75)} top={['#E05A47', '#3E7CB1', '#5B8C5A'][i % 3]} legs="#22262E" hair={(['ponytail', 'buzz', 'beanie'] as const)[i % 3]} expression="neutral" blink={(frame + i * 13) % 85 < 3} />;
};
/** A park (6E 57): grass, winding paths, a duck pond, a playground, picnic tables, a hot dog stand, joggers, trees. */
export const Park: React.FC<AreaProps> = ({frame, time = 'midday'}) => {
	const loop: Vec3[] = [
		[-14, 0, 8],
		[-4, 0, 12],
		[10, 0, 10],
		[16, 0, 0],
		[10, 0, -10],
		[-6, 0, -12],
		[-16, 0, -4],
	];
	const treeSpots = useMemo(() => Array.from({length: 40}, (_, i) => [-40 + rnd('pk', i) * 80, 0, -40 + rnd('pk', i + 50) * 80] as Vec3).filter((p) => Math.hypot(p[0], p[2]) > 22), []);
	return (
		<group>
			<Ground c="#86B86F" />
			{/* paths (wide so they don't shimmer) */}
			{loop.map((a, k) => {
				const b = loop[(k + 1) % loop.length]!;
				const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
				return <B key={k} p={[(a[0] + b[0]) / 2, 0.005, (a[2] + b[2]) / 2]} s={[2.2, 0.01, len + 2.2]} r={[0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0]} c="#D8CDB4" shadow={false} />;
			})}
			{/* duck pond */}
			<group position={[0, 0, 0]}>
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1.4, 1, 1]}>
					<circleGeometry args={[5.4, 40]} />
					<meshStandardMaterial color="#C9C2A8" />
				</mesh>
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} scale={[1.4, 1, 1]}>
					<circleGeometry args={[5, 40]} />
					<meshStandardMaterial color="#4F93B8" roughness={0.15} metalness={0.1} />
				</mesh>
				{Array.from({length: 4}, (_, i) => (
					<Duck key={i} p={[0, 0.04, 0]} frame={frame} i={i} />
				))}
			</group>
			<Playground p={[-24, 0, 14]} frame={frame} />
			{[
				[18, 14, 0.3],
				[22, 10, -0.4],
				[-20, -14, 0.1],
			].map(([x, z, r], k) => (
				<PicnicTable key={k} p={[x!, 0, z!]} r={r!} />
			))}
			<HotDogStand p={[14, 0, 14]} r={-0.6} frame={frame} />
			{[0, 1, 2].map((i) => (
				<PathJogger key={i} pts={loop} frame={frame} i={i} />
			))}
			{[
				[-10, 13, 0.2],
				[6, 12.5, -0.1],
			].map(([x, z, r], k) => (
				<StreetBench key={k} p={[x!, 0, z!]} r={Math.PI + r!} />
			))}
			<InstancedTrees spots={treeSpots} seed="park" />
			{time === 'night' ? [-12, 0, 12].map((x) => <StreetLight key={x} p={[x, 0, 13.5]} r={Math.PI} on={1} />) : null}
		</group>
	);
};

/* ── waterfront (6E 58) ── */
/** A small boat bobbing on the water. Front = +X. */
export const Boat: React.FC<{p: Vec3; r?: number; frame: number; c?: string; cabin?: boolean; i?: number}> = ({p, r = 0, frame, c = '#F2EEE6', cabin = true, i = 0}) => (
	<group position={[p[0], p[1] + Math.sin(frame * 0.07 + i) * 0.08, p[2]]} rotation={[Math.sin(frame * 0.05 + i) * 0.04, r, Math.sin(frame * 0.06 + i * 2) * 0.05]}>
		<B p={[0, 0.3, 0]} s={[4.4, 0.7, 1.6]} c={c} />
		<mesh position={[2.6, 0.3, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow material={mc(c)} scale={[0.7, 1.6, 1.6]}>
			<coneGeometry args={[0.5, 1, 4]} />
		</mesh>
		<B p={[0, 0.04, 0]} s={[4.42, 0.12, 1.62]} c="#C0392B" />
		{cabin ? <B p={[-0.4, 0.95, 0]} s={[1.6, 0.7, 1.2]} c="#E8E2D4" /> : <Cyl p={[0, 2.2, 0]} rt={0.05} h={3.8} c="#B58A5A" />}
		{cabin ? <B p={[0.42, 1.0, 0]} s={[0.04, 0.4, 1.0]} c="#2A3A4C" /> : null}
	</group>
);
/** A lighthouse with a turning lamp; the beam is a soft cone that sweeps slowly (no flashing). */
export const Lighthouse: React.FC<{p: Vec3; frame: number; night?: boolean}> = ({p, frame, night = false}) => (
	<group position={p}>
		<Cyl p={[0, 0.5, 0]} rt={3} h={1} c="#8E8A84" />
		{Array.from({length: 4}, (_, k) => (
			<Cyl key={k} p={[0, 1 + k * 3 + 1.5, 0]} rt={1.6 - (k + 1) * 0.15} rb={1.6 - k * 0.15} h={3} c={k % 2 ? '#C62828' : '#F4F1EA'} />
		))}
		<Cyl p={[0, 13.3, 0]} rt={1.3} h={0.3} c="#2E3238" />
		<Cyl p={[0, 14.2, 0]} rt={0.9} h={1.6} m={night ? mc('#FFE9A8', 0.3, '#FFE9A8', 2) : mc('#DCE8F0', 0.1)} />
		<mesh position={[0, 15.4, 0]} castShadow material={mc('#C62828')}>
			<coneGeometry args={[1.1, 1.0, 16]} />
		</mesh>
		{night ? (
			<group position={[0, 14.2, 0]} rotation={[0, frame * 0.03, 0]}>
				<mesh position={[0, 0, 14]} rotation={[Math.PI / 2, 0, 0]}>
					<coneGeometry args={[3.5, 28, 20, 1, true]} />
					<meshBasicMaterial color="#FFF2C0" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
				</mesh>
			</group>
		) : null}
	</group>
);
/** Waterfront (6E 58): the beach on one side, a seawall, a pier on piles with lamps, boats, a lighthouse at the end. */
export const Waterfront: React.FC<AreaProps> = ({frame, time = 'midday'}) => {
	const night = time === 'night';
	return (
		<group>
			<group position={[-40, 0, 0]}>
				<Beach frame={frame} />
			</group>
			{/* seawall and promenade */}
			<B p={[30, -0.8, -4]} s={[80, 2.4, 1.2]} c="#9E9A92" />
			<B p={[30, 0.0, 4]} s={[80, 0.6, 15]} c="#CFC8BA" />
			{Array.from({length: 16}, (_, k) => (
				<B key={k} p={[-8 + k * 5, 0.8, -3.6]} s={[0.08, 0.9, 0.08]} c="#3A3F46" />
			))}
			<B p={[30, 1.25, -3.6]} s={[80, 0.06, 0.06]} c="#3A3F46" />
			{/* pier */}
			<group position={[20, 0, -4]}>
				<B p={[0, 0.1, -20]} s={[5, 0.2, 40]} c="#9A7552" />
				{Array.from({length: 40}, (_, k) => (
					<B key={k} p={[0, 0.21, -0.5 - k]} s={[5, 0.01, 0.04]} c="#6E5236" shadow={false} />
				))}
				{Array.from({length: 9}, (_, k) =>
					[-2.3, 2.3].map((x) => <Cyl key={`${k}${x}`} p={[x, -1.2, -2 - k * 4.5]} rt={0.18} h={2.8} c="#5C4632" seg={8} />),
				)}
				{[-8, -18, -28].map((z) => (
					<StreetLight key={z} p={[-2.2, 0.2, z]} r={Math.PI / 2} on={night ? 1 : 0} />
				))}
				<Lighthouse p={[0, -0.6, -44]} frame={frame} night={night} />
			</group>
			{[
				[8, -14, 0.2, '#F2EEE6', true],
				[32, -10, -0.3, '#3E7CB1', false],
				[40, -22, 0.6, '#E0A93B', true],
			].map(([x, z, r, c, cab], i) => (
				<Boat key={i} p={[x as number, -0.4, z as number]} r={r as number} c={c as string} cabin={cab as boolean} frame={frame} i={i} />
			))}
			<SidewalkLife p={[30, 0.3, 4]} len={60} lanes={[-2, 2]} n={10} frame={frame} seed="wf" />
		</group>
	);
};

/* ── industrial (6E 59) ── */
/** A freight train rolling along X (loco + wagons), looping over `len`, fading at the ends. */
export const Train: React.FC<{frame: number; z?: number; len?: number; speed?: number; cars?: number; start?: number}> = ({frame, z = 12, len = 360, speed = 8, cars = 8, start = 0}) => {
	const head = ((((start + (speed * frame) / FPS) % len) + len) % len) - len / 2;
	const sleepers = useMemo(() => Array.from({length: Math.floor(len / 0.8)}, (_, k) => ({p: [-len / 2 + k * 0.8, 0.12, z] as Vec3, s: [0.22, 0.06, 2.4] as Vec3, c: '#5C4632'})), [len, z]);
	return (
		<group>
			{/* track */}
			<B p={[0, 0.06, z]} s={[len, 0.12, 2.8]} c="#7A6A5A" shadow={false} />
			{[-0.72, 0.72].map((dz) => (
				<B key={dz} p={[0, 0.17, z + dz]} s={[len, 0.1, 0.08]} c="#9BA0A6" shadow={false} />
			))}
			<Instanced items={sleepers} shadow={false} />
			{Array.from({length: cars + 1}, (_, k) => {
				let x = head - k * 13;
				if (x < -len / 2) x += len;
				const edge = Math.min(x + len / 2, len / 2 - x);
				const sink = 1 - smooth((edge - 8) / 12);
				if (sink > 0.999) return null;
				const loco = k === 0;
				const col = loco ? '#C0533A' : ['#3E7CB1', '#5B8C5A', '#8E5BA8', '#D9A93A'][k % 4]!;
				return (
					<group key={k} position={[x, 0.2 - 5 * sink, z]}>
						<B p={[0, 2.0, 0]} s={[12, loco ? 3.2 : 3.0, 2.8]} c={col} />
						{loco ? <B p={[4, 3.9, 0]} s={[3, 1.0, 2.6]} c={shade(col, 0.8)} /> : null}
						{loco ? <B p={[6.02, 2.6, 0]} s={[0.05, 0.8, 2]} c="#2A3A4C" /> : null}
						{[-4, 4].map((wx) => (
							<B key={wx} p={[wx, 0.45, 0]} s={[2.4, 0.6, 2.4]} c="#2A2A2A" />
						))}
					</group>
				);
			})}
		</group>
	);
};
/** A gantry crane over the container yard; the trolley runs back and forth and a container goes up and down. */
export const GantryCrane: React.FC<{p: Vec3; frame: number}> = ({p, frame}) => {
	const tr = Math.sin(frame * 0.012) * 7;
	const lift = 3 + Math.sin(frame * 0.024) * 2.5;
	return (
		<group position={p}>
			{[-9, 9].map((x) =>
				[-4, 4].map((z) => <B key={`${x}${z}`} p={[x, 7, z]} s={[0.7, 14, 0.7]} c="#E0A93B" />),
			)}
			{[-4, 4].map((z) => (
				<B key={z} p={[0, 14.2, z]} s={[20, 0.9, 0.7]} c="#E0A93B" />
			))}
			<group position={[tr, 14.2, 0]}>
				<B p={[0, 0.6, 0]} s={[2, 1.2, 9]} c="#C98E22" />
				{[-0.8, 0.8].map((z) => (
					<B key={z} p={[0, -(14.2 - lift - 3) / 2, z]} s={[0.04, 14.2 - lift - 3, 0.04]} c="#333" shadow={false} />
				))}
				<B p={[0, -(14.2 - lift - 1.3), 0]} s={[6, 2.6, 2.4]} c="#2F80ED" />
			</group>
		</group>
	);
};
/** Stacked containers in one instanced draw call (6F 63). */
export const ContainerStacks: React.FC<{p: Vec3; rows?: number; cols?: number; seed?: string}> = ({p, rows = 4, cols = 3, seed = 'ct'}) => {
	const items = useMemo(() => {
		const out: Inst[] = [];
		const cs = ['#C0533A', '#2F80ED', '#3DAA6B', '#F2C94C', '#8E5BA8', '#9EA3A8'];
		for (let r = 0; r < rows; r++)
			for (let c = 0; c < cols; c++) {
				const h = 1 + Math.floor(rnd(seed, r * cols + c) * 3);
				for (let k = 0; k < h; k++) out.push({p: [p[0] + c * 6.4, p[1] + 1.3 + k * 2.6, p[2] + r * 2.6], s: [6, 2.55, 2.45], c: cs[Math.floor(rnd(seed, r * 31 + c * 7 + k) * cs.length) % cs.length]});
			}
		return out;
	}, [p, rows, cols, seed]);
	return <Instanced items={items} />;
};
/** A junkyard: squashed car piles, tyres, a fence and a JUNK sign. */
export const Junkyard: React.FC<{p: Vec3; frame?: number}> = ({p}) => {
	const items = useMemo(() => {
		const out: Inst[] = [];
		const cs = ['#8A4A3A', '#5A6A7A', '#6B6B3A', '#7A7A7A', '#9A7A4A'];
		for (let k = 0; k < 18; k++) out.push({p: [(k % 6) * 2.2 - 5.5, 0.45 + Math.floor(k / 6) * 0.85, (rnd('jy', k) - 0.5) * 1.2], s: [2.0, 0.8, 1.6], r: [0, (rnd('jy', k + 9) - 0.5) * 0.6, (rnd('jy', k + 19) - 0.5) * 0.2], c: cs[k % cs.length]});
		return out;
	}, []);
	const tyres = useMemo(() => Array.from({length: 10}, (_, k) => ({p: [6 + (k % 3) * 0.2, 0.15 + Math.floor(k / 3) * 0.28, 2 + (k % 2) * 0.1] as Vec3, s: [0.8, 0.26, 0.8] as Vec3, c: '#1A1A1A'})), []);
	return (
		<group position={p}>
			<B p={[0, 0.005, 0]} s={[18, 0.01, 10]} c="#8A7A62" shadow={false} />
			<Instanced items={items} />
			<Instanced items={tyres} shape="cyl" />
			{Array.from({length: 10}, (_, k) => (
				<Cyl key={k} p={[-9 + k * 2, 1.1, 5]} rt={0.04} h={2.2} c="#9AA0A6" seg={6} />
			))}
			<Sign p={[0, 2.6, 5.05]} w={3} h={0.8} text="JUNK 'N' STUFF" opts={{fg: '#FFFFFF', bg: '#6B4A32', face: 'sans', weight: 900}} />
		</group>
	);
};
/** The industrial area (CityLife) plus a moving train, a gantry crane, container stacks and a junkyard. */
export const IndustrialPlus: React.FC<AreaProps> = ({frame}) => (
	<group>
		<Industrial frame={frame} />
		<Train frame={frame} z={14} />
		<GantryCrane p={[30, 0, -6]} frame={frame} />
		<ContainerStacks p={[24, 0, -10]} rows={4} cols={3} />
		<Junkyard p={[-26, 0, 2]} />
	</group>
);

/* ── highway (6E 60) ── */
/** An overpass crossing a road at right angles: deck, railings, round piers. The deck runs along Z. */
export const Overpass: React.FC<{p?: Vec3; len?: number; width?: number; height?: number; frame?: number; traffic?: boolean}> = ({p = [0, 0, 0], len = 60, width = 12, height = 7, frame = 0, traffic = true}) => (
	<group position={p}>
		<B p={[0, height, 0]} s={[width, 1.2, len]} c="#A8A39A" />
		<group position={[0, height + 0.61, 0]} rotation={[0, Math.PI / 2, 0]}>
			<Road len={len} width={width - 1} lanes={2} seed="ov" manholes={0} />
		</group>
		{[-1, 1].map((s) => (
			<B key={s} p={[s * (width / 2 - 0.2), height + 1.2, 0]} s={[0.4, 1.0, len]} c="#BDB8AE" />
		))}
		{[-len / 3, 0, len / 3].map((z) =>
			[-width / 4, width / 4].map((x) => <Cyl key={`${z}${x}`} p={[x, height / 2, z]} rt={0.7} h={height} c="#B5B0A6" />),
		)}
		{traffic ? (
			<group position={[0, height + 0.61, 0]} rotation={[0, -Math.PI / 2, 0]}>
				<StreetTraffic frame={frame} len={len} z={1.4} dir={1} n={3} stopAt={1e6} seed="ovA" vmax={14} />
				<StreetTraffic frame={frame} len={len} z={1.4} dir={-1} n={3} stopAt={1e6} seed="ovB" vmax={14} />
			</group>
		) : null}
	</group>
);
/** A green highway exit sign on a gantry (made-up places). */
export const ExitSign: React.FC<{p: Vec3; r?: number; exit?: string; lines?: [string, string]; width?: number}> = ({p, r = 0, exit = 'EXIT 12', lines = ['BANK ST', 'GOAT HILLS'], width = 20}) => (
	<group position={p} rotation={[0, r, 0]}>
		{[-width / 2, width / 2].map((x) => (
			<Cyl key={x} p={[x, 3.6, 0]} rt={0.2} h={7.2} c="#9BA0A6" seg={10} />
		))}
		<B p={[0, 7.0, 0]} s={[width, 0.5, 0.5]} c="#9BA0A6" />
		<group position={[width / 4, 7.6, 0.3]}>
			<B p={[0, 0, -0.06]} s={[6, 2.6, 0.1]} c="#1F6B3A" />
			<Sign p={[-1.8, 1.05, 0]} w={2.2} h={0.5} text={exit} opts={{fg: '#1F6B3A', bg: '#F2E8C8', face: 'sans', weight: 900}} />
			<Sign p={[0, 0.25, 0]} w={5.4} h={0.7} text={lines[0]} opts={{fg: '#FFFFFF', bg: '#1F6B3A', face: 'sans', weight: 800}} />
			<Sign p={[0, -0.65, 0]} w={5.4} h={0.7} text={lines[1]} opts={{fg: '#FFFFFF', bg: '#1F6B3A', face: 'sans', weight: 800}} />
		</group>
	</group>
);
/** A toll plaza: booths with roofs, barrier arms that lift smoothly in turn, a COINS / TAG sign. Lanes run along X. */
export const TollBooth: React.FC<{p: Vec3; lanes?: number; frame: number}> = ({p, lanes = 4, frame}) => (
	<group position={p}>
		<B p={[0, 5.2, 0]} s={[3, 0.5, lanes * 4 + 2]} c="#2F6FA8" />
		<Sign p={[1.52, 5.2, 0]} r={[0, Math.PI / 2, 0]} w={lanes * 3.2} h={0.4} text="TOLL  ·  ALL WALLETS WELCOME" opts={{fg: '#FFFFFF', bg: '#2F6FA8', face: 'sans', weight: 900}} />
		{Array.from({length: lanes + 1}, (_, k) => {
			const z = -lanes * 2 + k * 4;
			return (
				<group key={k} position={[0, 0, z]}>
					<B p={[0, 0.15, 0]} s={[4, 0.3, 1.4]} c="#E3C43B" />
					<B p={[0, 1.5, 0]} s={[1.6, 2.4, 1.1]} c="#E8E6E0" />
					<B p={[0.81, 1.7, 0]} s={[0.02, 0.8, 0.8]} c="#2A3A4C" />
					<Cyl p={[0, 3.4, 0]} rt={0.12} h={3.6} c="#9BA0A6" seg={8} />
				</group>
			);
		})}
		{Array.from({length: lanes}, (_, k) => {
			const z = -lanes * 2 + 2 + k * 4;
			const t = (frame + k * 37) % 120;
			const up = smooth(t / 12) * (1 - smooth((t - 60) / 12));
			return (
				<group key={`a${k}`} position={[1.8, 1.0, z - 1.6]} rotation={[up * 1.3, 0, 0]}>
					{Array.from({length: 6}, (_, j) => (
						<B key={j} p={[0, 0, 0.3 + j * 0.5]} s={[0.1, 0.1, 0.5]} c={j % 2 ? '#F2F2F2' : '#E2412B'} />
					))}
				</group>
			);
		})}
	</group>
);
/** A highway set (6E 60): 6-lane road with fast traffic, an overpass, an exit sign gantry and a toll plaza ahead. */
export const HighwayPlus: React.FC<AreaProps> = ({frame, time = 'midday'}) => {
	const night = time === 'night';
	const farCars = useMemo(() => Array.from({length: 24}, (_, i) => ({p: [-120 + i * 10 + rnd('fc', i) * 4, 0, (i % 2 ? -1 : 1) * (12 + rnd('fc', i + 5) * 6)] as Vec3, yaw: 0})), []);
	return (
		<group>
			<Ground c="#8FAF6E" />
			<Road len={260} width={22} lanes={6} seed="hw" manholes={0} />
			<B p={[0, 0.3, 0]} s={[260, 0.6, 0.6]} c="#C9C4B8" />
			{[0, 1, 2].map((k) => (
				<StreetTraffic key={`e${k}`} frame={frame} len={260} z={1.9 + k * 3.4} dir={1} n={6} stopAt={1e6} seed={`hwE${k}`} night={night} vmax={18 + k * 3} />
			))}
			{[0, 1, 2].map((k) => (
				<StreetTraffic key={`w${k}`} frame={frame} len={260} z={1.9 + k * 3.4} dir={-1} n={6} stopAt={1e6} seed={`hwW${k}`} night={night} vmax={18 + k * 3} mix={['bus', 'delivery', 'garbage']} />
			))}
			<Overpass p={[30, 0, 0]} len={60} frame={frame} />
			<ExitSign p={[-20, 0, 0]} r={Math.PI / 2} width={24} />
			<TollBooth p={[90, 0, -6]} lanes={3} frame={frame} />
			<InstancedCars spots={farCars} />
			<InstancedTrees spots={useMemo(() => Array.from({length: 50}, (_, i) => [-130 + i * 5.2, 0, (i % 2 ? -1 : 1) * (20 + rnd('ht', i) * 20)] as Vec3), [])} seed="hwt" />
		</group>
	);
};

/* ── landmarks (6E 61) ── */
/** An airport: runway, a terminal with a control tower, parked planes and one taking off on a slow loop. */
export const Airport: React.FC<AreaProps> = ({frame}) => {
	const cyc = 360;
	const t = frame % cyc;
	const roll = smooth(t / 150);
	const x = -60 + 120 * roll + Math.max(0, t - 150) * 1.2;
	const y = Math.max(0, t - 120) ** 1.4 * 0.012;
	const pitch = Math.min(0.22, Math.max(0, t - 120) * 0.006);
	const fade = smooth(t / 20) * smooth((cyc - t) / 20);
	return (
		<group>
			<Ground c="#9EB57E" />
			<B p={[0, 0.01, -10]} s={[260, 0.02, 30]} c="#4A4D52" shadow={false} />
			{Array.from({length: 26}, (_, k) => (
				<B key={k} p={[-125 + k * 10, 0.025, -10]} s={[5, 0.006, 0.4]} c="#ECECE6" shadow={false} />
			))}
			<B p={[0, 0.01, 20]} s={[120, 0.02, 24]} c="#6E7176" shadow={false} />
			<B p={[0, 4, 42]} s={[80, 8, 18]} c="#D9DCE0" />
			<B p={[0, 4, 32.9]} s={[78, 6, 0.1]} c="#5C7E99" />
			<Sign p={[0, 9, 33]} w={22} h={1.6} text="GOAT INTERNATIONAL" opts={{fg: '#1F3A5A', face: 'sans', weight: 900}} />
			<group position={[48, 0, 40]}>
				<Cyl p={[0, 10, 0]} rt={1.4} h={20} c="#E8E6E0" />
				<Cyl p={[0, 21, 0]} rt={3} rb={2.2} h={3} c="#5C7E99" />
				<Cyl p={[0, 22.8, 0]} rt={3.2} h={0.6} c="#E8E6E0" />
			</group>
			{[-30, 0, 30].map((px, k) => (
				<group key={px} position={[px, 0, 22]} rotation={[0, -Math.PI / 2, 0]}>
					<Jet c={['#F2F2F2', '#E8EEF4', '#F4F0E8'][k]!} tail={['#C0392B', '#2F80ED', '#3DAA6B'][k]!} />
				</group>
			))}
			<group position={[x, y, -10]} rotation={[0, 0, pitch]}>
				<group scale={fade}>
					<Jet c="#F2F2F2" tail="#E0A93B" />
				</group>
			</group>
		</group>
	);
};
/** A passenger jet (about 30 m), nose along +X. */
export const Jet: React.FC<{c?: string; tail?: string}> = ({c = '#F2F2F2', tail = '#C0392B'}) => (
	<group>
		<mesh position={[0, 3, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mc(c, 0.4)}>
			<capsuleGeometry args={[1.8, 26, 8, 16]} />
		</mesh>
		<B p={[1, 2.4, 0]} s={[5, 0.4, 30]} c={c} />
		<B p={[-13, 3.4, 0]} s={[3, 0.3, 10]} c={c} />
		<B p={[-13.5, 6.2, 0]} s={[4, 5, 0.4]} r={[0, 0, -0.3]} c={tail} />
		{[-6, 6].map((z) => (
			<Cyl key={z} p={[2, 1.6, z]} r={[0, 0, Math.PI / 2]} rt={0.9} h={3.6} c="#B9BEC4" />
		))}
		{Array.from({length: 18}, (_, k) => (
			<B key={k} p={[-9 + k * 1.1, 3.6, 1.79]} s={[0.4, 0.4, 0.02]} c="#2A3A4C" shadow={false} />
		))}
		{[
			[10, 0],
			[0, -2.5],
			[0, 2.5],
		].map(([wx, wz], k) => (
			<Cyl key={k} p={[wx!, 0.5, wz!]} r={[Math.PI / 2, 0, 0]} rt={0.5} h={0.4} c="#1A1A1A" />
		))}
	</group>
);
/** A giant mall: long low building, glass entrance, a huge sign, a car park full of instanced cars. Front = +Z. */
export const Mall: React.FC<{p?: Vec3; frame?: number; night?: boolean; name?: string}> = ({p = [0, 0, 0], night = false, name = 'MEGA MALL'}) => {
	const cars = useMemo(() => Array.from({length: 60}, (_, i) => ({p: [-40 + (i % 15) * 5.6, 0, 18 + Math.floor(i / 15) * 7] as Vec3, yaw: Math.PI / 2})).filter((_, i) => rnd('mall', i) < 0.75), []);
	return (
		<group position={p}>
			<B p={[0, 6, -20]} s={[100, 12, 40]} c="#E8DCC8" />
			<B p={[0, 12.5, -20]} s={[101, 1, 41]} c="#C0533A" />
			<B p={[0, 5, 0.1]} s={[16, 10, 0.2]} c="#5C8EA8" />
			<Sign p={[0, 15.5, 0.6]} w={30} h={4} text={name} opts={{fg: '#FFFFFF', bg: '#C0533A', face: 'sans', weight: 900}} lit={night} />
			<B p={[0, 0.01, 30]} s={[100, 0.02, 40]} c="#55595F" shadow={false} />
			{Array.from({length: 18}, (_, k) => (
				<B key={k} p={[-43 + k * 5.6, 0.025, 24]} s={[0.15, 0.006, 5]} c="#ECECE6" shadow={false} />
			))}
			<InstancedCars spots={cars} />
		</group>
	);
};
/** A TV station: a block with a big studio sign, a tall lattice mast with a slow red light and dishes on the roof. */
export const TVStation: React.FC<{p?: Vec3; frame?: number; night?: boolean; name?: string}> = ({p = [0, 0, 0], frame = 0, night = false, name = 'GOAT TV'}) => (
	<group position={p}>
		<StreetBuilding w={24} d={20} floors={4} wall="concrete" color="#D8D2C6" shop={false} night={night} frame={frame} seed="tv" roof={false} />
		<Sign p={[0, 15, 0.3]} w={10} h={2.4} text={name} opts={{fg: '#FFFFFF', bg: '#1F5FA8', face: 'sans', weight: 900}} lit={night} />
		<group position={[6, 12.9, -10]}>
			{[0, 1, 2, 3, 4, 5].map((k) => (
				<group key={k} position={[0, k * 5 + 2.5, 0]}>
					{[
						[-1, -1],
						[1, -1],
						[1, 1],
						[-1, 1],
					].map(([x, z], j) => (
						<B key={j} p={[x! * (1 - k * 0.12), 0, z! * (1 - k * 0.12)]} s={[0.15, 5, 0.15]} c="#C0392B" />
					))}
					<B p={[0, 2.4, 0]} s={[2 - k * 0.24, 0.1, 0.1]} r={[0, k * 0.8, 0]} c="#F2F2F2" />
				</group>
			))}
			<B p={[0, 30.6, 0]} s={[0.4, 0.4, 0.4]} m={mc('#FF3030', 0.3, '#FF3030', (Math.sin(frame * 0.08) + 1) * 0.9 + 0.2)} />
		</group>
		{[-6, -2].map((x, k) => (
			<group key={x} position={[x, 13.4, -6]} rotation={[0.7, k * 0.6, 0]}>
				<Ball p={[0, 0, 0]} r={1.2} c="#E8E8E8" s={[1, 1, 0.3]} />
			</group>
		))}
	</group>
);
/** Landmarks set: city hall with steps across a square, the mall and the TV station further back. */
export const Landmarks: React.FC<AreaProps> = ({frame, time = 'midday'}) => {
	const night = time === 'night';
	return (
		<group>
			<Ground c="#B9B4AA" />
			<B p={[0, 0.005, 6]} s={[60, 0.01, 30]} c="#D9D2C4" shadow={false} />
			<ColumnHall p={[0, 0, -4]} name="CITY HALL" w={30} h={12} columns={10} dome frame={frame} night={night} />
			<Fountain p={[0, 0, 12]} frame={frame} radius={2.6} jet={3} />
			<Mall p={[-90, 0, -60]} night={night} />
			<TVStation p={[70, 0, -50]} frame={frame} night={night} />
			<SidewalkLife p={[0, 0, 8]} len={40} lanes={[-3, 0, 3]} n={12} frame={frame} seed="lm" />
			{[-24, 24].map((x) => (
				<PlanterTree key={x} p={[x, 0, 8]} frame={frame} />
			))}
		</group>
	);
};

/* ═════════════════ presets (6F 65) ═════════════════ */
export type AreaName = 'main' | 'downtown' | 'oldtown' | 'suburb' | 'park' | 'waterfront' | 'industrial' | 'highway' | 'landmarks' | 'airport';
/** A good opening camera for each area (portrait framing, eye height or a little above). */
export const AREA_CAMS: Record<AreaName, Cam> = {
	main: {p: [-13, 2.4, 17], t: [3, 4.5, -8], fov: 50},
	downtown: {p: [-8, 2.2, 30], t: [0, 12, -20], fov: 55},
	oldtown: {p: [-18, 1.8, 1.5], t: [10, 5, -1], fov: 55},
	suburb: {p: [-20, 2, 1.5], t: [8, 2, 0], fov: 50},
	park: {p: [-6, 2.2, 22], t: [0, 0.5, 0], fov: 50},
	waterfront: {p: [6, 3, 14], t: [20, 4, -30], fov: 50},
	industrial: {p: [-30, 4, 30], t: [10, 4, -4], fov: 50},
	highway: {p: [-50, 8, 30], t: [20, 3, 0], fov: 50},
	landmarks: {p: [0, 2.2, 36], t: [0, 8, -4], fov: 55},
	airport: {p: [-20, 3, 30], t: [20, 6, -10], fov: 55},
};
/** The colour grade to use for an area and time: the time decides, with old town warmer and waterfront brighter. */
export const areaGrade = (area: AreaName, time: CityTime): GradeName => (time === 'night' ? 'cityNight' : area === 'oldtown' && time === 'midday' ? 'oldtown' : cityGrade(time));
/**
 * One line per area (6F 65): <CityBlock area="oldtown" time="night" frame={frame} cam={camPos} />.
 * Draws sky, sun, clouds and the area. 'main' is the Streets3D showcase street. Pass the camera position so far
 * buildings switch to their cheap version. Use AREA_CAMS[area] for a starting camera and areaGrade for Stage3D's grade.
 */
export const CityBlock: React.FC<{area: AreaName; time?: CityTime; frame: number; cam?: Vec3; sky?: boolean}> = ({area, time = 'midday', frame, cam, sky = true}) => {
	const props = {frame, time, cam};
	return (
		<group>
			{sky ? (
				<>
					<CitySky time={time} />
					<SunDisc time={time} />
					<Clouds frame={frame} night={time === 'night'} />
				</>
			) : null}
			{area === 'downtown' ? <Downtown {...props} /> : null}
			{area === 'oldtown' ? <OldTown {...props} /> : null}
			{area === 'suburb' ? <SuburbPlus {...props} /> : null}
			{area === 'park' ? <Park {...props} /> : null}
			{area === 'waterfront' ? <Waterfront {...props} /> : null}
			{area === 'industrial' ? <IndustrialPlus {...props} /> : null}
			{area === 'highway' ? <HighwayPlus {...props} /> : null}
			{area === 'landmarks' ? <Landmarks {...props} /> : null}
			{area === 'airport' ? <Airport {...props} /> : null}
			{area === 'main' ? <MainStreet {...props} /> : null}
		</group>
	);
};
/** The plain main street from step 5, as an area. */
const MainStreet: React.FC<AreaProps> = ({frame, time = 'midday', cam}) => {
	const night = time === 'night';
	return (
		<group>
			<Ground c="#9C9890" />
			<BuildingRow p={[0, 0, -10]} len={90} night={night} frame={frame} seed="main" farFrom={cam ? undefined : 34} />
			<Sidewalk p={[0, 0, -8]} len={90} w={4} seed="farpav" kerbSide={1} />
			<Sidewalk p={[0, 0, 8]} len={90} w={4} seed="nearpav" kerbSide={-1} />
			<Road len={90} width={12} lanes={4} bike seed="main" />
			<StreetTraffic frame={frame} len={120} z={1.6} dir={1} n={6} stopAt={1e6} seed="east" night={night} />
			<StreetTraffic frame={frame} len={120} z={1.6} dir={-1} n={5} stopAt={1e6} seed="west" night={night} />
			<ParkedCars p={[-26, 0, 4.9]} len={30} seed="pkN" />
			<Van p={[14, 0, 4.9]} kind="icecream" frame={frame} />
			{[-30, -15, 0, 15, 30].map((x) => (
				<StreetLight key={x} p={[x, 0.15, -6.5]} on={night ? 1 : 0} />
			))}
			<SidewalkLife p={[0, 0, -8]} len={60} lanes={[-0.9, 0.7]} n={14} frame={frame} seed="far" />
		</group>
	);
};
/** Re-exported so a scene can build a custom walker pose with the area kit alone. */
export type {Pose};
