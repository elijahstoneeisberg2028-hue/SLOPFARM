/**
 * 3D kit: props for Money Mistakes #10 "Autocorrect Bought You a Yacht": a person-scale superyacht (≈11 m, points
 * along +X, origin at the waterline centre, deck at y = DECK) with a stern pool and a roof helipad, a police version
 * with a flashing light bar, a camel (can turn seasick green), a helicopter and an orca.
 * Generic only (no real brands). Metres, pure functions of props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {labelTexture} from './materials';

const mat = (c: string, roughness = 0.6, metalness = 0, emissive?: string, ei = 1) =>
	new THREE.MeshStandardMaterial({color: new THREE.Color(c), roughness, metalness, envMapIntensity: metalness > 0.5 ? 1 : 0.35, ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity: ei} : {})});

const YM = {
	white: mat('#F7F8FA', 0.35),
	navy: mat('#16233F', 0.45),
	teak: mat('#B9875A', 0.7),
	glass: mat('#1C2B3A', 0.15, 0.4),
	chrome: mat('#D5DAE0', 0.25, 0.85),
	pool: mat('#3FC6F0', 0.15, 0, '#1C8FBF', 0.35),
	rim: mat('#FFFFFF', 0.5),
	pad: mat('#2E3440', 0.7),
	padMark: mat('#FFD43B', 0.5),
	policeBlue: mat('#1E4FD8', 0.45),
	red: mat('#FF2D2D', 0.3, 0, '#FF0000', 0),
	blue: mat('#2D6BFF', 0.3, 0, '#0044FF', 0),
	camel: mat('#C9995B', 0.85),
	camelDark: mat('#9C7240', 0.85),
	ink: mat('#111111', 0.4),
	eyeW: mat('#FFFFFF', 0.3),
	heli: mat('#F2B705', 0.4, 0.1),
	heliDark: mat('#2B2F36', 0.5),
	orca: mat('#121418', 0.35),
	orcaW: mat('#F4F4F0', 0.4),
};

export const DECK = 0.9;

const hullShape = (len: number, beam: number) => {
	const s = new THREE.Shape();
	const h = len / 2;
	const b = beam / 2;
	s.moveTo(-h, -b);
	s.lineTo(h - 2.6, -b);
	s.quadraticCurveTo(h - 0.6, -b * 0.75, h, 0);
	s.quadraticCurveTo(h - 0.6, b * 0.75, h - 2.6, b);
	s.lineTo(-h, b);
	s.lineTo(-h, -b);
	return s;
};
const geoCache = new Map<string, THREE.BufferGeometry>();
const hullGeo = (len: number, beam: number, depth: number) => {
	const k = `${len}|${beam}|${depth}`;
	let g = geoCache.get(k);
	if (!g) {
		g = new THREE.ExtrudeGeometry(hullShape(len, beam), {depth, bevelEnabled: false, curveSegments: 16});
		geoCache.set(k, g);
	}
	return g;
};
const deckGeo = (len: number, beam: number) => {
	const k = `deck|${len}|${beam}`;
	let g = geoCache.get(k);
	if (!g) {
		g = new THREE.ShapeGeometry(hullShape(len, beam), 16);
		geoCache.set(k, g);
	}
	return g;
};

/** A row of windows on a white box side. */
const Windows: React.FC<{x: number; y: number; w: number; h: number; z: number}> = ({x, y, w, h, z}) => (
	<>
		{[-1, 1].map((s) => (
			<mesh key={s} position={[x, y, s * z]} material={YM.glass}>
				<boxGeometry args={[w, h, 0.02]} />
			</mesh>
		))}
	</>
);

/**
 * Person-scale superyacht. `police` paints it blue with a POLICE sign and a light bar (`frame` flashes it).
 * `pool` shows the stern pool, `pad` the roof helipad. Children are placed in yacht space.
 */
