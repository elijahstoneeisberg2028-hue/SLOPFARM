/**
 * LOOK OVERHAUL step 9, part 2: the thirty whole-city animations (docs/LOOK_OVERHAUL.md section 7), each built on the
 * shared tools in CityFX3D.tsx. `CITY_ANIMS[k]` gives one animation: its length, its light (sky colour, sun, night),
 * its camera as a function of progress, the city `fx` rules, and any extra layers (helicopters, tornado, giant
 * Chewbert, fireworks...). `<CityAnim id=... frame=... start=... />` draws the city plus layers for one of them;
 * `cityAnimCam(id, frame, start)` and `cityAnimLight(...)` give its camera and light. Times are frames from `start`.
 *
 * Nothing pops for a single frame: every change is a wave, a ramp or a smooth oscillation; the power surge's
 * "wild flicker" is a fast smooth flutter, not on/off frames; bursts add soft coloured light, never white flashes.
 */
import React from 'react';
import * as THREE from 'three';
import {B, mc} from './Rooms3D';
import {Sign} from './Buildings3D';
import {Chewbert} from './Vending3D';
import {Helicopter, Van} from './Streets3D';
import {Character, HERO} from './Characters3D';
import {reaction} from './Moves3D';
import type {Cam} from './CameraFX';
import {clamp01, type Vec3} from './materials';
import {
	CoinFlood,
	FPS,
	Fireworks,
	FxCity,
	LiveInstances,
	MoneyRain,
	PITCH,
	Weather,
	cityLayout,
	dist2,
	rnd,
	smooth,
	wave,
	window01,
	type BuildingInfo,
	type CityFx,
	type CityLayout,
} from './CityFX3D';

const L: CityLayout = cityLayout(7, 'fx');
const SPHERE = new THREE.SphereGeometry(0.5, 10, 8);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const cornerMat = new THREE.MeshBasicMaterial({toneMapped: false});
const H = L.hero;
const DMAX = Math.max(...L.buildings.map((b) => b.dHero)) + 10;
const TALLEST = L.buildings.reduce((a, b) => (b.h > a.h ? b : a));
const TALL_NEAR_CENTER = L.buildings.filter((b) => b.h > 60).sort((a, b) => a.dCenter - b.dCenter)[0] ?? TALLEST;

/* ═════════════════ cameras ═════════════════ */
const cam = (p: Vec3, t: Vec3, fov = 45): Cam => ({p, t, fov});
const lerp3 = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;
const push = (a: Cam, b: Cam) => (u: number) => {
	const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
	return {p: lerp3(a.p, b.p, e), t: lerp3(a.t, b.t, e), fov: a.fov + (b.fov - a.fov) * e};
};
const AERIAL = push(cam([0, 130, 250], [0, 10, -10], 45), cam([0, 115, 215], [0, 10, -10], 45));
const OVER_HOUSE = push(cam([18, 34, H[2] + 60], [0, 18, -20], 50), cam([12, 30, H[2] + 50], [0, 18, -20], 50));
const STREET = push(cam([6, 2.2, H[2] + 12], [0, 4, H[2] - 40], 55), cam([4, 2.0, H[2] + 8], [0, 4, H[2] - 40], 55));
const SKYLINE = push(cam([0, 20, 220], [0, 60, -40], 50), cam([0, 22, 200], [0, 62, -40], 50));

/* ═════════════════ light ═════════════════ */
export type CityLight = {sky: string; night: boolean; sun?: {color?: string; position?: Vec3; intensity?: number}; hemi?: [string, string, number]};
const DAY: CityLight = {sky: '#BFDDF2', night: false};
const NIGHT: CityLight = {sky: '#141A36', night: true, sun: {color: '#8AA0D8', position: [-6, 9, 4], intensity: 0.35}, hemi: ['#3A4A7A', '#1A1A2A', 0.45]};
const mixHex = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t)).getHexString();

/* ═════════════════ the thirty ═════════════════ */
export type CityAnimSpec = {
	id: number;
	title: string;
	len: number;
	light: (f: number) => CityLight;
	cam: (u: number) => Cam;
	fx: CityFx;
	layers?: (frame: number, f: number) => React.ReactNode;
	ground?: string;
	water?: (f: number) => number;
	house?: (frame: number) => {rise?: number; lit?: number};
	stageFloor?: number;
};
/** f = frames since the animation's start. Every rule below is written in f (the city calls them with absolute frames, so each spec closes over `S`, set per draw). */
let S = 0;
const at = (frame: number) => frame - S;

const blackout: CityAnimSpec = {
	id: 1,
	title: 'BLACKOUT',
	len: 120,
	light: () => NIGHT,
	cam: OVER_HOUSE,
	fx: {
		key: 'blackout',
		windows: (b, fr) => (b.seed > 0.2 ? 1 : 0.3) * (1 - wave(DMAX - b.dHero, at(fr), 15, 110, 6)),
		lamps: (p, fr) => 1 - wave(DMAX - dist2(p, H), at(fr), 15, 110, 6),
		signs: (b, fr) => 1 - wave(DMAX - b.dHero, at(fr), 15, 110, 6),
	},
	house: (fr) => ({lit: blackoutHouse(fr)}),
};
// the hero's window goes last: the house light fades just after the wave arrives
const blackoutHouse = (fr: number) => 1 - smooth((at(fr) - 15 - (DMAX / 110) * FPS - 8) / 8);

