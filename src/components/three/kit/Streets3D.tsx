/**
 * LOOK OVERHAUL step 5: streets and city life at street level (docs/LOOK_OVERHAUL.md section 6A-6D, items 24-53).
 * Human scale, 1 unit = 1 m. A street runs along X: road centred on z = 0, sidewalks either side, building fronts on
 * the far kerb face +Z (towards the usual camera). Everything is a pure function of the frame with fixed seeds.
 *
 * 6A light:     CitySky (gradient dome), SunDisc, GlassGlint, LightPool (lamp / window spill on the ground), cityGrade
 * 6B buildings: FACADE_COLORS (12), facadeTexture (brick, concrete, glass, plaster with day windows or 40 % lit night
 *               windows), Storefront (awning, sign, glass, shelves, door), RoofKit, FireEscape, Balcony, WindowAC,
 *               Drainpipe, StreetBuilding (all of it in one line), BuildingRow, JOKE_SHOPS
 * 6C streets:   Road, Sidewalk, Crosswalk, lightPhase + TrafficLight, WalkSignal, StopSign, StreetNameSign,
 *               StreetBench, RecycleBin, NewspaperBox, Hydrant, BikeRack, ParkingMeter, Bollard, PhoneBooth, BusStop,
 *               PlanterTree, Bush, FlowerBox, GrassStrip, PolesAndWires, ParkedCars, Van (delivery / food / police /
 *               ambulance / fire / garbage / ice cream / bus), StreetLight, Leaves, PaperCup, HoleBarrier, Scaffolding
 * 6D life:      SidewalkLife (walkers both ways, phones, bags, dogs, joggers, kids), StreetTraffic (stops at red, goes on
 *               green, simulated from frame 0 so it never jumps), DeliveryScooter, Clouds, Plane, Helicopter, Blimp,
 *               SpinningSign, ManholeSteam, VendorFlip, streetMoment (freeze, stare, run, cheer, turn together)
 *
 * All opt-in: nothing here changes an existing episode.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, mc, shade, Car} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Character, mixPose, POSES, type Hair, type Pose} from './Characters3D';
import {Pigeons} from './CityLife';
import {Flag} from './PhysicsPlus';
import {FacadeDetails, RoofDetails} from './CityDetails3D';
import {crowdPose, gait, GESTURES, idlePose, Steam} from './Moves3D';
import type {GradeName} from './Look3D';
import {clamp01, type Vec3} from './materials';

const FPS = 30;
const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
const pick = <T,>(arr: readonly T[], seed: string, i: number): T => arr[Math.floor(rnd(seed, i) * arr.length) % arr.length]!;
const Cyl: React.FC<{p: Vec3; r?: Vec3; rt: number; rb?: number; h: number; c?: string; m?: THREE.Material; seg?: number; shadow?: boolean}> = ({p, r, rt, rb, h, c = '#888', m, seg = 16, shadow = true}) => (
	<mesh position={p} rotation={r} castShadow={shadow} receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);
const Ball: React.FC<{p: Vec3; r: number; c?: string; m?: THREE.Material; s?: Vec3}> = ({p, r, c = '#888', m, s}) => (
	<mesh position={p} scale={s} castShadow receiveShadow material={m ?? mc(c)}>
		<sphereGeometry args={[r, 14, 10]} />
	</mesh>
);
/** A lit material (emissive), cached by quantised strength so no material is rebuilt per frame. */
const lit = (c: string, k = 1) => mc(c, 0.5, c, Math.round(clamp01(k) * 20) / 10);

/* ═════════════════ 6A colour and light ═════════════════ */
export type CityTime = 'morning' | 'midday' | 'golden' | 'night';
/** The grade for each time of day (6A 29): morning pink-orange, midday saturated, golden orange, night navy. */
export const cityGrade = (time: CityTime): GradeName => (time === 'morning' ? 'morning' : time === 'midday' ? 'midday' : time === 'golden' ? 'golden' : 'cityNight');
const SKIES: Record<CityTime, [string, string]> = {
	morning: ['#8FB4E0', '#F6D2C0'],
	midday: ['#4A9BE8', '#CFE8F7'],
	golden: ['#6E8FC8', '#F7C890'],
	night: ['#0B1230', '#2A3358'],
};
const skyTexCache = new Map<string, THREE.Texture>();
const skyTex = (top: string, bottom: string) => {
	const key = top + bottom;
	const hit = skyTexCache.get(key);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = 4;
	c.height = 256;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 0, 256);
	grad.addColorStop(0, top);
	grad.addColorStop(0.62, bottom);
	grad.addColorStop(1, bottom);
	g.fillStyle = grad;
	g.fillRect(0, 0, 4, 256);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	skyTexCache.set(key, t);
	return t;
};
/** Sky gradient dome (6A 24): rich blue overhead fading to a pale horizon. Big inverted sphere around the camera area. */
export const CitySky: React.FC<{time?: CityTime; radius?: number; center?: Vec3}> = ({time = 'midday', radius = 400, center = [0, 0, 0]}) => {
	const [top, bottom] = SKIES[time];
	return (
		<mesh position={center}>
			<sphereGeometry args={[radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2 + 0.15]} />
			<meshBasicMaterial map={skyTex(top, bottom)} side={THREE.BackSide} fog={false} toneMapped={false} depthWrite={false} />
		</mesh>
	);
};
/** The sun (6A 25) as a soft disc in the sky at about 35° up, golden; place it behind the key light's direction. */
export const SunDisc: React.FC<{dir?: Vec3; dist?: number; time?: CityTime}> = ({dir = [-0.6, 0.57, -0.56], dist = 300, time = 'midday'}) =>
	time === 'night' ? null : (
		<mesh position={[dir[0] * dist, dir[1] * dist, dir[2] * dist]}>
			<sphereGeometry args={[time === 'golden' ? 14 : 9, 20, 14]} />
			<meshBasicMaterial color={time === 'golden' ? '#FFC77A' : '#FFF0D0'} fog={false} toneMapped={false} />
		</mesh>
	);
const radialTexCache = new Map<string, THREE.Texture>();
const radialTex = (c: string) => {
	const hit = radialTexCache.get(c);
	if (hit) return hit;
	const cv = document.createElement('canvas');
	cv.width = cv.height = 128;
	const g = cv.getContext('2d')!;
	const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grad.addColorStop(0, c);
	grad.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 128, 128);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	radialTexCache.set(c, t);
	return t;
};
/** A pool of light on the ground (6A 30): under a street lamp, a headlight beam or shop-window spill. No real light. */
export const LightPool: React.FC<{p: Vec3; size?: [number, number]; color?: string; strength?: number; r?: number}> = ({p, size = [4, 4], color = 'rgba(255,196,120,0.75)', strength = 1, r = 0}) => (
	<mesh position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, r]} renderOrder={2}>
		<planeGeometry args={size} />
		<meshBasicMaterial map={radialTex(color)} transparent opacity={strength} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
	</mesh>
);
/** Sun glints on glass towers (6A 31): small bright stars that swell and fade as the camera moves (smooth, 20+ frames). */
export const GlassGlint: React.FC<{p: Vec3; frame: number; at?: number; size?: number}> = ({p, frame, at = 0, size = 1.2}) => {
	const t = (frame - at) / 40;
	const k = Math.max(0, Math.sin(Math.PI * clamp01(t)));
	if (k <= 0.01) return null;
	return (
		<group position={p} scale={size * (0.4 + 0.6 * k)}>
			{[0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].map((a, i) => (
				<mesh key={i} rotation={[0, 0, a]}>
					<planeGeometry args={[i < 2 ? 1 : 0.55, 0.05]} />
					<meshBasicMaterial color="#FFFBEA" transparent opacity={k} toneMapped={false} depthWrite={false} />
				</mesh>
			))}
		</group>
	);
};

/* ═════════════════ 6B buildings ═════════════════ */
/** The 12 facade colours (6B 32). */
export const FACADE_COLORS = {
	brick: '#B5533C',
	terracotta: '#C9734F',
	mint: '#A8D8C0',
	cream: '#EFE4C8',
	sky: '#9CC6E8',
	mustard: '#D9A93A',
	salmon: '#E89B86',
	sage: '#A3B58E',
	lavender: '#B7A6D6',
	grey: '#9EA3A8',
	navy: '#3B4A6B',
	sand: '#D8C49C',
} as const;
const FACADE_LIST = Object.values(FACADE_COLORS);
/** Joke shop names (6B 39). Each Short adds its own. */
export const JOKE_SHOPS = ['LOANS 4 GOATS', 'BROKE BURGER', 'BANK OF NOPE', 'GYM (CLOSED)', 'PAWN TO BE WILD', 'CRYPTO CAVE', 'CASH-ISH', 'DEBT & BREAKFAST', 'SPEND-O-MART', 'NO REFUNDS', 'HAY & HAY', 'COUPON KINGDOM'] as const;
export type WallKind = 'brick' | 'concrete' | 'glass' | 'plaster';

const facadeCache = new Map<string, {map: THREE.Texture; emissive: THREE.Texture | null}>();
/**
 * One facade as a texture (6B 35-38): wall pattern plus a window grid. By day windows have curtains open or shut,
 * blinds half down, a plant or a person; at night about 40 % are lit in mixed warm and cool colours.
 */
export const facadeTexture = (o: {wall: WallKind; color: string; cols: number; rows: number; night?: boolean; seed?: string; glass?: string}) => {
	const night = !!o.night;
	const key = JSON.stringify([o.wall, o.color, o.cols, o.rows, night, o.seed, o.glass]);
	const hit = facadeCache.get(key);
	if (hit) return hit;
	const W = 512;
	const H = Math.max(256, Math.min(1024, Math.round((W * o.rows) / o.cols / 0.9)));
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const g = c.getContext('2d')!;
	const e = night ? document.createElement('canvas') : null;
	if (e) {
		e.width = W;
		e.height = H;
	}
	const eg = e?.getContext('2d') ?? null;
	if (eg) {
		eg.fillStyle = '#000';
		eg.fillRect(0, 0, W, H);
	}
	const seed = o.seed ?? 'f';
	const base = o.wall === 'glass' ? (o.glass ?? '#4F86A8') : o.color;
	g.fillStyle = base;
	g.fillRect(0, 0, W, H);
	// wall pattern
	if (o.wall === 'brick') {
		g.strokeStyle = 'rgba(60,30,20,0.28)';
		g.lineWidth = 1.5;
		const bh = 9;
		for (let y = 0, row = 0; y < H; y += bh, row++) {
			g.beginPath();
			g.moveTo(0, y);
			g.lineTo(W, y);
			g.stroke();
			for (let x = row % 2 ? 0 : 14; x < W; x += 28) {
				g.beginPath();
				g.moveTo(x, y);
				g.lineTo(x, y + bh);
				g.stroke();
			}
		}
		// a few shaded bricks
		for (let i = 0; i < 160; i++) {
			g.fillStyle = `rgba(${rnd(seed, i) > 0.5 ? '255,255,255' : '0,0,0'},0.07)`;
			g.fillRect(Math.floor(rnd(seed, i + 900) * 19) * 28 + (i % 2) * 14, Math.floor(rnd(seed, i + 400) * (H / 9)) * 9, 27, 8);
		}
	} else if (o.wall === 'concrete') {
		g.strokeStyle = 'rgba(0,0,0,0.16)';
		g.lineWidth = 2;
		for (let x = 0; x <= W; x += W / (o.cols * 2)) {
			g.beginPath();
			g.moveTo(x, 0);
			g.lineTo(x, H);
			g.stroke();
		}
		for (let y = 0; y <= H; y += H / (o.rows * 2)) {
			g.beginPath();
			g.moveTo(0, y);
			g.lineTo(W, y);
			g.stroke();
		}
	} else if (o.wall === 'plaster') {
		for (let i = 0; i < 300; i++) {
			g.fillStyle = `rgba(0,0,0,${0.02 + rnd(seed, i) * 0.03})`;
			g.fillRect(rnd(seed, i + 1) * W, rnd(seed, i + 2) * H, 6 + rnd(seed, i + 3) * 18, 3 + rnd(seed, i + 4) * 8);
		}
	}
	const cw = W / o.cols;
	const ch = H / o.rows;
	const curtains = ['#E6C35C', '#C75B5B', '#6F9FD8', '#F2EEE4', '#8DBF8B', '#C9A0DC'];
	for (let r = 0; r < o.rows; r++)
		for (let col = 0; col < o.cols; col++) {
			const i = r * o.cols + col;
			const glassWall = o.wall === 'glass';
			const x = col * cw + (glassWall ? 2 : cw * 0.2);
			const y = r * ch + (glassWall ? 2 : ch * 0.18);
			const w = glassWall ? cw - 4 : cw * 0.6;
			const h = glassWall ? ch - 4 : ch * 0.58;
			// sill and lintel (6B 35)
			if (!glassWall) {
				g.fillStyle = 'rgba(255,255,255,0.35)';
				g.fillRect(x - 4, y + h, w + 8, 5);
				g.fillStyle = 'rgba(0,0,0,0.12)';
				g.fillRect(x - 3, y - 4, w + 6, 4);
			}
			if (night) {
				const on = rnd(seed, i + 50) < 0.4;
				g.fillStyle = on ? '#2A2418' : '#141A26';
				g.fillRect(x, y, w, h);
				if (on && eg) {
					const warm = rnd(seed, i + 70) < 0.65;
					const grad = eg.createLinearGradient(0, y, 0, y + h);
					grad.addColorStop(0, warm ? '#FFD9A0' : '#BFD8FF');
					grad.addColorStop(1, warm ? '#E89A4A' : '#7FA6E8');
					eg.fillStyle = grad;
					eg.fillRect(x, y, w, h);
					if (rnd(seed, i + 90) < 0.3) {
						eg.fillStyle = 'rgba(0,0,0,0.55)';
						eg.fillRect(x + w * 0.35, y + h * 0.35, w * 0.25, h * 0.65); // a person against the light
					}
				}
			} else {
				const grad = g.createLinearGradient(0, y, 0, y + h);
				grad.addColorStop(0, glassWall ? shade(base, 1.35) : '#9EC3DE');
				grad.addColorStop(1, glassWall ? shade(base, 0.7) : '#3E5A78');
				g.fillStyle = grad;
				g.fillRect(x, y, w, h);
				g.fillStyle = 'rgba(255,255,255,0.25)';
				g.fillRect(x + w * 0.08, y + 2, w * 0.12, h - 4); // reflection streak
				const v = rnd(seed, i + 30);
				if (!glassWall) {
					if (v < 0.25) {
						const cc = pick(curtains, seed, i + 31);
						g.fillStyle = cc;
						g.fillRect(x, y, w * 0.22, h);
						g.fillRect(x + w * 0.78, y, w * 0.22, h);
					} else if (v < 0.4) {
						g.fillStyle = pick(curtains, seed, i + 32);
						g.fillRect(x, y, w, h); // curtains shut
						g.fillStyle = 'rgba(0,0,0,0.12)';
						g.fillRect(x + w / 2 - 1, y, 2, h);
					} else if (v < 0.58) {
						g.fillStyle = '#E9E3D6';
						const down = 0.3 + rnd(seed, i + 33) * 0.4;
						g.fillRect(x, y, w, h * down);
						g.fillStyle = 'rgba(0,0,0,0.12)';
						for (let k = 4; k < h * down; k += 5) g.fillRect(x, y + k, w, 1);
					} else if (v < 0.68) {
						g.fillStyle = '#4E8A3E';
						g.beginPath();
						g.ellipse(x + w * 0.3, y + h * 0.85, w * 0.16, h * 0.2, 0, 0, Math.PI * 2);
						g.fill();
					} else if (v < 0.72) {
						g.fillStyle = 'rgba(20,20,30,0.6)';
						g.fillRect(x + w * 0.4, y + h * 0.35, w * 0.22, h * 0.65);
						g.beginPath();
						g.arc(x + w * 0.51, y + h * 0.28, w * 0.09, 0, Math.PI * 2);
						g.fill();
					}
				}
			}
			if (glassWall) {
				g.fillStyle = 'rgba(30,35,45,0.8)';
				g.fillRect(col * cw, r * ch, cw, 2);
				g.fillRect(col * cw, r * ch, 2, ch);
			}
		}
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	map.anisotropy = 8;
	let emissive: THREE.Texture | null = null;
	if (e) {
		emissive = new THREE.CanvasTexture(e);
		emissive.colorSpace = THREE.SRGBColorSpace;
	}
	const out = {map, emissive};
	facadeCache.set(key, out);
	return out;
};
const facadeMatCache = new Map<string, THREE.MeshStandardMaterial>();
export const facadeMat = (o: Parameters<typeof facadeTexture>[0]) => {
	const key = JSON.stringify(o);
	let m = facadeMatCache.get(key);
	if (!m) {
		const t = facadeTexture(o);
		m = new THREE.MeshStandardMaterial({map: t.map, roughness: o.wall === 'glass' ? 0.15 : 0.85, metalness: o.wall === 'glass' ? 0.4 : 0, emissiveMap: t.emissive ?? undefined, emissive: t.emissive ? new THREE.Color('#FFFFFF') : new THREE.Color('#000000'), emissiveIntensity: t.emissive ? 1.3 : 0});
		facadeMatCache.set(key, m);
	}
	return m;
};

