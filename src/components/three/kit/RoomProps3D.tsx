/**
 * LOOK OVERHAUL step 3: room props (docs/LOOK_OVERHAUL.md section 4, rooms 4.1-4.12).
 *
 * Every prop is a small low-poly piece in metres, standing on y = 0 and facing +Z, so it can go in any set.
 * Each room also gets a "dressing" group that fills the existing set (Rooms3D / RoomsPlus) with its list of props,
 * placed around the walls so the hero's spot and the ready camera moves stay clear:
 *   <RoomSet kind="bedroom" mood="evening" frame={frame} dressed />      (opt-in; without `dressed` nothing changes)
 *   <BankHall ... /> <BankDressing frame={frame} />                        (RoomsPlus sets: add the dressing beside them)
 * Classroom, bus and lift live inside episodes #52 and #50, so they get standalone kits (ClassroomKit, BusKit, LiftKit)
 * that new scenes can use; the old episodes are untouched.
 * Moving parts (fan, printer paper, roller, router lights, spinning drums, slushie) are pure functions of frame.
 * All signs are generic: no real brands, no real currency.
 */
import React from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';
import {B, mc, shade, Plant, Rug, Chair, Bookshelf, WallClock, Frame, type Mood} from './Rooms3D';
import {Sign} from './Buildings3D';
import {screenPicture, GlowPanel} from './Look3D';

type P = {p: Vec3; r?: Vec3; s?: number};
const G: React.FC<P & {children: React.ReactNode}> = ({p, r, s = 1, children}) => (
	<group position={p} rotation={r} scale={s}>
		{children}
	</group>
);
const Cyl: React.FC<{p: Vec3; rt: number; rb?: number; h: number; c: string; seg?: number; r?: Vec3; m?: THREE.Material}> = ({p, rt, rb, h, c, seg = 10, r, m}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);
const Ball: React.FC<{p: Vec3; rad: number; c: string; sc?: Vec3; m?: THREE.Material}> = ({p, rad, c, sc, m}) => (
	<mesh position={p} scale={sc} castShadow material={m ?? mc(c)}>
		<sphereGeometry args={[rad, 10, 8]} />
	</mesh>
);
const glow = (c: string, k = 1) => mc(c, 0.4, c, k);
/** A flat label (sign, poster, plaque). */
const Label: React.FC<{p: Vec3; r?: Vec3; w: number; h: number; text: string; fg?: string; bg?: string; lit?: boolean}> = ({p, r, w, h, text, fg = '#111111', bg = '#F4F1EA', lit}) => (
	<Sign p={p} r={r} w={w} h={h} text={text} lit={lit} opts={{fg, bg, face: 'sans', weight: 900}} />
);
const rnd = (seed: string, i: number) => random(`${seed}-${i}`);
const glassCache = new Map<string, THREE.MeshPhysicalMaterial>();
/** Shared see-through material (one per colour/opacity, never rebuilt per frame). */
const glassM = (c: string, opacity: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
	const key = `${c}|${opacity}|${JSON.stringify(extra)}`;
	let m = glassCache.get(key);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({color: c, roughness: 0.05, transparent: true, opacity, ...extra});
		glassCache.set(key, m);
	}
	return m;
};


/* ═════════════ shared small props ═════════════ */
export const CeilingLight: React.FC<P & {on?: number}> = ({p, on = 1}) => (
	<G p={p}>
		<Cyl p={[0, -0.04, 0]} rt={0.22} rb={0.26} h={0.08} c="#F4F1EA" m={glow('#FFF3D6', 0.4 + 0.8 * on)} />
		<Cyl p={[0, 0.01, 0]} rt={0.08} h={0.03} c="#E0DCD2" />
	</G>
);
/** Ceiling fan: blades turn with frame (a steady 0.15 turns a second). */
export const CeilingFan: React.FC<P & {frame: number; speed?: number}> = ({p, frame, speed = 1}) => (
	<G p={p}>
		<Cyl p={[0, -0.15, 0]} rt={0.015} h={0.3} c="#8A8F96" />
		<Cyl p={[0, -0.32, 0]} rt={0.09} rb={0.07} h={0.1} c="#D9D2C4" />
		<group position={[0, -0.33, 0]} rotation={[0, frame * 0.03 * speed, 0]}>
			{[0, 1, 2, 3].map((i) => (
				<group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
					<B p={[0.38, 0, 0]} s={[0.6, 0.015, 0.13]} r={[0.12, 0, 0]} c="#8B5A35" />
				</group>
			))}
		</group>
	</G>
);
export const Radiator: React.FC<P & {w?: number}> = ({p, r, w = 0.9}) => (
	<G p={p} r={r}>
		{Array.from({length: Math.round(w / 0.07)}, (_, i) => (
			<B key={i} p={[-w / 2 + 0.035 + i * 0.07, 0.38, 0]} s={[0.05, 0.56, 0.08]} c="#ECEAE4" />
		))}
		<Cyl p={[-w / 2 - 0.03, 0.12, 0]} rt={0.012} h={0.2} c="#C9CDD2" />
	</G>
);
export const LightSwitch: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.005]} s={[0.08, 0.12, 0.01]} c="#F4F1EA" shadow={false} />
		<B p={[0, 0.01, 0.013]} s={[0.025, 0.04, 0.012]} c="#E0DCD2" shadow={false} />
	</G>
);
export const Outlet: React.FC<P & {plug?: boolean}> = ({p, r, plug = true}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.005]} s={[0.08, 0.08, 0.01]} c="#F4F1EA" shadow={false} />
		{plug ? (
			<group>
				<B p={[0, 0, 0.03]} s={[0.04, 0.05, 0.04]} c="#2A2A2E" />
				<mesh position={[0, -0.12, 0.05]} material={mc('#2A2A2E')}>
					<torusGeometry args={[0.1, 0.006, 4, 12, Math.PI]} />
				</mesh>
			</group>
		) : null}
	</G>
);
export const Poster: React.FC<P & {w?: number; h?: number; seed?: string; text?: string}> = ({p, r, w = 0.5, h = 0.7, seed = 'po', text}) => {
	const pal = ['#E07A5F', '#3D5A80', '#81B29A', '#F2CC8F', '#9B5DE5', '#00BBF9', '#F15BB5'];
	const a = pal[Math.floor(rnd(seed, 1) * pal.length)]!;
	const b = pal[Math.floor(rnd(seed, 2) * pal.length)]!;
	return (
		<G p={p} r={r}>
			<B p={[0, 0, 0.004]} s={[w, h, 0.008]} c={a} shadow={false} />
			<Ball p={[0, h * 0.08, 0.012]} rad={w * 0.26} c={b} sc={[1, 1, 0.08]} />
			{text ? <Label p={[0, -h * 0.36, 0.014]} w={w * 0.9} h={h * 0.16} text={text} fg="#FFFFFF" bg={shade(a, 0.6)} /> : <B p={[0, -h * 0.36, 0.012]} s={[w * 0.8, h * 0.08, 0.004]} c="#F4F1EA" shadow={false} />}
		</G>
	);
};
export const Mirror: React.FC<P & {w?: number; h?: number}> = ({p, r, w = 0.5, h = 1.4}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.01]} s={[w + 0.06, h + 0.06, 0.02]} c="#C9A96E" />
		<mesh position={[0, 0, 0.022]}>
			<planeGeometry args={[w, h]} />
			<meshStandardMaterial color="#CFE0EA" roughness={0.05} metalness={0.9} envMapIntensity={1.4} />
		</mesh>
	</G>
);
/** City at the window: a flat painted skyline that sits behind a window opening. */
export const CityOutside: React.FC<P & {w?: number; h?: number; mood?: Mood; seed?: string}> = ({p, r, w = 3, h = 1.6, mood = 'day', seed = 'co'}) => {
	const night = mood !== 'day';
	return (
		<G p={p} r={r}>
			{Array.from({length: 9}, (_, i) => {
				const bw = w / 9;
				const bh = h * (0.4 + rnd(seed, i) * 0.6);
				return (
					<group key={i}>
						<B p={[-w / 2 + bw * (i + 0.5), bh / 2 - h / 2, 0]} s={[bw * 0.9, bh, 0.05]} c={night ? '#2A3048' : ['#9FB3C8', '#B8C4CF', '#8FA6BC'][i % 3]} shadow={false} />
						{night
							? Array.from({length: 6}, (_, k) =>
									rnd(seed, i * 10 + k) > 0.45 ? <B key={k} p={[-w / 2 + bw * (i + 0.3 + (k % 2) * 0.4), -h / 2 + bh * (0.15 + Math.floor(k / 2) * 0.28), 0.03]} s={[bw * 0.18, bh * 0.08, 0.01]} m={glow('#FFD58A', 1.2)} shadow={false} /> : null,
								)
							: null}
					</group>
				);
			})}
		</G>
	);
};

/* ═════════════ 4.1 bedroom ═════════════ */
/** Alarm clock with a lit face showing the time ("07:00"). */
export const AlarmClock: React.FC<P & {time?: string}> = ({p, r, time = '07:00'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.05, 0]} s={[0.16, 0.1, 0.07]} c="#2A2A2E" />
		<Label p={[0, 0.05, 0.036]} w={0.13} h={0.06} text={time} fg="#FF4B3E" bg="#120808" lit />
	</G>
);
export const PhoneOnCable: React.FC<P & {lit?: boolean}> = ({p, r, lit = true}) => (
	<G p={p} r={r}>
		<B p={[0, 0.006, 0]} s={[0.075, 0.01, 0.15]} c="#1C1C1F" />
		{lit ? <B p={[0, 0.012, 0]} s={[0.065, 0.002, 0.13]} m={glow('#6FB4FF', 0.8)} shadow={false} /> : null}
		<mesh position={[0, -0.06, -0.12]} rotation={[0, 0, Math.PI / 2]} material={mc('#F4F1EA')}>
			<torusGeometry args={[0.07, 0.004, 4, 12, Math.PI]} />
		</mesh>
	</G>
);
/** Wardrobe with one door half open, clothes hanging inside. `open` 0..1. */
export const Wardrobe: React.FC<P & {open?: number; c?: string}> = ({p, r, open = 0.5, c = '#A0683E'}) => (
	<G p={p} r={r}>
		<B p={[0, 1.0, -0.02]} s={[1.1, 2.0, 0.56]} c={shade(c, 0.85)} />
		<B p={[0.275, 1.0, 0.27]} s={[0.54, 1.96, 0.03]} c={c} />
		<B p={[0.06, 1.0, 0.3]} s={[0.03, 0.18, 0.03]} c="#D4AF37" />
		<group position={[-0.55, 1.0, 0.27]} rotation={[0, -open * 1.6, 0]}>
			<B p={[0.27, 0, 0]} s={[0.54, 1.96, 0.03]} c={c} />
			<B p={[0.48, 0, 0.03]} s={[0.03, 0.18, 0.03]} c="#D4AF37" />
		</group>
		{['#3D5A80', '#E07A5F', '#F2CC8F', '#2A2A2E'].map((col, i) => (
			<B key={i} p={[-0.4 + i * 0.08, 1.45, 0.05]} s={[0.05, 0.6, 0.38]} c={col} />
		))}
	</G>
);
export const ClothesPile: React.FC<P & {seed?: string}> = ({p, r, seed = 'cl'}) => (
	<G p={p} r={r}>
		{Array.from({length: 6}, (_, i) => (
			<B key={i} p={[(rnd(seed, i) - 0.5) * 0.2, 0.03 + i * 0.035, (rnd(seed, i + 9) - 0.5) * 0.15]} s={[0.36 - i * 0.02, 0.04, 0.28]} r={[0, rnd(seed, i + 20) * 1.5, (rnd(seed, i + 30) - 0.5) * 0.2]} c={['#3D5A80', '#F5C518', '#E07A5F', '#2E3A55', '#81B29A', '#ECEAE4'][i]!} />
		))}
	</G>
);
export const LaundryBasket: React.FC<P & {full?: boolean}> = ({p, r, full = true}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.25, 0]} rt={0.26} rb={0.22} h={0.5} c="#D8C9A8" seg={12} />
		{full ? <ClothesPile p={[0, 0.42, 0]} s={0.9} seed="lb" /> : null}
	</G>
);
/** Gaming desk: PC tower with RGB glow that cycles, two monitors, keyboard and mouse, headphones on a hook. */
export const GamingDesk: React.FC<P & {frame: number}> = ({p, r, frame}) => {
	const hue = (frame * 0.01) % 1;
	const rgb = `#${new THREE.Color().setHSL(hue, 0.9, 0.55).getHexString()}`;
	return (
		<G p={p} r={r}>
			<B p={[0, 0.74, 0]} s={[1.4, 0.05, 0.7]} c="#1C1C1F" />
			{[-0.65, 0.65].map((x) => (
				<B key={x} p={[x, 0.37, 0]} s={[0.05, 0.72, 0.65]} c="#2A2A2E" />
			))}
			<B p={[0.5, 1.0, -0.05]} s={[0.22, 0.46, 0.45]} c="#151517" />
			<B p={[0.39, 1.0, -0.05]} s={[0.005, 0.4, 0.4]} m={glow(rgb, 1.6)} shadow={false} />
			<pointLight position={[0.3, 0.9, 0.2]} color={rgb} intensity={0.6} distance={1.8} decay={2} />
			<B p={[-0.25, 1.05, -0.2]} s={[0.62, 0.36, 0.03]} c="#111114" />
			<GlowPanel position={[-0.25, 1.05, -0.183]} size={[0.58, 0.32]} picture={screenPicture('game')} color="#7A5CFF" frame={frame} spill={0.4} />
			<B p={[-0.25, 0.775, 0.12]} s={[0.46, 0.02, 0.15]} c="#2A2A2E" />
			<B p={[-0.25, 0.787, 0.12]} s={[0.44, 0.004, 0.13]} m={glow(rgb, 0.8)} shadow={false} />
			<B p={[0.15, 0.78, 0.14]} s={[0.06, 0.03, 0.1]} c="#2A2A2E" />
			{/* headphones on a hook */}
			<B p={[0.7, 1.25, 0.05]} s={[0.03, 0.03, 0.12]} c="#8A8F96" />
			<mesh position={[0.7, 1.18, 0.15]} rotation={[0, Math.PI / 2, 0]} material={mc('#1C1C1F')}>
				<torusGeometry args={[0.09, 0.015, 6, 14, Math.PI]} />
			</mesh>
			{[-1, 1].map((s) => (
				<Cyl key={s} p={[0.7, 1.12, 0.15 + s * 0.09]} rt={0.045} h={0.03} c="#1C1C1F" r={[Math.PI / 2, 0, 0]} />
			))}
		</G>
	);
};
export const GamingChair: React.FC<P & {c?: string}> = ({p, r, c = '#C0392B'}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.25, 0]} rt={0.03} h={0.3} c="#2A2A2E" />
		<Cyl p={[0, 0.06, 0]} rt={0.3} h={0.04} c="#1C1C1F" seg={5} />
		<B p={[0, 0.48, 0]} s={[0.52, 0.1, 0.5]} c="#1C1C1F" />
		<B p={[0, 0.95, -0.24]} s={[0.5, 0.9, 0.1]} c="#1C1C1F" />
		<B p={[0, 0.95, -0.185]} s={[0.18, 0.84, 0.01]} c={c} shadow={false} />
		<B p={[0, 1.32, -0.18]} s={[0.24, 0.12, 0.06]} c={c} />
	</G>
);
export const EnergyCans: React.FC<P & {count?: number; seed?: string}> = ({p, r, count = 4, seed = 'ec'}) => (
	<G p={p} r={r}>
		{Array.from({length: count}, (_, i) => {
			const down = rnd(seed, i) > 0.6;
			return <Cyl key={i} p={[(rnd(seed, i + 5) - 0.5) * 0.4, down ? 0.033 : 0.06, (rnd(seed, i + 9) - 0.5) * 0.3]} rt={0.033} h={0.12} c={['#2ECC71', '#E74C3C', '#3498DB'][i % 3]!} r={down ? [0, rnd(seed, i + 3) * 3, Math.PI / 2] : undefined} />;
		})}
	</G>
);
export const Skateboard: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.08, 0]} s={[0.2, 0.02, 0.8]} c="#E07A5F" />
		{[-0.28, 0.28].map((z) => [-0.07, 0.07].map((x) => <Cyl key={`${x}${z}`} p={[x, 0.035, z]} rt={0.03} h={0.03} c="#F4F1EA" r={[0, 0, Math.PI / 2]} />))}
	</G>
);
export const Trophy: React.FC<P> = ({p, r, s}) => (
	<G p={p} r={r} s={s}>
		<B p={[0, 0.04, 0]} s={[0.12, 0.08, 0.12]} c="#3A2A1C" />
		<Cyl p={[0, 0.13, 0]} rt={0.012} h={0.1} c="#D4AF37" m={mc('#D4AF37', 0.25)} />
		<Cyl p={[0, 0.23, 0]} rt={0.07} rb={0.03} h={0.12} c="#D4AF37" m={mc('#D4AF37', 0.25)} />
	</G>
);
export const ShoePair: React.FC<P & {c?: string}> = ({p, r, c = '#ECEAE4'}) => (
	<G p={p} r={r}>
		{[-0.07, 0.07].map((x, i) => (
			<group key={x} position={[x, 0, i * 0.04]} rotation={[0, i * 0.2, 0]}>
				<B p={[0, 0.04, 0]} s={[0.1, 0.07, 0.24]} c={c} />
				<B p={[0, 0.008, 0]} s={[0.105, 0.016, 0.245]} c="#2A2A2E" />
			</group>
		))}
	</G>
);
/** Bed dressing that sits on Rooms3D's Bed: rumpled duvet lumps and two pillows. Bed space (bed centre at origin). */
export const BedRumple: React.FC<P & {duvet?: string}> = ({p, r, duvet = '#3D6CC0'}) => (
	<G p={p} r={r}>
		{[-0.35, 0.35].map((x) => (
			<B key={x} p={[x, 0.73, -0.75]} s={[0.6, 0.14, 0.34]} r={[0.25, 0, x * 0.1]} c="#F4F2EC" />
		))}
		{[[-0.3, 0.2, 0.3], [0.25, 0.55, -0.2], [0.0, -0.1, 0.5]].map(([x, z, ry], i) => (
			<Ball key={i} p={[x!, 0.66, z!]} rad={0.22} sc={[1.6, 0.35, 1]} c={shade(duvet, 1.05)} m={mc(shade(duvet, 1.05), 0.95)} />
		))}
	</G>
);

