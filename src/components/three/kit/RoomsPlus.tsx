/**
 * More engine sets (owner's review, Dec 2026): a bank hall, a laundromat and a museum, dressed with shelves,
 * labelled bottles, plants, signs and clutter; a giant water tower for "it got huge" beats; and a gradient sky dome
 * with a dusk setting. Same building blocks and open-front rooms as Rooms3D (hero near the middle, camera in front,
 * +Z). Generic props only (no brands).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {Vec3} from './materials';
import {Sign} from './Buildings3D';
import {B, RoomShell, RoomLight, Plant, Frame, WallClock, Door, mc, shade, tm, tileTex, speckTex, woodTex, type Mood} from './Rooms3D';

const W = 6;
const D = 5;

const Cyl: React.FC<{p: Vec3; rt: number; rb?: number; h: number; c?: string; m?: THREE.Material; seg?: number; r?: Vec3}> = ({p, rt, rb, h, c = '#CCCCCC', m, seg = 10, r}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow material={m ?? mc(c)}>
		<cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
	</mesh>
);
const glass = new THREE.MeshStandardMaterial({color: '#DDEFFA', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false});

/** Velvet rope line between brass posts (bank queues, museum exhibits). */
export const RopeLine: React.FC<{from: Vec3; to: Vec3; posts?: number; rope?: string}> = ({from, to, posts = 3, rope = '#A3182C'}) => {
	const pts = Array.from({length: posts}, (_, i) => {
		const k = i / Math.max(1, posts - 1);
		return [from[0] + (to[0] - from[0]) * k, from[1], from[2] + (to[2] - from[2]) * k] as Vec3;
	});
	return (
		<group>
			{pts.map((q, i) => (
				<group key={i} position={q}>
					<Cyl p={[0, 0.02, 0]} rt={0.16} h={0.04} c="#C9A23A" />
					<Cyl p={[0, 0.48, 0]} rt={0.035} h={0.92} c="#D4AF37" seg={8} />
					<Cyl p={[0, 0.96, 0]} rt={0.06} h={0.06} c="#D4AF37" seg={8} />
				</group>
			))}
			{pts.slice(1).map((q, i) => {
				const a = pts[i]!;
				const yaw = Math.atan2(q[0] - a[0], q[2] - a[2]);
				return (
					<group key={i} position={[(a[0] + q[0]) / 2, 0.84, (a[2] + q[2]) / 2]} rotation={[0, yaw, 0]}>
						<Cyl p={[0, 0, 0]} rt={0.025} h={Math.hypot(q[0] - a[0], q[2] - a[2])} c={rope} seg={6} r={[Math.PI / 2, 0, 0]} />
					</group>
				);
			})}
		</group>
	);
};

/** A shelf of labelled bottles and boxes (laundry soap, cleaning things); local front = +Z. */
export const LabelShelf: React.FC<{p: Vec3; r?: Vec3; len?: number; labels?: string[]; seed?: string}> = ({p, r, len = 1.8, labels = ['SOAP', 'FRESH', 'BLEACH', 'SOFT'], seed = 'ls'}) => {
	const COLS = ['#2E86C1', '#F39C12', '#E74C3C', '#27AE60', '#8E44AD', '#F4F1EA'];
	return (
		<group position={p} rotation={r}>
			<B p={[0, 0.9, -0.16]} s={[len, 1.8, 0.04]} c="#C9B08A" />
			{[0, 1, 2].map((row) => {
				const y = 0.35 + row * 0.55;
				const items: React.ReactNode[] = [];
				let x = -len / 2 + 0.12;
				let k = 0;
				while (x < len / 2 - 0.18) {
					const bottle = random(`${seed}${row}${k}b`) > 0.45;
					const w = bottle ? 0.14 : 0.2;
					const h = bottle ? 0.3 : 0.24;
					const c = COLS[Math.floor(random(`${seed}${row}${k}c`) * COLS.length)]!;
					items.push(
						<group key={k} position={[x + w / 2, y + 0.02, 0]}>
							{bottle ? <Cyl p={[0, h / 2, 0]} rt={w / 2} h={h} c={c} seg={8} /> : <B p={[0, h / 2, 0]} s={[w, h, 0.14]} c={c} />}
							{bottle ? <Cyl p={[0, h + 0.04, 0]} rt={0.025} h={0.08} c="#F4F1EA" seg={6} /> : null}
							{k % 2 === 0 ? <Sign p={[0, h * 0.5, bottle ? w / 2 + 0.005 : 0.075]} w={w * 0.9} h={0.08} text={labels[(row + k) % labels.length]!} opts={{fg: '#111111', bg: '#FFFFFF', face: 'sans', weight: 900}} /> : null}
						</group>,
					);
					x += w + 0.04;
					k++;
				}
				return (
					<group key={row}>
						<B p={[0, y, 0]} s={[len, 0.04, 0.34]} c="#B89A72" />
						{items}
					</group>
				);
			})}
		</group>
	);
};

