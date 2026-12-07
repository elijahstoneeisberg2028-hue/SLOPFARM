/**
 * Kit for Money Mistakes "Should You Split the Bill?": a family restaurant (with a kitchen that can be eaten), a small
 * table for two, the empty lot where the restaurant used to be, and small props (table leg, wallet, pan, chef hat).
 * Generic, unbranded. Overhaul look: works with <Stage3D lowPoly>.
 */
import React from 'react';
import {B, Chair, Frame, Pendant, Plant, RoomLight, RoomShell, StoreRow, StreetTree, mc, speckTex, stripeTex, tileTex, tm, Window} from './Rooms3D';
import {Sign} from './Buildings3D';
import type {Vec3} from './materials';

const W = 6;
const D = 5;
const H = 4.2;

/** One table leg (held as a prop; local origin at its middle). */
export const TableLeg: React.FC<{s?: number}> = ({s = 1}) => <B p={[0, 0, 0]} s={[0.07 * s, 0.74 * s, 0.07 * s]} c="#7A4C2C" />;

/** A brown leather wallet (closed), origin at its middle, face +Z. */
export const Wallet: React.FC<{s?: number}> = ({s = 1}) => (
	<group scale={s}>
		<B p={[0, 0, 0]} s={[0.2, 0.13, 0.035]} c="#6B3F22" />
		<B p={[0, 0.005, 0.019]} s={[0.17, 0.004, 0.002]} c="#B98A55" shadow={false} />
		<B p={[0.05, 0.035, 0.0]} s={[0.07, 0.04, 0.038]} c="#4F9D5B" shadow={false} />
	</group>
);

/** Frying pan, handle along −Y (so it sits in a hand). */
export const Pan: React.FC = () => (
	<group rotation={[0, 0, 0]}>
		<B p={[0, -0.18, 0]} s={[0.035, 0.26, 0.03]} c="#2A2A2A" />
		<mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={mc('#3A3A3E', 0.45)}>
			<cylinderGeometry args={[0.16, 0.14, 0.05, 10]} />
		</mesh>
	</group>
);

/** Tall white chef hat (head space). */
export const ChefHat: React.FC = () => (
	<group position={[0, 0.17, 0]}>
		<mesh position={[0, 0.05, 0]} material={mc('#FFFFFF', 0.8)}>
			<cylinderGeometry args={[0.14, 0.14, 0.14, 10]} />
		</mesh>
		<mesh position={[0, 0.17, 0]} scale={[1, 0.75, 1]} material={mc('#FFFFFF', 0.8)}>
			<sphereGeometry args={[0.19, 10, 8]} />
		</mesh>
	</group>
);

/** Salad bowl and an (empty) plate, cutlery, glasses. */
const Plate: React.FC<{p: Vec3; salad?: boolean}> = ({p, salad}) => (
	<group position={p}>
		<mesh position={[0, 0.012, 0]} castShadow material={mc('#FAF7F0', 0.5)}>
			<cylinderGeometry args={[0.15, 0.12, 0.025, 12]} />
		</mesh>
		{salad
			? [['#5DAA45', 0, 0], ['#7CC35A', 0.05, 0.03], ['#3F8A33', -0.04, 0.04], ['#E2473B', 0.03, -0.05], ['#F0C93A', -0.05, -0.03]].map(([c, x, z], i) => (
					<mesh key={i} position={[x as number, 0.045, z as number]} castShadow material={mc(c as string, 0.7)}>
						<sphereGeometry args={[0.045, 6, 4]} />
					</mesh>
				))
			: null}
		<B p={[0.2, 0.005, 0]} s={[0.02, 0.01, 0.18]} c="#C9CDD2" shadow={false} />
		<B p={[-0.2, 0.005, 0]} s={[0.02, 0.01, 0.18]} c="#C9CDD2" shadow={false} />
	</group>
);

