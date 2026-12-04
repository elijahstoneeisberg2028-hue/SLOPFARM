/**
 * ILLUSTRATIVE 3D story: "Your friend just made 50% in 90 days" — how a Ponzi scheme works,
 * told as nine shots in one world. Timing comes from the narration (cue frames per line).
 *
 *   hook      close-up: the friend, money raining (the composition puts a giant "+50%" over it from frame 0)
 *   pitch     over YOUR shoulder: the friend points at you            ("YOU" label)
 *   operator  the man running it beside the open, EMPTY investments safe
 *   flow      wide: your money → the pile → straight to the earlier investors
 *   profit    the friend cheers ("profit"); new people walk in
 *   rehook    everyone pays in; the pile grows
 *   slows     newcomers stop and leave, lights dim, the pile drains
 *   collapse  the fund caves in, alarm, "$0", operator flees, "-100%" over you
 *   sting     the hook's close-up again; the giant "+50%" turns into YOUR MONEY   (loops to frame 0)
 *
 * Generic figures; nothing here is data.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {color} from '../../../design/tokens';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, runPose, walkPose, type Expression, type Outfit, type Pose} from '../kit/Characters3D';
import {Bank, House, Shop, Skyscraper} from '../kit/Buildings3D';
import {Banknote, CashPile, MoneyFlow, MoneyRain, Safe} from '../kit/Money3D';
import {MAT, ease, labelTexture, lerp, span, type Vec3} from '../kit/materials';

export const STORY_SHOTS = ['hook', 'pitch', 'operator', 'flow', 'profit', 'rehook', 'slows', 'collapse', 'sting'] as const;
export type StoryShot = (typeof STORY_SHOTS)[number];
/** Start frame of every shot, plus the last frame (`end`). */
export type StoryCues = Record<StoryShot | 'end', number>;

// ── world layout (metres; camera side is +Z) ──
const BANK_Z = -5.4;
const OP: Vec3 = [-0.8, 0, -1.1];
const SAFE: Vec3 = [-1.95, 0, -1.4];
const PILE: Vec3 = [0.85, 0, -1.0];
const PLINTH_H = 0.5;
const FRIEND: Vec3 = [1.15, PLINTH_H, -2.6];
const OTHER: Vec3 = [-0.95, PLINTH_H, -2.7];
const YOU: Vec3 = [0.05, 0, 1.0];
const YOU_FACING = Math.atan2(PILE[0] - YOU[0], PILE[2] - YOU[2]);
const NEWCOMERS: Array<{to: Vec3; outfit: Outfit}> = [
	{to: [-2.4, 0, 1.7], outfit: 'investor'},
	{to: [2.35, 0, 1.6], outfit: 'worker'},
	{to: [-1.3, 0, 2.5], outfit: 'businessperson'},
	{to: [1.35, 0, 2.45], outfit: 'generic'},
	{to: [-0.55, 0, 3.4], outfit: 'worker'},
	{to: [0.75, 0, 3.5], outfit: 'investor'},
];
const UNIT = 0.05; // pile level per note
const FLIGHT = 22;
const WALK = 64;

