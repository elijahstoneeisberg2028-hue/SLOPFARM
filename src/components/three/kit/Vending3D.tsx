/**
 * Kit for "This Vending Machine Sells Vending Machines" (FICTIONAL comedy). Generic props only: an unbranded snack
 * machine, Chewbert (the channel's goat, with his green bow tie), a flying saucer and a crowd of machines drawn with
 * instancing so a street, a city or a galaxy of them stays cheap.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import {Goat, type GoatFace, type GoatHD} from './BuyLow3D';
import {blinkAt} from './Faces3D';
import {Sign} from './Buildings3D';
import type {Vec3} from './materials';

const SNACK = ['#E8473F', '#F2B43A', '#3E8FE0', '#4CB76A', '#B05FD8', '#F07F2E'];
const VM = {
	body: new THREE.MeshStandardMaterial({color: '#D8DDE3', roughness: 0.45, metalness: 0.25}),
	trim: new THREE.MeshStandardMaterial({color: '#2B3038', roughness: 0.5, metalness: 0.3}),
	glass: new THREE.MeshStandardMaterial({color: '#AFC8D8', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28}),
	inside: new THREE.MeshStandardMaterial({color: '#20252C', roughness: 0.8}),
	slot: new THREE.MeshStandardMaterial({color: '#0B0D10', roughness: 0.9}),
	glow: new THREE.MeshBasicMaterial({color: '#9FE3FF', toneMapped: false}),
	snacks: SNACK.map((c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.6})),
	saucer: new THREE.MeshStandardMaterial({color: '#B9C2CC', roughness: 0.3, metalness: 0.7}),
	dome: new THREE.MeshStandardMaterial({color: '#8FE6C4', roughness: 0.1, transparent: true, opacity: 0.55}),
	lamp: new THREE.MeshBasicMaterial({color: '#FFE36B', toneMapped: false}),
	bow: new THREE.MeshStandardMaterial({color: '#1F9D55', roughness: 0.5}),
};

/** An unbranded snack machine, 0.9 × 1.85 × 0.75 m, front +Z. */
export const VendingMachine: React.FC<{lit?: number; empty?: boolean; soldOut?: boolean; dropOpen?: number}> = ({lit = 1, empty = false, soldOut = false, dropOpen = 0}) => (
	<group>
		<mesh position={[0, 0.925, 0]} material={VM.body} castShadow receiveShadow>
			<boxGeometry args={[0.9, 1.85, 0.75]} />
		</mesh>
		{/* window */}
		<mesh position={[-0.1, 1.1, 0.376]} material={VM.inside}>
			<planeGeometry args={[0.58, 1.2]} />
		</mesh>
		{!empty
			? [0, 1, 2, 3, 4].map((r) =>
					[0, 1, 2, 3].map((c) => (
						<mesh key={`${r}${c}`} position={[-0.31 + c * 0.14, 0.62 + r * 0.24, 0.36]} material={VM.snacks[(r * 3 + c) % SNACK.length]}>
							<boxGeometry args={[0.1, 0.15, 0.05]} />
						</mesh>
					)),
				)
			: null}
		{[0, 1, 2, 3, 4].map((r) => (
			<mesh key={r} position={[-0.1, 0.535 + r * 0.24, 0.37]} material={VM.trim}>
				<boxGeometry args={[0.58, 0.015, 0.03]} />
			</mesh>
		))}
		<mesh position={[-0.1, 1.1, 0.385]} material={VM.glass}>
			<planeGeometry args={[0.6, 1.22]} />
		</mesh>
		{/* lit header */}
		<mesh position={[0, 1.78, 0.377]}>
			<planeGeometry args={[0.84, 0.1]} />
			<meshBasicMaterial color={new THREE.Color('#2A6CF0').multiplyScalar(0.4 + 0.6 * lit)} toneMapped={false} />
		</mesh>
		<Sign p={[0, 1.78, 0.379]} w={0.6} h={0.08} text="SNACKS" lit opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
		{/* keypad + coin slot */}
		<mesh position={[0.33, 1.15, 0.377]} material={VM.trim}>
			<planeGeometry args={[0.16, 0.42]} />
		</mesh>
		{[0, 1, 2].map((r) =>
			[0, 1].map((c) => (
				<mesh key={`${r}${c}`} position={[0.3 + c * 0.06, 1.22 - r * 0.07, 0.38]} material={VM.glow}>
					<boxGeometry args={[0.04, 0.04, 0.01]} />
				</mesh>
			)),
		)}
		<mesh position={[0.33, 0.98, 0.38]} material={VM.slot}>
			<boxGeometry args={[0.012, 0.07, 0.01]} />
		</mesh>
		{/* drop flap */}
		<mesh position={[-0.1, 0.28, 0.377]} material={VM.slot}>
			<planeGeometry args={[0.58, 0.22]} />
		</mesh>
		<group position={[-0.1, 0.39, 0.38]} rotation={[dropOpen * 1.2, 0, 0]}>
			<mesh position={[0, -0.11, 0]} material={VM.trim}>
				<boxGeometry args={[0.56, 0.2, 0.015]} />
			</mesh>
		</group>
		{/* glow on the ground in front */}
		{lit > 0 ? (
			<pointLight position={[0, 1.1, 0.8]} intensity={0.9 * lit} distance={2.4} color="#A8E0FF" />
		) : null}
		{soldOut ? (
			<group position={[-0.1, 1.15, 0.39]} rotation={[0, 0, -0.18]}>
				<mesh>
					<planeGeometry args={[0.6, 0.18]} />
					<meshBasicMaterial color="#D62020" toneMapped={false} />
				</mesh>
				<Sign p={[0, 0, 0.002]} w={0.56} h={0.14} text="SOLD OUT" lit opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
			</group>
		) : null}
	</group>
);

