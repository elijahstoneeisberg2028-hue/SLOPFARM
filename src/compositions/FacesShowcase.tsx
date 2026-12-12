/**
 * LOOK OVERHAUL step 2 showcase: faces and characters (kit/Faces3D.tsx, Character `kit`, Goat/Chewbert `hd`).
 * Cards: old hero vs new hero (2.5 s); the acting face through its 10 moods, each held 0.8 s (8.3 s); the 8 sculpted
 * hairstyles with painted faces and beards on three stepped rows (2.5 s); the 10 uniforms on three stepped rows (2.5 s);
 * Chewbert old vs HD side by side with a yawn (3 s).
 * Stills (on the PC): see FACES_STILLS below and docs/LOOK_OVERHAUL.md (fix 2).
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

const CARDS = ['OLD vs NEW', 'ACTING FACE', 'HAIR + FACES', 'UNIFORMS', 'CHEWBERT HD'] as const;
/** Each acting-face mood is held this long (0.8 s) so it reads. */
const MOOD_HOLD = 24;
const LENS = [75, 10 * MOOD_HOLD + 10, 75, 75, 90];
const STARTS = LENS.reduce<number[]>((a, l, i) => [...a, i === 0 ? 0 : a[i - 1]! + LENS[i - 1]!], []);
export const FACES_SHOWCASE_FRAMES = STARTS[STARTS.length - 1]! + LENS[LENS.length - 1]!;
/** Stills for the PC: old vs new, five of the moods, both line-ups, and Chewbert before and during the yawn. */
export const FACES_STILLS = [40, ...[0, 2, 3, 6, 8].map((k) => STARTS[1]! + k * MOOD_HOLD + 16), STARTS[2]! + 50, STARTS[3]! + 50, STARTS[4]! + 15, STARTS[4]! + 45];
/** Stepped risers for a line-up: the row at `z` stands `h` metres up so nobody hides behind the row in front. */
const Riser: React.FC<{z: number; h: number; w: number}> = ({z, h, w}) => (
	<mesh position={[0, h / 2, z]} receiveShadow castShadow>
		<boxGeometry args={[w, h, 0.8]} />
		<meshStandardMaterial color="#A8977C" roughness={0.9} />
	</mesh>
);
/** Rows for a line-up of n people: front row first, each row further back and higher. */
const rows = (sizes: number[], spacing: number) => {
	const out: {x: number; y: number; z: number}[] = [];
	sizes.forEach((m, r) => {
		for (let j = 0; j < m; j++) out.push({x: (j - (m - 1) / 2) * spacing, y: r * 0.42, z: -r * 0.85});
	});
	return out;
};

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
			<Studio cam={[0, 1.5, 4.0]} target={[0, 1.45, 0]} fov={30}>
				<Character {...HERO} position={[-0.23, 0, 0]} facing={0.7} pose={POSES.stand} talk={t} blink={f % 60 < 3} />
				<Character {...HERO} position={[0.23, 0, 0]} facing={-0.7} pose={POSES.stand} talk={t} kit={{face: {...rigFor('neutral'), ...ls}, paint: paintFor('hero'), detail: true, sculpt: 'crop', blink: blinkAt(frame, 'hero')}} />
			</Studio>
		);
	}
	if (i === 1) {
		// the acting face: each of the 10 moods held 0.8 s, eased in over 5 frames, eyes moving once per mood
		const k = Math.min(MOODS.length - 1, Math.floor(f / MOOD_HOLD));
		const a = rigFor(MOODS[Math.max(0, k - 1)]!);
		const b = rigFor(MOODS[k]!);
		const into = k === 0 ? 1 : Math.min(1, (f - k * MOOD_HOLD) / 5);
		const rig = mixRig(a, b, into * into * (3 - 2 * into));
		const look: [number, number] = k % 2 ? [0.5, 0.05] : [-0.4, -0.05];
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
			<Studio cam={[0, 1.8, 5.9]} target={[0, 1.35, -0.85]} fov={34}>
				<Riser z={-0.85} h={0.42} w={2.4} />
				<Riser z={-1.7} h={0.84} w={2.4} />
				{SCULPT_HAIRS.map((h, j) => {
					const {x, y, z} = rows([3, 3, 2], 0.66)[j]!;
					const p = person(`hair${j}`);
					return (
						<group key={h}>
							<Character {...p} position={[x, y, z]} facing={-x * 0.15} pose={POSES.stand} expression={j % 3 === 0 ? 'smug' : j % 3 === 1 ? 'deadpan' : 'happy'} kit={{face: true, paint: true, detail: true, sculpt: h, beard: beards[j], seed: `hair${j}`, blink: blinkAt(frame, `h${j}`)}} />
							<FeetShadows position={[x, y, z]} facing={0} />
						</group>
					);
				})}
			</Studio>
		);
	}
	if (i === 3) {
		return (
			<Studio cam={[0, 1.9, 7.0]} target={[0, 1.35, -0.85]} fov={34}>
				<Riser z={-0.85} h={0.42} w={3.0} />
				<Riser z={-1.7} h={0.84} w={3.0} />
				{UNIFORMS_LIST.map((u, j) => {
					const {x, y, z} = rows([3, 4, 3], 0.66)[j]!;
					const p = person(`uni${j}`);
					return (
						<group key={u}>
							<Character {...p} position={[x, y, z]} facing={-x * 0.12} pose={POSES.stand} expression="deadpan" kit={{face: true, paint: true, detail: true, uniform: u, sculpt: 'crop', seed: `uni${j}`, blink: blinkAt(frame, `u${j}`)}} />
							<FeetShadows position={[x, y, z]} facing={0} />
						</group>
					);
				})}
			</Studio>
		);
	}
	// Chewbert: old (left) and HD (right), the HD one yawns in the middle of the card
	const yawn = f > 25 && f < 55;
	return (
		<Studio cam={[0, 0.75, 3.25]} target={[0, 0.6, 0]} fov={30}>
			<group position={[-0.24, 0, 0]} rotation={[0, 0.2, 0]}>
				<Chewbert frame={frame} />
			</group>
			<group position={[0.24, 0, 0]} rotation={[0, -0.2, 0]}>
				<Chewbert frame={frame} face={yawn ? 'yawn' : 'smug'} chewing={false} hd={{look: [f % 40 < 20 ? -0.6 : 0.2, 0], lid: yawn ? 0.6 : 0.35}} />
			</group>
			<FeetShadows position={[-0.24, 0, 0]} facing={0} />
			<FeetShadows position={[0.24, 0, 0]} facing={0} />
		</Studio>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	let i = 0;
	while (i < CARDS.length - 1 && frame >= STARTS[i + 1]!) i++;
	const f = frame - STARTS[i]!;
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
