/**
 * FICTIONAL 3D comedy: Money Mistakes "You Went Back to 2010 and Bought Bitcoin. Then the Laptop Got Eaten." Made-up
 * characters only (you, Chewbert, a groom); unbranded. Keyed to samples/goat-btc/timeline.json. Chewbert always stands
 * on a crate/podium so his face clears the captions. Frame 0 = the laptop mid-flight into his mouth on a 2010 street;
 * the ending re-throws the new laptop PRE frames before the last frame, so the last frame is frame 0.
 */
import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, mixPose, person, runPose, type Expression, type Pose} from '../kit/Characters3D';
import {B, roomStage, Street} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {PriceBoard, Puff, TimeMachine} from '../kit/Retro3D';
import {Sign} from '../kit/Buildings3D';
import {CashPile} from '../kit/Money3D';
import {Mansion} from '../kit/Comedy3D';
import {Stick} from '../kit/Tattoo3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'who', 'plan', 'fence', 'wedding', 'peak', 'detector', 'today', 'wins', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const yearOf = (s: Shot) => (s === 'fence' ? '2013' : s === 'wedding' || s === 'peak' || s === 'detector' ? '2017' : s === 'today' || s === 'wins' ? 'TODAY' : '2010');
export const PRE = 6;

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const spin = (f: number, kf: number, dur = 13, n = 1) => (f < kf ? 0 : 2 * Math.PI * n * ease.out(Math.min(1, (f - kf) / dur)));

const CRATE: Vec3 = [0.55, 0, -3.2];
const CH: Vec3 = [0.55, 0.6, -3.2];
const CHF = -0.45;
const MOUTH: Vec3 = [CH[0] + Math.sin(CHF) * 0.5, CH[1] + 0.79, CH[2] + Math.cos(CHF) * 0.5];
const YOU: Vec3 = [-0.55, 0, -2.6];
const YOUF = 0.5;
const HANDS: Vec3 = [YOU[0] + Math.sin(YOUF) * 0.4, 1.1, YOU[2] + Math.cos(YOUF) * 0.4];

const START = cam([0.25, 1.6, 0.9], [0.05, 1.3, -3.0], 48);
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [START, cam([-0.1, 1.7, 1.2], [0.0, 1.2, -3.2], 50)],
	who: [cam([0.5, 1.5, -1.1], [0.45, 1.4, -3.2], 42), cam([0.45, 1.5, -1.4], [0.45, 1.42, -3.2], 40)],
	plan: [cam([-0.3, 1.6, 0.9], [-0.1, 1.2, -3.0], 48), cam([-0.2, 1.6, 0.5], [-0.1, 1.2, -3.0], 48)],
	fence: [cam([-1.2, 1.7, 1.4], [0.2, 1.1, -3.0], 52), cam([1.2, 1.7, 1.2], [0.2, 1.1, -3.0], 52)],
	wedding: [cam([0.0, 1.7, 2.0], [0.1, 1.3, -3.0], 52), cam([0.1, 1.6, 1.2], [0.2, 1.35, -3.0], 50)],
	peak: [cam([-0.2, 1.6, 0.9], [0.0, 1.3, -3.2], 48), cam([-0.1, 1.55, 0.4], [0.0, 1.3, -3.2], 46)],
	detector: [cam([-0.9, 1.5, 0.6], [0.2, 1.1, -3.0], 48), cam([-0.5, 1.5, 0.2], [0.3, 1.15, -3.0], 46)],
	today: [cam([0.0, 1.6, 1.8], [0.2, 1.5, -3.4], 54), cam([0.0, 1.6, 1.2], [0.3, 1.5, -3.4], 52)],
	wins: [cam([-0.4, 1.7, 1.9], [-0.2, 1.4, -3.2], 54), cam([-0.2, 1.7, 1.4], [-0.2, 1.4, -3.2], 54)],
	loop: [cam([-0.1, 1.7, 1.2], [0.0, 1.2, -3.2], 50), START],
};

