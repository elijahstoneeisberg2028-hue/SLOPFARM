/**
 * Kit for Money Mistakes "Your Bitcoin Password Is Tattooed on a Goat": a curved tattoo that hugs the goat's side (and
 * can be revealed left to right as the artist works), a tattoo shop, tattoo chair and machine, a goat-catcher's net, hay
 * bales, a hay mountain and a hay stand. Generic, unbranded. Overhaul look: works with <Stage3D lowPoly>.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {B, Frame, Plant, RoomLight, RoomShell, mc, speckTex, tileTex, tm, Window} from './Rooms3D';
import {Sign} from './Buildings3D';
import {labelTexture, type Vec3} from './materials';

/* ------------------------------------------------------------------ tattoo on a goat */
/* The kit Goat's body is a capsule centred at y 0.52: 0.16 wide (x), 0.144 tall (y), straight for 0.36 m along z. */
const RX = 0.166;
const RY = 0.15;
const BODY_Y = 0.52;

/** Curved strip of plane wrapped onto the goat's side. `side` -1 = the goat's left (local -X), +1 = right. Text reads
 *  left-to-right for someone looking at that side. `reveal` 0..1 shows only the first part of the text. */
const flankGeom = (side: number, len: number, h: number, yc: number, reveal: number) => {
	const g = new THREE.PlaneGeometry(len * reveal, h, 24, 8);
	const pos = g.attributes.position as THREE.BufferAttribute;
	const uv = g.attributes.uv as THREE.BufferAttribute;
	for (let i = 0; i < pos.count; i++) {
		const u = pos.getX(i) + len * reveal / 2 - len / 2; // along the body, left edge stays put
		const a = (pos.getY(i) + yc) / RY; // angle up from the side's equator
		pos.setXYZ(i, side * RX * Math.cos(a), BODY_Y + RY * Math.sin(a), -side * u);
		uv.setX(i, uv.getX(i) * reveal);
	}
	g.computeVertexNormals();
	return g;
};

export const FlankText: React.FC<{text: string; side: -1 | 1; len?: number; h?: number; y?: number; ink?: string; size?: number; reveal?: number}> = ({text, side, len = 0.34, h = 0.1, y = 0, ink = '#1D2B55', size, reveal = 1}) => {
	const q = Math.max(0.001, Math.round(reveal * 24) / 24);
	const geom = useMemo(() => flankGeom(side, len, h, y, q), [side, len, h, y, q]);
	const th = Math.round((1024 * h) / len);
	const fit = Math.min(th * 0.8, (1024 * 0.94) / (0.6 * Math.max(1, text.length))); // mono glyphs are ~0.6 em wide
	const tex = labelTexture(text, {fg: ink, bg: 'transparent', face: 'mono', weight: 900, w: 1024, h: th, size: Math.round(size ?? fit)});
	return (
		<mesh geometry={geom}>
			<meshStandardMaterial map={tex} transparent side={THREE.DoubleSide} roughness={0.7} envMapIntensity={0.2} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
		</mesh>
	);
};

export const PASSWORD = '8xQ#7!pZ2k';

/** The goat's tattoos: PASSWORD + the code on its left side, WRONG SIDE on its right. Put inside the goat's group. */
export const GoatInk: React.FC<{code?: string; left?: boolean; right?: boolean; reveal?: number; crowd?: boolean}> = ({code = PASSWORD, left = true, right = true, reveal = 1, crowd = false}) => (
	<group>
		{left ? (
			<group>
				{reveal > 0.02 ? <FlankText text="PASSWORD:" side={-1} len={0.2} h={0.045} y={0.05} /> : null}
				<FlankText text={code} side={-1} len={0.34} h={0.085} y={-0.03} reveal={reveal} />
			</group>
		) : null}
		{right ? crowd ? <FlankText text={code} side={1} len={0.34} h={0.085} y={-0.01} /> : <FlankText text="WRONG SIDE" side={1} len={0.34} h={0.09} y={0} ink="#B3122E" /> : null}
	</group>
);

/* ------------------------------------------------------------------ tattoo shop */
/** Padded tattoo bench along X (seat top at y 0.62), chrome base. */
export const TattooChair: React.FC = () => (
	<group>
		<B p={[0, 0.06, 0]} s={[0.7, 0.12, 0.5]} c="#9AA3AD" />
		<B p={[0, 0.33, 0]} s={[0.12, 0.45, 0.12]} c="#B9C2CC" />
		<B p={[0, 0.58, 0]} s={[1.15, 0.09, 0.5]} c="#161616" />
		<B p={[-0.62, 0.74, 0]} s={[0.12, 0.3, 0.48]} c="#161616" r={[0, 0, 0.25]} />
	</group>
);