const glassCache = new Map<string, THREE.MeshPhysicalMaterial>();
const shopGlass = (tint = '#BFDDEA') => {
	let m = glassCache.get(tint);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({color: tint, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false});
		glassCache.set(tint, m);
	}
	return m;
};
/**
 * Ground-floor shop (6B 33): a striped awning, a sign, a glass front with shelves of goods inside, a door frame.
 * Local front = +Z, origin at the middle of the front at pavement level.
 */
export const Storefront: React.FC<{w?: number; sign?: string; color?: string; awning?: string; night?: boolean; seed?: string; open?: boolean}> = ({w = 6, sign = 'SHOP', color = '#2E3440', awning = '#C0533A', night = false, seed = 'sf', open = true}) => {
	const h = 3.4;
	const stripes = Math.max(4, Math.round(w / 0.5));
	const goods = ['#E05A47', '#F2C14E', '#3E7CB1', '#5B8C5A', '#F2EEE6', '#8E5BA8'];
	return (
		<group>
			{/* frame and pillars */}
			<B p={[0, h + 0.15, 0.02]} s={[w, 0.3, 0.2]} c={shade(color, 0.9)} />
			<B p={[-w / 2 + 0.12, h / 2, 0.02]} s={[0.24, h, 0.24]} c={color} />
			<B p={[w / 2 - 0.12, h / 2, 0.02]} s={[0.24, h, 0.24]} c={color} />
			<B p={[0, 0.3, 0.02]} s={[w, 0.6, 0.18]} c={shade(color, 0.8)} />
			{/* the shop inside */}
			<B p={[0, h / 2, -1.6]} s={[w - 0.4, h, 0.1]} c={night ? '#5A4A3A' : '#E8E0D2'} shadow={false} />
			<B p={[0, 0.01, -0.8]} s={[w - 0.4, 0.02, 1.6]} c="#BBB2A4" shadow={false} />
			{[0.9, 1.6, 2.3].map((y, si) => (
				<group key={si}>
					<B p={[-w * 0.15, y, -1.45]} s={[w * 0.55, 0.04, 0.3]} c="#7A6A58" shadow={false} />
					{Array.from({length: Math.round(w * 1.6)}, (_, k) => (
						<B key={k} p={[-w * 0.15 - w * 0.26 + k * 0.32, y + 0.13, -1.45]} s={[0.22, 0.22 + rnd(seed, k + si * 30) * 0.12, 0.18]} c={pick(goods, seed, k * 3 + si)} shadow={false} />
					))}
				</group>
			))}
			{night ? <pointLight position={[0, 2.6, -0.8]} color="#FFE2B8" intensity={3} distance={6} decay={1.6} /> : null}
			{/* glass front and door */}
			<mesh position={[-0.6, 0.6 + (h - 0.6) / 2, 0.04]} material={shopGlass()}>
				<planeGeometry args={[w - 2.4, h - 0.6]} />
			</mesh>
			<B p={[w / 2 - 1.05, h / 2, 0.05]} s={[1.3, h, 0.06]} c={shade(color, 1.2)} />
			<mesh position={[w / 2 - 1.05, h / 2 - 0.05, 0.09]} material={shopGlass('#CFE6F0')}>
				<planeGeometry args={[1.0, h - 0.4]} />
			</mesh>
			<B p={[w / 2 - 0.7, 1.1, 0.12]} s={[0.04, 0.4, 0.04]} c="#C9CDD2" />
			{open ? <Sign p={[w / 2 - 1.05, 1.9, 0.1]} w={0.5} h={0.18} text="OPEN" opts={{fg: '#FFFFFF', bg: '#2E9E5B', face: 'sans', weight: 900}} lit={night} /> : null}
			{/* awning: striped, sloping out */}
			<group position={[0, h - 0.2, 0.15]} rotation={[0.45, 0, 0]}>
				{Array.from({length: stripes}, (_, k) => (
					<B key={k} p={[-w / 2 + (w / stripes) * (k + 0.5), 0, 0.6]} s={[w / stripes + 0.002, 0.04, 1.2]} c={k % 2 ? '#F4EFE6' : awning} />
				))}
				{Array.from({length: stripes}, (_, k) => (
					<B key={`v${k}`} p={[-w / 2 + (w / stripes) * (k + 0.5), -0.12, 1.2]} s={[w / stripes + 0.002, 0.24, 0.03]} c={k % 2 ? '#F4EFE6' : awning} />
				))}
			</group>
			{/* sign board above */}
			<Sign p={[0, h + 0.75, 0.12]} w={Math.min(w - 0.4, 0.42 * sign.length + 0.6)} h={0.7} text={sign} opts={{fg: '#FFFFFF', bg: color, face: 'sans', weight: 900}} lit={night} res={96} />
			{night ? <LightPool p={[0, 0, 1.6]} size={[w * 1.1, 3]} color="rgba(255,214,150,0.7)" strength={0.8} /> : null}
		</group>
	);
};
/** Roof clutter (6B 34): AC units, vents, antennas, a dish, a roof door, railings, and optionally solar panels or a helipad. */
export const RoofKit: React.FC<{w: number; d: number; frame?: number; seed?: string; solar?: boolean; helipad?: boolean; pigeons?: boolean; railing?: boolean}> = ({w, d, frame = 0, seed = 'roof', solar = false, helipad = false, pigeons = false, railing = true}) => (
	<group>
		{/* parapet trim */}
		<B p={[0, 0.15, d / 2 - 0.1]} s={[w, 0.3, 0.2]} c="#8E8A84" />
		<B p={[0, 0.15, -d / 2 + 0.1]} s={[w, 0.3, 0.2]} c="#8E8A84" />
		<B p={[w / 2 - 0.1, 0.15, 0]} s={[0.2, 0.3, d]} c="#8E8A84" />
		<B p={[-w / 2 + 0.1, 0.15, 0]} s={[0.2, 0.3, d]} c="#8E8A84" />
		{Array.from({length: 1 + Math.floor(rnd(seed, 1) * 3)}, (_, i) => (
			<group key={i} position={[-w / 2 + 1 + rnd(seed, i + 10) * (w - 2), 0, -d / 2 + 1 + rnd(seed, i + 20) * (d - 2)]}>
				<B p={[0, 0.45, 0]} s={[1.0, 0.9, 0.8]} c="#BFC3C7" />
				<Cyl p={[0, 0.91, 0]} rt={0.3} h={0.04} c="#555B62" />
				<mesh position={[0, 0.93, 0]} rotation={[0, frame * 0.12 + i, 0]}>
					<boxGeometry args={[0.5, 0.02, 0.07]} />
					<meshStandardMaterial color="#2A2E33" />
				</mesh>
			</group>
		))}
		<Cyl p={[w * 0.2, 0.35, d * 0.25]} rt={0.12} h={0.7} c="#9BA0A6" />
		<Cyl p={[w * 0.2, 0.72, d * 0.25]} rt={0.16} rb={0.12} h={0.06} c="#9BA0A6" />
		<Cyl p={[-w * 0.3, 1.2, -d * 0.3]} rt={0.025} h={2.4} c="#5A5F66" />
		{[0.6, 1.2, 1.8].map((y) => (
			<B key={y} p={[-w * 0.3, y + 0.4, -d * 0.3]} s={[0.6 - y * 0.15, 0.02, 0.02]} c="#5A5F66" />
		))}
		<group position={[w * 0.32, 0.6, -d * 0.28]} rotation={[0.6, -0.6, 0]}>
			<Ball p={[0, 0, 0]} r={0.35} s={[1, 1, 0.35]} c="#E8E8E8" />
			<Cyl p={[0, 0, 0.2]} rt={0.02} h={0.4} r={[Math.PI / 2, 0, 0]} c="#888" />
		</group>
		{/* roof door hut */}
		<B p={[-w / 2 + 1.0, 1.1, d / 2 - 1.2]} s={[1.4, 2.2, 1.4]} c="#A8A29A" />
		<B p={[-w / 2 + 1.0, 0.95, d / 2 - 0.49]} s={[0.8, 1.9, 0.04]} c="#5A4A3A" />
		{railing
			? [-1, 1].map((s) => (
					<group key={s}>
						<B p={[0, 1.05, s * (d / 2 - 0.1)]} s={[w, 0.05, 0.05]} c="#4A4F56" />
						{Array.from({length: Math.max(2, Math.round(w / 1.2))}, (_, k) => (
							<B key={k} p={[-w / 2 + 0.1 + (k * (w - 0.2)) / Math.max(1, Math.round(w / 1.2) - 1), 0.7, s * (d / 2 - 0.1)]} s={[0.05, 0.7, 0.05]} c="#4A4F56" />
						))}
					</group>
				))
			: null}
		{solar
			? Array.from({length: 6}, (_, k) => (
					<group key={k} position={[-w * 0.15 + (k % 3) * 1.3, 0.5, -d * 0.05 + Math.floor(k / 3) * 1.1]} rotation={[-0.5, 0, 0]}>
						<B p={[0, 0, 0]} s={[1.2, 0.04, 0.9]} c="#1E3A6B" />
						<B p={[0, 0.025, 0]} s={[1.1, 0.01, 0.02]} c="#9FB6D8" shadow={false} />
					</group>
				))
			: null}
		{helipad ? (
			<group position={[0, 0.06, 0]}>
				<Cyl p={[0, 0, 0]} rt={Math.min(w, d) * 0.38} h={0.1} c="#3A3F46" seg={32} />
				<B p={[-0.5, 0.06, 0]} s={[0.25, 0.02, 1.6]} c="#F2EEE6" shadow={false} />
				<B p={[0.5, 0.06, 0]} s={[0.25, 0.02, 1.6]} c="#F2EEE6" shadow={false} />
				<B p={[0, 0.06, 0]} s={[1.0, 0.02, 0.25]} c="#F2EEE6" shadow={false} />
			</group>
		) : null}
		{pigeons ? <Pigeons center={[w * 0.1, 0.32, d / 2 - 0.1]} frame={frame} n={4} radius={0.8} /> : null}
	</group>
);
/** Fire escape (6B 35) on a brick front: a landing and rails at every floor, zig-zag ladders between. Front = +Z. */
export const FireEscape: React.FC<{floors: number; floorH?: number; w?: number; from?: number}> = ({floors, floorH = 3.2, w = 2.6, from = 1}) => (
	<group>
		{Array.from({length: floors - from}, (_, k) => {
			const y = (k + from) * floorH + 0.1;
			return (
				<group key={k} position={[0, y, 0.55]}>
					<B p={[0, 0, 0]} s={[w, 0.05, 1.0]} c="#2E3238" />
					<B p={[0, 0.9, 0.48]} s={[w, 0.05, 0.05]} c="#2E3238" />
					<B p={[-w / 2, 0.45, 0]} s={[0.05, 0.9, 1.0]} c="#2E3238" />
					<B p={[w / 2, 0.45, 0]} s={[0.05, 0.9, 1.0]} c="#2E3238" />
					{Array.from({length: 8}, (_, j) => (
						<B key={j} p={[-w / 2 + (j + 0.5) * (w / 8), 0.45, 0.48]} s={[0.03, 0.9, 0.03]} c="#2E3238" />
					))}
					{/* ladder down to the floor below */}
					<group position={[k % 2 ? w * 0.2 : -w * 0.2, -floorH / 2, 0.1]} rotation={[0, 0, k % 2 ? 0.55 : -0.55]}>
						<B p={[-0.2, 0, 0]} s={[0.04, floorH * 1.05, 0.04]} c="#2E3238" />
						<B p={[0.2, 0, 0]} s={[0.04, floorH * 1.05, 0.04]} c="#2E3238" />
						{Array.from({length: 9}, (_, j) => (
							<B key={j} p={[0, -floorH / 2 + (j + 0.5) * (floorH / 9), 0]} s={[0.4, 0.03, 0.06]} c="#2E3238" />
						))}
					</group>
				</group>
			);
		})}
	</group>
);
/** A balcony with plants (6B 35). Front = +Z. */
export const Balcony: React.FC<{p: Vec3; w?: number; seed?: string}> = ({p, w = 1.8, seed = 'bal'}) => (
	<group position={p}>
		<B p={[0, 0, 0.45]} s={[w, 0.12, 0.9]} c="#D8D2C6" />
		<B p={[0, 0.5, 0.88]} s={[w, 0.04, 0.04]} c="#3A3F46" />
		{Array.from({length: Math.round(w / 0.15)}, (_, k) => (
			<B key={k} p={[-w / 2 + 0.08 + k * 0.15, 0.27, 0.88]} s={[0.02, 0.46, 0.02]} c="#3A3F46" />
		))}
		{Array.from({length: 2}, (_, k) => (
			<group key={k} position={[-w / 2 + 0.35 + k * (w - 0.7), 0.06, 0.5]}>
				<Cyl p={[0, 0.12, 0]} rt={0.14} rb={0.1} h={0.24} c="#C9734F" />
				<Ball p={[0, 0.38, 0]} r={0.2 + rnd(seed, k) * 0.08} c={k ? '#4E8A3E' : '#6BAA4F'} />
			</group>
		))}
	</group>
);
/** A window air conditioner box (6B 35) sticking out of a window. */
export const WindowAC: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0, 0.22]} s={[0.6, 0.38, 0.44]} c="#D9DADC" />
		{Array.from({length: 5}, (_, k) => (
			<B key={k} p={[0, -0.12 + k * 0.06, 0.445]} s={[0.5, 0.015, 0.01]} c="#8A8E94" shadow={false} />
		))}
		<B p={[0, -0.22, 0.12]} s={[0.5, 0.04, 0.3]} c="#9A9EA4" />
	</group>
);
/** A drainpipe down the corner (6B 35). */
export const Drainpipe: React.FC<{p: Vec3; h: number}> = ({p, h}) => (
	<group position={p}>
		<Cyl p={[0, h / 2, 0]} rt={0.06} h={h} c="#6F747A" seg={10} />
		{Array.from({length: Math.floor(h / 1.6)}, (_, k) => (
			<B key={k} p={[0, 0.8 + k * 1.6, -0.05]} s={[0.16, 0.05, 0.08]} c="#555A60" />
		))}
		<B p={[0, 0.12, 0.1]} s={[0.12, 0.08, 0.3]} c="#6F747A" />
	</group>
);
export type StreetBuildingProps = {
	p?: Vec3;
	r?: number;
	w?: number;
	d?: number;
	floors?: number;
	wall?: WallKind;
	color?: string;
	glass?: string;
	shop?: string | false;
	awning?: string;
	night?: boolean;
	frame?: number;
	seed?: string;
	fireEscape?: boolean;
	balconies?: boolean;
	acBoxes?: boolean;
	roof?: {solar?: boolean; helipad?: boolean; pigeons?: boolean} | false;
	/** Small details (CityDetails3D): wall lamps, house number, camera, meter box, flower boxes, shutters, blade sign,
	 *  dish, antenna, chimney, vents. On by default; false gives the older plain look. */
	details?: boolean;
	/** Draw a simple box instead (for far away, 6F 62). */
	far?: boolean;
};
const FLOOR_H = 3.2;
/**
 * A whole city building in one line (6B): coloured wall with brick, concrete, glass or plaster texture, window grid
 * (day curtains and blinds, 40 % lit at night), ledges between floors, a shop on the ground floor, a fire escape,
 * balconies, window AC boxes, a drainpipe and roof clutter. Front = +Z, origin at the middle of the front at pavement level.
 */
