/**
 * A big procedural CITY at real scale (metres): ~800 buildings merged into one draw call with tiled window
 * texture, raised sidewalk blocks, a park, an 8-lane highway along X at z = 0 with lane paint, median, verges,
 * trees and billboards, plus instanced highway TRAFFIC driven by distance (free-flow or jammed).
 * Downtown towers rise north of the highway (negative Z) so a camera on the highway looking -Z sees a skyline.
 * Use with <Stage3D {...CITY_STAGE}> and keep characters / hero props near the origin (shadow area).
 */
import React, {useMemo, useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Sign} from './Buildings3D';
import {POLISH} from './Style3D';
import type {Vec3} from './materials';
import {blockProps, buildingDetails, lotFill, newSink, parkDetails} from './CityDetails3D';

export const CITY_STAGE = {look: 'day' as const, sky: '#CFE6F5', floor: 0, lowPoly: true, fogNear: 160, fogFar: 1250, far: 6000, dim: 1, envIntensity: 0.6, polish: POLISH, avoid: true};
/** Night: dark sky + fog, dimmer key light. Pass night to <City> so windows / lamps glow. */
/** Golden hour: low warm sun, peach horizon haze, long warm light. Pass golden to <City>. One switch for a film look. */
export const CITY_GOLDEN = {...CITY_STAGE, sky: '#F2C9A0', fogNear: 120, fogFar: 1000, avoid: true, sun: {color: '#FFB46B', position: [-9, 4.5, 6] as Vec3, intensity: 2.7}, hemi: ['#FFE0C2', '#6E7A58', 0.85] as [string, string, number]};
export const CITY_NIGHT = {...CITY_STAGE, sky: '#141B33', fogNear: 120, fogFar: 900, dim: 0.35, envIntensity: 0.25};

const PITCH = 52; // block 40 + road 12
const BLOCK = 40;
const N = 8; // blocks -N..N each way
const HW = 17; // highway half-width (8 lanes + shoulders)
export const LANES = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((k) => s * (2.2 + 3.6 * k))); // z of each lane centre
const DOWNTOWN: [number, number] = [0, -170];
export const HIGHWAY_LEN = 1600;