export const Superyacht: React.FC<{police?: boolean; frame?: number; pool?: boolean; pad?: boolean; children?: React.ReactNode}> = ({police = false, frame = 0, pool = true, pad = true, children}) => {
	const L = 11;
	const B = 3.4;
	const sign = useMemo(() => (police ? new THREE.MeshStandardMaterial({map: labelTexture('POLICE', {fg: '#FFFFFF', bg: '#1E4FD8', face: 'sans', weight: 900, w: 512, h: 128, size: 92}), roughness: 0.5}) : null), [police]);
	const hpad = useMemo(() => new THREE.MeshStandardMaterial({map: labelTexture('H', {fg: '#FFD43B', bg: '#2E3440', face: 'sans', weight: 900, w: 256, h: 256, size: 200}), roughness: 0.7}), []);
	const flash = Math.floor(frame / 5) % 2;
	const red = useMemo(() => YM.red.clone(), []);
	const blue = useMemo(() => YM.blue.clone(), []);
	red.emissiveIntensity = police && flash === 0 ? 3 : 0.1;
	blue.emissiveIntensity = police && flash === 1 ? 3 : 0.1;
	const hullTop = police ? YM.white : YM.white;
	const hullLow = police ? YM.policeBlue : YM.navy;
	return (
		<group>
			{/* hull: lower colour band + white topsides, deck */}
			<mesh geometry={hullGeo(L, B, 0.75)} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} material={hullLow} castShadow />
			<mesh geometry={hullGeo(L, B, DECK - 0.35)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]} material={hullTop} castShadow receiveShadow />
			<mesh geometry={deckGeo(L - 0.2, B - 0.2)} rotation={[-Math.PI / 2, 0, 0]} position={[0, DECK + 0.005, 0]} material={YM.teak} receiveShadow />
			{/* rails */}
			{[-1, 1].map((s) => (
				<mesh key={s} position={[-0.6, DECK + 0.5, s * (B / 2 - 0.08)]} material={YM.chrome}>
					<boxGeometry args={[L - 3.2, 0.03, 0.03]} />
				</mesh>
			))}
			{/* main cabin */}
			<mesh position={[-1.0, DECK + 0.6, 0]} material={YM.white} castShadow receiveShadow>
				<boxGeometry args={[5.0, 1.2, 2.8]} />
			</mesh>
			<Windows x={-1.0} y={DECK + 0.68} w={4.4} h={0.5} z={1.41} />
			<mesh position={[1.52, DECK + 0.68, 0]} rotation={[0, 0, 0.35]} material={YM.glass}>
				<boxGeometry args={[0.05, 0.6, 2.6]} />
			</mesh>
			{/* upper deck */}
			<mesh position={[-1.2, DECK + 1.6, 0]} material={YM.white} castShadow>
				<boxGeometry args={[3.6, 0.8, 2.4]} />
			</mesh>
			<Windows x={-1.0} y={DECK + 1.65} w={3.0} h={0.36} z={1.21} />
			<mesh position={[-1.2, DECK + 2.04, 0]} material={YM.white} castShadow receiveShadow>
				<boxGeometry args={[3.9, 0.08, 2.7]} />
			</mesh>
			{pad ? (
				<mesh position={[-1.2, DECK + 2.085, 0]} rotation={[-Math.PI / 2, 0, 0]} material={hpad}>
					<circleGeometry args={[1.15, 40]} />
				</mesh>
			) : null}
			{police && sign ? (
				<>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[-1.0, DECK + 1.05, s * 1.415]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={sign}>
							<planeGeometry args={[2.4, 0.6]} />
						</mesh>
					))}
					<mesh position={[-0.6, DECK + 2.2, -0.35]} material={red}>
						<boxGeometry args={[0.5, 0.18, 0.3]} />
					</mesh>
					<mesh position={[-0.6, DECK + 2.2, 0.35]} material={blue}>
						<boxGeometry args={[0.5, 0.18, 0.3]} />
					</mesh>
					<pointLight position={[-0.6, DECK + 2.6, 0]} intensity={6} distance={9} decay={1.4} color={flash ? '#3366FF' : '#FF2A2A'} />
				</>
			) : null}
			{/* stern pool */}
			{pool ? (
				<>
					<mesh position={[-4.45, DECK + 0.02, 0]} material={YM.rim}>
						<boxGeometry args={[1.9, 0.06, 2.5]} />
					</mesh>
					<mesh position={[-4.45, DECK + 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]} material={YM.pool}>
						<planeGeometry args={[1.6, 2.2]} />
					</mesh>
				</>
			) : null}
			{children}
		</group>
	);
};