export const BedroomDressing: React.FC<{frame?: number; mood?: Mood}> = ({frame = 0, mood = 'evening'}) => (
	<group>
		<BedRumple p={[-1.0, 0, -1.4]} />
		<AlarmClock p={[0.35, 0.6, -2.25]} r={[0, -0.3, 0]} />
		<PhoneOnCable p={[0.12, 0.6, -2.1]} r={[0, 0.4, 0]} />
		<Wardrobe p={[2.55, 0, -1.9]} r={[0, -Math.PI / 2, 0]} open={0.45} />
		<Chair p={[-2.55, 0, -0.2]} r={[0, Math.PI / 2, 0]} c="#6E4528" />
		<ClothesPile p={[-2.55, 0.48, -0.2]} seed="chair" />
		<LaundryBasket p={[-2.5, 0, 0.55]} />
		<Bookshelf p={[-2.85, 0, -1.25]} r={[0, Math.PI / 2, 0]} w={0.7} h={1.5} seed="bbk" />
		<Trophy p={[-2.8, 1.52, -1.25]} />
		<GamingDesk p={[2.35, 0, 0.9]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<GamingChair p={[1.75, 0, 0.9]} r={[0, Math.PI / 2 + 0.3, 0]} />
		{[0, 1, 2].map((i) => (
			<Poster key={i} p={[-2.98, 2.3, 0.3 + i * 0.7]} r={[0, Math.PI / 2, 0]} seed={`bp${i}`} />
		))}
		<Poster p={[0.55, 2.2, -2.49]} w={0.45} h={0.6} seed="bp9" />
		<Mirror p={[2.98, 1.4, 0.0]} r={[0, -Math.PI / 2, 0]} w={0.45} h={1.3} />
		<LightSwitch p={[-2.98, 1.25, 0.55]} r={[0, Math.PI / 2, 0]} />
		<Outlet p={[0.7, 0.3, -2.49]} />
		<CeilingFan p={[0.2, 4.2, -0.3]} frame={frame} />
		<CeilingLight p={[-1.4, 4.2, 0.4]} on={mood === 'day' ? 0 : 1} />
		<Radiator p={[1.7, 0, -2.44]} />
		<CityOutside p={[1.7, 1.55, -2.7]} w={1.4} h={1.4} mood={mood} />
		<EnergyCans p={[1.6, 0, 1.4]} />
		<EnergyCans p={[2.3, 0.77, 0.6]} count={2} seed="ec2" />
		<Skateboard p={[-1.7, 0, 1.8]} r={[0, 0.9, 0]} />
		<ShoePair p={[-2.6, 0, 1.75]} r={[0, 0.6, 0]} />
		<ShoePair p={[-2.35, 0, 2.05]} r={[0, -0.3, 0]} c="#2A2A2E" />
	</group>
);

/* ═════════════ 4.2 kitchen ═════════════ */
/** Fridge front dressing: magnets and two kid drawings. Fridge space. */
export const FridgeFront: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		{['#E74C3C', '#3498DB', '#2ECC71', '#F1C40F', '#9B59B6'].map((c, i) => (
			<B key={c} p={[-0.2 + i * 0.1, 1.05 + (i % 2) * 0.12, 0.37]} s={[0.04, 0.04, 0.015]} c={c} />
		))}
		<B p={[0.12, 0.85, 0.368]} s={[0.22, 0.28, 0.005]} c="#FBFBF8" r={[0, 0, -0.06]} shadow={false} />
		<Ball p={[0.12, 0.88, 0.372]} rad={0.05} c="#F5C518" sc={[1, 1, 0.05]} />
		<B p={[-0.15, 1.45, 0.368]} s={[0.2, 0.16, 0.005]} c="#FBFBF8" r={[0, 0, 0.1]} shadow={false} />
		<B p={[-0.15, 1.42, 0.372]} s={[0.14, 0.02, 0.004]} c="#3D6CC0" shadow={false} />
	</G>
);
/** Oven window glows when `on`; goes under the hob. */
export const OvenGlow: React.FC<P & {on?: number}> = ({p, r, on = 1}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[0.44, 0.28, 0.01]} m={glow('#FF8A3A', 0.2 + 1.2 * on)} shadow={false} />
		{on > 0.2 ? <pointLight position={[0, 0, 0.3]} color="#FF8A3A" intensity={0.5 * on} distance={1.5} decay={2} /> : null}
	</G>
);
export const Pan: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.03, 0]} rt={0.13} rb={0.11} h={0.05} c="#2A2A2E" seg={14} />
		<B p={[0.26, 0.05, 0]} s={[0.22, 0.02, 0.035]} c="#1C1C1F" />
	</G>
);
export const Microwave: React.FC<P & {time?: string}> = ({p, r, time = '12:34'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.15, 0]} s={[0.5, 0.3, 0.36]} c="#E0DCD2" />
		<B p={[-0.06, 0.15, 0.181]} s={[0.3, 0.22, 0.005]} c="#1C1C1F" shadow={false} />
		<Label p={[0.17, 0.22, 0.184]} w={0.1} h={0.045} text={time} fg="#5CFF7A" bg="#061008" lit />
	</G>
);
export const Kettle: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.11, 0]} rt={0.07} rb={0.09} h={0.2} c="#ECEAE4" />
		<B p={[-0.1, 0.13, 0]} s={[0.025, 0.14, 0.04]} c="#2A2A2E" />
		<Cyl p={[0.09, 0.15, 0]} rt={0.012} rb={0.02} h={0.08} c="#ECEAE4" r={[0, 0, -0.9]} />
	</G>
);
export const Toaster: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.09, 0]} s={[0.26, 0.18, 0.16]} c="#C9CDD2" m={mc('#C9CDD2', 0.25)} />
		<B p={[-0.05, 0.18, 0]} s={[0.04, 0.01, 0.12]} c="#1C1C1F" shadow={false} />
		<B p={[0.05, 0.18, 0]} s={[0.04, 0.01, 0.12]} c="#1C1C1F" shadow={false} />
	</G>
);
export const ExtractorHood: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<mesh position={[0, 0, 0]} castShadow material={mc('#C9CDD2', 0.3)}>
			<cylinderGeometry args={[0.18, 0.42, 0.3, 4, 1]} />
		</mesh>
		<B p={[0, 0.5, -0.05]} s={[0.22, 0.7, 0.22]} c="#C9CDD2" m={mc('#C9CDD2', 0.3)} />
	</G>
);
export const SinkDishes: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		{[0, 1, 2, 3].map((i) => (
			<Cyl key={i} p={[0, 0.0 + i * 0.022, 0]} rt={0.11} rb={0.08} h={0.02} c="#F4F1EA" seg={14} r={[0.15, 0, 0]} />
		))}
		<Cyl p={[0.14, 0.05, 0.06]} rt={0.04} h={0.1} c="#3D5A80" />
	</G>
);
export const DishRack: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.02, 0]} s={[0.4, 0.04, 0.3]} c="#C9CDD2" />
		{[0, 1, 2, 3].map((i) => (
			<Cyl key={i} p={[-0.12 + i * 0.08, 0.12, 0]} rt={0.1} h={0.01} c="#F4F1EA" seg={14} r={[0, 0, Math.PI / 2]} />
		))}
	</G>
);
export const KnifeBlock: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.1, 0]} s={[0.1, 0.2, 0.16]} r={[-0.3, 0, 0]} c="#8B5A35" />
		{[-0.025, 0, 0.025].map((x) => (
			<B key={x} p={[x, 0.24, -0.04]} s={[0.015, 0.07, 0.03]} r={[-0.3, 0, 0]} c="#1C1C1F" />
		))}
	</G>
);
export const SpiceRack: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[0.45, 0.02, 0.1]} c="#8B5A35" />
		{['#C0392B', '#E67E22', '#27AE60', '#8E5A35', '#F1C40F'].map((c, i) => (
			<group key={c}>
				<Cyl p={[-0.18 + i * 0.09, 0.06, 0]} rt={0.025} h={0.1} c="#ECEAE4" />
				<Cyl p={[-0.18 + i * 0.09, 0.12, 0]} rt={0.026} h={0.02} c={c} />
			</group>
		))}
	</G>
);
export const PaperTowel: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.13, 0]} rt={0.06} h={0.24} c="#FBFBF8" seg={12} />
		<Cyl p={[0, 0.005, 0]} rt={0.08} h={0.01} c="#8A8F96" />
	</G>
);
export const PedalBin: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.3, 0]} rt={0.17} h={0.6} c="#C9CDD2" m={mc('#C9CDD2', 0.3)} seg={14} />
		<Cyl p={[0, 0.615, 0]} rt={0.175} h={0.03} c="#8A8F96" seg={14} />
		<B p={[0, 0.03, 0.18]} s={[0.1, 0.02, 0.06]} c="#2A2A2E" />
	</G>
);
export const FruitBowl: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.04, 0]} rt={0.16} rb={0.08} h={0.08} c="#B07A4A" seg={14} />
		{[
			['#E74C3C', -0.05, 0.02],
			['#F1C40F', 0.06, -0.02],
			['#27AE60', 0.0, 0.07],
			['#E67E22', -0.02, -0.07],
		].map(([c, x, z]) => (
			<Ball key={c as string} p={[x as number, 0.1, z as number]} rad={0.045} c={c as string} />
		))}
		<B p={[0.03, 0.13, 0.0]} s={[0.18, 0.04, 0.05]} r={[0, 0.4, 0.3]} c="#F4D03F" />
	</G>
);
export const CerealBox: React.FC<P & {label?: string}> = ({p, r, label = 'CRUNCH'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.15, 0]} s={[0.2, 0.3, 0.07]} c="#F39C12" />
		<Label p={[0, 0.2, 0.036]} w={0.18} h={0.06} text={label} fg="#FFFFFF" bg="#C0392B" />
		<Ball p={[0, 0.09, 0.037]} rad={0.04} c="#F4E3B2" sc={[1.2, 0.6, 0.1]} />
	</G>
);
export const Bread: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Ball p={[0, 0.06, 0]} rad={0.1} c="#D19A5B" sc={[1.4, 0.7, 0.8]} />
		{[-0.06, 0, 0.06].map((x) => (
			<B key={x} p={[x, 0.12, 0]} s={[0.012, 0.01, 0.12]} c="#A86E35" shadow={false} />
		))}
	</G>
);
export const WallCalendar: React.FC<P & {month?: string}> = ({p, r, month = 'DECEMBER'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.005]} s={[0.4, 0.55, 0.01]} c="#FBFBF8" shadow={false} />
		<Label p={[0, 0.2, 0.012]} w={0.36} h={0.08} text={month} fg="#FFFFFF" bg="#C0392B" />
		{Array.from({length: 20}, (_, i) => (
			<B key={i} p={[-0.14 + (i % 5) * 0.07, 0.08 - Math.floor(i / 5) * 0.08, 0.012]} s={[0.05, 0.05, 0.002]} c={i === 13 ? '#E74C3C' : '#E0DCD2'} shadow={false} />
		))}
	</G>
);
export const PetBowl: React.FC<P & {label?: string}> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.03, 0]} rt={0.1} rb={0.12} h={0.06} c="#C0392B" seg={14} />
		<Cyl p={[0, 0.055, 0]} rt={0.08} h={0.01} c="#8B5A35" seg={14} />
	</G>
);
export const Placemats: React.FC<P & {w?: number; d?: number}> = ({p, r, w = 1.4, d = 0.9}) => (
	<G p={p} r={r}>
		{[
			[-w / 4, -d / 4],
			[w / 4, -d / 4],
			[-w / 4, d / 4],
			[w / 4, d / 4],
		].map(([x, z], i) => (
			<group key={i}>
				<B p={[x!, 0.0, z!]} s={[0.36, 0.006, 0.26]} c={i % 2 ? '#81B29A' : '#E07A5F'} shadow={false} />
				<Cyl p={[x!, 0.01, z!]} rt={0.1} h={0.012} c="#F4F1EA" seg={14} />
			</group>
		))}
	</G>
);
/** Tiled backsplash strip. */
export const Backsplash: React.FC<P & {w?: number; h?: number}> = ({p, r, w = 4, h = 0.6}) => (
	<G p={p} r={r}>
		{Array.from({length: Math.round(w / 0.15) * Math.round(h / 0.15)}, (_, i) => {
			const cols = Math.round(w / 0.15);
			const x = -w / 2 + 0.075 + (i % cols) * 0.15;
			const y = -h / 2 + 0.075 + Math.floor(i / cols) * 0.15;
			return <B key={i} p={[x, y, 0]} s={[0.14, 0.14, 0.01]} c={(i + Math.floor(i / cols)) % 2 ? '#F4F1EA' : '#DCEBEF'} shadow={false} />;
		})}
	</G>
);

export const KitchenDressing: React.FC<{frame?: number; mood?: Mood}> = ({frame = 0, mood = 'day'}) => (
	<group>
		<FridgeFront p={[2.1, 0, -2.1]} />
		<OvenGlow p={[-0.5, 0.45, -1.84]} on={mood === 'day' ? 0.5 : 1} />
		<Pan p={[-0.6, 0.97, -2.15]} />
		<Kettle p={[-1.4, 0.95, -2.25]} />
		<Toaster p={[0.35, 0.95, -2.3]} />
		<Microwave p={[0.95, 0.95, -2.25]} />
		<ExtractorHood p={[-0.5, 1.85, -2.25]} />
		<Backsplash p={[-0.9, 1.25, -2.47]} w={4.2} h={0.6} />
		<SinkDishes p={[-2.05, 0.93, -2.13]} />
		<DishRack p={[-2.65, 0.96, -2.15]} />
		<Plant p={[-2.1, 1.47, -2.4]} s={0.4} />
		<KnifeBlock p={[0.1, 0.95, -2.3]} />
		<SpiceRack p={[0.0, 1.45, -2.45]} />
		<PaperTowel p={[-1.0, 0.95, -2.35]} />
		<PedalBin p={[2.75, 0, -0.9]} />
		<FruitBowl p={[0.6, 0.79, 0.55]} />
		<CerealBox p={[1.0, 0.79, 0.85]} r={[0, -0.4, 0]} />
		<Bread p={[-1.75, 0.95, -2.1]} r={[0, 0.3, 0]} />
		<Placemats p={[0.6, 0.795, 0.7]} />
		<Chair p={[1.1, 0, 1.3]} r={[0, Math.PI, 0]} />
		<WallCalendar p={[2.98, 1.5, -1.4]} r={[0, -Math.PI / 2, 0]} />
		<PetBowl p={[-2.4, 0, 0.6]} />
		<CeilingLight p={[-0.9, 4.2, -1.2]} on={mood === 'day' ? 0.2 : 1} />
		<LightSwitch p={[2.98, 1.25, 0.2]} r={[0, -Math.PI / 2, 0]} />
		<Outlet p={[0.7, 1.1, -2.47]} plug={false} />
		<CityOutside p={[-2.1, 1.85, -2.7]} w={1.0} h={0.9} mood={mood} seed="kco" />
		{frame < 0 ? null : null}
	</group>
);

