/**
 * Kit for Money Mistakes "Should You Get a Credit Card?": a kitchen without chairs (Chewbert stands on the table), a
 * backyard water park, a lifeguard chair, a name badge, a scarf-long receipt, gum, a pizza box and a phone that rings
 * with a slow wobble (no per-frame jitter). Generic, unbranded. Overhaul look: works with <Stage3D lowPoly>.
 */
import React from 'react';
import {B, DiningTable, Frame, Fridge, KitchenRun, Pendant, Plant, RoomLight, RoomShell, StreetTree, WallClock, mc, speckTex, tileTex, tm, Window} from './Rooms3D';
import {Sign} from './Buildings3D';
import type {Vec3} from './materials';

const W = 6;
const D = 5;
const H = 4.2;

/** Kitchen for this episode: no chairs; dining table centred at `table` (top at y 0.79). */
export const CardKitchen: React.FC<{table: Vec3; frame?: number; mood?: 'day' | 'evening'}> = ({table, frame = 0, mood = 'day'}) => (
	<group>
		<RoomShell w={W} d={D} h={H} floor={tm('kitfloor', tileTex('#EDE7DA', '#3E4A5A', '#B9B1A2', 6, 5))} wall={tm('kitwall', speckTex('#F2DFA8', 0.05))} trim="#F4F1EA" />
		<KitchenRun p={[-0.9, 0, -2.18]} w={4.2} mood={mood} />
		<Fridge p={[2.1, 0, -2.1]} />
		<DiningTable p={table} />
		<Pendant p={[table[0], 2.3, table[2]]} top={H} on={0.6} />
		<WallClock p={[2.99, 2.1, -0.4]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<Frame p={[2.99, 1.6, 0.6]} r={[0, -Math.PI / 2, 0]} art="#81B29A" seed="k1" />
		<Plant p={[-2.6, 0, 1.4]} s={0.9} />
		<RoomLight mood={mood} window={[-2.1, 1.85, -2.47]} />
	</group>
);

/** A pack of gum (big enough to read), origin at its base, face +Z. */
export const GumPack: React.FC<{s?: number}> = ({s = 1}) => (
	<group scale={s}>
		<B p={[0, 0.045, 0]} s={[0.2, 0.09, 0.05]} c="#FF5FA2" />
		<Sign p={[0, 0.048, 0.026]} w={0.17} h={0.06} text="GUM" opts={{fg: '#FFFFFF', bg: '#FF5FA2', face: 'sans', weight: 900}} />
	</group>
);

/** A closed pizza box (0.42 m square), origin at its base, lid label facing up and a front label facing +Z. */
export const PizzaBox: React.FC<{s?: number}> = ({s = 1}) => (
	<group scale={s}>
		<B p={[0, 0.03, 0]} s={[0.42, 0.06, 0.42]} c="#D9B27C" />
		<Sign p={[0, 0.0615, 0]} r={[-Math.PI / 2, 0, 0]} w={0.36} h={0.12} text="PIZZA" opts={{fg: '#C0392B', bg: '#D9B27C', face: 'sans', weight: 900}} />
		<Sign p={[0, 0.03, 0.2115]} w={0.3} h={0.05} text="PIZZA" opts={{fg: '#C0392B', bg: '#D9B27C', face: 'sans', weight: 900}} />
	</group>
);

/** Backyard water park centred at the origin: lawn, pool (top at y 0.12), two slides, a WATER PARK arch, palm-ish trees. */
export const WaterPark: React.FC<{frame?: number; pool?: number}> = ({frame = 0, pool = 1}) => {
	const ripple = 0.004 * Math.sin(frame * 0.25);
	return (
		<group>
			{/* lawn */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow material={mc('#6FBF4A', 0.95)}>
				<planeGeometry args={[40, 30]} />
			</mesh>
			{/* fence + house wall behind */}
			<B p={[0, 1.6, -6.2]} s={[14, 3.2, 0.2]} c="#E9D8B8" />
			{[-4.5, -1.5, 1.5, 4.5].map((x) => (
				<Window key={x} p={[x, 1.9, -6.09]} mood="day" />
			))}
			<B p={[0, 0.5, -4.6]} s={[14, 1.0, 0.06]} c="#F4F1EA" />
			{/* pool */}
			<group scale={[1, pool, 1]}>
				<B p={[0, 0.06, -2.2]} s={[5.2, 0.12, 3.2]} c="#F4F1EA" />
				<mesh position={[0, 0.125 + ripple, -2.2]} rotation={[-Math.PI / 2, 0, 0]} material={mc('#3BB3E8', 0.2)}>
					<planeGeometry args={[4.8, 2.8]} />
				</mesh>
			</group>
			{/* slides: tower + two chutes */}
			<group position={[1.7, 0, -3.7]}>
				{[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z], i) => (
					<B key={i} p={[x!, 1.3, z!]} s={[0.08, 2.6, 0.08]} c="#F2F2F2" />
				))}
				<B p={[0, 2.6, 0]} s={[0.8, 0.08, 0.8]} c="#F2F2F2" />
				<B p={[-0.9, 1.4, 0.55]} r={[0.0, 0.5, 0.75]} s={[2.4, 0.08, 0.45]} c="#FF6B35" />
				<B p={[-0.35, 1.35, 1.05]} r={[-0.75, 0, 0]} s={[0.45, 0.08, 2.4]} c="#FFD400" />
			</group>
			{/* arch sign */}
			<group position={[-0.15, 0, -1.3]}>
				<B p={[-0.9, 1.2, 0]} s={[0.1, 2.4, 0.1]} c="#2F6FD1" />
				<B p={[0.9, 1.2, 0]} s={[0.1, 2.4, 0.1]} c="#2F6FD1" />
				<Sign p={[0, 2.35, 0.06]} w={2.0} h={0.42} text="WATER PARK" opts={{fg: '#FFFFFF', bg: '#2F6FD1', face: 'sans', weight: 900}} />
			</group>
			<StreetTree p={[-4.2, 0, -3.8]} s={1.2} />
			<StreetTree p={[4.4, 0, -4.0]} s={1.1} />
		</group>
	);
};

