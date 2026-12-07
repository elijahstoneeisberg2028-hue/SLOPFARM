/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Bitcoin Password Is Tattooed on a Goat". Made-up characters only (you,
 * Chewbert the goat, a tattoo artist, a goat catcher, a town of goats); unbranded everything. Keyed to
 * samples/tattoo-goat/timeline.json. Chewbert always stands on something (tattoo chair, counter, AC unit, awning, car,
 * hay stand) so his face stays above the captions. Three-layer loop: the last frame (tattoo just finished, close-up,
 * $40,000,000) is frame 0.
 */
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, person, type Expression, type Pose} from '../kit/Characters3D';
import {Car, roomStage, Street} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Goat, Rooftop} from '../kit/BuyLow3D';
import {Laptop, Puff} from '../kit/Retro3D';
import {Sign} from '../kit/Buildings3D';
import {Briefcase} from '../kit/Money3D';
import {CallPhone} from '../kit/Card3D';
import {CatchNet, GoatInk, GoatSpecial, HayBale, HayMountain, HayStand, PASSWORD, Stick, TattooChair, TattooMachine, TattooShop} from '../kit/Tattoo3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'side', 'roof', 'photo', 'catcher', 'shop', 'town', 'login', 'fact', 'sell', 'new', 'loop'] as const;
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

/* tattoo shop: Chewbert on the chair, side-on, his tattooed left side towards the camera */
const CHAIR: Vec3 = [0.3, 0, 0.35];
const GOAT_C: Vec3 = [0.3, 0.62, 0.35];
const COUNTER: Vec3 = [-1.2, 0, -0.55];
const GOAT_CTR: Vec3 = [-1.15, 0.96, -0.5];
/* you stand by his head with the laptop, three-quarter to camera */
const YOU_I: Vec3 = [1.2, 0, 0.95];
const YOU_F = -0.55;
/** world point on the tattoo line, t 0..1 from the first character to the last */
const inkAt = (t: number): Vec3 => [GOAT_C[0] - 0.17 + 0.34 * t, GOAT_C[1] + 0.49, GOAT_C[2] + 0.172];
/* close-up: whole face + the full tattoo, eyes about 28% down, code line just above the captions */
const CLOSE = cam([0.48, 1.2, 2.84], [0.48, 1.12, 0.52], 40);
const SIDE_A = cam([0.7, 1.55, 4.3], [0.7, 1.12, 0.5], 46);
const SIDE_B = cam([0.7, 1.52, 4.05], [0.7, 1.12, 0.5], 46);
const MID = cam([0.66, 1.45, 3.7], [0.64, 1.12, 0.5], 45);
/* rooftop: Chewbert on the AC unit */
const GOAT_R: Vec3 = [-1.2, 0.9, -3.0];
const YOU_R: Vec3 = [0.35, 0, -2.75];
const CATCHER_R: Vec3 = [-0.25, 0, -2.2];
/* street */
/* shop beat: Chewbert poses on a hay bale beside the shop window */
const GOAT_AWN: Vec3 = [-0.85, 0.54, -5.75];
const GOAT_CAR: Vec3 = [-4.55, 1.3, -2.3];
const STAND: Vec3 = [0.35, 0.14, -4.7];