/* ═════════════ 4.3 living room ═════════════ */
export const Cushions: React.FC<P & {w?: number}> = ({p, r, w = 2.2}) => (
	<G p={p} r={r}>
		{['#E9C46A', '#E07A5F', '#81B29A'].map((c, i) => (
			<B key={c} p={[-w / 2 + 0.5 + i * (w - 1) / 2, 0.62, -0.12]} s={[0.4, 0.38, 0.13]} r={[-0.2, (i - 1) * 0.25, (i - 1) * 0.12]} c={c} m={mc(c, 0.95)} />
		))}
	</G>
);
export const Armchair: React.FC<P & {c?: string}> = ({p, r, c = '#B5483F'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.22, 0]} s={[0.9, 0.3, 0.85]} c={shade(c, 0.85)} />
		<B p={[0, 0.42, 0.05]} s={[0.62, 0.14, 0.7]} c={c} />
		<B p={[0, 0.72, -0.34]} s={[0.86, 0.6, 0.2]} c={c} />
		{[-1, 1].map((s) => (
			<B key={s} p={[s * 0.38, 0.5, 0.02]} s={[0.16, 0.3, 0.8]} c={c} />
		))}
	</G>
);
export const Remote: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.01, 0]} s={[0.05, 0.02, 0.18]} c="#1C1C1F" />
		<B p={[0, 0.021, 0.06]} s={[0.015, 0.003, 0.015]} c="#E74C3C" shadow={false} />
	</G>
);
export const Mug: React.FC<P & {c?: string}> = ({p, r, c = '#F4F1EA'}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.05, 0]} rt={0.04} h={0.1} c={c} seg={12} />
		<mesh position={[0.045, 0.05, 0]} material={mc(c)}>
			<torusGeometry args={[0.025, 0.007, 5, 10, Math.PI]} />
		</mesh>
	</G>
);
export const SnackBowl: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.035, 0]} rt={0.12} rb={0.07} h={0.07} c="#3D5A80" seg={14} />
		<Ball p={[0, 0.07, 0]} rad={0.1} c="#F2C14E" sc={[1, 0.3, 1]} />
	</G>
);
export const SideTable: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.55, 0]} rt={0.25} h={0.04} c="#8B5A35" seg={16} />
		<Cyl p={[0, 0.27, 0]} rt={0.03} h={0.52} c="#5A3820" />
		<Cyl p={[0, 0.02, 0]} rt={0.18} h={0.03} c="#5A3820" seg={12} />
	</G>
);
export const GameConsole: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0.04, 0]} s={[0.3, 0.08, 0.22]} c="#ECEAE4" />
		<B p={[0.12, 0.04, 0.111]} s={[0.03, 0.006, 0.002]} m={glow('#3AA0FF', 0.6 + 0.4 * Math.sin(frame * 0.1))} shadow={false} />
		{[-0.32, 0.32].map((x) => (
			<group key={x} position={[x, 0.02, 0.05]} rotation={[0, x * 0.8, 0]}>
				<Ball p={[0, 0, 0]} rad={0.06} c="#2A2A2E" sc={[1.5, 0.4, 0.9]} />
			</group>
		))}
	</G>
);
/** Router with three seeded blinking lights. */
export const Router: React.FC<P & {frame: number}> = ({p, r, frame}) => (
	<G p={p} r={r}>
		<B p={[0, 0.03, 0]} s={[0.22, 0.05, 0.14]} c="#F4F1EA" />
		{[-1, 1].map((s) => (
			<B key={s} p={[s * 0.09, 0.14, -0.05]} s={[0.012, 0.2, 0.012]} r={[0, 0, s * 0.15]} c="#F4F1EA" />
		))}
		{[0, 1, 2].map((i) => {
			const on = Math.floor((frame + i * 7) / (4 + i * 3)) % 3 !== 0;
			return <B key={i} p={[-0.05 + i * 0.05, 0.035, 0.071]} s={[0.015, 0.008, 0.002]} m={glow('#3DFF6E', on ? 1.5 : 0.15)} shadow={false} />;
		})}
	</G>
);
export const PhotoFrames: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Frame p={[-0.25, 0.1, 0]} w={0.3} h={0.38} art="#9EC5E8" seed="pf1" />
		<Frame p={[0.15, 0.2, 0]} w={0.36} h={0.26} art="#E9C46A" seed="pf2" />
		<Frame p={[0.18, -0.15, 0]} w={0.26} h={0.3} art="#E07A5F" seed="pf3" />
	</G>
);
export const DogBed: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={mc('#8B5A35', 0.95)}>
			<torusGeometry args={[0.32, 0.09, 8, 20]} />
		</mesh>
		<Cyl p={[0, 0.03, 0]} rt={0.34} h={0.05} c="#D9C7A6" seg={20} />
		<Ball p={[0.1, 0.1, 0.05]} rad={0.06} c="#E74C3C" sc={[1.4, 0.6, 0.6]} />
	</G>
);
export const Toys: React.FC<P & {seed?: string}> = ({p, r, seed = 'toy'}) => (
	<G p={p} r={r}>
		{[0, 1, 2, 3].map((i) =>
			i % 2 ? (
				<B key={i} p={[(rnd(seed, i) - 0.5) * 0.8, 0.04, (rnd(seed, i + 4) - 0.5) * 0.6]} s={[0.08, 0.08, 0.08]} r={[0, rnd(seed, i + 8), 0]} c={['#E74C3C', '#3498DB', '#F1C40F', '#2ECC71'][i]!} />
			) : (
				<Ball key={i} p={[(rnd(seed, i) - 0.5) * 0.8, 0.06, (rnd(seed, i + 4) - 0.5) * 0.6]} rad={0.06} c={['#E74C3C', '#3498DB', '#F1C40F', '#2ECC71'][i]!} />
			),
		)}
	</G>
);
export const PizzaBox: React.FC<P & {open?: number}> = ({p, r, open = 0.7}) => (
	<G p={p} r={r}>
		<B p={[0, 0.02, 0]} s={[0.4, 0.04, 0.4]} c="#D8C29D" />
		<Cyl p={[0, 0.045, 0]} rt={0.17} h={0.01} c="#E3A64A" seg={16} />
		{[0, 1, 2].map((i) => (
			<Ball key={i} p={[-0.07 + i * 0.07, 0.052, (i % 2) * 0.06 - 0.03]} rad={0.022} c="#B5332A" sc={[1, 0.2, 1]} />
		))}
		<group position={[0, 0.04, -0.2]} rotation={[-open * 1.6, 0, 0]}>
			<B p={[0, 0, 0.2]} s={[0.4, 0.01, 0.4]} c="#D8C29D" />
		</group>
	</G>
);
export const DeskFan: React.FC<P & {frame: number; tall?: boolean}> = ({p, r, frame, tall = true}) => {
	const h = tall ? 1.0 : 0.3;
	return (
		<G p={p} r={r}>
			<Cyl p={[0, 0.02, 0]} rt={0.15} h={0.04} c="#ECEAE4" seg={14} />
			<Cyl p={[0, h / 2, 0]} rt={0.02} h={h} c="#ECEAE4" />
			<group position={[0, h + 0.1, 0]} rotation={[0, Math.sin(frame * 0.03) * 0.5, 0]}>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={mc('#C9CDD2', 0.5)}>
					<torusGeometry args={[0.16, 0.008, 4, 20]} />
				</mesh>
				<group rotation={[0, 0, frame * 0.6]}>
					{[0, 1, 2].map((i) => (
						<B key={i} p={[Math.cos((i * 2 * Math.PI) / 3) * 0.07, Math.sin((i * 2 * Math.PI) / 3) * 0.07, 0.02]} s={[0.1, 0.05, 0.005]} r={[0, 0, (i * 2 * Math.PI) / 3]} c="#9FC5E8" />
					))}
				</group>
			</group>
		</G>
	);
};
export const LaundryRack: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		{[-1, 1].map((s) => (
			<B key={s} p={[s * 0.4, 0.5, 0]} s={[0.02, 1.0, 0.02]} r={[s * 0.25, 0, 0]} c="#C9CDD2" />
		))}
		{[0.6, 0.8, 1.0].map((y, i) => (
			<group key={y}>
				<B p={[0, y, 0]} s={[0.9, 0.012, 0.012]} c="#C9CDD2" />
				<B p={[-0.2 + i * 0.15, y - 0.15, 0]} s={[0.24, 0.3, 0.01]} c={['#F5C518', '#3D5A80', '#ECEAE4'][i]!} />
			</group>
		))}
	</G>
);
export const CoatRack: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.9, 0]} rt={0.025} h={1.8} c="#5A3820" />
		<Cyl p={[0, 0.03, 0]} rt={0.22} h={0.04} c="#5A3820" seg={6} />
		{[0, 1, 2, 3].map((i) => (
			<B key={i} p={[Math.sin((i * Math.PI) / 2) * 0.08, 1.72, Math.cos((i * Math.PI) / 2) * 0.08]} s={[0.02, 0.02, 0.14]} r={[0.5, (i * Math.PI) / 2, 0]} c="#5A3820" />
		))}
		<B p={[0.1, 1.35, 0.1]} s={[0.36, 0.7, 0.1]} r={[0, 0.6, 0.06]} c="#3D5A80" />
		<Ball p={[-0.09, 1.62, 0.05]} rad={0.11} c="#C0392B" sc={[1, 0.6, 1]} />
	</G>
);
export const Curtains: React.FC<P & {w?: number; h?: number; c?: string; open?: number}> = ({p, r, w = 1.6, h = 1.8, c = '#B5483F', open = 0.6}) => (
	<G p={p} r={r}>
		<Cyl p={[0, h / 2 + 0.05, 0.02]} rt={0.015} h={w + 0.4} c="#5A3820" r={[0, 0, Math.PI / 2]} />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * (w / 2 - ((1 - open) * w) / 4), 0, 0.05]}>
				{[0, 1, 2, 3].map((k) => (
					<B key={k} p={[(k - 1.5) * 0.06 * (1 - open * 0.4), 0, (k % 2) * 0.03]} s={[0.07, h, 0.03]} c={k % 2 ? shade(c, 0.88) : c} />
				))}
			</group>
		))}
	</G>
);

export const LivingDressing: React.FC<{frame?: number; mood?: Mood}> = ({frame = 0, mood = 'evening'}) => (
	<group>
		<Cushions p={[-0.6, 0, -1.95]} />
		<Armchair p={[-2.3, 0, -0.5]} r={[0, 0.9, 0]} />
		<Remote p={[-0.85, 0.43, -0.55]} r={[0, 0.5, 0]} />
		<Mug p={[-0.3, 0.43, -0.7]} c="#E07A5F" />
		<SnackBowl p={[-0.6, 0.43, -0.45]} />
		<SideTable p={[0.75, 0, -1.6]} />
		<Mug p={[0.75, 0.57, -1.6]} />
		<GameConsole p={[2.62, 0.5, -0.1]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<Router p={[2.62, 0.5, -1.25]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<Curtains p={[1.75, 1.6, -2.45]} w={1.2} h={1.6} />
		<CityOutside p={[1.75, 1.6, -2.7]} w={1.3} h={1.4} mood={mood} seed="lco" />
		<PhotoFrames p={[-2.98, 1.6, -1.4]} r={[0, Math.PI / 2, 0]} />
		<Radiator p={[-1.6, 0, -2.44]} w={0.7} />
		<CeilingLight p={[-0.6, 4.2, -0.8]} on={mood === 'day' ? 0 : 0.6} />
		<Plant p={[-2.6, 0, 1.0]} s={1.2} />
		<DogBed p={[1.9, 0, 1.2]} />
		<Toys p={[1.3, 0, 1.6]} />
		<PizzaBox p={[-1.5, 0, 0.8]} r={[0, 0.5, 0]} />
		<DeskFan p={[2.6, 0, 1.7]} r={[0, -2.4, 0]} frame={frame} />
		<LaundryRack p={[-2.3, 0, 1.9]} r={[0, 0.6, 0]} />
		<CoatRack p={[-2.7, 0, 2.2]} />
		<ShoePair p={[-1.9, 0, 2.3]} r={[0, 0.4, 0]} c="#8B5A35" />
		<LightSwitch p={[-2.98, 1.25, 1.6]} r={[0, Math.PI / 2, 0]} />
		<Outlet p={[2.98, 0.3, -1.25]} r={[0, -Math.PI / 2, 0]} />
	</group>
);

/* ═════════════ 4.4 office ═════════════ */
export const Monitor: React.FC<P & {frame?: number; kind?: 'chart' | 'sheet' | 'news' | 'blank'}> = ({p, r, frame = 0, kind = 'chart'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.01, 0]} s={[0.2, 0.02, 0.15]} c="#2A2A2E" />
		<B p={[0, 0.15, -0.03]} s={[0.04, 0.26, 0.04]} c="#2A2A2E" />
		<B p={[0, 0.32, 0]} s={[0.56, 0.34, 0.03]} c="#111114" />
		<GlowPanel position={[0, 0.32, 0.017]} size={[0.52, 0.3]} picture={screenPicture(kind)} color="#6FB4FF" frame={frame} spill={0.25} />
	</G>
);
export const DeskLamp: React.FC<P & {on?: number}> = ({p, r, on = 1}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.015, 0]} rt={0.08} h={0.03} c="#2A2A2E" />
		<B p={[0, 0.2, 0]} s={[0.02, 0.36, 0.02]} r={[0.3, 0, 0]} c="#2A2A2E" />
		<B p={[0, 0.36, 0.12]} s={[0.02, 0.22, 0.02]} r={[1.2, 0, 0]} c="#2A2A2E" />
		<Cyl p={[0, 0.34, 0.24]} rt={0.03} rb={0.08} h={0.1} c="#2A2A2E" r={[0.5, 0, 0]} />
		{on > 0 ? <pointLight position={[0, 0.25, 0.3]} intensity={0.6 * on} distance={1.4} decay={2} color="#FFE3B0" /> : null}
	</G>
);
export const DeskPhone: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.04, 0]} s={[0.2, 0.06, 0.18]} r={[0.2, 0, 0]} c="#2A2A2E" />
		<B p={[-0.06, 0.09, 0]} s={[0.05, 0.04, 0.2]} c="#1C1C1F" />
	</G>
);
export const CubicleWall: React.FC<P & {w?: number; seed?: string}> = ({p, r, w = 1.6, seed = 'cw'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.65, 0]} s={[w, 1.3, 0.06]} c="#8FA7BF" m={mc('#8FA7BF', 0.95)} />
		<B p={[0, 1.31, 0]} s={[w, 0.03, 0.07]} c="#C9CDD2" />
		{Array.from({length: 6}, (_, i) => (
			<B key={i} p={[-w / 2 + 0.2 + rnd(seed, i) * (w - 0.4), 0.9 + rnd(seed, i + 7) * 0.3, 0.035]} s={[0.08, 0.08, 0.003]} r={[0, 0, (rnd(seed, i + 3) - 0.5) * 0.3]} c={['#FFE066', '#FF8FAB', '#8CE99A'][i % 3]!} shadow={false} />
		))}
	</G>
);
/** Printer spitting paper: a sheet slides out every 30 frames. */
export const Printer: React.FC<P & {frame: number}> = ({p, r, frame}) => {
	const t = (frame % 30) / 30;
	return (
		<G p={p} r={r}>
			<B p={[0, 0.5, 0]} s={[0.6, 1.0, 0.5]} c="#E0DCD2" />
			<B p={[0, 1.08, 0]} s={[0.5, 0.16, 0.42]} c="#ECEAE4" />
			<B p={[0, 0.98, 0.27]} s={[0.36, 0.02, 0.06]} c="#2A2A2E" />
			<B p={[0, 0.96 - t * 0.02, 0.28 + t * 0.2]} s={[0.21, 0.004, 0.29]} r={[0.2 * t, 0, 0]} c="#FBFBF8" shadow={false} />
			<B p={[0.2, 1.17, 0.15]} s={[0.06, 0.01, 0.04]} m={glow('#3DFF6E', 1)} shadow={false} />
		</G>
	);
};
export const Shredder: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.3, 0]} s={[0.36, 0.6, 0.28]} c="#2A2A2E" />
		<B p={[0, 0.62, 0]} s={[0.38, 0.06, 0.3]} c="#3A3A40" />
		<B p={[0, 0.66, 0]} s={[0.22, 0.03, 0.01]} c="#FBFBF8" shadow={false} />
	</G>
);
export const PaperBin: React.FC<P & {seed?: string}> = ({p, r, seed = 'pb'}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.17, 0]} rt={0.15} rb={0.12} h={0.34} c="#3A3A40" seg={12} />
		{[0, 1, 2].map((i) => (
			<Ball key={i} p={[(rnd(seed, i) - 0.5) * 0.12, 0.36 + i * 0.03, (rnd(seed, i + 3) - 0.5) * 0.12]} rad={0.05} c="#FBFBF8" m={mc('#FBFBF8', 0.9, undefined)} />
		))}
	</G>
);
export const CoffeeMachine: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.2, -0.04]} s={[0.3, 0.4, 0.3]} c="#1C1C1F" />
		<B p={[0, 0.06, 0.08]} s={[0.24, 0.03, 0.14]} c="#3A3A40" />
		<Cyl p={[0, 0.15, 0.1]} rt={0.05} rb={0.04} h={0.12} c="#C9CDD2" seg={12} />
		<B p={[0.08, 0.33, 0.11]} s={[0.04, 0.04, 0.01]} m={glow('#FF4B3E', 1)} shadow={false} />
		<Mug p={[-0.25, 0, 0.05]} c="#3D5A80" />
		<Mug p={[0.25, 0, 0.05]} c="#E07A5F" />
	</G>
);
/** Glass meeting room box (3 glass walls and a door frame). */
export const GlassRoom: React.FC<P & {w?: number; d?: number; h?: number}> = ({p, r, w = 2.4, d = 1.8, h = 2.4}) => {
	const glass = glassM('#DDEFF7', 0.28, {depthWrite: false});
	return (
		<G p={p} r={r}>
			{[
				[0, d / 2, w, 0],
				[-w / 2, 0, d, Math.PI / 2],
				[w / 2, 0, d, Math.PI / 2],
			].map(([x, z, len, ry], i) => (
				<group key={i} position={[x!, h / 2, z!]} rotation={[0, ry!, 0]}>
					<mesh material={glass}>
						<planeGeometry args={[len!, h]} />
					</mesh>
					<B p={[0, h / 2, 0]} s={[len!, 0.05, 0.05]} c="#8A8F96" />
					<B p={[0, 1.0, 0.002]} s={[len!, 0.06, 0.005]} c="#F4F1EA" shadow={false} />
				</group>
			))}
			<B p={[0, 0.74, 0]} s={[1.4, 0.05, 0.8]} c="#E8E2D4" />
		</G>
	);
};
export const FireExtinguisher: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.25, 0]} rt={0.08} h={0.5} c="#C0392B" seg={12} />
		<B p={[0, 0.54, 0]} s={[0.06, 0.08, 0.06]} c="#2A2A2E" />
		<B p={[0.06, 0.4, 0.05]} s={[0.02, 0.2, 0.02]} r={[0, 0, 0.4]} c="#1C1C1F" />
	</G>
);
export const ExitSign: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[0.5, 0.2, 0.06]} c="#ECEAE4" />
		<Label p={[0, 0, 0.032]} w={0.44} h={0.15} text="EXIT" fg="#FFFFFF" bg="#1E9E4A" lit />
	</G>
);
export const Nameplate: React.FC<P & {text?: string}> = ({p, r, text = 'THE BOSS'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.005]} s={[0.4, 0.1, 0.01]} c="#D4AF37" m={mc('#D4AF37', 0.3)} />
		<Label p={[0, 0, 0.012]} w={0.36} h={0.07} text={text} fg="#2A1E10" bg="#D4AF37" />
	</G>
);
/** Ceiling panel lights in a grid (emissive slabs, no extra lights). */
export const CeilingPanels: React.FC<P & {cols?: number; rows?: number; gap?: number; on?: number}> = ({p, cols = 3, rows = 2, gap = 1.6, on = 1}) => (
	<G p={p}>
		{Array.from({length: cols * rows}, (_, i) => (
			<B key={i} p={[((i % cols) - (cols - 1) / 2) * gap, -0.02, (Math.floor(i / cols) - (rows - 1) / 2) * gap]} s={[1.0, 0.04, 0.5]} m={glow('#F4F7FF', 0.3 + 0.9 * on)} shadow={false} />
		))}
	</G>
);

