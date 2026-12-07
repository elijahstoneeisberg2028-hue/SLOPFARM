/**
 * FICTIONAL 3D comedy: Money Mistakes "Should You Get a Credit Card?". Made-up characters only (you, Chewbert the goat);
 * unbranded card, water park, cruise ship and bank. Keyed to samples/credit-card/timeline.json.
 * Rule engine: every chew goes on your card (beep + APPROVED overlay in the composition). Chewbert always stands on
 * something (table, pizza boxes, bed, desk) so his face stays above the captions.
 * Three-layer loop: the last frame (empty envelope, new card in Chewbert's teeth, counter $0) is the first frame.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, type Expression, type Pose} from '../kit/Characters3D';
import {Bedroom, Desk, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Puff} from '../kit/Retro3D';
import {BankLobby} from '../kit/Bank3D';
import {Sign} from '../kit/Buildings3D';
import {CreditCard} from '../kit/Money3D';
import {Envelope, Invoice} from '../kit/Friend3D';
import {Superyacht} from '../kit/Yacht3D';
import {CallPhone, CardKitchen, GumPack, LifeguardChair, NameBadge, PizzaBox, ReceiptRibbon, WaterPark} from '../kit/Card3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'rule', 'pizza', 'park', 'hire', 'night', 'ship', 'phone', 'bank', 'owe', 'bill', 'eat', 'mail', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');

type Cam = {p: Vec3; t: Vec3; fov: number};
const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/* kitchen: you on the left, Chewbert standing on the table on the right, turned mostly to camera */
const TABLE: Vec3 = [0.55, 0, 0.35];
const YOU_K: Vec3 = [-0.5, 0, 0.62];
const YOU_K_FACE = 0.75;
const GOAT_K: Vec3 = [0.45, 0.79, 0.35];
const GOAT_K_FACE = -0.45;
const HOOK_B = cam([0.0, 1.58, 3.85], [0.0, 1.32, 0.45], 44);
/* frame 0 and the last frame: close on Chewbert's face with the card in his teeth */
const CLOSE = cam([0.12, 1.66, 2.3], [0.27, 1.45, 0.67], 40);
/* the mail shot settles here (your hands + the new card + Chewbert) before the push back into CLOSE */
const MAIL_MID = cam([0.05, 1.58, 3.3], [0.05, 1.33, 0.5], 44);
/* yard: you on the lawn, Chewbert on a stack of pizza boxes */
const YOU_Y: Vec3 = [-0.52, 0, 0.85];
const STACK_Y: Vec3 = [0.45, 0, 0.72];
const STACK_H = 0.9;
const GOAT_Y_FACE = -0.35;
const YARD_WIDE: [Cam, Cam] = [cam([0.0, 1.8, 5.4], [0.0, 1.5, -0.5], 46), cam([0.0, 1.75, 4.8], [0.0, 1.5, -0.5], 46)];
const CHAIR: Vec3 = [-0.55, 0, 0.45];
/* bedroom */
const YOU_N: Vec3 = [-1.2, 0.21, -0.3];
const GOAT_N: Vec3 = [-0.5, 0.66, -0.95];
/* bank: Chewbert stands on the desk */
const DESK: Vec3 = [0.35, 0, -0.45];
const YOU_B: Vec3 = [-0.55, 0, 0.45];

