/**
 * 3D kit for Money Mistakes #13 "You Borrowed a Billion Dollars From Future You". FICTIONAL props only:
 * a suburban house front with an opening door, a lawn and path, a ponytail, a walking cane, a crate seat,
 * a laundry line and landing-gear wheels for the parked jet. Conventions as the rest of the kit.
 */
import React from 'react';
import * as THREE from 'three';

const mat = (c: string, roughness = 0.75, metalness = 0, emissive?: string, ei = 0) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.3, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const FM = {
	wall: mat('#F1E6CF', 0.9),
	trim: mat('#FFFFFF', 0.7),
	door: mat('#C2412F', 0.55),
	knob: mat('#D9B24A', 0.3, 0.9),
	roof: mat('#5A4A44', 0.85),
	step: mat('#B9B2A6', 0.9),
	path: mat('#CFC8BC', 0.95),
	interior: mat('#2A221C', 1),
	glass: mat('#7FB6D9', 0.15, 0.3),
	glassNight: mat('#F2C46B', 0.4, 0, '#F2B84B', 1.1),
	lamp: mat('#FFF1C9', 0.3, 0, '#FFE19A', 2.0),
	hair: mat('#8E8A85', 0.85),
	band: mat('#3B6FD8', 0.6),
	cane: mat('#6B4A2E', 0.6),
	crate: mat('#B98A55', 0.85),
	rope: mat('#E9E2D3', 0.9),
	sock: mat('#E2413A', 0.8),
	shirt: mat('#F4F0E6', 0.85),
	tyre: mat('#1E1E20', 0.7),
	hedge: mat('#3E8E3A', 0.9),
};

/** House front (facade on z = -2.2, door centred at x = 0, 1.0 × 2.1). `open` 0..1 swings the door in. `night` lights the windows. */
export const HouseFront: React.FC<{open?: number; night?: boolean}> = ({open = 0, night = false}) => (
	<group position={[0, 0, -2.2]}>
		{/* wall with a door hole: three slabs */}
		<mesh position={[-2.75, 1.6, 0]} material={FM.wall} castShadow receiveShadow>
			<boxGeometry args={[4.5, 3.2, 0.2]} />
		</mesh>
		<mesh position={[2.75, 1.6, 0]} material={FM.wall} castShadow receiveShadow>
			<boxGeometry args={[4.5, 3.2, 0.2]} />
		</mesh>
		<mesh position={[0, 2.65, 0]} material={FM.wall} castShadow receiveShadow>
			<boxGeometry args={[1.0, 1.1, 0.2]} />
		</mesh>
		{/* door frame trim */}
		{[-0.55, 0.55].map((x) => (
			<mesh key={x} position={[x, 1.05, 0.11]} material={FM.trim}>
				<boxGeometry args={[0.1, 2.2, 0.04]} />
			</mesh>
		))}
		<mesh position={[0, 2.15, 0.11]} material={FM.trim}>
			<boxGeometry args={[1.2, 0.1, 0.04]} />
		</mesh>
		{/* dark hallway behind the door */}
		<mesh position={[0, 1.05, -0.6]} material={FM.interior}>
			<boxGeometry args={[1.0, 2.1, 1.0]} />
		</mesh>
		{/* the door, hinged on its left edge */}
		<group position={[-0.5, 0, 0]} rotation={[0, -open * 1.5, 0]}>
			<mesh position={[0.5, 1.05, 0]} material={FM.door} castShadow>
				<boxGeometry args={[0.98, 2.08, 0.06]} />
			</mesh>
			<mesh position={[0.88, 1.0, 0.05]} material={FM.knob}>
				<sphereGeometry args={[0.035, 10, 8]} />
			</mesh>
		</group>
		{/* windows */}
		{[-2.6, 2.6].map((x) => (
			<group key={x} position={[x, 1.7, 0.11]}>
				<mesh material={FM.trim}>
					<boxGeometry args={[1.3, 1.1, 0.04]} />
				</mesh>
				<mesh position={[0, 0, 0.025]} material={night ? FM.glassNight : FM.glass}>
					<boxGeometry args={[1.15, 0.95, 0.02]} />
				</mesh>
			</group>
		))}
		{/* porch light */}
		<mesh position={[0.8, 2.3, 0.16]} material={FM.lamp}>
			<sphereGeometry args={[0.07, 12, 10]} />
		</mesh>
		{night ? <pointLight position={[0.8, 2.25, 0.7]} intensity={6} distance={6} decay={1.4} color="#FFD98A" /> : null}
		{/* gable roof, ridge along X */}
		{[
			[-0.15, 0.6],
			[-1.81, -0.6],
		].map(([z, r], i) => (
			<mesh key={i} position={[0, 3.75, z!]} rotation={[r!, 0, 0]} material={FM.roof} castShadow>
				<boxGeometry args={[10.6, 0.14, 2.0]} />
			</mesh>
		))}
		{/* porch step + path + hedges */}
		<mesh position={[0, 0.07, 0.55]} material={FM.step} receiveShadow castShadow>
			<boxGeometry args={[1.8, 0.14, 0.9]} />
		</mesh>
		<mesh position={[0, 0.005, 5]} rotation={[-Math.PI / 2, 0, 0]} material={FM.path} receiveShadow>
			<planeGeometry args={[1.2, 9]} />
		</mesh>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[s * 2.4, 0.35, 0.45]} material={FM.hedge} castShadow>
				<boxGeometry args={[2.8, 0.7, 0.6]} />
			</mesh>
		))}
	</group>
);