export const OfficeDressing: React.FC<{frame?: number; mood?: Mood}> = ({frame = 0, mood = 'day'}) => (
	<group>
		<Monitor p={[-0.85, 0.77, -1.7]} r={[0, -0.25, 0]} frame={frame} kind="sheet" />
		<DeskLamp p={[-1.85, 0.77, -1.75]} r={[0, 0.6, 0]} on={mood === 'day' ? 0.3 : 1} />
		<DeskPhone p={[1.85, 0.77, -1.5]} r={[0, -0.4, 0]} />
		<Mug p={[-1.75, 0.77, -1.25]} c="#E07A5F" />
		<CubicleWall p={[0, 0, -1.75]} r={[0, Math.PI / 2, 0]} w={1.2} />
		<Printer p={[2.6, 0, -0.55]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<Shredder p={[2.65, 0, 1.5]} r={[0, -Math.PI / 2, 0]} />
		<PaperBin p={[-0.55, 0, -1.25]} />
		<PaperBin p={[1.9, 0, -1.1]} seed="pb2" />
		<CoffeeMachine p={[2.7, 0.9, 1.0]} r={[0, -Math.PI / 2, 0]} />
		<B p={[2.72, 0.45, 1.0]} s={[0.5, 0.9, 1.1]} c="#C9CDD2" />
		<Poster p={[-2.98, 2.4, 1.0]} r={[0, Math.PI / 2, 0]} w={0.6} h={0.8} seed="tb" text="TEAM BUILDING" />
		<group position={[-2.98, 0, 1.6]} rotation={[0, Math.PI / 2, 0]}>
			<B p={[0, 1.05, 0.02]} s={[0.95, 2.1, 0.05]} c="#6E4528" />
			<Nameplate p={[0, 1.6, 0.05]} />
		</group>
		<CeilingPanels p={[0, 4.2, -0.2]} on={mood === 'day' ? 0.6 : 1} />
		<FireExtinguisher p={[-2.85, 0, -1.6]} />
		<ExitSign p={[-2.98, 2.5, 1.6]} r={[0, Math.PI / 2, 0]} />
		<Plant p={[2.6, 0, 2.0]} s={1.1} />
		<CityOutside p={[0, 1.75, -2.7]} w={2.7} h={1.2} mood={mood} seed="oco" />
	</group>
);

/* ═════════════ 4.5 corner shop ═════════════ */
export const MagazineRack: React.FC<P & {seed?: string}> = ({p, r, seed = 'mr'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.6, -0.1]} s={[0.9, 1.2, 0.04]} c="#C9CDD2" />
		{[0.3, 0.65, 1.0].map((y, k) =>
			[0, 1, 2, 3].map((i) => <B key={`${k}${i}`} p={[-0.33 + i * 0.22, y, -0.05]} s={[0.2, 0.28, 0.01]} r={[-0.2, 0, 0]} c={['#E74C3C', '#3498DB', '#F1C40F', '#9B59B6', '#2ECC71'][Math.floor(rnd(seed, k * 4 + i) * 5)]!} />),
		)}
	</G>
);
export const HangingSign: React.FC<P & {text?: string; frame?: number; bg?: string}> = ({p, r, text = 'SALE', frame = 0, bg = '#E74C3C'}) => (
	<G p={p} r={r}>
		<group rotation={[0, Math.sin(frame * 0.05) * 0.08, 0]}>
			{[-0.25, 0.25].map((x) => (
				<B key={x} p={[x, 0.3, 0]} s={[0.006, 0.6, 0.006]} c="#8A8F96" shadow={false} />
			))}
			<Label p={[0, 0, 0.005]} w={0.7} h={0.3} text={text} fg="#FFFFFF" bg={bg} />
			<Label p={[0, 0, -0.005]} r={[0, Math.PI, 0]} w={0.7} h={0.3} text={text} fg="#FFFFFF" bg={bg} />
		</group>
	</G>
);
export const PriceTags: React.FC<P & {len?: number; seed?: string}> = ({p, r, len = 2.4, seed = 'pt'}) => (
	<G p={p} r={r}>
		{Array.from({length: Math.round(len / 0.3)}, (_, i) => (
			<B key={i} p={[-len / 2 + 0.15 + i * 0.3, 0, 0]} s={[0.07, 0.04, 0.005]} c={rnd(seed, i) > 0.7 ? '#F1C40F' : '#FBFBF8'} shadow={false} />
		))}
	</G>
);
export const CardMachine: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.04, 0]} s={[0.09, 0.07, 0.16]} r={[0.3, 0, 0]} c="#2A2A2E" />
		<B p={[0, 0.08, -0.02]} s={[0.07, 0.002, 0.05]} r={[0.3, 0, 0]} m={glow('#6FB4FF', 0.6)} shadow={false} />
	</G>
);
export const LotteryDisplay: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.25, 0]} s={[0.5, 0.5, 0.08]} c="#2A2A2E" />
		{Array.from({length: 8}, (_, i) => (
			<B key={i} p={[-0.17 + (i % 4) * 0.115, 0.36 - Math.floor(i / 4) * 0.2, 0.045]} s={[0.1, 0.16, 0.005]} c={['#F1C40F', '#E74C3C', '#2ECC71', '#3498DB'][i % 4]!} shadow={false} />
		))}
		<Label p={[0, 0.54, 0.02]} w={0.5} h={0.1} text="SCRATCH CARDS" fg="#111" bg="#F1C40F" />
	</G>
);
export const GumRack: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		{[0, 1, 2].map((k) => (
			<group key={k}>
				<B p={[0, 0.1 + k * 0.12, -k * 0.04]} s={[0.4, 0.015, 0.12]} c="#C9CDD2" />
				{[0, 1, 2, 3, 4].map((i) => (
					<B key={i} p={[-0.16 + i * 0.08, 0.14 + k * 0.12, -k * 0.04]} s={[0.06, 0.06, 0.1]} c={['#FF8FAB', '#8CE99A', '#74C0FC', '#FFE066', '#E599F7'][(i + k) % 5]!} />
				))}
			</group>
		))}
	</G>
);
/** Slushie machine: two bowls with a slow swirl. */
export const SlushieMachine: React.FC<P & {frame: number}> = ({p, r, frame}) => (
	<G p={p} r={r}>
		<B p={[0, 0.15, 0]} s={[0.6, 0.3, 0.4]} c="#ECEAE4" />
		{[
			[-0.14, '#E74C3C'],
			[0.14, '#3498DB'],
		].map(([x, c]) => (
			<group key={c as string} position={[x as number, 0.5, 0]}>
				<mesh material={glassM(c as string, 0.85, {roughness: 0.2})}>
					<cylinderGeometry args={[0.12, 0.1, 0.4, 14]} />
				</mesh>
				<B p={[0, 0, 0]} s={[0.15, 0.3, 0.012]} r={[0, frame * 0.08, 0]} c="#FBFBF8" shadow={false} />
			</group>
		))}
		<B p={[0, 0.75, 0]} s={[0.6, 0.06, 0.4]} c="#C0392B" />
	</G>
);
/** Hot dog roller: rollers and sausages turning. */
export const HotDogRoller: React.FC<P & {frame: number}> = ({p, r, frame}) => (
	<G p={p} r={r}>
		<B p={[0, 0.04, 0]} s={[0.6, 0.08, 0.4]} c="#C9CDD2" />
		{[0, 1, 2, 3, 4].map((i) => (
			<group key={i} position={[0, 0.1, -0.16 + i * 0.08]} rotation={[frame * 0.1, 0, 0]}>
				<Cyl p={[0, 0, 0]} rt={0.012} h={0.55} c="#8A8F96" r={[0, 0, Math.PI / 2]} />
				{i % 2 === 0 ? <Cyl p={[0, 0.025, 0]} rt={0.022} h={0.18} c="#B5452E" r={[0, 0, Math.PI / 2]} /> : null}
			</group>
		))}
		<pointLight position={[0, 0.3, 0]} color="#FF9A4A" intensity={0.3} distance={0.8} decay={2} />
	</G>
);
export const CctvCamera: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0, -0.05]} s={[0.06, 0.06, 0.1]} c="#ECEAE4" />
		<group rotation={[0.4, Math.sin(frame * 0.02) * 0.5, 0]}>
			<B p={[0, -0.06, 0.1]} s={[0.1, 0.1, 0.24]} c="#ECEAE4" />
			<Cyl p={[0, -0.06, 0.23]} rt={0.035} h={0.02} c="#111114" r={[Math.PI / 2, 0, 0]} />
			<B p={[0.03, -0.02, 0.22]} s={[0.012, 0.012, 0.005]} m={glow('#FF2B2B', Math.floor(frame / 15) % 2 ? 1.5 : 0.2)} shadow={false} />
		</group>
	</G>
);
export const SecurityMirror: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<mesh scale={[1, 1, 0.35]}>
			<sphereGeometry args={[0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
			<meshStandardMaterial color="#DDE6EC" roughness={0.03} metalness={1} envMapIntensity={1.6} />
		</mesh>
	</G>
);
export const Atm: React.FC<P & {frame?: number; label?: string}> = ({p, r, frame = 0, label = 'CASH'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.85, 0]} s={[0.7, 1.7, 0.6]} c="#3A4E6E" />
		<B p={[0, 1.25, 0.31]} s={[0.36, 0.26, 0.02]} c="#111114" />
		<GlowPanel position={[0, 1.25, 0.322]} size={[0.32, 0.22]} picture={screenPicture('blank', '#2D6CDF')} color="#2D6CDF" frame={frame} spill={0.2} />
		<B p={[0, 0.98, 0.33]} s={[0.26, 0.12, 0.06]} r={[0.5, 0, 0]} c="#C9CDD2" />
		<B p={[0, 0.82, 0.31]} s={[0.22, 0.02, 0.02]} c="#111114" />
		<Label p={[0, 1.58, 0.305]} w={0.6} h={0.14} text={label} fg="#FFFFFF" bg="#2D6CDF" lit />
	</G>
);
export const BasketStack: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		{[0, 1, 2, 3, 4].map((i) => (
			<group key={i} position={[0, i * 0.05, 0]}>
				<B p={[0, 0.1, 0]} s={[0.45, 0.2, 0.32]} c="#C0392B" />
			</group>
		))}
		<B p={[0, 0.48, 0]} s={[0.04, 0.04, 0.3]} c="#2A2A2E" />
	</G>
);
export const Scale: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.03, 0]} s={[0.3, 0.06, 0.3]} c="#ECEAE4" />
		<B p={[0, 0.07, 0]} s={[0.26, 0.01, 0.26]} c="#C9CDD2" m={mc('#C9CDD2', 0.2)} />
		<Label p={[0, 0.045, 0.152]} w={0.12} h={0.04} text="0.00" fg="#5CFF7A" bg="#061008" lit />
	</G>
);
export const DoorBell: React.FC<P & {ring?: number}> = ({p, r, ring = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0.06, 0]} s={[0.03, 0.12, 0.03]} c="#5A3820" />
		<group rotation={[0, 0, Math.sin(ring * 1.6) * 0.4 * Math.exp(-ring * 0.08)]}>
			<Cyl p={[0, -0.04, 0.05]} rt={0.02} rb={0.05} h={0.08} c="#D4AF37" m={mc('#D4AF37', 0.25)} />
		</group>
	</G>
);
export const StripLights: React.FC<P & {count?: number; len?: number; gap?: number}> = ({p, count = 3, len = 2.2, gap = 1.6}) => (
	<G p={p}>
		{Array.from({length: count}, (_, i) => (
			<B key={i} p={[0, -0.04, (i - (count - 1) / 2) * gap]} s={[len, 0.05, 0.12]} m={glow('#F4F7FF', 1.1)} shadow={false} />
		))}
	</G>
);
export const MopBucket: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.17, 0]} rt={0.18} rb={0.15} h={0.34} c="#F1C40F" seg={12} />
		<Cyl p={[0, 0.32, 0]} rt={0.16} h={0.01} c="#6FA8C0" seg={12} />
		<Cyl p={[0.08, 0.75, -0.03]} rt={0.015} h={1.3} c="#8B5A35" r={[0, 0, -0.15]} />
	</G>
);
export const FloorSign: React.FC<P & {text?: string}> = ({p, r, text = 'WET FLOOR'}) => (
	<G p={p} r={r}>
		{[-1, 1].map((s) => (
			<group key={s} position={[0, 0.32, s * 0.08]} rotation={[s * 0.25, s === 1 ? 0 : Math.PI, 0]}>
				<B p={[0, 0, 0]} s={[0.34, 0.62, 0.015]} c="#F1C40F" />
				<Label p={[0, 0.1, 0.009]} w={0.3} h={0.1} text={text} fg="#111" bg="#F1C40F" />
			</group>
		))}
	</G>
);

