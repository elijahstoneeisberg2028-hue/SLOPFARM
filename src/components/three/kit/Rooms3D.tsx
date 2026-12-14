/**
 * Reusable furnished sets for the chunky low-poly look (Dec 2026): bedroom, kitchen, living room, office,
 * shop and street. Each is warm, lit and full of props, so an episode can say <RoomSet kind="kitchen"/> and
 * put the hero at ROOMS.kitchen.spot. Rooms are open at the front (+Z) so the camera can look in.
 *
 * Use inside <Stage3D lowPoly look="day" floor={0}>. Generic props only (no brands).
 */
import React from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';
import {Sign} from './Buildings3D';
// Look overhaul step 3: opt-in room dressing (RoomSet `dressed`). The import cycle is safe: both sides only use each other at render time.
import {RoomDressing} from './RoomProps3D';
import {FacadeDetails, RoofDetails} from './CityDetails3D';

export type RoomKind = 'bedroom' | 'kitchen' | 'living' | 'office' | 'shop' | 'street';
export type Mood = 'day' | 'evening' | 'night';

/* ───────── materials + textures ───────── */
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** Cached matte material for a colour. */
export const mc = (c: string, rough = 0.85, emissive?: string, ei = 1): THREE.MeshStandardMaterial => {
	const key = `${c}|${rough}|${emissive ?? ''}|${ei}`;
	let m = mats.get(key);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness: rough, metalness: 0, envMapIntensity: 0.25, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});
		mats.set(key, m);
	}
	return m;
};

const texs = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1): THREE.CanvasTexture => {
	const k = `${key}|${rx}|${ry}`;
	const hit = texs.get(k);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(rx, ry);
	t.anisotropy = 4;
	texs.set(k, t);
	return t;
};
export const shade = (hex: string, f: number) => {
	const c = new THREE.Color(hex);
	c.multiplyScalar(f);
	return `#${c.getHexString()}`;
};
/** Wood planks: rows of boards with seams, tone variation and grain lines. */
export const woodTex = (base: string, rx: number, ry: number) =>
	canvasTex(`wood${base}`, 512, 512, (g) => {
		const rows = 8;
		const rh = 512 / rows;
		for (let r = 0; r < rows; r++) {
			let x = -random(`wo${r}`) * 200;
			let i = 0;
			while (x < 512) {
				const len = 180 + random(`wl${r}-${i}`) * 160;
				g.fillStyle = shade(base, 0.86 + random(`wt${r}-${i}`) * 0.26);
				g.fillRect(x, r * rh, len, rh);
				g.strokeStyle = shade(base, 0.72);
				g.globalAlpha = 0.35;
				for (let k = 0; k < 4; k++) {
					const y = r * rh + 6 + random(`wg${r}-${i}-${k}`) * (rh - 12);
					g.beginPath();
					g.moveTo(x + 4, y);
					g.bezierCurveTo(x + len * 0.3, y + 3, x + len * 0.6, y - 3, x + len - 4, y + 1);
					g.stroke();
				}
				g.globalAlpha = 1;
				g.fillStyle = shade(base, 0.5);
				g.fillRect(x, r * rh, 2, rh);
				x += len;
				i++;
			}
			g.fillStyle = shade(base, 0.45);
			g.fillRect(0, r * rh, 512, 2);
		}
	}, rx, ry);
/** Square tiles with grout (checker if `b` is given). */
export const tileTex = (a: string, b: string | undefined, grout: string, rx: number, ry: number) =>
	canvasTex(`tile${a}${b}${grout}`, 256, 256, (g) => {
		g.fillStyle = grout;
		g.fillRect(0, 0, 256, 256);
		for (let y = 0; y < 2; y++)
			for (let x = 0; x < 2; x++) {
				g.fillStyle = b && (x + y) % 2 ? b : a;
				g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
				g.fillStyle = 'rgba(255,255,255,0.08)';
				g.fillRect(x * 128 + 3, y * 128 + 3, 122, 20);
			}
	}, rx, ry);
/** Plaster / carpet: flat colour with fine speckle. */
export const speckTex = (base: string, amount = 0.06, rx = 2, ry = 2) =>
	canvasTex(`speck${base}${amount}`, 256, 256, (g) => {
		g.fillStyle = base;
		g.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 1800; i++) {
			const v = random(`sp${i}`);
			g.fillStyle = v > 0.5 ? `rgba(255,255,255,${amount})` : `rgba(0,0,0,${amount})`;
			g.fillRect(random(`sx${i}`) * 256, random(`sy${i}`) * 256, 2, 2);
		}
	}, rx, ry);
/** Vertical wallpaper stripes. */
export const stripeTex = (a: string, b: string, rx: number) =>
	canvasTex(`stripe${a}${b}`, 128, 128, (g) => {
		g.fillStyle = a;
		g.fillRect(0, 0, 128, 128);
		g.fillStyle = b;
		g.fillRect(0, 0, 40, 128);
		g.fillRect(84, 0, 10, 128);
	}, rx, 1);
/** Brick: staggered courses with mortar lines and a little tone variation per brick. */
export const brickTex = (base: string, rx: number, ry: number) =>
	canvasTex(`brick${base}`, 256, 256, (g) => {
		g.fillStyle = '#CFC6B8';
		g.fillRect(0, 0, 256, 256);
		const bh = 256 / 8;
		const bw = 256 / 4;
		for (let r = 0; r < 8; r++)
			for (let k = -1; k < 5; k++) {
				const x = k * bw + (r % 2 ? bw / 2 : 0);
				g.fillStyle = shade(base, 0.85 + random(`br${r}${k}`) * 0.3);
				g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
				g.fillStyle = 'rgba(0,0,0,0.08)';
				g.fillRect(x + 3, r * bh + bh - 9, bw - 6, 6);
			}
	}, rx, ry);
/** Upholstery: a fine cross weave over the base colour (sofas, armchairs). */
export const fabricTex = (base: string, rx = 3, ry = 3) =>
	canvasTex(`fabric${base}`, 128, 128, (g) => {
		g.fillStyle = base;
		g.fillRect(0, 0, 128, 128);
		for (let i = 0; i < 128; i += 4) {
			g.fillStyle = 'rgba(255,255,255,0.07)';
			g.fillRect(i, 0, 2, 128);
			g.fillStyle = 'rgba(0,0,0,0.07)';
			g.fillRect(0, i, 128, 2);
		}
		for (let i = 0; i < 300; i++) {
			g.fillStyle = `rgba(0,0,0,${0.04 + random(`fb${i}`) * 0.05})`;
			g.fillRect(random(`fx${i}`) * 128, random(`fy${i}`) * 128, 2, 1);
		}
	}, rx, ry);
/** Asphalt: dark grey grit with lighter stones and a few patched squares. */
export const asphaltTex = (rx: number, ry: number) =>
	canvasTex('asphalt', 256, 256, (g) => {
		g.fillStyle = '#4A4E56';
		g.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 2600; i++) {
			const v = random(`as${i}`);
			g.fillStyle = v > 0.55 ? `rgba(255,255,255,${0.05 + v * 0.06})` : `rgba(0,0,0,${0.08 + v * 0.1})`;
			g.fillRect(random(`ax${i}`) * 256, random(`ay${i}`) * 256, 2, 2);
		}
		g.fillStyle = 'rgba(20,22,26,0.35)';
		g.fillRect(40, 70, 70, 50);
		g.fillRect(170, 180, 50, 40);
	}, rx, ry);
/** The view through a window. */
export const skyTex = (mood: Mood) =>
	canvasTex(`sky${mood}`, 128, 256, (g) => {
		const grad = g.createLinearGradient(0, 0, 0, 256);
		const [top, bottom] = mood === 'day' ? ['#6FB6F0', '#D8EEFA'] : mood === 'evening' ? ['#3B4F9A', '#FFB070'] : ['#0B1230', '#24305E'];
		grad.addColorStop(0, top);
		grad.addColorStop(1, bottom);
		g.fillStyle = grad;
		g.fillRect(0, 0, 128, 256);
		if (mood === 'night')
			for (let i = 0; i < 40; i++) {
				g.fillStyle = '#FFFFFF';
				g.fillRect(random(`st${i}`) * 128, random(`sy${i}`) * 180, 2, 2);
			}
		// distant rooftops
		g.fillStyle = mood === 'night' ? '#141A33' : mood === 'evening' ? '#5A4A6E' : '#9DB7C9';
		for (let i = 0; i < 6; i++) {
			const h = 40 + random(`rf${i}`) * 50;
			g.fillRect(i * 24 - 4, 256 - h, 26, h);
		}
	});
