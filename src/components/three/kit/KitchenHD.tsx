/**
 * KitchenHD: a detailed drop-in for the 'kitchen' RoomSet (same 6 × 5 m footprint, open front, same hero spot
 * ROOMS.kitchen.spot = [-0.7, 0, -0.9] left clear). Test of the "higher production" upgrade, built in code because
 * model/texture sites can't be reached from the build machine:
 *  - rounded edges everywhere (light catches bevels; sharp boxes read as cheap)
 *  - real materials: brushed steel, stone worktop, glazed tile, glass, ceramic, wood
 *  - shaker cabinet doors, a recessed sink, gooseneck tap, range with hood, glass-front cabinet with plates
 *  - lived-in clutter: kettle, toaster, knife block, jars, cutting board + bread, fruit bowl, mugs, towel, plants
 *  - warm pendants over a round table, cool daylight through the window with a soft light shaft
 * Safe inside <Stage3D lowPoly>: the set marks its own meshes keepSmooth, so the low-poly pass leaves the room smooth
 * while the hero and Chewbert keep their usual chunky look. See compositions/KitchenTest.tsx for the before/after shot.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomShell, WallClock, speckTex, tileTex, tm, woodTex, type Mood} from './Rooms3D';
import type {Vec3} from './materials';

const W = 6;
const D = 5;
const H = 4.2;
const BACK = -D / 2; // back wall plane z

/* ───────── cached geometry + materials (built once, not every frame) ───────── */
const geoCache = new Map<string, THREE.BufferGeometry>();
const rbox = (s: Vec3, r: number) => {
	const k = `${s.join(',')}|${r}`;
	let g = geoCache.get(k);
	if (!g) {
		const rr = Math.max(0.001, Math.min(r, Math.min(...s) / 2 - 0.0005));
		g = new RoundedBoxGeometry(s[0], s[1], s[2], 3, rr);
		geoCache.set(k, g);
	}
	return g;
};
const matCache = new Map<string, THREE.Material>();
const pbr = (color: string, rough = 0.6, metal = 0, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
	const k = `${color}|${rough}|${metal}|${JSON.stringify(extra)}`;
	let m = matCache.get(k);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({color: new THREE.Color(color), roughness: rough, metalness: metal, envMapIntensity: 0.6, ...extra});
		matCache.set(k, m);
	}
	return m;
};
const M = {
	cabinet: () => pbr('#5E7F6E', 0.55, 0, {clearcoat: 0.25, clearcoatRoughness: 0.5}),
	cabinetInset: () => pbr('#557463', 0.6),
	steel: () => pbr('#C9CED3', 0.28, 1),
	darkSteel: () => pbr('#3A3D42', 0.35, 0.9),
	stone: () => pbr('#E9E4DB', 0.32, 0, {clearcoat: 0.4, clearcoatRoughness: 0.3}),
	glass: () => pbr('#AFC8D8', 0.05, 0, {transparent: true, opacity: 0.25, depthWrite: false}),
	ceramicW: () => pbr('#F7F4EE', 0.25, 0, {clearcoat: 0.6}),
	black: () => pbr('#1E1F22', 0.45, 0.2),
	wood: () => pbr('#9C6B43', 0.55),
	woodDark: () => pbr('#5B3A24', 0.6),
	brass: () => pbr('#C8A15A', 0.3, 1),
};

/** Rounded box. */
const R: React.FC<{p: Vec3; s: Vec3; m: THREE.Material; r?: number; rot?: Vec3; shadow?: boolean}> = ({p, s, m, r = 0.015, rot, shadow = true}) => (
	<mesh position={p} rotation={rot} geometry={rbox(s, r)} material={m} castShadow={shadow} receiveShadow />
);
/** Cylinder. */
const Cyl: React.FC<{p: Vec3; rt: number; rb?: number; h: number; m: THREE.Material; rot?: Vec3; seg?: number; open?: boolean}> = ({p, rt, rb, h, m, rot, seg = 28, open = false}) => (
	<mesh position={p} rotation={rot} material={m} castShadow receiveShadow>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg, 1, open]} />
	</mesh>
);
const Ball: React.FC<{p: Vec3; r: number; m: THREE.Material; s?: Vec3}> = ({p, r, m, s}) => (
	<mesh position={p} scale={s} material={m} castShadow receiveShadow>
		<sphereGeometry args={[r, 24, 16]} />
	</mesh>
);