const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [CLOSE, SIDE_A],
	side: [SIDE_A, SIDE_B],
	roof: [cam([-0.3, 1.6, 3.9], [-0.5, 1.15, -0.15], 50), cam([-0.35, 1.6, 3.6], [-0.55, 1.18, -0.2], 50)],
	photo: [cam([-0.15, 1.7, 1.4], [-0.45, 1.25, -2.7], 46), cam([-0.2, 1.68, 1.1], [-0.5, 1.28, -2.7], 46)],
	catcher: [cam([-0.3, 1.8, 1.9], [-0.55, 1.25, -2.5], 48), cam([-0.35, 1.78, 1.55], [-0.6, 1.25, -2.5], 48)],
	shop: [cam([-1.45, 2.0, -1.95], [-1.45, 1.05, -6.45], 48), cam([-1.45, 1.98, -2.2], [-1.45, 1.05, -6.45], 48)],
	town: [cam([6.2, 2.6, 1.6], [-2.5, 1.1, -1.4], 48), cam([5.6, 2.5, 1.3], [-2.5, 1.1, -1.4], 48)],
	login: [cam([0.0, 2.7, 3.4], [0.0, 0.5, -2.2], 48), cam([0.0, 2.6, 2.9], [0.0, 0.5, -2.2], 48)],
	fact: [cam([0.4, 1.7, 5.2], [0.0, 1.55, -1.4], 46), cam([0.35, 1.68, 4.7], [0.0, 1.55, -1.4], 46)],
	sell: [cam([0.0, 1.95, -0.2], [0.05, 1.62, -4.7], 46), cam([0.0, 1.93, -0.6], [0.05, 1.62, -4.7], 46)],
	new: [SIDE_B, MID],
	loop: [MID, CLOSE],
};

const typing: Pose = {...POSES.holdMoney, head: {turn: 0.25, tilt: 0.25}};
const phoneUp: Pose = {...POSES.holdMoney, head: {turn: 0.0, tilt: -0.1}};
const CATCHER_LOOK = {...person('catcher3'), hair: 'beanie' as const, hatColor: '#E67E22', top: '#3B6B3A', legs: '#5A4632'};

/** Group whose +Y axis points along `d` (unit). */
const Along: React.FC<{p: Vec3; d: Vec3; children: React.ReactNode}> = ({p, d, children}) => (
	<group position={p} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d))}>
		{children}
	</group>
);
const unit = (x: number, y: number, z: number): Vec3 => {
	const l = Math.hypot(x, y, z);
	return [x / l, y / l, z / l];
};
const YOUR_SKIN = '#E8B994';
const PEN_D = unit(0.45, -0.55, 0.7);
const ARM_D = unit(0.5, -0.72, 0.48);
const add = (a: Vec3, d: Vec3, s: number): Vec3 => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];
/** Your arm (you do the tattoo yourself) from off-frame bottom right: needle on `tip`, slid back along the arm by `out` (0..1). */
const InkArm: React.FC<{tip: Vec3; out: number; buzz: number}> = ({tip, out, buzz}) => {
	const t = add(add(tip, ARM_D, 1.5 * out), [0, 1, 0], buzz);
	const grip = add(t, PEN_D, 0.1);
	const elbow = add(grip, ARM_D, 0.5);
	return (
		<group>
			<Along p={t} d={PEN_D}>
				<TattooMachine />
			</Along>
			<mesh position={grip}>
				<sphereGeometry args={[0.045, 10, 8]} />
				<meshStandardMaterial color={YOUR_SKIN} roughness={0.7} />
			</mesh>
			<Stick a={grip} b={elbow} r={0.036} c={YOUR_SKIN} />
			<Stick a={add(grip, ARM_D, 0.3)} b={add(elbow, ARM_D, 0.8)} r={0.05} c={HERO.top} />
		</group>
	);
};