const r = (s: string) => random(`city-${s}`);
const texCache = new Map<string, THREE.Texture>();
/** 4x4 window cells. kind 'day' = glass on white wall (tinted by vertex colour); 'night' = emissive map with ~half the windows lit. */
const winTex = (kind: 'day' | 'night') => {
	const hit = texCache.get(kind);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = kind === 'day' ? '#FFFFFF' : '#000000';
	g.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 4; i++)
		for (let j = 0; j < 4; j++) {
			const x = i * 64 + 12;
			const y = j * 64 + 14;
			if (kind === 'day') {
				const grad = g.createLinearGradient(0, y, 0, y + 36);
				grad.addColorStop(0, '#6A8AAA');
				grad.addColorStop(1, '#22344A');
				g.fillStyle = grad;
				g.fillRect(x, y, 40, 36);
				g.fillStyle = 'rgba(255,255,255,0.22)';
				g.fillRect(x + 2, y + 2, 9, 32);
				g.fillStyle = 'rgba(0,0,0,0.25)';
				g.fillRect(x - 2, y + 36, 44, 4);
				/* rain streaks under the sill */
				const sg = g.createLinearGradient(0, y + 40, 0, y + 40 + 10 + random(`st${i}${j}`) * 14);
				sg.addColorStop(0, 'rgba(70,60,50,0.22)');
				sg.addColorStop(1, 'rgba(70,60,50,0)');
				g.fillStyle = sg;
				g.fillRect(x + 4 + random(`sx${i}${j}`) * 20, y + 40, 6 + random(`sw${i}${j}`) * 10, 24);
			} else {
				const on = random(`win${i}-${j}`) < 0.55;
				g.fillStyle = on ? (random(`wc${i}${j}`) < 0.7 ? '#FFD58A' : '#BFE3FF') : '#0A0C10';
				g.fillRect(x, y, 40, 36);
			}
		}
	if (kind === 'day') {
		/* weathering blotches */
		for (let k = 0; k < 40; k++) {
			g.fillStyle = `rgba(80,68,55,${0.04 + random(`bl${k}`) * 0.06})`;
			g.beginPath();
			g.ellipse(random(`bx${k}`) * 256, random(`by${k}`) * 256, 6 + random(`br${k}`) * 26, 4 + random(`bq${k}`) * 16, 0, 0, Math.PI * 2);
			g.fill();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	texCache.set(kind, t);
	return t;
};
const noiseTex = (key: string, base: number, amt: number, rep: number) => {
	const hit = texCache.get(key);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	const img = g.createImageData(256, 256);
	for (let i = 0; i < 256 * 256; i++) {
		const v = base + (random(`${key}${i}`) - 0.5) * amt;
		img.data.set([v, v, v + 2, 255], i * 4);
	}
	g.putImageData(img, 0, 0);
	g.fillStyle = 'rgba(0,0,0,0.18)';
	for (let k = 0; k < 6; k++) g.fillRect(random(`${key}c${k}`) * 256, 0, 3 + random(`${key}w${k}`) * 5, 256);
	/* patched asphalt + cracks + oil stains */
	for (let k = 0; k < 5; k++) {
		g.fillStyle = `rgba(0,0,0,${0.08 + random(`${key}pa${k}`) * 0.1})`;
		g.fillRect(random(`${key}px${k}`) * 230, random(`${key}py${k}`) * 230, 20 + random(`${key}pw${k}`) * 50, 14 + random(`${key}ph${k}`) * 40);
	}
	g.strokeStyle = 'rgba(15,15,18,0.45)';
	g.lineWidth = 1.2;
	for (let k = 0; k < 9; k++) {
		let x = random(`${key}kx${k}`) * 256;
		let y = random(`${key}ky${k}`) * 256;
		g.beginPath();
		g.moveTo(x, y);
		for (let q = 0; q < 6; q++) {
			x += (random(`${key}k${k}${q}a`) - 0.5) * 30;
			y += 6 + random(`${key}k${k}${q}b`) * 12;
			g.lineTo(x, y);
		}
		g.stroke();
	}
	for (let k = 0; k < 8; k++) {
		g.fillStyle = 'rgba(10,10,14,0.12)';
		g.beginPath();
		g.ellipse(random(`${key}ox${k}`) * 256, random(`${key}oy${k}`) * 256, 5 + random(`${key}or${k}`) * 9, 3 + random(`${key}oq${k}`) * 6, 0, 0, Math.PI * 2);
		g.fill();
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(rep, rep);
	t.colorSpace = THREE.SRGBColorSpace;
	texCache.set(key, t);
	return t;
};

const PALETTE = ['#E8E1D4', '#D9C9B0', '#C9D3DC', '#B9C4CF', '#E3B98F', '#C98E6E', '#A9B8A8', '#F1E7CF', '#9FB3C8', '#D6D0C4'];

/** Box with storey-scaled side UVs (one window per 3.6 x 3.5 m cell, 4x4 cells per texture), darker base (fake AO),
 *  darker roof. plain = no windows (solid vertex colour). */
const bldgBox = (w: number, h: number, d: number, x: number, y0: number, z: number, tint: THREE.Color, plain = false) => {
	const g = new THREE.BoxGeometry(w, h, d);
	const uv = g.attributes.uv as THREE.BufferAttribute;
	const pos = g.attributes.position as THREE.BufferAttribute;
	const faces = [[d, h], [d, h], null, null, [w, h], [w, h]] as const;
	for (let f = 0; f < 6; f++) {
		for (let v = 0; v < 4; v++) {
			const i = f * 4 + v;
			const fs = faces[f];
			if (!fs || plain) uv.setXY(i, 0.01, 0.01);
			else uv.setXY(i, (uv.getX(i) * Math.max(1, Math.round(fs[0] / 3.6))) / 4, (uv.getY(i) * Math.max(1, Math.round(fs[1] / 3.5))) / 4);
		}
	}
	const col = new Float32Array(24 * 3);
	for (let i = 0; i < 24; i++) {
		const roof = i >= 8 && i < 12;
		const base = pos.getY(i) < 0 && !(i >= 8 && i < 16);
		const c = roof ? tint.clone().multiplyScalar(0.6) : base && h > 6 ? tint.clone().multiplyScalar(0.7) : tint;
		col.set([c.r, c.g, c.b], i * 3);
	}
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.translate(x, y0 + h / 2, z);
	return g;
};
/** Any geometry as a solid vertex-coloured piece (uv pinned to a wall texel) so it can merge with buildings/props. */
const solid = (g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, ry = 0) => {
	const gg = g.index ? g : g;
	const n = gg.attributes.position!.count;
	const c = new THREE.Color(color);
	const col = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
	gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
	const uv = new Float32Array(n * 2).fill(0.01);
	gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	if (ry) gg.rotateY(ry);
	gg.translate(x, y, z);
	return gg.index ? gg.toNonIndexed() : gg;
};
const AWN = ['#C0533A', '#3E7CB1', '#E0A93B', '#5B8C5A', '#8E5BA8', '#D98A6C', '#2E7D5B'];

type CityBuild = {buildings: THREE.BufferGeometry; props: THREE.BufferGeometry; heads: THREE.BufferGeometry; walks: THREE.BufferGeometry; paint: THREE.BufferGeometry; yellow: THREE.BufferGeometry; trees: Vec3[]; blocks: [number, number][]; beacons: THREE.BufferGeometry | null; parked: Vec3[]};
let CACHE: CityBuild | null = null;
const flat = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)))!;
const build = (): CityBuild => {
	if (CACHE) return CACHE;
	const bs: THREE.BufferGeometry[] = [];
	const ws: THREE.BufferGeometry[] = [];
	const props: THREE.BufferGeometry[] = [];
	const heads: THREE.BufferGeometry[] = [];
	const paint: THREE.BufferGeometry[] = [];
	const yellow: THREE.BufferGeometry[] = [];
	const trees: Vec3[] = [];
	const blocks: [number, number][] = [];
	/* city details (CityDetails3D): new props, lot fills and per-building details all merge into props / heads */
	const sink = newSink();
	const parked: Vec3[] = [];
	const lamp = (x: number, z: number, ry: number) => {
		props.push(solid(new THREE.CylinderGeometry(0.09, 0.13, 7, 6), '#2B3038', x, 3.5, z));
		const arm = new THREE.BoxGeometry(1.6, 0.12, 0.12);
		arm.translate(0.8, 0, 0);
		props.push(solid(arm, '#2B3038', x, 6.95, z, ry));
		const h = new THREE.BoxGeometry(0.7, 0.18, 0.4);
		h.translate(1.5, 0, 0);
		heads.push(solid(h, '#FFF4D6', x, 6.82, z, ry));
	};
	for (let i = -N; i <= N; i++)
		for (let j = -N; j <= N; j++) {
			if (j === 0) continue; // highway corridor
			const cx = i * PITCH;
			const cz = j * PITCH;
			const park = (i === 2 && j === 1) || (i === -3 && j === -2);
			ws.push(solid(new THREE.BoxGeometry(BLOCK, 0.18, BLOCK), park ? '#6FA85A' : '#C8C3B8', cx, 0.09, cz));
			if (Math.abs(i) <= 3 && Math.abs(j) <= 3 && !park) blocks.push([cx, cz]);
			const nearTown = Math.abs(cx) < 260 && Math.abs(cz) < 260;
			if (park) {
				parkDetails(sink, cx, cz, BLOCK);
				for (let k = 0; k < 14; k++) trees.push([cx + (r(`pt${i}${j}${k}x`) - 0.5) * 34, 0.18, cz + (r(`pt${i}${j}${k}z`) - 0.5) * 34]);
				continue;
			}
			/* corner lamps + crosswalks near the middle of town */
			if (nearTown) blockProps(sink, cx, cz, BLOCK, `${i},${j}`);
			if (nearTown) {
				lamp(cx + 19, cz + 19, -Math.PI / 4);
				lamp(cx - 19, cz - 19, (3 * Math.PI) / 4);
				const ix = cx + PITCH / 2;
				const iz = cz + PITCH / 2;
				if (Math.abs(iz) > 32 && j !== -1) {
					for (let k = -2; k <= 2; k++) {
						for (const [dx, dz, rot] of [[0, -7.5, 0], [0, 7.5, 0], [-7.5, 0, 1], [7.5, 0, 1]] as const) {
							const st = new THREE.BoxGeometry(0.55, 0.02, 2.6);
							if (rot) st.rotateY(Math.PI / 2);
							st.translate(ix + dx + (rot ? 0 : k * 1.1), 0.012, iz + dz + (rot ? k * 1.1 : 0));
							paint.push(st);
						}
					}
					/* traffic light on one corner */
					props.push(solid(new THREE.CylinderGeometry(0.1, 0.12, 5, 6), '#2B3038', ix - 6.5, 2.5, iz - 6.5));
					props.push(solid(new THREE.BoxGeometry(0.45, 1.2, 0.4), '#1E2228', ix - 6.5, 4.6, iz - 6.5));
					heads.push(solid(new THREE.BoxGeometry(0.2, 0.2, 0.05), '#3DDC84', ix - 6.5, 4.25, iz - 6.28));
					heads.push(solid(new THREE.BoxGeometry(0.2, 0.2, 0.05), '#FF4D4D', ix - 6.5, 4.95, iz - 6.28));
				}
			}
			const d = Math.hypot(cx - DOWNTOWN[0], cz - DOWNTOWN[1]);
			for (let a = 0; a < 2; a++)
				for (let b = 0; b < 2; b++) {
					const key = `${i},${j},${a},${b}`;
					const lx = cx + (a - 0.5) * 19;
					const lz = cz + (b - 0.5) * 19;
					if (r(`skip${key}`) < 0.06) {
						parked.push(...lotFill(sink, lx, lz, 16, 16, key));
						continue;
					}
					const w = 13 + r(`w${key}`) * 4;
					const dd = 13 + r(`d${key}`) * 4;
					const tall = Math.exp(-d / 140);
					const h = Math.max(8, (10 + 170 * tall * tall) * (0.45 + r(`h${key}`) * 0.9) + (Math.abs(j) === 1 ? -16 * tall : 0));
					const glass = h > 70 && r(`g${key}`) < 0.5;
					const tint = new THREE.Color(glass ? (r(`gc${key}`) < 0.5 ? '#8FB4D6' : '#7FA7B8') : PALETTE[Math.floor(r(`c${key}`) * PALETTE.length)]!);
					/* storefront: dark glass ground floor + coloured awnings on the street sides */
					const shop = h < 70 || r(`s${key}`) < 0.5;
					const y0 = shop ? 4.4 : 0.18;
					if (shop) {
						bs.push(bldgBox(w - 0.3, 4.22, dd - 0.3, lx, 0.18, lz, new THREE.Color('#2A3440'), true));
						const ac = AWN[Math.floor(r(`aw${key}`) * AWN.length)]!;
						const sz = b === 0 ? -1 : 1;
						props.push(solid(new THREE.BoxGeometry(w * 0.85, 0.22, 1.8), ac, lx, 3.7, lz + sz * (dd / 2 + 0.6)));
						const sx = a === 0 ? -1 : 1;
						props.push(solid(new THREE.BoxGeometry(1.8, 0.22, dd * 0.85), ac, lx + sx * (w / 2 + 0.6), 3.7, lz));
					}
					bs.push(bldgBox(w, h - (y0 - 0.18), dd, lx, y0, lz, tint));
					const top = 0.18 + h;
					buildingDetails(sink, {x: lx, z: lz, w, d: dd, top, shop, glass, sx: a === 0 ? -1 : 1, sz: b === 0 ? -1 : 1, tint: `#${tint.getHexString()}`, key}, Math.hypot(cx, cz) < 420);
					bs.push(bldgBox(w + 0.5, 0.7, dd + 0.5, lx, top, lz, tint.clone().multiplyScalar(0.78), true));
					if (h > 45) bs.push(bldgBox(w * 0.65, h * 0.18, dd * 0.65, lx, top, lz, tint.clone().multiplyScalar(0.92)));
					if (h > 90) bs.push(bldgBox(1.2, 14, 1.2, lx, top + h * 0.18, lz, new THREE.Color('#8A8F96'), true));
					/* roof clutter: AC units, a water tank on some mid-rises */
					for (let u = 0; u < 3; u++) if (r(`ac${key}${u}`) < 0.7) props.push(solid(new THREE.BoxGeometry(2.2, 1.3, 1.6), '#B9BEC6', lx + (r(`ax${key}${u}`) - 0.5) * (w - 4), top + 0.65 + 0.7, lz + (r(`az${key}${u}`) - 0.5) * (dd - 4)));
					if (h > 16 && h < 60 && r(`wt${key}`) < 0.45) {
						props.push(solid(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 10), '#8B5A35', lx + 2, top + 3.2, lz - 2));
						props.push(solid(new THREE.ConeGeometry(1.6, 1.0, 10), '#5E3B22', lx + 2, top + 5.0, lz - 2));
						props.push(solid(new THREE.BoxGeometry(2.4, 1.8, 2.4), '#3A3F47', lx + 2, top + 1.0, lz - 2));
					}
				}
		}
	/* highway paint: white lane dashes, solid yellow inner edges, white outer edges */
	for (const s of [-1, 1]) {
		for (const k of [1, 2, 3]) {
			const z = s * (0.4 + 3.6 * k);
			for (let x = -HIGHWAY_LEN / 2; x < HIGHWAY_LEN / 2; x += 12) {
				const g = new THREE.BoxGeometry(4, 0.02, 0.16);
				g.translate(x, 0.01, z);
				paint.push(g);
			}
		}
		const e = new THREE.BoxGeometry(HIGHWAY_LEN, 0.02, 0.2);
		e.translate(0, 0.01, s * 0.55);
		yellow.push(e);
		const o = new THREE.BoxGeometry(HIGHWAY_LEN, 0.02, 0.2);
		o.translate(0, 0.01, s * 15.2);
		paint.push(o);
		for (let x = -HIGHWAY_LEN / 2 + 10; x < HIGHWAY_LEN / 2; x += 36) if (!(s > 0 && x > -14 && x < 28)) lamp(x, s * 18.2, s > 0 ? Math.PI / 2 : -Math.PI / 2);
	}
	for (const s of [-1, 1]) for (let x = -HIGHWAY_LEN / 2; x < HIGHWAY_LEN / 2; x += 14) if (!(s > 0 && x > -14 && x < 28)) trees.push([x + r(`vt${s}${x}`) * 5, 0, s * (24 + r(`vz${s}${x}`) * 5)]);
	const clean = (gs: THREE.BufferGeometry[]) => {
		gs.forEach((g) => g.deleteAttribute('uv'));
		return flat(gs);
	};
	props.push(...sink.props);
	heads.push(...sink.heads);
	CACHE = {beacons: sink.beacons.length ? flat(sink.beacons) : null, parked, buildings: flat(bs), props: flat(props), heads: flat(heads), walks: flat(ws), paint: clean(paint), yellow: clean(yellow), trees, blocks};
	return CACHE;
};