export const StreetBuilding: React.FC<StreetBuildingProps> = ({p = [0, 0, 0], r = 0, w = 8, d = 10, floors = 5, wall = 'brick', color = FACADE_COLORS.brick, glass, shop = 'SHOP', awning = '#C0533A', night = false, frame = 0, seed = 'sb', fireEscape, balconies, acBoxes = true, roof = {}, far = false, details = true}) => {
	const shopH = shop ? 4.2 : 0;
	const upper = floors - (shop ? 1 : 0);
	const h = shopH + upper * FLOOR_H;
	const cols = Math.max(2, Math.round(w / 2));
	const fm = facadeMat({wall, color, cols, rows: Math.max(1, upper), night, seed, glass});
	const side = mc(shade(wall === 'glass' ? (glass ?? '#4F86A8') : color, 0.82), 0.85);
	if (far) {
		return (
			<group position={p} rotation={[0, r, 0]}>
				<mesh position={[0, h / 2, -d / 2]} material={side} castShadow={false} receiveShadow>
					<boxGeometry args={[w, h, d]} />
				</mesh>
				<mesh position={[0, shopH + (upper * FLOOR_H) / 2, 0.01]} material={fm}>
					<planeGeometry args={[w, upper * FLOOR_H]} />
				</mesh>
			</group>
		);
	}
	const fe = fireEscape ?? (wall === 'brick' && rnd(seed, 3) < 0.6);
	const bal = balconies ?? (wall === 'plaster' && floors > 2);
	return (
		<group position={p} rotation={[0, r, 0]}>
			<mesh position={[0, h / 2, -d / 2]} material={side} castShadow receiveShadow>
				<boxGeometry args={[w, h, d]} />
			</mesh>
			{upper > 0 ? (
				<mesh position={[0, shopH + (upper * FLOOR_H) / 2, 0.01]} material={fm} receiveShadow>
					<planeGeometry args={[w, upper * FLOOR_H]} />
				</mesh>
			) : null}
			{/* ledges between floors and roof trim (6B 35) */}
			{wall !== 'glass'
				? Array.from({length: upper}, (_, k) => <B key={k} p={[0, shopH + k * FLOOR_H + 0.05, 0.08]} s={[w + 0.1, 0.12, 0.16]} c={shade(color, 1.12)} />)
				: null}
			<B p={[0, h + 0.12, 0.05]} s={[w + 0.3, 0.24, 0.3]} c={wall === 'glass' ? '#5C6470' : shade(color, 0.7)} />
			{shop ? (
				<group position={[0, 0, 0.02]}>
					<Storefront w={w - 0.4} sign={shop} awning={awning} color={wall === 'glass' ? '#2E3440' : shade(color, 0.45)} night={night} seed={seed} />
				</group>
			) : null}
			{fe && upper > 1 ? (
				<group position={[w * 0.18, shopH - FLOOR_H, 0]}>
					<FireEscape floors={upper + 1} from={1} />
				</group>
			) : null}
			{bal ? Array.from({length: upper}, (_, k) => (k % 2 ? null : <Balcony key={k} p={[-w * 0.22, shopH + k * FLOOR_H + 0.1, 0]} seed={`${seed}${k}`} />)) : null}
			{acBoxes && wall !== 'glass'
				? Array.from({length: upper * cols}, (_, i) =>
						rnd(seed, i + 300) < 0.18 ? <WindowAC key={i} p={[-w / 2 + (w / cols) * ((i % cols) + 0.5), shopH + Math.floor(i / cols) * FLOOR_H + FLOOR_H * 0.2, 0]} /> : null,
					)
				: null}
			{wall !== 'glass' ? <Drainpipe p={[w / 2 - 0.15, 0, 0.1]} h={h} /> : null}
			{details ? (
				<group position={[0, 0, 0.02]}>
					<FacadeDetails w={w} h={h} base={shopH} floors={wall === 'glass' ? 0 : upper} floorH={FLOOR_H} seed={`${seed}fd`} night={night} frame={frame} blade={shop ? undefined : false} door={shop ? w * 0.3 : 0} />
				</group>
			) : null}
			{details && roof ? (
				<group position={[0, h + 0.24, -d / 2]}>
					<RoofDetails w={w} d={d} seed={`${seed}rd`} frame={frame} night={night} />
				</group>
			) : null}
			{roof ? (
				<group position={[0, h, -d / 2]}>
					<RoofKit w={w} d={d} frame={frame} seed={seed} solar={roof.solar} helipad={roof.helipad} pigeons={roof.pigeons} />
				</group>
			) : null}
		</group>
	);
};
/** A row of street buildings along X (front = +Z), mixed colours, walls, heights and joke shops, seeded. */
export const BuildingRow: React.FC<{p?: Vec3; r?: number; len?: number; night?: boolean; frame?: number; seed?: string; minFloors?: number; maxFloors?: number; walls?: WallKind[]; shops?: readonly string[]; farFrom?: number}> = ({p = [0, 0, 0], r = 0, len = 60, night = false, frame = 0, seed = 'row', minFloors = 3, maxFloors = 7, walls = ['brick', 'plaster', 'concrete', 'brick', 'glass'], shops = JOKE_SHOPS, farFrom}) => {
	const items: Array<{x: number; w: number; i: number}> = [];
	let x = -len / 2;
	let i = 0;
	while (x < len / 2 - 3) {
		const w = Math.min(len / 2 - x, 6 + Math.round(rnd(seed, i) * 3) * 2);
		items.push({x: x + w / 2, w, i});
		x += w + 0.02;
		i++;
	}
	return (
		<group position={p} rotation={[0, r, 0]}>
			{items.map(({x: bx, w, i: k}) => {
				const wall = pick(walls, seed, k + 50);
				return (
					<StreetBuilding
						key={k}
						p={[bx, 0, 0]}
						w={w}
						d={10}
						floors={minFloors + Math.floor(rnd(seed, k + 70) * (maxFloors - minFloors + 1))}
						wall={wall}
						color={pick(FACADE_LIST, seed, k + 90)}
						glass={rnd(seed, k + 95) < 0.5 ? '#4F86A8' : '#5E9C8E'}
						shop={rnd(seed, k + 110) < 0.85 ? pick(shops, seed, k + 120) : false}
						awning={pick(['#C0533A', '#3E7CB1', '#2E8B57', '#E0A93B', '#8E5BA8'], seed, k + 130)}
						night={night}
						frame={frame}
						seed={`${seed}${k}`}
						roof={{pigeons: k % 4 === 1, solar: k % 5 === 2}}
						far={farFrom !== undefined && Math.abs(bx) > farFrom}
					/>
				);
			})}
		</group>
	);
};