const texMats = new Map<string, THREE.MeshStandardMaterial>();
export const tm = (key: string, map: THREE.Texture, rough = 0.85, emissive = false) => {
	let m = texMats.get(key);
	if (!m) {
		m = new THREE.MeshStandardMaterial({map, roughness: rough, envMapIntensity: 0.2, ...(emissive ? {emissive: new THREE.Color('#FFFFFF'), emissiveMap: map, emissiveIntensity: 0.9} : {})});
		texMats.set(key, m);
	}
	return m;
};

/* ───────── building blocks ───────── */
type BP = {p: Vec3; s: Vec3; c?: string; m?: THREE.Material; r?: Vec3; shadow?: boolean};
/** A box (the basic brick of every set). */
export const B: React.FC<BP> = ({p, s, c = '#CCCCCC', m, r, shadow = true}) => (
	<mesh position={p} rotation={r} castShadow={shadow} receiveShadow material={m ?? mc(c)}>
		<boxGeometry args={s} />
	</mesh>
);
const C: React.FC<{p: Vec3; rt: number; rb?: number; h: number; c?: string; m?: THREE.Material; seg?: number; r?: Vec3}> = ({p, rt, rb, h, c = '#CCCCCC', m, seg = 8, r}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);

/** Room shell: textured floor, three walls (open front), skirting, top trim and an optional lower wall + rail. */
export const RoomShell: React.FC<{w?: number; d?: number; h?: number; floor: THREE.Material; wall: THREE.Material; lower?: THREE.Material; trim?: string}> = ({w = 6, d = 5, h = 3, floor, wall, lower, trim = '#F2EEE6'}) => {
	const t = 0.12;
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floor}>
				<planeGeometry args={[w, d]} />
			</mesh>
			{/* walls */}
			<B p={[0, h / 2, -d / 2 - t / 2]} s={[w + t * 2, h, t]} m={wall} />
			<B p={[-w / 2 - t / 2, h / 2, 0]} s={[t, h, d]} m={wall} />
			<B p={[w / 2 + t / 2, h / 2, 0]} s={[t, h, d]} m={wall} />
			{lower ? (
				<group>
					<B p={[0, 0.5, -d / 2 + 0.01]} s={[w, 1.0, 0.02]} m={lower} shadow={false} />
					<B p={[-w / 2 + 0.01, 0.5, 0]} s={[0.02, 1.0, d]} m={lower} shadow={false} />
					<B p={[w / 2 - 0.01, 0.5, 0]} s={[0.02, 1.0, d]} m={lower} shadow={false} />
					<B p={[0, 1.02, -d / 2 + 0.03]} s={[w, 0.05, 0.05]} c={trim} />
					<B p={[-w / 2 + 0.03, 1.02, 0]} s={[0.05, 0.05, d]} c={trim} />
					<B p={[w / 2 - 0.03, 1.02, 0]} s={[0.05, 0.05, d]} c={trim} />
				</group>
			) : null}
			{/* skirting */}
			<B p={[0, 0.06, -d / 2 + 0.025]} s={[w, 0.12, 0.05]} c={trim} />
			<B p={[-w / 2 + 0.025, 0.06, 0]} s={[0.05, 0.12, d]} c={trim} />
			<B p={[w / 2 - 0.025, 0.06, 0]} s={[0.05, 0.12, d]} c={trim} />
			{/* top trim */}
			<B p={[0, h - 0.05, -d / 2 + 0.04]} s={[w, 0.1, 0.08]} c={trim} />
		</group>
	);
};

/** A window on a wall (local front = +Z): frame, sky view, sill, optional curtains or blinds. */
export const Window: React.FC<{p: Vec3; r?: Vec3; w?: number; h?: number; mood?: Mood; curtains?: string; blinds?: boolean}> = ({p, r, w = 1.3, h = 1.3, mood = 'day', curtains, blinds}) => (
	<group position={p} rotation={r}>
		<mesh position={[0, 0, 0.005]} material={tm(`sky${mood}`, skyTex(mood), 0.5, true)}>
			<planeGeometry args={[w, h]} />
		</mesh>
		{/* frame + cross bars */}
		<B p={[0, h / 2 + 0.04, 0.04]} s={[w + 0.16, 0.08, 0.08]} c="#F4F1EA" />
		<B p={[0, -h / 2 - 0.04, 0.04]} s={[w + 0.16, 0.08, 0.08]} c="#F4F1EA" />
		<B p={[-w / 2 - 0.04, 0, 0.04]} s={[0.08, h, 0.08]} c="#F4F1EA" />
		<B p={[w / 2 + 0.04, 0, 0.04]} s={[0.08, h, 0.08]} c="#F4F1EA" />
		<B p={[0, 0, 0.03]} s={[0.04, h, 0.04]} c="#F4F1EA" />
		<B p={[0, 0, 0.03]} s={[w, 0.04, 0.04]} c="#F4F1EA" />
		<B p={[0, -h / 2 - 0.1, 0.1]} s={[w + 0.3, 0.05, 0.2]} c="#F4F1EA" />
		{curtains
			? [-1, 1].map((s) => (
					<group key={s}>
						<B p={[s * (w / 2 + 0.18), -0.08, 0.12]} s={[0.36, h + 0.5, 0.08]} c={curtains} />
						<B p={[s * (w / 2 + 0.18), -0.08, 0.17]} s={[0.08, h + 0.5, 0.04]} c={shade(curtains, 0.8)} />
					</group>
				))
			: null}
		{curtains ? <C p={[0, h / 2 + 0.22, 0.14]} rt={0.025} h={w + 1.0} c="#5A3E26" r={[0, 0, Math.PI / 2]} /> : null}
		{blinds ? Array.from({length: 9}, (_, i) => <B key={i} p={[0, h / 2 - 0.06 - i * (h / 9), 0.09]} s={[w, 0.03, 0.05]} c="#E8E6E0" r={[0.5, 0, 0]} shadow={false} />) : null}
	</group>
);

/** Panel door (local front = +Z), 0.9 × 2.05. */
export const Door: React.FC<{p: Vec3; r?: Vec3; c?: string}> = ({p, r, c = '#8B5A35'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 1.04, 0.02]} s={[0.92, 2.08, 0.06]} c="#F2EEE6" />
		<B p={[0, 1.025, 0.05]} s={[0.82, 2.0, 0.05]} c={c} />
		<B p={[0, 1.5, 0.08]} s={[0.6, 0.7, 0.02]} c={shade(c, 0.88)} />
		<B p={[0, 0.6, 0.08]} s={[0.6, 0.7, 0.02]} c={shade(c, 0.88)} />
		<C p={[0.32, 1.0, 0.11]} rt={0.03} h={0.05} c="#D4AF37" r={[Math.PI / 2, 0, 0]} />
	</group>
);

/** Framed picture (abstract, generic) on a wall; local front = +Z. */
export const Frame: React.FC<{p: Vec3; r?: Vec3; w?: number; h?: number; art?: string; seed?: string}> = ({p, r, w = 0.6, h = 0.45, art = '#7FB0D8', seed = 'f'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0, 0.02]} s={[w, h, 0.04]} c="#3A2A1C" />
		<B p={[0, 0, 0.045]} s={[w - 0.08, h - 0.08, 0.01]} c="#F6F1E6" shadow={false} />
		<B p={[0, -0.03, 0.052]} s={[(w - 0.16) * 0.9, (h - 0.16) * 0.55, 0.01]} c={art} shadow={false} />
		<B p={[(random(seed) - 0.5) * w * 0.3, (h - 0.16) * 0.2, 0.054]} s={[(w - 0.16) * 0.3, (h - 0.16) * 0.3, 0.01]} c="#F2C84B" shadow={false} />
	</group>
);