const MATS = {
	asphalt: new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.95}),
	hwy: new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.92}),
	grass: new THREE.MeshStandardMaterial({color: '#7DAF6A', roughness: 1}),
	paint: new THREE.MeshStandardMaterial({color: '#F4F1EA', roughness: 0.7}),
	yellow: new THREE.MeshStandardMaterial({color: '#F2C230', roughness: 0.7}),
	concrete: new THREE.MeshStandardMaterial({color: '#BDB8AC', roughness: 0.9}),
	verts: new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.9}),
	trunk: new THREE.MeshStandardMaterial({color: '#6B4A2E', roughness: 1}),
	leaf: new THREE.MeshStandardMaterial({color: '#4E8F45', roughness: 1, flatShading: true}),
};

const Trees: React.FC<{pts: Vec3[]}> = ({pts}) => {
	const t = useRef<THREE.InstancedMesh>(null);
	const l = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		pts.forEach((p, i) => {
			const s = 0.8 + r(`ts${i}`) * 0.6;
			m.makeScale(s, s, s).setPosition(p[0], p[1] + 1.5 * s, p[2]);
			t.current!.setMatrixAt(i, m);
			m.makeScale(s, s * 1.15, s).setPosition(p[0], p[1] + 4.2 * s, p[2]);
			l.current!.setMatrixAt(i, m);
		});
		t.current!.instanceMatrix.needsUpdate = true;
		l.current!.instanceMatrix.needsUpdate = true;
	}, [pts]);
	return (
		<group>
			<instancedMesh ref={t} args={[undefined, undefined, pts.length]} material={MATS.trunk}>
				<cylinderGeometry args={[0.25, 0.35, 3, 6]} />
			</instancedMesh>
			<instancedMesh ref={l} args={[undefined, undefined, pts.length]} material={MATS.leaf}>
				<icosahedronGeometry args={[2.6, 0]} />
			</instancedMesh>
		</group>
	);
};