/** A camel (~2 m to the top of the head), origin at its feet, facing +Z. `sick` 0..1 turns it green and wobbly. */
export const Camel: React.FC<{sick?: number; frame?: number; scale?: number}> = ({sick = 0, frame = 0, scale = 1}) => {
	const body = useMemo(() => YM.camel.clone(), []);
	body.color = new THREE.Color('#C9995B').lerp(new THREE.Color('#8BCB4A'), sick * 0.75);
	const wob = Math.sin(frame * 0.35) * 0.12 * sick;
	return (
		<group scale={scale} rotation={[0, 0, wob * 0.4]}>
			{/* legs */}
			{[
				[-0.2, 0.45],
				[0.2, 0.45],
				[-0.2, -0.45],
				[0.2, -0.45],
			].map(([x, z], i) => (
				<mesh key={i} position={[x!, 0.5, z!]} material={YM.camelDark} castShadow>
					<cylinderGeometry args={[0.065, 0.055, 1.0, 10]} />
				</mesh>
			))}
			<mesh position={[0, 1.2, 0]} scale={[0.4, 0.36, 0.78]} material={body} castShadow>
				<sphereGeometry args={[1, 24, 16]} />
			</mesh>
			<mesh position={[0, 1.55, -0.05]} scale={[0.3, 0.32, 0.36]} material={body} castShadow>
				<sphereGeometry args={[1, 20, 14]} />
			</mesh>
			{/* tail */}
			<mesh position={[0, 1.1, -0.8]} rotation={[0.5, 0, 0]} material={YM.camelDark}>
				<cylinderGeometry args={[0.025, 0.015, 0.4, 6]} />
			</mesh>
			{/* neck + head */}
			<group position={[0, 1.3, 0.62]} rotation={[0.55 + wob, 0, 0]}>
				<mesh position={[0, 0.35, 0]} material={body} castShadow>
					<cylinderGeometry args={[0.1, 0.13, 0.75, 12]} />
				</mesh>
				<group position={[0, 0.75, 0.05]} rotation={[-0.75 - wob, 0, 0]}>
					<mesh position={[0, 0, 0.12]} scale={[0.14, 0.13, 0.27]} material={body} castShadow>
						<sphereGeometry args={[1, 18, 12]} />
					</mesh>
					{[-1, 1].map((s) => (
						<group key={s}>
							<mesh position={[s * 0.1, 0.07, 0.12]} material={YM.eyeW}>
								<sphereGeometry args={[0.04, 12, 8]} />
							</mesh>
							<mesh position={[s * 0.12, 0.07 - sick * 0.01, 0.15]} material={YM.ink}>
								<sphereGeometry args={[0.02, 8, 6]} />
							</mesh>
							{/* droopy eyelids when sick */}
							{sick > 0.3 ? (
								<mesh position={[s * 0.1, 0.1, 0.13]} scale={[1, 0.5, 1]} material={body}>
									<sphereGeometry args={[0.045, 12, 8]} />
								</mesh>
							) : null}
							<mesh position={[s * 0.1, 0.13, -0.04]} rotation={[0, 0, s * 0.5]} material={YM.camelDark}>
								<coneGeometry args={[0.03, 0.08, 8]} />
							</mesh>
						</group>
					))}
					<mesh position={[0, -0.06, 0.36]} rotation={[0, 0, 0]} scale={[1, 0.4, 1]} material={YM.camelDark}>
						<torusGeometry args={[0.05, 0.012, 6, 12, Math.PI]} />
					</mesh>
				</group>
			</group>
		</group>
	);
};