/** Round wall clock; local front = +Z. */
export const WallClock: React.FC<{p: Vec3; r?: Vec3; frame?: number}> = ({p, r, frame = 0}) => (
	<group position={p} rotation={r}>
		<C p={[0, 0, 0.03]} rt={0.2} h={0.05} c="#2B2B2B" r={[Math.PI / 2, 0, 0]} seg={12} />
		<C p={[0, 0, 0.055]} rt={0.17} h={0.01} c="#F6F3EC" r={[Math.PI / 2, 0, 0]} seg={12} />
		<B p={[0, 0.05, 0.065]} s={[0.015, 0.1, 0.01]} c="#222222" r={[0, 0, -frame * 0.002]} />
		<B p={[0.04, 0, 0.068]} s={[0.12, 0.012, 0.01]} c="#222222" r={[0, 0, -frame * 0.03]} />
	</group>
);

/** Pot plant with chunky leaves. */
export const Plant: React.FC<{p: Vec3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<C p={[0, 0.2, 0]} rt={0.2} rb={0.15} h={0.4} c="#C46A3C" seg={6} />
		{Array.from({length: 7}, (_, i) => {
			const a = (i / 7) * Math.PI * 2;
			return <B key={i} p={[Math.sin(a) * 0.15, 0.62 + (i % 3) * 0.1, Math.cos(a) * 0.15]} s={[0.12, 0.5, 0.04]} c={i % 2 ? '#3E9B4F' : '#4FB45E'} r={[Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]} />;
		})}
	</group>
);

/** Rug on the floor. */
export const Rug: React.FC<{p: Vec3; w: number; d: number; c?: string; border?: string}> = ({p, w, d, c = '#B5483F', border = '#E9C46A'}) => (
	<group position={p}>
		<B p={[0, 0.006, 0]} s={[w, 0.012, d]} c={border} shadow={false} />
		<B p={[0, 0.008, 0]} s={[w - 0.2, 0.012, d - 0.2]} c={c} shadow={false} />
	</group>
);

/** Table lamp (on = glow). */
export const TableLamp: React.FC<{p: Vec3; on?: number; shadeC?: string}> = ({p, on = 1, shadeC = '#F3E2B8'}) => (
	<group position={p}>
		<C p={[0, 0.03, 0]} rt={0.1} h={0.06} c="#3A3A3A" />
		<C p={[0, 0.2, 0]} rt={0.02} h={0.3} c="#3A3A3A" />
		<C p={[0, 0.42, 0]} rt={0.11} rb={0.17} h={0.22} seg={6} m={mc(shadeC, 0.7, on > 0 ? '#FFD27A' : undefined, 0.8 * on)} />
		{on > 0 ? <pointLight position={[0, 0.45, 0.1]} intensity={1.6 * on} distance={4} decay={1.5} color="#FFC877" /> : null}
	</group>
);

/** Ceiling pendant lamp hanging to `y`. */
export const Pendant: React.FC<{p: Vec3; top: number; on?: number}> = ({p, top, on = 1}) => (
	<group position={p}>
		<C p={[0, (top - p[1]) / 2, 0]} rt={0.01} h={top - p[1]} c="#333333" seg={4} />
		<C p={[0, 0, 0]} rt={0.08} rb={0.26} h={0.2} seg={6} c="#2F3A45" />
		<C p={[0, -0.1, 0]} rt={0.2} h={0.02} seg={6} m={mc('#FFF4D6', 0.5, '#FFE2A0', 1.2 * on)} />
		{on > 0 ? <pointLight position={[0, -0.3, 0]} intensity={4 * on} distance={7} decay={1.4} color="#FFD9A0" /> : null}
	</group>
);