const lightsOn: CityAnimSpec = {
	id: 2,
	title: 'LIGHTS ON',
	len: 120,
	light: () => NIGHT,
	cam: OVER_HOUSE,
	fx: {
		key: 'lightson',
		windows: (b, fr) => (b.seed > 0.2 ? 1 : 0.3) * wave(DMAX - b.dHero, at(fr), 15, 110, 6),
		lamps: (p, fr) => wave(DMAX - dist2(p, H), at(fr), 15, 110, 6),
		signs: (b, fr) => wave(DMAX - b.dHero, at(fr), 15, 110, 6),
	},
};
const surge = (fr: number) => window01(at(fr), 15, 70, 10, 12);
const powerSurge: CityAnimSpec = {
	id: 3,
	title: 'POWER SURGE',
	len: 120,
	light: () => NIGHT,
	cam: SKYLINE,
	fx: {
		key: 'surge',
		// a fast smooth flutter that grows, then everything goes out together
		signs: (b, fr) => {
			const f = at(fr);
			const out = smooth((f - 70) / 10);
			const fl = 0.5 + 0.5 * Math.sin(f * 0.6 + b.seed * 40);
			return (1 - out) * (1 - surge(fr) + surge(fr) * (0.2 + 1.3 * fl));
		},
		windows: (b, fr) => {
			const f = at(fr);
			return (b.seed > 0.2 ? 1 : 0.3) * (1 - smooth((f - 70 - b.seed * 10) / 10)) * (1 - 0.4 * surge(fr) * (0.5 + 0.5 * Math.sin(f * 0.7 + b.seed * 30)));
		},
		lamps: (p, fr) => 1 - smooth((at(fr) - 72) / 10),
	},
};
const SKY_THING: Vec3 = [0, 40, -60];
const lookUp: CityAnimSpec = {
	id: 4,
	title: 'EVERYONE LOOKS UP',
	len: 120,
	light: () => DAY,
	cam: STREET,
	fx: {
		key: 'lookup',
		crowdTime: (f) => 1 - smooth((f - S - 15) / 10),
		crowd: (p, pos, fr) => ({lookUp: smooth((at(fr) - 15 - rnd('lu', p.i) * 10) / 8)}),
	},
	layers: (frame, f) => (
		<group position={SKY_THING} rotation={[Math.PI / 2, 0, frame * 0.03]} scale={smooth((f - 5) / 20)}>
			<mesh material={mc('#E8B830', 0.3, '#5A3A00', 0.4)}>
				<cylinderGeometry args={[14, 14, 2, 40]} />
			</mesh>
		</group>
	),
};
const turnToHero: CityAnimSpec = {
	id: 5,
	title: 'EVERYONE TURNS',
	len: 120,
	light: () => DAY,
	cam: push(cam([10, 3, H[2] + 16], [0, 1.5, H[2] + 6], 50), cam([8, 2.6, H[2] + 13], [0, 1.5, H[2] + 6], 48)),
	fx: {
		key: 'turn',
		crowdTime: (f) => 1 - smooth((f - S - 10) / 10),
		crowd: (p, pos, fr) => ({turnTo: {to: [H[0] + 2.4, 0, H[2] + 6.5], k: wave(dist2(pos, H), at(fr), 15, 50, 8)}}),
	},
};
const FREEZE_A = 30;
const FREEZE_B = 80;
const freezeT = (f: number) => 1 - window01(f - S, FREEZE_A, FREEZE_B, 3, 6);
const freeze: CityAnimSpec = {
	id: 6,
	title: 'FREEZE',
	len: 120,
	light: () => DAY,
	cam: push(cam([30, 18, H[2] + 40], [0, 4, H[2] - 20], 50), cam([26, 16, H[2] + 34], [0, 4, H[2] - 20], 50)),
	fx: {key: 'freeze', crowdTime: freezeT, traffic: (ln, f) => freezeT(f), birdTime: freezeT},
};
const stampede: CityAnimSpec = {
	id: 7,
	title: 'STAMPEDE',
	len: 120,
	light: () => DAY,
	cam: push(cam([40, 40, 160], [0, 0, 20], 50), cam([30, 34, 140], [0, 0, 10], 50)),
	fx: {
		key: 'stampede',
		crowd: (p, pos, fr) => {
			const start = 15 + (Math.abs(pos[2] + 140) / 280) * 30 + rnd('st', p.i) * 6;
			const k = Math.max(0, (at(fr) - start) / FPS);
			return {run: {dir: [0, 0, 1], k, speed: 7}};
		},
		traffic: (ln, f) => 1 - 0.9 * smooth((f - S - 20) / 20),
	},
};
const applause: CityAnimSpec = {
	id: 8,
	title: 'CITY APPLAUSE',
	len: 120,
	light: () => ({...NIGHT, sky: '#1E2448'}),
	cam: OVER_HOUSE,
	fx: {
		key: 'applause',
		crowdTime: (f) => 1 - smooth((f - S - 10) / 10),
		crowd: (p, pos, fr) => ({cheer: wave(dist2(pos, H), at(fr), 10, 120, 8), turnTo: {to: H, k: wave(dist2(pos, H), at(fr), 10, 120, 8)}}),
		// every window pulses on the clapping beat
		windows: (b, fr) => {
			const k = wave(b.dHero, at(fr), 10, 120, 8);
			return (b.seed > 0.2 ? 0.7 : 0.25) + k * 0.3 * (0.5 + 0.5 * Math.sin(at(fr) * 0.5 + b.seed * 3));
		},
		heroHouse: {lit: 1},
	},
};
const yawn: CityAnimSpec = {
	id: 9,
	title: 'EVERYONE YAWNS',
	len: 120,
	light: () => DAY,
	cam: STREET,
	fx: {
		key: 'yawn',
		crowdTime: (f) => 1 - 0.85 * window01(f - S, 20, 90, 10, 12),
		crowd: (p, pos, fr) => ({yawn: window01(at(fr), 25 + rnd('yw', p.i) * 6, 75, 12, 15), lookUp: 0.6 * window01(at(fr), 25 + rnd('yw', p.i) * 6, 75, 12, 15)}),
	},
};
const goatTakeover: CityAnimSpec = {
	id: 10,
	title: 'GOAT TAKEOVER',
	len: 120,
	light: () => DAY,
	cam: push(cam([14, 10, H[2] + 30], [0, 1, H[2] - 10], 50), cam([10, 8, H[2] + 24], [0, 1, H[2] - 10], 50)),
	fx: {
		key: 'goat',
		crowd: (p, pos, fr) => ({goat: wave(dist2(pos, [0, 0, 0]), at(fr), 15, 70, 10)}),
		billboard: (bb, fr) => ({flip: wave(dist2(bb.p, [0, 0, 0]), at(fr), 15, 70, 14), face: 'goat'}),
	},
};
const jam: CityAnimSpec = {
	id: 11,
	title: 'TRAFFIC JAM',
	len: 120,
	light: () => DAY,
	cam: AERIAL,
	fx: {key: 'jam', traffic: (ln, f) => 1 - 0.97 * wave(ln.dCenter, f - S, 10, 50, 20)},
};
const RED_A = 20;
const RED_B = 70;
const lights: CityAnimSpec = {
	id: 12,
	title: 'ALL RED, ALL GREEN',
	len: 120,
	light: () => DAY,
	cam: AERIAL,
	fx: {
		key: 'lights',
		traffic: (ln, f) => {
			const g = f - S;
			return (1 - window01(g, RED_A, RED_B, 10, 8)) * (1 + 0.6 * window01(g, RED_B, RED_B + 40, 8, 15));
		},
		// every sign shows red while stopped (the city's lights stand in for the traffic lights from this far up)
		signs: (b, fr) => 0.6 + 0.4 * window01(at(fr), RED_A, RED_B, 6, 6),
	},
	layers: (frame, f) => {
		const red = window01(f, RED_A, RED_B, 6, 6);
		const col = mixHex('#2EE06A', '#FF2A2A', red);
		return <CornerLights color={col} />;
	},
};
/** A light on every street corner (the traffic lights, seen from above). */
const CornerLights: React.FC<{color: string}> = ({color}) => (
	<LiveInstances
		count={L.lamps.length}
		geo={SPHERE}
		mat={cornerMat}
		write={(i, o, c) => {
			const p = L.lamps[i]!;
			c.set(color);
			o.position.set(p[0] + 0.6, 4.6, p[2] + 0.6);
			o.scale.setScalar(1.3);
		}}
	/>
);
const evacuation: CityAnimSpec = {
	id: 13,
	title: 'EVACUATION',
	len: 150,
	light: () => ({...DAY, sky: '#D8C8B8'}),
	cam: push(cam([0, 26, 210], [0, 2, 120], 45), cam([0, 22, 190], [0, 2, 110], 45)),
	fx: {key: 'evac', crowdTime: (f) => 1 + 0.9 * smooth((f - S - 10) / 20), traffic: (ln, f) => 1 + 1.2 * smooth((f - S - 10) / 30)},
	layers: (frame, f) => (
		<group>
			{(['police', 'ambulance', 'bus', 'police', 'fire', 'bus'] as const).map((kind, k) => {
				const lane = k % 2 ? 2.4 : -2.4;
				const x = (k % 3) * 40 - 40 + lane;
				const z = -140 + ((f + k * 25) / FPS) * 14;
				return <Van key={k} p={[x, 0, z]} r={-Math.PI / 2} kind={kind} frame={frame} sirens />;
			})}
		</group>
	),
};
const helicopters: CityAnimSpec = {
	id: 14,
	title: 'HELICOPTER SWARM',
	len: 120,
	light: () => NIGHT,
	cam: push(cam([TALLEST.p[0] + 90, TALLEST.h + 10, TALLEST.p[2] + 120], [TALLEST.p[0], TALLEST.h * 0.7, TALLEST.p[2]], 45), cam([TALLEST.p[0] + 80, TALLEST.h + 15, TALLEST.p[2] + 100], [TALLEST.p[0], TALLEST.h * 0.7, TALLEST.p[2]], 45)),
	fx: {key: 'heli'},
	layers: (frame) => (
		<group position={[TALLEST.p[0], 0, TALLEST.p[2]]}>
			{Array.from({length: 6}, (_, k) => {
				const a = frame * 0.012 + (k / 6) * Math.PI * 2;
				const r = 40 + (k % 2) * 12;
				const y = TALLEST.h + 15 + (k % 3) * 6;
				const p: Vec3 = [Math.cos(a) * r, y, Math.sin(a) * r];
				const toB = Math.atan2(-p[0], -p[2]);
				const len = Math.hypot(r, y - TALLEST.h * 0.6);
				return (
					<group key={k}>
						<group position={p} rotation={[0, -a + Math.PI, 0]} scale={1.6}>
							<Helicopter p={[0, 0, 0]} frame={frame + k * 20} c={k % 2 ? '#2A2E34' : '#1F5FA8'} drift={0} />
						</group>
						{/* searchlight beam from the helicopter to the building */}
						<group position={p} rotation={[0, toB, 0]}>
							<group rotation={[Math.PI / 2 + Math.atan2(y - TALLEST.h * 0.6, r), 0, 0]}>
								<mesh position={[0, -len / 2, 0]} material={beamFx}>
									<coneGeometry args={[4, len, 16, 1, true]} />
								</mesh>
							</group>
						</group>
					</group>
				);
			})}
		</group>
	),
};
const beamFx = new THREE.MeshBasicMaterial({color: '#F4F0D8', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false});
const moneyRain: CityAnimSpec = {
	id: 15,
	title: 'MONEY RAIN',
	len: 120,
	light: () => DAY,
	cam: STREET,
	fx: {
		key: 'mrain',
		crowdTime: (f) => 1 - 0.7 * smooth((f - S - 20) / 15),
		crowd: (p, pos, fr) => ({lookUp: smooth((at(fr) - 20 - rnd('mg', p.i) * 10) / 10), cheer: 0.8 * smooth((at(fr) - 30) / 15)}),
	},
	layers: (frame, f) => <MoneyRain frame={frame} at={frame - f + 5} center={[0, 0, H[2] - 20]} area={110} top={60} n={1100} />,
};
const floodLevel = (f: number) => 8 * smooth((f - 15) / 75);
const flood: CityAnimSpec = {
	id: 16,
	title: 'MONEY FLOOD',
	len: 120,
	light: () => DAY,
	cam: OVER_HOUSE,
	fx: {
		key: 'flood',
		carFx: (ln, k, pos, fr) => {
			const lv = floodLevel(at(fr));
			const fl = Math.max(0, lv - 0.7);
			return {dy: fl + (fl > 0 ? Math.sin(fr * 0.08 + k + ln.i) * 0.2 : 0), tilt: fl > 0 ? Math.sin(fr * 0.06 + k) * 0.08 : 0};
		},
		traffic: (ln, f) => 1 - smooth((f - S - 20) / 30),
		crowdTime: (f) => 1 - smooth((f - S - 20) / 20),
		crowd: (p, pos, fr) => {
			const lv = floodLevel(at(fr));
			return {dy: Math.max(0, lv - 1.0), cheer: 0.4 * smooth((lv - 1) / 1.5)};
		},
	},
	layers: (frame, f) => <CoinFlood frame={frame} level={floodLevel(f)} />,
};
const BANKS = L.buildings.filter((b) => b.bank);
const bankRun: CityAnimSpec = {
	id: 17,
	title: 'BANK RUN',
	len: 120,
	light: () => DAY,
	cam: AERIAL,
	fx: {key: 'bankrun', signs: (b) => (b.bank ? 1 : 0.4)},
	layers: (frame, f) => <BankQueues frame={frame} f={f} />,
};
/** Queues outside every bank that grow out round the block (17): each person joins in turn and shuffles forward. */
const BankQueues: React.FC<{frame: number; f: number}> = ({frame, f}) => {
	const per = 60;
	return (
		<>
			{[0, 1].map((part) => (
				<LiveInstances
					key={part}
					count={BANKS.length * per}
					geo={part ? SPHERE : BOX}
					mat={part ? headMat : bodyMatQ}
					write={(i, o, c) => {
						const b = BANKS[Math.floor(i / per)]!;
						const k = i % per;
						const join = 10 + k * 1.2;
						const g = smooth((f - join) / 6);
						if (g <= 0.001) return false;
						// path: out of the door along the front, then round the corner and down the side
						const shuffle = Math.max(0, Math.sin(frame * 0.2 + k)) * 0.1;
						const s = k * 0.9 + shuffle;
						const frontLen = b.w / 2 + 1.5;
						const x = s < frontLen ? b.p[0] + s : b.p[0] + frontLen;
						const z = s < frontLen ? b.p[2] + b.d / 2 + 1.4 : b.p[2] + b.d / 2 + 1.4 - (s - frontLen);
						c.set(part ? '#E0B890' : ['#C0533A', '#3E7CB1', '#5B8C5A', '#E0B03A', '#8E5BA8'][k % 5]!);
						if (part) {
							o.position.set(x, 1.3, z);
							o.scale.setScalar(0.36 * g);
						} else {
							o.position.set(x, 0.6 * g, z);
							o.scale.set(0.5 * g, 1.1 * g, 0.32 * g);
						}
					}}
				/>
			))}
		</>
	);
};
const headMat = new THREE.MeshStandardMaterial({roughness: 0.8});
const bodyMatQ = new THREE.MeshStandardMaterial({roughness: 0.8});
const priceBoards: CityAnimSpec = {
	id: 18,
	title: 'PRICES UP',
	len: 120,
	light: () => DAY,
	// fix 6.5: lower and nearer, over a group of shoppers on the hero block's corner who watch the boards climb
	cam: push(cam([6, 2.2, H[2] - 3.5], [-6, 2.2, H[2] - 26], 50), cam([4.2, 2.0, H[2] - 7], [-6, 2.2, H[2] - 26], 48)),
	layers: (frame, f) => <PriceWatchers f={f} />,
	fx: {
		key: 'prices',
		prices: (b, fr) => {
			const f = at(fr);
			const step = Math.floor(Math.max(0, f - 15) / 4);
			return (1 + b.seed * 8) * (1 + step * step * 0.01);
		},
	},
};
/** Shoppers near the camera for PRICES UP (fix 6.5): they watch the boards, then, as the prices run away, turn
 *  round to the camera one after another with a shocked reaction (each turn eases over 10 frames). */