/** Bank hall: marble floor, teller counter behind glass, a round vault door, queue ropes, plants and a clock. */
export const BankHall: React.FC<{mood?: Mood; frame?: number; vaultOpen?: number}> = ({mood = 'day', frame = 0, vaultOpen = 0}) => (
	<group>
		<RoomShell w={W + 1} d={D} h={4.6} floor={tm('bankfloor', tileTex('#ECE8E0', '#D8D2C6', '#BDB6A8', 7, 5))} wall={tm('bankwall', speckTex('#EFE3C8', 0.04))} lower={tm('banklow', woodTex('#6B3F24', 2, 1))} trim="#E8DCC0" />
		{/* teller counter + glass + windows */}
		<B p={[0.6, 0.55, -1.7]} s={[4.6, 1.1, 0.7]} m={tm('bankcounter', woodTex('#7A4A2A', 2, 1))} />
		<B p={[0.6, 1.12, -1.7]} s={[4.7, 0.05, 0.8]} c="#E9E4D8" />
		<mesh position={[0.6, 1.75, -1.45]} material={glass}>
			<planeGeometry args={[4.6, 1.2]} />
		</mesh>
		{[-1.0, 0.6, 2.2].map((x, i) => (
			<group key={x}>
				<B p={[x - 0.78, 1.75, -1.45]} s={[0.06, 1.2, 0.06]} c="#C9A23A" />
				<Sign p={[x, 2.5, -1.44]} w={0.9} h={0.22} text={`TELLER ${i + 1}`} lit={mood !== 'day'} opts={{fg: '#FFFFFF', bg: '#1F3B5A', face: 'sans', weight: 900}} />
				<B p={[x + 0.3, 1.17, -1.6]} s={[0.25, 0.05, 0.18]} c="#2B2B2B" />
			</group>
		))}
		<Sign p={[0.6, 3.6, -2.48]} w={2.6} h={0.5} text="SAVINGS & LOANS" opts={{fg: '#D4AF37', bg: '#1F3B5A', face: 'serif', weight: 900}} />
		{/* vault door on the left wall */}
		<group position={[-3.42, 1.4, -0.9]} rotation={[0, Math.PI / 2 - vaultOpen * 1.3, 0]}>
			<Cyl p={[0, 0, 0.12]} rt={1.15} h={0.24} c="#9AA1AA" seg={24} r={[Math.PI / 2, 0, 0]} />
			<Cyl p={[0, 0, 0.26]} rt={0.95} h={0.06} c="#B8BEC6" seg={24} r={[Math.PI / 2, 0, 0]} />
			<Cyl p={[0, 0, 0.32]} rt={0.18} h={0.08} c="#6F767F" seg={12} r={[Math.PI / 2, 0, 0]} />
			{[0, 1, 2].map((k) => (
				<B key={k} p={[0, 0, 0.36]} s={[0.9, 0.06, 0.06]} c="#D4AF37" r={[0, 0, (k * Math.PI) / 3 + frame * 0.002]} />
			))}
		</group>
		{/* queue ropes, a pen desk, plants, clock */}
		<RopeLine from={[-1.6, 0, -0.4]} to={[-1.6, 0, 1.6]} posts={3} />
		<RopeLine from={[-0.6, 0, -0.4]} to={[-0.6, 0, 1.6]} posts={3} />
		<group position={[2.7, 0, 0.8]}>
			<B p={[0, 0.5, 0]} s={[0.9, 1.0, 0.6]} m={tm('bankcounter', woodTex('#7A4A2A', 2, 1))} />
			<B p={[0, 1.02, 0]} s={[0.95, 0.04, 0.65]} c="#E9E4D8" />
			{[0, 1, 2, 3].map((k) => <B key={k} p={[-0.25 + k * 0.15, 1.06, 0.05]} s={[0.12, 0.01, 0.16]} c="#FAFAF5" shadow={false} />)}
		</group>
		<Plant p={[3.1, 0, -2.0]} s={1.2} />
		<Plant p={[-3.0, 0, 1.9]} s={1.1} />
		<WallClock p={[3.49, 2.6, -0.6]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<RoomLight mood={mood} />
	</group>
);

/** One front-loading washer (or dryer when `dryer`): white body, porthole with clothes tumbling inside. */
const Washer: React.FC<{p: Vec3; r?: Vec3; frame: number; seed: number; dryer?: boolean}> = ({p, r, frame, seed, dryer}) => {
	const spin = frame * (0.18 + (seed % 3) * 0.05);
	const load = ['#E74C3C', '#2E86C1', '#F1C40F', '#27AE60'];
	return (
		<group position={p} rotation={r}>
			<B p={[0, 0.5, 0]} s={[0.78, 1.0, 0.72]} c={dryer ? '#E8E6E0' : '#F4F4F2'} />
			<B p={[0, 0.96, 0.33]} s={[0.78, 0.08, 0.08]} c="#C9CDD2" />
			<Cyl p={[0, 0.5, 0.37]} rt={0.27} h={0.04} c="#8C939B" seg={18} r={[Math.PI / 2, 0, 0]} />
			<Cyl p={[0, 0.5, 0.385]} rt={0.22} h={0.02} c="#1C2A36" seg={18} r={[Math.PI / 2, 0, 0]} />
			{load.map((c, i) => {
				const a = spin + (i * Math.PI) / 2;
				return <B key={i} p={[Math.cos(a) * 0.1, 0.5 + Math.sin(a) * 0.1, 0.39]} s={[0.12, 0.08, 0.01]} c={c} shadow={false} r={[0, 0, a]} />;
			})}
			<B p={[0.22, 0.88, 0.37]} s={[0.12, 0.05, 0.02]} c="#3DDC84" />
		</group>
	);
};

/** Laundromat: a row of washers, stacked dryers, a folding table with laundry, chairs, a soap shelf, a change machine, notices. */
export const Laundromat: React.FC<{mood?: Mood; frame?: number}> = ({mood = 'day', frame = 0}) => (
	<group>
		<RoomShell w={W + 1} d={D} h={3.6} floor={tm('laufloor', tileTex('#F2F0EA', '#3E8E9B', '#C4BFB2', 8, 6))} wall={tm('lauwall', speckTex('#BFE3E0', 0.05))} trim="#F4F4F2" />
		{Array.from({length: 6}, (_, i) => <Washer key={i} p={[-2.6 + i * 0.85, 0, -2.08]} frame={frame} seed={i} />)}
		{[0, 1, 2].flatMap((i) => [0, 1].map((k) => <Washer key={`d${i}${k}`} p={[3.08, k * 1.02, -1.4 + i * 0.85]} r={[0, -Math.PI / 2, 0]} frame={frame} seed={i + k * 3} dryer />))}
		{/* folding table + folded clothes */}
		<group position={[-0.8, 0, 0.3]}>
			<B p={[0, 0.85, 0]} s={[1.8, 0.06, 0.8]} c="#ECEAE4" />
			{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.82, 0.42, sz * 0.34]} s={[0.05, 0.84, 0.05]} c="#8C939B" />))}
			{[0, 1, 2].map((k) => (
				<group key={k} position={[-0.55 + k * 0.5, 0.88, 0]}>
					{[0, 1, 2].map((j) => <B key={j} p={[0, 0.04 + j * 0.07, 0]} s={[0.36, 0.06, 0.3]} c={['#E74C3C', '#F4F1EA', '#2E86C1', '#F1C40F'][(k + j) % 4]} shadow={false} />)}
				</group>
			))}
			<Cyl p={[0.75, 1.0, 0.25]} rt={0.18} rb={0.14} h={0.3} c="#F39C12" seg={8} />
		</group>
		{/* chairs */}
		{[0, 1, 2].map((k) => (
			<group key={k} position={[-3.0, 0, -0.6 + k * 0.6]} rotation={[0, Math.PI / 2, 0]}>
				<B p={[0, 0.45, 0]} s={[0.45, 0.05, 0.45]} c="#E67E22" />
				<B p={[0, 0.72, -0.2]} s={[0.45, 0.5, 0.05]} c="#E67E22" />
				{[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} p={[sx * 0.19, 0.22, sz * 0.19]} s={[0.03, 0.44, 0.03]} c="#5A5F66" />))}
			</group>
		))}
		<LabelShelf p={[1.9, 1.1, -2.3]} len={1.2} seed="lau" />
		{/* change machine */}
		<group position={[-3.3, 0, 1.6]} rotation={[0, Math.PI / 2, 0]}>
			<B p={[0, 0.9, 0]} s={[0.6, 1.8, 0.5]} c="#3A4A5A" />
			<Sign p={[0, 1.55, 0.26]} w={0.5} h={0.16} text="CHANGE" lit opts={{fg: '#FFD400', bg: '#111111', face: 'sans', weight: 900}} />
			<B p={[0, 1.1, 0.26]} s={[0.3, 0.2, 0.02]} c="#1C1C1F" />
		</group>
		{/* notice board with papers (clutter) */}
		<group position={[0.3, 2.3, -2.48]}>
			<B p={[0, 0, 0]} s={[1.3, 0.8, 0.04]} c="#B8875A" />
			{Array.from({length: 7}, (_, k) => <B key={k} p={[-0.48 + (k % 4) * 0.32, 0.2 - Math.floor(k / 4) * 0.36, 0.03]} s={[0.24, 0.3, 0.01]} c={['#FAFAF5', '#FFF4A8', '#CDEBFF', '#FFD6E0'][k % 4]} r={[0, 0, (random(`nb${k}`) - 0.5) * 0.3]} shadow={false} />)}
		</group>
		<Sign p={[-0.6, 3.15, -2.48]} w={2.4} h={0.4} text="LAUNDROMAT" lit opts={{fg: '#FFFFFF', bg: '#2E86C1', face: 'sans', weight: 900}} />
		<Plant p={[3.0, 0, 1.9]} />
		<WallClock p={[-3.49, 2.5, 0.2]} r={[0, Math.PI / 2, 0]} frame={frame} />
		<RoomLight mood={mood} />
	</group>
);