/** Marks every mesh inside as keepSmooth so Stage3D's low-poly pass skips it (runs before the pass each frame). */
const KeepSmooth: React.FC<{children: React.ReactNode}> = ({children}) => {
	const ref = useRef<THREE.Group>(null);
	useLayoutEffect(() => {
		ref.current?.traverse((o) => {
			o.userData.keepSmooth = true;
		});
	});
	return <group ref={ref}>{children}</group>;
};

/* ───────── pieces ───────── */
/** Shaker door: frame of four rails around a recessed panel, bar handle. Local front = +Z. */
const ShakerDoor: React.FC<{p: Vec3; w: number; h: number; handle?: 'left' | 'right' | 'top'}> = ({p, w, h, handle = 'right'}) => {
	const f = 0.06;
	const hx = handle === 'left' ? -w / 2 + 0.07 : handle === 'right' ? w / 2 - 0.07 : 0;
	return (
		<group position={p}>
			<R p={[0, 0, 0]} s={[w, h, 0.02]} m={M.cabinetInset()} r={0.006} />
			<R p={[0, h / 2 - f / 2, 0.014]} s={[w, f, 0.022]} m={M.cabinet()} r={0.006} />
			<R p={[0, -h / 2 + f / 2, 0.014]} s={[w, f, 0.022]} m={M.cabinet()} r={0.006} />
			<R p={[-w / 2 + f / 2, 0, 0.014]} s={[f, h, 0.022]} m={M.cabinet()} r={0.006} />
			<R p={[w / 2 - f / 2, 0, 0.014]} s={[f, h, 0.022]} m={M.cabinet()} r={0.006} />
			{handle === 'top' ? (
				<Cyl p={[0, h / 2 - 0.1, 0.05]} rt={0.008} h={Math.min(0.3, w * 0.5)} m={M.steel()} rot={[0, 0, Math.PI / 2]} seg={10} />
			) : (
				<Cyl p={[hx, h * 0.2, 0.05]} rt={0.008} h={Math.min(0.22, h * 0.4)} m={M.steel()} seg={10} />
			)}
		</group>
	);
};

/** Gooseneck tap: a tube along an arc. */
const tapGeo = (() => {
	let g: THREE.TubeGeometry | null = null;
	return () => {
		if (!g) {
			const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.28, 0), new THREE.Vector3(0, 0.36, 0.08), new THREE.Vector3(0, 0.3, 0.17), new THREE.Vector3(0, 0.22, 0.18)]);
			g = new THREE.TubeGeometry(c, 32, 0.014, 10, false);
		}
		return g;
	};
})();