const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [CLOSE, HOOK_B],
	rule: [cam([0.45, 1.58, 2.75], [0.27, 1.36, 0.6], 42), cam([0.42, 1.56, 2.45], [0.27, 1.37, 0.6], 42)],
	pizza: [HOOK_B, cam([0.0, 1.56, 3.5], [0.0, 1.3, 0.45], 44)],
	park: YARD_WIDE,
	hire: [cam([0.12, 2.0, 5.6], [0.02, 1.66, 0.3], 46), cam([0.12, 2.0, 5.1], [0.02, 1.66, 0.3], 46)],
	night: [cam([-0.85, 1.6, 4.3], [-0.85, 1.25, -0.6], 44), cam([-0.86, 1.58, 3.9], [-0.85, 1.25, -0.6], 44)],
	ship: [cam([0.0, 2.0, 7.4], [0.05, 1.15, -2.0], 50), cam([0.0, 1.95, 6.8], [0.05, 1.15, -2.0], 50)],
	phone: [cam([-0.05, 1.78, 5.0], [-0.05, 1.5, 0.6], 44), cam([-0.05, 1.76, 4.5], [-0.05, 1.5, 0.6], 44)],
	bank: [cam([0.0, 1.8, 4.9], [-0.05, 1.5, -0.5], 46), cam([0.0, 1.76, 4.4], [-0.05, 1.5, -0.5], 46)],
	owe: [cam([0.0, 1.66, 4.1], [-0.05, 1.42, -0.2], 44), cam([0.0, 1.64, 3.7], [-0.05, 1.42, -0.2], 44)],
	bill: [cam([0.0, 1.62, 3.7], [0.0, 1.42, 0.0], 44), cam([0.0, 1.6, 3.35], [0.0, 1.42, 0.0], 44)],
	eat: [cam([0.0, 1.62, 3.5], [0.1, 1.45, -0.3], 44), cam([0.0, 1.6, 3.2], [0.1, 1.45, -0.3], 44)],
	mail: [cam([0.0, 1.56, 3.5], [0.0, 1.3, 0.45], 44), MAIL_MID],
	/* the loop pushes back into the hook's close-up, so the last frame is frame 0 */
	loop: [MAIL_MID, CLOSE],
};

/** A point `d` metres in front of a character at `pos` facing `facing`, at height `y`. */
const front = (pos: Vec3, facing: number, d: number, y: number): Vec3 => [pos[0] + Math.sin(facing) * d, y, pos[2] + Math.cos(facing) * d];
const holdEnv: Pose = {...POSES.holdMoney, head: {turn: 0.35, tilt: 0.05}};
const holdBoth: Pose = {...POSES.holdMoney, head: {turn: 0.3, tilt: 0.1}};
const sitBed: Pose = {...POSES.sit, lArm: {fwd: 0.3, out: 1.3, bend: 1.0, twist: 1.57}, rArm: {fwd: 0.3, out: 1.3, bend: 1.0, twist: 1.57}, head: {turn: 0.5, tilt: -0.1}};
const phoneOut: Pose = {...POSES.holdMoney, head: {turn: 0.2, tilt: 0.15}};