/** A plinth with an exhibit on it: 'vase', 'coin' (a giant gold coin), 'bar' (gold bar) or 'bust'. */
const Plinth: React.FC<{p: Vec3; item: 'vase' | 'coin' | 'bar' | 'bust'; label: string}> = ({p, item, label}) => (
	<group position={p}>
		<B p={[0, 0.55, 0]} s={[0.7, 1.1, 0.7]} c="#F4F2EC" />
		<B p={[0, 1.12, 0]} s={[0.78, 0.04, 0.78]} c="#E2DED4" />
		{item === 'vase' ? <Cyl p={[0, 1.42, 0]} rt={0.12} rb={0.2} h={0.56} c="#2E6DA4" seg={10} /> : null}
		{item === 'coin' ? <Cyl p={[0, 1.5, 0]} rt={0.32} h={0.08} c="#F5C518" seg={20} r={[Math.PI / 2, 0, 0]} /> : null}
		{item === 'bar' ? <B p={[0, 1.22, 0]} s={[0.4, 0.14, 0.2]} c="#F5C518" /> : null}
		{item === 'bust' ? (
			<group>
				<Cyl p={[0, 1.3, 0]} rt={0.16} rb={0.24} h={0.32} c="#E8E4DA" seg={8} />
				<mesh position={[0, 1.62, 0]} castShadow material={mc('#E8E4DA')}>
					<sphereGeometry args={[0.15, 10, 8]} />
				</mesh>
			</group>
		) : null}
		<Sign p={[0, 0.85, 0.355]} w={0.5} h={0.12} text={label} opts={{fg: '#111111', bg: '#FFFFFF', face: 'sans', weight: 800}} />
	</group>
);

