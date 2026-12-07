/**
 * Kit for "Your Money Got a Job" (FICTIONAL comedy): a walking one-dollar bill with a face and a tiny tie (generic,
 * no real banknote design or portrait), plus office/street props: copier, nameplate, box of desk stuff, SOLD banner,
 * podium, coffee cup.
 */
import React from 'react';
import * as THREE from 'three';
import {Sign} from './Buildings3D';
import {mc} from './Rooms3D';
import type {Vec3} from './materials';

/* ───────── the dollar ───────── */
const billTexCache = new Map<string, THREE.CanvasTexture>();
const billTex = () => {
	const hit = billTexCache.get('bill');
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 416;
	const g = c.getContext('2d')!;
	g.fillStyle = '#9FCB8C';
	g.fillRect(0, 0, 256, 416);
	g.strokeStyle = '#4C7A43';
	g.lineWidth = 10;
	g.strokeRect(12, 12, 232, 392);
	g.lineWidth = 3;
	g.strokeRect(26, 26, 204, 364);
	// guilloche-ish lines
	g.globalAlpha = 0.25;
	for (let i = 0; i < 18; i++) {
		g.beginPath();
		g.arc(128, 208, 40 + i * 9, 0, Math.PI * 2);
		g.stroke();
	}
	g.globalAlpha = 1;
	// face oval (left plain for the 3D face)
	g.fillStyle = '#D9EDCB';
	g.beginPath();
	g.ellipse(128, 150, 88, 104, 0, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = '#4C7A43';
	g.lineWidth = 5;
	g.stroke();
	// corner 1s + big $1 at the bottom
	g.fillStyle = '#2F5A2A';
	g.font = '900 54px sans-serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	for (const [x, y] of [[52, 56], [204, 56], [52, 362], [204, 362]] as const) g.fillText('1', x, y);
	g.font = '900 86px sans-serif';
	g.fillText('$1', 128, 320);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	billTexCache.set('bill', t);
	return t;
};
const billMats = new Map<string, THREE.Material>();
const billMat = () => {
	if (!billMats.has('m')) billMats.set('m', new THREE.MeshStandardMaterial({map: billTex(), roughness: 0.8, envMapIntensity: 0.2}));
	return billMats.get('m')!;
};

export type DollarFace = 'neutral' | 'happy' | 'smug' | 'angry' | 'shocked';
export type DollarArms = {l: number; r: number; lFwd?: number; rFwd?: number};
const INK = '#151515';
const LIMB = '#2F5A2A';

/** A walking one-dollar bill (about 1.6 m tall at scale 1, front = +Z). `walk` = stride phase (radians, 0 = still),
 *  `talk` 0..1 opens the mouth, `arms` raise each arm sideways (radians). */
export const DollarGuy: React.FC<{face?: DollarFace; walk?: number; talk?: number; arms?: DollarArms; blink?: boolean; tie?: string; rightHand?: React.ReactNode}> = ({face = 'neutral', walk = 0, talk = 0, arms = {l: 0.25, r: 0.25}, blink = false, tie = '#C0392B', rightHand}) => {
	const swing = Math.sin(walk) * 0.55;
	const bob = walk ? Math.abs(Math.cos(walk)) * 0.04 : 0;
	const eyeY = 1.3;
	const eyeS: Vec3 = blink ? [1, 0.15, 1] : face === 'shocked' ? [1.15, 1.25, 1] : face === 'happy' ? [1, 0.6, 1] : [1, 1, 1];
	const brow = face === 'angry' ? 0.45 : face === 'smug' ? 0.15 : face === 'shocked' ? -0.2 : 0;
	const browY = face === 'shocked' ? 0.11 : 0.085;
	const mouthOpen = Math.max(talk, face === 'shocked' ? 0.7 : 0);
	return (
		<group position={[0, bob, 0]}>
			{/* the bill */}
			<mesh position={[0, 1.05, 0]} castShadow receiveShadow material={billMat()}>
				<boxGeometry args={[0.62, 1.0, 0.04]} />
			</mesh>
			{/* face */}
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.095, eyeY, 0.03]}>
					<mesh scale={eyeS} material={mc('#FFFFFF', 0.4)}>
						<sphereGeometry args={[0.055, 10, 8]} />
					</mesh>
					{!blink ? (
						<mesh position={[0, -0.005, 0.045]} material={mc(INK, 0.4)}>
							<sphereGeometry args={[0.024, 8, 6]} />
						</mesh>
					) : null}
					<mesh position={[0, browY, 0.03]} rotation={[0, 0, s * brow]} material={mc(INK, 0.5)}>
						<boxGeometry args={[0.1, 0.022, 0.02]} />
					</mesh>
				</group>
			))}
			{mouthOpen > 0.05 ? (
				<mesh position={[0, 1.16, 0.025]} scale={[1, 0.4 + mouthOpen, 1]} material={mc('#3A0F0F', 0.5)}>
					<boxGeometry args={[0.13, 0.07, 0.02]} />
				</mesh>
			) : face === 'happy' || face === 'smug' ? (
				<mesh position={[face === 'smug' ? 0.02 : 0, 1.18, 0.025]} rotation={[0, 0, Math.PI + (face === 'smug' ? 0.3 : 0)]} material={mc(INK, 0.5)}>
					<torusGeometry args={[0.055, 0.012, 4, 10, Math.PI]} />
				</mesh>
			) : (
				<mesh position={[0, 1.16, 0.025]} rotation={[0, 0, face === 'angry' ? Math.PI : 0]} material={mc(INK, 0.5)}>
					{face === 'angry' ? <torusGeometry args={[0.05, 0.012, 4, 10, Math.PI]} /> : <boxGeometry args={[0.11, 0.02, 0.02]} />}
				</mesh>
			)}
			{/* tiny tie */}
			<group position={[0, 1.0, 0.03]}>
				<mesh material={mc(tie, 0.5)}>
					<boxGeometry args={[0.07, 0.05, 0.02]} />
				</mesh>
				<mesh position={[0, -0.12, 0]} rotation={[0, 0, Math.PI / 4]} material={mc(tie, 0.5)}>
					<boxGeometry args={[0.09, 0.09, 0.018]} />
				</mesh>
				<mesh position={[0, -0.06, 0]} material={mc(tie, 0.5)}>
					<boxGeometry args={[0.06, 0.12, 0.018]} />
				</mesh>
			</group>
			{/* arms */}
			{([-1, 1] as const).map((s) => {
				const up = s < 0 ? arms.l : arms.r;
				const fwd = (s < 0 ? arms.lFwd : arms.rFwd) ?? 0;
				const sw = walk ? -s * swing * 0.6 : 0;
				return (
					<group key={s} position={[s * 0.32, 1.2, 0]} rotation={[-(fwd + sw), 0, s * up]}>
						<mesh position={[0, -0.22, 0]} castShadow material={mc(LIMB, 0.7)}>
							<cylinderGeometry args={[0.035, 0.03, 0.44, 6]} />
						</mesh>
						<mesh position={[0, -0.48, 0]} castShadow material={mc('#FFFFFF', 0.6)}>
							<boxGeometry args={[0.1, 0.11, 0.08]} />
						</mesh>
						{s > 0 && rightHand ? <group position={[0, -0.52, 0.04]}>{rightHand}</group> : null}
					</group>
				);
			})}
			{/* legs */}
			{([-1, 1] as const).map((s) => (
				<group key={s} position={[s * 0.13, 0.56, 0]} rotation={[s * swing, 0, 0]}>
					<mesh position={[0, -0.26, 0]} castShadow material={mc(LIMB, 0.7)}>
						<cylinderGeometry args={[0.04, 0.035, 0.52, 6]} />
					</mesh>
					<mesh position={[0, -0.53, 0.05]} castShadow material={mc(INK, 0.5)}>
						<boxGeometry args={[0.12, 0.07, 0.2]} />
					</mesh>
				</group>
			))}
		</group>
	);
};