/* ───────── furniture ───────── */
export const Bed: React.FC<{p: Vec3; r?: Vec3; duvet?: string}> = ({p, r, duvet = '#4C7BD1'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.2, 0]} s={[1.6, 0.3, 2.1]} c="#8B5A35" />
		<B p={[0, 0.45, 0.02]} s={[1.5, 0.22, 2.0]} c="#F4F2EC" />
		<B p={[0, 0.6, 0.25]} s={[1.56, 0.12, 1.55]} c={duvet} />
		<B p={[0, 0.58, 1.02]} s={[1.56, 0.36, 0.06]} c={duvet} />
		<B p={[0, 0.66, -0.47]} s={[1.56, 0.06, 0.25]} c="#F4F2EC" />
		{[-0.4, 0.4].map((x) => (
			<B key={x} p={[x, 0.66, -0.75]} s={[0.6, 0.16, 0.36]} c="#FBFAF6" r={[0.25, 0, 0]} />
		))}
		<B p={[0, 0.75, -1.07]} s={[1.7, 1.1, 0.1]} c="#6E4528" />
		<B p={[0, 1.27, -1.07]} s={[1.78, 0.08, 0.14]} c="#5A3820" />
	</group>
);
export const Nightstand: React.FC<{p: Vec3; r?: Vec3; lamp?: number}> = ({p, r, lamp = 1}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.3, 0]} s={[0.5, 0.6, 0.42]} c="#8B5A35" />
		<B p={[0, 0.42, 0.215]} s={[0.42, 0.16, 0.02]} c="#7A4C2C" />
		<B p={[0, 0.42, 0.23]} s={[0.1, 0.03, 0.02]} c="#D4AF37" />
		<TableLamp p={[0.05, 0.6, -0.02]} on={lamp} />
	</group>
);
export const Dresser: React.FC<{p: Vec3; r?: Vec3; c?: string}> = ({p, r, c = '#A0683E'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.5, 0]} s={[1.3, 1.0, 0.5]} c={c} />
		{[0, 1, 2].map((i) => (
			<group key={i}>
				<B p={[0, 0.2 + i * 0.3, 0.255]} s={[1.2, 0.25, 0.02]} c={shade(c, 0.9)} />
				{[-0.3, 0.3].map((x) => <B key={x} p={[x, 0.2 + i * 0.3, 0.275]} s={[0.12, 0.03, 0.03]} c="#D4AF37" />)}
			</group>
		))}
		<B p={[-0.35, 1.12, 0]} s={[0.2, 0.24, 0.16]} c="#E07A5F" />
		<C p={[0.35, 1.08, 0]} rt={0.06} h={0.16} c="#81B29A" />
	</group>
);
export const Sofa: React.FC<{p: Vec3; r?: Vec3; w?: number; c?: string}> = ({p, r, w = 2.2, c = '#3F7F6E'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.12, 0]} s={[w, 0.18, 0.9]} c="#3A2A1C" />
		<B p={[0, 0.32, 0.05]} s={[w - 0.36, 0.22, 0.8]} m={tm(`fab${c}a`, fabricTex(shade(c, 1.08)))} />
		<B p={[0, 0.62, -0.33]} s={[w - 0.2, 0.6, 0.24]} m={tm(`fab${c}`, fabricTex(c))} />
		{[-1, 1].map((s) => <B key={s} p={[s * (w / 2 - 0.1), 0.42, 0]} s={[0.22, 0.44, 0.9]} m={tm(`fab${c}`, fabricTex(c))} />)}
		{[-1, 1].map((s) => <B key={`c${s}`} p={[s * (w / 4 - 0.05), 0.47, 0.05]} s={[w / 2 - 0.3, 0.08, 0.72]} m={tm(`fab${c}b`, fabricTex(shade(c, 1.15)))} />)}
		<B p={[-w / 2 + 0.45, 0.62, -0.12]} s={[0.38, 0.36, 0.12]} c="#E9C46A" r={[-0.2, 0.2, 0.1]} />
	</group>
);
export const CoffeeTable: React.FC<{p: Vec3; r?: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.4, 0]} s={[1.1, 0.06, 0.6]} c="#8B5A35" />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.48, 0.19, sz * 0.24]} s={[0.06, 0.38, 0.06]} c="#5A3820" />))}
		<B p={[-0.25, 0.46, 0.05]} s={[0.3, 0.05, 0.22]} c="#E07A5F" />
		<C p={[0.25, 0.48, -0.05]} rt={0.05} h={0.1} c="#F4F1EA" />
	</group>
);
/** Flat TV on a low stand (screen lit); local front = +Z. */
export const TvStand: React.FC<{p: Vec3; r?: Vec3; on?: boolean; screen?: string}> = ({p, r, on = true, screen = '#5FA8E8'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.25, 0]} s={[1.6, 0.5, 0.45]} c="#2E2E33" />
		<B p={[-0.4, 0.25, 0.23]} s={[0.7, 0.36, 0.02]} c="#3A3A40" />
		<B p={[0.4, 0.25, 0.23]} s={[0.7, 0.36, 0.02]} c="#3A3A40" />
		<B p={[0, 0.56, -0.05]} s={[0.3, 0.06, 0.2]} c="#1A1A1A" />
		<B p={[0, 1.05, -0.05]} s={[1.5, 0.86, 0.06]} c="#121214" />
		<mesh position={[0, 1.05, -0.015]} material={mc(on ? screen : '#0A0A0C', 0.4, on ? screen : undefined, 0.9)}>
			<planeGeometry args={[1.4, 0.76]} />
		</mesh>
	</group>
);
const BOOK = ['#C0392B', '#2E86C1', '#F1C40F', '#27AE60', '#8E44AD', '#E67E22', '#ECF0F1', '#34495E'];
export const Bookshelf: React.FC<{p: Vec3; r?: Vec3; w?: number; h?: number; seed?: string}> = ({p, r, w = 0.9, h = 2.0, seed = 'bk'}) => (
	<group position={p} rotation={r}>
		<B p={[0, h / 2, -0.15]} s={[w, h, 0.04]} c="#6E4528" />
		{[-1, 1].map((s) => <B key={s} p={[s * (w / 2 - 0.02), h / 2, 0]} s={[0.04, h, 0.34]} c="#8B5A35" />)}
		{Array.from({length: 5}, (_, i) => {
			const y = 0.05 + i * ((h - 0.1) / 4);
			let x = -w / 2 + 0.06;
			const books: React.ReactNode[] = [];
			let k = 0;
			while (i < 4 && x < w / 2 - 0.12) {
				const bw = 0.04 + random(`${seed}w${i}-${k}`) * 0.05;
				const bh = 0.22 + random(`${seed}h${i}-${k}`) * 0.14;
				books.push(<B key={k} p={[x + bw / 2, y + 0.02 + bh / 2, 0.02]} s={[bw, bh, 0.24]} c={BOOK[Math.floor(random(`${seed}c${i}-${k}`) * BOOK.length)]} shadow={false} />);
				x += bw + 0.008;
				k++;
			}
			return (
				<group key={i}>
					<B p={[0, y, 0]} s={[w - 0.04, 0.04, 0.34]} c="#8B5A35" />
					{books}
				</group>
			);
		})}
	</group>
);
export const FloorLampTall: React.FC<{p: Vec3; on?: number}> = ({p, on = 1}) => (
	<group position={p}>
		<C p={[0, 0.03, 0]} rt={0.16} h={0.05} c="#2F2F2F" />
		<C p={[0, 0.8, 0]} rt={0.02} h={1.55} c="#2F2F2F" />
		<C p={[0, 1.62, 0]} rt={0.14} rb={0.22} h={0.3} seg={6} m={mc('#F3E2B8', 0.7, on > 0 ? '#FFD27A' : undefined, 0.8 * on)} />
		{on > 0 ? <pointLight position={[0, 1.55, 0.15]} intensity={2.2 * on} distance={5} decay={1.4} color="#FFC877" /> : null}
	</group>
);
export const Chair: React.FC<{p: Vec3; r?: Vec3; c?: string}> = ({p, r, c = '#A0683E'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.46, 0]} s={[0.45, 0.05, 0.45]} c={c} />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.19, 0.22, sz * 0.19]} s={[0.04, 0.44, 0.04]} c={shade(c, 0.8)} />))}
		<B p={[0, 0.78, -0.2]} s={[0.45, 0.4, 0.04]} c={c} />
	</group>
);
export const DiningTable: React.FC<{p: Vec3; r?: Vec3; w?: number; d?: number}> = ({p, r, w = 1.4, d = 0.9}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.76, 0]} s={[w, 0.06, d]} c="#B07A4A" />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * (w / 2 - 0.08), 0.37, sz * (d / 2 - 0.08)]} s={[0.07, 0.74, 0.07]} c="#7A4C2C" />))}
		<C p={[0, 0.84, 0]} rt={0.18} rb={0.12} h={0.1} c="#F4F1EA" seg={8} />
		{[['#E74C3C', -0.06, 0.02], ['#F1C40F', 0.06, -0.03], ['#27AE60', 0, 0.07]].map(([c, x, z], i) => (
			<mesh key={i} position={[x as number, 0.92, z as number]} castShadow material={mc(c as string, 0.6)}>
				<sphereGeometry args={[0.06, 7, 5]} />
			</mesh>
		))}
	</group>
);
/** Kitchen run along a wall (local front = +Z): base cabinets, worktop, sink, hob, upper cabinets, tiled splashback. */
export const KitchenRun: React.FC<{p: Vec3; r?: Vec3; w?: number; c?: string; mood?: Mood}> = ({p, r, w = 4, c = '#5E8CA8', mood = 'day'}) => {
	const doors = Math.floor(w / 0.6);
	return (
		<group position={p} rotation={r}>
			<B p={[0, 0.45, 0]} s={[w, 0.9, 0.62]} c={c} />
			{Array.from({length: doors}, (_, i) => {
				const x = -w / 2 + 0.3 + i * (w / doors);
				return (
					<group key={i}>
						<B p={[x, 0.47, 0.315]} s={[w / doors - 0.04, 0.78, 0.02]} c={shade(c, 1.08)} />
						<B p={[x + (i % 2 ? -0.2 : 0.2), 0.7, 0.335]} s={[0.03, 0.14, 0.03]} c="#D9D9D9" />
					</group>
				);
			})}
			<B p={[0, 0.93, 0.02]} s={[w + 0.04, 0.05, 0.66]} c="#EDE7DA" />
			{/* splashback */}
			<mesh position={[0, 1.25, -0.3]} material={tm('splash', tileTex('#F6F4EF', undefined, '#CFC8BA', w * 3, 2))}>
				<planeGeometry args={[w, 0.6]} />
			</mesh>
			{/* sink + tap */}
			<B p={[-w / 2 + 0.9, 0.93, 0.05]} s={[0.6, 0.06, 0.42]} c="#9AA3AD" />
			<B p={[-w / 2 + 0.9, 0.93, 0.05]} s={[0.52, 0.065, 0.34]} c="#6F7882" />
			<C p={[-w / 2 + 0.9, 1.08, -0.2]} rt={0.02} h={0.26} c="#C9CDD2" />
			<B p={[-w / 2 + 0.9, 1.2, -0.12]} s={[0.04, 0.04, 0.18]} c="#C9CDD2" />
			{/* hob */}
			<B p={[0.4, 0.96, 0.02]} s={[0.62, 0.02, 0.5]} c="#1C1C1F" />
			{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <C key={`${sx}${sz}`} p={[0.4 + sx * 0.15, 0.975, sz * 0.12]} rt={0.08} h={0.015} c="#3A3A3E" />))}
			<B p={[0.4, 0.45, 0.32]} s={[0.6, 0.5, 0.02]} c="#2A2A2E" />
			<B p={[0.4, 0.45, 0.33]} s={[0.46, 0.3, 0.01]} c="#151517" />
			<B p={[0.4, 0.74, 0.34]} s={[0.4, 0.03, 0.03]} c="#C9CDD2" />
			{/* upper cabinets with a window gap over the sink */}
			<B p={[w / 4 + 0.35, 1.95, -0.12]} s={[w / 2 + 0.3, 0.75, 0.36]} c={c} />
			<B p={[-w / 2 + 0.25, 1.95, -0.12]} s={[0.5, 0.75, 0.36]} c={c} />
			<Window p={[-w / 2 + 0.9, 1.85, -0.29]} w={0.9} h={0.8} mood={mood} />
			<C p={[1.2, 1.02, 0]} rt={0.08} rb={0.1} h={0.14} c="#E74C3C" />
			<B p={[-0.5, 1.06, -0.15]} s={[0.4, 0.22, 0.28]} c="#F4F1EA" />
		</group>
	);
};
export const Fridge: React.FC<{p: Vec3; r?: Vec3; c?: string}> = ({p, r, c = '#E9ECEF'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.95, 0]} s={[0.85, 1.9, 0.72]} c={c} />
		<B p={[0, 1.3, 0.365]} s={[0.82, 0.02, 0.02]} c="#B8BDC2" />
		<B p={[-0.33, 1.6, 0.38]} s={[0.04, 0.4, 0.04]} c="#B8BDC2" />
		<B p={[-0.33, 0.9, 0.38]} s={[0.04, 0.5, 0.04]} c="#B8BDC2" />
		<B p={[0.15, 1.55, 0.37]} s={[0.12, 0.16, 0.01]} c="#F1C40F" r={[0, 0, 0.1]} />
		<B p={[0.2, 1.75, 0.37]} s={[0.14, 0.1, 0.01]} c="#E74C3C" r={[0, 0, -0.15]} />
	</group>
);
export const Desk: React.FC<{p: Vec3; r?: Vec3; on?: boolean}> = ({p, r, on = true}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.74, 0]} s={[1.5, 0.05, 0.75]} c="#E8E2D4" />
		{[-1, 1].map((s) => <B key={s} p={[s * 0.7, 0.36, 0]} s={[0.05, 0.72, 0.7]} c="#9AA0A6" />)}
		<B p={[0.45, 0.4, 0]} s={[0.4, 0.62, 0.65]} c="#B8BDC2" />
		<B p={[0, 0.8, -0.18]} s={[0.25, 0.04, 0.18]} c="#2A2A2E" />
		<B p={[0, 0.95, -0.2]} s={[0.05, 0.3, 0.05]} c="#2A2A2E" />
		<B p={[0, 1.15, -0.18]} s={[0.72, 0.44, 0.04]} c="#1C1C1F" />
		<mesh position={[0, 1.15, -0.157]} material={mc(on ? '#7FC4F2' : '#0A0A0C', 0.4, on ? '#5FA8E8' : undefined, 0.8)}>
			<planeGeometry args={[0.66, 0.38]} />
		</mesh>
		<B p={[0, 0.775, 0.12]} s={[0.5, 0.02, 0.16]} c="#3A3A40" />
		<B p={[0.38, 0.78, 0.12]} s={[0.08, 0.03, 0.12]} c="#3A3A40" />
		<C p={[-0.55, 0.82, 0.1]} rt={0.045} h={0.12} c="#F4F1EA" />
		<B p={[-0.5, 0.78, -0.15]} s={[0.25, 0.04, 0.32]} c="#F7F7F2" r={[0, 0.2, 0]} />
	</group>
);
export const OfficeChair: React.FC<{p: Vec3; r?: Vec3; c?: string}> = ({p, r, c = '#2F3A4A'}) => (
	<group position={p} rotation={r}>
		<C p={[0, 0.05, 0]} rt={0.3} h={0.04} c="#222222" seg={5} />
		<C p={[0, 0.25, 0]} rt={0.03} h={0.4} c="#444444" />
		<B p={[0, 0.48, 0]} s={[0.5, 0.08, 0.48]} c={c} />
		<B p={[0, 0.85, -0.24]} s={[0.46, 0.6, 0.07]} c={c} />
	</group>
);
export const FilingCabinet: React.FC<{p: Vec3; r?: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.66, 0]} s={[0.5, 1.32, 0.6]} c="#9AA0A6" />
		{[0, 1, 2, 3].map((i) => (
			<group key={i}>
				<B p={[0, 0.18 + i * 0.32, 0.305]} s={[0.44, 0.28, 0.02]} c="#AEB4BA" />
				<B p={[0, 0.24 + i * 0.32, 0.325]} s={[0.14, 0.03, 0.03]} c="#6F757B" />
			</group>
		))}
	</group>
);
export const Whiteboard: React.FC<{p: Vec3; r?: Vec3; text?: string}> = ({p, r, text = 'Q4 GOALS'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0, 0.02]} s={[1.6, 1.0, 0.04]} c="#C9CDD2" />
		<B p={[0, 0, 0.045]} s={[1.52, 0.92, 0.01]} c="#FBFBF8" shadow={false} />
		<Sign p={[0, 0.25, 0.052]} w={1.0} h={0.2} text={text} opts={{fg: '#2E5AAC', face: 'sans', weight: 800}} />
		<mesh position={[-0.2, -0.15, 0.052]} material={mc('#E74C3C', 0.6)}>
			<planeGeometry args={[0.7, 0.025]} />
		</mesh>
		<mesh position={[0.35, -0.05, 0.052]} rotation={[0, 0, 0.6]} material={mc('#27AE60', 0.6)}>
			<planeGeometry args={[0.4, 0.025]} />
		</mesh>
	</group>
);
export const WaterCooler: React.FC<{p: Vec3; r?: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.5, 0]} s={[0.36, 1.0, 0.36]} c="#E9ECEF" />
		<C p={[0, 1.2, 0]} rt={0.15} h={0.4} m={mc('#8FD3F4', 0.2)} />
		<B p={[0, 0.8, 0.19]} s={[0.12, 0.08, 0.04]} c="#2E86C1" />
	</group>
);
const GOODS = ['#E74C3C', '#F1C40F', '#2E86C1', '#27AE60', '#E67E22', '#8E44AD', '#F4F1EA', '#16A085'];
/** Shop shelving unit, double-sided, running along local X. */
export const ShopShelf: React.FC<{p: Vec3; r?: Vec3; len?: number; seed?: string}> = ({p, r, len = 2.6, seed = 'sh'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.8, 0]} s={[len, 1.6, 0.06]} c="#E8E6E0" />
		<B p={[0, 0.06, 0]} s={[len, 0.12, 0.9]} c="#D6D3CB" />
		{[0, 1, 2, 3].map((i) => {
			const y = 0.14 + i * 0.4;
			const items: React.ReactNode[] = [];
			for (const side of [-1, 1]) {
				let x = -len / 2 + 0.1;
				let k = 0;
				while (x < len / 2 - 0.15) {
					const w = 0.12 + random(`${seed}${i}${side}${k}w`) * 0.1;
					const h = 0.14 + random(`${seed}${i}${side}${k}h`) * 0.16;
					items.push(<B key={`${side}${k}`} p={[x + w / 2, y + 0.03 + h / 2, side * 0.25]} s={[w, h, 0.3]} c={GOODS[Math.floor(random(`${seed}${i}${side}${k}c`) * GOODS.length)]} shadow={false} />);
					x += w + 0.02;
					k++;
				}
			}
			return (
				<group key={i}>
					<B p={[0, y, 0]} s={[len, 0.03, 0.9]} c="#F4F2EC" />
					{items}
				</group>
			);
		})}
	</group>
);
/** Row of glass-door drinks fridges (lit); local front = +Z. */
export const DrinkFridges: React.FC<{p: Vec3; r?: Vec3; count?: number}> = ({p, r, count = 4}) => (
	<group position={p} rotation={r}>
		{Array.from({length: count}, (_, i) => {
			const x = (i - (count - 1) / 2) * 0.9;
			return (
				<group key={i} position={[x, 0, 0]}>
					<B p={[0, 1.0, 0]} s={[0.88, 2.0, 0.7]} c="#2B2F36" />
					<mesh position={[0, 1.0, 0.352]} material={mc('#E8F6FF', 0.3, '#CFEFFF', 0.55)}>
						<planeGeometry args={[0.76, 1.8]} />
					</mesh>
					{[0, 1, 2, 3].map((k) =>
						Array.from({length: 5}, (_, j) => <C key={`${k}${j}`} p={[-0.28 + j * 0.14, 0.32 + k * 0.42, 0.2]} rt={0.04} h={0.22} c={GOODS[(i * 3 + k + j) % GOODS.length]} seg={6} />),
					)}
					<B p={[0.32, 1.0, 0.38]} s={[0.03, 0.6, 0.03]} c="#C9CDD2" />
				</group>
			);
		})}
	</group>
);
export const Checkout: React.FC<{p: Vec3; r?: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.48, 0]} s={[1.6, 0.96, 0.6]} c="#C0392B" />
		<B p={[0, 0.98, 0]} s={[1.66, 0.05, 0.66]} c="#ECEAE4" />
		<B p={[0.45, 1.1, -0.05]} s={[0.38, 0.2, 0.32]} c="#2A2A2E" r={[0, 0, 0]} />
		<B p={[0.45, 1.32, -0.12]} s={[0.32, 0.22, 0.04]} c="#1C1C1F" r={[-0.3, 0, 0]} />
		<mesh position={[0.45, 1.33, -0.095]} rotation={[-0.3, 0, 0]} material={mc('#3DDC84', 0.4, '#3DDC84', 0.7)}>
			<planeGeometry args={[0.27, 0.16]} />
		</mesh>
		<B p={[-0.4, 1.06, 0]} s={[0.5, 0.1, 0.3]} c="#F1C40F" />
	</group>
);