export const ShopDressing: React.FC<{frame?: number; mood?: Mood}> = ({frame = 0}) => (
	<group>
		<MagazineRack p={[3.1, 0, -0.6]} r={[0, -Math.PI / 2, 0]} />
		<HangingSign p={[-1.6, 3.4, 0.0]} frame={frame} text="SALE" />
		<HangingSign p={[0.4, 3.4, 0.0]} frame={frame + 20} text="2 FOR 1" bg="#2D6CDF" />
		<PriceTags p={[-1.6, 0.55, 0.47]} r={[0, Math.PI / 2, 0]} len={2.4} />
		<CardMachine p={[2.32, 1.0, 1.0]} r={[0, -Math.PI / 2, 0]} />
		<LotteryDisplay p={[3.38, 1.0, 1.4]} r={[0, -Math.PI / 2, 0]} />
		<GumRack p={[2.0, 0, 1.4]} r={[0, Math.PI / 2, 0]} />
		<Label p={[3.48, 2.0, 1.4]} r={[0, -Math.PI / 2, 0]} w={0.8} h={0.22} text="NO REFUNDS" fg="#FFFFFF" bg="#C0392B" />
		<SlushieMachine p={[2.5, 1.0, -1.6]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<B p={[2.6, 0.5, -1.6]} s={[0.6, 1.0, 1.4]} c="#ECEAE4" />
		<HotDogRoller p={[2.5, 1.0, -2.2]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<CctvCamera p={[3.3, 3.6, -2.9]} r={[0, -0.8, 0]} frame={frame} />
		<SecurityMirror p={[-3.4, 3.2, -2.9]} r={[0.3, 0.7, 0]} />
		<Atm p={[-3.15, 0, 1.6]} r={[0, Math.PI / 2, 0]} frame={frame} />
		<BasketStack p={[1.2, 0, 2.6]} />
		<Scale p={[1.95, 1.0, 1.8]} />
		<DoorBell p={[-0.5, 3.2, 3.0]} ring={frame % 90} />
		<StripLights p={[-0.6, 4.6, -0.2]} />
		<MopBucket p={[-2.9, 0, -2.4]} />
		<FloorSign p={[-2.4, 0, 2.5]} r={[0, 0.4, 0]} />
	</group>
);

/* ═════════════ 4.6 bank hall ═════════════ */
export const TellerWindow: React.FC<P & {open?: boolean}> = ({p, r, open = true}) => (
	<G p={p} r={r}>
		<B p={[0, 0.55, 0]} s={[1.2, 1.1, 0.5]} c="#6E4528" />
		<B p={[0, 1.12, 0]} s={[1.26, 0.04, 0.56]} c="#E8E0D2" />
		<mesh position={[0, 1.6, 0.02]}>
			<planeGeometry args={[1.1, 0.9]} />
			<meshPhysicalMaterial color="#DDEFF7" roughness={0.05} transparent opacity={0.25} depthWrite={false} />
		</mesh>
		<B p={[0, 1.18, 0.05]} s={[0.3, 0.06, 0.02]} c="#111114" />
		<Label p={[0, 2.12, 0.03]} w={0.6} h={0.14} text={open ? 'OPEN' : 'CLOSED'} fg="#FFFFFF" bg={open ? '#1E9E4A' : '#C0392B'} lit />
	</G>
);
export const ChainedPenDesk: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.55, 0]} s={[0.12, 1.1, 0.12]} c="#6E4528" />
		<B p={[0, 1.12, 0]} s={[1.0, 0.06, 0.5]} r={[0.12, 0, 0]} c="#E8E0D2" />
		{[-0.3, 0.3].map((x) => (
			<group key={x}>
				<B p={[x, 1.17, 0.05]} s={[0.12, 0.01, 0.015]} r={[0.12, 0.5, 0]} c="#1C1C1F" />
				<mesh position={[x - 0.05, 1.08, 0.18]} rotation={[0.3, 0, 0.4]} material={mc('#C9CDD2', 0.3)}>
					<torusGeometry args={[0.07, 0.004, 4, 10, Math.PI]} />
				</mesh>
			</group>
		))}
		<B p={[0.05, 1.16, -0.1]} s={[0.25, 0.008, 0.18]} r={[0.12, 0.1, 0]} c="#FBFBF8" />
	</G>
);
/** A rates board with made-up products and numbers (no real bank). */
export const RatesBoard: React.FC<P & {frame?: number}> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[1.6, 1.0, 0.06]} c="#111114" />
		<Label p={[0, 0.38, 0.035]} w={1.4} h={0.16} text="TODAY'S RATES" fg="#FFD400" bg="#111114" lit />
		{['SAVINGS   0.01%', 'LOANS     29.9%', 'GOLD      +0.4', 'FEES      YES'].map((t, i) => (
			<Label key={t} p={[0, 0.14 - i * 0.16, 0.035]} w={1.4} h={0.13} text={t} fg="#7CFF9A" bg="#111114" lit />
		))}
	</G>
);
export const CountingMachine: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0.1, 0]} s={[0.32, 0.2, 0.28]} c="#ECEAE4" />
		<B p={[0, 0.22, -0.06]} s={[0.18, 0.04 + 0.02 * Math.abs(Math.sin(frame * 0.5)), 0.08]} c="#7FA884" />
		<Label p={[0.06, 0.16, 0.141]} w={0.12} h={0.05} text={`${(frame * 7) % 1000}`} fg="#FF4B3E" bg="#120808" lit />
	</G>
);
export const CashTrolley: React.FC<P & {seed?: string}> = ({p, r, seed = 'ct'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.45, 0]} s={[0.8, 0.05, 0.5]} c="#8A8F96" />
		<B p={[0, 0.15, 0]} s={[0.8, 0.04, 0.5]} c="#8A8F96" />
		{[-0.38, 0.38].map((x) => [-0.23, 0.23].map((z) => <Cyl key={`${x}${z}`} p={[x, 0.45, z]} rt={0.015} h={0.9} c="#8A8F96" />))}
		{Array.from({length: 6}, (_, i) => (
			<B key={i} p={[-0.25 + (i % 3) * 0.25, 0.53 + Math.floor(i / 3) * 0.1, (rnd(seed, i) - 0.5) * 0.2]} s={[0.22, 0.09, 0.12]} c="#7FA884" />
		))}
		{[-1, 1].map((s) => (
			<Cyl key={s} p={[s * 0.35, 0.05, 0]} rt={0.05} h={0.04} c="#1C1C1F" r={[0, 0, Math.PI / 2]} />
		))}
	</G>
);
export const DepositBag: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Ball p={[0, 0.16, 0]} rad={0.16} c="#C9B48A" sc={[1, 1.1, 0.8]} />
		<Cyl p={[0, 0.34, 0]} rt={0.04} rb={0.06} h={0.08} c="#C9B48A" />
		<B p={[0, 0.17, 0.13]} s={[0.12, 0.08, 0.005]} c="#FBFBF8" shadow={false} />
	</G>
);
export const AlarmButton: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.01]} s={[0.12, 0.12, 0.02]} c="#F1C40F" />
		<Cyl p={[0, 0, 0.03]} rt={0.035} h={0.025} c="#C0392B" r={[Math.PI / 2, 0, 0]} />
	</G>
);
export const Pillar: React.FC<P & {h?: number; c?: string}> = ({p, h = 4.2, c = '#E8E0D2'}) => (
	<G p={p}>
		<B p={[0, 0.12, 0]} s={[0.7, 0.24, 0.7]} c={shade(c, 0.9)} />
		<Cyl p={[0, h / 2, 0]} rt={0.24} h={h - 0.4} c={c} seg={16} />
		<B p={[0, h - 0.12, 0]} s={[0.7, 0.24, 0.7]} c={shade(c, 0.9)} />
	</G>
);
export const Chandelier: React.FC<P & {frame?: number}> = ({p, frame = 0}) => (
	<G p={p}>
		<Cyl p={[0, -0.3, 0]} rt={0.01} h={0.6} c="#D4AF37" />
		<group position={[0, -0.7, 0]} rotation={[0, 0, Math.sin(frame * 0.02) * 0.02]}>
			<mesh rotation={[Math.PI / 2, 0, 0]} material={mc('#D4AF37', 0.25)}>
				<torusGeometry args={[0.4, 0.02, 6, 24]} />
			</mesh>
			{Array.from({length: 8}, (_, i) => (
				<Ball key={i} p={[Math.sin((i / 8) * Math.PI * 2) * 0.4, 0.06, Math.cos((i / 8) * Math.PI * 2) * 0.4]} rad={0.04} c="#FFF1C9" m={glow('#FFE7A8', 1.6)} />
			))}
			<pointLight position={[0, -0.1, 0]} intensity={1.2} distance={6} decay={1.6} color="#FFE3B0" />
		</group>
	</G>
);
/** A generic flag (plain stripes, no real country). */
export const Flag: React.FC<P & {frame?: number; colors?: [string, string, string]}> = ({p, r, frame = 0, colors = ['#2E3A55', '#E8E0D2', '#B5452E']}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 1.1, 0]} rt={0.02} h={2.2} c="#D4AF37" />
		<Ball p={[0, 2.24, 0]} rad={0.04} c="#D4AF37" />
		{colors.map((c, i) => (
			<B key={c} p={[0.32, 1.95 - i * 0.12, Math.sin(frame * 0.08 + i) * 0.02]} s={[0.6, 0.12, 0.01]} r={[0, Math.sin(frame * 0.05) * 0.1, 0]} c={c} />
		))}
	</G>
);
export const SecurityDoor: React.FC<P & {label?: string}> = ({p, r, label = 'STAFF ONLY'}) => (
	<G p={p} r={r}>
		<B p={[0, 1.1, 0]} s={[1.1, 2.2, 0.1]} c="#8A8F96" m={mc('#8A8F96', 0.35)} />
		<B p={[0.42, 1.1, 0.07]} s={[0.12, 0.2, 0.04]} c="#2A2A2E" />
		<B p={[0.42, 1.12, 0.092]} s={[0.04, 0.04, 0.005]} m={glow('#FF2B2B', 1.2)} shadow={false} />
		<Label p={[0, 1.8, 0.06]} w={0.8} h={0.16} text={label} fg="#FFFFFF" bg="#C0392B" />
	</G>
);
/** Dressing for RoomsPlus' BankHall. */
export const BankDressing: React.FC<{frame?: number}> = ({frame = 0}) => (
	<group>
		{/* BankHall shell: 7 wide (x ±3.5), back wall z -2.5, teller counter x -1.7..2.9 at z -1.7, rope lines x -1.6 / -0.6 */}
		<ChainedPenDesk p={[-2.7, 0, 0.5]} r={[0, 0.4, 0]} />
		<Bench p={[1.6, 0, 2.0]} />
		<RatesBoard p={[-3.47, 2.5, -1.2]} r={[0, Math.PI / 2, 0]} frame={frame} />
		<Atm p={[3.15, 0, 0.2]} r={[0, -Math.PI / 2, 0]} frame={frame} label="ATM" />
		<Atm p={[3.15, 0, 1.0]} r={[0, -Math.PI / 2, 0]} frame={frame + 10} label="ATM" />
		<CountingMachine p={[2.5, 1.145, -1.85]} frame={frame} />
		<CashTrolley p={[-2.6, 0, -1.9]} r={[0, 0.2, 0]} />
		<DepositBag p={[-1.95, 0, -2.25]} />
		<DepositBag p={[-2.15, 0, -2.0]} r={[0, 1, 0]} />
		<CctvCamera p={[3.3, 3.9, -2.35]} r={[0, -0.8, 0]} frame={frame} />
		<AlarmButton p={[-1.3, 0.8, -1.34]} />
		<SecurityDoor p={[-3.44, 0, 1.0]} r={[0, Math.PI / 2, 0]} />
		<Label p={[-3.44, 2.55, 1.0]} r={[0, Math.PI / 2, 0]} w={0.8} h={0.2} text="LOANS" fg="#2A1E10" bg="#D4AF37" />
		<Pillar p={[-3.1, 0, -0.4]} h={4.6} />
		<Chandelier p={[0.4, 4.6, 0.4]} frame={frame} />
		<Flag p={[3.1, 0, -1.2]} frame={frame} />
	</group>
);
/** A plain bench (seat and legs). */
export const Bench: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.45, 0]} s={[1.6, 0.06, 0.42]} c="#8B5A35" />
		<B p={[0, 0.75, -0.19]} s={[1.6, 0.4, 0.05]} c="#8B5A35" />
		{[-0.7, 0.7].map((x) => (
			<B key={x} p={[x, 0.22, 0]} s={[0.06, 0.44, 0.38]} c="#2A2A2E" />
		))}
	</G>
);