/* ───────── props ───────── */
/** Office copier (front = +Z). `out` 0..1 = how far the latest sheet has come out. */
export const Copier: React.FC<{lit?: boolean}> = ({lit = true}) => (
	<group>
		<mesh position={[0, 0.5, 0]} castShadow receiveShadow material={mc('#D8DCE0', 0.6)}>
			<boxGeometry args={[1.0, 1.0, 0.7]} />
		</mesh>
		<mesh position={[0, 1.05, -0.02]} castShadow material={mc('#BFC4C9', 0.6)}>
			<boxGeometry args={[0.95, 0.1, 0.62]} />
		</mesh>
		<mesh position={[0.3, 1.11, 0.22]} material={mc('#2E86C1', 0.4, lit ? '#3FA0E0' : undefined, 0.8)}>
			<boxGeometry args={[0.22, 0.02, 0.12]} />
		</mesh>
		<mesh position={[0.2, 1.12, 0.26]} material={mc('#27AE60', 0.4, '#3DDC84', 0.9)}>
			<boxGeometry args={[0.05, 0.02, 0.05]} />
		</mesh>
		<mesh position={[0, 0.72, 0.36]} material={mc('#3A3F45', 0.5)}>
			<boxGeometry args={[0.7, 0.05, 0.04]} />
		</mesh>
		<mesh position={[0, 0.66, 0.5]} rotation={[-0.15, 0, 0]} castShadow material={mc('#9AA0A6', 0.6)}>
			<boxGeometry args={[0.6, 0.02, 0.3]} />
		</mesh>
		{[0, 1, 2].map((i) => (
			<mesh key={i} position={[0, 0.2 + i * 0.13, 0.355]} material={mc('#C9CDD2', 0.6)}>
				<boxGeometry args={[0.85, 0.1, 0.01]} />
			</mesh>
		))}
	</group>
);