const handOf = (pos: Vec3, facing: number, reach = 0.5, height = 1.2): Vec3 => [pos[0] + Math.sin(facing) * reach, pos[1] + height, pos[2] + Math.cos(facing) * reach];
const faceTo = (from: Vec3, to: Vec3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

type Transfer = {from: Vec3; to: 'pile' | 'friend' | 'other'; start: number; count: number; interval: number};

const buildTransfers = (c: StoryCues): Transfer[] => {
	const t: Transfer[] = [];
	// your money in, then straight out to the people who joined before you
	t.push({from: handOf(YOU, YOU_FACING), to: 'pile', start: c.flow + 6, count: 4, interval: 6});
	t.push({from: PILE, to: 'friend', start: c.flow + 40, count: 2, interval: 6});
	t.push({from: PILE, to: 'other', start: c.flow + 46, count: 2, interval: 6});
	// everyone pays in while the early investors keep getting "paid"
	NEWCOMERS.forEach((n, i) => {
		const f = faceTo(n.to, PILE);
		t.push({from: handOf(n.to, f), to: 'pile', start: c.rehook + 2 + i * 6, count: 4, interval: 9});
	});
	t.push({from: PILE, to: 'friend', start: c.rehook + 30, count: 3, interval: 14});
	t.push({from: PILE, to: 'other', start: c.rehook + 37, count: 3, interval: 14});
	// then nothing comes in, but the payouts continue until the pile is empty
	const before = levelOf(t, c.slows + 2);
	const drain = Math.round(before / UNIT);
	const window = Math.max(12, c.collapse - c.slows - 8);
	for (let k = 0; k < drain; k++) t.push({from: PILE, to: k % 2 ? 'other' : 'friend', start: c.slows + 4 + Math.round((k * window) / Math.max(1, drain)), count: 1, interval: 1});
	return t;
};

function levelOf(t: Transfer[], frame: number) {
	let l = 0;
	for (const x of t)
		for (let k = 0; k < x.count; k++) {
			const at = x.start + k * x.interval;
			if (x.to === 'pile') l += UNIT * span(frame, at + FLIGHT - 3, 4);
			else l -= UNIT * span(frame, at, 3);
		}
	return Math.max(0, Math.min(1, l));
}

/** Flat label that always faces the camera. */
const Label: React.FC<{text: string; at: Vec3; cam: Vec3; width: number; fg: string; opacity: number; face?: 'serif' | 'sans' | 'mono'; italic?: boolean; scale?: number; plate?: boolean}> = ({text, at, cam, width, fg, opacity, face = 'sans', italic, scale = 1, plate}) => {
	const rot = useMemo(() => {
		const o = new THREE.Object3D();
		o.position.set(...at);
		o.lookAt(...cam);
		return o.rotation;
	}, [at, cam]);
	if (opacity <= 0.01) return null;
	return (
		<mesh position={at} rotation={rot} scale={Math.max(0.001, scale)}>
			<planeGeometry args={[width, width / 4]} />
			<meshBasicMaterial map={labelTexture(text, {fg, face, italic, weight: face === 'mono' ? 600 : 800, w: 1024, h: 256, size: Math.min(150, Math.floor(940 / (text.length * 0.7))), ...(plate ? {bg: 'rgba(10,10,11,0.82)', border: color.gold} : {})})} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
		</mesh>
	);
};

/** The little town the fund sits in: a street of shops and a house either side, towers behind. */
const Town: React.FC<{frame: number; dim: number; closed: boolean}> = ({frame, dim, closed}) => (
	<group>
		{/* pavement along the street */}
		<mesh position={[0, 0.03, -5.4]} receiveShadow material={MAT.stoneDark}>
			<boxGeometry args={[18, 0.06, 2.8]} />
		</mesh>
		<mesh position={[0, 0.062, -3.98]} material={MAT.goldDeep}>
			<boxGeometry args={[18, 0.006, 0.05]} />
		</mesh>
		{/* neighbours */}
		<group position={[-3.45, 0.06, -5.1]} rotation={[0, 0.12, 0]} scale={1.5}>
			<Shop sign="COFFEE" closed={closed} frame={frame} />
		</group>
		<group position={[3.35, 0.06, -5.1]} rotation={[0, -0.12, 0]} scale={1.6}>
			<House lightsOn={0.8 * dim} frame={frame} />
		</group>
		<group position={[-6.1, 0.06, -4.4]} rotation={[0, 0.35, 0]} scale={1.5}>
			<House lightsOn={0.6 * dim} frame={frame} />
		</group>
		<group position={[6.0, 0.06, -4.3]} rotation={[0, -0.35, 0]} scale={1.5}>
			<Shop sign="MARKET" closed={closed} frame={frame} />
		</group>
		{/* street lamps */}
		{[-2.35, 2.35, -5.0, 5.0].map((x) => (
			<group key={x} position={[x, 0, -3.85]}>
				<mesh position={[0, 1.2, 0]} castShadow material={MAT.graphite}>
					<cylinderGeometry args={[0.035, 0.05, 2.4, 10]} />
				</mesh>
				<mesh position={[0, 2.45, 0]} material={dim > 0.8 ? MAT.goldGlow : MAT.goldDeep}>
					<sphereGeometry args={[0.12, 16, 12]} />
				</mesh>
			</group>
		))}
		{/* skyline */}
		{[
			{p: [-5.2, 0, -16], h: 5.6},
			{p: [-2.2, 0, -17.5], h: 7.0},
			{p: [1.2, 0, -16.5], h: 5.0},
			{p: [4.4, 0, -17], h: 6.4},
			{p: [-0.6, 0, -20], h: 8.2},
			{p: [7.2, 0, -19.5], h: 6.8},
			{p: [-7.8, 0, -19], h: 6.2},
		].map((t, i) => (
			<group key={i} position={t.p as Vec3} scale={1.35}>
				<Skyscraper height={t.h} lights={0.3 * dim} frame={frame} seed={`town${i}`} />
			</group>
		))}
	</group>
);

const shotAt = (c: StoryCues, frame: number): StoryShot => STORY_SHOTS.reduce<StoryShot>((acc, s) => (frame >= c[s] ? s : acc), 'hook');

type Cam = {position: Vec3; target: Vec3; fov: number};
const mixCam = (a: Cam, b: Cam, t: number): Cam => ({
	position: [lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t)],
	target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
	fov: lerp(a.fov, b.fov, t),
});
/** Close-up on the friend (head to waist, tag above); `d` = distance (hook 5.9 → 5.5, sting 6.3 → 5.9 so its last frame meets frame 0). */
const portrait = (d: number): Cam => ({position: [FRIEND[0] + 0.6, 2.3, FRIEND[2] + d], target: [FRIEND[0] + 0.12, 1.93, FRIEND[2]], fov: 30});