const WATCHERS: Array<{p: Vec3; top: string; hair: 'short' | 'bob' | 'side' | 'curly'}> = [
	{p: [1.2, 0.12, H[2] - 12.4], top: '#3E7CB1', hair: 'bob'},
	{p: [-0.4, 0.12, H[2] - 13.2], top: '#C0533A', hair: 'short'},
	{p: [2.6, 0.12, H[2] - 13.6], top: '#5B8C5A', hair: 'side'},
	{p: [-1.6, 0.12, H[2] - 12.2], top: '#8E5BA8', hair: 'curly'},
	{p: [0.6, 0.12, H[2] - 14.2], top: '#E0A93B', hair: 'short'},
];
const PriceWatchers: React.FC<{f: number}> = ({f}) => (
	<>
		{WATCHERS.map((w, i) => {
			const toBoard = Math.atan2(-6 - w.p[0], H[2] - 26 - w.p[2]);
			const toCam = Math.atan2(4.2 - w.p[0], H[2] - 7 - w.p[2]);
			const at = 48 + i * 7;
			const k = smooth((f - at) / 10);
			let d = toCam - toBoard;
			while (d > Math.PI) d -= Math.PI * 2;
			while (d < -Math.PI) d += Math.PI * 2;
			const r = reaction('shocked', f, at + 4);
			return <Character key={i} {...HERO} top={w.top} hair={w.hair} position={[w.p[0], w.p[1] + r.lift, w.p[2]]} facing={toBoard + d * k} pose={r.pose} expression={r.expression} squash={r.squash} blink={r.blink} />;
		})}
	</>
);
const SHOCK: Vec3 = [0, 0, -20];
const shockAt = 15;
const shockSpeed = 90;
const windowsExplode: CityAnimSpec = {
	id: 19,
	title: 'WINDOWS EXPLODE',
	len: 120,
	light: () => ({...DAY, sky: '#C8D4DC'}),
	cam: AERIAL,
	fx: {key: 'explode', windows: (b, fr) => 0.5 * (1 - smooth((at(fr) - shockAt - (dist2(b.p, SHOCK) / shockSpeed) * FPS) / 4)), windowColor: '#9FC8E0'},
	layers: (frame, f) => <Shards f={f} />,
};
const ringMat = new THREE.MeshBasicMaterial({color: '#E8F4FF', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false});
const shardMat = new THREE.MeshBasicMaterial({color: '#BFE0F0', transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide});
const shardGeo = new THREE.PlaneGeometry(1.2, 1.6);
/** Glass bursting out of every building as the shock wave passes, plus the ring of the wave itself. */
const Shards: React.FC<{f: number}> = ({f}) => {
	const per = 10;
	const r = ((f - shockAt) / FPS) * shockSpeed;
	return (
		<group>
			<LiveInstances
				count={L.buildings.length * per}
				geo={shardGeo}
				mat={shardMat}
				write={(i, o) => {
					const b = L.buildings[Math.floor(i / per)]!;
					const k = i % per;
					const d = dist2(b.p, SHOCK);
					const t = (f - shockAt - (d / shockSpeed) * FPS) / FPS;
					if (t <= 0 || t > 2.2) return false;
					const dirx = (b.p[0] - SHOCK[0]) / (d || 1);
					const dirz = (b.p[2] - SHOCK[2]) / (d || 1);
					const y0 = (0.15 + 0.8 * rnd('sh', i)) * b.h;
					const v = 10 + rnd('sh', i + 1) * 8;
					const side = (rnd('shs', i) - 0.5) * 12;
					o.position.set(b.p[0] + dirx * (b.w / 2 + v * t) - dirz * side * t, y0 + 4 * t - 4.9 * t * t, b.p[2] + dirz * (b.d / 2 + v * t) + dirx * side * t);
					o.rotation.set(t * 6 + k, t * 4, k);
					o.scale.setScalar(smooth(t / 0.08) * (1 - smooth((t - 1.6) / 0.6)));
				}}
			/>
			{r > 0 && r < 320 ? (
				<mesh position={[SHOCK[0], 3, SHOCK[2]]} rotation={[-Math.PI / 2, 0, 0]} material={ringMat} material-opacity={0.35 * (1 - r / 320)}>
					<ringGeometry args={[Math.max(0.1, r - 6), r, 64]} />
				</mesh>
			) : null}
		</group>
	);
};
const quakeEnv = (f: number) => window01(f, 15, 90, 15, 20);
const earthquake: CityAnimSpec = {
	id: 20,
	title: 'EARTHQUAKE',
	len: 120,
	light: () => DAY,
	cam: SKYLINE,
	fx: {
		key: 'quake',
		building: (b, fr) => {
			const e = quakeEnv(at(fr)) * (0.01 + (b.h / 100) * 0.05);
			return {tilt: [Math.sin(fr * 0.22 + b.seed * 6) * e, Math.cos(fr * 0.19 + b.seed * 9) * e]};
		},
		carFx: (ln, k, pos, fr) => ({dy: quakeEnv(at(fr)) * Math.max(0, Math.sin(fr * 0.5 + k * 2 + ln.i)) * 0.25}),
		crowd: (p, pos, fr) => ({dy: quakeEnv(at(fr)) * Math.max(0, Math.sin(fr * 0.45 + p.i)) * 0.15}),
		crowdTime: (f) => 1 - 0.8 * quakeEnv(f - S),
	},
	layers: (frame, f) => <DustPuffs f={f} env={quakeEnv(f)} />,
};
const puffMatC = new THREE.MeshStandardMaterial({color: '#D9CBB2', roughness: 1, transparent: true, opacity: 0.7, depthWrite: false});
/** Dust puffing up from the base of buildings while the ground shakes. */
const DustPuffs: React.FC<{f: number; env: number}> = ({f, env}) => (
	<LiveInstances
		count={L.buildings.length * 2}
		geo={SPHERE}
		mat={puffMatC}
		write={(i, o) => {
			if (env < 0.01) return false;
			const b = L.buildings[i >> 1]!;
			const t = ((f + rnd('dp', i) * 40) % 40) / 40;
			const side = i & 1 ? 1 : -1;
			o.position.set(b.p[0] + side * (b.w / 2 + 1), 1 + t * 3, b.p[2] + b.d / 2 + 1);
			o.scale.setScalar(env * (2 + t * 4) * Math.sin(t * Math.PI));
		}}
	/>
);
const sink = (f: number) => 110 * smooth((f - 15) / 100) ** 1.3;
const sinking: CityAnimSpec = {
	id: 21,
	title: 'SINKING',
	len: 150,
	light: () => ({...DAY, sky: '#B8CCD8'}),
	cam: push(cam([0, 60, 230], [0, 0, 0], 45), cam([0, 50, 210], [0, -5, 0], 45)),
	fx: {key: 'sink', crowdTime: () => 1},
	water: (f) => sink(f),
	stageFloor: 0,
	ground: '#8A8C90',
};
const rise = (f: number) => 160 * smooth((f - 15) / 70);
const rising: CityAnimSpec = {
	id: 22,
	title: 'RISING',
	len: 120,
	light: () => DAY,
	cam: (u) => {
		const f = u * 120;
		const y = rise(f);
		return {p: [60, 20 + y * 0.9, H[2] + 90], t: [H[0], 6 + y, H[2]], fov: 45};
	},
	house: (fr) => ({rise: rise(at(fr)), lit: 1}),
	fx: {key: 'rise', crowd: (p, pos, fr) => ({lookUp: smooth((at(fr) - 20) / 20) * (dist2(pos, H) < 60 ? 1 : 0)}), crowdTime: (f) => 1 - smooth((f - S - 15) / 20)},
	layers: (frame, f) => <DustPuffsAt f={f} p={H} at={15} />,
};
/** A burst of dust at a point (the base of something shooting up or landing). */
const DustPuffsAt: React.FC<{f: number; p: Vec3; at: number; n?: number; r?: number}> = ({f, p, at: a, n = 14, r = 8}) => (
	<LiveInstances
		count={n}
		geo={SPHERE}
		mat={puffMatC}
		write={(i, o) => {
			const t = (f - a) / 40;
			if (t <= 0 || t >= 1) return false;
			const ang = (i / n) * Math.PI * 2;
			o.position.set(p[0] + Math.cos(ang) * r * (0.6 + t), 1 + t * 2, p[2] + Math.sin(ang) * r * (0.6 + t));
			o.scale.setScalar((3 + t * 5) * Math.sin(t * Math.PI));
		}}
	/>
);
const TORNADO_PATH = (f: number): Vec3 => [-150 + (f / 150) * 300, 0, -20 + Math.sin(f * 0.02) * 30];
const tornado: CityAnimSpec = {
	id: 23,
	title: 'TORNADO',
	len: 150,
	light: () => ({...DAY, sky: '#7E8A80', sun: {color: '#C8D0C0', intensity: 0.8}, hemi: ['#8A9A8A', '#3A3A2A', 0.6]}),
	cam: push(cam([0, 50, 190], [0, 25, -20], 50), cam([0, 44, 170], [0, 25, -20], 50)),
	fx: {
		key: 'tornado',
		crowd: (p, pos, fr) => {
			const tp = TORNADO_PATH(at(fr));
			const d = dist2(pos, tp);
			return {run: {dir: [Math.sign(pos[0] - tp[0]) || 1, 0, 0], k: Math.max(0, (at(fr) - 10) / FPS) * smooth((60 - d) / 30), speed: 5}};
		},
		traffic: (ln, f) => 1 - 0.9 * smooth((f - S - 10) / 20),
	},
	layers: (frame, f) => <Tornado frame={frame} f={f} />,
};
const funnelMat = new THREE.MeshStandardMaterial({color: '#8A8A7E', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide});
/** The tornado (23): a twisting funnel of stacked cones, debris orbiting it, and a car, cash and a cow going round. */
const Tornado: React.FC<{frame: number; f: number}> = ({frame, f}) => {
	const p = TORNADO_PATH(f);
	const grow = smooth(f / 20) * (1 - smooth((f - 135) / 15));
	const orbit = (k: number, rr: number, y: number): Vec3 => {
		const a = frame * 0.12 + k * 2.1;
		return [Math.cos(a) * rr, y, Math.sin(a) * rr];
	};
	return (
		<group position={p} scale={[grow, grow, grow]}>
			{Array.from({length: 8}, (_, k) => (
				<mesh key={k} position={[Math.sin(frame * 0.05 + k * 0.6) * k * 0.8, 8 + k * 12, 0]} rotation={[0, frame * (0.3 - k * 0.02), 0]} material={funnelMat}>
					<cylinderGeometry args={[6 + k * 4.2, 3 + k * 4.2, 13, 18, 1, true]} />
				</mesh>
			))}
			<LiveInstances
				count={200}
				geo={BOX}
				mat={funnelMat}
				write={(i, o, c) => {
					const y = (rnd('td', i) * 90 + frame * 0.4) % 90;
					const rr = 4 + y * 0.35 + rnd('td', i + 7) * 4;
					const a = frame * (0.18 - y * 0.001) + rnd('td', i + 3) * 6.28;
					c.set(i % 3 ? '#6A5A4A' : '#5A6A4A');
					o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
					o.rotation.set(frame * 0.2 + i, i, 0);
					o.scale.setScalar(0.5 + rnd('td', i + 9) * 0.8);
				}}
			/>
			<group position={orbit(0, 16, 22 + Math.sin(frame * 0.05) * 4)} rotation={[frame * 0.07, frame * 0.11, 0.4]}>
				<B p={[0, 0.55, 0]} s={[3.8, 0.7, 1.8]} c="#C0392B" />
				<B p={[0, 1.1, 0]} s={[2, 0.5, 1.6]} c="#22303E" />
			</group>
			<group position={orbit(1, 20, 40 + Math.sin(frame * 0.04) * 5)} rotation={[frame * 0.05, frame * 0.09, -0.3]}>
				<Cow />
			</group>
			{Array.from({length: 6}, (_, k) => (
				<group key={k} position={orbit(2 + k, 10 + k * 3, 12 + k * 9)} rotation={[frame * 0.2 + k, frame * 0.15, 0]}>
					<B p={[0, 0, 0]} s={[1.6, 0.03, 0.7]} c="#7DB07A" shadow={false} />
				</group>
			))}
		</group>
	);
};
/** A cartoon cow (for the tornado). */
const Cow: React.FC = () => (
	<group>
		<B p={[0, 1.2, 0]} s={[2.2, 1.1, 1.0]} c="#F4F2EC" />
		{[
			[0.4, 1.4, 0.51],
			[-0.5, 1.1, 0.51],
			[0.1, 1.5, -0.51],
		].map((q, k) => (
			<B key={k} p={q as Vec3} s={[0.6, 0.45, 0.02]} c="#1A1A1A" shadow={false} />
		))}
		<B p={[1.35, 1.5, 0]} s={[0.6, 0.6, 0.6]} c="#F4F2EC" />
		<B p={[1.68, 1.4, 0]} s={[0.12, 0.3, 0.44]} c="#E8A0A0" />
		{[-0.22, 0.22].map((z) => (
			<B key={z} p={[1.35, 1.9, z]} s={[0.08, 0.25, 0.08]} c="#D8D0B8" />
		))}
		{[-0.8, 0.8].flatMap((x) => [-0.35, 0.35].map((z) => <B key={`${x}${z}`} p={[x, 0.35, z]} s={[0.2, 0.7, 0.2]} c="#F4F2EC" />))}
	</group>
);
/* giant Chewbert walks in from the north to the tall tower near the middle and eats the top off it */
const victim = TALL_NEAR_CENTER;
/** Scale so his mouth reaches the top of the tower. */
const GIANT = (victim.h * 0.95) / 0.84;
const giantPos = (f: number): Vec3 => {
	const stop: Vec3 = [victim.p[0], 0, victim.p[2] - 0.36 * GIANT + 2];
	const startZ = stop[2] - 150;
	const u = smooth((f - 0) / 80);
	return [stop[0], 0, startZ + (stop[2] - startZ) * u];
};
const bites = (f: number) => {
	// three bites, each eases the tower down by a fifth of its height
	let s = 1;
	for (const t of [85, 100, 115]) s -= 0.12 * smooth((f - t) / 6);
	return s;
};
const giant: CityAnimSpec = {
	id: 24,
	title: 'GIANT CHEWBERT',
	len: 150,
	light: () => DAY,
	cam: push(cam([victim.p[0] + 110, 40, victim.p[2] + 120], [victim.p[0], 30, victim.p[2] - 30], 50), cam([victim.p[0] + 95, 42, victim.p[2] + 105], [victim.p[0], 32, victim.p[2] - 20], 50)),
	fx: {
		key: 'giant',
		building: (b, fr) => (b.i === victim.i ? {sy: bites(at(fr))} : {}),
		crowd: (p, pos, fr) => ({run: {dir: [0, 0, 1], k: Math.max(0, (at(fr) - 30 - rnd('gr', p.i) * 10) / FPS) * (pos[2] < 40 ? 1 : 0), speed: 6}}),
	},
	layers: (frame, f) => {
		const p = giantPos(f);
		const walking = f < 80;
		const walk = walking ? f * 0.12 : 80 * 0.12;
		const bend = smooth((f - 78) / 8) * (1 - smooth((f - 125) / 15)) * (1 + 0.6 * smooth((f - 95) / 25));
		const stomps = [10, 36, 62].map((t) => <DustPuffsAt key={t} f={f} p={p} at={t} r={14} />);
		return (
			<group>
				<group position={p} scale={GIANT} rotation={[bend * 0.25, 0, 0]}>
					<Chewbert frame={frame} walk={walk} headTilt={0.5 * bend} chewing={f > 90} face={f > 90 ? 'chew' : 'neutral'} />
				</group>
				{stomps}
			</group>
		);
	},
};
const fireworks: CityAnimSpec = {
	id: 25,
	title: 'FIREWORKS',
	len: 150,
	light: () => NIGHT,
	cam: SKYLINE,
	fx: {key: 'fireworks', crowd: () => ({lookUp: 0.8})},
	layers: (frame, f) => <Fireworks frame={frame} at={frame - f + 10} shells={14} every={9} />,
};
const billboards: CityAnimSpec = {
	id: 26,
	title: 'BILLBOARD TAKEOVER',
	len: 120,
	light: () => ({...NIGHT, sky: '#1A2040'}),
	cam: push(cam([0, 70, 180], [0, 60, -20], 50), cam([0, 66, 160], [0, 60, -20], 48)),
	fx: {key: 'bboard', billboard: (bb, fr) => ({flip: wave(dist2(bb.p, [0, 0, 0]), at(fr), 15, 60, 14), face: 'goat'})},
};
const weather: CityAnimSpec = {
	id: 27,
	title: 'INSTANT SNOW',
	len: 120,
	light: (f) => ({sky: mixHex('#BFDDF2', '#C8CCD4', smooth((f - 15) / 30)), night: false}),
	cam: OVER_HOUSE,
	fx: {key: 'snow', crowd: (p, pos, fr) => ({lookUp: 0.5 * smooth((at(fr) - 20) / 15)}), crowdTime: (f) => 1 - 0.5 * smooth((f - S - 20) / 20)},
	layers: (frame, f) => (
		<group>
			<Weather frame={frame} at={frame - f + 15} kind="snow" center={[0, 0, H[2] - 10]} area={140} top={70} n={2200} />
			<SnowCover f={f} />
		</group>
	),
};
/** Snow settling on every roof and the streets. */
const SnowCover: React.FC<{f: number}> = ({f}) => {
	const k = smooth((f - 30) / 60);
	return (
		<group>
			<LiveInstances
				count={L.buildings.length}
				geo={BOX}
				mat={snowMat}
				write={(i, o) => {
					if (k < 0.01) return false;
					const b = L.buildings[i]!;
					o.position.set(b.p[0], b.h + 0.05 + 0.3 * k, b.p[2]);
					o.scale.set(b.w, 0.6 * k, b.d);
				}}
			/>
			{k > 0.01 ? <B p={[0, 0.14, 0]} s={[L.half * 2 + PITCH, 0.02, L.half * 2 + PITCH]} m={snowGround(k)} shadow={false} /> : null}
		</group>
	);
};
const snowMat = new THREE.MeshStandardMaterial({color: '#F4F6FA', roughness: 0.9});
const snowGroundCache = new Map<number, THREE.Material>();
const snowGround = (k: number) => {
	const q = Math.round(k * 20) / 20;
	let m = snowGroundCache.get(q);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: '#F4F6FA', roughness: 0.9, transparent: true, opacity: q * 0.85, depthWrite: false});
		snowGroundCache.set(q, m);
	}
	return m;
};
/* day to night in two seconds (28) */
const dusk = (f: number) => smooth((f - 20) / 60);
const dayToNight: CityAnimSpec = {
	id: 28,
	title: 'DAY TO NIGHT',
	len: 120,
	light: (f) => {
		const k = dusk(f);
		const mid = Math.sin(k * Math.PI);
		return {
			sky: k < 0.5 ? mixHex('#BFDDF2', '#F0A070', k * 2) : mixHex('#F0A070', '#141A36', (k - 0.5) * 2),
			night: k > 0.5,
			sun: {color: mixHex('#FFF4E0', '#FF9A50', mid + k), position: [6, 9 - k * 8.5, 6], intensity: 2.2 * (1 - k) + 0.35 * k},
			hemi: [mixHex('#E8F6FF', '#3A4A7A', k), mixHex('#7FA36A', '#1A1A2A', k), 1.1 - 0.65 * k],
		};
	},
	cam: SKYLINE,
	fx: {
		key: 'daynight',
		windows: (b, fr) => smooth((dusk(at(fr)) - 0.4 - b.seed * 0.4) / 0.2) * (b.seed > 0.2 ? 1 : 0.3),
		lamps: (p, fr) => smooth((dusk(at(fr)) - 0.55) / 0.15),
		signs: (b, fr) => 0.4 + 0.6 * smooth((dusk(at(fr)) - 0.5) / 0.2),
		heroHouse: {lit: 1},
	},
};
/* time-lapse years 2010 -> 2026 (29): each building has a year it goes up; a few come down and are rebuilt */
const YEAR = (f: number) => 2010 + 16 * smooth((f - 10) / 100);
const builtYear = (b: BuildingInfo) => 2010 + rnd('ty', b.i) * 15;
const knocked = (b: BuildingInfo) => rnd('tk', b.i) < 0.12;
const timeLapse: CityAnimSpec = {
	id: 29,
	title: '2010 TO 2026',
	len: 140,
	light: (f) => ({sky: mixHex('#BFDDF2', '#D8E8F0', 0.5 + 0.5 * Math.sin(f * 0.3)), night: false}),
	cam: AERIAL,
	fx: {
		key: 'years',
		building: (b, fr) => {
			const y = YEAR(at(fr));
			const by = builtYear(b);
			let sy = smooth((y - by) / 2.5);
			if (knocked(b)) {
				const down = by + 4;
				sy *= 1 - smooth((y - down) / 1.5) + smooth((y - down - 2.5) / 2.5);
			}
			return {sy};
		},
		crowdTime: (f) => 3,
		traffic: () => 3,
	},
	layers: (frame, f) => (
		<group>
			<GrowingTrees f={f} />
			<group position={[H[0] - 9, 0, H[2] - 9]}>
				<B p={[0, 9, 0]} s={[3, 18, 3]} c="#8A7A6A" />
				<Sign p={[0, 16, 1.52]} w={2.8} h={1.2} text={String(Math.floor(YEAR(f)))} opts={{fg: '#FFD34A', bg: '#1A1A1A', face: 'sans', weight: 900}} lit />
			</group>
		</group>
	),
};
/** Young trees along every street that grow over the years. */
const GrowingTrees: React.FC<{f: number}> = ({f}) => {
	const spots = L.lamps;
	const g = smooth((f - 10) / 110);
	return (
		<LiveInstances
			count={spots.length}
			geo={SPHERE}
			mat={treeMat}
			write={(i, o) => {
				const p = spots[i]!;
				const s = 0.6 + g * 4;
				o.position.set(p[0] + 3, 1 + s * 0.6, p[2] + 3);
				o.scale.set(s, s * 1.1, s);
			}}
		/>
	);
};
const treeMat = new THREE.MeshStandardMaterial({color: '#5E9A48', roughness: 0.9});
const zoomOut: CityAnimSpec = {
	id: 30,
	title: 'THE ZOOM-OUT',
	len: 180,
	light: () => DAY,
	cam: (u) => zoomCam(u),
	fx: {key: 'zoom'},
};