/** Tall lifeguard chair (seat at y 1.4), facing +Z. */
export const LifeguardChair: React.FC = () => (
	<group>
		{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.28, 0.7, sz * 0.22]} r={[sz * -0.08, 0, sx * 0.08]} s={[0.07, 1.42, 0.07]} c="#FFFFFF" />))}
		<B p={[0, 1.42, 0]} s={[0.62, 0.06, 0.5]} c="#E03131" />
		<B p={[0, 1.75, -0.24]} s={[0.62, 0.62, 0.06]} c="#E03131" />
		{[0.35, 0.75, 1.05].map((y) => (
			<B key={y} p={[0, y, 0.24]} s={[0.56, 0.04, 0.05]} c="#FFFFFF" />
		))}
	</group>
);

/** Name badge (0.4 × 0.11 m), face +Z. */
export const NameBadge: React.FC<{text: string; s?: number}> = ({text, s = 1}) => (
	<group scale={s}>
		<B p={[0, 0, 0]} s={[0.4, 0.11, 0.01]} c="#E03131" />
		<Sign p={[0, 0, 0.006]} w={0.38} h={0.09} text={text} opts={{fg: '#111111', bg: '#FFFFFF', face: 'sans', weight: 900, size: 62}} res={160} />
	</group>
);

/** A receipt that keeps printing: a white ribbon `len` metres long hanging from the origin and trailing along the ground (+Z). */
export const ReceiptRibbon: React.FC<{len: number; drop?: number}> = ({len, drop = 0.85}) => {
	const hang = Math.min(len, drop);
	const lie = Math.max(0, len - drop);
	return (
		<group>
			<B p={[0, -hang / 2, 0]} s={[0.09, hang, 0.004]} c="#FBFAF6" />
			{lie > 0 ? <B p={[0, -drop + 0.003, lie / 2]} s={[0.09, 0.004, lie]} c="#FBFAF6" /> : null}
			{Array.from({length: Math.floor(hang / 0.06)}, (_, i) => (
				<B key={i} p={[0, -0.04 - i * 0.06, 0.003]} s={[0.06, 0.006, 0.001]} c="#9AA0A6" shadow={false} />
			))}
		</group>
	);
};

/** A phone held to the ear or in a mouth; `ring` 0..1 wobbles it slowly and shows ring arcs (no per-frame jitter). */
export const CallPhone: React.FC<{frame?: number; ring?: number}> = ({frame = 0, ring = 0}) => {
	const wob = ring * Math.sin(frame * 0.7) * 0.18;
	const pulse = (frame % 18) / 18;
	return (
		<group rotation={[0, 0, wob]}>
			<B p={[0, 0, 0]} s={[0.09, 0.17, 0.012]} c="#1E1E22" />
			<mesh position={[0, 0, 0.0065]}>
				<planeGeometry args={[0.078, 0.14]} />
				<meshBasicMaterial color={ring > 0 ? '#7CF29A' : '#2A3340'} toneMapped={false} />
			</mesh>
			{ring > 0
				? [0, 0.5].map((o) => {
						const t = (pulse + o) % 1;
						return (
							<mesh key={o} position={[0, 0.02, 0]} scale={0.12 + t * 0.18}>
								<torusGeometry args={[1, 0.035, 6, 24, Math.PI * 0.6]} />
								<meshBasicMaterial color="#FFD400" transparent opacity={(1 - t) * 0.9 * ring} toneMapped={false} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};