/* ───────── street pieces ───────── */
export const Car: React.FC<{p: Vec3; r?: Vec3; c?: string}> = ({p, r, c = '#D9B23A'}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.55, 0]} s={[3.6, 0.6, 1.7]} c={c} />
		<B p={[-0.15, 1.05, 0]} s={[1.9, 0.5, 1.5]} c={c} />
		<B p={[-0.15, 1.05, 0]} s={[1.75, 0.38, 1.52]} c="#1E2630" />
		<B p={[0.8, 1.05, 0]} s={[0.04, 0.4, 1.4]} c="#1E2630" r={[0, 0, 0.5]} />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <C key={`${sx}${sz}`} p={[sx * 1.15, 0.33, sz * 0.82]} rt={0.33} h={0.24} c="#151515" r={[Math.PI / 2, 0, 0]} seg={8} />))}
		{[-1, 1].map((sz) => <B key={sz} p={[1.81, 0.62, sz * 0.6]} s={[0.03, 0.14, 0.3]} c="#FFF4C2" />)}
		{[-1, 1].map((sz) => <B key={`t${sz}`} p={[-1.81, 0.62, sz * 0.6]} s={[0.03, 0.14, 0.3]} c="#C0392B" />)}
	</group>
);
export const StreetLamp: React.FC<{p: Vec3; on?: number}> = ({p, on = 0}) => (
	<group position={p}>
		<C p={[0, 2.0, 0]} rt={0.06} rb={0.09} h={4.0} c="#2B3038" seg={6} />
		<B p={[0.35, 3.95, 0]} s={[0.8, 0.08, 0.1]} c="#2B3038" />
		<B p={[0.7, 3.85, 0]} s={[0.4, 0.12, 0.3]} m={mc('#FFF4D6', 0.5, on > 0 ? '#FFD88A' : undefined, 1.2 * on)} />
		{on > 0 ? <pointLight position={[0.7, 3.6, 0]} intensity={6 * on} distance={10} decay={1.4} color="#FFD08A" /> : null}
	</group>
);
const STORE = ['#C0533A', '#3E7CB1', '#E0A93B', '#5B8C5A', '#8E5BA8', '#D98A6C'];
/** A row of shop fronts (local front = +Z) with awnings, lit windows and upper floors. */
export const StoreRow: React.FC<{p: Vec3; r?: Vec3; count?: number; mood?: Mood; signs?: string[]}> = ({p, r, count = 5, mood = 'day', signs = ['BAKERY', 'BOOKS', 'CAFE', 'SHOES', 'PHONES', 'FLOWERS']}) => {
	const lit = mood !== 'day';
	return (
		<group position={p} rotation={r}>
			{Array.from({length: count}, (_, i) => {
				const w = 3.2;
				const x = (i - (count - 1) / 2) * w;
				const h = 5 + random(`sr${i}`) * 3;
				const c = STORE[i % STORE.length];
				return (
					<group key={i} position={[x, 0, 0]}>
						<B p={[0, h / 2, -0.6]} s={[w - 0.04, h, 1.2]} {...(i % 2 ? {c: shade(c, 1)} : {m: tm(`brk${c}`, brickTex(shade(c, 0.9), 2, Math.round(h)))})} />
						<B p={[0, h + 0.1, -0.55]} s={[w + 0.06, 0.2, 1.3]} c={shade(c, 0.75)} />
						{/* shop window + door */}
						<mesh position={[-0.35, 1.25, 0.005]} material={mc(lit ? '#FFE2A8' : '#BFD9EA', 0.3, lit ? '#FFCF7A' : '#9CC3DB', lit ? 0.9 : 0.25)}>
							<planeGeometry args={[1.9, 1.6]} />
						</mesh>
						<B p={[-0.35, 0.22, 0.03]} s={[2.0, 0.44, 0.06]} c={shade(c, 0.7)} />
						<B p={[1.05, 1.05, 0.02]} s={[0.8, 2.1, 0.04]} c="#3A2A1C" />
						{/* awning */}
						<B p={[0, 2.45, 0.45]} s={[w - 0.2, 0.08, 1.0]} c={i % 2 ? '#F4F1EA' : shade(c, 0.6)} r={[0.35, 0, 0]} />
						{/* small details: lamps, number, camera, meter, flower boxes, blade sign; roof dish / antenna / chimney */}
						<FacadeDetails w={w - 0.1} h={h} base={3.05} floors={Math.floor((h - 3.6) / 1.3)} floorH={1.3} seed={`sr${i}`} night={lit} door={1.05} lampGap={0.5} meter={false} blade={false} shutters={false} />
						<group position={[0, h + 0.2, -0.6]}>
							<RoofDetails w={w - 0.2} d={1.2} seed={`srr${i}`} night={lit} />
						</group>
						<Sign p={[0, 2.95, 0.02]} w={2.2} h={0.4} text={signs[i % signs.length]} lit={lit} opts={{fg: '#FFFFFF', bg: shade(c, 0.55), face: 'sans', weight: 900}} />
						{/* upper windows */}
						{Array.from({length: Math.floor((h - 3.6) / 1.3)}, (_, k) =>
							[-0.8, 0.8].map((wx) => (
								<mesh key={`${k}${wx}`} position={[wx, 4.2 + k * 1.3, 0.005]} material={mc(lit && random(`uw${i}${k}${wx}`) > 0.4 ? '#FFE2A8' : '#2E3A4A', 0.3, lit && random(`uw${i}${k}${wx}`) > 0.4 ? '#FFCF7A' : undefined, 0.8)}>
									<planeGeometry args={[0.8, 0.9]} />
								</mesh>
							)),
						)}
					</group>
				);
			})}
		</group>
	);
};
export const StreetTree: React.FC<{p: Vec3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<B p={[0, 0.1, 0]} s={[0.9, 0.2, 0.9]} c="#7A6A58" />
		<C p={[0, 1.1, 0]} rt={0.08} rb={0.12} h={2.0} c="#6E4528" seg={6} />
		<mesh position={[0, 2.5, 0]} castShadow material={mc('#4E9F4E', 0.8)}>
			<icosahedronGeometry args={[0.9, 0]} />
		</mesh>
		<mesh position={[0.35, 2.2, 0.2]} castShadow material={mc('#5DB35A', 0.8)}>
			<icosahedronGeometry args={[0.6, 0]} />
		</mesh>
	</group>
);
export const Hydrant: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<C p={[0, 0.3, 0]} rt={0.12} rb={0.14} h={0.6} c="#D63A2F" seg={6} />
		<C p={[0, 0.65, 0]} rt={0.08} rb={0.12} h={0.12} c="#D63A2F" seg={6} />
		<C p={[0, 0.4, 0]} rt={0.05} h={0.38} c="#B83026" seg={6} r={[0, 0, Math.PI / 2]} />
	</group>
);
export const Bench: React.FC<{p: Vec3; r?: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		{[0, 1, 2].map((i) => <B key={i} p={[0, 0.45, -0.15 + i * 0.15]} s={[1.6, 0.05, 0.12]} c="#A0683E" />)}
		{[0, 1].map((i) => <B key={`b${i}`} p={[0, 0.7 + i * 0.16, -0.25]} s={[1.6, 0.1, 0.04]} c="#A0683E" />)}
		{[-1, 1].map((s) => <B key={s} p={[s * 0.7, 0.3, 0]} s={[0.06, 0.6, 0.5]} c="#2B3038" />)}
	</group>
);