const CAR_COLS = ['#D9B23A', '#3E7CB1', '#C0392B', '#E9ECEF', '#2B2F36', '#5B8C5A', '#8E5BA8', '#E07B39', '#9AA3AD', '#F4F1EA'];
let CAR_GEO: THREE.BufferGeometry | null = null;
/** One merged low-poly car (body tinted per instance; glass, wheels, lights keep their own vertex colours). */
const carGeo = () => {
	if (CAR_GEO) return CAR_GEO;
	const parts: THREE.BufferGeometry[] = [];
	parts.push(solid(new THREE.BoxGeometry(4.4, 0.7, 1.9), '#FFFFFF', 0, 0.62, 0));
	parts.push(solid(new THREE.BoxGeometry(2.4, 0.62, 1.72), '#1B2430', -0.25, 1.28, 0));
	parts.push(solid(new THREE.BoxGeometry(2.2, 0.1, 1.6), '#FFFFFF', -0.25, 1.62, 0));
	parts.push(solid(new THREE.BoxGeometry(0.15, 0.5, 1.5), '#FFFFFF', -1.43, 1.28, 0));
	parts.push(solid(new THREE.BoxGeometry(4.5, 0.18, 1.95), '#2A2D33', 0, 0.3, 0));
	for (const sx of [-1.35, 1.35]) for (const sz of [-0.9, 0.9]) {
		const w = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 10);
		w.rotateX(Math.PI / 2);
		parts.push(solid(w, '#141414', sx, 0.36, sz));
	}
	for (const sz of [-0.62, 0.62]) {
		parts.push(solid(new THREE.BoxGeometry(0.06, 0.16, 0.38), '#FFF6C8', 2.21, 0.72, sz));
		parts.push(solid(new THREE.BoxGeometry(0.06, 0.16, 0.38), '#E0332B', -2.21, 0.72, sz));
	}
	CAR_GEO = flat(parts);
	return CAR_GEO;
};
const CAR_MAT = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.45, metalness: 0.25});
/**
 * Highway traffic. `dist` = metres every car has travelled (drive it from the frame: e.g. frame * 0.9);
 * `jam` 0..1 packs the cars bumper-to-bumper. `gap` hides instanced cars in an X range (where hero cars act).
 * `launch`: +X cars that pass this X fly up and away (spinning).
 */