/** Small square table for two (top 0.8 × 0.8 at 0.76 m): your salad on the −X side, Chewbert's empty plate on +X. */
export const TableForTwo: React.FC<{p: Vec3; menu?: boolean}> = ({p, menu = true}) => (
	<group position={p}>
		<B p={[0, 0.76, 0]} s={[0.85, 0.06, 0.85]} c="#B07A4A" />
		<B p={[0, 0.795, 0]} s={[0.87, 0.01, 0.4]} c="#C0392B" shadow={false} />
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.34, 0.37, sz * 0.34]} s={[0.07, 0.74, 0.07]} c="#7A4C2C" />))}
		<Plate p={[-0.22, 0.79, 0]} salad />
		<Plate p={[0.22, 0.79, 0]} />
		{[[-0.3, -0.25], [0.3, -0.25]].map(([x, z], i) => (
			<mesh key={i} position={[x!, 0.87, z!]} castShadow material={mc('#BFE3F2', 0.15)}>
				<cylinderGeometry args={[0.035, 0.03, 0.14, 8]} />
			</mesh>
		))}
		{menu ? <B p={[0.12, 0.81, -0.3]} r={[0, 0.2, 0]} s={[0.22, 0.015, 0.3]} c="#2E5E4E" /> : null}
		<mesh position={[0, 0.82, -0.32]} material={mc('#F6E7A8', 0.5, '#FFD27A', 0.8)}>
			<cylinderGeometry args={[0.03, 0.035, 0.06, 8]} />
		</mesh>
	</group>
);

/** A background table with two chairs. */
const SideTable: React.FC<{p: Vec3}> = ({p}) => (
	<group position={p}>
		<B p={[0, 0.76, 0]} s={[0.8, 0.06, 0.8]} c="#B07A4A" />
		<B p={[0, 0.37, 0]} s={[0.1, 0.74, 0.1]} c="#7A4C2C" />
		<B p={[0, 0.02, 0]} s={[0.5, 0.04, 0.5]} c="#7A4C2C" />
		<Plate p={[0, 0.79, 0]} />
		<Chair p={[-0.62, 0, 0]} r={[0, Math.PI / 2, 0]} c="#C0392B" />
		<Chair p={[0.62, 0, 0]} r={[0, -Math.PI / 2, 0]} c="#C0392B" />
	</group>
);

/** Swinging kitchen doors in the back wall (local front +Z). `gone` = the kitchen has been eaten: doors swung open on a bare sky. */
const KitchenDoors: React.FC<{p: Vec3; gone: boolean}> = ({p, gone}) => (
	<group position={p}>
		{/* what's behind the doors */}
		<mesh position={[0, 1.05, -0.07]} material={gone ? mc('#BFE3F2', 1, '#BFE3F2', 0.9) : mc('#E9E2CF', 0.8, '#FFE9B8', 0.25)}>
			<planeGeometry args={[1.2, 2.1]} />
		</mesh>
		{gone ? null : <B p={[0, 1.0, -0.5]} s={[1.1, 0.9, 0.5]} c="#9AA3AD" />}
		<B p={[0, 2.15, 0]} s={[1.36, 0.1, 0.1]} c="#F4F1EA" />
		<B p={[-0.65, 1.05, 0]} s={[0.08, 2.2, 0.1]} c="#F4F1EA" />
		<B p={[0.65, 1.05, 0]} s={[0.08, 2.2, 0.1]} c="#F4F1EA" />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 0.6, 0, 0.02]} rotation={[0, gone ? s * 1.25 : 0, 0]}>
				<B p={[-s * 0.3, 1.0, 0]} s={[0.58, 2.0, 0.05]} c="#B5483F" />
				<mesh position={[-s * 0.3, 1.45, 0.03]} material={mc('#DDEFF7', 0.2)}>
					<circleGeometry args={[0.12, 10]} />
				</mesh>
			</group>
		))}
		<Sign p={[0, 2.38, 0.06]} w={0.9} h={0.22} text="KITCHEN" opts={{fg: '#FFFFFF', bg: '#2E5E4E', face: 'sans', weight: 900}} />
	</group>
);

