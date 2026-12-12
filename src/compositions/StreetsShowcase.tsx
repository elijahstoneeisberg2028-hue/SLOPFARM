/**
 * LOOK OVERHAUL step 5 showcase: streets and city life (docs/LOOK_OVERHAUL.md section 6A-6D, kit/Streets3D.tsx).
 * 11 cards, 3 s each, all on one street: midday, golden hour, night, storefronts, rooftops, intersection (cars stop
 * at red and go on green), city vehicles, sky life, street furniture and green, and two crowd moments (run, stare).
 * Stills on the PC: node tools/stills.cjs StreetsShowcase out/streets 0.4 45 135 225 315 405 495 585 675 765 855 945
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {ChewbertActor, goatStill} from '../components/three/kit/MotionPlus';
import {
	Blimp,
	BikeRack,
	Bollard,
	BuildingRow,
	BusStop,
	Bush,
	CitySky,
	cityGrade,
	Clouds,
	Crosswalk,
	DeliveryScooter,
	FlowerBox,
	GlassGlint,
	GrassStrip,
	Helicopter,
	HoleBarrier,
	Hydrant,
	LaneArrow,
	Leaves,
	ManholeSteam,
	NewspaperBox,
	PaperCup,
	ParkedCars,
	ParkingMeter,
	PhoneBooth,
	Plane,
	PlanterTree,
	PolesAndWires,
	RecycleBin,
	Road,
	Scaffolding,
	Sidewalk,
	SidewalkLife,
	SpinningSign,
	StopSign,
	StreetBench,
	StreetBuilding,
	StreetLight,
	StreetNameSign,
	StreetTraffic,
	SunDisc,
	TrafficLight,
	Van,
	VendorFlip,
	WalkSignal,
	FACADE_COLORS,
	type CityTime,
	type StreetMode,
	type VanKind,
} from '../components/three/kit/Streets3D';
import type {Cam} from '../components/three/kit/CameraFX';
import {ease, type Vec3} from '../components/three/kit/materials';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 90;
const SKY_FOG: Record<CityTime, string> = {morning: '#E9CFC4', midday: '#BFDDF2', golden: '#F2D2B0', night: '#1A2244'};

/** One street: far side buildings and sidewalk, road with traffic, near sidewalk with furniture and trees. */
const Street: React.FC<{time: CityTime; frame: number; tFrame?: number; moment?: {mode: StreetMode; at: number; src?: Vec3}; nearLife?: boolean}> = ({time, frame, tFrame, moment, nearLife}) => {
	const night = time === 'night';
	const on = night ? 1 : 0;
	const tf = tFrame ?? frame;
	return (
		<>
			<CitySky time={time} />
			<SunDisc time={time} />
			<Clouds frame={frame} night={night} />
			<BuildingRow p={[0, 0, -10]} len={90} night={night} frame={frame} seed="main" farFrom={34} />
			<StreetBuilding p={[0, 0, -40]} w={16} d={14} floors={14} wall="glass" glass="#5E9C8E" shop={false} night={night} frame={frame} seed="tower" roof={{helipad: true}} />
			<StreetBuilding p={[-22, 0, -42]} w={14} d={14} floors={11} wall="concrete" color={FACADE_COLORS.grey} shop={false} night={night} frame={frame} seed="tower2" />
			{time === 'midday' || time === 'golden' ? <GlassGlint p={[3, 30, -32.5]} frame={frame % 90} at={20} size={2.5} /> : null}
			<Sidewalk p={[0, 0, -8]} len={90} w={4} seed="farpav" kerbSide={1} ramps={[-3, 3]} />
			<Sidewalk p={[0, 0, 8]} len={90} w={4} seed="nearpav" kerbSide={-1} ramps={[-3, 3]} />
			<Road len={90} width={12} lanes={4} bike seed="main" />
			<Crosswalk x={0} />
			<LaneArrow x={-2.4} z={1.6} dir={1} />
			<LaneArrow x={2.4} z={-1.6} dir={-1} />
			<StreetTraffic frame={tf} len={120} z={1.6} dir={1} n={6} stopAt={-2.2} seed="east" night={night} />
			<StreetTraffic frame={tf} len={120} z={1.6} dir={-1} n={5} stopAt={-2.2} seed="west" night={night} mix={['taxi', 'delivery', 'bus']} />
			<ParkedCars p={[-26, 0, 4.9]} len={30} seed="pkN" night={night} frame={frame} />
			<ParkedCars p={[26, 0, -4.9]} len={30} seed="pkS" dir={-1} night={night} frame={frame} />
			<DeliveryScooter frame={frame} z={4.2} len={90} speed={7} start={30} />
			<TrafficLight p={[3.2, 0.15, -6.6]} r={Math.PI} frame={tf} arm={8} />
			<TrafficLight p={[-3.2, 0.15, 6.6]} r={0} frame={tf} arm={8} />
			<WalkSignal p={[-2.4, 0.15, 6.8]} r={Math.PI / 2} frame={tf} />
			<StreetNameSign p={[-3.6, 0.15, -6.7]} />
			<StopSign p={[-45, 0.15, 6.6]} />
			{/* street lamps every 15 m both sides */}
			{[-37.5, -22.5, -7.5, 7.5, 22.5, 37.5].map((x) => (
				<React.Fragment key={x}>
					<StreetLight p={[x, 0.15, -6.5]} r={0} on={on} real={night && Math.abs(x) < 10} />
					<StreetLight p={[x + 7.5, 0.15, 6.5]} r={Math.PI} on={on} />
				</React.Fragment>
			))}
			<PolesAndWires p={[0, 0.15, 9.6]} len={90} gap={15} frame={frame} />
			{/* near sidewalk furniture and green (6C 43-44) */}
			<StreetBench p={[-6, 0.15, 8.8]} r={Math.PI} />
			<RecycleBin p={[-4.4, 0.15, 9]} />
			<NewspaperBox p={[-8, 0.15, 9.2]} r={Math.PI} />
			<Hydrant p={[-9.5, 0.15, 6.7]} />
			<BikeRack p={[6, 0.15, 9.2]} />
			{[-12, -16, 12, 16].map((x) => (
				<ParkingMeter key={x} p={[x, 0.15, 6.5]} />
			))}
			{[-1.6, -0.8, 0.8, 1.6].map((x) => (
				<Bollard key={x} p={[x - 3.8, 0.15, 6.4]} />
			))}
			<PhoneBooth p={[10, 0.15, 9.3]} r={Math.PI} />
			<BusStop p={[-15, 0.15, 9]} r={Math.PI} night={night} />
			{[-24, -2, 20, 30].map((x, k) => (
				<PlanterTree key={x} p={[x, 0.15, 9.2]} shape={(k % 3) as 0 | 1 | 2} green={(k % 2) as 0 | 1} frame={frame} />
			))}
			{[-30, -12, 8, 25].map((x, k) => (
				<PlanterTree key={x} p={[x, 0.15, -7.2]} shape={((k + 1) % 3) as 0 | 1 | 2} green={((k + 1) % 2) as 0 | 1} frame={frame} />
			))}
			<GrassStrip p={[22, 0, 9.4]} len={8} w={1} />
			<Bush p={[19, 0.15, 9.4]} />
			<Bush p={[25, 0.15, 9.5]} green={1} s={0.8} />
			<FlowerBox p={[14, 0.15, 9.6]} />
			{/* small mess (6C 47) and small loops (6D 52) */}
			<Leaves center={[-5, 0.16, 7.6]} frame={frame} wind={1} />
			<PaperCup p={[-7.2, 0.16, 7.2]} r={0.6} />
			<HoleBarrier p={[18, 0, -3.5]} frame={frame} />
			<ManholeSteam p={[-14, 0, 1.2]} frame={frame} />
			<SpinningSign p={[-18, 0.15, -6.8]} frame={frame} text="SALE" />
			<VendorFlip p={[12, 0.15, -6.6]} r={0} frame={frame} />
			<group position={[30, 0, -10]}>
				<Scaffolding p={[0, 0.15, 0]} w={6} floors={3} />
			</group>
			<SidewalkLife p={[0, 0, -8]} len={60} lanes={[-0.9, 0.7]} n={14} frame={frame} seed="far" moment={moment} />
			{nearLife ? <SidewalkLife p={[0, 0, 8]} len={50} lanes={[-0.6, 0.6]} n={10} frame={frame} seed="near" moment={moment} /> : null}
			<Plane frame={frame} start={150} />
		</>
	);
};