/* ═════════════ 4.7 laundromat ═════════════ */
export const ChangeMachine: React.FC<P & {label?: string; c?: string}> = ({p, r, label = 'CHANGE', c = '#3A4E6E'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.8, 0]} s={[0.55, 1.6, 0.45]} c={c} />
		<Label p={[0, 1.4, 0.23]} w={0.48} h={0.14} text={label} fg="#FFFFFF" bg={shade(c, 0.7)} lit />
		<B p={[0, 1.05, 0.235]} s={[0.2, 0.08, 0.02]} c="#111114" />
		<B p={[0, 0.5, 0.24]} s={[0.26, 0.12, 0.04]} c="#C9CDD2" />
	</G>
);
export const VendingMachine: React.FC<P & {frame?: number; seed?: string}> = ({p, r, frame = 0, seed = 'vm'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.95, 0]} s={[0.9, 1.9, 0.75]} c="#C0392B" />
		<B p={[-0.1, 1.1, 0.38]} s={[0.62, 1.35, 0.02]} m={glow('#EAF4FF', 0.6)} shadow={false} />
		{Array.from({length: 20}, (_, i) => (
			<B key={i} p={[-0.34 + (i % 5) * 0.12, 1.65 - Math.floor(i / 5) * 0.3, 0.39]} s={[0.08, 0.16, 0.02]} c={['#F1C40F', '#2ECC71', '#E74C3C', '#3498DB', '#9B59B6'][Math.floor(rnd(seed, i) * 5)]!} shadow={false} />
		))}
		<B p={[0.32, 1.2, 0.385]} s={[0.12, 0.3, 0.02]} c="#2A2A2E" />
		<B p={[-0.1, 0.25, 0.385]} s={[0.5, 0.14, 0.02]} c="#111114" />
		{frame < 0 ? null : null}
	</G>
);
export const FoldingTable: React.FC<P & {w?: number}> = ({p, r, w = 1.8}) => (
	<G p={p} r={r}>
		<B p={[0, 0.88, 0]} s={[w, 0.04, 0.75]} c="#ECEAE4" />
		{[-1, 1].map((s) => (
			<B key={s} p={[s * (w / 2 - 0.1), 0.44, 0]} s={[0.04, 0.88, 0.6]} c="#8A8F96" />
		))}
	</G>
);
export const PlasticChairRow: React.FC<P & {count?: number; c?: string}> = ({p, r, count = 4, c = '#E67E22'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.2, 0]} s={[count * 0.5, 0.04, 0.06]} c="#8A8F96" />
		{Array.from({length: count}, (_, i) => (
			<group key={i} position={[(i - (count - 1) / 2) * 0.5, 0, 0]}>
				<B p={[0, 0.44, 0]} s={[0.44, 0.04, 0.42]} c={c} />
				<B p={[0, 0.72, -0.2]} s={[0.44, 0.5, 0.04]} r={[-0.1, 0, 0]} c={c} />
			</group>
		))}
		{[-1, 1].map((s) => (
			<B key={s} p={[s * count * 0.24, 0.22, 0]} s={[0.04, 0.44, 0.4]} c="#8A8F96" />
		))}
	</G>
);
export const LaundryCart: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.5, 0]} s={[0.6, 0.4, 0.45]} c="#C9CDD2" />
		{[-0.27, 0.27].map((x) => (
			<Cyl key={x} p={[x, 1.0, 0]} rt={0.012} h={1.1} c="#8A8F96" />
		))}
		<Cyl p={[0, 1.55, 0]} rt={0.012} h={0.56} c="#8A8F96" r={[0, 0, Math.PI / 2]} />
		{[-0.15, 0.05].map((x, i) => (
			<B key={x} p={[x, 1.32, 0]} s={[0.18, 0.4, 0.02]} c={['#3D5A80', '#F2CC8F'][i]!} />
		))}
		{[-0.25, 0.25].map((x) => [-0.18, 0.18].map((z) => <Cyl key={`${x}${z}`} p={[x, 0.05, z]} rt={0.04} h={0.03} c="#1C1C1F" r={[0, 0, Math.PI / 2]} />))}
	</G>
);
export const NoticeBoard: React.FC<P & {seed?: string}> = ({p, r, seed = 'nb'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[1.0, 0.7, 0.03]} c="#B48A5A" />
		{Array.from({length: 7}, (_, i) => (
			<group key={i}>
				<B p={[-0.38 + rnd(seed, i) * 0.76, -0.25 + rnd(seed, i + 9) * 0.5, 0.02]} s={[0.16, 0.2, 0.003]} r={[0, 0, (rnd(seed, i + 3) - 0.5) * 0.3]} c={['#FBFBF8', '#FFE066', '#FF8FAB', '#8CE99A'][i % 4]!} shadow={false} />
			</group>
		))}
	</G>
);
export const LostSocks: React.FC<P & {seed?: string}> = ({p, r, seed = 'ls'}) => (
	<G p={p} r={r}>
		{[0, 1, 2].map((i) => (
			<B key={i} p={[(rnd(seed, i) - 0.5) * 0.4, 0.01, (rnd(seed, i + 4) - 0.5) * 0.3]} s={[0.07, 0.02, 0.2]} r={[0, rnd(seed, i + 8) * 3, 0]} c={['#E74C3C', '#ECEAE4', '#3498DB'][i]!} />
		))}
	</G>
);
export const LostAndFound: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.2, 0]} s={[0.5, 0.4, 0.4]} c="#C9A96E" />
		<Label p={[0, 0.25, 0.201]} w={0.44} h={0.1} text="LOST + FOUND" fg="#111" bg="#C9A96E" />
		<B p={[0.1, 0.42, 0]} s={[0.2, 0.08, 0.18]} r={[0, 0.3, 0.2]} c="#3D5A80" />
	</G>
);
/** Dressing for RoomsPlus' Laundromat. */
export const LaundromatDressing: React.FC<{frame?: number}> = ({frame = 0}) => (
	<group>
		{/* Laundromat shell: 7 wide (x ±3.5), back wall z -2.5, washers along the back, dryers on the right wall */}
		<ChangeMachine p={[-3.2, 0, -1.6]} r={[0, Math.PI / 2, 0]} />
		<ChangeMachine p={[-3.2, 0, -1.0]} r={[0, Math.PI / 2, 0]} label="SOAP" c="#2E7D5B" />
		<Label p={[-3.47, 2.4, -1.3]} r={[0, Math.PI / 2, 0]} w={0.9} h={0.22} text="NO DYEING" fg="#FFFFFF" bg="#C0392B" />
		<PlasticChairRow p={[-1.6, 0, 1.9]} />
		<LaundryCart p={[1.0, 0, 1.6]} r={[0, -0.4, 0]} />
		<NoticeBoard p={[-3.47, 1.7, 1.2]} r={[0, Math.PI / 2, 0]} />
		<GlowPanel position={[1.9, 2.75, -2.46]} size={[0.8, 0.5]} picture={screenPicture('news')} color="#8FB8FF" frame={frame} spill={0.3} />
		<StripLights p={[0, 3.6, 0]} len={3} />
		<LaundryBasket p={[-0.4, 0, 1.2]} />
		<LaundryBasket p={[-2.9, 0, 0.9]} full={false} />
		<LostSocks p={[0.3, 0, 1.4]} />
		<LostAndFound p={[-3.0, 0, 2.1]} />
		<MopBucket p={[2.4, 0, 2.2]} />
		<PedalBin p={[-3.1, 0, -0.3]} />
	</group>
);

/* ═════════════ 4.8 museum ═════════════ */
export const GoldFrame: React.FC<P & {w?: number; h?: number; art?: string; seed?: string}> = ({p, r, w = 1.2, h = 0.9, art = '#7FB0D8', seed = 'gf'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.03]} s={[w + 0.16, h + 0.16, 0.06]} c="#C9A44A" m={mc('#C9A44A', 0.3)} />
		<B p={[0, 0, 0.062]} s={[w, h, 0.005]} c={art} shadow={false} />
		<Ball p={[(rnd(seed, 1) - 0.5) * w * 0.4, (rnd(seed, 2) - 0.5) * h * 0.3, 0.066]} rad={Math.min(w, h) * 0.22} c={['#E9C46A', '#E07A5F', '#2A9D8F', '#264653'][Math.floor(rnd(seed, 3) * 4)]!} sc={[1, 1, 0.05]} />
		<B p={[0, -h * 0.3, 0.066]} s={[w * 0.9, h * 0.2, 0.004]} c={shade(art, 0.7)} shadow={false} />
	</G>
);
export const Plinth: React.FC<P & {kind?: 'bust' | 'abstract' | 'vase'}> = ({p, r, kind = 'bust'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.5, 0]} s={[0.5, 1.0, 0.5]} c="#F4F1EA" />
		{kind === 'bust' ? (
			<group position={[0, 1.0, 0]}>
				<B p={[0, 0.12, 0]} s={[0.3, 0.24, 0.18]} c="#D9D2C4" />
				<Ball p={[0, 0.38, 0]} rad={0.12} c="#D9D2C4" sc={[0.9, 1.1, 1]} />
			</group>
		) : kind === 'vase' ? (
			<Cyl p={[0, 1.2, 0]} rt={0.08} rb={0.1} h={0.4} c="#2A9D8F" seg={14} />
		) : (
			<mesh position={[0, 1.3, 0]} rotation={[0.4, 0.6, 0.2]} castShadow material={mc('#B5452E', 0.4)}>
				<torusKnotGeometry args={[0.15, 0.05, 40, 6]} />
			</mesh>
		)}
	</G>
);
export const GlassCase: React.FC<P & {children?: React.ReactNode}> = ({p, r, children}) => (
	<G p={p} r={r}>
		<B p={[0, 0.45, 0]} s={[0.8, 0.9, 0.6]} c="#2A2A2E" />
		<mesh position={[0, 1.15, 0]}>
			<boxGeometry args={[0.76, 0.5, 0.56]} />
			<meshPhysicalMaterial color="#DDEFF7" roughness={0.03} transparent opacity={0.22} depthWrite={false} />
		</mesh>
		<group position={[0, 0.92, 0]}>{children}</group>
	</G>
);
/** A dinosaur skeleton (stack of bones, about 5 m long). */
export const DinoSkeleton: React.FC<P & {frame?: number}> = ({p, r, s = 1}) => {
	const bone = mc('#E8DFC9', 0.7);
	return (
		<G p={p} r={r} s={s}>
			{/* spine */}
			{Array.from({length: 18}, (_, i) => {
				const t = i / 17;
				const x = -2.4 + t * 4.6;
				const y = 2.0 + Math.sin(t * Math.PI) * 0.6 - (t > 0.8 ? (t - 0.8) * 1.5 : 0) + (t < 0.2 ? (0.2 - t) * -2.5 : 0);
				return <Ball key={i} p={[x, y, 0]} rad={0.08 + 0.06 * Math.sin(t * Math.PI)} c="#E8DFC9" m={bone} />;
			})}
			{/* ribs */}
			{Array.from({length: 7}, (_, i) => (
				<mesh key={i} position={[-0.6 + i * 0.25, 2.25, 0]} rotation={[0, Math.PI / 2, 0]} material={bone}>
					<torusGeometry args={[0.45 - Math.abs(i - 3) * 0.05, 0.03, 4, 12, Math.PI]} />
				</mesh>
			))}
			{/* skull */}
			<group position={[2.4, 2.4, 0]} rotation={[0, 0, -0.2]}>
				<B p={[0, 0, 0]} s={[0.7, 0.35, 0.3]} c="#E8DFC9" m={bone} />
				<B p={[0.1, -0.24, 0]} s={[0.55, 0.1, 0.26]} r={[0, 0, 0.15]} c="#E8DFC9" m={bone} />
				{Array.from({length: 5}, (_, i) => (
					<mesh key={i} position={[0.15 + i * 0.1, -0.16, 0.1]} rotation={[Math.PI, 0, 0]} material={bone}>
						<coneGeometry args={[0.02, 0.07, 4]} />
					</mesh>
				))}
			</group>
			{/* legs */}
			{[
				[-0.3, 0.15],
				[-0.3, -0.15],
				[0.9, 0.18],
				[0.9, -0.18],
			].map(([x, z], i) => (
				<group key={i}>
					<B p={[x!, 1.45, z!]} s={[0.1, 0.9, 0.1]} r={[0, 0, 0.15]} c="#E8DFC9" m={bone} />
					<B p={[x! + 0.1, 0.5, z!]} s={[0.08, 0.9, 0.08]} r={[0, 0, -0.1]} c="#E8DFC9" m={bone} />
					<B p={[x! + 0.2, 0.04, z!]} s={[0.3, 0.06, 0.12]} c="#E8DFC9" m={bone} />
				</group>
			))}
			<B p={[0, 0.06, 0]} s={[5.6, 0.12, 1.2]} c="#3A2A1C" />
		</G>
	);
};
/** The giant gold coin exhibit "THE FIRST DOLLAR" (a made-up coin, no real currency design). */
export const GiantCoinExhibit: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0.4, 0]} s={[1.2, 0.8, 1.2]} c="#2A2A2E" />
		<group position={[0, 1.5, 0]} rotation={[0, frame * 0.01, 0]}>
			<Cyl p={[0, 0, 0]} rt={0.6} h={0.1} c="#D4AF37" seg={32} r={[Math.PI / 2, 0, 0]} m={mc('#D4AF37', 0.2)} />
			<Ball p={[0, 0.05, 0.05]} rad={0.25} c="#C9A44A" sc={[1, 1, 0.1]} m={mc('#C9A44A', 0.3)} />
		</group>
		<Label p={[0, 0.55, 0.61]} w={1.0} h={0.16} text="THE FIRST DOLLAR" fg="#2A1E10" bg="#D4AF37" />
	</G>
);
export const Plaque: React.FC<P & {text?: string}> = ({p, r, text = 'UNTITLED'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.005]} s={[0.36, 0.12, 0.01]} c="#D4AF37" m={mc('#D4AF37', 0.3)} />
		<Label p={[0, 0, 0.012]} w={0.32} h={0.08} text={text} fg="#2A1E10" bg="#D4AF37" />
	</G>
);
/** A ceiling spotlight aimed at a point. */
export const Spot: React.FC<{p: Vec3; at: Vec3; k?: number}> = ({p, at, k = 1}) => {
	const target = React.useMemo(() => new THREE.Object3D(), []);
	target.position.set(at[0], at[1], at[2]);
	return (
		<group>
			<primitive object={target} />
			<spotLight position={p} target={target} angle={0.35} penumbra={0.6} intensity={3 * k} distance={9} decay={1.6} color="#FFE7C2" />
			<Cyl p={p} rt={0.06} rb={0.09} h={0.16} c="#1C1C1F" />
		</group>
	);
};
/** Laser grid: red beams that blink on and off in a slow steady rhythm (never a single-frame pop). */
export const LaserGrid: React.FC<P & {w?: number; h?: number; frame?: number; on?: number}> = ({p, r, w = 2, h = 1.2, frame = 0, on = 1}) => {
	const k = on * (0.6 + 0.4 * Math.sin(frame * 0.15));
	return (
		<G p={p} r={r}>
			{Array.from({length: 5}, (_, i) => (
				<mesh key={i} position={[0, 0.2 + (i * h) / 5, 0]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.08]}>
					<boxGeometry args={[w, 0.008, 0.008]} />
					<meshBasicMaterial color="#FF2B2B" transparent opacity={0.85 * k} toneMapped={false} />
				</mesh>
			))}
		</G>
	);
};
export const TicketDesk: React.FC<P & {label?: string}> = ({p, r, label = 'TICKETS'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.55, 0]} s={[1.6, 1.1, 0.6]} c="#3A4E6E" />
		<B p={[0, 1.12, 0]} s={[1.66, 0.04, 0.66]} c="#E8E0D2" />
		<Label p={[0, 0.7, 0.305]} w={1.2} h={0.22} text={label} fg="#FFFFFF" bg="#3A4E6E" />
	</G>
);
export const MapStand: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.5, 0]} rt={0.03} h={1.0} c="#2A2A2E" />
		<B p={[0, 1.1, 0]} s={[0.6, 0.45, 0.03]} r={[-0.5, 0, 0]} c="#FBFBF8" />
		{[0, 1, 2, 3].map((i) => (
			<B key={i} p={[-0.18 + (i % 2) * 0.3, 1.12 + (Math.floor(i / 2) - 0.5) * 0.1, 0.03]} s={[0.2, 0.08, 0.005]} r={[-0.5, 0, 0]} c={['#E9C46A', '#81B29A', '#E07A5F', '#9EC5E8'][i]!} shadow={false} />
		))}
	</G>
);
export const Staircase: React.FC<P & {steps?: number; w?: number; c?: string}> = ({p, r, steps = 10, w = 2.4, c = '#E8E0D2'}) => (
	<G p={p} r={r}>
		{Array.from({length: steps}, (_, i) => (
			<B key={i} p={[0, 0.09 + i * 0.18, -i * 0.3]} s={[w, 0.18, 0.32]} c={i % 2 ? c : shade(c, 0.95)} />
		))}
		{[-1, 1].map((s) => (
			<B key={s} p={[s * (w / 2), 1.0 + steps * 0.09, -steps * 0.15]} s={[0.06, 0.06, steps * 0.34]} r={[Math.atan2(0.18, 0.3), 0, 0]} c="#D4AF37" />
		))}
	</G>
);
/** Dressing for RoomsPlus' Museum. */
export const MuseumDressing: React.FC<{frame?: number}> = ({frame = 0}) => (
	<group>
		{/* Museum shell: 8 wide (x ±4), back wall z -3, frames at x -2.6 / 0 / 2.6, plinths at (±2.2, -1.4) and (2.6, 1.0) */}
		{[-2.6, 0, 2.6].map((x, i) => (
			<Plaque key={x} p={[x, 1.45, -2.99]} text={['SUNSET, PROBABLY', 'UNTITLED NO. 9', 'MAN WITH HAT'][i]} />
		))}
		<GiantCoinExhibit p={[0, 0, -2.0]} frame={frame} />
		<LaserGrid p={[0, 0, -1.25]} w={2.0} frame={frame} />
		<Spot p={[0, 4.9, -0.6]} at={[0, 1.5, -2.0]} />
		<Spot p={[-2.6, 4.9, -1.6]} at={[-2.6, 2.4, -2.99]} k={0.5} />
		<Spot p={[2.6, 4.9, -1.6]} at={[2.6, 2.4, -2.99]} k={0.5} />
		<Plinth p={[-3.3, 0, 0.2]} kind="bust" />
		<GlassCase p={[-2.6, 0, 1.0]}>
			<Ball p={[0, 0.12, 0]} rad={0.12} c="#D4AF37" m={mc('#D4AF37', 0.2)} sc={[1, 0.3, 1]} />
		</GlassCase>
		<Chair p={[-3.5, 0, -2.5]} r={[0, 0.6, 0]} c="#2A2A2E" />
		<TicketDesk p={[-2.2, 0, 2.4]} r={[0, 0.3, 0]} />
		<Label p={[3.98, 3.9, 0.4]} r={[0, -Math.PI / 2, 0]} w={1.8} h={0.3} text="EXIT THROUGH GIFT SHOP" fg="#FFFFFF" bg="#2A2A2E" />
		<MapStand p={[1.6, 0, 2.3]} r={[0, -0.4, 0]} />
	</group>
);

