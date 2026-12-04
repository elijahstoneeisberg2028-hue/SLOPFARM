/**
 * ILLUSTRATIVE 3D scene: how a Ponzi scheme works (12 s, 360 frames at 30 fps).
 *   1. New investors walk up and hand money to the operator; "the fund" grows.
 *   2. Part of it flies to the early investors as fake "returns"; they cheer.
 *   3. New money dries up: the newcomers turn away, the lights dim, the fund drains.
 *   4. The fund hits zero: the building collapses, alarm light, the operator flees,
 *      the early investors panic.
 * Generic figures only; nothing here is data.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {color} from '../../../design/tokens';
import {Stage3D} from '../kit/Stage3D';
import {Character, POSES, mixPose, runPose, walkPose, type Expression, type Pose} from '../kit/Characters3D';
import {Bank} from '../kit/Buildings3D';
import {CashPile, MoneyFlow, Banknote} from '../kit/Money3D';
import {MAT, ease, labelTexture, lerp, span, type Vec3} from '../kit/materials';

export const PONZI3D_FRAMES = 360;
/** Beat starts (frames): new money in, "returns", dries up, collapse. */
export const PONZI3D_BEATS = [0, 120, 215, 275] as const;
const [, B2, B3, B4] = PONZI3D_BEATS;

// Vertical layout for 9:16: money travels UP the frame — newcomers at the front (bottom of frame),
// operator and pile in the middle, early investors raised on plinths at the back, the "fund" behind.
const BANK_Z = -4.3;
const PILE: Vec3 = [0.85, 0, -1.0];
const OPERATOR: Vec3 = [-0.8, 0, -1.1];
const PLINTH_H = 0.5;
const EARLY: Array<{pos: Vec3; facing: number}> = [
	{pos: [-1.05, PLINTH_H, -2.5], facing: 0.35},
	{pos: [1.1, PLINTH_H, -2.5], facing: -0.35},
];
// New investors queue up in front of the operator.
const NEW: Array<{from: Vec3; to: Vec3; outfit: 'generic' | 'investor' | 'businessperson' | 'worker'; delay: number}> = [
	{from: [-2.5, 0, 2.5], to: [-1.9, 0, 0.35], outfit: 'investor', delay: 0},
	{from: [-0.3, 0, 2.9], to: [-0.05, 0, 0.75], outfit: 'businessperson', delay: 10},
	{from: [2.4, 0, 2.6], to: [1.75, 0, 0.4], outfit: 'worker', delay: 20},
];
const WALK_IN = 70;

// Money in: each new investor hands over notes in a few bursts.
const INFLOWS = NEW.flatMap((n, i) => [0, 1, 2].map((r) => ({who: i, at: n.delay + WALK_IN + 4 + r * 34 + i * 3}))).filter((f) => f.at < B3 - 20);
// "Returns" out: alternate early investors.
const OUTFLOWS = new Array(9).fill(0).map((_, k) => ({to: k % 2, at: B2 + 4 + k * 17}));
const FLIGHT = 24;
const IN_W = 0.11;
const OUT_W = (INFLOWS.length * IN_W) / OUTFLOWS.length;

const pileLevel = (frame: number) => {
	let l = 0;
	for (const f of INFLOWS) l += IN_W * span(frame, f.at + FLIGHT - 3, 4);
	for (const f of OUTFLOWS) l -= OUT_W * span(frame, f.at, 4);
	return Math.max(0, Math.min(1, l));
};

const handOf = (pos: Vec3, facing: number, reach = 0.55, height = 1.2): Vec3 => [pos[0] + Math.sin(facing) * reach, height, pos[2] + Math.cos(facing) * reach];

/** Floating flat label (always roughly faces the camera, which looks down the −Z axis). */
const Floating: React.FC<{text: string; position: Vec3; width: number; fg: string; opacity: number; face?: 'serif' | 'sans' | 'mono'; height?: number}> = ({text, position, width, fg, opacity, face = 'sans', height}) => {
	if (opacity <= 0.01) return null;
	const h = height ?? width / 4;
	return (
		<mesh position={position} rotation={[-0.25, 0, 0]}>
			<planeGeometry args={[width, h]} />
			<meshBasicMaterial map={labelTexture(text, {fg, face, weight: face === 'mono' ? 600 : 700, w: 1024, h: 256, size: 150})} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
		</mesh>
	);
};