/** Museum gallery: tall white walls, framed paintings, exhibits on plinths behind ropes, a bench and spotlights. */
export const Museum: React.FC<{mood?: Mood; frame?: number}> = ({mood = 'day', frame = 0}) => (
	<group>
		<RoomShell w={W + 2} d={D + 1} h={5} floor={tm('musfloor', woodTex('#B58A5E', 4, 3))} wall={tm('muswall', speckTex('#F5F3EE', 0.03))} trim="#E9E5DC" />
		{[-2.6, 0, 2.6].map((x, i) => (
			<group key={x}>
				<Frame p={[x, 2.4, -2.99]} w={1.5} h={1.1} art={['#C0533A', '#3E7CB1', '#5B8C5A'][i]} seed={`m${i}`} />
				<pointLight position={[x, 4.2, -2.2]} intensity={2.2} distance={4} decay={1.4} color="#FFF2D6" />
			</group>
		))}
		<Frame p={[-3.99, 2.4, -0.6]} r={[0, Math.PI / 2, 0]} w={1.2} h={1.5} art="#E9C46A" seed="m4" />
		<Frame p={[3.99, 2.4, -0.6]} r={[0, -Math.PI / 2, 0]} w={1.2} h={0.9} art="#8E5BA8" seed="m5" />
		<Plinth p={[-2.2, 0, -1.4]} item="vase" label="ANCIENT VASE" />
		<Plinth p={[2.2, 0, -1.4]} item="coin" label="FIRST DOLLAR" />
		<Plinth p={[2.6, 0, 1.0]} item="bust" label="A GUY" />
		<RopeLine from={[-3.0, 0, -0.6]} to={[-1.4, 0, -0.6]} posts={2} />
		<RopeLine from={[1.4, 0, -0.6]} to={[3.0, 0, -0.6]} posts={2} />
		<group position={[-0.6, 0, 1.3]}>
			<B p={[0, 0.45, 0]} s={[1.8, 0.08, 0.5]} m={tm('musbench', woodTex('#6B3F24', 1, 1))} />
			{[-1, 1].map((s) => <B key={s} p={[s * 0.75, 0.21, 0]} s={[0.08, 0.42, 0.45]} c="#3A3A3A" />)}
		</group>
		<Sign p={[0, 4.2, -2.98]} w={2.8} h={0.45} text="HALL OF MONEY" opts={{fg: '#111111', bg: '#F5F3EE', face: 'serif', weight: 900}} />
		<Door p={[-3.99, 0, 1.6]} r={[0, Math.PI / 2, 0]} c="#3A2A1C" />
		<Plant p={[3.4, 0, 2.3]} s={1.2} />
		<WallClock p={[3.99, 3.6, 1.4]} r={[0, -Math.PI / 2, 0]} frame={frame} />
		<RoomLight mood={mood} />
	</group>
);

