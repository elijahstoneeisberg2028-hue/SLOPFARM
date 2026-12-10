/**
 * FICTIONAL 3D comedy: Money Mistakes "You Paid Your 2010 Rent in Bitcoin." Made-up characters, no brands.
 * 2010 doorstep (you hand a glowing Bitcoin to landlord Chewbert) -> he shreds the receipt, eats the mat, hides the coin in the
 * mailbox -> a year later it is a vault -> today it is Chewbert Tower -> late fee "2010" -> the lease says SIGNED: YOU.
 * Loop: the last line stops mid-sentence ("every month, you...") and the last frames are the frame-0 handoff
 * (PRE = 6 mapFrame). Keyed to samples/rent/timeline.json.
 */
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES} from '../kit/Characters3D';
import {B, RoomSet, roomStage} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Goat} from '../kit/BuyLow3D';
import {Sign, Skyscraper} from '../kit/Buildings3D';
import {CryptoCoin} from '../kit/Comedy3D';
import {CashPile} from '../kit/Money3D';
import {TimeMachine} from '../kit/Retro3D';
import {Invoice} from '../kit/Friend3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, walkPath} from '../kit/Motion3D';
import {Debris, MoneyBurst} from '../kit/Physics3D';
import {POLISH} from '../kit/Style3D';
import {arc, clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'take', 'vault', 'tower', 'late', 'lease', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

export const phases = (tl: Timeline) => {
	const at = (s: string, w: string, n = 0) => cueOf(tl, s, w, n) + 2;
	const last = tl.end - 1;
	return {
		at,
		last,
		take: cueOf(tl, 'take'),
		shred: at('take', 'shreds'),
		mat: at('take', 'welcome'),
		vault: cueOf(tl, 'vault'),
		year: at('vault', 'year'),
		vaultWord: at('vault', 'vault', 1),
		tower: cueOf(tl, 'tower'),
		late: cueOf(tl, 'late'),
		fee: at('late', 'fee'),
		lease: cueOf(tl, 'lease'),
		signed: at('lease', 'signed'),
		loop: cueOf(tl, 'loop'),
		mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
	};
};

const cam = (p: Vec3, t: Vec3, fov = 44): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/* ───────────── layout (street set; storefronts sit behind the house wall) ───────────── */
const YOU: Vec3 = [-0.75, 0.14, -3.7];
const LORD: Vec3 = [0.35, 0.14, -3.85];
const DOOR: Vec3 = [-1.3, 0.14, -4.6];
const BOX: Vec3 = [1.6, 0.14, -4.0];
const MACHINE: Vec3 = [-2.4, 0.14, -3.3];
const TOWER: Vec3 = [0.3, 0.14, -9.4];
const BALCONY: Vec3 = [0.3, 4.4, -6.3];

/* ───────────── glowing Bitcoin ───────────── */
const haloMat = new THREE.MeshBasicMaterial({color: '#FFC23A', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false});
const haloMat2 = new THREE.MeshBasicMaterial({color: '#FFE9A0', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false});
const sparkMat = new THREE.MeshBasicMaterial({color: '#FFF3C4'});
const GlowCoin: React.FC<{fr: number; r?: number}> = ({fr, r = 0.085}) => {
	const pulse = 1 + 0.12 * Math.sin(fr * 0.45);
	return (
		<group>
			<group rotation={[0, fr * 0.12, 0]}>
				<CryptoCoin radius={r} text="BTC" />
			</group>
			<mesh material={haloMat} scale={r * 2.4 * pulse}><sphereGeometry args={[1, 16, 12]} /></mesh>
			<mesh material={haloMat2} scale={r * 1.4 * pulse}><sphereGeometry args={[1, 12, 10]} /></mesh>
			{[0, 1, 2, 3, 4].map((i) => {
				const a = fr * 0.22 + (i * Math.PI * 2) / 5;
				return <mesh key={i} material={sparkMat} position={[Math.cos(a) * r * 2.2, 0.03 * Math.sin(a * 2), Math.sin(a) * r * 2.2]} scale={0.012}><octahedronGeometry args={[1, 0]} /></mesh>;
			})}
		</group>
	);
};

/** Mailbox that bulges (bulge 0..1), then pops into a steel vault (isVault). */
const MailVault: React.FC<{bulge: number; isVault: boolean; pop: number}> = ({bulge, isVault, pop}) => {
	const s = 1 + 0.45 * bulge;
	const popS = isVault ? 1 + 0.35 * Math.max(0, 1 - pop / 8) : 1;
	return (
		<group position={BOX} scale={popS}>
			{!isVault ? (
				<group>
					<B p={[0, 0.5, 0]} s={[0.07, 1.0, 0.07]} c="#6B5B4B" />
					<group position={[0, 1.12, 0]} scale={[s, s, s]}>
						<B p={[0, 0, 0]} s={[0.3, 0.26, 0.52]} c="#2D5E8C" />
						<B p={[0, 0.16, 0]} s={[0.32, 0.06, 0.54]} c="#234C73" />
						<B p={[0.17, 0.1, 0.1]} s={[0.02, 0.2, 0.12]} c="#C62828" />
					</group>
				</group>
			) : (
				<group>
					<B p={[0, 0.62, 0]} s={[1.5, 1.2, 1.1]} c="#7C8794" />
					<B p={[0, 0.62, 0.56]} s={[1.2, 0.95, 0.04]} c="#5E6874" />
					<mesh position={[0, 0.62, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
						<cylinderGeometry args={[0.2, 0.2, 0.06, 12]} />
						<meshStandardMaterial color="#FFC93C" emissive="#FF9F00" emissiveIntensity={0.6} metalness={0.6} roughness={0.3} />
					</mesh>
					<B p={[0, 1.28, 0]} s={[1.56, 0.08, 1.16]} c="#4B5560" />
				</group>
			)}
		</group>
	);
};

export const Rent3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const raw = useCurrentFrame();
	const P = phases(tl);
	const fr = P.mapFrame(raw);
	const cues = shotCues(tl);
	const shot: Shot = fr < 0 ? 'hook' : shotAt(cues, fr);
	const local = Math.max(0, fr - cues[shot]);
	const today = shot === 'tower' || shot === 'late' || shot === 'lease';

	/* ── state ── */
	const eaten = fr >= P.mat ? clamp01((fr - P.mat) / 10) : 0;
	const hasReceipt = !(fr >= P.shred) || fr < 0;
	const coinInHand = shot === 'hook' || shot === 'loop';
	const coinInMouth = shot === 'take';
	const bulge = shot === 'vault' ? sm((fr - P.year) / Math.max(6, P.vaultWord - P.year)) : 0;
	const isVault = shot === 'vault' && fr >= P.vaultWord;

	/* ── cameras ── */
	const close0 = cam([1.15, 1.4, -0.95], [-0.1, 1.25, -3.8], 44);
	const wide0 = cam([1.2, 1.8, 0.7], [0.1, 1.15, -3.8], 48);
	let camera: Cam;
	if (shot === 'hook') {
		camera = mixCam(close0, wide0, sm((fr + 4) / 50));
	} else if (shot === 'take') {
		camera = mixCam(cam([0.3, 1.35, -0.9], [-0.4, 0.95, -3.9], 46), cam([0.1, 1.2, -0.5], [-0.4, 0.8, -3.9], 46), sm(local / 60));
		camera = impact(camera, fr, P.shred, 0.9, 8);
	} else if (shot === 'vault') {
		camera = mixCam(cam([3.6, 2.0, -0.4], [1.2, 0.9, -4.0], 48), cam([3.3, 1.8, -0.5], [1.2, 0.85, -4.0], 48), sm(local / 60));
		camera = impact(camera, fr, P.vaultWord, 1.5, 12);
	} else if (shot === 'tower') {
		camera = mixCam(cam([0.7, 0.9, 0.4], [0.3, 5.0, -8.0], 62), cam([0.5, 1.3, 0.2], [0.3, 4.6, -7.6], 60), sm(local / 70));
		camera = snapZoom(camera, fr, P.tower, 0.85, 5);
	} else if (shot === 'late') {
		camera = mixCam(cam([0.6, 1.2, 0.2], [0.1, 3.0, -4.6], 62), cam([0.4, 1.1, -0.1], [0.0, 2.2, -3.6], 56), sm((fr - P.fee) / 14));
		camera = impact(camera, fr, P.fee + 12, 1.4, 12);
	} else if (shot === 'lease') {
		camera = mixCam(cam([0.05, 1.5, 0.5], [0, 1.45, -3.0], 44), cam([0.02, 1.4, -0.05], [0, 1.4, -3.0], 44), sm(local / Math.max(20, P.signed - cues.lease + 20)));
	} else {
		camera = mixCam(cam([-1.0, 1.45, -0.7], [-1.4, 1.1, -3.4], 46), close0, sm(local / Math.max(8, P.last - cues.loop - PRE - 2)));
	}
	camera = handheld(camera, fr, shot === 'lease' ? 0.2 : 0.4, 47);

	/* ── characters ── */
	const walk = walkPath([[MACHINE[0] + 0.5, 0.14, MACHINE[2] - 0.3], YOU], fr, cues.loop + 6, {speed: 1.1});
	const loopWalk = shot === 'loop' && fr < P.last - PRE ? walk : null;
	const youMotion = loopWalk ?? {position: YOU, facing: 1.25, pose: shot === 'hook' ? POSES.give : POSES.shocked};
	const youFace = shot === 'lease' ? 'shocked' : shot === 'late' ? 'worried' : shot === 'hook' || shot === 'loop' ? 'worried' : 'shocked';

	const tossT = shot === 'late' ? clamp01((fr - P.late - 4) / 14) : 0;
	const feeInvoice = arc([BALCONY[0], BALCONY[1] + 0.3, BALCONY[2]], [-0.1, 1.7, -2.4], 1.4, ease.inOut(tossT));

	const sky = today ? '#31264A' : '#9ED3F0';
	const stage = roomStage('street', today ? 'evening' : 'day');

	return (
		<Stage3D
			width={width}
			height={height}
			camera={toStage(camera)}
			{...stage}
			sky={sky}
			polish={{...POLISH, bloom: 0.12, vignette: 0.38, grade: 0.4}}
			avoid={false}
		>
			<RoomSet kind="street" mood={today ? 'evening' : 'day'} frame={fr} />

			{!today && (
				<group>
					{/* the 2010 house: wall, door, lease on the door, welcome mat */}
					<B p={[-0.2, 1.4, -4.78]} s={[4.6, 2.8, 0.2]} c="#C9885B" />
					<B p={[-0.2, 2.85, -4.78]} s={[4.8, 0.14, 0.3]} c="#7A4A2B" />
					<B p={[DOOR[0], 1.1, DOOR[2] - 0.12]} s={[0.95, 2.0, 0.06]} c="#5A3A22" />
					<B p={[1.0, 1.6, DOOR[2] - 0.12]} s={[0.9, 0.8, 0.05]} c="#A8D5E8" />
					<B p={[DOOR[0] + 0.7, 1.5, DOOR[2] - 0.05]} s={[0.3, 0.4, 0.02]} c="#FFFFFF" />
					<Sign p={[DOOR[0] + 0.7, 1.5, DOOR[2] - 0.035]} w={0.26} h={0.36} text="LEASE" opts={{fg: '#1A1A1A', bg: '#FFFFFF', face: 'sans', weight: 800}} res={96} />
					{/* original wall poster: Chewbert in a space helmet (easter egg), with a tiny goat perched on top */}
					<group position={[0.78, 1.75, -4.63]}>
						<B p={[0, 0, 0]} s={[0.6, 0.86, 0.02]} c="#0B1030" />
						<mesh position={[0.12, 0.2, 0.02]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#E8873A" emissive="#B5541A" emissiveIntensity={0.5} flatShading /></mesh>
						<group position={[-0.05, -0.12, 0.05]} scale={0.3}><Goat frame={0} face="smug" helmet /></group>
						<Sign p={[0, -0.33, 0.02]} w={0.52} h={0.1} text="JUPITER INCIDENT" opts={{fg: '#FFFFFF', bg: '#0B1030', face: 'sans', weight: 900}} res={100} />
						<Sign p={[0, 0.37, 0.02]} w={0.3} h={0.09} text="2011" opts={{fg: '#FFD400', bg: '#0B1030', face: 'sans', weight: 900}} res={100} />
						<group position={[-0.22, 0.46, 0.02]} scale={0.12}><Goat frame={0} face="neutral" /></group>
					</group>
					<group position={[DOOR[0], 0.16, -4.05]} scale={[1 - eaten, 1, 1 - eaten]}>
						<B p={[0, 0, 0]} s={[1.0, 0.04, 0.6]} c="#8E5B3A" />
					</group>
					<MailVault bulge={bulge} isVault={isVault} pop={fr - P.vaultWord} />
					{shot === 'loop' && (
						<group position={MACHINE}>
							<TimeMachine active={0.6} smoke={0.5} open={1} frame={fr} year="2010" />
						</group>
					)}
				</group>
			)}

			{today && (
				<group>
					<group position={TOWER} scale={3.0}>
						<Skyscraper height={3.4} lights={0.8} frame={fr} sign="CHEWBERT TOWER" />
					</group>
					<B p={[BALCONY[0], BALCONY[1] - 0.12, BALCONY[2]]} s={[2.2, 0.16, 1.1]} c="#2B2D42" />
					<group position={[BALCONY[0] - 0.55, BALCONY[1] - 0.04, BALCONY[2]]}>
						<CashPile level={1} width={0.7} depth={0.6} height={0.5} seed="rent-balcony" />
					</group>
				</group>
			)}

			{/* you */}
			{shot !== 'lease' && (
				<Actor
					{...HERO}
					m={youMotion}
					expression={youFace}
					rightHand={coinInHand && !(shot === 'loop' && loopWalk) ? <GlowCoin fr={fr} /> : undefined}
				/>
			)}

			{/* landlord Chewbert: doorstep (2010) or balcony (today) */}
			{shot !== 'lease' && (
				<group position={today ? [BALCONY[0] + 0.25, BALCONY[1], BALCONY[2]] : LORD} rotation={[0, today ? 0.15 : -1.15, 0]} scale={today ? 1.5 : 1.1}>
					<Chewbert
						frame={fr + 36}
						face={today || shot === 'vault' ? 'smug' : coinInMouth ? 'smug' : 'chew'}
						chewing={!today && shot !== 'vault'}
						mouth={coinInMouth ? <GlowCoin fr={fr} r={0.05} /> : undefined}
					/>
					{today && (
						<group position={[0, 1.02, 0.38]}>
							<B p={[0, 0, 0]} s={[0.16, 0.08, 0.16]} c="#FFD400" />
							<B p={[-0.06, 0.06, 0.06]} s={[0.03, 0.05, 0.03]} c="#FFD400" />
							<B p={[0.06, 0.06, 0.06]} s={[0.03, 0.05, 0.03]} c="#FFD400" />
							<B p={[0, 0.06, -0.06]} s={[0.03, 0.05, 0.03]} c="#FFD400" />
						</group>
					)}
				</group>
			)}

			{/* the lease close-up */}
			{shot === 'lease' && (
				<group>
					<B p={[0, 1.5, -3.2]} s={[3.2, 3.4, 0.05]} c="#0E0B16" />
					<B p={[0, 1.48, -3.02]} s={[1.3, 1.75, 0.03]} c="#CFC6AE" />
					<Sign p={[0, 2.22, -3.0]} w={1.0} h={0.2} text="LEASE" opts={{fg: '#1A1A1A', bg: '#CFC6AE', face: 'serif', weight: 900}} res={120} />
					<Sign p={[0, 1.9, -3.0]} w={1.1} h={0.12} text="RENT DUE IN BITCOIN" opts={{fg: '#1A1A1A', bg: '#CFC6AE', face: 'sans', weight: 900}} res={120} />
					<Sign p={[0, 1.72, -3.0]} w={1.1} h={0.15} text="FOREVER." opts={{fg: '#B3122E', bg: '#CFC6AE', face: 'sans', weight: 900}} res={120} />
					<Sign p={[0, 1.5, -3.0]} w={1.1} h={0.07} text="4. CHEWBERT MAY EAT 5." opts={{fg: '#333333', bg: '#CFC6AE', face: 'sans', weight: 800}} res={120} />
					<Sign p={[0, 1.38, -3.0]} w={1.1} h={0.07} text="5. SEE CLAUSE 4." opts={{fg: '#333333', bg: '#CFC6AE', face: 'sans', weight: 800}} res={120} />
					<Sign p={[0, 1.26, -3.0]} w={1.1} h={0.07} text="6. NO REFUNDS. NO GOATS." opts={{fg: '#333333', bg: '#CFC6AE', face: 'sans', weight: 800}} res={120} />
					<Sign p={[0, 1.04, -3.0]} w={0.8} h={0.13} text="SIGNED:" opts={{fg: '#444444', bg: '#CFC6AE', face: 'sans', weight: 800}} res={120} />
					{fr >= P.signed && <Sign p={[0, 0.82, -3.0]} w={0.9} h={0.3} text="YOU" opts={{fg: '#1B3FA0', bg: '#CFC6AE', face: 'serif', weight: 900, italic: true}} res={140} />}
				</group>
			)}

			{/* shred + eat bursts, vault burst, late-fee invoice */}
			{shot === 'take' && fr >= P.shred && fr < P.mat + 20 && (
				<Debris
					center={[-0.1, 1.3, -3.7]}
					n={16}
					frame={fr}
					at={P.shred}
					opts={{speed: 1.8, up: 1.8, gravity: 0.35, drag: 1.4, ground: 0.14, seed: 'shred'}}
					piece={() => (
						<mesh scale={[0.05, 0.005, 0.07]}>
							<boxGeometry args={[1, 1, 1]} />
							<meshStandardMaterial color="#FFFFFF" />
						</mesh>
					)}
				/>
			)}
			{shot === 'vault' && <MoneyBurst center={[BOX[0], 1.0, BOX[2] + 0.5]} frame={fr} at={P.vaultWord} bills={26} coins={14} power={1.1} seed="rent1" />}
			{shot === 'late' && tossT > 0 && tossT < 1 && (
				<group position={feeInvoice} rotation={[tossT * 5, tossT * 2, 0]}>
					<Invoice title="LATE FEE" item="2010" amount="PAY NOW" scale={0.9} />
				</group>
			)}
			{shot === 'late' && tossT >= 1 && (
				<group position={[-0.1, 1.55, -2.4]} scale={1.1}>
					<Invoice title="LATE FEE" item="2010" amount="PAY NOW" scale={0.9} />
				</group>
			)}
		</Stage3D>
	);
};