/* ═════════════ 4.9 courtroom ═════════════ */
export const WitnessStand: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.15, 0]} s={[1.0, 0.3, 1.0]} c="#6E4528" />
		<B p={[0, 0.75, 0.45]} s={[1.0, 0.9, 0.08]} c="#8B5A35" />
		<B p={[0.45, 0.75, 0]} s={[0.08, 0.9, 1.0]} c="#8B5A35" />
		<Cyl p={[0.2, 1.3, 0.42]} rt={0.01} h={0.3} c="#2A2A2E" r={[0.6, 0, 0]} />
		<Ball p={[0.2, 1.42, 0.34]} rad={0.03} c="#1C1C1F" />
	</G>
);
export const JuryBox: React.FC<P & {count?: number}> = ({p, r, count = 12}) => (
	<G p={p} r={r}>
		{[0, 1].map((row) => (
			<group key={row}>
				<B p={[0, 0.15 + row * 0.3, -row * 0.7]} s={[3.4, 0.3 + row * 0.3, 0.8]} c="#6E4528" />
				{Array.from({length: count / 2}, (_, i) => (
					<B key={i} p={[-1.4 + i * 0.56, 0.55 + row * 0.3, -row * 0.7]} s={[0.46, 0.1, 0.45]} c="#8B3A2E" />
				))}
			</group>
		))}
		<B p={[0, 0.5, 0.45]} s={[3.4, 1.0, 0.08]} c="#8B5A35" />
	</G>
);
export const LawyerTable: React.FC<P & {seed?: string}> = ({p, r, seed = 'lt'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.76, 0]} s={[1.8, 0.06, 0.8]} c="#8B5A35" />
		{[-0.8, 0.8].map((x) => (
			<B key={x} p={[x, 0.38, 0]} s={[0.08, 0.76, 0.7]} c="#6E4528" />
		))}
		{Array.from({length: 4}, (_, i) => (
			<B key={i} p={[-0.5 + rnd(seed, i) * 0.6, 0.8 + i * 0.006, (rnd(seed, i + 4) - 0.5) * 0.4]} s={[0.21, 0.004, 0.29]} r={[0, rnd(seed, i + 8) - 0.5, 0]} c="#FBFBF8" shadow={false} />
		))}
		<group position={[0.45, 0.79, 0]}>
			<B p={[0, 0.01, 0.06]} s={[0.36, 0.02, 0.24]} c="#2A2A2E" />
			<B p={[0, 0.13, -0.06]} s={[0.36, 0.24, 0.015]} r={[-0.3, 0, 0]} c="#2A2A2E" />
		</group>
		<Cyl p={[0.0, 0.92, -0.25]} rt={0.06} rb={0.05} h={0.24} c="#BFE3F2" m={glassM('#BFE3F2', 0.5)} />
		{[0.15, 0.25].map((x) => (
			<Cyl key={x} p={[x, 0.85, -0.25]} rt={0.03} h={0.1} c="#BFE3F2" m={glassM('#BFE3F2', 0.5)} />
		))}
	</G>
);
/** A made-up court seal (no real seal). */
export const CourtSeal: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0, 0.02]} rt={0.5} h={0.04} c="#D4AF37" r={[Math.PI / 2, 0, 0]} seg={28} m={mc('#D4AF37', 0.3)} />
		<Cyl p={[0, 0, 0.045]} rt={0.4} h={0.01} c="#2E3A55" r={[Math.PI / 2, 0, 0]} seg={28} />
		<Label p={[0, 0, 0.052]} w={0.6} h={0.16} text="THE COURT" fg="#D4AF37" bg="#2E3A55" />
	</G>
);
export const WoodPanels: React.FC<P & {w?: number; h?: number}> = ({p, r, w = 6, h = 1.2}) => (
	<G p={p} r={r}>
		{Array.from({length: Math.round(w / 0.6)}, (_, i) => (
			<group key={i}>
				<B p={[-w / 2 + 0.3 + i * 0.6, h / 2, 0]} s={[0.56, h, 0.03]} c="#6E4528" />
				<B p={[-w / 2 + 0.3 + i * 0.6, h / 2, 0.02]} s={[0.44, h - 0.16, 0.01]} c="#7A4C2C" shadow={false} />
			</group>
		))}
		<B p={[0, h + 0.03, 0.02]} s={[w, 0.06, 0.05]} c="#5A3820" />
	</G>
);
export const EvidenceTable: React.FC<P & {seed?: string}> = ({p, r, seed = 'ev'}) => (
	<G p={p} r={r}>
		<B p={[0, 0.76, 0]} s={[1.2, 0.05, 0.6]} c="#8A8F96" />
		{[-0.55, 0.55].map((x) => (
			<B key={x} p={[x, 0.38, 0]} s={[0.05, 0.76, 0.55]} c="#6F757B" />
		))}
		{[0, 1, 2].map((i) => (
			<group key={i} position={[-0.35 + i * 0.35, 0.82, (rnd(seed, i) - 0.5) * 0.2]}>
				<B p={[0, 0.03, 0]} s={[0.2, 0.06, 0.15]} c={['#C9B48A', '#2A2A2E', '#7FA884'][i]!} />
				<B p={[0.08, 0.02, 0.09]} s={[0.06, 0.03, 0.005]} r={[0, 0, 0.3]} c="#F1C40F" shadow={false} />
			</group>
		))}
	</G>
);
/** Dressing for Tuesday3D's Courtroom (or any court built around a judge's bench at the back). */
export const CourtroomDressing: React.FC<{frame?: number}> = ({frame = 0}) => (
	<group>
		{/* Tuesday3D Courtroom: 14 wide floor, back wall z -3.6 with panels, judge's bench at (0, -2.6), lawyer tables at z 0.2 */}
		<WitnessStand p={[2.5, 0, -2.2]} r={[0, -0.4, 0]} />
		<JuryBox p={[5.2, 0, -0.4]} r={[0, -Math.PI / 2, 0]} />
		<Flag p={[-2.6, 0, -3.2]} frame={frame} />
		<CourtSeal p={[-2.6, 3.4, -3.48]} />
		<WallClock p={[2.8, 3.6, -3.48]} frame={frame} />
		<group position={[-4.2, 0, -3.47]}>
			<B p={[0, 1.05, 0]} s={[0.95, 2.1, 0.05]} c="#5A3820" />
			<Nameplate p={[0, 1.7, 0.03]} text="CHAMBERS" />
		</group>
		<EvidenceTable p={[-3.2, 0, -1.0]} r={[0, 0.4, 0]} />
		<GlowPanel position={[4.6, 2.6, -3.47]} size={[1.4, 0.8]} picture={screenPicture('sheet')} color="#9FC5FF" frame={frame} spill={0.3} />
		<Bench p={[-4.6, 0, 1.4]} r={[0, Math.PI / 2, 0]} />
		<Bench p={[-5.4, 0, 1.4]} r={[0, Math.PI / 2, 0]} />
	</group>
);