/** A giant town water tower (about 22 m): four legs, cross braces, a tank with a cone roof, a ladder. `fill` 0..1 shows money spilling over the top. */
export const WaterTower: React.FC<{p: Vec3; label?: string; fill?: number; frame?: number}> = ({p, label = 'TOWN', fill = 0, frame = 0}) => {
	const legH = 14;
	const R = 4.2;
	return (
		<group position={p}>
			{[0, 1, 2, 3].map((k) => {
				const a = (k * Math.PI) / 2 + Math.PI / 4;
				return <Cyl key={k} p={[Math.sin(a) * 3.2, legH / 2, Math.cos(a) * 3.2]} rt={0.22} h={legH} c="#8C939B" seg={8} />;
			})}
			{[4, 9].map((y) =>
				[0, 1, 2, 3].map((k) => {
					const a = (k * Math.PI) / 2;
					return <B key={`${y}${k}`} p={[Math.sin(a) * 2.26, y, Math.cos(a) * 2.26]} s={[4.6, 0.18, 0.18]} c="#7A8088" r={[0, a + Math.PI / 2, 0]} />;
				}),
			)}
			<Cyl p={[0, legH + 3, 0]} rt={R} h={6} c="#D9DDE2" seg={24} />
			<Cyl p={[0, legH + 6.9, 0]} rt={0.2} rb={R + 0.2} h={1.8} c="#B8BEC6" seg={24} />
			<Cyl p={[0, legH - 0.1, 0]} rt={R} rb={R * 0.6} h={0.8} c="#B8BEC6" seg={24} />
			<Sign p={[0, legH + 3, R + 0.02]} w={5} h={1.6} text={label} opts={{fg: '#1F3B5A', bg: '#D9DDE2', face: 'sans', weight: 900}} />
			{Array.from({length: 18}, (_, k) => <B key={k} p={[R + 0.35, 1 + k * 0.9, 0]} s={[0.05, 0.05, 0.6]} c="#5A5F66" />)}
			{fill > 0
				? Array.from({length: 40}, (_, k) => {
						const t = ((frame * 0.6 + k * 7) % 60) / 60;
						const a = random(`wt${k}`) * Math.PI * 2;
						const out = R * 0.9 + t * 2.5;
						return <B key={`m${k}`} p={[Math.sin(a) * out, legH + 6 + 1.2 * fill - t * t * 10, Math.cos(a) * out]} s={[0.7, 0.02, 0.32]} c={k % 3 ? '#5DBB63' : '#7BCB7F'} r={[t * 4, a, t * 3]} shadow={false} />;
					})
				: null}
		</group>
	);
};