/* ═════════════════ 6C streets ═════════════════ */
const roadCache = new Map<string, THREE.Texture>();
const roadTex = (lanes: number, bike: boolean, seed: string) => {
	const key = `${lanes}${bike}${seed}`;
	const hit = roadCache.get(key);
	if (hit) return hit;
	const W = 256;
	const H = 512;
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const g = c.getContext('2d')!;
	g.fillStyle = '#4A4D52';
	g.fillRect(0, 0, W, H);
	for (let i = 0; i < 900; i++) {
		g.fillStyle = `rgba(${rnd(seed, i) > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd(seed, i + 1) * 0.05})`;
		g.fillRect(rnd(seed, i + 2) * W, rnd(seed, i + 3) * H, 2, 2);
	}
	// asphalt patches
	for (let i = 0; i < 3; i++) {
		g.fillStyle = 'rgba(25,27,30,0.35)';
		g.fillRect(rnd(seed, i + 40) * W * 0.7, rnd(seed, i + 41) * H * 0.8, 40 + rnd(seed, i + 42) * 50, 30 + rnd(seed, i + 43) * 60);
	}
	// texture u runs across the road (v along it). centre double yellow, white dashes between lanes, bike lane edges
	const lane = W / lanes;
	g.fillStyle = '#E8C547';
	g.fillRect(W / 2 - 6, 0, 4, H);
	g.fillRect(W / 2 + 2, 0, 4, H);
	g.fillStyle = '#ECECE6';
	for (let k = 1; k < lanes; k++) {
		if (k === lanes / 2) continue;
		for (let y = 0; y < H; y += 128) g.fillRect(k * lane - 2, y, 4, 64);
	}
	if (bike) {
		g.fillRect(lane * 0.55, 0, 4, H);
		g.fillRect(W - lane * 0.55 - 4, 0, 4, H);
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = THREE.ClampToEdgeWrapping;
	t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = 16;
	roadCache.set(key, t);
	return t;
};
const roadMatCache = new Map<string, THREE.MeshStandardMaterial>();
/**
 * A road along X (6C 40): asphalt with grain and patches, double yellow centre line, white lane dashes, optional bike
 * lanes, manhole covers and kerb drains. Lane lines are drawn wide so they never shimmer (6F 64).
 */
export const Road: React.FC<{len?: number; width?: number; lanes?: number; bike?: boolean; seed?: string; manholes?: number}> = ({len = 80, width = 12, lanes = 4, bike = false, seed = 'road', manholes = 3}) => {
	const key = `${len}${width}${lanes}${bike}${seed}`;
	let m = roadMatCache.get(key);
	if (!m) {
		const t = roadTex(lanes, bike, seed).clone();
		t.needsUpdate = true;
		t.repeat.set(1, len / 16);
		m = new THREE.MeshStandardMaterial({map: t, roughness: 0.92});
		roadMatCache.set(key, m);
	}
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.002, 0]} material={m} receiveShadow>
				<planeGeometry args={[width, len]} />
			</mesh>
			{Array.from({length: manholes}, (_, i) => (
				<group key={i} position={[-len / 2 + ((i + 0.5) * len) / manholes, 0.008, (rnd(seed, i + 7) - 0.5) * width * 0.5]}>
					<Cyl p={[0, 0, 0]} rt={0.36} h={0.012} c="#33363B" seg={20} shadow={false} />
					{[-0.18, -0.06, 0.06, 0.18].map((z) => (
						<B key={z} p={[0, 0.007, z]} s={[0.5, 0.004, 0.03]} c="#26282C" shadow={false} />
					))}
				</group>
			))}
			{[-1, 1].map((s) =>
				Array.from({length: Math.floor(len / 20)}, (_, i) => (
					<group key={`${s}${i}`} position={[-len / 2 + 10 + i * 20, 0.006, s * (width / 2 - 0.25)]}>
						<B p={[0, 0, 0]} s={[0.8, 0.01, 0.4]} c="#2A2C30" shadow={false} />
						{Array.from({length: 6}, (_, k) => (
							<B key={k} p={[-0.3 + k * 0.12, 0.006, 0]} s={[0.04, 0.004, 0.32]} c="#55595F" shadow={false} />
						))}
					</group>
				)),
			)}
		</group>
	);
};
/** Painted road arrows and a stop line (6C 40) for one lane at x, travelling +X (dir 1) or -X (dir -1). */
export const LaneArrow: React.FC<{x: number; z: number; dir?: 1 | -1; stopLine?: boolean; laneW?: number}> = ({x, z, dir = 1, stopLine = true, laneW = 3}) => (
	<group position={[x, 0.007, z]} rotation={[0, dir === 1 ? 0 : Math.PI, 0]}>
		<B p={[-2.2, 0, 0]} s={[1.6, 0.004, 0.18]} c="#ECECE6" shadow={false} />
		<mesh position={[-1.15, 0, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
			<circleGeometry args={[0.42, 3]} />
			<meshStandardMaterial color="#ECECE6" />
		</mesh>
		{stopLine ? <B p={[0.2, 0, 0]} s={[0.4, 0.004, laneW - 0.2]} c="#ECECE6" shadow={false} /> : null}
	</group>
);
/** Crosswalk stripes across a road of `width` at x (6C 40). */
export const Crosswalk: React.FC<{x: number; width?: number; stripe?: number}> = ({x, width = 12, stripe = 0.5}) => (
	<group position={[x, 0.007, 0]}>
		{Array.from({length: Math.floor(width / (stripe * 2))}, (_, k) => (
			<B key={k} p={[0, 0, -width / 2 + stripe + k * stripe * 2]} s={[3, 0.004, stripe]} c="#EDEDE7" shadow={false} />
		))}
	</group>
);
const pavCache = new Map<string, THREE.MeshStandardMaterial>();
const pavMat = (seed: string, len: number, w: number) => {
	const key = `${seed}${len}${w}`;
	let m = pavCache.get(key);
	if (!m) {
		const W = 512;
		const H = Math.max(64, Math.round((512 * w) / len) * 4);
		const c = document.createElement('canvas');
		c.width = 512;
		c.height = 128;
		const g = c.getContext('2d')!;
		g.fillStyle = '#D8D3C9';
		g.fillRect(0, 0, 512, 128);
		g.strokeStyle = 'rgba(0,0,0,0.14)';
		g.lineWidth = 2;
		for (let x = 0; x <= 512; x += 32) {
			g.beginPath();
			g.moveTo(x, 0);
			g.lineTo(x, 128);
			g.stroke();
		}
		for (let y = 0; y <= 128; y += 32) {
			g.beginPath();
			g.moveTo(0, y);
			g.lineTo(512, y);
			g.stroke();
		}
		// cracks and gum spots (6C 41)
		for (let i = 0; i < 4; i++) {
			g.strokeStyle = 'rgba(60,55,50,0.35)';
			g.lineWidth = 1.2;
			g.beginPath();
			let px = rnd(seed, i) * 512;
			let py = rnd(seed, i + 1) * 128;
			g.moveTo(px, py);
			for (let k = 0; k < 5; k++) {
				px += (rnd(seed, i * 10 + k) - 0.5) * 20;
				py += (rnd(seed, i * 10 + k + 5) - 0.5) * 20;
				g.lineTo(px, py);
			}
			g.stroke();
		}
		for (let i = 0; i < 40; i++) {
			g.fillStyle = 'rgba(70,70,74,0.4)';
			g.beginPath();
			g.arc(rnd(seed, i + 50) * 512, rnd(seed, i + 60) * 128, 1.5 + rnd(seed, i + 70) * 1.5, 0, Math.PI * 2);
			g.fill();
		}
		void W;
		void H;
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(len / 8, w / 2);
		t.anisotropy = 8;
		m = new THREE.MeshStandardMaterial({map: t, roughness: 0.9});
		pavCache.set(key, m);
	}
	return m;
};
/** A sidewalk along X (6C 41): raised 15 cm, darker kerb edge, tile grid with cracks and gum, corner ramps with yellow tactile pads. */
export const Sidewalk: React.FC<{p?: Vec3; len?: number; w?: number; seed?: string; ramps?: number[]; kerbSide?: 1 | -1}> = ({p = [0, 0, 0], len = 80, w = 4, seed = 'pav', ramps = [], kerbSide = 1}) => (
	<group position={p}>
		<mesh position={[0, 0.075, 0]} material={pavMat(seed, len, w)} receiveShadow castShadow>
			<boxGeometry args={[len, 0.15, w]} />
		</mesh>
		<B p={[0, 0.076, kerbSide * (w / 2 - 0.1)]} s={[len + 0.002, 0.152, 0.22]} c="#A9A49B" />
		{ramps.map((x) => (
			<group key={x} position={[x, 0.153, kerbSide * (w / 2 - 0.45)]}>
				<B p={[0, 0, 0]} s={[1.4, 0.006, 0.6]} c="#E3C43B" shadow={false} />
				{Array.from({length: 24}, (_, k) => (
					<Cyl key={k} p={[-0.6 + (k % 8) * 0.17, 0.008, -0.2 + Math.floor(k / 8) * 0.2]} rt={0.03} h={0.012} c="#D4B42E" seg={6} shadow={false} />
				))}
			</group>
		))}
	</group>
);

/** Traffic light phase (6C 42): green, amber (3 s), red; each lamp fades in and out over 3 frames (no pops). */
export const lightPhase = (frame: number, o: {green?: number; amber?: number; red?: number; offset?: number} = {}) => {
	const g = (o.green ?? 6) * FPS;
	const a = (o.amber ?? 2) * FPS;
	const r = (o.red ?? 6) * FPS;
	const cyc = g + a + r;
	const t = (((frame + (o.offset ?? 0)) % cyc) + cyc) % cyc;
	const ramp = (from: number, to: number) => smooth((t - from) / 3) * (1 - smooth((t - to) / 3));
	const state: 'green' | 'amber' | 'red' = t < g ? 'green' : t < g + a ? 'amber' : 'red';
	return {state, green: Math.max(ramp(-3, g), smooth((t - cyc + 3) / 3)), amber: ramp(g, g + a), red: ramp(g + a, cyc - 3), t, cycle: cyc, walk: state === 'red'};
};
/** A traffic light on a pole with a mast arm (6C 42). The head faces +X (cars coming along -X... facing them). */
export const TrafficLight: React.FC<{p: Vec3; r?: number; frame: number; offset?: number; arm?: number}> = ({p, r = 0, frame, offset = 0, arm = 3}) => {
	const L = lightPhase(frame, {offset});
	return (
		<group position={p} rotation={[0, r, 0]}>
			<Cyl p={[0, 2.8, 0]} rt={0.09} rb={0.12} h={5.6} c="#3A3F46" seg={10} />
			<B p={[0, 5.4, -arm / 2]} s={[0.1, 0.1, arm]} c="#3A3F46" />
			<group position={[0, 4.9, -arm + 0.2]}>
				<B p={[0, 0, 0]} s={[0.36, 1.05, 0.32]} c="#232629" />
				{(['red', 'amber', 'green'] as const).map((c, k) => {
					const on = c === 'red' ? L.red : c === 'amber' ? L.amber : L.green;
					const col = c === 'red' ? '#FF3B2F' : c === 'amber' ? '#FFB020' : '#33DD66';
					return (
						<group key={c} position={[0.17, 0.32 - k * 0.32, 0]}>
							<mesh rotation={[0, Math.PI / 2, 0]} material={on > 0.05 ? lit(col, on) : mc(shade(col, 0.25), 0.4)}>
								<circleGeometry args={[0.11, 16]} />
							</mesh>
							<B p={[0.06, 0.1, 0]} s={[0.12, 0.02, 0.26]} c="#232629" />
						</group>
					);
				})}
			</group>
		</group>
	);
};
/** Walk / don't-walk signal (6C 42): white walker when the cars have red, orange hand otherwise. */
export const WalkSignal: React.FC<{p: Vec3; r?: number; frame: number; offset?: number}> = ({p, r = 0, frame, offset = 0}) => {
	const L = lightPhase(frame, {offset});
	const walk = L.red;
	return (
		<group position={p} rotation={[0, r, 0]}>
			<Cyl p={[0, 1.4, 0]} rt={0.05} h={2.8} c="#3A3F46" seg={8} />
			<B p={[0, 2.6, 0.1]} s={[0.36, 0.36, 0.18]} c="#232629" />
			<Sign p={[0, 2.6, 0.195]} w={0.3} h={0.3} text={walk > 0.5 ? 'WALK' : 'WAIT'} opts={{fg: walk > 0.5 ? '#F2F2F2' : '#FF8A2A', bg: '#111', face: 'sans', weight: 900}} lit />
		</group>
	);
};
export const StopSign: React.FC<{p: Vec3; r?: number}> = ({p, r = 0}) => (
	<group position={p} rotation={[0, r, 0]}>
		<Cyl p={[0, 1.2, 0]} rt={0.035} h={2.4} c="#9BA0A6" seg={8} />
		<mesh position={[0, 2.3, 0.04]} rotation={[0, 0, Math.PI / 8]}>
			<circleGeometry args={[0.38, 8]} />
			<meshStandardMaterial color="#C62828" />
		</mesh>
		<Sign p={[0, 2.3, 0.05]} w={0.6} h={0.22} text="STOP" opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
	</group>
);
export const StreetNameSign: React.FC<{p: Vec3; r?: number; a?: string; b?: string}> = ({p, r = 0, a = 'MAIN ST', b = 'GOAT AVE'}) => (
	<group position={p} rotation={[0, r, 0]}>
		<Cyl p={[0, 1.4, 0]} rt={0.035} h={2.8} c="#3A3F46" seg={8} />
		<Sign p={[0.5, 2.85, 0]} w={1.1} h={0.22} text={a} opts={{fg: '#FFFFFF', bg: '#1F6B3A', face: 'sans', weight: 800}} />
		<group rotation={[0, Math.PI / 2, 0]}>
			<Sign p={[0.5, 2.6, 0]} w={1.1} h={0.22} text={b} opts={{fg: '#FFFFFF', bg: '#1F6B3A', face: 'sans', weight: 800}} />
		</group>
	</group>
);

/* ── street furniture (6C 43) ── */
export const StreetBench: React.FC<{p: Vec3; r?: number; c?: string}> = ({p, r = 0, c = '#7A5434'}) => (
	<group position={p} rotation={[0, r, 0]}>
		{[0, 1, 2].map((k) => (
			<B key={k} p={[0, 0.45, -0.18 + k * 0.17]} s={[1.6, 0.05, 0.13]} c={c} />
		))}
		{[0, 1].map((k) => (
			<B key={`b${k}`} p={[0, 0.7 + k * 0.17, -0.28]} s={[1.6, 0.12, 0.04]} c={c} />
		))}
		{[-0.7, 0.7].map((x) => (
			<group key={x}>
				<B p={[x, 0.22, 0]} s={[0.06, 0.44, 0.5]} c="#2E3238" />
				<B p={[x, 0.6, -0.27]} s={[0.06, 0.4, 0.05]} c="#2E3238" />
			</group>
		))}
	</group>
);
export const RecycleBin: React.FC<{p: Vec3; c?: string}> = ({p, c = '#2E7BC4'}) => (
	<group position={p}>
		<Cyl p={[0, 0.45, 0]} rt={0.3} rb={0.27} h={0.9} c={c} />
		<Cyl p={[0, 0.92, 0]} rt={0.31} h={0.06} c={shade(c, 0.7)} />
		<Sign p={[0, 0.55, 0.3]} w={0.3} h={0.3} text="♻" opts={{fg: '#FFFFFF', face: 'sans'}} />
	</group>
);
export const NewspaperBox: React.FC<{p: Vec3; r?: number; c?: string; title?: string}> = ({p, r = 0, c = '#C0392B', title = 'DAILY GOAT'}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 0.55, 0]} s={[0.5, 0.7, 0.45]} c={c} />
		<B p={[0, 0.1, 0]} s={[0.08, 0.2, 0.08]} c="#333" />
		<B p={[0, 0.65, 0.23]} s={[0.4, 0.3, 0.01]} c="#E8E6E0" />
		<Sign p={[0, 0.83, 0.231]} w={0.42} h={0.1} text={title} opts={{fg: '#FFFFFF', bg: c, face: 'serif', weight: 900}} />
	</group>
);
export const Hydrant: React.FC<{p: Vec3; c?: string}> = ({p, c = '#D23A2A'}) => (
	<group position={p}>
		<Cyl p={[0, 0.3, 0]} rt={0.12} rb={0.14} h={0.6} c={c} />
		<Ball p={[0, 0.62, 0]} r={0.12} c={c} s={[1, 0.6, 1]} />
		<Cyl p={[0.15, 0.4, 0]} rt={0.05} h={0.1} r={[0, 0, Math.PI / 2]} c={shade(c, 0.8)} />
		<Cyl p={[-0.15, 0.4, 0]} rt={0.05} h={0.1} r={[0, 0, Math.PI / 2]} c={shade(c, 0.8)} />
		<Cyl p={[0, 0.4, 0.15]} rt={0.06} h={0.1} r={[Math.PI / 2, 0, 0]} c={shade(c, 0.8)} />
		<Cyl p={[0, 0.05, 0]} rt={0.18} h={0.1} c={shade(c, 0.75)} />
	</group>
);
export const Bike: React.FC<{p: Vec3; r?: number; c?: string}> = ({p, r = 0, c = '#2E8B57'}) => (
	<group position={p} rotation={[0, r, 0]}>
		{[-0.5, 0.5].map((x) => (
			<mesh key={x} position={[x, 0.34, 0]} castShadow>
				<torusGeometry args={[0.32, 0.025, 6, 20]} />
				<meshStandardMaterial color="#1A1A1A" />
			</mesh>
		))}
		<B p={[0, 0.55, 0]} s={[0.9, 0.04, 0.04]} c={c} r={[0, 0, 0.1]} />
		<B p={[-0.2, 0.45, 0]} s={[0.04, 0.4, 0.04]} c={c} r={[0, 0, -0.3]} />
		<B p={[0.35, 0.55, 0]} s={[0.04, 0.45, 0.04]} c={c} r={[0, 0, 0.35]} />
		<B p={[-0.25, 0.72, 0]} s={[0.2, 0.04, 0.08]} c="#222" />
		<B p={[0.42, 0.8, 0]} s={[0.04, 0.04, 0.4]} c="#333" />
	</group>
);
export const BikeRack: React.FC<{p: Vec3; r?: number; bikes?: number}> = ({p, r = 0, bikes = 2}) => (
	<group position={p} rotation={[0, r, 0]}>
		{Array.from({length: 4}, (_, k) => (
			<mesh key={k} position={[-0.9 + k * 0.6, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
				<torusGeometry args={[0.4, 0.03, 6, 16, Math.PI]} />
				<meshStandardMaterial color="#9BA0A6" metalness={0.6} roughness={0.35} />
			</mesh>
		))}
		{Array.from({length: bikes}, (_, k) => (
			<Bike key={k} p={[-0.9 + k * 1.2, 0, 0.12]} r={Math.PI / 2} c={['#2E8B57', '#C0392B', '#3E7CB1'][k % 3]} />
		))}
	</group>
);
export const ParkingMeter: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<Cyl p={[0, 0.55, 0]} rt={0.035} h={1.1} c="#5A5F66" seg={8} />
		<B p={[0, 1.2, 0]} s={[0.2, 0.3, 0.14]} c="#7A8088" />
		<B p={[0, 1.24, 0.072]} s={[0.12, 0.08, 0.01]} c="#9FE0B0" />
		<Ball p={[0, 1.37, 0]} r={0.1} c="#7A8088" s={[1, 0.5, 0.7]} />
	</group>
);
export const Bollard: React.FC<{p: Vec3; c?: string}> = ({p, c = '#3A3F46'}) => (
	<group position={p}>
		<Cyl p={[0, 0.45, 0]} rt={0.1} h={0.9} c={c} seg={12} />
		<B p={[0, 0.75, 0]} s={[0.21, 0.06, 0.21]} c="#E3C43B" shadow={false} />
	</group>
);
export const PhoneBooth: React.FC<{p: Vec3; r?: number; c?: string}> = ({p, r = 0, c = '#B83228'}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 1.2, 0]} s={[0.95, 2.4, 0.95]} c={c} />
		<mesh position={[0, 1.25, 0.48]} material={shopGlass('#DDEEF4')}>
			<planeGeometry args={[0.7, 1.7]} />
		</mesh>
		<B p={[0, 2.5, 0]} s={[1.05, 0.2, 1.05]} c={shade(c, 0.8)} />
		<Sign p={[0, 2.25, 0.481]} w={0.8} h={0.14} text="TELEPHONE" opts={{fg: '#FFFFFF', face: 'sans', weight: 800}} />
	</group>
);
/** Bus stop shelter with an ad poster and a route sign (6C 43). Front = +Z. */
export const BusStop: React.FC<{p: Vec3; r?: number; ad?: string; night?: boolean}> = ({p, r = 0, ad = 'GOAT INSURANCE', night = false}) => (
	<group position={p} rotation={[0, r, 0]}>
		<B p={[0, 2.4, 0]} s={[3.2, 0.1, 1.4]} c="#3A3F46" />
		{[-1.5, 1.5].map((x) => (
			<B key={x} p={[x, 1.2, -0.55]} s={[0.08, 2.4, 0.08]} c="#3A3F46" />
		))}
		<mesh position={[0, 1.3, -0.6]} material={shopGlass()}>
			<planeGeometry args={[3, 2]} />
		</mesh>
		<group position={[1.5, 1.3, -0.1]} rotation={[0, -Math.PI / 2, 0]}>
			<B p={[0, 0, 0]} s={[1.0, 1.8, 0.1]} c="#2E3238" />
			<Sign p={[0, 0, 0.06]} w={0.9} h={1.6} text={ad} opts={{fg: '#1A1A1A', bg: '#F2C14E', face: 'sans', weight: 900, size: 34}} lit={night} />
		</group>
		<B p={[0, 0.48, -0.35]} s={[2.4, 0.06, 0.4]} c="#8A9098" />
		<Cyl p={[-1.9, 1.4, 0.4]} rt={0.04} h={2.8} c="#5A5F66" seg={8} />
		<Sign p={[-1.9, 2.75, 0.43]} w={0.5} h={0.5} text="BUS" opts={{fg: '#FFFFFF', bg: '#1F5FA8', face: 'sans', weight: 900}} />
	</group>
);
/* ── green (6C 44) ── */
const GREENS = ['#4E8A3E', '#6BAA4F'];
/** A tree in a square planter: shape 0 round, 1 tall cone, 2 layered (6C 44). Sways gently. */
export const PlanterTree: React.FC<{p: Vec3; shape?: 0 | 1 | 2; green?: 0 | 1; frame?: number; scale?: number}> = ({p, shape = 0, green = 0, frame = 0, scale = 1}) => {
	const g = GREENS[green]!;
	const sway = Math.sin(frame * 0.03 + p[0]) * 0.02;
	return (
		<group position={p} scale={scale}>
			<B p={[0, 0.1, 0]} s={[1.1, 0.2, 1.1]} c="#8E8A84" />
			<B p={[0, 0.16, 0]} s={[0.95, 0.06, 0.95]} c="#5C4632" shadow={false} />
			<group rotation={[0, 0, sway]}>
				<Cyl p={[0, 1.3, 0]} rt={0.08} rb={0.11} h={2.4} c="#6B4A32" seg={8} />
				{shape === 0 ? (
					<>
						<Ball p={[0, 3.0, 0]} r={1.1} c={g} />
						<Ball p={[0.5, 2.7, 0.3]} r={0.7} c={shade(g, 1.1)} />
						<Ball p={[-0.5, 2.8, -0.2]} r={0.75} c={shade(g, 0.9)} />
					</>
				) : shape === 1 ? (
					<mesh position={[0, 3.3, 0]} castShadow material={mc(g)}>
						<coneGeometry args={[0.9, 3, 10]} />
					</mesh>
				) : (
					[0, 1, 2].map((k) => (
						<mesh key={k} position={[0, 2.4 + k * 0.7, 0]} castShadow material={mc(shade(g, 1 - k * 0.06))}>
							<cylinderGeometry args={[0.35 + (2 - k) * 0.25, 0.6 + (2 - k) * 0.3, 0.5, 10]} />
						</mesh>
					))
				)}
			</group>
		</group>
	);
};
export const Bush: React.FC<{p: Vec3; s?: number; green?: 0 | 1}> = ({p, s = 1, green = 0}) => (
	<group position={p} scale={s}>
		<Ball p={[0, 0.35, 0]} r={0.45} c={GREENS[green]} s={[1.3, 0.8, 1]} />
		<Ball p={[0.35, 0.3, 0.1]} r={0.3} c={shade(GREENS[green]!, 1.1)} />
	</group>
);
export const FlowerBox: React.FC<{p: Vec3; w?: number; seed?: string}> = ({p, w = 1.2, seed = 'fl'}) => (
	<group position={p}>
		<B p={[0, 0.12, 0]} s={[w, 0.24, 0.3]} c="#7A5434" />
		{Array.from({length: Math.round(w * 8)}, (_, k) => (
			<Ball key={k} p={[-w / 2 + 0.08 + k * 0.125, 0.3 + rnd(seed, k) * 0.06, (rnd(seed, k + 9) - 0.5) * 0.15]} r={0.05} c={pick(['#E05A8A', '#F2C14E', '#FFFFFF', '#C04040', '#8E5BA8'], seed, k + 20)} />
		))}
		<B p={[0, 0.25, 0]} s={[w - 0.05, 0.06, 0.25]} c="#4E8A3E" shadow={false} />
	</group>
);
export const GrassStrip: React.FC<{p: Vec3; len: number; w?: number}> = ({p, len, w = 1}) => (
	<B p={[p[0], p[1] + 0.155, p[2]]} s={[len, 0.02, w]} c="#6EA856" shadow={false} />
);
/** Telephone poles with sagging wires (6C 45). Wires are 3 cm tubes so they don't shimmer (6F 64). Along X. */
export const PolesAndWires: React.FC<{p?: Vec3; len?: number; gap?: number; wires?: number; sag?: number; frame?: number}> = ({p = [0, 0, 0], len = 60, gap = 15, wires = 3, sag = 0.6, frame = 0}) => {
	const n = Math.floor(len / gap) + 1;
	const geos = useMemo(() => {
		const out: THREE.TubeGeometry[] = [];
		for (let i = 0; i < n - 1; i++)
			for (let w = 0; w < wires; w++) {
				const x0 = -len / 2 + i * gap;
				const y = 7.2 - w * 0.4;
				const z = -0.7 + (w * 1.4) / Math.max(1, wires - 1);
				const pts: THREE.Vector3[] = [];
				for (let k = 0; k <= 12; k++) {
					const u = k / 12;
					pts.push(new THREE.Vector3(x0 + u * gap, y - sag * 4 * u * (1 - u), z));
				}
				out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.015, 4, false));
			}
		return out;
	}, [n, len, gap, wires, sag]);
	return (
		<group position={p}>
			{Array.from({length: n}, (_, i) => (
				<group key={i} position={[-len / 2 + i * gap, 0, 0]}>
					<Cyl p={[0, 3.8, 0]} rt={0.12} rb={0.15} h={7.6} c="#6B4A32" seg={8} />
					<B p={[0, 7.25, 0]} s={[0.12, 0.12, 1.8]} c="#5A4030" />
					{[-0.7, 0, 0.7].map((z) => (
						<Cyl key={z} p={[0, 7.35, z]} rt={0.04} h={0.12} c="#5A8C6A" seg={6} />
					))}
				</group>
			))}
			<group rotation={[0, 0, Math.sin(frame * 0.02) * 0.002]}>
				{geos.map((g, i) => (
					<mesh key={i} geometry={g} material={mc('#1E1F22', 0.6)} />
				))}
			</group>
		</group>
	);
};