/** Head prop: a grey ponytail with a blue hair tie (origin at head centre). */
export const Ponytail: React.FC = () => (
	<group position={[0, 0.03, -0.15]} rotation={[0.95, 0, 0]}>
		<mesh position={[0, -0.1, 0]} material={FM.hair} castShadow>
			<capsuleGeometry args={[0.05, 0.14, 6, 10]} />
		</mesh>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={FM.band}>
			<torusGeometry args={[0.05, 0.02, 8, 16]} />
		</mesh>
	</group>
);

/** Walking cane for a hand (hangs down from the grip). */
export const Cane: React.FC = () => (
	<group>
		<mesh position={[0, -0.45, 0.02]} material={FM.cane} castShadow>
			<cylinderGeometry args={[0.014, 0.014, 0.9, 8]} />
		</mesh>
		<mesh position={[0, 0.0, 0.07]} rotation={[0, Math.PI / 2, 0]} material={FM.cane}>
			<torusGeometry args={[0.05, 0.014, 6, 12, Math.PI]} />
		</mesh>
	</group>
);

/** A wooden crate to sit on (top at y = 0.45). */
export const Crate: React.FC = () => (
	<mesh position={[0, 0.225, 0]} material={FM.crate} castShadow receiveShadow>
		<boxGeometry args={[0.55, 0.45, 0.45]} />
	</mesh>
);

/** A laundry line between two points with a sock and a shirt on it. */
export const LaundryLine: React.FC<{from: [number, number, number]; to: [number, number, number]; frame?: number}> = ({from, to, frame = 0}) => {
	const dx = to[0] - from[0];
	const dy = to[1] - from[1];
	const dz = to[2] - from[2];
	const len = Math.hypot(dx, dy, dz);
	const mid: [number, number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
	const yaw = Math.atan2(-dz, dx);
	const sway = Math.sin(frame * 0.15) * 0.15;
	return (
		<group position={mid} rotation={[0, yaw, 0]}>
			<mesh rotation={[0, 0, Math.PI / 2]} material={FM.rope}>
				<cylinderGeometry args={[0.008, 0.008, len, 5]} />
			</mesh>
			<group position={[-len * 0.2, -0.02, 0]} rotation={[sway, 0, 0]}>
				<mesh position={[0, -0.18, 0]} material={FM.shirt}>
					<boxGeometry args={[0.42, 0.36, 0.02]} />
				</mesh>
			</group>
			<group position={[len * 0.15, -0.02, 0]} rotation={[sway * 1.3, 0, 0]}>
				<mesh position={[0, -0.12, 0]} material={FM.sock}>
					<boxGeometry args={[0.09, 0.24, 0.02]} />
				</mesh>
			</group>
		</group>
	);
};

/** Landing-gear wheels under a parked jet (put at the jet's scaled belly). */
export const Wheels: React.FC = () => (
	<group>
		{[
			[-2.2, 0],
			[0.8, 0.5],
			[0.8, -0.5],
		].map(([x, z], i) => (
			<group key={i} position={[x!, 0.16, z!]}>
				<mesh position={[0, 0.22, 0]} material={FM.step}>
					<cylinderGeometry args={[0.03, 0.03, 0.4, 6]} />
				</mesh>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={FM.tyre} castShadow>
					<cylinderGeometry args={[0.16, 0.16, 0.12, 14]} />
				</mesh>
			</group>
		))}
	</group>
);