export const Traffic: React.FC<{dist: number; jam?: number; gap?: [number, number]; lanes?: number[]; launch?: number}> = ({dist, jam = 0, gap, lanes = LANES, launch}) => {
	const spacing = 38 - 30.5 * jam;
	const per = Math.floor(HIGHWAY_LEN / spacing);
	const max = 8 * Math.floor(HIGHWAY_LEN / 7.5);
	const ref = useRef<THREE.InstancedMesh>(null);
	const geo = useMemo(() => carGeo(), []);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		const c = new THREE.Color();
		let n = 0;
		lanes.forEach((z, li) => {
			const dir = z > 0 ? 1 : -1;
			for (let k = 0; k < per; k++) {
				const off = k * spacing + r(`co${li}-${k}`) * spacing * (0.6 - 0.5 * jam);
				const x = ((off + dir * dist) % HIGHWAY_LEN + HIGHWAY_LEN) % HIGHWAY_LEN - HIGHWAY_LEN / 2;
				if (gap && x > gap[0] && x < gap[1]) continue;
				let y = 0;
				let roll = 0;
				if (launch !== undefined && dir > 0 && x > launch) {
					const u = (x - launch) / 140;
					if (u >= 1) continue;
					y = 160 * u - 30 * u * u;
					roll = u * 9;
				}
				m.makeRotationY(dir > 0 ? 0 : Math.PI).multiply(new THREE.Matrix4().makeRotationZ(roll)).setPosition(x, y, z);
				ref.current!.setMatrixAt(n, m);
				ref.current!.setColorAt(n, c.set(CAR_COLS[Math.floor(r(`cc${li}-${k}`) * CAR_COLS.length)]!));
				n++;
			}
		});
		ref.current!.count = n;
		ref.current!.instanceMatrix.needsUpdate = true;
		if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
	});
	return <instancedMesh ref={ref} args={[geo, CAR_MAT, max]} castShadow receiveShadow />;
};