/* ── vehicles (6C 46, 6D 50) ── */
export type VanKind = 'delivery' | 'food' | 'police' | 'ambulance' | 'fire' | 'garbage' | 'icecream' | 'bus' | 'taxi';
/**
 * A boxy street vehicle (front = +X, wheels on the ground): delivery van, food truck, police car, ambulance, fire
 * truck, garbage truck, ice cream truck, city bus or taxi. Emergency light bars alternate smoothly (no strobing).
 */
export const Van: React.FC<{p?: Vec3; r?: number; kind?: VanKind; frame?: number; sirens?: boolean; wheelSpin?: number; night?: boolean; label?: string}> = ({p = [0, 0, 0], r = 0, kind = 'delivery', frame = 0, sirens = false, wheelSpin = 0, night = false, label}) => {
	const spec = {
		delivery: {len: 5.2, h: 2.4, w: 2.0, body: '#F2EEE6', cab: '#F2EEE6', text: label ?? 'FAST-ISH DELIVERY', tc: '#C0533A'},
		food: {len: 5.6, h: 2.7, w: 2.1, body: '#E0A93B', cab: '#E0A93B', text: label ?? 'TACO DEBT', tc: '#3A2A1A'},
		police: {len: 4.6, h: 1.5, w: 1.8, body: '#F4F4F4', cab: '#1E2430', text: label ?? 'POLICE', tc: '#1E3A6B'},
		ambulance: {len: 5.6, h: 2.6, w: 2.1, body: '#F6F6F6', cab: '#F6F6F6', text: label ?? 'AMBULANCE', tc: '#C62828'},
		fire: {len: 8.0, h: 2.9, w: 2.4, body: '#C62828', cab: '#C62828', text: label ?? 'FIRE DEPT', tc: '#F2C14E'},
		garbage: {len: 7.0, h: 3.0, w: 2.4, body: '#3E7A4A', cab: '#E8E6E0', text: label ?? 'CITY WASTE', tc: '#FFFFFF'},
		icecream: {len: 5.2, h: 2.6, w: 2.0, body: '#F7C6D6', cab: '#BFE6F2', text: label ?? 'SCOOP DREAMS', tc: '#8E3B6B'},
		bus: {len: 11, h: 3.0, w: 2.5, body: '#E8B23A', cab: '#E8B23A', text: label ?? 'ROUTE 7 BANK ST', tc: '#1A1A1A'},
		taxi: {len: 4.6, h: 1.5, w: 1.8, body: '#F2C14E', cab: '#F2C14E', text: label ?? 'TAXI', tc: '#1A1A1A'},
	}[kind];
	const car = kind === 'police' || kind === 'taxi';
	const wr = kind === 'fire' || kind === 'garbage' || kind === 'bus' ? 0.5 : 0.36;
	const wheelsX = car ? [-1.35, 1.35] : kind === 'bus' ? [-3.8, 3.4] : [-spec.len * 0.32, spec.len * 0.3];
	const flash = (Math.sin(frame * 0.45) + 1) / 2; // about 2 flashes a second, smooth
	return (
		<group position={p} rotation={[0, r, 0]}>
			{car ? (
				<>
					<B p={[0, 0.65, 0]} s={[spec.len, 0.6, spec.w]} c={spec.body} />
					<B p={[-0.15, 1.15, 0]} s={[2.3, 0.5, spec.w - 0.15]} c={kind === 'police' ? '#1E2430' : spec.body} />
					<B p={[-0.15, 1.15, 0]} s={[2.15, 0.38, spec.w - 0.12]} c="#22303E" />
					{kind === 'police' ? <B p={[0, 0.66, 0]} s={[1.9, 0.62, spec.w + 0.01]} c="#1E2430" /> : null}
				</>
			) : (
				<>
					<B p={[-0.6, spec.h / 2 + 0.35, 0]} s={[spec.len - 1.4, spec.h, spec.w]} c={spec.body} />
					<B p={[spec.len / 2 - 0.75, (spec.h * 0.75) / 2 + 0.35, 0]} s={[1.5, spec.h * 0.75, spec.w]} c={spec.cab} />
					<B p={[spec.len / 2 - 0.2, spec.h * 0.58 + 0.35, 0]} s={[0.4, spec.h * 0.32, spec.w - 0.2]} c="#22303E" r={[0, 0, -0.25]} />
				</>
			)}
			{kind === 'bus'
				? Array.from({length: 7}, (_, k) => <B key={k} p={[-4.4 + k * 1.35, 2.2, spec.w / 2 + 0.005]} s={[1.15, 0.9, 0.02]} c="#2A3A4C" />)
				: null}
			{!car ? <Sign p={[-0.6, spec.h * 0.6 + 0.35, spec.w / 2 + 0.01]} w={Math.min(spec.len - 1.8, 0.32 * spec.text.length + 0.4)} h={0.5} text={spec.text} opts={{fg: spec.tc, face: 'sans', weight: 900}} /> : <Sign p={[0.6, 0.72, spec.w / 2 + 0.01]} w={1.4} h={0.3} text={spec.text} opts={{fg: spec.tc, face: 'sans', weight: 900}} />}
			{kind === 'ambulance' ? <B p={[-0.6, 0.9, spec.w / 2 + 0.005]} s={[spec.len - 1.4, 0.18, 0.01]} c="#C62828" /> : null}
			{kind === 'food' ? (
				<>
					<B p={[-0.6, 1.9, spec.w / 2 + 0.01]} s={[2.4, 0.9, 0.02]} c="#2A2018" />
					<B p={[-0.6, 2.45, spec.w / 2 + 0.3]} s={[2.6, 0.06, 0.6]} c="#C0533A" r={[0.3, 0, 0]} />
				</>
			) : null}
			{kind === 'icecream' ? (
				<group position={[-0.6, spec.h + 0.55, 0]}>
					<mesh position={[0, 0.3, 0]} rotation={[Math.PI, 0, 0]} castShadow material={mc('#E0B270')}>
						<coneGeometry args={[0.25, 0.6, 12]} />
					</mesh>
					<Ball p={[0, 0.7, 0]} r={0.3} c="#F7C6D6" />
				</group>
			) : null}
			{kind === 'fire' ? (
				<group position={[-0.8, spec.h + 0.5, 0]}>
					{[-0.35, 0.35].map((z) => (
						<B key={z} p={[0, 0, z]} s={[5.6, 0.1, 0.1]} c="#C9CDD2" />
					))}
					{Array.from({length: 12}, (_, k) => (
						<B key={k} p={[-2.6 + k * 0.48, 0, 0]} s={[0.05, 0.06, 0.7]} c="#C9CDD2" />
					))}
				</group>
			) : null}
			{kind === 'garbage' ? <B p={[-spec.len / 2 + 0.35, 1.6, 0]} s={[0.7, 2.2, spec.w - 0.1]} c={shade(spec.body, 0.8)} /> : null}
			{kind === 'taxi' ? <Sign p={[-0.15, 1.55, 0]} w={0.6} h={0.2} r={[0, Math.PI / 2, 0]} text="TAXI" opts={{fg: '#1A1A1A', bg: '#FFF3C4', face: 'sans', weight: 900}} lit={night} /> : null}
			{(kind === 'police' || kind === 'ambulance' || kind === 'fire') && (
				<group position={[car ? -0.15 : spec.len / 2 - 0.75, car ? 1.48 : spec.h * 0.75 + 0.42, 0]}>
					<B p={[0, 0, -0.35]} s={[0.3, 0.14, 0.5]} c="#FF2D2D" m={sirens ? lit('#FF2D2D', 0.3 + 0.7 * flash) : mc('#8A2222', 0.4)} />
					<B p={[0, 0, 0.35]} s={[0.3, 0.14, 0.5]} c="#2D6BFF" m={sirens ? lit(kind === 'police' ? '#2D6BFF' : '#FF2D2D', 0.3 + 0.7 * (1 - flash)) : mc('#22306B', 0.4)} />
				</group>
			)}
			{wheelsX.map((x) =>
				[-1, 1].map((s) => (
					<group key={`${x}${s}`} position={[x, wr, s * (spec.w / 2 - 0.05)]} rotation={[Math.PI / 2, 0, 0]}>
						<group rotation={[0, -wheelSpin, 0]}>
							<Cyl p={[0, 0, 0]} rt={wr} h={0.28} c="#151515" seg={14} />
							<B p={[0, s * 0.141, 0]} s={[wr * 1.1, 0.01, 0.08]} c="#9BA0A6" shadow={false} />
						</group>
					</group>
				)),
			)}
			{night ? (
				<>
					{[-1, 1].map((s) => (
						<group key={s}>
							<B p={[spec.len / 2 + 0.01, 0.65, s * spec.w * 0.36]} s={[0.04, 0.16, 0.3]} m={lit('#FFF3D6', 1)} />
							<B p={[-spec.len / 2 - 0.01, 0.65, s * spec.w * 0.38]} s={[0.04, 0.12, 0.26]} m={lit('#C0141E', 0.8)} />
						</group>
					))}
					<LightPool p={[spec.len / 2 + 4, 0, 0]} size={[8, 3.2]} color="rgba(255,240,210,0.6)" strength={0.7} />
				</>
			) : null}
		</group>
	);
};
/** Parked cars along a kerb (6C 46): mixed colours, small gaps, a delivery van and a food truck mixed in. Along X. */
export const ParkedCars: React.FC<{p?: Vec3; len?: number; seed?: string; dir?: 1 | -1; vans?: boolean; night?: boolean; frame?: number}> = ({p = [0, 0, 0], len = 50, seed = 'pk', dir = 1, vans = true, night = false, frame = 0}) => {
	const colors = ['#C0392B', '#3E7CB1', '#F2EEE6', '#2E3440', '#5B8C5A', '#D9B23A', '#8E5BA8', '#9EA3A8'];
	const items: Array<{x: number; kind: 'car' | VanKind; c: string}> = [];
	let x = -len / 2;
	let i = 0;
	while (x < len / 2 - 4) {
		const r = rnd(seed, i);
		const kind: 'car' | VanKind = vans && r < 0.1 ? 'delivery' : vans && r < 0.16 ? 'food' : 'car';
		const L = kind === 'car' ? 3.6 : 5.6;
		if (rnd(seed, i + 100) < 0.15) x += 3; // an empty space now and then
		items.push({x: x + L / 2, kind, c: pick(colors, seed, i + 200)});
		x += L + 0.8 + rnd(seed, i + 300) * 1.2;
		i++;
	}
	return (
		<group position={p}>
			{items.map((it, k) =>
				it.kind === 'car' ? <Car key={k} p={[it.x, 0, 0]} r={[0, dir === 1 ? 0 : Math.PI, 0]} c={it.c} /> : <Van key={k} p={[it.x, 0, 0]} r={dir === 1 ? 0 : Math.PI} kind={it.kind} frame={frame} />,
			)}
		</group>
	);
};
/** A street lamp with an optional light pool on the ground (6A 30). */
export const StreetLight: React.FC<{p: Vec3; r?: number; on?: number; real?: boolean}> = ({p, r = 0, on = 0, real = false}) => (
	<group position={p} rotation={[0, r, 0]}>
		<Cyl p={[0, 3, 0]} rt={0.07} rb={0.1} h={6} c="#2B3038" seg={8} />
		<B p={[0, 5.95, 0.55]} s={[0.1, 0.1, 1.2]} c="#2B3038" />
		<B p={[0, 5.85, 1.1]} s={[0.35, 0.14, 0.55]} m={on > 0 ? lit('#FFD9A0', on) : mc('#E8E2D4', 0.4)} />
		{on > 0 ? <LightPool p={[0, 0.15, 1.1]} size={[5.5, 5.5]} strength={on} /> : null}
		{on > 0 && real ? <pointLight position={[0, 5.5, 1.1]} color="#FFC98A" intensity={14 * on} distance={11} decay={1.5} /> : null}
	</group>
);
/* ── small mess (6C 47) ── */
export const Leaves: React.FC<{center: Vec3; n?: number; spread?: number; seed?: string; frame?: number; wind?: number}> = ({center, n = 14, spread = 2, seed = 'lv', frame = 0, wind = 0}) => (
	<group position={center}>
		{Array.from({length: n}, (_, i) => {
			const drift = wind * Math.max(0, Math.sin(frame * 0.02 + i)) * 0.3;
			return (
				<mesh key={i} position={[(rnd(seed, i) - 0.5) * spread + drift, 0.004 + i * 0.0003, (rnd(seed, i + 9) - 0.5) * spread]} rotation={[-Math.PI / 2, 0, rnd(seed, i + 3) * 6 + drift]}>
					<circleGeometry args={[0.06, 5]} />
					<meshStandardMaterial color={pick(['#C9873A', '#B5533C', '#D9A93A', '#8A6A3A'], seed, i + 5)} side={THREE.DoubleSide} />
				</mesh>
			);
		})}
	</group>
);
export const PaperCup: React.FC<{p: Vec3; r?: number; tipped?: boolean}> = ({p, r = 0, tipped = true}) => (
	<group position={p} rotation={[0, r, tipped ? Math.PI / 2 : 0]}>
		<Cyl p={[0, tipped ? 0.045 : 0.07, 0]} rt={0.045} rb={0.032} h={0.14} c="#F2EEE6" seg={12} />
		<Cyl p={[0, tipped ? 0.12 : 0.145, 0]} rt={0.047} h={0.012} c="#5B3A28" seg={12} />
	</group>
);
/** A barrier around a hole in the road (6C 47). */
export const HoleBarrier: React.FC<{p: Vec3; frame?: number}> = ({p, frame = 0}) => (
	<group position={p}>
		<Cyl p={[0, 0.003, 0]} rt={0.7} h={0.01} c="#1C1D20" seg={16} shadow={false} />
		{[0, 1, 2, 3].map((k) => (
			<group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
				<group position={[0, 0, 1.1]}>
					{[-0.8, 0.8].map((x) => (
						<B key={x} p={[x, 0.45, 0]} s={[0.06, 0.9, 0.06]} c="#E8E6E0" />
					))}
					{[0, 1, 2, 3].map((j) => (
						<B key={j} p={[-0.6 + j * 0.4, 0.8, 0]} s={[0.4, 0.18, 0.03]} c={j % 2 ? '#F2F2F2' : '#E2412B'} />
					))}
					<B p={[0.8, 0.95, 0]} s={[0.12, 0.12, 0.08]} m={lit('#FFB020', (Math.sin(frame * 0.2 + k) + 1) / 2)} />
				</group>
			</group>
		))}
	</group>
);
/** Scaffolding on one building (6C 47): poles, planks, a safety net. Front = +Z, origin at the building front. */
export const Scaffolding: React.FC<{p: Vec3; w?: number; floors?: number}> = ({p, w = 6, floors = 3}) => (
	<group position={p}>
		{Array.from({length: Math.round(w / 2) + 1}, (_, k) => [0.3, 1.3].map((z) => <Cyl key={`${k}${z}`} p={[-w / 2 + k * 2, (floors * 2.2) / 2, z]} rt={0.03} h={floors * 2.2} c="#9BA0A6" seg={6} />))}
		{Array.from({length: floors}, (_, f) => (
			<group key={f} position={[0, (f + 1) * 2.2, 0.8]}>
				<B p={[0, 0, 0]} s={[w, 0.05, 1.1]} c="#B58A5A" />
				<B p={[0, 1.0, 0.5]} s={[w, 0.04, 0.04]} c="#9BA0A6" />
			</group>
		))}
		<mesh position={[0, (floors * 2.2) / 2, 1.36]}>
			<planeGeometry args={[w, floors * 2.2]} />
			<meshStandardMaterial color="#4FA86A" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
		</mesh>
	</group>
);

