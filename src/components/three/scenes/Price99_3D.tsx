/**
 * FICTIONAL 3D comedy: Money Mistakes "Why Do Prices Always End in 99?" Made-up characters and stores only.
 * Chewbert eats price tags, then the shelf, then the store; the stores strike a deal (one cent per price = the 99);
 * every cashier feeds him the change; he is rich; he eats your receipt (you forget the answer), so tomorrow you walk in
 * and notice that... The last frame IS frame 0 (Chewbert's bite on the $5.00 tag). Keyed to samples/price99/timeline.json.
 * Background gags: a pig in a shopping cart, a man smiling behind a "50% OFF EVERYTHING" sign while the store is
 * eaten, a second goat riding the checkout belt.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose, person, type Expression} from '../kit/Characters3D';
import {B, tm, tileTex} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Goat} from '../kit/BuyLow3D';
import {Sign} from '../kit/Buildings3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, type Motion} from '../kit/Motion3D';
import {Debris, MoneyBurst} from '../kit/Physics3D';
import {ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'round', 'eat', 'deal', 'change', 'rich', 'fact', 'receipt'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;
/** Shared timing for the 3D scene and the 2D overlays (counter). */
export const phases = (tl: Timeline) => {
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const last = tl.end - 1;
	return {
		at,
		last,
		deal: at('deal', 'cent'),
		change0: cueOf(tl, 'change'),
		rich: at('rich', 'billion'),
		eatsReceipt: at('receipt', 'eats'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const G = 9.8;

const SHELF_Z = -1.6;
const TAG_X = [0, -0.9, -1.8, -2.7, -3.6, -4.5, -5.4, -6.3, -7.2, -8.1];
const CH_Z = -0.72;
const YOU_AT: Vec3 = [-0.62, 0, 0.5];

/* ───────────── store ───────────── */
const BOX_COLS = ['#E23B2E', '#F5C518', '#3E7CB1', '#5B8C5A', '#8E5BA8', '#E07B39'];
const ShelfUnit: React.FC<{x: number}> = ({x}) => (
	<group position={[x, 0, SHELF_Z]}>
		<B p={[-0.88, 1.0, 0]} s={[0.06, 2.0, 0.7]} c="#6F7F95" />
		<B p={[0.88, 1.0, 0]} s={[0.06, 2.0, 0.7]} c="#6F7F95" />
		<B p={[0, 1.0, -0.33]} s={[1.8, 2.0, 0.04]} c="#55657B" />
		{[0.28, 0.9, 1.5].map((y, r) => (
			<group key={y}>
				<B p={[0, y, 0]} s={[1.8, 0.05, 0.7]} c="#A9B6C7" />
				{Array.from({length: 4}, (_, i) => <B key={i} p={[-0.65 + i * 0.43, y + 0.19, -0.05]} s={[0.34, 0.33, 0.22]} c={BOX_COLS[(i + r * 2 + Math.round(x)) % BOX_COLS.length]!} />)}
			</group>
		))}
	</group>
);
const Tag: React.FC<{x: number; text: string; bite?: boolean}> = ({x, text, bite = false}) => (
	<group position={[x, 0.78, SHELF_Z + 0.37]}>
		<B p={[0, 0, -0.005]} s={[0.56, 0.26, 0.01]} c="#FFF7D6" shadow={false} />
		<Sign p={[0, 0, 0.002]} w={0.52} h={0.22} text={text} opts={{fg: '#B3122E', bg: 'transparent', face: 'sans', weight: 900}} res={120} />
		{bite ? <mesh position={[0.25, 0.1, 0.01]}><circleGeometry args={[0.1, 10]} /><meshBasicMaterial color="#DDE1E6" /></mesh> : null}
	</group>
);
const StoreShell: React.FC<{floorMat: THREE_MAT}> = ({floorMat}) => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} material={floorMat} receiveShadow><planeGeometry args={[34, 20]} /></mesh>
		<B p={[0, 2.6, -6]} s={[34, 5.2, 0.3]} c="#E8C77F" />
		{[-15, 15].map((x) => <B key={x} p={[x, 2.6, -1]} s={[0.3, 5.2, 10]} c="#EBD5A8" />)}
		{[-11, -9, -7.2].map((x) => <B key={x} p={[x, 1.2, -5.2]} s={[1.6, 2.4, 0.5]} c={x < -8 ? '#C0392B' : '#3E7CB1'} />)}
	</group>
);
type THREE_MAT = import('three').Material;

const PigCart: React.FC = () => (
	<group>
		<B p={[0, 0.55, 0]} s={[0.9, 0.5, 0.6]} c="#B9BEC4" />
		<B p={[-0.5, 1.0, 0]} s={[0.05, 0.5, 0.6]} c="#8A949E" />
		{[-0.35, 0.35].map((x) => <mesh key={x} position={[x, 0.15, 0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.11, 0.11, 0.06, 8]} /><meshStandardMaterial color="#111" /></mesh>)}
		{/* the pig, sitting up in the child seat, looking at us */}
		<group position={[0.05, 1.0, 0]}>
			<mesh scale={[1, 1.15, 0.9]}><icosahedronGeometry args={[0.24, 0]} /><meshStandardMaterial color="#F4A6B8" flatShading /></mesh>
			<mesh position={[0, 0.3, 0.1]}><icosahedronGeometry args={[0.17, 0]} /><meshStandardMaterial color="#F4A6B8" flatShading /></mesh>
			<mesh position={[0, 0.27, 0.27]}><boxGeometry args={[0.14, 0.1, 0.07]} /><meshStandardMaterial color="#E58A9F" flatShading /></mesh>
			{[-0.07, 0.07].map((x) => <mesh key={x} position={[x, 0.36, 0.22]}><sphereGeometry args={[0.025, 6, 5]} /><meshStandardMaterial color="#111" /></mesh>)}
			{[-0.11, 0.11].map((x) => <B key={x} p={[x, 0.46, 0.04]} s={[0.07, 0.1, 0.03]} c="#E58A9F" shadow={false} />)}
		</group>
	</group>
);
const Coin: React.FC<{s?: number}> = ({s = 1}) => (
	<mesh scale={s} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.018, 10]} /><meshStandardMaterial color="#D9962E" metalness={0.6} roughness={0.35} /></mesh>
);
const Shades: React.FC = () => (
	<group position={[0, 0.8, 0.5]}>
		<B p={[0, 0, 0]} s={[0.4, 0.035, 0.04]} c="#0A0A0A" shadow={false} />
		{[-0.1, 0.1].map((x) => <B key={x} p={[x, -0.01, 0.01]} s={[0.15, 0.09, 0.03]} c="#0A0A0A" shadow={false} />)}
	</group>
);
const GoatMan = person('suitsign');
const SaleSign: React.FC = () => (
	<group>
		<B p={[0, 0.9, 0]} s={[0.06, 1.8, 0.06]} c="#8A5A2B" />
		<B p={[0, 1.95, 0]} s={[1.4, 0.7, 0.05]} c="#FFE04A" />
		<group position={[0, 1.95, 0.03]}><Sign w={1.3} h={0.6} text="50% OFF EVERYTHING" opts={{fg: '#B3122E', bg: 'transparent', face: 'sans', weight: 900}} res={130} /></group>
	</group>
);