type Card = {label: string; time: CityTime; cam: Cam; scene: (f: number, frame: number) => React.ReactNode; camFx?: (c: Cam, f: number) => Cam};
const ROAD_CAM: Cam = {p: [-13, 2.4, 17], t: [3, 4.5, -8], fov: 50};
const CARDS: Card[] = [
	{label: 'MIDDAY STREET', time: 'midday', cam: ROAD_CAM, scene: (_f, frame) => <Street time="midday" frame={frame} />},
	{label: 'GOLDEN HOUR', time: 'golden', cam: {p: [14, 2.2, 16], t: [-3, 4.5, -8], fov: 50}, scene: (_f, frame) => <Street time="golden" frame={frame} />},
	{label: 'CITY NIGHT', time: 'night', cam: ROAD_CAM, scene: (_f, frame) => <Street time="night" frame={frame} />},
	{label: 'STOREFRONTS', time: 'midday', cam: {p: [-1, 1.7, 0.5], t: [1, 2.8, -10], fov: 52}, camFx: (c, f) => ({...c, p: [c.p[0] + f * 0.05, c.p[1], c.p[2]], t: [c.t[0] + f * 0.05, c.t[1], c.t[2]]}), scene: (_f, frame) => <Street time="midday" frame={frame} />},
	{label: 'ROOFTOPS', time: 'golden', cam: {p: [-10, 29, 6], t: [0, 19, -16], fov: 50}, scene: (_f, frame) => <Street time="golden" frame={frame} />},
	{
		label: 'RED MEANS STOP',
		time: 'midday',
		cam: {p: [-16, 7, 12], t: [0, 0.5, 0], fov: 50},
		scene: (f, frame) => <Street time="midday" frame={frame} tFrame={175 + f} />,
	},
	{
		label: 'CITY VEHICLES',
		time: 'midday',
		// fix 5.3: between two poles and two lamps, in front of the pole line, so nothing near the lens crosses the frame
		cam: {p: [7.5, 1.6, 8.4], t: [6, 2, 0], fov: 55},
		scene: (f, frame) => {
			const kinds: VanKind[] = ['police', 'ambulance', 'fire', 'garbage', 'icecream', 'bus', 'food', 'delivery', 'taxi'];
			return (
				<>
					<Street time="midday" frame={frame} tFrame={0} />
					{kinds.map((k, i) => {
						const x = -16 - i * 13 + f * 0.62 * 2.2;
						return <Van key={k} p={[x, 0, 1.6]} kind={k} frame={frame} sirens wheelSpin={x / 0.4} />;
					})}
				</>
			);
		},
	},
	{
		label: 'SKY LIFE',
		time: 'midday',
		// fix 5.3: same clear spot between the poles and lamps
		cam: {p: [7.5, 1.8, 8.4], t: [13.5, 34, -40], fov: 55},
		scene: (_f, frame) => (
			<>
				<Street time="midday" frame={frame} />
				<Helicopter p={[14, 42, -40]} frame={frame} />
				<Blimp p={[-30, 55, -70]} frame={frame} />
			</>
		),
	},
	{label: 'STREET FURNITURE', time: 'midday', cam: {p: [-12, 1.6, 15.5], t: [-4, 1.0, 8], fov: 48}, camFx: (c, f) => ({...c, p: [c.p[0] + f * 0.04, c.p[1], c.p[2]]}), scene: (_f, frame) => <Street time="midday" frame={frame} />},
	{
		label: 'EVERYONE RUNS',
		time: 'golden',
		cam: {p: [-2, 2.2, 15], t: [0, 1.4, 0], fov: 55},
		scene: (f, frame) => <Street time="golden" frame={frame} moment={{mode: 'run', at: frame - f + 30, src: [-12, 0, 0]}} nearLife />,
	},
	{
		label: 'EVERYONE STARES',
		time: 'midday',
		cam: {p: [6, 2.2, 15], t: [0, 1.4, 0], fov: 55},
		scene: (f, frame) => (
			<>
				<Street time="midday" frame={frame} moment={{mode: 'stare', at: frame - f + 25, src: [0, 0, 1]}} nearLife />
				<ChewbertActor m={goatStill([0, 0, 1], 0)} frame={frame} />
			</>
		),
	},
];
export const STREETS_SHOWCASE_FRAMES = PER * CARDS.length;

const lerp = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	const c = CARDS[i]!;
	const t = ease.inOut(f / PER);
	const pushed: Cam = {...c.cam, p: lerp(c.cam.p, c.cam.t, 0.06 * t)};
	const fx = c.camFx ? c.camFx(pushed, f) : pushed;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Stage3D width={1080} height={1920} camera={{position: fx.p, target: fx.t, fov: fx.fov}} look="day" sky={SKY_FOG[c.time]} ground="#9C9890" grade={cityGrade(c.time)} lighting="shot" haze={c.time === 'night' ? 0.25 : 0.35} far={800}>
				{c.scene(f, frame)}
				{i === 10 ? null : <Character {...HERO} position={[-3.2, 0.15, 7.6]} facing={0.4} pose={POSES.stand} expression="neutral" blink={frame % 80 < 3} />}
			</Stage3D>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 104, color: '#FFD400', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 #000'}}>{c.label}</div>
		</AbsoluteFill>
	);
};

export const StreetsShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