export const TattooGoat3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const k = ease.inOut(Math.min(1, (frame - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;

	/* which set */
	const onRoof = (shot === 'roof' && frame >= at('roof', 'roof') - 2) || shot === 'photo' || shot === 'catcher';
	type SetName = 'inside' | 'roof' | 'street' | 'plaza' | 'hay' | 'stand';
	const set: SetName = onRoof ? 'roof' : shot === 'shop' || shot === 'town' ? 'street' : shot === 'login' ? 'plaza' : shot === 'fact' ? 'hay' : shot === 'sell' ? 'stand' : 'inside';

	/* camera: hook pulls slowly out of the close-up; loop pushes back into it (both ease to a stop, so the joint is seamless) */
	const [ca, cb] = shot === 'roof' && onRoof ? CAMS.photo : CAMS[shot];
	const kc = shot === 'hook' ? ease.inOut(span(frame, 0, cues.side)) : shot === 'loop' ? ease.inOut(span(frame, cues.loop, tl.end - 1 - cues.loop)) : shot === 'roof' && onRoof ? 0 : k;
	const kicks = [at('hook', 'still'), at('side', 'wrong'), at('roof', 'roof'), at('photo', 'phone'), at('catcher', 'catches'), at('shop', 'line'), at('town', 'goat'), at('login', 'hay'), at('sell', 'back')];
	/* smooth zoom punch: 6-frame ease in, 14-frame ease out (no flash, no shake) */
	const punch = kicks.reduce((m, kf) => (frame >= kf - 2 && frame < kf + 18 ? Math.max(m, frame < kf + 4 ? ease.inOut(span(frame, kf - 2, 6)) : 1 - ease.inOut(span(frame, kf + 4, 14))) : m), 0);
	const camera = {position: v3(ca.p, cb.p, kc), target: v3(ca.t, cb.t, kc), fov: lerp(ca.fov, cb.fov, kc) - 3 * punch};

	const blink = frame % 80 < 3;
	const You = (pp: Vec3, facing: number, pose: Pose, expr: Expression) => <Character {...HERO} position={pp} facing={facing} pose={pose} expression={expr} blink={blink} />;
	/* Chewbert with his tattoos; `face` and head turn per beat */
	const Chew = (pp: Vec3, facing: number, o: {mouth?: React.ReactNode; face?: 'neutral' | 'smug' | 'shocked' | 'chew'; chewing?: boolean; headTurn?: number; reveal?: number; hop?: number; roll?: number} = {}) => (
		<group position={[pp[0], pp[1] + (o.hop ?? 0), pp[2]]} rotation={[0, facing, o.roll ?? 0]}>
			<Chewbert frame={frame + 36} chewing={o.chewing ?? true} mouth={o.mouth} face={o.face} headTurn={o.headTurn ?? 0} />
			<GoatInk reveal={o.reveal ?? 1} />
		</group>
	);
	const goatMouth = (pp: Vec3, facing: number): Vec3 => [pp[0] + Math.sin(facing) * 0.5, pp[1] + 0.79, pp[2] + Math.cos(facing) * 0.5];
	const LaptopIn = (pp: Vec3, facing: number, screen: string[]) => (
		<group position={[pp[0] + Math.sin(facing) * 0.4, 1.02, pp[2] + Math.cos(facing) * 0.4]} rotation={[0, facing + Math.PI, 0]} scale={1.25}>
			<Laptop screen={screen} />
		</group>
	);

	let content: React.ReactNode = null;
	if (set === 'inside') {
		/* hook: a hop on "still", then fidgeting. side: he turns round on "turns". roof (inside part): jump to the counter */
		const hopT = shot === 'hook' ? span(frame, at('hook', 'still') - 2, 9) : 0;
		const hop = Math.sin(hopT * Math.PI) * 0.16;
		const fidget = shot === 'hook' ? Math.sin(Math.max(0, frame - at('hook', 'still')) * 0.18) * 0.22 * span(frame, at('hook', 'still'), 6) : 0;
		const turnT = shot === 'side' ? ease.inOut(span(frame, at('side', 'turns') - 2, 9)) : shot === 'roof' ? 1 : 0;
		const jumpT = shot === 'roof' ? ease.inOut(span(frame, at('roof', 'jumps') - 1, 11)) : 0;
		const reveal = shot === 'new' ? 0 : shot === 'loop' ? ease.inOut(span(frame, at('loop', 'holds'), at('loop', 'tattoo') - at('loop', 'holds'))) : 1;
		const goatP: Vec3 = jumpT > 0 ? [lerp(GOAT_C[0], GOAT_CTR[0], jumpT), lerp(GOAT_C[1], GOAT_CTR[1], jumpT) + Math.sin(jumpT * Math.PI) * 0.45, lerp(GOAT_C[2], GOAT_CTR[2], jumpT)] : GOAT_C;
		const facing = Math.PI / 2 + Math.PI * turnT + fidget - (jumpT > 0 ? 0.6 * jumpT : 0);
		const still = shot === 'loop' || shot === 'new' || (shot === 'hook' && frame < at('hook', 'still') - 2);
		const youPose: Pose = shot === 'side' && frame >= at('side', 'says') ? POSES.panic : shot === 'roof' ? POSES.shocked : typing;
		const youExpr: Expression = shot === 'side' && frame >= at('side', 'says') ? 'shocked' : shot === 'roof' ? 'shocked' : shot === 'new' ? 'happy' : 'worried';
		const screen = shot === 'new' || shot === 'loop' ? ['NEW PASSWORD', '••••••••••'] : ['PASSWORD:', PASSWORD.slice(0, 5) + '…'];
		/* the artist's tattooed arm comes in from the bottom right only for the loop line, writes left to right (so it never
		   covers written letters), and is fully gone before the last frame (= frame 0) */
		const armOut = shot === 'loop' ? Math.max(1 - ease.inOut(span(frame, at('loop', 'holds') - 10, 9)), ease.inOut(span(frame, at('loop', 'tattoo') + 1, 8))) : 1;
		content = (
			<group>
				<TattooShop counter={COUNTER} />
				<group position={CHAIR}>
					<TattooChair />
				</group>
				{Chew(goatP, facing, {face: still ? 'neutral' : shot === 'side' && frame >= at('side', 'turns') ? 'smug' : 'chew', chewing: !still, headTurn: turnT > 0.5 ? 0.9 : -0.9, reveal, hop})}
				{You(YOU_I, YOU_F, youPose, youExpr)}
				{LaptopIn(YOU_I, YOU_F, screen)}
				{armOut < 1 ? <InkArm tip={inkAt(reveal)} out={armOut} buzz={Math.sin(frame * 1.7) * 0.003} /> : null}
			</group>
		);
	} else if (set === 'roof') {
		const phoneOn = shot === 'photo';
		const eaten = shot === 'catcher' || (shot === 'photo' && frame >= at('photo', 'eats'));
		const catcherIn = shot === 'catcher' ? span(frame, at('catcher', 'catcher') - 4, 10) : 0;
		const caught = shot === 'catcher' && frame >= at('catcher', 'catches') - 1;
		const mouthP = goatMouth(GOAT_R, Math.PI / 2 - 0.2);
		const netP: Vec3 = caught ? [CATCHER_R[0], 1.82, CATCHER_R[2]] : [CATCHER_R[0] + 0.55, 1.2, CATCHER_R[2] + 0.1];
		const youPose: Pose = phoneOn && !eaten ? phoneUp : shot === 'catcher' ? (caught ? POSES.shocked : POSES.point) : POSES.shocked;
		content = (
			<group>
				<Rooftop />
				{Chew(GOAT_R, Math.PI / 2 - 0.2, {
					mouth: eaten && shot === 'photo' ? (
						<group position={[0, -0.06, 0.06]} rotation={[0.2, 0, 1.4]} scale={1.3}>
							<CallPhone frame={frame} />
						</group>
					) : undefined,
					face: caught ? 'smug' : eaten ? 'chew' : 'neutral',
					headTurn: -0.7,
				})}
				{You(YOU_R, -Math.PI / 2 + 0.35, youPose, eaten ? 'shocked' : 'worried')}
				{phoneOn && !eaten ? (
					<group position={[YOU_R[0] - 0.36, 1.45, YOU_R[2] + 0.12]} rotation={[0, -Math.PI / 2 + 0.6, 0]} scale={1.4}>
						<CallPhone frame={frame} />
					</group>
				) : null}
				{catcherIn > 0 ? (
					<group>
						<Character {...CATCHER_LOOK} position={CATCHER_R} facing={caught ? 0.3 : -Math.PI / 2 + 0.5} pose={caught ? POSES.panic : POSES.point} expression={caught ? 'shocked' : 'happy'} blink={frame % 70 < 3} />
						<group position={netP} rotation={[caught ? 0 : -0.6, 0, caught ? 0 : -0.5]} scale={caught ? 1.5 : 1}>
							<CatchNet bag={caught ? 0.85 : 0.5} />
						</group>
						{caught ? <Stick a={mouthP} b={[netP[0] + 0.2, netP[1] + 0.02, netP[2]]} r={0.022} /> : <Stick a={[CATCHER_R[0] + 0.25, 1.05, CATCHER_R[2] + 0.1]} b={[netP[0], netP[1] - 0.02, netP[2]]} r={0.022} />}
						<group position={[CATCHER_R[0], 1.0, CATCHER_R[2]]}>
							<Puff t={span(frame, at('catcher', 'catcher') - 4, 14)} size={0.9} seed="ct" />
						</group>
					</group>
				) : null}
			</group>
		);
	} else if (set === 'street') {
		/* shop: GOAT SPECIAL in the window, goats queue up on "line". town: every goat has your password */
		const queue = Array.from({length: 8}, (_, i) => i);
		const linedUp = (i: number) => (shot === 'town' ? 1 : ease.out(span(frame, at('shop', 'line') - 2 + Math.floor(i / 2) * 3, 6)));
		const crowd = Array.from({length: 42}, (_, i) => {
			const x = 3.6 - (i % 7) * 1.55 - Math.floor(i / 7) * 0.4;
			const z = -5.0 + Math.floor(i / 7) * 1.25 + ((i * 37) % 10) * 0.05;
			return {x, z: z > -3.4 && z < -2.9 ? z + 0.6 : z, f: ((i * 53) % 7) - 3, y: z < -3.5 || z > 3.5 ? 0.14 : 0};
		});
		content = (
			<group>
				<Street mood="day" />
				<Sign p={[-2.0, 3.09, -6.44]} w={1.6} h={0.4} text="TATTOO" opts={{fg: '#FFFFFF', bg: '#14141A', face: 'sans', weight: 900}} />
				<Sign p={[-1.85, 2.02, -6.47]} w={1.3} h={0.32} text="TATTOO" lit opts={{fg: '#FF4FA3', bg: '#14141A', face: 'sans', weight: 900}} res={160} />
				<group position={[-1.85, 1.36, -6.46]} scale={0.85}>
					<GoatSpecial />
				</group>
				{shot === 'shop' ? (
					<group position={[GOAT_AWN[0], 0.14, GOAT_AWN[2]]} rotation={[0, Math.PI / 2, 0]}>
						<HayBale />
					</group>
				) : null}
				{shot === 'shop'
					? queue.map((i) =>
							linedUp(i) > 0 ? (
								<group key={i} position={[-0.35 - i * 0.42, 0.14, -5.4 + (i % 2) * 0.08]} rotation={[0, Math.PI / 2, 0]} scale={0.85 * linedUp(i)}>
									<Goat frame={frame + i * 7} face={i % 3 ? 'neutral' : 'chew'} blink={(frame + i * 13) % 70 < 3} />
								</group>
							) : null,
						)
					: crowd.map((g, i) => (
							<group key={i} position={[g.x, g.y, g.z]} rotation={[0, g.f * 0.5, 0]}>
								<Goat frame={frame + i * 5} face={i % 4 ? 'neutral' : 'chew'} blink={(frame + i * 11) % 75 < 3} />
								<GoatInk crowd />
							</group>
						))}
				{shot === 'shop' ? Chew(GOAT_AWN, 0.3, {face: 'smug', headTurn: 0}) : Chew(GOAT_CAR, Math.PI / 2 + 0.4, {face: 'smug', headTurn: -0.6})}
				{shot === 'town' ? You([1.2, 0, 0.2], 0.9, POSES.panic, 'shocked') : null}
			</group>
		);
	} else if (set === 'plaza') {
		/* three hundred goats on laptops, seen from behind; screens flip to BUY HAY on "hay" */
		const bought = frame >= at('login', 'hay') - 1;
		const rows = Array.from({length: 48}, (_, i) => ({x: ((i % 6) - 2.5) * 0.85, z: -0.4 - Math.floor(i / 6) * 0.95}));
		content = (
			<group>
				<Street mood="day" clear />
				{rows.map((g, i) => (
					<group key={i} position={[g.x, 0, g.z]}>
						<group rotation={[0, Math.PI, 0]}>
							<Goat frame={frame + i * 3} face="neutral" blink={(frame + i * 9) % 70 < 3} />
							<GoatInk crowd />
						</group>
						<group position={[0, 0.0, -0.55]} scale={1.5}>
							<Laptop screen={bought ? ['BUY HAY', '✓'] : ['₿ LOG IN', '8xQ#7!pZ2k']} />
						</group>
					</group>
				))}
			</group>
		);
	} else if (set === 'hay') {
		content = (
			<group>
				<Street mood="day" clear />
				<group position={[0, 0, -1.6]}>
					<HayMountain />
				</group>
				<Stick a={[0.1, 2.3, -1.6]} b={[0.1, 2.85, -1.6]} r={0.025} />
				<Sign p={[0.1, 2.78, -1.57]} w={1.9} h={0.3} text="YOUR BITCOIN" opts={{fg: '#FFFFFF', bg: '#B3122E', face: 'sans', weight: 900}} />
				{[
					[-1.4, 0.8, -0.6, 0.6],
					[1.3, 1.2, -0.9, -0.7],
					[-1.15, 1.55, -1.1, 0.3],
					[0.8, 0.4, -0.2, -1.2],
				].map(([x, y, z, f], i) => (
					<group key={i} position={[x!, y!, z!]} rotation={[0, f!, 0]}>
						<Goat frame={frame + i * 9} face="chew" blink={(frame + i * 17) % 70 < 3} />
						<GoatInk crowd />
					</group>
				))}
				{You([0.55, 0, 1.0], -0.2, POSES.worried, 'sad' as Expression)}
			</group>
		);
	} else {
		/* sell: Chewbert behind his HAY stand, slides the briefcase back on "back" */
		const backT = ease.inOut(span(frame, at('sell', 'back') - 3, 10));
		const goatP: Vec3 = [STAND[0] + 0.1, STAND[1] + 1.05, STAND[2] + 0.05];
		content = (
			<group>
				<Street mood="day" clear />
				<group position={STAND}>
					<HayStand />
				</group>
				{Chew(goatP, -0.9, {face: backT > 0 ? 'smug' : 'chew', headTurn: 0.4})}
				<group position={[lerp(goatP[0] - 0.45, -0.55, backT), lerp(1.25, 1.05, backT) + Math.sin(backT * Math.PI) * 0.25, lerp(goatP[2] + 0.2, -3.45, backT)]} rotation={[0, 0.5, 0]}>
					<Briefcase open={backT > 0.9 ? 1 : 0} scale={1.3} />
				</group>
				{You([-0.85, 0.14, -3.55], 0.65, backT > 0.8 ? POSES.cheer : POSES.stand, backT > 0.8 ? 'happy' : 'worried')}
			</group>
		);
	}

	const outdoor = set !== 'inside';
	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(outdoor ? 'street' : 'shop', 'day')} sky={outdoor ? '#9ED3F0' : '#2F5D62'}>
			{content}
		</Stage3D>
	);
};