/** Parked cars in the lots that CityDetails3D fills (static, one draw call). */
const ParkedCars: React.FC<{spots: Vec3[]}> = ({spots}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	const geo = useMemo(() => carGeo(), []);
	useLayoutEffect(() => {
		if (!ref.current || !spots.length) return;
		const m = new THREE.Matrix4();
		const col = new THREE.Color();
		spots.forEach((p, i) => {
			m.makeRotationY(Math.PI / 2 + (r(`pk${i}`) < 0.5 ? 0 : Math.PI)).setPosition(p[0], p[1], p[2]);
			ref.current!.setMatrixAt(i, m);
			ref.current!.setColorAt(i, col.set(CAR_COLS[Math.floor(r(`pkc${i}`) * CAR_COLS.length)]!));
		});
		ref.current.instanceMatrix.needsUpdate = true;
		if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
	}, [spots]);
	return spots.length ? <instancedMesh ref={ref} args={[geo, CAR_MAT, spots.length]} castShadow receiveShadow /> : null;
};

/* ───────── people walking round the downtown blocks ───────── */
const PED_COLS = ['#F5C518', '#3E7CB1', '#C0392B', '#5B8C5A', '#8E5BA8', '#E07B39', '#F4F1EA', '#2B2F36', '#D98A6C'];
const Pedestrians: React.FC<{blocks: [number, number][]; frame: number}> = ({blocks, frame}) => {
	const body = useRef<THREE.InstancedMesh>(null);
	const head = useRef<THREE.InstancedMesh>(null);
	const per = 7;
	const n = blocks.length * per;
	const geo = useMemo(() => flat([solid(new THREE.BoxGeometry(0.5, 0.75, 0.32), '#FFFFFF', 0, 1.15, 0), solid(new THREE.BoxGeometry(0.42, 0.8, 0.28), '#2E3A55', 0, 0.4, 0)]), []);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		const c = new THREE.Color();
		const side = BLOCK - 3; // walk a square just inside the kerb
		blocks.forEach(([bx, bz], bi) => {
			for (let k = 0; k < per; k++) {
				const i = bi * per + k;
				const dir = r(`pd${i}`) < 0.5 ? 1 : -1;
				let s = (r(`ps${i}`) * 4 * side + dir * frame * 0.045) % (4 * side);
				if (s < 0) s += 4 * side;
				const e = Math.floor(s / side);
				const t = s - e * side - side / 2;
				const h = side / 2;
				const [x, z, yaw] = e === 0 ? [t, -h, 0] : e === 1 ? [h, t, -Math.PI / 2] : e === 2 ? [-t, h, Math.PI] : [-h, -t, Math.PI / 2];
				const bob = Math.abs(Math.sin(frame * 0.35 + i)) * 0.06;
				m.makeRotationY(yaw + (dir < 0 ? Math.PI : 0)).setPosition(bx + x, 0.18 + bob, bz + z);
				body.current!.setMatrixAt(i, m);
				body.current!.setColorAt(i, c.set(PED_COLS[Math.floor(r(`pc${i}`) * PED_COLS.length)]!));
				m.makeRotationY(0).setPosition(bx + x, 1.82 + bob, bz + z);
				head.current!.setMatrixAt(i, m);
			}
		});
		body.current!.instanceMatrix.needsUpdate = true;
		head.current!.instanceMatrix.needsUpdate = true;
		if (body.current!.instanceColor) body.current!.instanceColor.needsUpdate = true;
	});
	return (
		<group>
			<instancedMesh ref={body} args={[geo, MATS.verts, n]} castShadow />
			<instancedMesh ref={head} args={[undefined, undefined, n]}>
				<boxGeometry args={[0.34, 0.36, 0.34]} />
				<meshStandardMaterial color="#E8B48A" roughness={0.8} />
			</instancedMesh>
		</group>
	);
};