/* ───────── the sets ───────── */
const W = 6;
const D = 5;
const H = 4.2;

/** Warm interior light for a room: a soft ceiling light plus window light. */
export const RoomLight: React.FC<{mood: Mood; window?: Vec3}> = ({mood, window}) => (
	<group>
		<pointLight position={[0, 2.9, 0.8]} intensity={mood === 'day' ? 2.4 : 3.4} distance={11} decay={1.2} color="#FFD9A8" castShadow={false} />
		{window ? <pointLight position={[window[0], window[1], window[2] + 0.9]} intensity={mood === 'day' ? 2.5 : 1.0} distance={6} decay={1.4} color={mood === 'day' ? '#E6F2FF' : mood === 'evening' ? '#FFB27A' : '#8FA2FF'} /> : null}
	</group>
);

export const Bedroom: React.FC<{mood?: Mood; frame?: number}> = ({mood = 'evening', frame = 0}) => (
	<group>
		<RoomShell w={W} d={D} h={H} floor={tm('bedfloor', woodTex('#A87449', 3, 2.5))} wall={tm('bedwall', speckTex('#9FB7C9', 0.05))} trim="#F4F1EA" />
		<Bed p={[-1.0, 0, -1.4]} duvet="#3D6CC0" />
		<Nightstand p={[0.25, 0, -2.2]} lamp={mood === 'day' ? 0 : 1} />
		<Nightstand p={[-2.3, 0, -2.2]} lamp={0} />
		<Window p={[1.7, 1.55, -2.49]} mood={mood} curtains="#E9C46A" />
		<Dresser p={[2.7, 0, -0.5]} r={[0, -Math.PI / 2, 0]} />
		<Rug p={[0.4, 0, 0.2]} w={2.6} d={1.8} c="#7D4E8C" border="#E9C46A" />
		<Frame p={[-1.0, 2.15, -2.49]} w={0.9} h={0.55} art="#E07A5F" seed="b1" />
		<WallClock p={[-2.99, 2.1, -0.6]} r={[0, Math.PI / 2, 0]} frame={frame} />
		<Door p={[-2.99, 0, 1.2]} r={[0, Math.PI / 2, 0]} />
		<Plant p={[2.55, 0, -2.1]} />
		<RoomLight mood={mood} window={[1.7, 1.55, -2.49]} />
	</group>
);