/** Chewbert: the channel's goat, always in his green bow tie. Faces +Z, about 0.95 m tall. */
export const Chewbert: React.FC<{frame?: number; face?: GoatFace; chewing?: boolean; headTurn?: number; headTilt?: number; mouth?: React.ReactNode; walk?: number; hd?: boolean | GoatHD}> = ({frame = 0, face, chewing = true, headTurn = 0, headTilt = 0, mouth, walk = 0, hd}) => (
	<group>
		<Goat frame={frame} face={face ?? (chewing ? 'chew' : 'neutral')} headTurn={headTurn} headTilt={headTilt} mouth={mouth} walk={walk} blink={hd ? blinkAt(frame, 'chewbert') > 0.6 : frame % 72 < 3} hd={hd} />
		<group position={[0, 0.63, 0.4]} rotation={[0.55, 0, 0]}>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * 0.045, 0, 0]} rotation={[0, 0, s * Math.PI / 2]} material={VM.bow} castShadow>
					<coneGeometry args={[0.04, 0.08, 4]} />
				</mesh>
			))}
			<mesh material={VM.bow}>
				<sphereGeometry args={[0.022, 10, 8]} />
			</mesh>
		</group>
	</group>
);

/** A generic flying saucer, 3 m across. */
export const Saucer: React.FC<{frame?: number; beam?: number}> = ({frame = 0, beam = 0}) => (
	<group>
		<mesh scale={[1, 0.22, 1]} material={VM.saucer} castShadow>
			<sphereGeometry args={[1.5, 32, 16]} />
		</mesh>
		<mesh position={[0, 0.25, 0]} material={VM.dome}>
			<sphereGeometry args={[0.65, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
		</mesh>
		{Array.from({length: 12}, (_, i) => {
			const a = (i / 12) * Math.PI * 2 + frame * 0.05;
			return (
				<mesh key={i} position={[Math.sin(a) * 1.35, -0.02, Math.cos(a) * 1.35]} material={VM.lamp}>
					<sphereGeometry args={[0.07, 8, 6]} />
				</mesh>
			);
		})}
		{beam > 0 ? (
			<mesh position={[0, -2.2, 0]}>
				<coneGeometry args={[1.3, 4.2, 24, 1, true]} />
				<meshBasicMaterial color="#B6FFE0" transparent opacity={0.25 * beam} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
			</mesh>
		) : null}
	</group>
);

/** Many low-detail machines at once (body + glowing front), drawn as two instanced meshes. */
export const MachineCrowd: React.FC<{points: Vec3[]; rot?: number[]; scale?: number; glow?: number; color?: string}> = ({points, rot, scale = 1, glow = 1, color = '#7FD3FF'}) => {
	const {body, face} = useMemo(() => {
		const n = points.length;
		const b = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1.85, 0.75), VM.body, n);
		const f = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 1.5), new THREE.MeshBasicMaterial({color: '#7FD3FF', toneMapped: false}), n);
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const s = new THREE.Vector3(scale, scale, scale);
		points.forEach((p, i) => {
			q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot?.[i] ?? 0);
			m.compose(new THREE.Vector3(p[0], p[1] + 0.925 * scale, p[2]), q, s);
			b.setMatrixAt(i, m);
			const off = new THREE.Vector3(0, 0.05 * scale, 0.376 * scale).applyQuaternion(q);
			m.compose(new THREE.Vector3(p[0] + off.x, p[1] + 0.925 * scale + off.y, p[2] + off.z), q, s);
			f.setMatrixAt(i, m);
		});
		b.castShadow = n < 400;
		b.receiveShadow = true;
		return {body: b, face: f};
	}, [points, rot, scale]);
	(face.material as THREE.MeshBasicMaterial).color.set(new THREE.Color(color).multiplyScalar(0.15 + 0.85 * glow));
	return (
		<group>
			<primitive object={body} />
			<primitive object={face} />
		</group>
	);
};

/** Grid of machine positions filling a rectangle, revealed in order up to `count`. */
export const gridPoints = (cols: number, rows: number, gap: number, origin: Vec3 = [0, 0, 0], jitter = 0, seed = 'g'): Vec3[] => {
	const out: Vec3[] = [];
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) out.push([origin[0] + (c - (cols - 1) / 2) * gap + (random(`${seed}x${r}-${c}`) - 0.5) * jitter, origin[1], origin[2] - r * gap + (random(`${seed}z${r}-${c}`) - 0.5) * jitter]);
	return out;
};