/* ═════════════════ 6D life and movement ═════════════════ */
export type WalkerKind = 'walk' | 'phone' | 'bags' | 'dog' | 'jog' | 'kid';
const TOPS = ['#3E7CB1', '#C0533A', '#5B8C5A', '#8E5BA8', '#E0A93B', '#D98A6C', '#4A4F5A', '#2E8B8B', '#F2EEE6', '#B5533C'];
const LEGS = ['#2E3A55', '#3A3A3E', '#6B5A44', '#4A5A6A', '#22262E'];
const HAIRS: Hair[] = ['short', 'bun', 'long', 'bob', 'curly', 'side', 'buzz', 'ponytail', 'beanie', 'bald'];
const SKINS = ['#F1C9A5', '#E0AC86', '#C68B62', '#9A6644', '#6E4530'];
/** One walker's state at a frame (used by SidewalkLife and by crowd moments). */
export const walkerAt = (i: number, frame: number, o: {len: number; lanes: number[]; seed: string; speedK?: number}) => {
	const kind: WalkerKind = (['walk', 'walk', 'phone', 'bags', 'dog', 'jog', 'kid', 'walk'] as WalkerKind[])[Math.floor(rnd(o.seed, i) * 8)]!;
	const dir = rnd(o.seed, i + 1) < 0.5 ? 1 : -1;
	const speed = (kind === 'jog' ? 2.8 : kind === 'kid' ? 1.1 : kind === 'phone' ? 0.95 : 1.25) * (0.9 + rnd(o.seed, i + 2) * 0.2) * (o.speedK ?? 1);
	const lane = o.lanes[Math.floor(rnd(o.seed, i + 3) * o.lanes.length)]!;
	const s0 = rnd(o.seed, i + 4) * o.len;
	const s = (((s0 + (dir * speed * frame) / FPS) % o.len) + o.len) % o.len;
	const x = -o.len / 2 + s;
	const edge = Math.min(s, o.len - s);
	const fade = smooth(edge / 3); // fades in and out over the last 3 m so nobody pops at the loop
	const cycle = kind === 'jog' ? 3.2 : 1.4;
	const phase = ((speed * frame) / FPS / cycle + rnd(o.seed, i + 5)) % 1;
	return {kind, dir, speed, x, z: lane, fade, phase};
};
/**
 * People walking both ways along a sidewalk (6D 48): on phones, with shopping bags, walking dogs, jogging, kids.
 * Each loops along `len` and fades out over the last 3 m at each end. `moment` makes the whole street act together.
 */