/** A tattoo machine (pen-style with a coil cable), tip at the origin pointing -Y. */
export const TattooMachine: React.FC = () => (
	<group>
		<mesh position={[0, 0.06, 0]} material={mc('#2B2F36', 0.4)}>
			<cylinderGeometry args={[0.014, 0.009, 0.12, 10]} />
		</mesh>
		<mesh position={[0, 0.005, 0]} material={mc('#C9CFD6', 0.25)}>
			<coneGeometry args={[0.006, 0.02, 8]} />
		</mesh>
		<mesh position={[0, 0.125, 0]} material={mc('#E03131', 0.5)}>
			<cylinderGeometry args={[0.015, 0.015, 0.02, 10]} />
		</mesh>
	</group>
);

/** Small reception counter (top at y 0.95), face +Z. */
export const ShopCounter: React.FC<{p: Vec3; r?: Vec3}> = ({p, r}) => (
	<group position={p} rotation={r}>
		<B p={[0, 0.46, 0]} s={[1.3, 0.92, 0.55]} c="#2A2A30" />
		<B p={[0, 0.935, 0]} s={[1.38, 0.05, 0.62]} c="#B88A4E" />
		<B p={[0.35, 0.99, -0.05]} s={[0.22, 0.06, 0.16]} c="#3A3A40" />
	</group>
);

const FLASH = ['♥', '⚓', '★', '☠', '♦', '☂'];
/** Tattoo shop: dark teal walls, checker floor, a wall of flash art, neon TATTOO sign, reception counter, window. */
export const TattooShop: React.FC<{counter?: Vec3}> = ({counter = [1.55, 0, -0.55]}) => (
	<group>
		<RoomShell w={6} d={5} h={3.4} floor={tm('tatfloor', tileTex('#EDE7DA', '#1E1E22', '#A9A396', 7, 6))} wall={tm('tatwall', speckTex('#2F5D62', 0.05))} lower={tm('tatlow', speckTex('#7A2E2E', 0.05))} trim="#E9D8B8" />
		<Sign p={[-2.4, 2.75, -2.47]} w={1.1} h={0.32} text="TATTOO" lit opts={{fg: '#FF4FA3', bg: '#14141A', face: 'sans', weight: 900}} res={160} />
		{FLASH.map((s, i) => (
			<group key={i}>
				<Frame p={[-1.75 + (i % 3) * 0.62, 1.95 - Math.floor(i / 3) * 0.55, -2.47]} w={0.48} h={0.42} art="#F4EBD8" seed={`fl${i}`} />
				<Sign p={[-1.75 + (i % 3) * 0.62, 1.95 - Math.floor(i / 3) * 0.55, -2.44]} w={0.3} h={0.3} text={s} opts={{fg: ['#C0392B', '#1D2B55', '#E0A800', '#111111', '#2E8B57', '#8E44AD'][i]!, bg: 'transparent', face: 'sans', weight: 900}} />
			</group>
		))}
		<Window p={[1.6, 1.75, -2.47]} w={1.3} h={1.1} mood="day" />
		<ShopCounter p={counter} />
		<Plant p={[-2.55, 0, 1.6]} s={0.9} />
		<RoomLight mood="day" window={[1.6, 1.75, -2.47]} />
		<pointLight position={[0.3, 2.6, 0.8]} intensity={2.2} distance={4} decay={1.5} color="#FFE7C2" />
	</group>
);

/* ------------------------------------------------------------------ catching */
/** A goat-catcher's net: hoop (radius 0.32) at the origin facing +Y with a mesh bag hanging below it. */
export const CatchNet: React.FC<{bag?: number}> = ({bag = 0.55}) => (
	<group>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={mc('#C0392B', 0.5)}>
			<torusGeometry args={[0.32, 0.015, 6, 28]} />
		</mesh>
		<mesh position={[0, -bag / 2, 0]} rotation={[Math.PI, 0, 0]}>
			<coneGeometry args={[0.32, bag, 14, 4, true]} />
			<meshStandardMaterial color="#D9D2C3" wireframe />
		</mesh>
	</group>
);

