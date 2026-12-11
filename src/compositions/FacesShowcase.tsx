/**
 * LOOK OVERHAUL step 2 showcase: faces and characters (kit/Faces3D.tsx, Character `kit`, Goat/Chewbert `hd`).
 * Cards (2.5 s each): old hero vs new hero; the acting face through its moods (lids, pupils, mouths with teeth and
 * tongue); the 8 sculpted hairstyles with painted faces and beards; the 10 uniforms; Chewbert old vs HD with a yawn.
 * Stills (on the PC): node tools/stills.cjs FacesShowcase out/faces 0.4 40 100 130 160 190 265 340 380 415 440
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, HERO, POSES, person} from '../components/three/kit/Characters3D';
import {Chewbert} from '../components/three/kit/Vending3D';
import {FeetShadows} from '../components/three/kit/Look3D';
import {SCULPT_HAIRS, UNIFORMS_LIST, blinkAt, lipSyncRig, mixRig, paintFor, rigFor, type FaceMood} from '../components/three/kit/Faces3D';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';

const PER = 75;
const CARDS = ['OLD vs NEW', 'ACTING FACE', 'HAIR + FACES', 'UNIFORMS', 'CHEWBERT HD'] as const;
export const FACES_SHOWCASE_FRAMES = PER * CARDS.length;

const MOODS: FaceMood[] = ['neutral', 'deadpan', 'smug', 'shocked', 'angry', 'worried', 'yawn', 'shout', 'happy', 'tired'];

const Studio: React.FC<{cam: [number, number, number]; target: [number, number, number]; fov: number; children: React.ReactNode}> = ({cam, target, fov, children}) => (
	<Stage3D width={1080} height={1920} camera={{position: cam, target, fov}} look="day" lowPoly floor={0} grade="home" lighting="shot" keySide="left" lightTarget={[target[0], 1.4, 0]} blur={0.6}>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[60, 60]} />
			<meshStandardMaterial color="#B9A98E" roughness={0.95} />
		</mesh>
		<mesh position={[0, 3, -3]} receiveShadow>
			<planeGeometry args={[60, 8]} />
			<meshStandardMaterial color="#D9C7A6" roughness={0.95} />
		</mesh>
		{children}
	</Stage3D>
);

const Card: React.FC<{i: number; f: number; frame: number}> = ({i, f, frame}) => {
	if (i === 0) {
		// old hero (left) vs kit hero (right), talking
		const ls = lipSyncRig(f, [8, 20, 33, 47, 60]);
		const t = ls.open;
		return (
			<Studio cam={[0, 1.55, 2.3]} target={[0, 1.5, 0]} fov={30}>
				<Character {...HERO} position={[-0.42, 0, 0]} facing={0.25} pose={POSES.stand} talk={t} blink={f % 60 < 3} />
				<Character {...HERO} position={[0.42, 0, 0]} facing={-0.25} pose={POSES.stand} talk={t} kit={{face: {...rigFor('neutral'), ...ls}, paint: paintFor('hero'), detail: true, sculpt: 'crop', blink: blinkAt(frame, 'hero')}} />
			</Studio>
		);
	}
	if (i === 1) {
		// the acting face: a new mood every 15 frames, eased over 4 frames, eyes darting
		const k = Math.floor(f / 15);
		const a = rigFor(MOODS[(k + MOODS.length - 1) % MOODS.length]!);
		const b = rigFor(MOODS[k % MOODS.length]!);
		const rig = mixRig(a, b, Math.min(1, (f % 15) / 4));
		const look: [number, number] = f % 30 < 15 ? [0.6, 0.1] : [-0.5, -0.1];
		return (
			<Studio cam={[0, 1.66, 0.9]} target={[0, 1.64, 0]} fov={26}>
				<Character {...HERO} position={[0, 0, 0]} pose={POSES.stand} kit={{face: {...rig, look: rig.look && (rig.look[0] || rig.look[1]) ? rig.look : look}, paint: paintFor('hero'), detail: true, sculpt: 'crop', blink: blinkAt(frame, 'act', [[0, 12]])}} />
			</Studio>
		);
	}
	if (i === 2) {
		// 8 sculpted hairstyles, painted faces and volume beards on seeded people
		const beards = [undefined, 'full', undefined, 'scruff', undefined, 'handlebar', 'chin', undefined] as const;
		return (
			<Studio cam={[0, 1.45, 5.2]} target={[0, 1.25, 0]} fov={34}>
				{SCULPT_HAIRS.map((h, j) => {
					const row = j < 4 ? 0 : 1;
					const x = ((j % 4) - 1.5) * 0.78 + row * 0.39;
					const z = -row * 1.1;
					const p = person(`hair${j}`);
					return (
						<group key={h}>
							<Character {...p} position={[x, 0, z]} facing={-x * 0.15} pose={POSES.stand} expression={j % 3 === 0 ? 'smug' : j % 3 === 1 ? 'deadpan' : 'happy'} kit={{face: true, paint: true, detail: true, sculpt: h, beard: beards[j], seed: `hair${j}`, blink: blinkAt(frame, `h${j}`)}} />
							<FeetShadows position={[x, 0, z]} facing={0} />
						</group>
					);
				})}
			</Studio>
		);
	}
	if (i === 3) {
		return (
			<Studio cam={[0, 1.4, 6.4]} target={[0, 1.1, 0]} fov={36}>
				{UNIFORMS_LIST.map((u, j) => {
					const row = j < 5 ? 0 : 1;
					const x = ((j % 5) - 2) * 0.72 + row * 0.36;
					const z = -row * 1.2;
					const p = person(`uni${j}`);
					return (
						<group key={u}>
							<Character {...p} position={[x, 0, z]} facing={-x * 0.12} pose={POSES.stand} expression="deadpan" kit={{face: true, paint: true, detail: true, uniform: u, sculpt: 'crop', seed: `uni${j}`, blink: blinkAt(frame, `u${j}`)}} />
							<FeetShadows position={[x, 0, z]} facing={0} />
						</group>
					);
				})}
			</Studio>
		);
	}
	// Chewbert: old (left) and HD (right), the HD one yawns in the middle of the card
	const yawn = f > 25 && f < 55;
	return (
		<Studio cam={[0, 0.9, 2.4]} target={[0, 0.7, 0]} fov={32}>
			<group position={[-0.55, 0, 0]} rotation={[0, 0.35, 0]}>
				<Chewbert frame={frame} />
			</group>
			<group position={[0.55, 0, 0]} rotation={[0, -0.35, 0]}>
				<Chewbert frame={frame} face={yawn ? 'yawn' : 'smug'} chewing={false} hd={{look: [f % 40 < 20 ? -0.6 : 0.2, 0], lid: yawn ? 0.6 : 0.35}} />
			</group>
			<FeetShadows position={[-0.55, 0, 0]} facing={0} />
			<FeetShadows position={[0.55, 0, 0]} facing={0} />
		</Studio>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const i = Math.min(CARDS.length - 1, Math.floor(frame / PER));
	const f = frame - i * PER;
	return (
		<AbsoluteFill style={{background: '#111'}}>
			<Card i={i} f={f} frame={frame} />
			<div style={{position: 'absolute', left: 0, right: 0, top: 1300, textAlign: 'center', fontFamily: font.sans, fontWeight: 900, fontSize: 92, color: '#FFD400', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill'}}>{CARDS[i]}</div>
		</AbsoluteFill>
	);
};

export const FacesShowcase: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: '#111'}} />;
};