const CH_HOOK: Vec3 = [0, 0, CH_Z];
const hookCam = (fr: number): Cam => {
	const k = clamp01((fr + 6) / 60);
	return cam([1.45 - 0.15 * k, 1.4, 3.5 - 0.25 * k], [-0.3, 0.3, -0.8], 54);
};

export const Price99_3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const P = phases(tl);
	const cues = shotCues(tl);
	const fr = P.mapFrame(frame);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const at = P.at;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9)) * 0.6;
	const floorMat = React.useMemo(() => tm('storefloor', tileTex('#C9D6C2', '#9FB59A', '#6E8368', 20, 12), 0.55), []);

	let camera: Cam = hookCam(0);
	let place: 'store' | 'checkout' | 'throne' = 'store';
	let storeAlive = true;
	let shelfAlive = true;
	let tagsEaten = 0; // how many of TAG_X are gone
	let tagText = '$5.00';
	let tagBite = false;
	let showYou = false;
	let you: Motion = {position: YOU_AT, facing: 0.5, pose: POSES.holdMoney};
	let yourExpr: Expression = 'neutral';
	let leftHand: React.ReactNode;
	let chew: {pos: Vec3; facing: number; scale: number; chewing: boolean; face?: 'smug' | 'neutral' | 'chew' | 'shocked'; shades?: boolean; walk?: number} = {pos: CH_HOOK, facing: Math.PI, scale: 1, chewing: true};
	const extra: React.ReactNode[] = [];
	const cerealBox = <group position={[0.02, 0.0, 0.08]} rotation={[0.1, 0.3, 0]}><B p={[0, 0, 0]} s={[0.26, 0.36, 0.1]} c="#E23B2E" /><B p={[0, 0.04, 0.052]} s={[0.2, 0.14, 0.005]} c="#FFE04A" shadow={false} /></group>;

	const eatTagT = at('eat', 'tag');
	const shelfT = at('eat', 'shelf');
	const storeT = at('eat', 'store');

	if (shot === 'hook') {
		showYou = true;
		const bite = fr >= -1;
		tagBite = bite;
		tagText = fr >= 12 ? '$4.99' : '$5.00';
		tagsEaten = 0;
		const lunge = Math.max(0, -fr) / 6;
		chew = {pos: [0, 0, CH_Z - 0.18 * lunge], facing: Math.PI, scale: 1, chewing: fr >= -1, face: fr >= -1 ? 'chew' : 'neutral'};
		leftHand = cerealBox;
		camera = hookCam(fr);
		extra.push(<Debris key="crumbs" center={[0, 0.86, SHELF_Z + 0.55]} n={10} frame={fr} at={-3} opts={{speed: 1.4, up: 1.6, radius: 0.025, seed: 'crumb'}} piece={() => <B p={[0, 0, 0]} s={[0.03, 0.03, 0.02]} c="#FFF7D6" shadow={false} />} />);
	} else if (shot === 'round') {
		const k = clamp01((fr - cues.round) / Math.max(1, cues.eat - cues.round));
		const x = -9 * ease.out(k) * 0.9 - 0.3 * k;
		const cx = Math.max(-8.4, x);
		tagsEaten = TAG_X.filter((tx) => cx < tx + 0.35).length;
		tagText = '$4.99';
		chew = {pos: [cx, 0, CH_Z], facing: Math.PI, scale: 1, chewing: true, walk: fr * 0.7};
		camera = cam([cx + 1.8, 1.6, 2.6], [cx - 0.5, 0.75, -1.0], 54);
		camera = handheld(camera, fr, 1.2, 5);
		for (let i = 0; i < TAG_X.length; i++) {
			const tx = TAG_X[i]!;
			const eatF = cues.round + Math.round(((tx / -9) / 0.9) * (cues.eat - cues.round) * 0.5);
			extra.push(<Debris key={`c${i}`} center={[tx, 0.82, SHELF_Z + 0.5]} n={6} frame={fr} at={eatF} opts={{speed: 1.2, up: 1.4, radius: 0.025, seed: `c${i}`}} piece={() => <B p={[0, 0, 0]} s={[0.03, 0.03, 0.02]} c="#FFF7D6" shadow={false} />} />);
		}
	} else if (shot === 'eat') {
		tagsEaten = 0;
		tagText = '$5.00';
		storeAlive = fr < storeT;
		shelfAlive = fr < shelfT;
		const grow = 1 + 0.3 * (fr >= eatTagT ? 1 : 0) + 0.4 * (fr >= shelfT ? 1 : 0) + 0.5 * (fr >= storeT ? 1 : 0);
		const eatenTag = fr >= eatTagT;
		tagsEaten = eatenTag ? 1 : 0;
		tagText = '$5.00';
		chew = {pos: [0, 0, CH_Z], facing: Math.PI, scale: 1 + 0.25 * (eatenTag ? 1 : 0) + 0.3 * (fr >= shelfT ? 1 : 0) + 0.45 * (fr >= storeT ? 1 : 0), chewing: true};
		void grow;
		if (fr >= shelfT) extra.push(<Debris key="shelfd" center={[0, 1.0, SHELF_Z]} n={26} frame={fr} at={shelfT} opts={{speed: 4.2, up: 4, radius: 0.5, seed: 'shelf'}} piece={(i) => <B p={[0, 0, 0]} s={[0.3, 0.33, 0.2]} c={BOX_COLS[i % BOX_COLS.length]!} />} />);
		if (fr >= storeT) extra.push(<Debris key="stored" center={[0, 1.6, -3]} n={34} frame={fr} at={storeT} opts={{speed: 7, up: 6, radius: 3, seed: 'store'}} piece={(i) => <B p={[0, 0, 0]} s={[0.7, 0.5, 0.2]} c={i % 2 ? '#F2E3C6' : '#2F7D5B'} />} />);
		const close = cam([1.5, 1.15, 2.2], [0, 0.85, -0.8], 46);
		const wide = cam([5.5, 3.6, 13], [0.5, 1.2, -1.5], 54);
		camera = fr < storeT ? close : mixCam(close, wide, sm((fr - storeT) / 7));
		if (fr >= shelfT && fr < storeT) camera = impact(camera, fr, shelfT, 0.9, 10);
		if (fr >= storeT) camera = impact(camera, fr, storeT, 1.4, 14);
		camera = handheld(camera, fr, 0.8, 7);
	} else if (shot === 'deal') {
		storeAlive = false;
		const shake = Math.sin(fr * 0.6) * 0.06;
		const dealT = at('deal', 'deal');
		const hand = fr >= dealT - 6 && fr < dealT + 24;
		extra.push(
			<group key="mgr">
				<Actor {...person('manager99')} outfit="businessperson" m={{position: [-0.9, 0, 0], facing: Math.PI / 2, pose: hand ? POSES.give : POSES.stand}} expression="smug" />
				<group position={[0.0, 0.0, 0.0]}>
					<B p={[0, 0.35, -0.9]} s={[0.4, 0.7, 0.4]} c="#E8E2D4" />
					<group position={[0, 0.95, -0.9]}><Coin s={1.3} /></group>
					<B p={[0, 1.3, -0.9]} s={[0.05, 1.2, 0.05]} c="#8A5A2B" /><group position={[0, 2.0, -0.9]}><B p={[0, 0, 0]} s={[0.9, 0.4, 0.05]} c="#FFF7D6" /><Sign p={[0, 0, 0.03]} w={0.8} h={0.32} text={fr >= at('deal', 'cent') ? '$4.99' : '$5.00'} opts={{fg: '#B3122E', bg: 'transparent', face: 'sans', weight: 900}} res={120} /></group>
				</group>
			</group>,
		);
		chew = {pos: [0.9, shake * 0, 0.0], facing: -Math.PI / 2, scale: 1.6, chewing: true, face: 'smug'};
		camera = mixCam(cam([0.4, 1.3, 6.4], [-0.1, 0.75, 0], 50), cam([0.2, 1.2, 5.2], [-0.1, 0.8, 0], 44), sm((fr - cues.deal) / 60));
	} else if (shot === 'change') {
		place = 'checkout';
		const v = Math.floor((fr - cues.change) / 16) % 4;
		const t0 = cues.change + 16 * Math.floor((fr - cues.change) / 16);
		const cams: Cam[] = [cam([1.4, 1.7, 4.2], [0.3, 1.0, 0], 50), cam([-1.2, 2.0, 3.8], [0.3, 0.9, 0], 48), cam([0.4, 1.3, 4.0], [0.3, 1.1, 0], 46), cam([2.2, 2.4, 3.4], [0.2, 0.9, 0], 48)];
		camera = cams[v]!;
		extra.push(<group key="cashier"><Actor {...person(`cashier99${v}`)} outfit="worker" m={{position: [1.15, 0, -0.1], facing: -Math.PI / 2, pose: POSES.give}} expression={v % 2 ? 'smug' : 'neutral'} /></group>);
		for (let i = 0; i < 3; i++) {
			const ct = t0 + i * 5;
			const u = clamp01((fr - ct) / 7);
			if (fr >= ct && u < 1) extra.push(<group key={`coin${i}`} position={[0.6 - 0.75 * u, 1.45 - 0.2 * u + Math.sin(Math.PI * u) * 0.12, -0.1]} rotation={[0, 0, fr * 0.6]}><Coin s={1.4} /></group>);
		}
		chew = {pos: [-0.1, 1.0, -0.1], facing: Math.PI / 2, scale: 0.7 + 0.1 * v, chewing: true};
		if (v === 1) extra.push(<group key="beltgoat" position={[-0.8, 1.02, 0.3]} rotation={[0, 0.4, 0]} scale={0.45}><Goat frame={fr} face="shocked" /></group>);
	} else if (shot === 'rich') {
		place = 'throne';
		const a = (fr - cues.rich) * 0.012;
		camera = cam([Math.sin(a) * 4.2, 1.9, Math.cos(a) * 4.2 + 0.2], [0, 1.6, 0], 46);
		chew = {pos: [0, 1.55, 0], facing: 0, scale: 0.9, chewing: false, face: 'smug', shades: true};
		extra.push(<MoneyBurst key="mb" center={[0, 3.2, 0]} frame={fr} at={P.rich - 2} power={1.1} bills={20} coins={30} scale={1.6} ground={0} seed="rich" />);
	} else if (shot === 'fact') {
		showYou = true;
		tagsEaten = 0;
		tagText = '$4.99';
		leftHand = cerealBox;
		you = {position: YOU_AT, facing: 0.5, pose: POSES.holdMoney};
		yourExpr = 'neutral';
		const k = clamp01((fr - cues.fact) / Math.max(1, cues.receipt - cues.fact));
		chew = {pos: [0.35, 0, -0.3], facing: 0.5, scale: 1, chewing: false, face: 'smug', shades: true};
		camera = mixCam(cam([1.8, 1.45, 4.6], [-0.3, 0.55, -0.3], 56), cam([1.5, 1.35, 4.0], [-0.3, 0.55, -0.3], 52), sm(k));
	} else {
		/* receipt: he eats it; you reset; the camera glides into the frame-0 shot */
		showYou = true;
		const eatsT = P.eatsReceipt;
		const endCut = tl.end - 1 - PRE;
		tagText = '$5.00';
		const u = clamp01((fr - eatsT) / Math.max(1, endCut - eatsT));
		const cpos: Vec3 = [0.35 * (1 - sm(u)), 0, -0.3 + (CH_Z - (-0.3)) * sm(u) - 0.18 * Math.max(0, u - 0.9) * 10];
		const facing = 0.5 + (Math.PI - 0.5) * sm(u);
		chew = {pos: [cpos[0], 0, Math.min(cpos[2], CH_Z)], facing, scale: 1, chewing: fr >= eatsT, face: fr >= eatsT ? 'chew' : 'smug'};
		you = {position: YOU_AT, facing: 0.5, pose: POSES.holdMoney};
		yourExpr = fr >= eatsT + 6 ? 'neutral' : 'shocked';
		leftHand = cerealBox;
		const fly = clamp01((fr - eatsT + 4) / 8);
		if (fr < eatsT + 4) extra.push(<group key="receipt" position={[-1.4 + (0.1 + 1.4) * ease.out(fly), 0.95 + 0.1 * Math.sin(Math.PI * fly), 0.3 - 0.7 * ease.out(fly)]} rotation={[0.3, 0.4, 0.2]}><B p={[0, 0, 0]} s={[0.12, 0.2, 0.01]} c="#FFFFFF" shadow={false} /></group>);
		const fromCam = cam([1.8, 1.45, 4.6], [-0.3, 0.55, -0.3], 56);
		camera = mixCam(fromCam, hookCam(-PRE), sm((fr - eatsT) / Math.max(1, endCut - eatsT)));
	}
	camera = shot === 'round' ? camera : handheld(camera, fr, 0.5, 3);

	const showStoreShell = place === 'store' && storeAlive;
	const rowX = [-9, -7.2, -5.4, -3.6, -1.8, 1.8, 3.6, 5.4, 7.2, 9];
	const goatMouthShades = chew.shades;
	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} look="day" lowPoly dim={0.75} floor={0} sky="#BFE3F2" ground="#7DAF6A" fogNear={80} fogFar={400} far={500} avoid={false}>
			{/* ground outside the store, always */}
			{place === 'store' ? (
				<group>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[300, 300]} /><meshStandardMaterial color="#7DAF6A" /></mesh>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 6]} receiveShadow><planeGeometry args={[40, 8]} /><meshStandardMaterial color="#4A4E56" /></mesh>
				</group>
			) : null}
			{showStoreShell ? (
				<group>
					<StoreShell floorMat={floorMat} />
					{rowX.map((x) => <ShelfUnit key={x} x={x} />)}
				</group>
			) : null}
			{place === 'store' && shelfAlive && storeAlive ? <ShelfUnit x={0} /> : null}
			{place === 'store' && storeAlive ? TAG_X.map((tx, i) => (i < tagsEaten ? null : <Tag key={i} x={tx} text={i === 0 ? tagText : '$5.00'} bite={i === 0 && tagBite} />)) : null}
			{place === 'store' && storeAlive ? (
				<group position={[3.0, 0, -0.1]} rotation={[0, -0.4, 0]}>
					<Actor {...person('shopper99')} m={{position: [-0.9, 0, 0], facing: 0.3, pose: POSES.stand}} expression="neutral" />
					<PigCart />
				</group>
			) : null}
			{place === 'store' && !storeAlive ? (
				<group>
					<group position={[3.0, 0, -0.1]} rotation={[0, -0.4, 0]}><PigCart /></group>
					<group position={[4.4, 0, 1.6]} rotation={[0, -0.5, 0]}>
						<Actor {...GoatMan} outfit="businessperson" m={{position: [0, 0, 0], facing: 0, pose: POSES.stand}} expression="happy" />
						<group position={[0.7, 0, 0.1]}><SaleSign /></group>
					</group>
				</group>
			) : null}
			{place === 'checkout' ? (
				<group>
					<mesh rotation={[-Math.PI / 2, 0, 0]} material={floorMat}><planeGeometry args={[30, 20]} /></mesh>
					<B p={[0, 3, -4]} s={[30, 6, 0.3]} c="#F2E3C6" />
					<B p={[0.3, 0.5, -0.1]} s={[2.8, 1.0, 0.9]} c="#3E7CB1" />
					<B p={[0.3, 1.02, -0.1]} s={[2.9, 0.05, 1.0]} c="#E8E2D4" />
					<B p={[1.2, 1.3, -0.3]} s={[0.5, 0.45, 0.4]} c="#2B2F36" />
					<B p={[-0.2, 1.05, 0.28]} s={[1.6, 0.04, 0.3]} c="#111111" shadow={false} />
				</group>
			) : null}
			{place === 'throne' ? (
				<group>
					<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#F4D58D" /></mesh>
					{Array.from({length: 70}, (_, i) => {
						const a = (i * 2.399) % (Math.PI * 2);
						const lvl = Math.floor(i / 14);
						const rad = (1.7 - lvl * 0.3) * (0.4 + ((i * 7) % 10) / 14);
						return <group key={i} position={[Math.cos(a) * rad, 0.1 + lvl * 0.3, Math.sin(a) * rad]} rotation={[0.4 * Math.sin(i), a, 0.3 * Math.cos(i)]}><Coin s={2.6} /></group>;
					})}
					<B p={[0, 1.5, -0.7]} s={[1.5, 2.6, 0.2]} c="#E0A73A" />
				</group>
			) : null}
			<group position={chew.pos} rotation={[0, chew.facing, 0]} scale={chew.scale}>
				<Chewbert frame={fr} chewing={chew.chewing} face={chew.face} walk={chew.walk} />
				{goatMouthShades ? <Shades /> : null}
			</group>
			{showYou ? <Actor {...HERO} m={you} expression={yourExpr} blink={blink} talk={mouth} leftHand={leftHand} /> : null}
			{extra}
		</Stage3D>
	);
};