export const SidewalkLife: React.FC<{p?: Vec3; len?: number; lanes?: number[]; n?: number; frame: number; seed?: string; moment?: {mode: StreetMode; at: number; src?: Vec3}}> = ({p = [0, 0, 0], len = 50, lanes = [-0.7, 0.7], n = 12, frame, seed = 'sw', moment}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => {
			// a crowd moment changes how far each walker has walked: integrate speed so nobody jumps
			const mAt = moment?.at ?? Infinity;
			const w0 = walkerAt(i, Math.min(frame, mAt), {len, lanes, seed});
			const after = Math.max(0, frame - mAt);
			const mode = moment?.mode;
			const dist = moment?.src ? Math.hypot(w0.x - moment.src[0], w0.z - moment.src[2]) : Math.abs(w0.x) / 2;
			const cue = mAt + Math.round(dist * 0.5) + Math.floor(rnd(seed, i + 77) * 6);
			const m = mode ? streetMoment(mode, frame, cue, i, seed) : null;
			const extra = m ? m.distance(after, w0.dir, w0.speed) : 0;
			const wNow = walkerAt(i, frame, {len, lanes, seed});
			const w = mode ? {...w0, x: w0.x + extra, phase: wNow.phase} : wNow;
			const facing = m?.facing !== undefined ? lerp(w.dir > 0 ? Math.PI / 2 : -Math.PI / 2, m.facing(w.x, w.z, moment?.src), m.turnK) : w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
			const walkPose = gait(w.phase, w.kind === 'jog' ? 'run' : 'walk', w.kind === 'jog' ? 0.8 : 1);
			let pose: Pose = walkPose;
			if (w.kind === 'phone') pose = {...walkPose, rArm: GESTURES.phone.rArm, head: GESTURES.phone.head};
			if (w.kind === 'bags') pose = {...walkPose, lArm: {...walkPose.lArm, out: 0.18, bend: 0.05}, rArm: {...walkPose.rArm, out: 0.18, bend: 0.05}};
			if (w.kind === 'dog') pose = {...walkPose, rArm: {fwd: 0.5, out: 0.15, bend: 0.3, twist: 0}};
			if (m) pose = m.pose(pose);
			const kid = w.kind === 'kid';
			const bag = <B p={[0, -0.32, 0]} s={[0.26, 0.32, 0.12]} c={pick(['#E05A47', '#F2EEE6', '#3E7CB1'], seed, i + 40)} />;
			return (
				<group key={i}>
					<Character
						position={[w.x, 0.15, w.z]}
						facing={facing}
						scale={kid ? 0.62 : 0.95 + rnd(seed, i + 6) * 0.1}
						pose={pose}
						top={pick(TOPS, seed, i + 7)}
						legs={pick(LEGS, seed, i + 8)}
						hair={pick(HAIRS, seed, i + 9)}
						skin={pick(SKINS, seed, i + 10)}
						build={kid ? 'slim' : pick(['slim', 'regular', 'regular', 'wide'] as const, seed, i + 11)}
						expression={m?.expression ?? 'neutral'}
						opacity={w.fade < 0.999 ? w.fade : undefined}
						blink={(frame + i * 17) % 90 < 3}
						rightHand={w.kind === 'phone' ? <B p={[0, -0.05, 0.03]} s={[0.07, 0.14, 0.01]} c="#1A1A1A" /> : w.kind === 'bags' ? bag : undefined}
						leftHand={w.kind === 'bags' ? bag : undefined}
					/>
					{w.kind === 'dog' && w.fade > 0.2 ? <WalkDog p={[w.x + w.dir * 1.1, 0.15, w.z + 0.35]} dir={w.dir} frame={frame} c={pick(['#C68A4A', '#F2EEE6', '#3A2A1A'], seed, i + 50)} stop={m ? m.still(frame) : 0} /> : null}
				</group>
			);
		})}
	</group>
);
/** A small dog trotting on a lead (a leash line back to the walker's hand). */
const WalkDog: React.FC<{p: Vec3; dir: number; frame: number; c: string; stop?: number}> = ({p, dir, frame, c, stop = 0}) => {
	const trot = Math.sin(frame * 0.9) * (1 - stop);
	return (
		<group position={p} rotation={[0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
			<B p={[0, 0.32 + Math.abs(trot) * 0.02, 0]} s={[0.22, 0.2, 0.5]} c={c} />
			<B p={[0, 0.46, 0.3]} s={[0.18, 0.18, 0.2]} c={c} />
			<B p={[0, 0.42, 0.42]} s={[0.1, 0.08, 0.08]} c={shade(c, 0.7)} />
			{[-0.07, 0.07].map((x) => (
				<B key={x} p={[x, 0.58, 0.27]} s={[0.05, 0.1, 0.04]} c={shade(c, 0.8)} />
			))}
			<B p={[0, 0.42, -0.3]} s={[0.04, 0.04, 0.18]} c={c} r={[-0.6 + Math.sin(frame * 0.8) * 0.3, 0, 0]} />
			{[
				[-0.07, 0.18],
				[0.07, -0.18],
				[0.07, 0.18],
				[-0.07, -0.18],
			].map(([x, z], k) => (
				<B key={k} p={[x!, 0.12, z! + (k % 2 ? trot : -trot) * 0.05]} s={[0.05, 0.24, 0.05]} c={shade(c, 0.85)} />
			))}
			<B p={[0, 0.7, -0.55]} s={[0.01, 0.01, 1.1]} c="#C0392B" r={[-0.35, 0, 0]} shadow={false} />
		</group>
	);
};
export type StreetMode = 'freeze' | 'stare' | 'run' | 'cheer' | 'turn';
/**
 * Crowd moments for a whole street (6D 53): everybody freezes, stares at a point, runs away, cheers, or turns
 * together, each person cued by distance from the event with a little scatter (8V).
 */
export const streetMoment = (mode: StreetMode, frame: number, cue: number, i: number, seed = 'sm') => {
	const t = frame - cue;
	const k = smooth(t / 6);
	const still = (f: number) => smooth((f - cue) / 6);
	switch (mode) {
		case 'freeze':
			return {pose: (p: Pose) => mixPose(p, POSES.stand, k), distance: (after: number, dir: number, sp: number) => (dir * sp * Math.min(after, Math.max(0, cue - (frame - after)) + 3)) / FPS, turnK: 0, expression: t > 0 ? ('shocked' as const) : undefined, still, facing: undefined};
		case 'stare':
			return {
				pose: (p: Pose) => mixPose(p, {...POSES.stand, head: {turn: 0, tilt: -0.05}}, k),
				distance: (after: number, dir: number, sp: number) => (dir * sp * Math.min(after, Math.max(0, cue - (frame - after)) + 3)) / FPS,
				turnK: k,
				expression: t > 0 ? ('deadpan' as const) : undefined,
				still,
				facing: (x: number, z: number, src?: Vec3) => (src ? Math.atan2(src[0] - x, src[2] - z) : 0),
			};
		case 'run':
			return {
				pose: (p: Pose) => (t > 0 ? gait(((frame - cue) / 9 + rnd(seed, i)) % 1, 'sprint') : p),
				distance: (after: number, dir: number, sp: number) => {
					const before = Math.max(0, cue - (frame - after));
					const run = Math.max(0, frame - cue);
					return (dir * sp * Math.min(after, before)) / FPS + (dir * 5.5 * run) / FPS;
				},
				turnK: 0,
				expression: t > 0 ? ('shocked' as const) : undefined,
				still: () => 0,
				facing: undefined,
			};
		case 'cheer':
			return {pose: (p: Pose) => (t > 0 ? crowdPose('cheer', frame, cue, i, seed) : p), distance: (after: number, dir: number, sp: number) => (dir * sp * Math.min(after, Math.max(0, cue - (frame - after)) + 3)) / FPS, turnK: k, expression: t > 0 ? ('happy' as const) : undefined, still, facing: () => 0};
		case 'turn':
			return {pose: (p: Pose) => mixPose(p, idlePose(frame, i, seed), k), distance: (after: number, dir: number, sp: number) => (dir * sp * Math.min(after, Math.max(0, cue - (frame - after)) + 3)) / FPS, turnK: k, expression: undefined, still, facing: () => 0};
	}
};

type SimCar = {s: number; v: number};
const simCache = new Map<string, SimCar[][]>();
/**
 * City traffic along one lane (6D 49): cars accelerate, follow the car in front, and stop at the stop line when the
 * light is amber or red, then go on green. Simulated from frame 0 at a fixed step (pure and repeatable; cached).
 * Returns position along the lane (metres from -len/2) and speed for each car.
 */
export const trafficSim = (frame: number, o: {n: number; len: number; stopAt: number; offset?: number; vmax?: number; seed?: string}) => {
	const key = JSON.stringify([o.n, o.len, o.stopAt, o.offset ?? 0, o.vmax ?? 11, o.seed ?? 't']);
	let hist = simCache.get(key);
	if (!hist) {
		hist = [];
		simCache.set(key, hist);
	}
	const vmax = o.vmax ?? 11;
	const dt = 1 / FPS;
	if (!hist.length) hist.push(Array.from({length: o.n}, (_, i) => ({s: (o.len * (o.n - i)) / (o.n + 1) - 5 * rnd(o.seed ?? 't', i), v: vmax * 0.8})));
	while (hist.length <= frame) {
		const f = hist.length - 1;
		const prev = hist[f]!;
		const L = lightPhase(f, {offset: o.offset});
		const next = prev.map((c, i) => {
			const lead = prev[(i - 1 + o.n) % o.n]!;
			let gap = lead.s - c.s;
			if (gap <= 0) gap += o.len;
			const stopLine = o.stopAt + o.len / 2;
			const toStop = stopLine - c.s;
			const mustStop = L.state !== 'green' && toStop > 0.5 && toStop < 30 && !(L.state === 'amber' && toStop < c.v * 0.8);
			let target = vmax;
			if (mustStop) target = Math.min(target, Math.max(0, (toStop - 1.5) * 0.9));
			target = Math.min(target, Math.max(0, (gap - 6.5) * 1.1));
			const acc = target > c.v ? 3.0 : -7.5;
			let v = c.v + acc * dt;
			if (acc > 0) v = Math.min(v, target);
			else v = Math.max(v, target);
			v = Math.max(0, v);
			let s = c.s + v * dt;
			if (s > o.len) s -= o.len;
			return {s, v};
		});
		hist.push(next);
	}
	return hist[frame]!.map((c) => ({x: -o.len / 2 + c.s, v: c.v}));
};
/** Moving city traffic on one lane (6D 49), with brake lights when slowing. `stopAt` is the stop line measured along the direction of travel (x for dir 1, -x for dir -1). */
export const StreetTraffic: React.FC<{frame: number; len?: number; z?: number; dir?: 1 | -1; n?: number; stopAt?: number; offset?: number; seed?: string; night?: boolean; colors?: string[]; mix?: VanKind[]; vmax?: number; lights?: boolean}> = ({frame, len = 120, z = 1.6, dir = 1, n = 6, stopAt = 0, offset = 0, seed = 'tr', night = false, colors = ['#C0392B', '#3E7CB1', '#F2EEE6', '#2E3440', '#5B8C5A', '#D9B23A', '#8E5BA8'], mix = ['taxi', 'bus'], vmax = 11, lights = true}) => {
	const cars = trafficSim(Math.max(0, Math.floor(frame)), {n, len, stopAt: lights ? stopAt : 1e6, offset, seed, vmax});
	return (
		<group rotation={[0, dir === 1 ? 0 : Math.PI, 0]}>
			{cars.map((c, i) => {
				const edge = Math.min(c.x + len / 2, len / 2 - c.x);
				const sink = 1 - smooth((edge - 1) / 8); // slides down out of sight at the loop ends, never pops
				if (sink > 0.999) return null;
				const kind = rnd(seed, i + 40) < 0.25 ? pick(mix, seed, i + 41) : null;
				const spin = (c.x / 0.35) % (Math.PI * 2);
				return (
					<group key={i} position={[c.x, -2.2 * sink, z]}>
						{kind ? <Van kind={kind} frame={frame} night={night} wheelSpin={spin} /> : <Car p={[0, 0, 0]} c={pick(colors, seed, i)} />}
						{night && !kind ? (
							<>
								{[-1, 1].map((s) => (
									<B key={s} p={[1.81, 0.62, s * 0.6]} s={[0.04, 0.16, 0.3]} m={lit('#FFF3D6', 1)} />
								))}
								<LightPool p={[5.5, 0, 0]} size={[8, 3.2]} color="rgba(255,240,210,0.6)" strength={0.7} />
							</>
						) : null}
						{c.v < 3 ? [-1, 1].map((s) => <B key={`b${s}`} p={[-1.82, 0.62, s * 0.6]} s={[0.03, 0.15, 0.32]} m={lit('#FF2A2A', 0.9)} />) : null}
					</group>
				);
			})}
		</group>
	);
};
/** A delivery scooter with a rider and a box (6D 50) riding along X at `speed`, looping over `len`. */
export const DeliveryScooter: React.FC<{frame: number; z?: number; len?: number; speed?: number; dir?: 1 | -1; start?: number}> = ({frame, z = 3.6, len = 80, speed = 6, dir = 1, start = 0}) => {
	const s = (((start + (speed * frame) / FPS) % len) + len) % len;
	const x = dir * (-len / 2 + s);
	const sink = 1 - smooth(Math.min(s, len - s) / 6);
	return (
		<group position={[x, -2.2 * sink, z]} rotation={[0, dir === 1 ? 0 : Math.PI, 0]}>
			{[-0.55, 0.55].map((wx) => (
				<mesh key={wx} position={[wx, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
					<cylinderGeometry args={[0.25, 0.25, 0.12, 14]} />
					<meshStandardMaterial color="#151515" />
				</mesh>
			))}
			<B p={[0, 0.45, 0]} s={[1.0, 0.2, 0.35]} c="#E0A93B" />
			<B p={[0.55, 0.85, 0]} s={[0.08, 0.8, 0.08]} c="#333" r={[0, 0, 0.25]} />
			<B p={[-0.35, 1.25, 0]} s={[0.5, 0.45, 0.45]} c="#C0533A" />
			<Character position={[0, 0.25, 0]} facing={Math.PI / 2} pose={{...POSES.sit, lArm: {fwd: 1.2, out: 0.2, bend: 0.4, twist: 0}, rArm: {fwd: 1.2, out: 0.2, bend: 0.4, twist: 0}, lift: -0.15}} top="#E0A93B" hair="cap" expression="neutral" scale={0.92} />
		</group>
	);
};
/* ── sky (6D 51) ── */
const cloudMat = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 1, transparent: true, opacity: 0.95});
/** Puffy clouds drifting slowly across the sky (6D 51). */
export const Clouds: React.FC<{frame: number; n?: number; height?: number; spread?: number; seed?: string; speed?: number; night?: boolean}> = ({frame, n = 8, height = 70, spread = 260, seed = 'cl', speed = 0.6, night = false}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const x = ((((rnd(seed, i) * spread + (speed * frame) / FPS) % spread) + spread) % spread) - spread / 2;
			const z = -60 - rnd(seed, i + 1) * 160;
			const s = (6 + rnd(seed, i + 2) * 8) * smooth((spread / 2 - Math.abs(x)) / 30);
			if (s < 0.01) return null;
			return (
				<group key={i} position={[x, height + rnd(seed, i + 3) * 30, z]} scale={s}>
					{[0, 1, 2, 3].map((k) => (
						<mesh key={k} position={[(k - 1.5) * 0.9, k % 2 ? 0.3 : 0, rnd(seed, i * 4 + k) * 0.4]} material={night ? mc('#2C3352', 1) : cloudMat} scale={[1.1, 0.7 + rnd(seed, i * 4 + k + 1) * 0.4, 0.8]}>
							<sphereGeometry args={[1, 12, 8]} />
						</mesh>
					))}
				</group>
			);
		})}
	</group>
);
/** A plane high up crossing the sky (6D 51), with a short fading trail. */
export const Plane: React.FC<{frame: number; y?: number; z?: number; speed?: number; span?: number; start?: number}> = ({frame, y = 120, z = -200, speed = 12, span = 400, start = 0}) => {
	const x = ((((start + (speed * frame) / FPS) % span) + span) % span) - span / 2;
	const k = smooth((span / 2 - Math.abs(x)) / 25);
	if (k < 0.01) return null;
	return (
		<group position={[x, y, z]} scale={1.4 * k}>
			<B p={[0, 0, 0]} s={[4, 0.5, 0.5]} c="#F2F2F2" shadow={false} />
			<B p={[0.2, 0, 0]} s={[0.8, 0.08, 4.4]} c="#E6E6E6" shadow={false} />
			<B p={[-1.8, 0.5, 0]} s={[0.4, 0.8, 0.08]} c="#C0392B" shadow={false} />
			<mesh position={[-14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
				<cylinderGeometry args={[0.12, 0.02, 20, 6]} />
				<meshBasicMaterial color="#FFFFFF" transparent opacity={0.55} depthWrite={false} />
			</mesh>
		</group>
	);
};
/** A helicopter hovering and drifting (6D 51). The rotor is a soft disc with two slow-turning blades (no strobing). */
export const Helicopter: React.FC<{p: Vec3; frame: number; c?: string; drift?: number}> = ({p, frame, c = '#1F5FA8', drift = 3}) => (
	<group position={[p[0] + Math.sin(frame * 0.01) * drift, p[1] + Math.sin(frame * 0.05) * 0.3, p[2]]} rotation={[0, 0, Math.sin(frame * 0.02) * 0.05]}>
		<Ball p={[0, 0, 0]} r={1.2} c={c} s={[1.4, 0.9, 0.9]} />
		<Ball p={[0.7, 0.1, 0]} r={0.75} c="#9FC6E0" s={[1, 0.8, 0.95]} />
		<B p={[-2.4, 0.2, 0]} s={[2.8, 0.25, 0.25]} c={c} />
		<B p={[-3.7, 0.6, 0]} s={[0.25, 0.9, 0.08]} c={c} />
		{[-0.5, 0.5].map((z) => (
			<B key={z} p={[0, -1.15, z]} s={[2.2, 0.08, 0.08]} c="#333" />
		))}
		<group position={[0, 1.1, 0]}>
			<Cyl p={[0, 0, 0]} rt={0.1} h={0.3} c="#333" />
			<mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<circleGeometry args={[3.2, 32]} />
				<meshBasicMaterial color="#2A2A2A" transparent opacity={0.15} depthWrite={false} side={THREE.DoubleSide} />
			</mesh>
			<group rotation={[0, frame * 0.21, 0]}>
				<B p={[0, 0.16, 0]} s={[6.2, 0.03, 0.22]} c="#2A2A2A" shadow={false} />
				<B p={[0, 0.16, 0]} s={[0.22, 0.03, 6.2]} c="#2A2A2A" shadow={false} />
			</group>
		</group>
	</group>
);
/** An ad blimp drifting slowly with a banner (6D 51). */
export const Blimp: React.FC<{p: Vec3; frame: number; text?: string; speed?: number}> = ({p, frame, text = 'GOAT INSURANCE', speed = 0.8}) => (
	<group position={[p[0] + (speed * frame) / FPS, p[1] + Math.sin(frame * 0.02) * 0.5, p[2]]}>
		<Ball p={[0, 0, 0]} r={4} c="#D9DCE0" s={[3, 1, 1]} />
		<B p={[0, -4.3, 0]} s={[3, 0.9, 1.2]} c="#9BA0A6" />
		{[0, Math.PI / 2].map((a) => (
			<B key={a} p={[-11, 0, 0]} s={[2.2, 0.15, 5.5]} r={[a, 0, 0]} c="#C0392B" />
		))}
		<Sign p={[0, 0, 4.05]} w={14} h={2.2} text={text} opts={{fg: '#C0392B', face: 'sans', weight: 900}} />
	</group>
);
/* ── small loops (6D 52) ── */
/** A two-sided shop sign spinning on a pole (6D 52). */
export const SpinningSign: React.FC<{p: Vec3; frame: number; text?: string; c?: string; speed?: number}> = ({p, frame, text = 'SALE', c = '#E05A47', speed = 0.04}) => (
	<group position={p}>
		<Cyl p={[0, 1.2, 0]} rt={0.04} h={2.4} c="#5A5F66" seg={8} />
		<group position={[0, 2.8, 0]} rotation={[0, frame * speed, 0]}>
			<B p={[0, 0, 0]} s={[1.4, 0.8, 0.06]} c={c} />
			<Sign p={[0, 0, 0.035]} w={1.3} h={0.7} text={text} opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
			<Sign p={[0, 0, -0.035]} r={[0, Math.PI, 0]} w={1.3} h={0.7} text={text} opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
		</group>
	</group>
);
/** Steam rising from a manhole (6D 52). */
export const ManholeSteam: React.FC<{p: Vec3; frame: number}> = ({p, frame}) => (
	<group>
		<Cyl p={[p[0], 0.008, p[2]]} rt={0.36} h={0.012} c="#33363B" seg={20} shadow={false} />
		<Steam p={[p[0], 0.05, p[2]]} frame={frame} n={3} h={2.4} size={0.25} />
	</group>
);
/** A street vendor flipping a burger every 40 frames (6D 52). Origin at the cart's front. */
export const VendorFlip: React.FC<{p: Vec3; r?: number; frame: number; seed?: number}> = ({p, r = 0, frame, seed = 0}) => {
	const t = (frame + seed) % 40;
	const up = t < 16 ? Math.sin((t / 16) * Math.PI) : 0;
	const flip = t < 16 ? (t / 16) * Math.PI * 2 : 0;
	const pose: Pose = {...POSES.stand, rArm: {fwd: 0.9 + up * 0.5, out: 0.12, bend: 0.6 - up * 0.3, twist: 0}};
	return (
		<group position={p} rotation={[0, r, 0]}>
			<B p={[0, 0.5, 0]} s={[1.8, 1.0, 0.9]} c="#C9CDD2" />
			<B p={[0, 1.02, 0]} s={[1.6, 0.04, 0.7]} c="#2A2A2A" />
			<Cyl p={[0, 1.08 + up * 0.7, 0.05]} r={[flip, 0, 0]} rt={0.12} h={0.04} c="#6B3A22" />
			<Steam p={[0.4, 1.1, 0]} frame={frame} n={2} h={0.7} size={0.06} />
			<Character position={[0, 0, -0.9]} facing={0} pose={pose} top="#F2EEE6" hair="cap" expression="happy" blink={frame % 75 < 3} />
			<Sign p={[0, 0.6, 0.46]} w={1.4} h={0.35} text="BROKE BURGER" opts={{fg: '#FFFFFF', bg: '#C0533A', face: 'sans', weight: 900}} />
		</group>
	);
};
/** A waving flag on a building or pole (6D 52), re-exported from the physics kit for one-stop use. */
export const StreetFlag = Flag;