const Laptop: React.FC<{open?: number}> = ({open = 1}) => (
	<group>
		<B p={[0, 0, 0]} s={[0.4, 0.025, 0.28]} c="#9AA1AA" />
		<group position={[0, 0.012, -0.14]} rotation={[-(Math.PI / 2) * open + 0.25 * open, 0, 0]}>
			<B p={[0, 0.14, 0]} s={[0.4, 0.28, 0.02]} c="#9AA1AA" />
			<B p={[0, 0.14, 0.011]} s={[0.36, 0.24, 0.002]} c="#10203A" />
			<Sign p={[0, 0.14, 0.013]} w={0.2} h={0.2} text="₿" lit opts={{fg: '#F7931A', bg: 'transparent', face: 'sans', weight: 900}} res={96} />
		</group>
	</group>
);
const GROOM = {...person('groom7'), outfit: 'executive' as const};

export const GoatBitcoin3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = sm((frame - cues[shot]) / Math.max(1, next - cues[shot]));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const endStart = last - PRE;
	const ending = frame >= endStart;
	/* laptop throw clock: frame 0 is PRE in; the ending restarts it */
	const bt = ending ? frame - endStart : shot === 'hook' ? frame + PRE : -1;

	let c: Cam;
	if (ending) c = START;
	else {
		const [ca, cb] = CAMS[shot];
		const kc = shot === 'loop' ? sm((frame - cues.loop) / Math.max(1, endStart - cues.loop)) : shot === 'hook' ? sm((frame - 10) / Math.max(1, cues.who - 10)) : k;
		c = {p: v3(ca.p, cb.p, kc), t: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc)};
	}
	const kicks = [at('hook', 'eaten'), at('plan', 'guard'), at('fence', 'thousand'), at('wedding', 'groom'), at('peak', 'goat'), at('detector', 'keys'), at('detector', 'goat'), at('today', 'mayor'), at('wins', 'machines')];
	const pk = (f: number, kf: number) => (f >= kf - 2 && f < kf + 16 ? (f < kf + 3 ? sm((f - kf + 2) / 5) : 1 - sm((f - kf - 3) / 13)) : 0);
	const punch = Math.max(bt >= 0 ? pk(bt, 10) : 0, ...kicks.map((kf) => (ending ? 0 : pk(frame, kf))));
	const camera = {position: c.p, target: c.t, fov: c.fov - 6 * punch};

	const edge = frame < 4 || frame > last - 4;
	const blink = !edge && frame % 80 < 3;
	const set = shot === 'fence' ? 'field' : shot === 'wedding' ? 'wedding' : shot === 'today' || shot === 'wins' ? 'today' : 'street';

	/* Chewbert spins */
	const chSpin = ending ? 0 : spin(frame, at('who', 'Chewbert'), 14, 2) + spin(frame, at('fence', 'fence'), 12) + spin(frame, at('today', 'mayor'), 14, 2) + spin(frame, at('wins', 'wins'), 12);
	const chewFace = shot === 'today' || shot === 'wins' || shot === 'peak' ? 'smug' : 'chew';
	const throwT = bt >= 0 ? Math.min(1, bt / 12) : -1;

	/* laptop: flying from your hands into his mouth on the bt clock; in your hands in the loop before the throw */
	let laptop: React.ReactNode = null;
	if (throwT >= 0 && throwT < 1) {
		const p = v3(HANDS, MOUTH, throwT);
		laptop = (
			<group position={[p[0], p[1] + 0.6 * Math.sin(Math.PI * throwT), p[2]]} rotation={[throwT * 7, throwT * 4, 0]}>
				<Laptop />
			</group>
		);
	} else if (shot === 'loop' && !ending) {
		laptop = (
			<group position={HANDS} rotation={[0.3, YOUF, 0]}>
				<Laptop open={0.6} />
			</group>
		);
	}
	const inMouth = throwT >= 1 || shot === 'who';
	const laptopMouth = inMouth ? (
		<group position={[0, -0.04, 0.12]} rotation={[0.5, 0, 0]} scale={0.8}>
			<Laptop open={0.2} />
		</group>
	) : undefined;

	/* you */
	let youPose: Pose = POSES.shocked;
	let youExpr: Expression = 'shocked';
	let youP: Vec3 = YOU;
	let youF = YOUF + (ending ? 0 : spin(frame, at('hook', 'eaten'), 12, 2) + spin(frame, at('peak', 'sell'), 14, 3) + spin(frame, at('wins', 'machines'), 14, 2));
	if (shot === 'hook' && throwT < 0.4) youPose = POSES.give;
	if (ending && throwT < 0.5) youPose = POSES.give;
	if (shot === 'plan') {
		youPose = frame >= at('plan', 'guard') ? POSES.point : POSES.worried;
		youExpr = frame >= at('plan', 'guard') ? 'angry' : 'worried';
	}
	if (shot === 'fence') {
		const ph = (frame - cues.fence) / (next - cues.fence);
		youP = [lerp(-1.8, 1.2, ph), 0, -2.0];
		youF = Math.PI / 2;
		youPose = runPose(frame * 0.5);
		youExpr = 'worried';
	}
	if (shot === 'peak') {
		youPose = POSES.give;
		youExpr = 'worried';
	}
	if (shot === 'detector') {
		youPose = POSES.holdMoney;
		youExpr = 'shocked';
	}
	if (shot === 'today') {
		youPose = POSES.worried;
		youExpr = 'worried';
	}
	if (shot === 'loop' && !ending) {
		youPose = POSES.holdMoney;
		youExpr = 'happy';
	}
	const you = <Character {...HERO} position={youP} facing={youF} pose={youPose} expression={youExpr} blink={blink} />;

	/* the crate he stands on changes with the set */
	const perch =
		set === 'today' ? (
			<group>
				<group position={[CRATE[0], 0, CRATE[2]]}>
					<CashPile level={1} width={1.0} depth={0.8} height={0.62} seed={5} />
				</group>
			</group>
		) : (
			<B p={[CRATE[0], 0.3, CRATE[2]]} s={[0.75, 0.6, 0.6]} c={set === 'wedding' ? '#F4F0E8' : '#9B6B3E'} />
		);

	let setNode: React.ReactNode = null;
	if (set === 'street') {
		const board = shot === 'peak' || shot === 'detector' ? ['BITCOIN', '$20,000'] : ['BITCOIN', '8¢'];
		setNode = (
			<group>
				<Street mood="day" clear />
				<group position={[-1.6, 0.14, -4.6]} rotation={[0, 0.4, 0]}>
					<TimeMachine active={shot === 'loop' && frame < cues.loop + 10 ? 1 : 0} smoke={0} open={1} frame={frame} year="2010" />
				</group>
				{shot === 'loop' && !ending ? (
					<group position={[-1.6, 0.8, -4.3]}>
						<Puff t={span(frame, cues.loop - 2, 18)} size={1.3} seed="arr" />
					</group>
				) : null}
				<group position={[1.7, 0.14, -4.8]} rotation={[0, -0.3, 0]} scale={0.7}>
					<PriceBoard lines={board} colors={['#FFFFFF', shot === 'peak' || shot === 'detector' ? '#3DDC84' : '#FFD400']} />
				</group>
				{shot === 'plan' && frame >= at('plan', 'guard') ? (
					<group position={[YOU[0], 1.25, YOU[2] + 0.22]} rotation={[0, YOUF, 0]}>
						<B p={[0, 0, 0]} s={[0.46, 0.2, 0.02]} c="#FFD400" />
						<Sign p={[0, 0, 0.012]} w={0.42} h={0.14} text="SECURITY" lit opts={{fg: '#111111', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
					</group>
				) : null}
				{shot === 'peak' ? (
					<group>
						<Stick a={HANDS} b={[MOUTH[0] - 0.12, MOUTH[1] - 0.1, MOUTH[2]]} r={0.012} />
						<B p={[MOUTH[0] - 0.12, MOUTH[1] - 0.1, MOUTH[2]]} s={[0.06, 0.035, 0.03]} c="#C9CED6" />
					</group>
				) : null}
				{shot === 'detector' ? (
					<group>
						<Stick a={HANDS} b={[CH[0] - 0.05, CH[1] + 0.35 + 0.08 * Math.sin(frame * 0.6), CH[2] + 0.35]} r={0.015} />
						<mesh position={[CH[0] - 0.05, CH[1] + 0.35 + 0.08 * Math.sin(frame * 0.6), CH[2] + 0.35]} rotation={[Math.PI / 2, 0, 0]}>
							<cylinderGeometry args={[0.14, 0.14, 0.03, 16]} />
							<meshStandardMaterial color="#2E3A48" />
						</mesh>
						{[at('detector', 'detector'), at('detector', 'keys'), at('detector', 'goat')].map((b, i) =>
							frame >= b && frame < b + 14 ? (
								<group key={i} position={[CH[0] + 0.6 - i * 0.4, 1.95 + 0.02 * (frame - b), CH[2] + 0.3]} scale={ease.out(span(frame, b, 4))}>
									<B p={[0, 0, 0]} s={[0.5, 0.2, 0.02]} c="#FF3B3B" />
									<Sign p={[0, 0, 0.012]} w={0.46} h={0.15} text={i === 1 ? '🔑 BEEP' : 'BEEP!'} lit opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
								</group>
							) : null,
						)}
					</group>
				) : null}
			</group>
		);
	} else if (set === 'field') {
		const eatAt = at('fence', 'fence');
		setNode = (
			<group>
				<Street mood="day" clear />
				{Array.from({length: 9}, (_, i) => {
					const x = -2.4 + i * 0.6;
					const gone = frame >= eatAt && Math.abs(x - CH[0]) < 1.0;
					const t = (frame - eatAt) / 20;
					return (
						<group key={i}>
							<B p={gone ? [x + (x - CH[0]) * 4 * t, 0.5 + 3 * t - 5 * t * t, -3.9 + 2 * t] : [x, 0.5, -3.9]} r={gone ? [t * 6, t * 3, 0] : [0, 0, 0]} s={[0.1, 1.0, 0.1]} c="#C89B5C" />
							{!gone ? <B p={[x + 0.3, 0.7, -3.9]} s={[0.6, 0.08, 0.05]} c="#C89B5C" /> : null}
						</group>
					);
				})}
				<group position={[1.6, 0.14, -4.8]} rotation={[0, -0.3, 0]} scale={0.7}>
					<PriceBoard lines={frame >= at('fence', 'thousand') ? ['BITCOIN', '$1,000'] : ['BITCOIN', '$13']} colors={['#FFFFFF', '#3DDC84']} />
				</group>
				{frame >= eatAt ? (
					<group position={[CH[0], 1.3, CH[2] - 0.4]}>
						<Puff t={span(frame, eatAt, 20)} size={1.0} seed="fence" />
					</group>
				) : null}
			</group>
		);
	} else if (set === 'wedding') {
		const gulp = sm((frame - at('wedding', 'groom') + 3) / 8);
		const cakeGone = frame >= at('wedding', 'cake');
		setNode = (
			<group>
				<B p={[0, 0, -2.5]} s={[12, 0.02, 12]} c="#7DBB5A" />
				<B p={[0, 3, -6]} s={[14, 6, 0.1]} c="#BDE3F5" />
				{/* arch */}
				<B p={[-1.3, 1.2, -4.2]} s={[0.12, 2.4, 0.12]} c="#FFFFFF" />
				<B p={[2.0, 1.2, -4.2]} s={[0.12, 2.4, 0.12]} c="#FFFFFF" />
				<B p={[0.35, 2.45, -4.2]} s={[3.5, 0.14, 0.14]} c="#FFFFFF" />
				{[-1, 0, 1, 2].map((i) => <mesh key={i} position={[0.35 + i * 0.9 - 0.9, 2.45, -4.1]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color={i % 2 ? '#FF9EC4' : '#FFFFFF'} /></mesh>)}
				{/* cake */}
				{!cakeGone ? (
					<group position={[1.15, 0, -2.5]}>
						<B p={[0, 0.4, 0]} s={[0.3, 0.8, 0.3]} c="#DDD" />
						<B p={[0, 0.95, 0]} s={[0.55, 0.3, 0.55]} c="#FFFFFF" />
						<B p={[0, 1.2, 0]} s={[0.4, 0.22, 0.4]} c="#FFF6E8" />
						<B p={[0, 1.4, 0]} s={[0.25, 0.18, 0.25]} c="#FFFFFF" />
					</group>
				) : (
					<group position={[1.15, 1.0, -2.5]}>
						<Puff t={span(frame, at('wedding', 'cake'), 18)} size={0.8} seed="cake" />
					</group>
				)}
				{gulp < 1 ? (
					<group position={v3([-0.1, 0, -2.9], [MOUTH[0], MOUTH[1] - 0.2, MOUTH[2]], gulp)} scale={1 - 0.85 * gulp} rotation={[gulp * 3, gulp * 8, 0]}>
						<Character {...GROOM} position={[0, 0, 0]} facing={0.3} pose={frame >= at('wedding', 'groom') - 6 ? POSES.shocked : POSES.stand} expression={frame >= at('wedding', 'groom') - 6 ? 'shocked' : 'happy'} blink={blink} />
					</group>
				) : null}
			</group>
		);
	} else {
		const crush = shot === 'wins' ? sm((frame - at('wins', 'machines') + 2) / 5) : 0;
		setNode = (
			<group>
				<Street mood="day" clear />
				<group position={[0.2, 0, -10]} scale={2.6}>
					<Mansion />
				</group>
				{[-0.95, 1.55].map((x, i) =>
					shot === 'today' && frame >= at('today', 'mayor') - 2 ? (
						<group key={i} position={[x, 0, -4.1]} scale={ease.out(span(frame, at('today', 'mayor') - 2 + i * 3, 6))}>
							<Stick a={[0, 0, 0]} b={[0, 1.3, 0]} r={0.02} />
							<B p={[0, 1.55, 0]} s={[0.9, 0.5, 0.03]} c="#1E50C8" />
							<Sign p={[0, 1.65, 0.02]} w={0.8} h={0.16} text="VOTE" lit opts={{fg: '#FFFFFF', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
							<Sign p={[0, 1.45, 0.02]} w={0.8} h={0.16} text="CHEWBERT" lit opts={{fg: '#FFD400', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
						</group>
					) : null,
				)}
				{shot === 'wins' ? (
					<group>
						<group position={[-1.2, 0, -3.7]} scale={[1, 1 - 0.8 * crush, 1 + 0.3 * crush]} rotation={[0, 0.5, 0]}>
							<TimeMachine active={0} smoke={0} open={1} frame={frame} year="2010" />
						</group>
						{crush > 0 ? (
							<group position={[-1.2, 0.5, -3.5]}>
								<Puff t={span(frame, at('wins', 'machines'), 18)} size={1.2} seed="crush" />
							</group>
						) : null}
						<group position={[CH[0] - 0.05, 1.75, CH[2] + 0.55]} scale={ease.out(span(frame, at('wins', 'law') - 2, 6))}>
							<B p={[0, 0, 0]} s={[0.95, 0.45, 0.02]} c="#FFFDF2" />
							<Sign p={[0, 0.09, 0.012]} w={0.88} h={0.13} text="LAW #1:" lit opts={{fg: '#1E2430', bg: 'transparent', face: 'sans', weight: 900}} res={128} />
							<Sign p={[0, -0.09, 0.012]} w={0.9} h={0.11} text="NO TIME MACHINES" lit opts={{fg: '#C8102E', bg: 'transparent', face: 'sans', weight: 900}} res={160} />
						</group>
					</group>
				) : null}
			</group>
		);
	}

	/* coins burst when he swallows the laptop (hook + ending), shared bt clock */
	const bits: React.ReactNode[] = [];
	if (bt >= 12 && bt < 40) {
		const t = (bt - 12) / 30;
		for (let i = 0; i < 14; i++) {
			const a = random(`la${i}`) * Math.PI * 2;
			bits.push(
				<B key={i} p={[MOUTH[0] + Math.cos(a) * 2 * t, MOUTH[1] + (1.5 + random(`lv${i}`) * 2) * t - 4.9 * t * t, MOUTH[2] + Math.abs(Math.sin(a)) * 2 * t]} s={[0.05, 0.05, 0.01]} r={[bt * 0.4 + i, i, 0]} c={i % 2 ? '#9AA1AA' : '#3DDC84'} />,
			);
		}
	}

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage('street', 'day')} sky={set === 'street' ? '#FFE0B0' : '#9ED3F0'} floor={0}>
			{setNode}
			{perch}
			<group position={CH} rotation={[0, CHF + chSpin, 0]}>
				<Chewbert frame={edge ? 36 : frame + 36} chewing face={chewFace} mouth={laptopMouth} headTilt={shot === 'peak' ? 0.3 : 0} />
			</group>
			{shot === 'wedding' ? null : you}
			{shot === 'wedding' ? <Character {...HERO} position={[-0.7, 0, -2.2]} facing={0.6 + spin(frame, at('wedding', 'groom'), 14, 2)} pose={frame >= at('wedding', 'groom') ? POSES.shocked : POSES.cheer} expression={frame >= at('wedding', 'groom') ? 'shocked' : 'happy'} blink={blink} /> : null}
			{laptop}
			{bits}
		</Stage3D>
	);
};