export const Ponzi3D: React.FC<{width: number; height: number; symbol?: string}> = ({width, height, symbol = '$'}) => {
	const frame = useCurrentFrame();
	const level = pileLevel(frame);

	// camera: slow push in, then a shake and a slight pull back on the collapse
	const push = ease.inOut(span(frame, 0, B4));
	const pull = ease.out(span(frame, B4, 60));
	const shake = Math.max(0, 1 - span(frame, B4 + 6, 40)) * (frame >= B4 + 6 ? 1 : 0);
	const sx = Math.sin(frame * 2.3) * 0.12 * shake;
	const sy = Math.cos(frame * 3.1) * 0.08 * shake;
	// Framed (by projection) so the set sits between the header (y≈400) and the caption (y≈1240).
	const cam: Vec3 = [lerp(0.4, 0, push) + sx, lerp(8.3, 7.8, push) + lerp(0, 0.5, pull) + sy, lerp(17.8, 16.6, push) + lerp(0, 0.9, pull)];
	const target: Vec3 = [0, 0.2, -1.6];

	const dry = span(frame, B3, 30);
	const alarm = ease.out(span(frame, B4 + 4, 20)) * (0.75 + 0.25 * Math.sin(frame * 0.5));
	const dim = 1 - 0.35 * dry;

	// operator
	const opRun = span(frame, B4 + 22, 70);
	const opPos: Vec3 = [lerp(OPERATOR[0], 4.2, ease.in(opRun)), 0, lerp(OPERATOR[2], -0.2, opRun)];
	const giving = OUTFLOWS.some((o) => frame >= o.at - 8 && frame < o.at + 6);
	const opExpr: Expression = frame >= B4 ? 'shocked' : frame >= B3 + 10 ? 'worried' : frame >= 40 ? 'smug' : 'neutral';
	let opPose: Pose = POSES.stand;
	let opFacing = 0.2;
	if (frame >= B4 + 22) {
		opPose = runPose(frame * 0.55);
		opFacing = Math.PI / 2 + 0.5;
	} else if (frame >= B4) opPose = POSES.shocked;
	else if (frame >= B3 + 10) opPose = mixPose(POSES.stand, POSES.worried, span(frame, B3 + 10, 12));
	else if (giving) {
		opPose = POSES.give;
		opFacing = 1.2; // turns towards the pile
	} else if (frame >= B2) opPose = POSES.smug;
	else opPose = mixPose(POSES.stand, POSES.holdMoney, 0.4);

	return (
		<Stage3D width={width} height={height} camera={{position: cam, target, fov: 30}} alarm={alarm} dim={dim} fogNear={17} fogFar={34}>
			{/* the "fund" building */}
			<group position={[0, 0, BANK_Z]} scale={1.0}>
				<Bank build={1} collapse={ease.inOut(span(frame, B4 + 2, 70))} sign="THE FUND" frame={frame} lightsOn={0.9 * dim} />
			</group>

			{/* the fund's money pile */}
			<group position={PILE} scale={1.35}>
				<CashPile level={level} showEmpty={frame >= B3} symbol={symbol} />
			</group>
			<Floating text={`${symbol}0`} position={[PILE[0], 1.75, PILE[2]]} width={1.4} fg={color.crimsonBright} face="mono" opacity={ease.out(span(frame, B4 - 4, 12))} />

			{/* operator */}
			<Character position={opPos} facing={opFacing} outfit="executive" accent="crimson" pose={opPose} expression={opExpr} />

			{/* early investors */}
			{EARLY.map((e, i) => {
				const paid = OUTFLOWS.filter((o) => o.to === i && frame >= o.at + FLIGHT - 2).length;
				const catching = OUTFLOWS.some((o) => o.to === i && frame >= o.at + FLIGHT - 10 && frame < o.at + FLIGHT + 10);
				const expr: Expression = frame >= B4 + 8 ? 'shocked' : frame >= B3 + 40 ? 'worried' : paid > 0 ? 'happy' : 'neutral';
				const pose = frame >= B4 + 8 ? POSES.panic : catching ? POSES.holdMoney : paid > 0 ? mixPose(POSES.stand, POSES.cheer, 0.55 + 0.45 * Math.sin(frame * 0.25 + i)) : POSES.stand;
				return <Character key={i} position={e.pos} facing={e.facing} outfit={i === 0 ? 'banker' : 'businessperson'} accent="gold" pose={frame >= B3 + 40 && frame < B4 + 8 ? POSES.worried : pose} expression={expr} />;
			})}

			{/* new investors: walk in, hand money over, then (dry-up) turn and leave */}
			{NEW.map((n, i) => {
				const tin = ease.out(span(frame, n.delay, WALK_IN));
				const leave = ease.in(span(frame, B3 + i * 4, 60));
				const pos: Vec3 = [lerp(n.from[0], n.to[0], tin), 0, lerp(n.from[2], n.to[2], tin) + leave * 6];
				const walking = (tin > 0 && tin < 0.98) || leave > 0;
				const give = INFLOWS.some((f) => f.who === i && frame >= f.at - 10 && frame < f.at + 4);
				const facingToPile = Math.atan2(PILE[0] - pos[0], PILE[2] - pos[2]);
				const facing = leave > 0 ? Math.PI : walking ? Math.atan2(n.to[0] - n.from[0], n.to[2] - n.from[2]) : facingToPile;
				const pose = walking ? walkPose(frame * 0.32 + i) : give ? POSES.give : POSES.holdMoney;
				const fade = 1 - span(frame, B3 + 30 + i * 4, 30);
				if (fade <= 0) return null;
				return (
					<Character
						key={i}
						position={pos}
						facing={facing}
						outfit={n.outfit}
						pose={pose}
						expression={leave > 0 ? 'worried' : 'happy'}
						opacity={fade}
						rightHand={!walking && leave === 0 ? <Banknote symbol={symbol} scale={2} /> : null}
					/>
				);
			})}

			{/* money in flight */}
			{INFLOWS.map((f, k) => {
				const n = NEW[f.who]!;
				const facing = Math.atan2(PILE[0] - n.to[0], PILE[2] - n.to[2]);
				return (
					<MoneyFlow
						key={`in${k}`}
						from={handOf(n.to, facing)}
						to={[PILE[0], 0.3 + pileLevel(f.at + FLIGHT) * 1.3, PILE[2]]}
						frame={frame}
						start={f.at}
						count={1}
						interval={1}
						flight={FLIGHT}
						lift={1.1}
						symbol={symbol}
						scale={3.3}
					/>
				);
			})}
			{OUTFLOWS.map((o, k) => {
				const e = EARLY[o.to]!;
				return (
					<MoneyFlow
						key={`out${k}`}
						from={[PILE[0], 0.35 + pileLevel(o.at - 1) * 1.3, PILE[2]]}
						to={handOf(e.pos, e.facing, 0.45, 1.25)}
						frame={frame}
						start={o.at}
						count={2}
						interval={4}
						flight={FLIGHT}
						lift={1.6}
						symbol={symbol}
						scale={3.3}
					/>
				);
			})}

			{/* plinths raising the early investors (they are paid first) */}
			{EARLY.map((e, i) => (
				<group key={`pl${i}`} position={[e.pos[0], 0, e.pos[2]]}>
					<mesh position={[0, PLINTH_H / 2, 0]} castShadow receiveShadow material={MAT.slate}>
						<boxGeometry args={[0.9, PLINTH_H, 0.9]} />
					</mesh>
					<mesh position={[0, PLINTH_H - 0.02, 0.452]} material={frame >= B4 ? MAT.crimsonGlow : MAT.goldGlow}>
						<boxGeometry args={[0.9, 0.025, 0.006]} />
					</mesh>
				</group>
			))}
		</Stage3D>
	);
};
