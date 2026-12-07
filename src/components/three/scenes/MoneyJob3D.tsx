/**
 * FICTIONAL 3D comedy: Money Mistakes "Your Money Got a Job". Made-up characters only (you, a walking dollar bill,
 * random coworkers, Chewbert the goat); no real people, brands or banknote designs.
 * Built on the overhaul kit: Rooms3D sets (office, street, bedroom, shop), chunky people, background blur on close-ups.
 * Keyed to samples/money-job/timeline.json.
 */
import React, {useMemo} from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, person, type Expression, type Pose} from '../kit/Characters3D';
import {RoomSet, roomStage, mc, type Mood, type RoomKind} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Paper} from '../kit/Tuesday3D';
import {Copier, CoffeeCup, DeskBox, DollarGuy, Nameplate, Podium, SoldBanner, type DollarFace} from '../kit/Job3D';
import {Swoosh, poseAt, swooshK} from '../kit/Style3D';
import {Sign} from '../kit/Buildings3D';
import {ease, lerp, span, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'chew', 'hired', 'promo', 'boss', 'meeting', 'fired', 'home', 'rent', 'mayor', 'print', 'trillion', 'coffee', 'goat', 'broke', 'ask', 'last', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const isNight = (s: Shot) => s === 'broke' || s === 'ask' || s === 'last';

const SET: Record<Shot, [RoomKind, Mood]> = {
	hook: ['office', 'day'], chew: ['office', 'day'], hired: ['office', 'day'], promo: ['office', 'day'], boss: ['office', 'day'], meeting: ['office', 'day'], fired: ['office', 'day'],
	home: ['street', 'day'], rent: ['bedroom', 'evening'], mayor: ['street', 'day'], print: ['office', 'day'], trillion: ['street', 'day'], coffee: ['shop', 'day'], goat: ['office', 'day'],
	broke: ['bedroom', 'night'], ask: ['bedroom', 'night'], last: ['bedroom', 'night'], loop: ['office', 'day'],
};

type Cam = {p: Vec3; t: Vec3; fov: number; blur?: number};
const cam = (p: Vec3, t: Vec3, fov = 44, blur = 0): Cam => ({p, t, fov, blur});
const v3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const CAMS: Record<Shot, [Cam, Cam]> = {
	hook: [cam([0.3, 1.6, 4.2], [0.05, 1.1, -0.4], 46), cam([0.2, 1.55, 3.4], [0.05, 1.1, -0.4], 46)],
	chew: [cam([0.35, 0.9, 2.5], [0.2, 0.75, 0.6], 38, 1), cam([0.3, 0.88, 2.05], [0.2, 0.75, 0.6], 38, 1)],
	hired: [cam([0.1, 1.6, 3.9], [0, 1.15, -0.5], 44), cam([0.05, 1.55, 3.2], [0, 1.15, -0.5], 44)],
	promo: [cam([0.95, 1.5, 2.4], [0.6, 1.4, -0.5], 42, 0.6), cam([0.85, 1.5, 2.0], [0.6, 1.45, -0.5], 42, 0.6)],
	boss: [cam([-1.3, 0.85, 2.9], [0.5, 1.7, -0.5], 48), cam([-1.05, 0.8, 2.45], [0.5, 1.75, -0.5], 48)],
	meeting: [cam([2.6, 2.1, 3.5], [-0.8, 1.2, -0.4], 46), cam([2.2, 2.0, 2.9], [-0.9, 1.2, -0.4], 46)],
	fired: [cam([0.3, 1.6, 3.9], [0.2, 1.1, -0.2], 44), cam([0.25, 1.55, 3.3], [0.2, 1.1, -0.2], 44)],
	home: [cam([1.5, 1.7, -0.4], [1.7, 2.2, -5.6], 44), cam([1.4, 1.65, -1.1], [1.7, 2.2, -5.6], 44)],
	rent: [cam([1.6, 1.6, 4.4], [-1.5, 1.2, 1.0], 44), cam([1.2, 1.55, 3.8], [-1.5, 1.2, 1.0], 44)],
	mayor: [cam([2.2, 3.2, 4.5], [0, 1.9, -5.0], 46), cam([1.6, 2.8, 3.4], [0, 2.0, -5.0], 46)],
	print: [cam([1.7, 1.45, 2.5], [0, 0.9, -0.8], 44), cam([1.35, 1.4, 1.95], [0, 0.95, -0.8], 44)],
	trillion: [cam([5.5, 6.5, 9.5], [0, 1.0, -2.5], 50), cam([3.0, 4.6, 6.5], [0, 1.0, -2.5], 50)],
	coffee: [cam([0.9, 1.65, 4.4], [1.95, 1.5, 1.4], 42), cam([1.1, 1.6, 3.8], [1.95, 1.5, 1.4], 42)],
	goat: [cam([1.5, 0.95, 1.6], [1.3, 0.8, -0.6], 40, 1), cam([1.42, 0.9, 1.2], [1.3, 0.8, -0.6], 40, 1)],
	broke: [cam([1.25, 1.55, 2.7], [0.6, 1.4, 0.3], 40, 1), cam([1.0, 1.52, 2.0], [0.6, 1.4, 0.3], 40, 1)],
	ask: [cam([0.85, 1.35, 0.7], [0.65, 1.0, -1.95], 40, 0.7), cam([0.8, 1.25, 0.15], [0.65, 1.0, -1.95], 40, 0.7)],
	last: [cam([0.62, 1.0, -1.15], [0.42, 0.86, -2.1], 34, 1), cam([0.55, 0.96, -1.4], [0.42, 0.86, -2.1], 34, 1)],
	loop: [cam([0.2, 1.55, 3.4], [0.05, 1.1, -0.4], 46), cam([0.3, 1.6, 4.2], [0.05, 1.1, -0.4], 46)],
};

const hold: Pose = {...POSES.stand, rArm: {fwd: 0.9, out: 0.1, bend: 0.9}};
const lean: Pose = {...POSES.stand, spine: 0.45, head: {turn: 0, tilt: 0.3}};
const lookUp: Pose = {...POSES.worried, head: {turn: 0, tilt: -0.45}};
const face = (p: Vec3, q: Vec3) => Math.atan2(q[0] - p[0], q[2] - p[2]);

/** Simple paper bill (for crowds and the copier). */
const Bill: React.FC<{s?: number}> = ({s = 1}) => (
	<mesh scale={s} castShadow material={mc('#8FBF7A', 0.8)}>
		<boxGeometry args={[0.16, 0.07, 0.006]} />
	</mesh>
);

export const MoneyJob3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const cues = shotCues(tl);
	const shot = shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : tl.end;
	const f = frame - cues[shot];
	const k = ease.inOut(Math.min(1, f / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string, nth = 0) => cueOf(tl, s, w, nth) + 2;
	const [kind, mood] = SET[shot];

	/* camera (+ shake on impacts) */
	const [ca, cb] = CAMS[shot];
	const kicks = [at('promo', 'promoted'), at('boss', 'boss'), at('fired', 'fired'), at('print', 'itself'), at('trillion', 'trillion'), at('last', 'job')];
	const shake = kicks.reduce((m, kf) => (frame >= kf ? Math.max(m, 1 - (frame - kf) / 10) : m), 0);
	const p = v3(ca.p, cb.p, k);
	const camera = {position: [p[0] + Math.sin(frame * 2.7) * 0.05 * shake, p[1] + Math.cos(frame * 3.3) * 0.04 * shake, p[2]] as Vec3, target: v3(ca.t, cb.t, k), fov: lerp(ca.fov, cb.fov, k)};

	const crowd = useMemo(() => {
		const pts: Array<{p: Vec3; seed: string; ph: number}> = [];
		for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) pts.push({p: [-3 + c * 1.0 + (r % 2) * 0.5 + (random(`mx${r}${c}`) - 0.5) * 0.3, 0, -2.6 + r * 0.95 + (random(`mz${r}${c}`) - 0.5) * 0.3], seed: `voter${r}-${c}`, ph: random(`mp${r}${c}`) * 6.28});
		return pts;
	}, []);
	const swarm = useMemo(() => {
		const pts: Array<{p: Vec3; dir: number; sp: number; ph: number}> = [];
		for (let i = 0; i < 110; i++) {
			const lane = i % 5;
			const z = [-5.4, -4.6, -1.8, 0.2, 2.0][lane]!;
			pts.push({p: [-14 + random(`sx${i}`) * 28, lane < 2 ? 0.14 : 0, z + (random(`sz${i}`) - 0.5) * 0.6], dir: random(`sd${i}`) > 0.5 ? 1 : -1, sp: 0.03 + random(`ss${i}`) * 0.02, ph: random(`sp${i}`) * 6.28});
		}
		return pts;
	}, []);

	/* ── per-shot content ── */
	const blinkYou = frame % 80 < 3;
	const blinkD = (frame + 23) % 70 < 3;
	let content: React.ReactNode = null;
	const You = (pp: Vec3, facing: number, pose: Pose, expr: Expression, right?: React.ReactNode) => <Character {...HERO} position={pp} facing={facing} pose={pose} expression={expr} rightHand={right} blink={blinkYou} />;
	const Dollar = (pp: Vec3, facing: number, scale: number, dface: DollarFace, opts: {walk?: number; talk?: number; arms?: {l: number; r: number; lFwd?: number; rFwd?: number}; right?: React.ReactNode} = {}) => (
		<group position={pp} rotation={[0, facing, 0]} scale={scale}>
			<DollarGuy face={dface} walk={opts.walk} talk={opts.talk} arms={opts.arms} blink={blinkD} rightHand={opts.right} />
		</group>
	);

	if (shot === 'hook' || shot === 'loop') {
		const arrive = shot === 'loop' ? 0 : at('hook', 'job');
		const walkT = shot === 'loop' ? 0 : span(frame, 0, arrive);
		const dx = lerp(2.2, 0.55, ease.out(walkT));
		const moving = shot === 'hook' && frame < arrive;
		const youPose = shot === 'loop' ? POSES.stand : poseAt(frame, [[0, POSES.stand], [at('hook', 'genius') - 3, POSES.smug]], 6);
		content = (
			<group>
				{You([-0.45, 0, -0.3], 0.45, youPose, shot === 'hook' && frame >= at('hook', 'genius') - 3 ? 'smug' : 'happy')}
				{Dollar([dx, 0, -0.3], moving ? -0.9 : -0.35, 1, 'happy', {walk: moving ? frame * 0.5 : 0, arms: moving ? {l: 0.2, r: 0.2} : {l: 0.2, r: 2.4}})}
				<group position={[1.3, 0.77, -1.2]}>
					<Nameplate text="NEW HIRE" />
				</group>
			</group>
		);
	} else if (shot === 'chew') {
		content = (
			<group>
				<group position={[0.2, 0, 0.6]}>
					<Chewbert frame={frame} chewing={frame < at('chew', 'yes') + 8} face={frame >= at('chew', 'yes') ? 'smug' : undefined} />
				</group>
				{Dollar([1.35, 0, -0.35], -0.35, 1, 'happy', {arms: {l: 0.2, r: 0.2}})}
			</group>
		);
	} else if (shot === 'hired') {
		content = (
			<group>
				{You([-0.6, 0, -0.3], 0.7, POSES.worried, 'worried')}
				{Dollar([0.6, 0, -0.5], -0.3, 1, 'smug', {arms: {l: 0.15, r: 0.15}})}
				<group position={[1.3, 0.77, -1.2]}>
					<Nameplate text="NEW HIRE" />
				</group>
			</group>
		);
	} else if (shot === 'promo') {
		const pop = span(frame, at('promo', 'promoted') - 6, 8);
		const sc = lerp(1, 1.3, ease.out(pop));
		content = (
			<group>
				{You([-0.6, 0, -0.3], 0.7, lookUp, 'shocked')}
				{Dollar([0.6, 0, -0.5], -0.3, sc, pop > 0.5 ? 'happy' : 'smug', {arms: pop > 0.3 ? {l: 2.6, r: 2.6} : {l: 0.15, r: 0.15}})}
				<group position={[0.6, 1.2, -0.5]}>
					<Swoosh frame={frame} k={swooshK(frame, at('promo', 'promoted') - 4, 16)} r={0.9} />
				</group>
				<group position={[1.3, 0.77, -1.2]}>
					<Nameplate text={pop > 0.5 ? 'MANAGER' : 'NEW HIRE'} />
				</group>
			</group>
		);
	} else if (shot === 'boss') {
		const pop = span(frame, at('boss', 'boss') - 6, 8);
		const sc = lerp(1.3, 1.75, ease.out(pop));
		content = (
			<group>
				{You([-0.55, 0, 0.25], face([-0.55, 0, 0.25], [0.6, 0, -0.5]), lookUp, 'shocked')}
				{Dollar([0.6, 0, -0.5], -0.45, sc, 'smug', {arms: {l: 0.15, r: 0.15}})}
				<group position={[1.3, 0.77, -1.2]}>
					<Nameplate text="BOSS" w={0.6} />
				</group>
			</group>
		);
	} else if (shot === 'meeting') {
		const hero: Vec3 = [0.2, 0, 0.1];
		const ring = Array.from({length: 7}, (_, i) => {
			const th = 1.2 + (i / 6) * 2.4;
			const pp: Vec3 = [hero[0] + Math.sin(th) * 1.35, 0, hero[2] + Math.cos(th) * 1.35];
			return <Character key={i} {...person(`cowork${i}`)} position={pp} facing={face(pp, hero)} pose={POSES.stand} expression={i % 3 === 0 ? 'angry' : 'neutral'} blink={(frame + i * 9) % 77 < 3} />;
		});
		content = (
			<group>
				{You(hero, face(hero, [-2.3, 0, -0.6]) - 0.6, POSES.worried, 'worried')}
				{ring}
				{Dollar([-2.25, 0, -0.1], Math.PI / 2 - 0.4, 1.7, 'smug', {arms: {l: 0.15, r: 1.2, rFwd: 0.6}})}
			</group>
		);
	} else if (shot === 'fired') {
		const spin = frame >= at('fired', 'chair') ? (frame - at('fired', 'chair')) * 0.45 : 0;
		content = (
			<group>
				{You([-0.35, 0, 0.3], 0.35, POSES.carry, 'worried')}
				<group position={[-0.35, 1.1, 0.67]} rotation={[0, 0.35, 0]}>
					<DeskBox />
				</group>
				<group position={[0.75, 0, -0.45]} rotation={[0, Math.PI + spin, 0]}>
					<mesh position={[0, 0.25, 0]} material={mc('#444444', 0.5)}>
						<cylinderGeometry args={[0.03, 0.03, 0.4, 6]} />
					</mesh>
					<mesh position={[0, 0.48, 0]} material={mc('#2F3A4A', 0.7)}>
						<boxGeometry args={[0.55, 0.08, 0.5]} />
					</mesh>
					<mesh position={[0, 0.85, 0.25]} material={mc('#2F3A4A', 0.7)}>
						<boxGeometry args={[0.5, 0.6, 0.07]} />
					</mesh>
					<group position={[0, 0.1, -0.05]} rotation={[0, Math.PI, 0]} scale={1.05}>
						<DollarGuy face="smug" arms={{l: 0.6, r: 0.6}} blink={blinkD} />
					</group>
				</group>
				<group position={[0.75, 0.8, -0.45]}>
					<Swoosh frame={frame} k={spin > 0 ? 1 : 0} r={0.75} tilt={0} spin={0.5} />
				</group>
			</group>
		);
	} else if (shot === 'home') {
		const sold = span(frame, at('home', 'bought') - 6, 7);
		content = (
			<group>
				{You([1.15, 0.14, -4.3], 0.25, POSES.carry, sold > 0.5 ? 'shocked' : 'worried')}
				<group position={[1.15, 1.24, -3.93]} rotation={[0, 0.25, 0]}>
					<DeskBox />
				</group>
				{Dollar([2.65, 0.14, -6.25], -0.2, 1, 'smug', {arms: {l: 0.15, r: 2.5}})}
				<group position={[1.6, 3.2, -6.42]} scale={0.4 + 0.6 * ease.back(sold)}>
					<SoldBanner />
				</group>
			</group>
		);
	} else if (shot === 'rent') {
		const paper = span(frame, at('rent', 'due') - 4, 6);
		content = (
			<group>
				{Dollar([-2.4, 0, 1.15], Math.PI / 2, 1.15, 'smug', {arms: {l: 0.15, r: 0.5, rFwd: 1.2 * paper}, right: paper > 0 ? <group rotation={[-1.2, 0, 0]} scale={0.6}><Paper text="RENT DUE" /></group> : null})}
				{You([-0.85, 0, 0.9], -1.45, POSES.shocked, 'shocked')}
			</group>
		);
	} else if (shot === 'mayor') {
		const cheer = frame >= at('mayor', 'bill') - 4;
		content = (
			<group>
				<group position={[0, 0.14, -5.0]}>
					<Podium />
				</group>
				{Dollar([0, 0.54, -5.25], 0, 1.3, 'happy', {arms: {l: 2.5, r: 2.5}, talk: Math.max(0, Math.sin(frame * 0.6)) * 0.6})}
				{crowd.map((c, i) => {
					const wave = Math.sin(frame * 0.35 + c.ph);
					const pose: Pose = cheer ? {...POSES.stand, rArm: {fwd: 0.4, out: 2.4 + wave * 0.3, bend: 0.2}} : POSES.stand;
					return <Character key={i} {...person(c.seed)} position={c.p} facing={Math.PI + (random(`mf${i}`) - 0.5) * 0.3} pose={pose} expression="happy" rightHand={cheer ? <Bill s={1.6} /> : null} blink={false} />;
				})}
			</group>
		);
	} else if (shot === 'print') {
		const start = cues.print + 4;
		const notes = Array.from({length: 40}, (_, i) => {
			const t0 = start + i * 0.9;
			const tt = span(frame, t0, 14);
			if (tt <= 0) return null;
			const end: Vec3 = [(random(`px${i}`) - 0.5) * 2.6, 0.01 + (i % 8) * 0.004, -0.2 + random(`pz${i}`) * 1.6];
			const a: Vec3 = [0, 0.72, -0.62];
			const pos: Vec3 = [lerp(a[0], end[0], tt), lerp(a[1], end[1], tt) + Math.sin(tt * Math.PI) * 0.9, lerp(a[2], end[2], tt)];
			return (
				<group key={i} position={pos} rotation={[tt < 1 ? frame * 0.4 + i : -Math.PI / 2, random(`pr${i}`) * 6, 0]}>
					<Bill s={2.2} />
				</group>
			);
		});
		content = (
			<group>
				<group position={[0, 0, -1.05]}>
					<Copier />
				</group>
				{notes}
				{Dollar([-1.0, 0, -0.45], 0.7, 1.75, 'smug', {arms: {l: 0.15, r: 1.0, rFwd: 0.9}})}
				<group position={[0, 0.9, -0.7]}>
					<Swoosh frame={frame} k={swooshK(frame, at('print', 'itself') - 4, 18)} r={0.8} tilt={1.2} />
				</group>
			</group>
		);
	} else if (shot === 'trillion') {
		content = (
			<group>
				{swarm.map((d, i) => {
					const x = ((d.p[0] + d.dir * d.sp * frame * 30 + 14) % 28 + 28) % 28 - 14;
					return (
						<group key={i} position={[x, d.p[1], d.p[2]]} rotation={[0, d.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} scale={0.95}>
							<DollarGuy face={i % 4 === 0 ? 'happy' : 'neutral'} walk={frame * 0.5 + d.ph} />
						</group>
					);
				})}
			</group>
		);
	} else if (shot === 'coffee') {
		const price = frame >= at('coffee', 'million') - 2;
		content = (
			<group>
				<group position={[2.05, 2.05, 1.15]} rotation={[0, -0.3, 0]} scale={0.85}>
					<mesh material={mc('#111111', 0.4)}>
						<boxGeometry args={[1.25, 0.32, 0.04]} />
					</mesh>
					<Sign p={[0, 0, 0.025]} w={1.15} h={0.26} text={price ? '$1,000,000' : '$4'} lit opts={{fg: price ? '#FF3B3B' : '#3DDC84', bg: '#111111', face: 'sans', weight: 900}} />
				</group>
				<Character {...person('clerk2')} position={[3.0, 0, 1.4]} facing={-Math.PI / 2} pose={POSES.stand} expression="smug" blink={false} />
				{You([1.45, 0, 1.55], Math.PI / 2 - 0.25, hold, price ? 'shocked' : 'neutral', <CoffeeCup scale={1.4} />)}
			</group>
		);
	} else if (shot === 'goat') {
		content = (
			<group>
				<group position={[1.3, 0, -0.6]}>
					<Chewbert frame={frame} chewing mouth={<group position={[0, -0.02, 0.06]} rotation={[0.2, 0, 0.1]} scale={0.32}><Paper text="PAYCHECK" /></group>} />
				</group>
				<group position={[1.3, 0.77, -1.2]}>
					<Nameplate text="CHEWBERT" w={0.6} />
				</group>
			</group>
		);
	} else if (shot === 'broke') {
		content = You([0.6, 0, 0.3], -0.2, {...POSES.worried, head: {turn: 0, tilt: 0.35}}, 'worried');
	} else if (shot === 'ask' || shot === 'last') {
		const talk = shot === 'last' && frame >= at('last', 'get') - 2 ? Math.max(0, Math.sin((frame - at('last', 'get')) * 0.9)) : 0;
		content = (
			<group>
				{You([0.98, 0, -1.9], face([0.98, 0, -1.9], [0.42, 0, -2.1]), lean, 'worried')}
				{Dollar([0.42, 0.6, -2.1], 0.35, 0.22, shot === 'last' && frame >= at('last', 'get') - 2 ? 'angry' : 'neutral', {talk, arms: {l: 0.15, r: shot === 'last' ? 1.4 : 0.15, rFwd: shot === 'last' ? 0.8 : 0}})}
			</group>
		);
	}

	return (
		<Stage3D width={width} height={height} camera={camera} {...roomStage(kind, mood)} blur={ca.blur ?? 0}>
			<RoomSet kind={kind} mood={mood} frame={frame} clear={shot === 'mayor' || shot === 'trillion'} board={shot === 'meeting' ? 'ABOUT YOU' : 'Q4 GOALS'} />
			{content}
		</Stage3D>
	);
};