/** A small helicopter (~4.5 m with rotor), front = +X, origin at the bottom of the skids. `rotor` = rotor angle. */
export const Helicopter: React.FC<{rotor?: number}> = ({rotor = 0}) => (
	<group>
		{/* skids */}
		{[-1, 1].map((s) => (
			<group key={s}>
				<mesh position={[0.1, 0.05, s * 0.5]} rotation={[0, 0, Math.PI / 2]} material={YM.heliDark}>
					<cylinderGeometry args={[0.035, 0.035, 2.0, 8]} />
				</mesh>
				{[-0.4, 0.5].map((x) => (
					<mesh key={x} position={[x, 0.25, s * 0.42]} rotation={[s * 0.3, 0, 0]} material={YM.heliDark}>
						<cylinderGeometry args={[0.025, 0.025, 0.45, 6]} />
					</mesh>
				))}
			</group>
		))}
		{/* cabin */}
		<mesh position={[0.15, 0.95, 0]} scale={[1.0, 0.6, 0.62]} material={YM.heli} castShadow>
			<sphereGeometry args={[1, 28, 18]} />
		</mesh>
		<mesh position={[0.62, 1.05, 0]} scale={[0.55, 0.42, 0.5]} material={YM.glass}>
			<sphereGeometry args={[1, 24, 16]} />
		</mesh>
		{/* tail */}
		<mesh position={[-1.75, 1.1, 0]} rotation={[0, 0, Math.PI / 2 - 0.06]} material={YM.heli} castShadow>
			<cylinderGeometry args={[0.07, 0.17, 2.4, 12]} />
		</mesh>
		<mesh position={[-2.9, 1.35, 0]} rotation={[0, 0, 0.3]} material={YM.heli}>
			<boxGeometry args={[0.35, 0.6, 0.06]} />
		</mesh>
		<mesh position={[-2.9, 1.4, 0.08]} rotation={[0, 0, rotor * 3]} material={YM.heliDark}>
			<boxGeometry args={[0.6, 0.06, 0.02]} />
		</mesh>
		{/* mast + main rotor */}
		<mesh position={[0.1, 1.62, 0]} material={YM.heliDark}>
			<cylinderGeometry args={[0.06, 0.08, 0.2, 8]} />
		</mesh>
		<group position={[0.1, 1.74, 0]} rotation={[0, rotor, 0]}>
			{[0, Math.PI / 2].map((r) => (
				<mesh key={r} rotation={[0, r, 0]} material={YM.heliDark}>
					<boxGeometry args={[4.4, 0.03, 0.16]} />
				</mesh>
			))}
		</group>
	</group>
);

/** An orca (~2.4 m), front = +X, origin at the body centre (put it at the water line). `swish` waves the tail. */
export const Orca: React.FC<{swish?: number}> = ({swish = 0}) => (
	<group>
		<mesh scale={[1.2, 0.45, 0.48]} material={YM.orca} castShadow>
			<sphereGeometry args={[1, 32, 20]} />
		</mesh>
		<mesh position={[0.15, -0.16, 0]} scale={[0.95, 0.3, 0.4]} material={YM.orcaW}>
			<sphereGeometry args={[1, 28, 16]} />
		</mesh>
		{[-1, 1].map((s) => (
			<group key={s}>
				<mesh position={[0.72, 0.13, s * 0.33]} scale={[0.2, 0.08, 0.06]} rotation={[0, s * 0.25, 0]} material={YM.orcaW}>
					<sphereGeometry args={[1, 16, 10]} />
				</mesh>
				<mesh position={[0.25, -0.2, s * 0.45]} rotation={[s * 0.6, 0, -0.4]} scale={[0.35, 0.05, 0.16]} material={YM.orca}>
					<sphereGeometry args={[1, 12, 8]} />
				</mesh>
			</group>
		))}
		{/* dorsal fin */}
		<mesh position={[-0.1, 0.62, 0]} rotation={[0, 0, 0.35]} scale={[0.28, 1, 0.06]} material={YM.orca} castShadow>
			<coneGeometry args={[1, 0.62, 3]} />
		</mesh>
		{/* tail + flukes */}
		<group position={[-1.15, 0.02, 0]} rotation={[0, swish * 0.4, 0]}>
			<mesh rotation={[0, 0, Math.PI / 2]} material={YM.orca}>
				<cylinderGeometry args={[0.1, 0.2, 0.5, 12]} />
			</mesh>
			<mesh position={[-0.35, 0, 0]} scale={[0.22, 0.04, 0.55]} material={YM.orca}>
				<sphereGeometry args={[1, 16, 8]} />
			</mesh>
		</group>
		{/* smile */}
		<mesh position={[1.05, -0.05, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1, 0.5, 1]} material={YM.orcaW}>
			<torusGeometry args={[0.18, 0.012, 6, 16, Math.PI]} />
		</mesh>
	</group>
);