/** Gradient sky dome with drifting-free colours per time of day (dusk = deep blue over orange-pink). */
export const SKY_COLORS = {
	day: {top: '#1E78E0', hor: '#BFE4FA'}, // a clear midday blue (owner's review: day looked like dusk)
	golden: {top: '#5C78B8', hor: '#FFC07E'},
	dusk: {top: '#2C3A7A', hor: '#FF8F6B'},
	night: {top: '#05081A', hor: '#1E2A4A'},
} as const;
export const GradientSky: React.FC<{time: keyof typeof SKY_COLORS; radius?: number}> = ({time, radius = 1500}) => {
	const mat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}},
				vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
				fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vp; void main(){ float k = pow(clamp(vp.y,0.0,1.0),0.5); gl_FragColor = vec4(mix(hor, top, k),1.0); }',
			}),
		[],
	);
	mat.uniforms.top!.value.set(SKY_COLORS[time].top);
	mat.uniforms.hor!.value.set(SKY_COLORS[time].hor);
	return (
		<mesh material={mat} renderOrder={-1}>
			<sphereGeometry args={[radius, 24, 12]} />
		</mesh>
	);
};

/** Shop signs for the 2010 series (the street's store row). */
export const SIGNS_2010 = ['VIDEO RENTAL', 'MP3 PLAYERS', 'INTERNET CAFE', 'PAGERS', 'DVD SALE', 'CELL PHONES'];
export const shadeOf = shade;