/* ───────── sky dome + drifting clouds ───────── */
const SkyDome: React.FC<{night: boolean; frame: number; golden?: boolean}> = ({night, frame, golden}) => {
	const mat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}},
				vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
				fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vp; void main(){ float k = pow(clamp(vp.y,0.0,1.0),0.55); gl_FragColor = vec4(mix(hor, top, k),1.0); }',
			}),
		[],
	);
	mat.uniforms.top!.value.set(night ? '#05081A' : golden ? '#5C78B8' : '#3F8FD8');
	mat.uniforms.hor!.value.set(night ? '#1E2A4A' : golden ? '#FFC07E' : '#D6ECF8');
	const clouds = useRef<THREE.InstancedMesh>(null);
	const cmat = useMemo(() => new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 1, flatShading: true, fog: false, emissive: '#B8C8DA', emissiveIntensity: 0.35}), []);
	cmat.emissive.set(golden ? '#FF9F7A' : '#B8C8DA');
	cmat.color.set(golden ? '#FFE3CC' : '#FFFFFF');
	useLayoutEffect(() => {
		if (!clouds.current) return;
		const m = new THREE.Matrix4();
		for (let i = 0; i < 46; i++) {
			const a = r(`cl${i}`) * Math.PI * 2;
			const d = 900 + r(`cd${i}`) * 1900;
			const s = 40 + r(`cs${i}`) * 70;
			m.makeScale(s * 2.2, s * 0.45, s).setPosition(Math.cos(a) * d + frame * 0.6, 320 + r(`ch${i}`) * 260, Math.sin(a) * d);
			clouds.current!.setMatrixAt(i, m);
		}
		clouds.current!.instanceMatrix.needsUpdate = true;
	});
	return (
		<group>
			<mesh material={mat} renderOrder={-1}>
				<sphereGeometry args={[5000, 24, 12]} />
			</mesh>
			{night ? null : (
				<instancedMesh ref={clouds} args={[undefined, cmat, 46]}>
					<icosahedronGeometry args={[1, 1]} />
				</instancedMesh>
			)}
		</group>
	);
};

const Billboard: React.FC<{p: Vec3; text: string; bg: string; fg?: string; rot?: number}> = ({p, text, bg, fg = '#111111', rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		{[-4, 4].map((x) => (
			<mesh key={x} position={[x, 5, 0]} material={MATS.concrete}>
				<boxGeometry args={[0.6, 10, 0.6]} />
			</mesh>
		))}
		<mesh position={[0, 12.5, -0.2]}>
			<boxGeometry args={[14, 5.5, 0.3]} />
			<meshStandardMaterial color={bg} />
		</mesh>
		<Sign p={[0, 12.5, 0.0]} w={13} h={4.6} text={text} lit opts={{fg, bg: 'transparent', face: 'sans', weight: 900, size: Math.min(130, Math.round(1000 / Math.max(6, text.length)))}} res={256} />
	</group>
);

/** The whole city + highway + sky. Add <Traffic> separately (it changes per frame). */
export const City: React.FC<{billboards?: boolean; frame?: number; night?: boolean; people?: boolean; golden?: boolean}> = ({billboards = true, frame = 0, night = false, people = true, golden = false}) => {
	const c = build();
	const beaconMat = useMemo(() => new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.5, emissive: new THREE.Color('#FF2A1F'), emissiveIntensity: 0}), []);
	beaconMat.emissiveIntensity = (night ? 2.2 : 0.6) * (Math.sin(frame * 0.21) > 0.2 ? 1 : 0.15);
	const bm = useMemo(() => new THREE.MeshStandardMaterial({map: winTex('day'), vertexColors: true, roughness: 0.7, emissiveMap: winTex('night'), emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0}), []);
	bm.emissiveIntensity = night ? 2.4 : 0;
	bm.color.set(night ? '#3A4052' : golden ? '#FFE9D2' : '#FFFFFF');
	MATS.verts.color.set(night ? '#5A6070' : '#FFFFFF');
	MATS.grass.color.set(night ? '#2E4A2A' : '#7DAF6A');
	MATS.leaf.color.set(night ? '#1F3A1C' : '#4E8F45');
	MATS.asphalt.color.set(night ? '#4A5060' : '#FFFFFF');
	MATS.hwy.color.set(night ? '#4A5060' : '#FFFFFF');
	const hm = useMemo(() => new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.5, emissive: new THREE.Color('#FFD58A'), emissiveIntensity: 0}), []);
	hm.emissiveIntensity = night ? 2 : 0.15;
	MATS.asphalt.map = noiseTex('asph', 92, 26, 220);
	MATS.hwy.map = noiseTex('hwy', 80, 22, 60);
	return (
		<group>
			<SkyDome night={night} frame={frame} golden={golden} />
			<directionalLight position={golden ? [-400, 110, 280] : [-400, 260, 300]} intensity={night ? 0.1 : golden ? 1.1 : 0.55} color={golden ? '#FFA860' : '#FFE2B8'} />
			<hemisphereLight args={[night ? '#22305A' : golden ? '#FFD2B0' : '#CFE6FF', night ? '#0A0C12' : '#8A7A62', night ? 0.25 : 0.35]} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={MATS.asphalt} receiveShadow>
				<planeGeometry args={[6000, 6000]} />
			</mesh>
			{/* highway deck, verges, median */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} material={MATS.hwy} receiveShadow>
				<planeGeometry args={[HIGHWAY_LEN, HW * 2]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, s * (HW + 7.5)]} material={MATS.grass} receiveShadow>
					<planeGeometry args={[HIGHWAY_LEN, 15]} />
				</mesh>
			))}
			<mesh position={[0, 0.45, 0]} material={MATS.concrete} castShadow receiveShadow>
				<boxGeometry args={[HIGHWAY_LEN, 0.9, 0.5]} />
			</mesh>
			<mesh geometry={c.paint} material={MATS.paint} />
			<mesh geometry={c.yellow} material={MATS.yellow} />
			<mesh geometry={c.walks} material={MATS.verts} receiveShadow />
			<mesh geometry={c.buildings} material={bm} receiveShadow />
			<mesh geometry={c.props} material={MATS.verts} receiveShadow />
			<mesh geometry={c.heads} material={hm} />
			{c.beacons ? <mesh geometry={c.beacons} material={beaconMat} /> : null}
			<ParkedCars spots={c.parked} />
			<Trees pts={c.trees} />
			{people ? <Pedestrians blocks={c.blocks} frame={frame} /> : null}
			{billboards ? (
				<group>
					<Billboard p={[-60, 0, -27]} text="CHEW BANK" bg="#FFD400" />
					<Billboard p={[70, 0, -28]} text="GOAT GUM" bg="#3DDC84" />
					<Billboard p={[150, 0, 27]} rot={Math.PI} text="NEED A LOAN? ASK A GOAT" bg="#FF6B6B" fg="#FFFFFF" />
				</group>
			) : null}
		</group>
	);
};