export const Kitchen: React.FC<{mood?: Mood; frame?: number}> = ({mood = 'day', frame = 0}) => (
	<group>
		<RoomShell w={W} d={D} h={H} floor={tm('kitfloor', tileTex('#EDE7DA', '#3E4A5A', '#B9B1A2', 6, 5))} wall={tm('kitwall', speckTex('#F2DFA8', 0.05))} trim="#F4F1EA" />
		<KitchenRun p={[-0.9, 0, -2.18]} w={4.2} mood={mood} />
		<Fridge p={[2.1, 0, -2.1]} />
		<DiningTable p={[0.6, 0, 0.7]} />
		<Chair p={[0.1, 0, 0.1]} />
		<Chair p={[1.1, 0, 0.1]} />
		<Chair p={[0.1, 0, 1.3]} r={[0, Math.PI, 0]} />
		<Pendant p={[0.6, 2.2, 0.7]} top={H} on={mood === 'day' ? 0.6 : 1} />
		<WallClock p={[2.99, 2.1, -0.4]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<Frame p={[2.99, 1.6, 0.6]} r={[0, -Math.PI / 2, 0]} art="#81B29A" seed="k1" />
		<Plant p={[-2.6, 0, 1.4]} s={0.9} />
		<RoomLight mood={mood} window={[-2.1, 1.85, -2.47]} />
	</group>
);

export const LivingRoom: React.FC<{mood?: Mood; frame?: number; tv?: boolean}> = ({mood = 'evening', frame = 0, tv = true}) => (
	<group>
		<RoomShell w={W} d={D} h={H} floor={tm('livfloor', woodTex('#8A5A36', 3, 2.5))} wall={tm('livwall', stripeTex('#E7D3B0', '#DDC59C', 14))} lower={tm('livlow', speckTex('#7E5A3C', 0.05))} trim="#F4F1EA" />
		<Sofa p={[-0.6, 0, -1.95]} />
		<CoffeeTable p={[-0.6, 0, -0.6]} />
		<TvStand p={[2.7, 0, -0.6]} r={[0, -Math.PI / 2, 0]} on={tv} />
		<Bookshelf p={[-2.45, 0, -2.3]} />
		<FloorLampTall p={[0.85, 0, -2.15]} on={mood === 'day' ? 0 : 1} />
		<Window p={[1.75, 1.6, -2.49]} w={1.2} h={1.3} mood={mood} curtains="#B5483F" />
		<Rug p={[-0.6, 0, -0.5]} w={3.0} d={2.0} c="#3D5A80" border="#E0C9A6" />
		<Frame p={[-1.1, 2.05, -2.49]} art="#E9C46A" seed="l1" />
		<Frame p={[-0.2, 2.15, -2.49]} w={0.45} h={0.6} art="#E07A5F" seed="l2" />
		<WallClock p={[-2.99, 2.1, 0.2]} r={[0, Math.PI / 2, 0]} frame={frame} />
		<Plant p={[2.55, 0, -2.15]} />
		<RoomLight mood={mood} window={[1.75, 1.6, -2.49]} />
	</group>
);

export const Office: React.FC<{mood?: Mood; frame?: number; board?: string}> = ({mood = 'day', frame = 0, board}) => (
	<group>
		<RoomShell w={W} d={D} h={H} floor={tm('offfloor', speckTex('#5D6B7E', 0.07, 4, 4))} wall={tm('offwall', speckTex('#E4E8EC', 0.04))} lower={tm('offlow', speckTex('#8FA7BF', 0.04))} trim="#F4F4F2" />
		<Window p={[0, 1.75, -2.49]} w={2.6} h={1.1} mood={mood} blinds />
		<Desk p={[-1.3, 0, -1.5]} />
		<Desk p={[1.3, 0, -1.5]} on={false} />
		<OfficeChair p={[-1.3, 0, -0.85]} r={[0, Math.PI, 0]} />
		<OfficeChair p={[1.3, 0, -0.85]} r={[0, Math.PI + 0.4, 0]} c="#5A2F2F" />
		<FilingCabinet p={[2.6, 0, -2.1]} />
		<Whiteboard p={[-2.99, 1.6, -0.6]} r={[0, Math.PI / 2, 0]} text={board} />
		<WaterCooler p={[2.7, 0, 0.6]} />
		<WallClock p={[2.99, 2.2, -0.6]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<Plant p={[-2.6, 0, -2.1]} s={1.1} />
		<RoomLight mood={mood} window={[0, 1.75, -2.49]} />
	</group>
);

export const ShopInterior: React.FC<{mood?: Mood; sign?: string}> = ({mood = 'day', sign = 'MINI MART'}) => (
	<group>
		<RoomShell w={W + 1} d={D + 1} h={H + 0.4} floor={tm('shopfloor', tileTex('#F2F0EA', '#DCD8CE', '#C4BFB2', 7, 6))} wall={tm('shopwall', speckTex('#F3E9D2', 0.04))} lower={tm('shoplow', speckTex('#2E7D5B', 0.04))} trim="#F4F1EA" />
		<DrinkFridges p={[-0.9, 0, -2.6]} count={5} />
		<Sign p={[-0.9, 2.75, -2.93]} w={3.0} h={0.45} text={sign} lit opts={{fg: '#FFFFFF', bg: '#C0392B', face: 'sans', weight: 900}} />
		<ShopShelf p={[-1.6, 0, 0.0]} r={[0, Math.PI / 2, 0]} seed="s1" />
		<ShopShelf p={[0.4, 0, 0.0]} r={[0, Math.PI / 2, 0]} seed="s2" />
		<Checkout p={[2.4, 0, 1.4]} r={[0, -Math.PI / 2, 0]} />
		<Plant p={[3.0, 0, -2.5]} s={0.9} />
		<RoomLight mood={mood} />
	</group>
);

export const Street: React.FC<{mood?: Mood; clear?: boolean; signs?: string[]}> = ({mood = 'day', clear = false, signs}) => {
	const lampOn = mood === 'day' ? 0 : 1;
	return (
		<group>
			{/* road + markings */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={tm('asph', asphaltTex(15, 2), 0.95)}>
				<planeGeometry args={[60, 7]} />
			</mesh>
			{Array.from({length: 12}, (_, i) => <B key={i} p={[-22 + i * 4, 0.005, 0]} s={[2, 0.01, 0.14]} c="#F4F1EA" shadow={false} />)}
			{/* sidewalks + kerbs */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, -5.0]} receiveShadow material={tm('pave', tileTex('#C9C4B8', undefined, '#ABA595', 30, 1.5))}>
				<planeGeometry args={[60, 3]} />
			</mesh>
			<B p={[0, 0.07, -3.5]} s={[60, 0.14, 0.12]} c="#B5B0A4" />
			<B p={[0, 0.07, -5.0]} s={[60, 0.14, 2.9]} c="#BDB8AC" shadow={false} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 5.0]} receiveShadow material={tm('pave', tileTex('#C9C4B8', undefined, '#ABA595', 30, 1.5))}>
				<planeGeometry args={[60, 3]} />
			</mesh>
			<B p={[0, 0.07, 3.5]} s={[60, 0.14, 0.12]} c="#B5B0A4" />
			<B p={[0, 0.07, 5.0]} s={[60, 0.14, 2.9]} c="#BDB8AC" shadow={false} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={mc('#7DAF6A', 0.95)}>
				<planeGeometry args={[200, 200]} />
			</mesh>
			<StoreRow p={[0, 0.14, -6.5]} count={6} mood={mood} signs={signs} />
			{clear ? null : (
				<group>
			{[-5, 3.5, 10].map((x) => <StreetLamp key={x} p={[x, 0.14, -3.8]} on={lampOn} />)}
			{[-3, 3, 9].map((x) => <StreetTree key={x} p={[x, 0.14, -4.0]} />)}
			<Hydrant p={[1.3, 0.14, -3.8]} />
			<Bench p={[-1.5, 0.14, -5.6]} />
			<Car p={[-4.5, 0, -2.3]} c="#D9B23A" />
			<Car p={[5.5, 0, -2.3]} c="#3E7CB1" />
			<Car p={[-7.5, 0, 1.8]} r={[0, Math.PI, 0]} c="#C0392B" />
				</group>
			)}
		</group>
	);
};