/** Jar with a coloured filling and a wooden lid. */
const Jar: React.FC<{p: Vec3; h: number; fill: string}> = ({p, h, fill}) => (
	<group position={p}>
		<Cyl p={[0, h * 0.4, 0]} rt={0.055} h={h * 0.75} m={pbr(fill, 0.8)} seg={20} />
		<Cyl p={[0, h / 2, 0]} rt={0.06} h={h} m={M.glass()} seg={20} />
		<Cyl p={[0, h + 0.015, 0]} rt={0.062} h={0.03} m={M.wood()} seg={20} />
	</group>
);
const Mug: React.FC<{p: Vec3; c: string; rot?: number}> = ({p, c, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Cyl p={[0, 0.05, 0]} rt={0.042} rb={0.038} h={0.1} m={pbr(c, 0.3, 0, {clearcoat: 0.6})} seg={20} />
		<mesh position={[0.05, 0.05, 0]} rotation={[0, 0, 0]} material={pbr(c, 0.3)} castShadow>
			<torusGeometry args={[0.025, 0.008, 8, 16]} />
		</mesh>
	</group>
);
const Leafy: React.FC<{p: Vec3; s?: number; pot?: string}> = ({p, s = 1, pot = '#C46A3C'}) => (
	<group position={p} scale={s}>
		<Cyl p={[0, 0.11, 0]} rt={0.11} rb={0.085} h={0.22} m={pbr(pot, 0.7)} seg={20} />
		{Array.from({length: 11}, (_, i) => {
			const a = i * 2.4;
			const t = 0.35 + (i % 4) * 0.12;
			return (
				<Ball key={i} p={[Math.sin(a) * 0.1, 0.24 + t * 0.6, Math.cos(a) * 0.1]} r={0.07} s={[0.6, 1.6, 0.25]} m={pbr(i % 2 ? '#3F8F4E' : '#57A866', 0.6)} />
			);
		})}
	</group>
);

/** Main counter run along the back wall: base units, stone top, splashback, sink, range + hood, uppers. */
const CounterRun: React.FC<{x0: number; x1: number; mood: Mood}> = ({x0, x1, mood}) => {
	const w = x1 - x0;
	const cx = (x0 + x1) / 2;
	const z = BACK + 0.31;
	const sinkX = x0 + 1.0;
	const rangeX = x0 + 2.45;
	const nDoors = Math.round(w / 0.6);
	const dw = w / nDoors;
	return (
		<group>
			{/* plinth + carcass */}
			<R p={[cx, 0.05, z + 0.02]} s={[w, 0.1, 0.56]} m={M.black()} r={0.01} />
			<R p={[cx, 0.48, z]} s={[w, 0.76, 0.6]} m={M.cabinet()} r={0.01} />
			{Array.from({length: nDoors}, (_, i) => {
				const x = x0 + dw / 2 + i * dw;
				if (Math.abs(x - rangeX) < dw * 0.6) return null;
				const drawer = i % 3 === 2;
				return drawer ? (
					<group key={i}>
						{[0.72, 0.48, 0.24].map((y, j) => <ShakerDoor key={j} p={[x, y, z + 0.31]} w={dw - 0.02} h={0.22} handle="top" />)}
					</group>
				) : (
					<ShakerDoor key={i} p={[x, 0.48, z + 0.31]} w={dw - 0.02} h={0.72} handle={i % 2 ? 'left' : 'right'} />
				);
			})}
			{/* stone worktop with a soft rounded edge */}
			<R p={[cx, 0.895, z + 0.02]} s={[w + 0.04, 0.05, 0.66]} m={M.stone()} r={0.02} />
			{/* glazed subway splashback */}
			<mesh position={[cx, 1.27, BACK + 0.005]} material={tm('hd-splash', tileTex('#F4F1EA', undefined, '#CFC6B4', w * 4, 4), 0.2)} receiveShadow>
				<planeGeometry args={[w, 0.7]} />
			</mesh>
			{/* recessed steel sink + gooseneck tap */}
			<group position={[sinkX, 0.92, z + 0.02]}>
				<R p={[0, -0.005, 0]} s={[0.62, 0.012, 0.44]} m={M.steel()} r={0.006} />
				<R p={[0, -0.1, 0]} s={[0.54, 0.2, 0.36]} m={M.darkSteel()} r={0.03} shadow={false} />
				<mesh position={[0, 0, -0.17]} geometry={tapGeo()} material={M.steel()} castShadow />
				<Cyl p={[0.12, 0.04, -0.17]} rt={0.012} h={0.08} m={M.steel()} seg={12} />
			</group>
			{/* range: oven door with glass, knobs, steel top, burners, cast-iron pan, pot */}
			<group position={[rangeX, 0, z]}>
				<R p={[0, 0.48, 0.0]} s={[0.76, 0.86, 0.62]} m={M.steel()} r={0.012} />
				<R p={[0, 0.42, 0.315]} s={[0.62, 0.42, 0.02]} m={pbr('#111216', 0.1, 0, {clearcoat: 1})} r={0.02} />
				<Cyl p={[0, 0.7, 0.34]} rt={0.012} h={0.56} m={M.steel()} rot={[0, 0, Math.PI / 2]} seg={10} />
				{[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => <Cyl key={i} p={[x, 0.82, 0.33]} rt={0.022} h={0.03} m={M.black()} rot={[Math.PI / 2, 0, 0]} seg={14} />)}
				<R p={[0, 0.915, 0]} s={[0.76, 0.02, 0.62]} m={M.black()} r={0.008} />
				{[-0.17, 0.17].flatMap((x) => [-0.13, 0.13].map((zz) => <Cyl key={`${x}${zz}`} p={[x, 0.935, zz]} rt={0.07} h={0.015} m={M.darkSteel()} seg={20} />))}
				<group position={[-0.17, 0.96, 0.13]}>
					<Cyl p={[0, 0.02, 0]} rt={0.13} rb={0.11} h={0.04} m={pbr('#2A2B2E', 0.5, 0.5)} seg={28} />
					<R p={[0.2, 0.03, 0.06]} s={[0.18, 0.02, 0.035]} m={pbr('#2A2B2E', 0.5, 0.5)} r={0.008} rot={[0, -0.3, 0]} />
				</group>
				<group position={[0.17, 0.95, -0.12]}>
					<Cyl p={[0, 0.09, 0]} rt={0.12} h={0.18} m={pbr('#C0392B', 0.3, 0, {clearcoat: 0.8})} seg={28} />
					<Cyl p={[0, 0.19, 0]} rt={0.125} h={0.02} m={pbr('#C0392B', 0.3)} seg={28} />
					<Ball p={[0, 0.215, 0]} r={0.02} m={M.black()} />
				</group>
				{/* chimney hood */}
				<mesh position={[0, 1.78, -0.12]} rotation={[0, Math.PI / 4, 0]} material={M.steel()} castShadow>
					<cylinderGeometry args={[0.18, 0.5, 0.34, 4, 1]} />
				</mesh>
				<R p={[0, 2.35, -0.2]} s={[0.28, 0.82, 0.24]} m={M.steel()} r={0.01} />
				{/* towel over the oven handle */}
				<R p={[0.12, 0.6, 0.35]} s={[0.18, 0.2, 0.012]} m={pbr('#E8D7B5', 0.9)} r={0.005} />
				<R p={[0.12, 0.62, 0.352]} s={[0.18, 0.025, 0.014]} m={pbr('#B3122E', 0.9)} r={0.004} />
			</group>
			{/* upper cabinets: solid left, glass-front right of the hood */}
			<R p={[x0 + 0.3, 2.05, BACK + 0.18]} s={[0.6, 0.8, 0.36]} m={M.cabinet()} r={0.01} />
			<ShakerDoor p={[x0 + 0.3, 2.05, BACK + 0.37]} w={0.56} h={0.76} handle="right" />
			{[rangeX + 0.75, rangeX + 1.35].map((x, i) => (
				<group key={i}>
					<R p={[x, 2.05, BACK + 0.18]} s={[0.6, 0.8, 0.36]} m={M.cabinet()} r={0.01} />
					<R p={[x, 2.05, BACK + 0.37]} s={[0.56, 0.76, 0.01]} m={M.glass()} r={0.004} shadow={false} />
					{/* plates and bowls on two shelves */}
					{[0, 1, 2, 3].map((j) => <Cyl key={j} p={[x - 0.12 + j * 0.002, 1.79 + j * 0.018, BACK + 0.2]} rt={0.11} h={0.015} m={M.ceramicW()} seg={24} />)}
					{[0, 1, 2].map((j) => <Cyl key={`b${j}`} p={[x + 0.13, 2.18 + j * 0.05, BACK + 0.2]} rt={0.08} rb={0.05} h={0.045} m={pbr(i ? '#5B8DB8' : '#E0B04A', 0.3)} seg={20} />)}
				</group>
			))}
			{/* open shelf with jars over the sink side + window */}
			<R p={[sinkX + 0.05, 2.38, BACK + 0.12]} s={[0.8, 0.035, 0.22]} m={M.wood()} r={0.008} />
			<Jar p={[sinkX - 0.22, 2.4, BACK + 0.12]} h={0.18} fill="#E8D9B0" />
			<Jar p={[sinkX - 0.06, 2.4, BACK + 0.12]} h={0.14} fill="#8B5A2B" />
			<Jar p={[sinkX + 0.1, 2.4, BACK + 0.12]} h={0.2} fill="#F2E8D0" />
			<Leafy p={[sinkX + 0.3, 2.4, BACK + 0.12]} s={0.5} pot="#F7F4EE" />
			{/* worktop clutter */}
			<group position={[x0 + 1.75, 0.92, z - 0.12]}>
				{/* kettle */}
				<Cyl p={[0, 0.11, 0]} rt={0.075} rb={0.1} h={0.22} m={pbr('#E6E1D6', 0.25, 0.1, {clearcoat: 0.8})} seg={24} />
				<mesh position={[-0.07, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} material={M.black()} castShadow>
					<torusGeometry args={[0.07, 0.012, 8, 16, Math.PI]} />
				</mesh>
				<Cyl p={[0.11, 0.13, 0]} rt={0.012} rb={0.022} h={0.12} m={pbr('#E6E1D6', 0.25)} rot={[0, 0, -0.9]} seg={10} />
			</group>
			<group position={[x0 + 3.55, 0.92, z - 0.1]}>
				{/* toaster */}
				<R p={[0, 0.1, 0]} s={[0.26, 0.2, 0.16]} m={pbr('#A9C6C0', 0.3, 0.3, {clearcoat: 0.7})} r={0.04} />
				<R p={[-0.05, 0.2, 0]} s={[0.1, 0.01, 0.025]} m={M.black()} r={0.004} />
				<R p={[0.05, 0.2, 0]} s={[0.1, 0.01, 0.025]} m={M.black()} r={0.004} />
			</group>
			<group position={[x0 + 3.95, 0.92, z - 0.12]}>
				{/* knife block */}
				<R p={[0, 0.12, 0]} s={[0.12, 0.24, 0.16]} m={M.woodDark()} r={0.015} rot={[-0.25, 0, 0]} />
				{[-0.03, 0, 0.03].map((x, i) => <R key={i} p={[x, 0.27, -0.03]} s={[0.022, 0.08, 0.03]} m={M.black()} r={0.008} rot={[-0.25, 0, 0]} />)}
			</group>
			<group position={[x0 + 1.6, 0.92, z + 0.12]} rotation={[0, 0.25, 0]}>
				{/* cutting board + bread */}
				<R p={[0, 0.012, 0]} s={[0.42, 0.024, 0.26]} m={M.wood()} r={0.01} />
				<Ball p={[0.02, 0.07, 0]} r={0.08} s={[1.7, 0.8, 1]} m={pbr('#C98A4B', 0.8)} />
			</group>
			{/* hanging rail with mugs under the uppers */}
			<Cyl p={[rangeX + 1.05, 1.58, BACK + 0.06]} rt={0.008} h={1.1} m={M.brass()} rot={[0, 0, Math.PI / 2]} seg={10} />
			{['#2F80ED', '#F2C84B', '#E05A47', '#3DAA6B'].map((c, i) => <Mug key={i} p={[rangeX + 0.65 + i * 0.26, 1.44, BACK + 0.08]} c={c} rot={-Math.PI / 2} />)}
			{/* window over the sink */}
			<group position={[sinkX + 0.05, 1.75, BACK + 0.01]}>
				<R p={[0, 0, 0]} s={[0.84, 0.85, 0.05]} m={pbr('#F4F1EA', 0.5)} r={0.01} />
				<mesh position={[0, 0, 0.03]}>
					<planeGeometry args={[0.74, 0.75]} />
					<meshBasicMaterial color={mood === 'day' ? '#CFE8F7' : mood === 'evening' ? '#F6B67E' : '#26305A'} toneMapped={false} />
				</mesh>
				<R p={[0, 0, 0.04]} s={[0.03, 0.75, 0.02]} m={pbr('#F4F1EA', 0.5)} r={0.005} />
				<R p={[0, 0, 0.04]} s={[0.74, 0.03, 0.02]} m={pbr('#F4F1EA', 0.5)} r={0.005} />
				<R p={[0, -0.45, 0.07]} s={[0.9, 0.04, 0.14]} m={pbr('#F4F1EA', 0.5)} r={0.01} />
				<Leafy p={[0.3, -0.43, 0.07]} s={0.35} />
			</group>
		</group>
	);
};

/** Tall steel fridge with rounded corners, bar handles, a few magnets. */
const FridgeHD: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<R p={[0, 1.0, 0]} s={[0.9, 2.0, 0.72]} m={M.steel()} r={0.03} />
		<R p={[0, 1.38, 0.365]} s={[0.88, 0.012, 0.01]} m={M.darkSteel()} r={0.004} />
		<Cyl p={[-0.36, 1.68, 0.42]} rt={0.012} h={0.5} m={M.steel()} seg={10} />
		<Cyl p={[-0.36, 0.95, 0.42]} rt={0.012} h={0.7} m={M.steel()} seg={10} />
		{[['#F1C40F', 0.12, 1.65], ['#E74C3C', 0.22, 1.82], ['#2F80ED', 0.05, 1.86]].map(([c, x, y], i) => (
			<R key={i} p={[x as number, y as number, 0.366]} s={[0.1, 0.13, 0.008]} m={pbr(c as string, 0.5)} r={0.003} rot={[0, 0, (i - 1) * 0.12]} />
		))}
		<R p={[0.14, 1.72, 0.364]} s={[0.2, 0.26, 0.004]} m={pbr('#FBF8F1', 0.8)} r={0.002} rot={[0, 0, 0.05]} />
	</group>
);

/** Round table, four chairs, fruit bowl, vase; two warm pendants above. */
const Dining: React.FC<{p: Vec3; on: number}> = ({p, on}) => (
	<group position={p}>
		<mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={pbr('#B5483F', 0.95)} receiveShadow>
			<circleGeometry args={[1.25, 48]} />
		</mesh>
		<Cyl p={[0, 0.74, 0]} rt={0.62} h={0.05} m={M.wood()} seg={48} />
		<Cyl p={[0, 0.37, 0]} rt={0.06} h={0.7} m={M.woodDark()} seg={16} />
		<Cyl p={[0, 0.03, 0]} rt={0.3} rb={0.34} h={0.06} m={M.woodDark()} seg={32} />
		{[0.4, 2.0, 3.6, 5.2].map((a, i) => {
			const x = Math.sin(a) * 0.82;
			const z = Math.cos(a) * 0.82;
			return (
				<group key={i} position={[x, 0, z]} rotation={[0, a + Math.PI, 0]}>
					<R p={[0, 0.46, 0]} s={[0.42, 0.05, 0.42]} m={M.wood()} r={0.015} />
					{[-0.17, 0.17].flatMap((lx) => [-0.17, 0.17].map((lz) => <Cyl key={`${lx}${lz}`} p={[lx, 0.22, lz]} rt={0.018} rb={0.014} h={0.44} m={M.woodDark()} seg={10} />))}
					{[-0.17, -0.06, 0.06, 0.17].map((lx, j) => <Cyl key={j} p={[lx, 0.72, -0.19]} rt={0.012} h={0.5} m={M.woodDark()} seg={8} />)}
					<R p={[0, 0.96, -0.19]} s={[0.44, 0.07, 0.04]} m={M.wood()} r={0.015} />
				</group>
			);
		})}
		{/* fruit bowl */}
		<group position={[0.12, 0.765, -0.05]}>
			<Cyl p={[0, 0.05, 0]} rt={0.17} rb={0.08} h={0.1} m={M.ceramicW()} seg={28} />
			<Ball p={[-0.05, 0.12, 0]} r={0.055} m={pbr('#E74C3C', 0.35, 0, {clearcoat: 0.6})} />
			<Ball p={[0.06, 0.12, 0.04]} r={0.05} m={pbr('#F39C12', 0.5)} />
			<Ball p={[0.03, 0.12, -0.06]} r={0.05} m={pbr('#8BC34A', 0.35, 0, {clearcoat: 0.6})} />
			<Ball p={[0.0, 0.17, 0.0]} r={0.05} m={pbr('#E74C3C', 0.35, 0, {clearcoat: 0.6})} />
		</group>
		<group position={[-0.25, 0.765, 0.12]}>
			<Cyl p={[0, 0.1, 0]} rt={0.04} rb={0.06} h={0.2} m={pbr('#3B6E8F', 0.2, 0, {clearcoat: 1})} seg={20} />
			{[0, 1, 2, 3, 4].map((i) => (
				<group key={i}>
					<Cyl p={[Math.sin(i * 1.3) * 0.03, 0.3, Math.cos(i * 1.3) * 0.03]} rt={0.004} h={0.22} m={pbr('#3F8F4E', 0.6)} rot={[Math.cos(i * 1.3) * 0.2, 0, -Math.sin(i * 1.3) * 0.2]} seg={6} />
					<Ball p={[Math.sin(i * 1.3) * 0.055, 0.42, Math.cos(i * 1.3) * 0.055]} r={0.03} m={pbr(['#F7D44A', '#F28FAD', '#FFFFFF', '#F7D44A', '#F28FAD'][i]!, 0.6)} />
				</group>
			))}
		</group>
		{/* two dome pendants */}
		{[-0.35, 0.35].map((x, i) => (
			<group key={i} position={[x, 0, 0]}>
				<Cyl p={[0, (H + 1.85) / 2, 0]} rt={0.004} h={H - 1.85} m={M.black()} seg={6} />
				<mesh position={[0, 1.85, 0]} material={pbr('#1E1F22', 0.4, 0.3, {side: THREE.DoubleSide})} castShadow>
					<sphereGeometry args={[0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
				</mesh>
				<mesh position={[0, 1.82, 0]}>
					<sphereGeometry args={[0.045, 16, 12]} />
					<meshBasicMaterial color="#FFE2B0" toneMapped={false} />
				</mesh>
				<pointLight position={[0, 1.78, 0]} intensity={1.6 * on} distance={4.5} decay={1.6} color="#FFD29A" />
			</group>
		))}
	</group>
);

/** The detailed kitchen. Same footprint and hero spot as the stock Kitchen. */
export const KitchenHD: React.FC<{mood?: Mood; frame?: number}> = ({mood = 'evening', frame = 0}) => {
	const day = mood === 'day';
	const winColor = day ? '#E3F0FF' : mood === 'evening' ? '#FFB27A' : '#8FA2FF';
	const sinkX = -2.95 + 1.0;
	const winTarget = useMemo(() => {
		const o = new THREE.Object3D();
		o.position.set(sinkX + 0.6, 0.0, 0.6);
		o.updateMatrixWorld();
		return o;
	}, [sinkX]);
	return (
		<KeepSmooth>
			<RoomShell w={W} d={D} h={H} floor={tm('hd-floor', woodTex('#A87A52', 5, 4), 0.55)} wall={tm('hd-wall', speckTex('#EFE6D2', 0.03), 0.9)} trim="#F4F1EA" />
			<CounterRun x0={-2.95} x1={1.35} mood={mood} />
			<FridgeHD p={[1.92, 0, BACK + 0.4]} />
			<Dining p={[0.9, 0, 0.9]} on={day ? 0.6 : 1} />
			<WallClock p={[2.99, 2.4, -0.6]} r={[0, -Math.PI / 2, 0]} frame={frame} />
			{/* framed print on the right wall */}
			<group position={[2.98, 1.65, 0.7]} rotation={[0, -Math.PI / 2, 0]}>
				<R p={[0, 0, 0.02]} s={[0.7, 0.5, 0.035]} m={M.woodDark()} r={0.006} />
				<R p={[0, 0, 0.04]} s={[0.6, 0.4, 0.005]} m={pbr('#F6F1E6', 0.9)} r={0.002} />
				<R p={[0, -0.03, 0.045]} s={[0.46, 0.18, 0.005]} m={pbr('#81B29A', 0.8)} r={0.002} />
				<Ball p={[0.12, 0.09, 0.045]} r={0.05} s={[1, 1, 0.1]} m={pbr('#F2C84B', 0.8)} />
			</group>
			<Leafy p={[-2.55, 0, 1.55]} s={1.9} />
			{/* window daylight: a soft shadowed spot through the window + a faint light shaft */}
			<spotLight position={[sinkX + 0.05, 2.1, BACK + 0.15]} target={winTarget} angle={0.75} penumbra={0.9} intensity={day ? 14 : 6} distance={9} decay={1.5} color={winColor} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0005} />
			<primitive object={winTarget} />
			<mesh position={[sinkX + 0.2, 1.35, BACK + 0.9]} rotation={[-0.55, 0, 0]}>
				<planeGeometry args={[0.85, 1.9]} />
				<meshBasicMaterial color={winColor} transparent opacity={day ? 0.07 : 0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
			</mesh>
			{/* room fill so faces aren't lost in shadow */}
			<pointLight position={[0, 3.2, 1.6]} intensity={day ? 2.0 : 2.6} distance={12} decay={1.2} color="#FFE1BC" />
			<hemisphereLight args={[day ? '#DDEBFF' : '#FFD8B0', '#5A4636', day ? 0.35 : 0.25]} />
		</KeepSmooth>
	);
};