/** Desk nameplate with text (front = +Z). */
export const Nameplate: React.FC<{text: string; w?: number}> = ({text, w = 0.5}) => (
	<group>
		<mesh position={[0, 0.06, 0]} rotation={[-0.3, 0, 0]} castShadow material={mc('#2B2B2B', 0.4)}>
			<boxGeometry args={[w, 0.12, 0.04]} />
		</mesh>
		<Sign p={[0, 0.065, 0.025]} r={[-0.3, 0, 0]} w={w - 0.04} h={0.09} text={text} lit opts={{fg: '#F1C84B', face: 'sans', weight: 900}} />
	</group>
);

/** Cardboard box of desk stuff (carried at chest height). */
export const DeskBox: React.FC = () => (
	<group>
		<mesh castShadow material={mc('#C89B63', 0.9)}>
			<boxGeometry args={[0.5, 0.3, 0.36]} />
		</mesh>
		<mesh position={[-0.12, 0.2, 0]} castShadow material={mc('#C46A3C', 0.8)}>
			<cylinderGeometry args={[0.06, 0.05, 0.12, 6]} />
		</mesh>
		{[-0.15, -0.1, -0.08].map((x, i) => (
			<mesh key={i} position={[x + i * 0.02, 0.3, 0]} rotation={[0, 0, (i - 1) * 0.4]} material={mc('#4FB45E', 0.8)}>
				<boxGeometry args={[0.04, 0.16, 0.02]} />
			</mesh>
		))}
		<mesh position={[0.1, 0.19, 0.04]} castShadow material={mc('#F4F1EA', 0.6)}>
			<cylinderGeometry args={[0.045, 0.045, 0.1, 8]} />
		</mesh>
		<mesh position={[0.12, 0.2, -0.1]} rotation={[0.2, 0, 0.1]} castShadow material={mc('#3A2A1C', 0.6)}>
			<boxGeometry args={[0.18, 0.14, 0.02]} />
		</mesh>
	</group>
);

/** Big red SOLD banner (front = +Z). */
export const SoldBanner: React.FC<{text?: string; w?: number}> = ({text = 'SOLD', w = 2.2}) => (
	<group rotation={[0, 0, -0.08]}>
		<mesh castShadow material={mc('#D62020', 0.6)}>
			<boxGeometry args={[w, w * 0.32, 0.05]} />
		</mesh>
		<Sign p={[0, 0, 0.03]} w={w * 0.9} h={w * 0.26} text={text} lit opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
	</group>
);

/** Campaign podium with a banner (front = +Z). */
export const Podium: React.FC<{text?: string}> = ({text = 'VOTE $1'}) => (
	<group>
		<mesh position={[0, 0.2, 0]} castShadow receiveShadow material={mc('#2C3E70', 0.7)}>
			<boxGeometry args={[2.4, 0.4, 1.4]} />
		</mesh>
		<mesh position={[0, 0.95, 0.35]} castShadow material={mc('#E8E4DA', 0.6)}>
			<boxGeometry args={[0.7, 1.1, 0.4]} />
		</mesh>
		<mesh position={[0, 0.95, 0.56]} material={mc('#C0392B', 0.6)}>
			<boxGeometry args={[0.6, 0.5, 0.02]} />
		</mesh>
		<Sign p={[0, 0.95, 0.575]} w={0.56} h={0.2} text="$1" lit opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
		<mesh position={[0, 2.9, -0.5]} castShadow material={mc('#2C3E70', 0.6)}>
			<boxGeometry args={[3.4, 0.8, 0.06]} />
		</mesh>
		<Sign p={[0, 2.9, -0.46]} w={3.1} h={0.6} text={text} lit opts={{fg: '#FFFFFF', face: 'sans', weight: 900}} />
		{[-1.6, 1.6].map((x) => (
			<mesh key={x} position={[x, 1.5, -0.5]} castShadow material={mc('#8A8F96', 0.5)}>
				<cylinderGeometry args={[0.04, 0.04, 3.0, 6]} />
			</mesh>
		))}
	</group>
);

/** Paper coffee cup with lid and sleeve. */
export const CoffeeCup: React.FC<{scale?: number}> = ({scale = 1}) => (
	<group scale={scale}>
		<mesh position={[0, 0.07, 0]} castShadow material={mc('#F4F1EA', 0.6)}>
			<cylinderGeometry args={[0.045, 0.035, 0.14, 8]} />
		</mesh>
		<mesh position={[0, 0.07, 0]} material={mc('#A0683E', 0.8)}>
			<cylinderGeometry args={[0.046, 0.042, 0.05, 8]} />
		</mesh>
		<mesh position={[0, 0.15, 0]} material={mc('#2B2B2B', 0.5)}>
			<cylinderGeometry args={[0.05, 0.048, 0.02, 8]} />
		</mesh>
	</group>
);