/* ───────── camera helpers ───────── */
export type Cam = {p: Vec3; t: Vec3; fov: number};
const L = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({p: [L(a.p[0], b.p[0], k), L(a.p[1], b.p[1], k), L(a.p[2], b.p[2], k)], t: [L(a.t[0], b.t[0], k), L(a.t[1], b.t[1], k), L(a.t[2], b.t[2], k)], fov: L(a.fov, b.fov, k)});
/** Orbit around `c` at radius/height, angle in radians (0 = camera on +Z side). */
export const orbit = (c: Vec3, radius: number, height: number, ang: number, fov = 45, lookY = 1.2): Cam => ({p: [c[0] + Math.sin(ang) * radius, c[1] + height, c[2] + Math.cos(ang) * radius], t: [c[0], c[1] + lookY, c[2]], fov});
/** Drone fly-in: from high above/behind down to a close cam, with an eased arc (k 0..1). */
export const flyIn = (from: Cam, to: Cam, k: number): Cam => {
	const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
	const m = mixCam(from, to, e);
	return {...m, p: [m.p[0], m.p[1] + Math.sin(Math.PI * e) * 0.15 * Math.abs(from.p[1] - to.p[1]), m.p[2]]};
};

/**
 * AUTO-FRAMING: a camera that fits every subject in a 9:16 frame.
 * subjects: points to keep in shot (feet positions; `tall` adds their height). yaw: which side the camera sits on
 * (0 = +Z side, PI/2 = +X side). pitch: degrees above horizontal. pad > 1 adds breathing room.
 * avoid: optional obstacles [x, z, radius]; the camera slides along its yaw arc (up to ±40°) to clear them.
 */
export const frameShot = (
	subjects: Vec3[],
	o: {yaw?: number; pitch?: number; fov?: number; pad?: number; tall?: number; aspect?: number; avoid?: [number, number, number][]} = {},
): Cam => {
	const {yaw = 0, pitch = 10, fov = 46, pad = 1.2, tall = 1.8, aspect = 9 / 16, avoid = []} = o;
	const cx = subjects.reduce((a, p) => a + p[0], 0) / subjects.length;
	const cz = subjects.reduce((a, p) => a + p[2], 0) / subjects.length;
	const cy = subjects.reduce((a, p) => a + p[1], 0) / subjects.length + tall * 0.55;
	const rad = Math.max(0.6, ...subjects.map((p) => Math.hypot(p[0] - cx, p[2] - cz))) + 0.5;
	const v = (fov * Math.PI) / 180;
	const h = 2 * Math.atan(Math.tan(v / 2) * aspect);
	const dist = Math.max((rad * pad) / Math.tan(h / 2), ((tall * 0.75 + 0.4) * pad) / Math.tan(v / 2));
	const pr = (pitch * Math.PI) / 180;
	const at = (yw: number): Vec3 => [cx + Math.sin(yw) * Math.cos(pr) * dist, cy + Math.sin(pr) * dist, cz + Math.cos(yw) * Math.cos(pr) * dist];
	const blocked = (p: Vec3) =>
		avoid.some(([ox, oz, or]) => {
			/* distance from obstacle to the camera->centre segment (XZ) */
			const dx = cx - p[0];
			const dz = cz - p[2];
			const L = dx * dx + dz * dz;
			const t = Math.max(0, Math.min(1, ((ox - p[0]) * dx + (oz - p[2]) * dz) / L));
			return Math.hypot(p[0] + t * dx - ox, p[2] + t * dz - oz) < or;
		});
	let best = at(yaw);
	for (let k = 0; k <= 8 && blocked(best); k++) {
		const tryA = at(yaw + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10 * Math.PI) / 180);
		if (!blocked(tryA)) best = tryA;
	}
	return {p: best, t: [cx, cy, cz], fov};
};