export const CITY_ANIMS: CityAnimSpec[] = [blackout, lightsOn, powerSurge, lookUp, turnToHero, freeze, stampede, applause, yawn, goatTakeover, jam, lights, evacuation, helicopters, moneyRain, flood, bankRun, priceBoards, windowsExplode, earthquake, sinking, rising, tornado, giant, fireworks, billboards, weather, dayToNight, timeLapse, zoomOut];

/* ═════════════════ the zoom-out (30) ═════════════════ */
const EARTH_R = 40000;
/** Distance from the hero's house: 14 m (street) up to 400 km (the whole Earth in frame), exponential so each stage gets equal time. */
const zoomDist = (u: number) => 14 * Math.pow(400000 / 14, smooth(u * 1.05));
export const zoomCam = (u: number): Cam => {
	const d = zoomDist(u);
	const tilt = 0.35 + 0.9 * smooth(u * 1.3);
	const p: Vec3 = [H[0], H[1] + 3 + d * Math.sin(tilt), H[2] + d * Math.cos(tilt)];
	const look: Vec3 = [H[0], H[1] + 2 - Math.min(d * 0.6, EARTH_R) * smooth((u - 0.6) / 0.4), H[2]];
	return {p, t: look, fov: 45};
};
/** Sets the camera's near and far planes from its distance, so the street and the whole Earth both draw cleanly. */
const CameraRange: React.FC<{near: number; far: number}> = ({near, far}) => {
	const {camera} = useThreeSafe();
	React.useLayoutEffect(() => {
		const c = camera as THREE.PerspectiveCamera;
		if (!c) return;
		c.near = near;
		c.far = far;
		c.updateProjectionMatrix();
	});
	return null;
};
import {useThree} from '@react-three/fiber';
const useThreeSafe = () => useThree();
const countryTex = (() => {
	let t: THREE.CanvasTexture | null = null;
	return () => {
		if (t) return t;
		const c = document.createElement('canvas');
		c.width = c.height = 1024;
		const g = c.getContext('2d')!;
		g.fillStyle = '#5E8A4A';
		g.fillRect(0, 0, 1024, 1024);
		for (let k = 0; k < 220; k++) {
			g.fillStyle = ['#6E9A54', '#8AA05A', '#A89A6A', '#4E7A40'][k % 4]!;
			g.fillRect(rnd('ct', k) * 1024, rnd('ct', k + 1) * 1024, 20 + rnd('ct', k + 2) * 90, 20 + rnd('ct', k + 3) * 90);
		}
		g.strokeStyle = '#5A9AD0';
		g.lineWidth = 6;
		g.beginPath();
		g.moveTo(0, 700);
		g.bezierCurveTo(300, 600, 600, 820, 1024, 640);
		g.stroke();
		g.fillStyle = '#8A8C90';
		for (let k = 0; k < 14; k++) {
			g.beginPath();
			g.arc(rnd('cc', k) * 1024, rnd('cc', k + 1) * 1024, 4 + rnd('cc', k + 2) * 8, 0, Math.PI * 2);
			g.fill();
		}
		t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	};
})();
const earthTex = (() => {
	let t: THREE.CanvasTexture | null = null;
	return () => {
		if (t) return t;
		const c = document.createElement('canvas');
		c.width = 2048;
		c.height = 1024;
		const g = c.getContext('2d')!;
		g.fillStyle = '#2A64A8';
		g.fillRect(0, 0, 2048, 1024);
		g.fillStyle = '#5E8A4A';
		for (let k = 0; k < 9; k++) {
			const cx = rnd('et', k) * 2048;
			const cy = 200 + rnd('et', k + 1) * 600;
			for (let j = 0; j < 30; j++) {
				g.beginPath();
				g.ellipse(cx + (rnd('ej', k * 40 + j) - 0.5) * 300, cy + (rnd('ej', k * 40 + j + 1) - 0.5) * 200, 30 + rnd('ej', k * 40 + j + 2) * 80, 20 + rnd('ej', k * 40 + j + 3) * 60, 0, 0, Math.PI * 2);
				g.fill();
			}
		}
		// our continent sits at the top of the texture's centre column so it faces the camera at the top of the sphere
		g.fillStyle = '#6E9A54';
		g.beginPath();
		g.ellipse(1024, 80, 260, 70, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#F2F6FA';
		g.fillRect(0, 0, 2048, 30);
		g.fillRect(0, 994, 2048, 30);
		t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	};
})();
/** The zoom-out set: the city, a country disc round it, the Earth under it, and a glowing beacon on the hero's house that stays visible at every scale. */
export const ZoomOutSet: React.FC<{frame: number; u: number}> = ({frame, u}) => {
	const d = zoomDist(u);
	const showCity = d < 6000;
	const countryK = smooth((d - 300) / 300) * (1 - smooth((d - 15000) / 20000));
	const showEarth = d > 20000;
	const beacon = Math.max(2, d * 0.012);
	return (
		<group>
			<CameraRange near={Math.max(0.1, d * 0.02)} far={d * 4 + EARTH_R * 3} />
			{showCity ? <FxCity frame={frame} fx={{key: 'zoom'}} /> : null}
			{countryK > 0.01 ? (
				<mesh position={[H[0], -0.3 - d * 0.0005, H[2]]} rotation={[-Math.PI / 2, 0, 0]}>
					<circleGeometry args={[8000, 64]} />
					<meshStandardMaterial map={countryTex()} roughness={1} transparent opacity={countryK} depthWrite={countryK > 0.99} />
				</mesh>
			) : null}
			{showEarth ? (
				<mesh position={[H[0], -EARTH_R - 30, H[2]]} rotation={[0, 0, 0]}>
					<sphereGeometry args={[EARTH_R, 96, 64]} />
					<meshStandardMaterial map={earthTex()} roughness={0.8} />
				</mesh>
			) : null}
			{/* the beacon: a glowing ball and a beam on the house, sized to the camera distance */}
			<group position={[H[0], 8, H[2]]}>
				<mesh scale={beacon} material={beaconMat}>
					<sphereGeometry args={[1, 16, 12]} />
				</mesh>
				<mesh position={[0, beacon * 6, 0]} scale={[beacon * 0.3, beacon * 12, beacon * 0.3]} material={beamFx}>
					<cylinderGeometry args={[1, 1, 1, 12, 1, true]} />
				</mesh>
			</group>
		</group>
	);
};
const beaconMat = new THREE.MeshBasicMaterial({color: '#FFD23A', toneMapped: false, transparent: true, opacity: 0.9});

/* ═════════════════ the one-liner ═════════════════ */
/** Draw city animation `id` (1-30) at `frame`, which started at `start`. */
export const CityAnim: React.FC<{id: number; frame: number; start: number}> = ({id, frame, start}) => {
	const spec = CITY_ANIMS[id - 1]!;
	S = start;
	const f = frame - start;
	const light = spec.light(f);
	if (spec.id === 30) return <ZoomOutSet frame={frame} u={clamp01(f / spec.len)} />;
	const fx: CityFx = spec.house ? {...spec.fx, heroHouse: spec.house(frame)} : spec.fx;
	const w = spec.water?.(f);
	return (
		<group>
			<FxCity frame={frame} fx={{...fx, key: `${fx.key}@${start}`, cityDy: w !== undefined ? -w : fx.cityDy}} night={spec.id === 28 ? false : light.night} ground={spec.ground} />
			{w !== undefined ? (
				<mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat(smooth((w - 0.1) / 0.8))}>
					<planeGeometry args={[3000, 3000]} />
				</mesh>
			) : null}
			{spec.layers?.(frame, f)}
		</group>
	);
};
const waterCache = new Map<number, THREE.Material>();
const waterMat = (k: number) => {
	const q = Math.round(k * 20) / 20;
	let m = waterCache.get(q);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: '#3A78A8', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.15 + 0.75 * q, depthWrite: q > 0.95});
		waterCache.set(q, m);
	}
	return m;
};
export const cityAnimCam = (id: number, frame: number, start: number): Cam => {
	const spec = CITY_ANIMS[id - 1]!;
	return spec.cam(clamp01((frame - start) / spec.len));
};
export const cityAnimLight = (id: number, frame: number, start: number): CityLight => CITY_ANIMS[id - 1]!.light(frame - start);