/** A straight stick between two points (world space), e.g. a net pole held in a goat's mouth. */
export const Stick: React.FC<{a: Vec3; b: Vec3; r?: number; c?: string}> = ({a, b, r = 0.02, c = '#8B5A35'}) => {
	const va = new THREE.Vector3(...a);
	const vb = new THREE.Vector3(...b);
	const mid = va.clone().add(vb).multiplyScalar(0.5);
	const len = va.distanceTo(vb);
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
	return (
		<mesh position={mid} quaternion={q} material={mc(c, 0.7)} castShadow>
			<cylinderGeometry args={[r, r, len, 8]} />
		</mesh>
	);
};

/* ------------------------------------------------------------------ hay */
const hayMat = () => tm('hay', speckTex('#E2C15A', 0.18, 3, 3));
/** A hay bale (0.7 × 0.4 × 0.45), origin at its base, with two twine bands. */
export const HayBale: React.FC<{s?: number}> = ({s = 1}) => (
	<group scale={s}>
		<mesh position={[0, 0.2, 0]} material={hayMat()} castShadow receiveShadow>
			<boxGeometry args={[0.7, 0.4, 0.45]} />
		</mesh>
		{[-0.18, 0.18].map((x) => (
			<B key={x} p={[x, 0.2, 0]} s={[0.025, 0.41, 0.46]} c="#9C6B2E" shadow={false} />
		))}
	</group>
);

/** A mountain of hay: a stepped pyramid of bales under a loose cone, `level` 0..1 grows it. Top at about y 2.6 × level. */
export const HayMountain: React.FC<{level?: number; seed?: string}> = ({level = 1, seed = 'hm'}) => {
	const bales = useMemo(() => {
		const out: Array<{p: Vec3; r: number}> = [];
		for (let row = 0; row < 5; row++) {
			const n = 7 - row;
			for (let i = 0; i < n; i++)
				for (let k = 0; k < Math.max(1, n - 2); k++) out.push({p: [(i - (n - 1) / 2) * 0.72 + (random(`${seed}x${row}${i}${k}`) - 0.5) * 0.08, row * 0.4, (k - (Math.max(1, n - 2) - 1) / 2) * 0.48], r: (random(`${seed}r${row}${i}${k}`) - 0.5) * 0.25});
		}
		return out;
	}, [seed]);
	return (
		<group scale={[1, Math.max(0.001, level), 1]}>
			{bales.map((b, i) => (
				<group key={i} position={b.p} rotation={[0, b.r, 0]}>
					<HayBale />
				</group>
			))}
			<mesh position={[0, 2.15, 0]} material={hayMat()} castShadow>
				<coneGeometry args={[0.9, 0.9, 9]} />
			</mesh>
		</group>
	);
};

/** A hay stand: a wooden stall (counter top at y 1.0) with bales, a HAY sign and a price board. Face +Z. */
export const HayStand: React.FC<{price?: string}> = ({price = '$40,000,000'}) => (
	<group>
		<B p={[0, 0.5, 0]} s={[1.7, 1.0, 0.7]} c="#A0683E" />
		<B p={[0, 1.02, 0.02]} s={[1.8, 0.05, 0.8]} c="#7A4A28" />
		{[-0.85, 0.85].map((x) => (
			<B key={x} p={[x, 1.45, -0.3]} s={[0.08, 2.9, 0.08]} c="#7A4A28" />
		))}
		<B p={[0, 2.85, -0.1]} s={[2.0, 0.12, 1.0]} c="#E2C15A" r={[0.25, 0, 0]} />
		<Sign p={[0, 2.45, -0.25]} w={1.4} h={0.42} text="HAY" opts={{fg: '#3A2A08', bg: '#E2C15A', face: 'sans', weight: 900}} res={160} />
		<Sign p={[0, 0.6, 0.355]} w={1.5} h={0.3} text={price} opts={{fg: '#1E7A3A', bg: '#F4F1EA', face: 'sans', weight: 900}} res={160} />
		{[-0.55, 0.55].map((x) => (
			<group key={x} position={[x * 1.6, 0, 0.75]}>
				<HayBale />
			</group>
		))}
	</group>
);

/** A shop-window poster: GOAT SPECIAL over the copied code. Face +Z. */
export const GoatSpecial: React.FC<{code?: string}> = ({code = PASSWORD}) => (
	<group>
		<B p={[0, 0, -0.01]} s={[1.5, 0.75, 0.01]} c="#F4F1EA" shadow={false} />
		<Sign p={[0, 0.17, 0]} w={1.4} h={0.3} text="GOAT SPECIAL" opts={{fg: '#B3122E', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
		<Sign p={[0, -0.17, 0]} w={1.3} h={0.26} text={code} opts={{fg: '#1D2B55', bg: 'transparent', face: 'mono', weight: 900}} res={160} />
	</group>
);