/* ═════════════ 4.10 classroom (standalone kit) ═════════════ */
export const SchoolDesk: React.FC<P & {seed?: string; bag?: boolean}> = ({p, r, seed = 'sd', bag = true}) => (
	<G p={p} r={r}>
		<B p={[0, 0.72, 0]} s={[0.7, 0.04, 0.5]} c="#D9B98A" />
		{[-0.3, 0.3].map((x) => [-0.2, 0.2].map((z) => <B key={`${x}${z}`} p={[x, 0.36, z]} s={[0.03, 0.72, 0.03]} c="#8A8F96" />))}
		<B p={[-0.1, 0.75, 0.05]} s={[0.24, 0.02, 0.3]} r={[0, rnd(seed, 1) - 0.5, 0]} c={['#E74C3C', '#3498DB', '#2ECC71'][Math.floor(rnd(seed, 2) * 3)]!} />
		<Cyl p={[0.18, 0.745, 0.08]} rt={0.006} h={0.16} c="#F1C40F" r={[Math.PI / 2, 0, 0.3]} />
		<group position={[0, 0, 0.55]}>
			<B p={[0, 0.42, 0]} s={[0.42, 0.04, 0.4]} c="#3D5A80" />
			<B p={[0, 0.68, 0.18]} s={[0.42, 0.36, 0.03]} c="#3D5A80" />
			{[-0.18, 0.18].map((x) => [-0.16, 0.16].map((z) => <B key={`${x}${z}`} p={[x, 0.21, z]} s={[0.025, 0.42, 0.025]} c="#8A8F96" />))}
			{bag ? <B p={[0, 0.62, 0.25]} s={[0.3, 0.38, 0.14]} r={[0.1, 0, 0]} c={['#F39C12', '#9B59B6', '#16A085', '#C0392B'][Math.floor(rnd(seed, 3) * 4)]!} /> : null}
		</group>
	</G>
);
export const Chalkboard: React.FC<P & {text?: string; w?: number}> = ({p, r, text = '2 + 2 = ?', w = 3}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.02]} s={[w + 0.12, 1.3, 0.04]} c="#8B5A35" />
		<Label p={[0, 0.05, 0.045]} w={w} h={1.2} text={text} fg="#F4F1EA" bg="#2F4F3E" />
		<B p={[0, -0.68, 0.08]} s={[w, 0.04, 0.1]} c="#8B5A35" />
		<B p={[0.4, -0.64, 0.08]} s={[0.12, 0.04, 0.05]} c="#FBFBF8" />
	</G>
);
export const TeacherDesk: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0.4, 0]} s={[1.4, 0.8, 0.7]} c="#8B5A35" />
		<B p={[0, 0.81, 0]} s={[1.46, 0.04, 0.76]} c="#A0683E" />
		<Ball p={[0.45, 0.89, 0.1]} rad={0.05} c="#C0392B" />
		<B p={[0.45, 0.95, 0.1]} s={[0.008, 0.03, 0.008]} c="#5A3820" />
		<B p={[-0.3, 0.84, 0]} s={[0.3, 0.04, 0.22]} c="#2E3A55" />
	</G>
);
export const Projector: React.FC<P & {on?: number}> = ({p, on = 1}) => (
	<G p={p}>
		<Cyl p={[0, 0.3, 0]} rt={0.02} h={0.6} c="#8A8F96" />
		<B p={[0, 0, 0]} s={[0.36, 0.12, 0.3]} c="#ECEAE4" />
		<Cyl p={[0, 0, -0.16]} rt={0.04} h={0.04} c="#1C1C1F" r={[Math.PI / 2, 0, 0]} />
		{on > 0 ? <spotLight position={[0, 0, -0.2]} intensity={1.2 * on} angle={0.25} penumbra={0.4} distance={8} color="#EAF4FF" /> : null}
	</G>
);
export const Globe: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<Cyl p={[0, 0.03, 0]} rt={0.1} h={0.04} c="#5A3820" />
		<Cyl p={[0, 0.13, 0]} rt={0.012} h={0.2} c="#5A3820" />
		<group position={[0, 0.38, 0]} rotation={[0, frame * 0.02, 0.4]}>
			<Ball p={[0, 0, 0]} rad={0.16} c="#3A86C8" />
			{[0, 1, 2].map((i) => (
				<Ball key={i} p={[Math.sin(i * 2.1) * 0.12, (i - 1) * 0.07, Math.cos(i * 2.1) * 0.12]} rad={0.07} c="#5BA35B" sc={[1, 0.8, 0.5]} />
			))}
		</group>
		<mesh position={[0, 0.38, 0]} rotation={[0, 0, 0.4]} material={mc('#C9A44A', 0.3)}>
			<torusGeometry args={[0.19, 0.008, 4, 20, Math.PI]} />
		</mesh>
	</G>
);
export const WorldMapPoster: React.FC<P & {w?: number}> = ({p, r, w = 1.6}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.005]} s={[w, w * 0.55, 0.008]} c="#9FD3EF" shadow={false} />
		{[
			[-0.5, 0.1, 0.35, 0.3],
			[-0.3, -0.18, 0.18, 0.25],
			[0.05, 0.12, 0.3, 0.2],
			[0.1, -0.12, 0.22, 0.28],
			[0.45, 0.08, 0.45, 0.26],
			[0.55, -0.25, 0.2, 0.12],
		].map(([x, y, sx, sy], i) => (
			<B key={i} p={[x! * w * 0.6, y! * w * 0.55, 0.011]} s={[sx! * w * 0.5, sy! * w * 0.45, 0.002]} c="#8CC084" shadow={false} />
		))}
	</G>
);
export const AlphabetStrip: React.FC<P & {w?: number}> = ({p, r, w = 4}) => (
	<G p={p} r={r}>
		{Array.from({length: 8}, (_, i) => (
			<Label key={i} p={[-w / 2 + w / 16 + (i * w) / 8, 0, 0.005]} w={w / 8 - 0.04} h={0.3} text={['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff', 'Gg', 'Hh'][i]!} fg="#2A2A2E" bg={['#FFE066', '#FF8FAB', '#8CE99A', '#74C0FC'][i % 4]!} />
		))}
	</G>
);
export const CoatHooks: React.FC<P & {count?: number; seed?: string}> = ({p, r, count = 5, seed = 'ch'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.02]} s={[count * 0.3, 0.1, 0.03]} c="#8B5A35" />
		{Array.from({length: count}, (_, i) => (
			<group key={i} position={[(i - (count - 1) / 2) * 0.3, 0, 0.06]}>
				<B p={[0, 0, 0]} s={[0.02, 0.02, 0.08]} c="#C9CDD2" />
				{rnd(seed, i) > 0.4 ? <B p={[0, -0.3, 0.04]} s={[0.24, 0.55, 0.08]} c={['#E74C3C', '#3D5A80', '#F39C12', '#16A085'][Math.floor(rnd(seed, i + 5) * 4)]!} /> : null}
			</group>
		))}
	</G>
);
export const FireAlarm: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.03]} s={[0.12, 0.16, 0.06]} c="#C0392B" />
		<B p={[0, -0.02, 0.065]} s={[0.05, 0.05, 0.01]} c="#FBFBF8" shadow={false} />
	</G>
);
export const Blinds: React.FC<P & {w?: number; h?: number; open?: number}> = ({p, r, w = 1.4, h = 1.4, open = 0.5}) => (
	<G p={p} r={r}>
		{Array.from({length: Math.round(h / 0.08)}, (_, i) => (
			<B key={i} p={[0, h / 2 - i * 0.08, 0]} s={[w, 0.06, 0.01]} r={[open * 1.2, 0, 0]} c="#ECEAE4" shadow={false} />
		))}
	</G>
);
export const PetCage: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0.04, 0]} s={[0.6, 0.08, 0.4]} c="#2E86C1" />
		{Array.from({length: 9}, (_, i) => (
			<Cyl key={i} p={[-0.28 + i * 0.07, 0.22, 0.19]} rt={0.004} h={0.3} c="#C9CDD2" />
		))}
		<B p={[0, 0.38, 0]} s={[0.6, 0.02, 0.4]} c="#C9CDD2" />
		<group position={[0.1, 0.1, 0]} rotation={[0, frame * 0.4, 0]}>
			<mesh rotation={[Math.PI / 2, 0, 0]} material={mc('#F1C40F')}>
				<torusGeometry args={[0.09, 0.008, 4, 16]} />
			</mesh>
		</group>
		<Ball p={[-0.15, 0.13, 0]} rad={0.05} c="#C9A96E" sc={[1.3, 0.9, 1]} />
	</G>
);
export const Lockers: React.FC<P & {count?: number; c?: string}> = ({p, r, count = 6, c = '#3A6EA5'}) => (
	<G p={p} r={r}>
		{Array.from({length: count}, (_, i) => (
			<group key={i} position={[(i - (count - 1) / 2) * 0.42, 0, 0]}>
				<B p={[0, 0.95, 0]} s={[0.4, 1.9, 0.45]} c={c} />
				{[0, 1, 2].map((k) => (
					<B key={k} p={[0, 1.65 - k * 0.04, 0.23]} s={[0.24, 0.015, 0.01]} c={shade(c, 0.7)} shadow={false} />
				))}
				<B p={[0.14, 1.05, 0.235]} s={[0.03, 0.1, 0.02]} c="#C9CDD2" />
			</group>
		))}
	</G>
);
/** A whole classroom kit around the origin (front wall at z = -3, room 8 × 6). */
export const ClassroomKit: React.FC<{frame?: number; board?: string; mood?: Mood}> = ({frame = 0, board, mood = 'day'}) => (
	<group>
		{[0, 1, 2].map((row) =>
			[0, 1, 2, 3].map((col) => <SchoolDesk key={`${row}${col}`} p={[-2.4 + col * 1.6, 0, -0.6 + row * 1.3]} seed={`d${row}${col}`} bag={(row + col) % 3 !== 0} />),
		)}
		<Chalkboard p={[0, 1.8, -2.98]} text={board} />
		<TeacherDesk p={[-2.4, 0, -2.2]} r={[0, 0.2, 0]} />
		<Projector p={[0, 3.2, 0.5]} on={mood === 'day' ? 0.5 : 1} />
		<Globe p={[-2.4, 0.83, -2.0]} frame={frame} />
		<WorldMapPoster p={[3.98, 1.9, -1.2]} r={[0, -Math.PI / 2, 0]} />
		<AlphabetStrip p={[0, 2.75, -2.97]} w={4.2} />
		<WallClock p={[2.4, 2.5, -2.97]} frame={frame} />
		<Label p={[-2.4, 2.75, -2.97]} w={0.9} h={0.26} text="NO PHONES" fg="#FFFFFF" bg="#C0392B" />
		<CoatHooks p={[-3.98, 1.6, 1.0]} r={[0, Math.PI / 2, 0]} />
		<FireAlarm p={[-3.98, 1.4, -1.5]} r={[0, Math.PI / 2, 0]} />
		<Blinds p={[3.95, 1.9, 1.4]} r={[0, -Math.PI / 2, 0]} open={mood === 'day' ? 0.6 : 0.1} />
		<Bookshelf p={[3.7, 0, -2.6]} r={[0, -Math.PI / 2, 0]} w={0.8} h={1.4} seed="cbk" />
		<PetCage p={[3.6, 1.42, -2.6]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<PaperBin p={[-3.4, 0, -2.6]} />
		<Lockers p={[0, 0, 3.6]} r={[0, Math.PI, 0]} />
		<CeilingPanels p={[0, 3.6, 0]} cols={2} rows={2} gap={3} on={mood === 'day' ? 0.6 : 1} />
	</group>
);

/* ═════════════ 4.11 bus (standalone kit) ═════════════ */
export const BusSeat: React.FC<P & {seed?: string}> = ({p, r, seed = 'bs'}) => {
	const pat = ['#3D2A6E', '#7A2E4E', '#1F4E5F'][Math.floor(rnd(seed, 1) * 3)]!;
	return (
		<G p={p} r={r}>
			<B p={[0, 0.25, 0]} s={[0.9, 0.5, 0.4]} c="#2A2A2E" />
			<B p={[0, 0.52, 0.02]} s={[0.86, 0.1, 0.42]} c={pat} />
			<B p={[0, 0.85, -0.18]} s={[0.86, 0.66, 0.08]} c={pat} />
			{[0, 1, 2].map((i) => (
				<B key={i} p={[-0.25 + i * 0.25, 0.9, -0.135]} s={[0.12, 0.05, 0.005]} c="#F2C14E" shadow={false} />
			))}
			<Cyl p={[0.43, 1.25, -0.18]} rt={0.02} h={0.14} c="#C9CDD2" />
			{rnd(seed, 5) > 0.5 ? <Ball p={[0.2, 0.18, 0.1]} rad={0.02} c="#FF8FAB" sc={[1, 0.4, 1]} /> : null}
		</G>
	);
};
export const GrabPole: React.FC<P & {h?: number}> = ({p, h = 2.2}) => (
	<G p={p}>
		<Cyl p={[0, h / 2, 0]} rt={0.02} h={h} c="#F2C14E" m={mc('#F2C14E', 0.3)} />
	</G>
);
/** Hanging handles swinging with the bus (sway 0..1). */
export const HangingHandles: React.FC<P & {count?: number; frame?: number; sway?: number; len?: number}> = ({p, count = 6, frame = 0, sway = 1, len = 4}) => (
	<G p={p}>
		<Cyl p={[0, 0, 0]} rt={0.015} h={len} c="#C9CDD2" r={[Math.PI / 2, 0, 0]} />
		{Array.from({length: count}, (_, i) => (
			<group key={i} position={[0, 0, -len / 2 + (i + 0.5) * (len / count)]} rotation={[Math.sin(frame * 0.08 + i * 0.4) * 0.25 * sway, 0, 0]}>
				<B p={[0, -0.12, 0]} s={[0.02, 0.24, 0.02]} c="#2A2A2E" />
				<mesh position={[0, -0.3, 0]} material={mc('#ECEAE4')}>
					<torusGeometry args={[0.06, 0.012, 5, 14]} />
				</mesh>
			</group>
		))}
	</G>
);
export const StopButton: React.FC<P & {lit?: boolean}> = ({p, r, lit}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[0.08, 0.12, 0.05]} c="#ECEAE4" />
		<Cyl p={[0, 0, 0.03]} rt={0.025} h={0.02} c="#C0392B" r={[Math.PI / 2, 0, 0]} m={lit ? glow('#FF3B3B', 1.5) : mc('#C0392B')} />
		<Label p={[0, 0.045, 0.026]} w={0.07} h={0.02} text="STOP" fg="#C0392B" bg="#ECEAE4" />
	</G>
);
export const RouteScreen: React.FC<P & {text?: string; frame?: number}> = ({p, r, text = 'NEXT: MAIN ST'}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[1.0, 0.24, 0.05]} c="#111114" />
		<Label p={[0, 0, 0.027]} w={0.94} h={0.18} text={text} fg="#FFB000" bg="#111114" lit />
	</G>
);
export const AdPosterStrip: React.FC<P & {len?: number; seed?: string}> = ({p, r, len = 4, seed = 'ad'}) => {
	const ads = ['NAP MORE', 'BUY SOCKS', 'LEARN GOAT', 'CALL NOW', 'BIG SALE', 'FREE*'];
	const n = Math.round(len / 0.9);
	return (
		<G p={p} r={r}>
			{Array.from({length: n}, (_, i) => (
				<Label key={i} p={[-len / 2 + 0.45 + i * 0.9, 0, 0]} w={0.84} h={0.28} text={ads[Math.floor(rnd(seed, i) * ads.length)]!} fg="#FFFFFF" bg={['#C0392B', '#2D6CDF', '#16A085', '#8E44AD'][i % 4]!} />
			))}
		</G>
	);
};
export const DriverArea: React.FC<P & {frame?: number}> = ({p, r, frame = 0}) => (
	<G p={p} r={r}>
		<B p={[0, 0.3, 0]} s={[0.5, 0.6, 0.5]} c="#2A2A2E" />
		<B p={[0, 0.85, -0.22]} s={[0.5, 0.7, 0.1]} c="#2A2A2E" />
		<B p={[0, 0.85, 0.6]} s={[1.6, 0.4, 0.4]} r={[-0.3, 0, 0]} c="#3A3A40" />
		<group position={[0, 1.1, 0.42]} rotation={[-1.0, 0, Math.sin(frame * 0.02) * 0.2]}>
			<mesh material={mc('#1C1C1F')}>
				<torusGeometry args={[0.24, 0.025, 6, 22]} />
			</mesh>
			<B p={[0, 0, 0]} s={[0.46, 0.04, 0.03]} c="#1C1C1F" />
		</group>
		{[0, 1, 2].map((i) => (
			<B key={i} p={[-0.4 + i * 0.4, 1.06, 0.72]} s={[0.12, 0.06, 0.01]} r={[-0.3, 0, 0]} m={glow(['#3DFF6E', '#FFB000', '#6FB4FF'][i]!, 0.8)} shadow={false} />
		))}
		<group position={[0.7, 0, -0.2]}>
			<B p={[0, 0.55, 0]} s={[0.3, 1.1, 0.25]} c="#8A8F96" />
			<B p={[0, 1.15, 0.05]} s={[0.26, 0.22, 0.22]} r={[-0.3, 0, 0]} c="#2D6CDF" />
		</group>
	</G>
);
/** A whole bus interior kit (aisle along Z, front at -Z). `frame` scrolls the city past the windows. */
export const BusKit: React.FC<{frame?: number; route?: string; stop?: boolean}> = ({frame = 0, route, stop}) => (
	<group>
		<B p={[0, -0.02, 0]} s={[2.5, 0.04, 9]} c="#5D6B7E" />
		{[0, 1, 2, 3, 4].map((i) => (
			<group key={i}>
				<BusSeat p={[-0.75, 0, -2.6 + i * 1.1]} seed={`l${i}`} />
				{i !== 2 ? <BusSeat p={[0.75, 0, -2.6 + i * 1.1]} seed={`r${i}`} /> : null}
			</group>
		))}
		<Label p={[0.75, 0.3, -0.42]} w={0.5} h={0.5} text="♿" fg="#FFFFFF" bg="#2D6CDF" />
		{[-2.1, 0.0, 2.2].map((z) => (
			<GrabPole key={z} p={[0.3, 0, z]} />
		))}
		<HangingHandles p={[0.35, 2.2, 0]} frame={frame} len={6} count={10} />
		<StopButton p={[0.05, 1.2, -1.6]} r={[0, Math.PI / 2, 0]} lit={stop} />
		<Cyl p={[1.2, 2.0, 0]} rt={0.006} h={6} c="#F2C14E" r={[Math.PI / 2, 0, 0]} />
		<RouteScreen p={[0, 2.15, -3.9]} text={route} />
		<AdPosterStrip p={[-1.24, 2.0, 0]} r={[0, Math.PI / 2, 0]} len={6} />
		<AdPosterStrip p={[1.24, 2.0, 0]} r={[0, -Math.PI / 2, 0]} len={6} seed="ad2" />
		<DriverArea p={[-0.75, 0, -3.9]} frame={frame} />
		<B p={[1.2, 1.1, 2.8]} s={[0.04, 2.0, 1.1]} c="#2A2A2E" />
		<Label p={[1.17, 1.9, 2.8]} r={[0, -Math.PI / 2, 0]} w={0.6} h={0.14} text="EXIT" fg="#FFFFFF" bg="#1E9E4A" lit />
		<StripLights p={[0, 2.4, 0]} count={1} len={0.3} />
		<B p={[0, 2.37, 0]} s={[0.3, 0.04, 7]} m={glow('#F4F7FF', 1.0)} shadow={false} />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 1.4, 1.5, -((frame * 0.12) % 8) + 4]}>
				<CityOutside p={[0, 0, 0]} r={[0, s * -Math.PI / 2, 0]} w={8} h={1.2} seed={`bus${s}`} />
				<CityOutside p={[0, 0, -8]} r={[0, s * -Math.PI / 2, 0]} w={8} h={1.2} seed={`bus${s}`} />
			</group>
		))}
	</group>
);

/* ═════════════ 4.12 lift (standalone kit) ═════════════ */
export const FloorButtons: React.FC<P & {lit?: number[]; floors?: number}> = ({p, r, lit = [], floors = 10}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.01]} s={[0.24, 0.7, 0.02]} c="#C9CDD2" m={mc('#C9CDD2', 0.25)} />
		{Array.from({length: floors}, (_, i) => {
			const on = lit.includes(i + 1);
			return (
				<group key={i} position={[(i % 2 ? 0.05 : -0.05), -0.28 + Math.floor(i / 2) * 0.12, 0.025]}>
					<Cyl p={[0, 0, 0]} rt={0.022} h={0.01} c="#ECEAE4" r={[Math.PI / 2, 0, 0]} m={on ? glow('#FFB000', 1.6) : mc('#ECEAE4', 0.4)} />
				</group>
			);
		})}
	</G>
);
export const FloorDisplay: React.FC<P & {floor?: string; up?: boolean}> = ({p, r, floor = '7', up = true}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0]} s={[0.3, 0.16, 0.03]} c="#111114" />
		<Label p={[0, 0, 0.017]} w={0.26} h={0.12} text={`${up ? '▲' : '▼'} ${floor}`} fg="#FF4B3E" bg="#111114" lit />
	</G>
);
export const EmergencyPhone: React.FC<P> = ({p, r}) => (
	<G p={p} r={r}>
		<B p={[0, 0, 0.02]} s={[0.2, 0.26, 0.04]} c="#C0392B" />
		<B p={[0, 0.02, 0.045]} s={[0.05, 0.18, 0.02]} c="#1C1C1F" />
		{[0, 1, 2].map((i) => (
			<B key={i} p={[0, -0.12 + i * 0.012, 0.042]} s={[0.12, 0.004, 0.002]} c="#1C1C1F" shadow={false} />
		))}
	</G>
);
/** A whole lift car kit (1.6 wide, 1.4 deep, 2.4 tall; doors at +Z). `doors` 0 closed .. 1 open. */
export const LiftKit: React.FC<{frame?: number; doors?: number; floor?: string; lit?: number[]}> = ({frame = 0, doors = 0, floor = '7', lit = [7]}) => (
	<group>
		<B p={[0, -0.02, 0]} s={[1.6, 0.04, 1.4]} c="#3A3A40" />
		<B p={[0, 2.42, 0]} s={[1.6, 0.04, 1.4]} c="#C9CDD2" />
		<B p={[0, 2.38, 0]} s={[1.2, 0.03, 1.0]} m={glow('#F4F7FF', 1.1)} shadow={false} />
		<B p={[0, 1.2, -0.72]} s={[1.6, 2.4, 0.04]} c="#C9CDD2" m={mc('#C9CDD2', 0.25)} />
		<Mirror p={[0, 1.4, -0.7]} w={1.3} h={1.5} />
		{[-1, 1].map((s) => (
			<group key={s}>
				<B p={[s * 0.82, 1.2, 0]} s={[0.04, 2.4, 1.4]} c="#C9CDD2" m={mc('#C9CDD2', 0.3)} />
				<Cyl p={[s * 0.76, 0.95, 0]} rt={0.02} h={1.1} c="#D4AF37" r={[Math.PI / 2, 0, 0]} m={mc('#D4AF37', 0.25)} />
			</group>
		))}
		<FloorButtons p={[0.78, 1.25, 0.45]} r={[0, -Math.PI / 2, 0]} lit={lit} />
		<FloorDisplay p={[0, 2.25, 0.68]} r={[0, Math.PI, 0]} floor={floor} />
		<EmergencyPhone p={[0.78, 0.95, 0.15]} r={[0, -Math.PI / 2, 0]} />
		<group position={[-0.78, 1.95, 0.2]} rotation={[0, Math.PI / 2, 0]}>
			{Array.from({length: 6}, (_, i) => (
				<Cyl key={i} p={[-0.06 + (i % 3) * 0.06, Math.floor(i / 3) * 0.06, 0]} rt={0.012} h={0.01} c="#1C1C1F" r={[Math.PI / 2, 0, 0]} />
			))}
		</group>
		<Label p={[-0.79, 1.65, -0.3]} r={[0, Math.PI / 2, 0]} w={0.3} h={0.2} text="INSPECTED" fg="#111" bg="#FBFBF8" />
		<Label p={[-0.79, 1.4, -0.3]} r={[0, Math.PI / 2, 0]} w={0.4} h={0.1} text="MAX 8 PERSONS" fg="#111" bg="#ECEAE4" />
		<Poster p={[-0.79, 1.35, 0.35]} r={[0, Math.PI / 2, 0]} w={0.4} h={0.55} seed="lift" text="NAP MORE" />
		{/* sliding doors with the dark shaft in the gap */}
		<B p={[0, 1.1, 0.78]} s={[1.0, 2.2, 0.02]} c="#121214" shadow={false} />
		{[-1, 1].map((s) => (
			<B key={s} p={[s * (0.25 + doors * 0.45), 1.1, 0.72]} s={[0.5, 2.2, 0.04]} c="#B8BDC2" m={mc('#B8BDC2', 0.25)} />
		))}
		{frame < 0 ? null : null}
	</group>
);

/** The dressing for a Rooms3D set kind (used by RoomSet's `dressed`). */
export const RoomDressing: React.FC<{kind: 'bedroom' | 'kitchen' | 'living' | 'office' | 'shop' | 'street'; frame?: number; mood?: Mood}> = ({kind, frame = 0, mood}) => {
	switch (kind) {
		case 'bedroom':
			return <BedroomDressing frame={frame} mood={mood} />;
		case 'kitchen':
			return <KitchenDressing frame={frame} mood={mood} />;
		case 'living':
			return <LivingDressing frame={frame} mood={mood} />;
		case 'office':
			return <OfficeDressing frame={frame} mood={mood} />;
		case 'shop':
			return <ShopDressing frame={frame} mood={mood} />;
		default:
			return null;
	}
};
/** Re-exports so scenes can build their own rooms from one import. */
export {Rug, Plant};