export const PonziStory3D: React.FC<{width: number; height: number; cues: StoryCues; symbol?: string}> = ({width, height, cues: c, symbol = '$'}) => {
	const frame = useCurrentFrame();
	const transfers = useMemo(() => buildTransfers(c), [c]);
	const shot = shotAt(c, frame);
	const portraitShot = shot === 'hook' || shot === 'sting';
	const local = frame - c[shot];
	const len = (shot === 'sting' ? c.end : c[STORY_SHOTS[STORY_SHOTS.indexOf(shot) + 1]!]) - c[shot];
	const k = ease.inOut(Math.min(1, local / Math.max(1, len)));
	// The close-ups show the world as it was when the friend was being "paid" (the sting rewinds to the hook).
	const w = portraitShot ? c.profit + 24 : frame;
	const level = levelOf(transfers, w);

	// ── camera per shot ──
	let cam: Cam;
	let shakeAmt = 0;
	switch (shot) {
		case 'hook':
			cam = portrait(lerp(5.9, 5.5, k));
			break;
		case 'sting':
			cam = portrait(lerp(6.3, 5.9, k));
			break;
		case 'pitch':
			cam = mixCam({position: [1.6, 3.0, 6.8], target: [0.3, 1.2, -1.4], fov: 32}, {position: [1.45, 2.9, 6.3], target: [0.3, 1.25, -1.4], fov: 32}, k);
			break;
		case 'operator':
			cam = mixCam({position: [0.1, 2.6, 5.6], target: [-1.55, 1.1, -1.5], fov: 32}, {position: [-0.1, 2.4, 4.8], target: [-1.55, 1.0, -1.4], fov: 32}, k);
			break;
		case 'flow':
			cam = mixCam({position: [0.4, 8.3, 17.8], target: [-0.25, 0.4, -1.6], fov: 27}, {position: [0.2, 8.0, 17.0], target: [-0.25, 0.4, -1.5], fov: 27}, k);
			break;
		case 'profit':
			cam = mixCam({position: [0.2, 8.0, 17.0], target: [-0.25, 0.4, -1.5], fov: 27}, {position: [0, 7.4, 16.0], target: [-0.25, 0.5, -1.0], fov: 29}, k);
			break;
		case 'rehook':
			cam = mixCam({position: [2.0, 5.0, 10.5], target: [0.3, 1.1, -1.5], fov: 34}, {position: [1.8, 4.7, 9.6], target: [0.35, 1.1, -1.5], fov: 34}, k);
			break;
		case 'slows':
			cam = mixCam({position: [0, 5.4, 11.0], target: [-0.25, 0.7, -1.4], fov: 33}, {position: [0, 6.2, 12.6], target: [-0.25, 0.6, -1.5], fov: 32}, k);
			break;
		default: {
			cam = mixCam({position: [0, 7.8, 16.6], target: [-0.25, 0.4, -1.8], fov: 30}, {position: [0, 8.3, 17.6], target: [-0.25, 0.6, -2.0], fov: 30}, ease.out(Math.min(1, local / 50)));
			shakeAmt = Math.max(0, 1 - span(local, 6, 40)) * (local >= 6 ? 1 : 0);
		}
	}
	cam = {...cam, position: [cam.position[0] + Math.sin(frame * 2.3) * 0.12 * shakeAmt, cam.position[1] + Math.cos(frame * 3.1) * 0.08 * shakeAmt, cam.position[2]]};

	// ── world state ──
	const dry = portraitShot ? 0 : span(w, c.slows, 30);
	const collapsed = !portraitShot && w >= c.collapse;
	const cl = collapsed ? w - c.collapse : -1;
	const alarm = collapsed ? ease.out(span(cl, 4, 18)) * (0.75 + 0.25 * Math.sin(frame * 0.5)) : 0;
	const dim = 1 - 0.35 * dry;

	// operator
	const runT = collapsed ? span(cl, 22, 70) : 0;
	const opPos: Vec3 = [lerp(OP[0], 4.6, ease.in(runT)), 0, lerp(OP[2], -0.2, runT)];
	const paying = transfers.some((t) => t.to !== 'pile' && w >= t.start - 6 && w < t.start + (t.count - 1) * t.interval + 6);
	let opPose: Pose = POSES.smug;
	let opFacing = 0.25;
	let opExpr: Expression = 'smug';
	if (collapsed && cl >= 22) {
		opPose = runPose(frame * 0.55);
		opFacing = Math.PI / 2 + 0.45;
		opExpr = 'shocked';
	} else if (collapsed) {
		opPose = POSES.shocked;
		opExpr = 'shocked';
	} else if (w >= c.slows + 12) {
		opPose = mixPose(POSES.stand, POSES.worried, span(w, c.slows + 12, 12));
		opExpr = 'worried';
	} else if (paying) {
		opPose = POSES.give;
		opFacing = faceTo(OP, PILE);
	}

	// early investors (the friend is the one on the right)
	const early = [
		{pos: FRIEND, who: 'friend' as const, outfit: 'investor' as Outfit, accent: 'gold' as const},
		{pos: OTHER, who: 'other' as const, outfit: 'banker' as Outfit, accent: 'cream' as const},
	];

	// you
	const youGive = transfers[0]!;
	const youGiving = w >= youGive.start - 8 && w < youGive.start + youGive.count * youGive.interval + 2;
	const youPose: Pose = collapsed && cl >= 10 ? POSES.panic : youGiving ? POSES.give : POSES.stand;
	const youFacing = collapsed && cl >= 10 ? lerp(YOU_FACING, 0.15, ease.inOut(span(cl, 10, 14))) : YOU_FACING;
	const youExpr: Expression = collapsed ? 'shocked' : w >= c.slows + 10 ? 'worried' : 'neutral';

	// labels
	const youLabel = !portraitShot && w >= c.pitch ? 1 : 0;
	const investLabel = !portraitShot && w >= c.operator - 4 ? 1 : 0;
	const emptyPop = !portraitShot && w >= c.operator ? ease.back(span(w, c.operator + 10, 14)) : 0;
	const profitPop = !portraitShot && w >= c.profit ? ease.back(span(w, c.profit + 6, 14)) * (1 - span(w, c.slows, 10)) : 0;
	const zeroPop = collapsed ? ease.back(span(cl, 0, 12)) : 0;
	const lossPop = collapsed ? ease.back(span(cl, 26, 12)) : 0;

	return (
		<Stage3D width={width} height={height} camera={cam} alarm={alarm} dim={dim} fogNear={portraitShot ? 9 : 17} fogFar={portraitShot ? 24 : 42}>
			<Town frame={frame} dim={dim} closed={collapsed} />
			{/* the "fund" building */}
			<group position={[0, 0, BANK_Z]}>
				<Bank build={1} collapse={collapsed ? ease.inOut(span(cl, 2, 70)) : 0} sign="THE FUND" frame={frame} lightsOn={0.9 * dim} />
			</group>

			{/* the "investments" safe: open, and empty */}
			<group position={SAFE} rotation={[0, 0.5, 0]}>
				<Safe open={0.85} contents={false} scale={2} symbol={symbol} />
			</group>
			<Label text="INVESTMENTS" at={[SAFE[0] + 0.2, 1.75, SAFE[2]]} cam={cam.position} width={1.2} fg={color.cream} opacity={investLabel} />
			<Label text="EMPTY" at={[SAFE[0] + 0.45, 1.0, SAFE[2] + 1.0]} cam={cam.position} width={1.1} fg={color.crimsonBright} face="mono" opacity={emptyPop > 0 ? 1 : 0} scale={emptyPop} />

			{/* the money pile everyone sees */}
			<group position={PILE} scale={1.35}>
				<CashPile level={level} showEmpty={w >= c.slows} symbol={symbol} />
			</group>
			<Label text={`${symbol}0`} at={[PILE[0], 1.8, PILE[2]]} cam={cam.position} width={2.2} fg={color.crimsonBright} face="mono" opacity={zeroPop > 0 ? 1 : 0} scale={zeroPop} />

			{/* operator */}
			<Character position={opPos} facing={opFacing} outfit="executive" accent="crimson" pose={opPose} expression={opExpr} />

			{/* early investors on plinths: paid first, with newer people's money */}
			{early.map((e, i) => {
				const mine = transfers.filter((t) => t.to === e.who);
				const paid = mine.some((t) => w >= t.start + FLIGHT - 2);
				const catching = mine.some((t) => w >= t.start + FLIGHT - 10 && w < t.start + (t.count - 1) * t.interval + FLIGHT + 8);
				let pose: Pose = POSES.stand;
				let expr: Expression = 'neutral';
				let facing = e.who === 'friend' ? -0.25 : 0.3;
				let hand: React.ReactNode = null;
				if (portraitShot && e.who === 'friend') {
					// close-ups: hook = celebrating; sting = holding the notes out to camera ("your money")
					facing = 0.1;
					expr = 'happy';
					pose = shot === 'hook' ? mixPose(POSES.holdMoney, POSES.cheer, 0.8 + 0.2 * Math.sin(frame * 0.25)) : mixPose(POSES.cheer, POSES.holdMoney, ease.inOut(span(local, 0, 16)));
					hand = <Banknote symbol={symbol} scale={2.2} />;
				} else if (collapsed && cl >= 8) {
					pose = POSES.panic;
					expr = 'shocked';
				} else if (w >= c.slows + 16) {
					pose = POSES.worried;
					expr = 'worried';
				} else if (e.who === 'friend' && shot === 'pitch') {
					pose = mixPose(POSES.stand, POSES.point, ease.out(span(local, 4, 10)));
					facing = faceTo(FRIEND, YOU);
					expr = 'happy';
				} else if (catching) {
					pose = POSES.holdMoney;
					expr = 'happy';
				} else if (paid) {
					pose = mixPose(POSES.stand, POSES.cheer, 0.55 + 0.45 * Math.sin(frame * 0.22 + i));
					expr = 'happy';
					hand = <Banknote symbol={symbol} scale={2} />;
				}
				return <Character key={e.who} position={e.pos} facing={facing} outfit={e.outfit} accent={e.accent} pose={pose} expression={expr} rightHand={hand} />;
			})}
			{early.map((e) => (
				<group key={`pl${e.who}`} position={[e.pos[0], 0, e.pos[2]]}>
					<mesh position={[0, PLINTH_H / 2, 0]} castShadow receiveShadow material={MAT.slate}>
						<boxGeometry args={[0.9, PLINTH_H, 0.9]} />
					</mesh>
					<mesh position={[0, PLINTH_H - 0.02, 0.452]} material={collapsed ? MAT.crimsonGlow : MAT.goldGlow}>
						<boxGeometry args={[0.9, 0.025, 0.006]} />
					</mesh>
				</group>
			))}
			<Label text="“PROFIT”" at={[FRIEND[0], FRIEND[1] + 2.35, FRIEND[2]]} cam={cam.position} width={1.6} fg={color.goldBright} face="serif" italic opacity={profitPop > 0.01 ? 1 : 0} scale={profitPop} />

			{/* you */}
			{portraitShot ? null : (
				<>
					<Character position={YOU} facing={youFacing} outfit="generic" accent="cream" pose={youPose} expression={youExpr} rightHand={youGiving ? <Banknote symbol={symbol} scale={2} /> : null} />
					<Label text="YOU" at={[YOU[0], 2.2, YOU[2]]} cam={cam.position} width={0.8} fg={color.goldBright} opacity={youLabel} plate />
					<Label text="-100%" at={[YOU[0], 2.8, YOU[2]]} cam={cam.position} width={1.8} fg={color.crimsonBright} face="mono" opacity={lossPop > 0 ? 1 : 0} scale={lossPop} />
				</>
			)}

			{/* newcomers: walk in, pay in, then (it slows) turn and leave */}
			{portraitShot
				? null
				: NEWCOMERS.map((n, i) => {
						const startWalk = c.profit + 6 + i * 6;
						if (w < startWalk) return null;
						const from: Vec3 = [n.to[0] * 1.25, 0, n.to[2] + 6.5];
						const tin = ease.out(span(w, startWalk, WALK));
						const leave = ease.in(span(w, c.slows + 2 + i * 3, 55));
						const pos: Vec3 = [lerp(from[0], n.to[0], tin), 0, lerp(from[2], n.to[2], tin) + leave * 7];
						const walking = (tin > 0 && tin < 0.98) || leave > 0;
						const f = faceTo(n.to, PILE);
						const giving = transfers.some((t, j) => j === 4 + i && w >= t.start - 8 && w < t.start + (t.count - 1) * t.interval + 4);
						const facing = leave > 0 ? 0 : walking ? faceTo(from, n.to) : f;
						const pose = walking ? walkPose(w * 0.32 + i) : giving ? POSES.give : POSES.stand;
						const fade = 1 - span(w, c.slows + 24 + i * 3, 26);
						if (fade <= 0) return null;
						return <Character key={i} position={pos} facing={facing} outfit={n.outfit} pose={pose} expression={leave > 0 ? 'worried' : 'happy'} opacity={fade} rightHand={giving ? <Banknote symbol={symbol} scale={2} /> : null} />;
					})}

			{/* money in flight */}
			{portraitShot
				? null
				: transfers.map((t, j) => {
						const into = t.to === 'pile';
						const target = t.to === 'friend' ? FRIEND : OTHER;
						const from: Vec3 = into ? t.from : [PILE[0], 0.35 + levelOf(transfers, t.start - 1) * 1.3, PILE[2]];
						const to: Vec3 = into ? [PILE[0], 0.3 + levelOf(transfers, t.start + FLIGHT) * 1.3, PILE[2]] : handOf(target, faceTo(target, PILE), 0.4, 1.25);
						return <MoneyFlow key={j} from={from} to={to} frame={w} start={t.start} count={t.count} interval={t.interval} flight={FLIGHT} lift={into ? 1.1 : 1.6} symbol={symbol} scale={3.3} seed={j} />;
					})}

			{/* close-ups: money raining round the friend (already falling on frame 0) */}
			{portraitShot ? (
				<group position={[FRIEND[0], 0, FRIEND[2] + 0.4]}>
					<MoneyRain frame={local + 80} area={{width: 2.6, depth: 1.4, top: 3.4}} density={0.45} coins={0.15} symbol={symbol} scale={2.4} />
				</group>
			) : null}
		</Stage3D>
	);
};