export const CreditCard3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const f = frame - cues[shot];
	const k = ease.inOut(Math.min(1, f / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	/* which set */
	const toBedroom = frame >= at('night', 'three');
	type SetName = 'kitchen' | 'yard' | 'bedroom' | 'bank';
	const set: SetName =
		shot === 'hook' || shot === 'rule' || shot === 'pizza' || shot === 'mail' || shot === 'loop'
			? 'kitchen'
			: shot === 'night'
				? toBedroom
					? 'bedroom'
					: 'yard'
				: shot === 'park' || shot === 'hire' || shot === 'ship' || shot === 'phone'
					? 'yard'
					: 'bank';

	/* camera (+ a smooth zoom punch on each purchase: no per-frame shake, which strobes) */
	const pushAt = at('mail', 'new');
	const snatch = ease.inOut(span(frame, at('mail', 'card') + 4, 9));
	const [ca, cb] = shot === 'night' && !toBedroom ? CAMS.hire : shot === 'mail' && frame >= pushAt ? CAMS.loop : CAMS[shot];
	const kicks = [at('hook', 'it'), at('rule', 'dollars'), at('pizza', 'pizza'), at('park', 'park'), at('hire', 'you'), at('night', 'chew', 2), at('ship', 'cruise'), at('phone', 'phone'), at('bank', 'bank'), at('owe', 'goat'), at('eat', 'approved')];
	const punch = kicks.reduce((m, kf) => (frame >= kf && frame < kf + 14 ? Math.max(m, Math.sin(Math.min(1, (frame - kf) / 3) * Math.PI / 2) * (1 - Math.max(0, (frame - kf - 3) / 11))) : m), 0);
	/* hook: a slow pull back from the close-up to the two-shot across the whole first line. mail: settle on MAIL_MID as the
	   new card reaches your hands, then push back into the close-up while Chewbert snatches it (through "So" to the last
	   frame). Both ends ease to a stop, so the push-in at the end flows into the pull-out at the start */
	const kc =
		shot === 'hook'
			? ease.inOut(span(frame, 0, cues.rule))
			: shot === 'mail' && frame < pushAt
				? ease.inOut(span(frame, cues.mail, pushAt - cues.mail))
				: (shot === 'mail' || shot === 'loop')
					? ease.inOut(span(frame, pushAt, tl.end - 1 - pushAt))
					: k;
	const camera = {position: v3(ca.p, cb.p, kc), target: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc) - 4 * punch};

	const blinkYou = frame % 80 < 3;
	const You = (pp: Vec3, facing: number, pose: Pose, expr: Expression) => (
		<Character {...HERO} position={pp} facing={facing} pose={pose} expression={expr} blink={blinkYou} />
	);
	const Goat = (pp: Vec3, facing: number, mouth?: React.ReactNode, opts: {face?: 'neutral' | 'smug' | 'shocked' | 'chew'; chewing?: boolean} = {}) => (
		<group position={pp} rotation={[0, facing, 0]}>
			<Chewbert frame={frame} chewing={opts.chewing ?? true} mouth={mouth} face={opts.face} />
		</group>
	);
	/* the card in his teeth, turned back towards the camera by `turn` (= minus his facing) */
	const CardInMouth = (turn: number, s = 2.3) => (
		<group position={[0, -0.12, 0.06]} rotation={[0, turn, 0]}>
			<CreditCard scale={s} digits="0000 0000 0000 0001" />
		</group>
	);
	/* something held up in front of a character, facing the camera (world space: no hand-space guesswork) */
	const Held = (pos: Vec3, facing: number, y: number, node: React.ReactNode, d = 0.36) => (
		<group position={front(pos, facing, d, y)} rotation={[0, facing * 0.35, 0]}>
			{node}
		</group>
	);
	const drop = (start: number, dur = 10) => ease.out(span(frame, start - dur, dur));
	const goatMouthAt = (pos: Vec3, facing: number): Vec3 => [pos[0] + Math.sin(facing) * 0.43, pos[1] + 0.72, pos[2] + Math.cos(facing) * 0.43];

	let content: React.ReactNode = null;
	if (set === 'kitchen') {
		const inMail = shot === 'mail';
		/* hook/loop: card in Chewbert's teeth, empty envelope in your hands. mail: the new card arrives */
		const envT = inMail ? ease.out(span(frame, at('mail', 'mails') - 4, 12)) : 1;
		const cardInHand = inMail && frame >= at('mail', 'new') - 2;
		const gumOn = shot === 'rule' || shot === 'pizza';
		const gumT = shot === 'rule' ? drop(at('rule', 'gum'), 9) : 1;
		const pizzaT = shot === 'pizza' ? drop(at('pizza', 'pizza'), 9) : 0;
		const youPose = cardInHand ? holdBoth : holdEnv;
		const youExpr: Expression = shot === 'pizza' ? 'shocked' : shot === 'rule' ? 'worried' : cardInHand ? 'happy' : 'neutral';
		const envPos = front(YOU_K, YOU_K_FACE, 0.38, 1.08);
		const mouthK = goatMouthAt(GOAT_K, GOAT_K_FACE);
		content = (
			<group>
				<CardKitchen table={TABLE} frame={frame} />
				{You(YOU_K, YOU_K_FACE, youPose, youExpr)}
				{shot !== 'pizza' || frame < at('pizza', 'pizza') ? (
					<group position={[lerp(-1.6, envPos[0], envT), lerp(2.2, envPos[1], envT), lerp(0.2, envPos[2], envT)]} rotation={[0, YOU_K_FACE * 0.35, lerp(1.2, 0, envT)]}>
						<Envelope scale={1.3} />
					</group>
				) : null}
				{cardInHand && snatch < 1 ? (
					<group position={v3(front(YOU_K, YOU_K_FACE, 0.42, 1.2), [mouthK[0], mouthK[1] - 0.12, mouthK[2] + 0.06], snatch)} rotation={[0, lerp(YOU_K_FACE * 0.35, 0, snatch), 0]}>
						<CreditCard scale={2.3} digits="0000 0000 0000 0002" />
					</group>
				) : null}
				{Goat(GOAT_K, GOAT_K_FACE, inMail && snatch < 1 ? undefined : CardInMouth(-GOAT_K_FACE), {face: inMail && snatch < 0.5 ? 'smug' : 'chew', chewing: !inMail || snatch > 0.5})}
				{gumOn ? (
					<group position={[0.18, 0.79 + (1 - gumT) * 0.7, 0.7]} rotation={[0, -0.2, 0]}>
						<GumPack s={1.4} />
					</group>
				) : null}
				{shot === 'pizza' && pizzaT > 0 ? (
					<group>
						<group position={[envPos[0], envPos[1] + 0.02 + (1 - pizzaT) * 1.1, envPos[2]]} rotation={[0.35, YOU_K_FACE * 0.4, 0]}>
							<PizzaBox s={1.1} />
						</group>
						<group position={[envPos[0], envPos[1] + 0.1, envPos[2]]}>
							<Puff t={span(frame, at('pizza', 'pizza') - 1, 14)} size={0.6} seed="pz" />
						</group>
					</group>
				) : null}
			</group>
		);
	} else if (set === 'yard') {
		const parkT = shot === 'park' ? ease.out(span(frame, at('park', 'park') - 3, 12)) : 1;
		const hired = shot !== 'park' && !(shot === 'hire' && frame < at('hire', 'hires') - 2);
		const onChair = shot === 'hire' || shot === 'night';
		const shipT = shot === 'ship' ? ease.out(span(frame, at('ship', 'cruise') - 6, 14)) : shot === 'phone' ? 1 : 0;
		const phoneEaten = shot === 'phone' && frame >= at('phone', 'phone');
		const goatP: Vec3 = [STACK_Y[0], STACK_H, STACK_Y[2]];
		const goatMouth = phoneEaten ? (
			<group position={[0, -0.08, 0.06]} rotation={[0, -GOAT_Y_FACE, 0]}>
				<CallPhone frame={frame} ring={1} />
			</group>
		) : (
			CardInMouth(-GOAT_Y_FACE)
		);
		const receipt = onChair ? lerp(0.9, 2.4, span(frame, cues.hire, 60)) : 0;
		const youPos: Vec3 = onChair ? [CHAIR[0], 0.97, CHAIR[2]] : YOU_Y;
		const youFace = onChair ? 0.3 : 0.7;
		const youPose: Pose = onChair ? {...POSES.sit, head: {turn: 0.3, tilt: 0.05}} : shot === 'ship' ? POSES.panic : shot === 'phone' ? (phoneEaten ? POSES.shocked : phoneOut) : POSES.shocked;
		const youExpr: Expression = onChair ? (hired ? 'worried' : 'neutral') : 'shocked';
		const mouthP = goatMouthAt(goatP, GOAT_Y_FACE);
		content = (
			<group>
				<group scale={[1, parkT, 1]}>
					<WaterPark frame={frame} />
				</group>
				{parkT < 1 ? (
					<group position={[0, 0.5, -2.2]}>
						<Puff t={span(frame, at('park', 'park') - 2, 16)} size={2.4} seed="park" />
					</group>
				) : null}
				{shipT > 0 ? (
					<group position={[0.35, lerp(4.0, 0.05, shipT), -3.3]} rotation={[0, Math.PI / 2 + 0.7, 0]} scale={0.55}>
						<Superyacht frame={frame} pool pad />
					</group>
				) : null}
				{onChair ? (
					<group position={CHAIR}>
						<LifeguardChair />
					</group>
				) : null}
				<group position={STACK_Y}>
					{Array.from({length: 15}, (_, i) => (
						<group key={i} position={[((i * 37) % 7) * 0.006 - 0.02, i * 0.06, 0]} rotation={[0, ((i * 53) % 9) * 0.03 - 0.12, 0]}>
							<PizzaBox s={1.05} />
						</group>
					))}
				</group>
				{You(youPos, youFace, youPose, youExpr)}
				{shot === 'phone' && !phoneEaten ? Held(YOU_Y, youFace, 1.25, <CallPhone frame={frame} ring={1} />, 0.42) : null}
				{hired ? (
					<group position={front(youPos, youFace, 0.2, youPos[1] + (onChair ? 0.78 : 1.25))} rotation={[0, youFace, 0]}>
						<NameBadge text="LIFEGUARD: YOU" s={1.15} />
					</group>
				) : null}
				{Goat(goatP, GOAT_Y_FACE, goatMouth, {face: shot === 'ship' ? 'smug' : undefined})}
				{receipt > 0 ? (
					<group position={[mouthP[0], mouthP[1] - 0.1, mouthP[2]]}>
						<ReceiptRibbon len={receipt} drop={mouthP[1] - 0.1} />
					</group>
				) : null}
			</group>
		);
	} else if (set === 'bedroom') {
		content = (
			<group>
				<Bedroom mood="night" frame={frame} />
				{You(YOU_N, 0.25, sitBed, 'shocked')}
				{Goat(GOAT_N, -0.3, CardInMouth(0.3))}
				<pointLight position={[-0.6, 1.8, 0.6]} intensity={1.6} distance={3.5} decay={1.6} color="#9FB0FF" />
			</group>
		);
	} else {
		/* bank: the sign changes to BANK OF CHEWBERT on "bank" */
		const ownsBank = shot !== 'bank' || frame >= at('bank', 'bank');
		const goatFace = -0.3;
		const goatP: Vec3 = [DESK[0], 0.765, DESK[2] + 0.05];
		const billT = shot === 'bill' ? ease.out(span(frame, cues.bill + 2, 10)) : 0;
		const billEaten = shot === 'eat' && frame >= at('eat', 'eats');
		const billShown = shot === 'bill' || (shot === 'eat' && !billEaten);
		const bill = (s: number) => <Invoice title="YOUR BILL" item="NINE BILLION" amount="$9B" stamp="+20% A YEAR" scale={s} />;
		const mouth = billEaten ? (
			<group position={[0, -0.12, 0.08]} rotation={[0.15, -goatFace, 0.12]}>
				{bill(1.1)}
			</group>
		) : (
			CardInMouth(-goatFace)
		);
		const youPose: Pose = shot === 'bank' ? (ownsBank ? POSES.shocked : POSES.stand) : shot === 'owe' ? POSES.panic : shot === 'bill' ? POSES.shocked : billEaten ? POSES.cheer : POSES.stand;
		const youExpr: Expression = shot === 'eat' && billEaten ? 'happy' : shot === 'bank' && !ownsBank ? 'neutral' : 'shocked';
		content = (
			<group>
				<BankLobby sign=" " />
				<Sign p={[0, 2.3, -2.42]} w={ownsBank ? 2.2 : 1.0} h={0.34} text={ownsBank ? 'BANK OF CHEWBERT' : 'BANK'} opts={{fg: '#3A2A08', bg: '#E8C25A', face: 'serif', weight: 900, size: ownsBank ? 86 : 100}} res={160} />
				<Desk p={DESK} />
				{Goat(goatP, goatFace, mouth, {face: shot === 'owe' || billEaten ? 'smug' : undefined})}
				{You(YOU_B, 0.55, youPose, youExpr)}
				{billShown ? (
					<group position={[lerp(0.3, -0.05, billT), lerp(1.0, 1.62, billT), lerp(-0.3, 0.6, billT)]} rotation={[-0.04, 0.08, 0]}>
						{bill(lerp(0.6, 2.0, billT))}
					</group>
				) : null}
			</group>
		);
	}

	const kind = set === 'bedroom' ? 'bedroom' : set === 'yard' ? 'street' : 'kitchen';
	const mood = set === 'bedroom' ? 'night' : 'day';
	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(kind, mood)} sky={set === 'yard' ? '#9ED3F0' : set === 'bedroom' ? '#141832' : '#F3E3C3'}>
			{content}
		</Stage3D>
	);
};