/** The restaurant dining room (open front +Z). */
export const Restaurant: React.FC<{kitchenGone?: boolean; table?: boolean}> = ({kitchenGone = false}) => (
	<group>
		<RoomShell w={W} d={D} h={H} floor={tm('dinerfloor', tileTex('#F4F1EA', '#2B2B30', '#BDB7AA', 8, 7))} wall={tm('dinerwall', stripeTex('#F3E3C3', '#EAD5AE', 16))} lower={tm('dinerlow', speckTex('#8E2F2A', 0.05))} trim="#F4F1EA" />
		<KitchenDoors p={[1.35, 0, -2.49]} gone={kitchenGone} />
		<Window p={[-1.35, 1.75, -2.49]} w={1.8} h={1.1} mood="day" curtains="#C0392B" />
		<Sign p={[-1.35, 2.85, -2.43]} w={1.6} h={0.36} text="DINER" lit opts={{fg: '#FFFFFF', bg: '#C0392B', face: 'sans', weight: 900}} />
		<SideTable p={[-1.9, 0, -1.0]} />
		<SideTable p={[2.05, 0, 0.9]} />
		<Frame p={[-2.99, 1.85, -0.2]} r={[0, Math.PI / 2, 0]} art="#E9C46A" seed="d1" />
		<Frame p={[2.99, 1.85, -1.2]} r={[0, -Math.PI / 2, 0]} art="#81B29A" seed="d2" />
		<Plant p={[-2.6, 0, 1.7]} s={0.9} />
		<Pendant p={[0, 2.4, 0.3]} top={H} on={0.7} />
		<Pendant p={[-1.9, 2.4, -1.0]} top={H} on={0.5} />
		<RoomLight mood="day" window={[-1.35, 1.75, -2.49]} />
	</group>
);

/** The empty lot where a building used to be: grass, a road in front, shops on both sides with a gap, and the floor
 *  that's left (checker tiles for the diner, marble for the bank). The building's sign lies on the grass, bitten. */
export const Lot: React.FC<{floor: 'diner' | 'marble'; sign: string}> = ({floor, sign}) => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={mc('#7DAF6A', 0.95)}>
			<planeGeometry args={[200, 200]} />
		</mesh>
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 4.0]} receiveShadow material={mc('#4A4E56', 0.95)}>
			<planeGeometry args={[60, 5]} />
		</mesh>
		<B p={[0, 0.06, 1.4]} s={[60, 0.12, 0.2]} c="#B5B0A4" />
		<StoreRow p={[-4.95, 0, -2.6]} count={2} />
		<StoreRow p={[4.95, 0, -2.6]} count={2} signs={['SHOES', 'PHONES']} />
		{/* the floor that's left */}
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -0.6]} receiveShadow material={floor === 'diner' ? tm('dinerfloor', tileTex('#F4F1EA', '#2B2B30', '#BDB7AA', 8, 7)) : mc('#E8E3D8', 0.3)}>
			<planeGeometry args={[3.3, 3.6]} />
		</mesh>
		{/* the fallen sign, with a bite out of one corner */}
		<group position={[-0.9, 0.06, -2.0]} rotation={[-Math.PI / 2 + 0.25, 0, 0.35]}>
			<Sign p={[0, 0, 0]} w={1.6} h={0.4} text={sign} opts={{fg: '#FFFFFF', bg: floor === 'diner' ? '#C0392B' : '#B08A2E', face: 'sans', weight: 900}} />
			<mesh position={[0.74, 0.16, 0.01]} material={mc('#7DAF6A', 0.95)}>
				<circleGeometry args={[0.13, 8]} />
			</mesh>
		</group>
		<StreetTree p={[-2.3, 0, 0.6]} s={0.9} />
		<StreetTree p={[2.4, 0, 0.8]} s={0.9} />
	</group>
);