/** One component for every set. */
export const RoomSet: React.FC<{kind: RoomKind; mood?: Mood; frame?: number; clear?: boolean; board?: string; dressed?: boolean}> = ({kind, mood, frame = 0, clear, board, dressed}) => {
	if (dressed)
		return (
			<group>
				<RoomSet kind={kind} mood={mood} frame={frame} clear={clear} board={board} />
				<RoomDressing kind={kind} frame={frame} mood={mood} />
			</group>
		);
	switch (kind) {
		case 'bedroom':
			return <Bedroom mood={mood} frame={frame} />;
		case 'kitchen':
			return <Kitchen mood={mood} frame={frame} />;
		case 'living':
			return <LivingRoom mood={mood} frame={frame} />;
		case 'office':
			return <Office mood={mood} frame={frame} board={board} />;
		case 'shop':
			return <ShopInterior mood={mood} />;
		case 'street':
			return <Street mood={mood} clear={clear} />;
	}
};

type Cam = {position: Vec3; target: Vec3; fov?: number};
/** Where to stand the hero in each set, the sky colour for Stage3D, and two ready camera moves (wide, close). */
export const ROOMS: Record<RoomKind, {spot: Vec3; facing: number; sky: string; wide: [Cam, Cam]; close: [Cam, Cam]}> = {
	bedroom: {spot: [0.6, 0, 0.3], facing: -0.25, sky: '#2B2F45', wide: [{position: [1.6, 1.7, 5.6], target: [-0.2, 1.1, -1.0], fov: 46}, {position: [1.2, 1.6, 4.8], target: [-0.1, 1.1, -1.0], fov: 46}], close: [{position: [1.3, 1.6, 2.2], target: [0.6, 1.5, 0.3], fov: 40}, {position: [1.15, 1.6, 1.95], target: [0.6, 1.5, 0.3], fov: 40}]},
	kitchen: {spot: [-0.7, 0, -0.9], facing: 0.15, sky: '#BFE3F2', wide: [{position: [1.9, 1.8, 5.6], target: [-0.3, 1.1, -1.0], fov: 46}, {position: [1.5, 1.7, 4.8], target: [-0.3, 1.1, -1.0], fov: 46}], close: [{position: [-0.1, 1.6, 1.0], target: [-0.7, 1.45, -0.9], fov: 40}, {position: [-0.2, 1.6, 0.75], target: [-0.7, 1.45, -0.9], fov: 40}]},
	living: {spot: [0.5, 0, -0.2], facing: -0.35, sky: '#2B2F45', wide: [{position: [-1.4, 1.7, 5.6], target: [0.2, 1.1, -1.0], fov: 46}, {position: [-1.0, 1.6, 4.8], target: [0.2, 1.1, -1.0], fov: 46}], close: [{position: [0.0, 1.6, 1.7], target: [0.5, 1.5, -0.2], fov: 40}, {position: [0.05, 1.6, 1.45], target: [0.5, 1.5, -0.2], fov: 40}]},
	office: {spot: [-0.2, 0, -0.3], facing: 0.2, sky: '#BFE3F2', wide: [{position: [1.6, 1.8, 5.6], target: [0, 1.15, -1.0], fov: 46}, {position: [1.2, 1.7, 4.8], target: [0, 1.15, -1.0], fov: 46}], close: [{position: [0.4, 1.6, 1.6], target: [-0.2, 1.5, -0.3], fov: 40}, {position: [0.3, 1.6, 1.35], target: [-0.2, 1.5, -0.3], fov: 40}]},
	shop: {spot: [-0.6, 0, 1.2], facing: 0.3, sky: '#BFE3F2', wide: [{position: [1.0, 1.9, 6.6], target: [-0.6, 1.1, -1.0], fov: 46}, {position: [0.7, 1.8, 5.8], target: [-0.6, 1.1, -1.0], fov: 46}], close: [{position: [0.1, 1.6, 3.2], target: [-0.6, 1.45, 1.2], fov: 40}, {position: [0.0, 1.6, 2.95], target: [-0.6, 1.45, 1.2], fov: 40}]},
	street: {spot: [0, 0.14, -4.4], facing: 0.1, sky: '#9ED3F0', wide: [{position: [3.5, 2.2, 6.0], target: [0, 1.6, -4.5], fov: 46}, {position: [2.5, 2.0, 5.0], target: [0, 1.6, -4.5], fov: 46}], close: [{position: [0.6, 1.75, -2.0], target: [0, 1.6, -4.4], fov: 40}, {position: [0.5, 1.75, -2.3], target: [0, 1.6, -4.4], fov: 40}]},
};

/** Stage3D settings tuned for each set + mood (low studio reflections keep colours rich; dimmer day light lets the
 *  room's own lamps show). Spread into <Stage3D {...roomStage('kitchen', 'day')} …>. */
export const roomStage = (kind: RoomKind, mood: Mood = 'day') => ({
	look: 'day' as const,
	sky: ROOMS[kind].sky,
	floor: 0,
	lowPoly: true,
	fogNear: 40,
	fogFar: 160,
	far: 300,
	dim: kind === 'street' ? (mood === 'day' ? 1 : 0.55) : mood === 'day' ? 0.62 : 0.34,
	envIntensity: kind === 'street' ? 0.6 : mood === 'day' ? 0.4 : 0.28,
});
