/**
 * FICTIONAL 3D comedy: Money Mistakes "You Sold Your Gravity." Made-up characters/agencies only. A living room
 * placed in the CITY: you stuck to the ceiling with a $50,000 briefcase, bowling balls taped to your feet, space
 * food, Chewbert the repo agent snips the tape, you shoot through the roof into the sky, the briefcase drifts off,
 * you drift back through the hole onto the ceiling = frame 0. Keyed to samples/gravity/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {Character, HERO, POSES, type Expression, type Pose} from '../kit/Characters3D';
import {B, LivingRoom} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Briefcase, MoneyRain} from '../kit/Money3D';
import {City, CITY_STAGE, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {ease, lerp, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'tape', 'hustle', 'repo', 'snip', 'orbit', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];
export const shotCues = (tl: Timeline): Record<Shot, number> => {
	const c = {} as Record<Shot, number>;
	for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
	return c;
};
export const shotAt = (cues: Record<Shot, number>, frame: number): Shot => SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');
export const PRE = 6;

const sm = (x: number) => ease.inOut(Math.max(0, Math.min(1, x)));
const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});

/** The house sits on the +z verge of the city; room origin = floor centre. */
const O: Vec3 = [8, 0, 20];
const H = 4.2;
const HOLE: Vec3 = [O[0] - 0.6, H, O[2] - 0.4];
const off = (x: number, y: number, z: number): Vec3 => [O[0] + x, O[1] + y, O[2] + z];

const BowlingBall: React.FC<{p: Vec3; c?: string}> = ({p, c = '#2B2D7A'}) => (
	<mesh position={p} castShadow><sphereGeometry args={[0.2, 18, 14]} /><meshStandardMaterial color={c} roughness={0.15} metalness={0.2} /></mesh>
);
const Tape: React.FC<{p: Vec3}> = ({p}) => <B p={p} s={[0.46, 0.06, 0.46]} c="#B8B8B8" />;
const FoodPack: React.FC<{p: Vec3; r: number; c: string}> = ({p, r, c}) => (
	<group position={p} rotation={[r, r * 1.7, r * 0.6]}><B p={[0, 0, 0]} s={[0.28, 0.38, 0.06]} c={c} /><B p={[0, 0.12, 0.035]} s={[0.22, 0.08, 0.01]} c="#FFFFFF" /></group>
);
const Cereal: React.FC<{frame: number; n?: number}> = ({frame, n = 26}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const a = i * 2.39;
			const r = 0.4 + (i % 7) * 0.22;
			const y = 1.4 + ((i * 0.37) % 2.4) + 0.12 * Math.sin(frame * 0.07 + i);
			return <mesh key={i} position={off(-0.6 + Math.cos(a + frame * 0.01) * r, y, 0.2 + Math.sin(a) * r)} rotation={[frame * 0.05 + i, i, 0]}><torusGeometry args={[0.05, 0.022, 6, 10]} /><meshStandardMaterial color={['#F4B23E', '#E5533D', '#6BBF59', '#9B6BD3'][i % 4]} /></mesh>;
		})}
	</group>
);
/** Ceiling with an optional jagged hole. */
const Ceiling: React.FC<{hole: boolean}> = ({hole}) => (
	<group>
		{hole ? (
			<>
				<B p={off(-2.15, H + 0.06, 0)} s={[1.7, 0.12, 5]} c="#EFE7D8" />
				<B p={off(1.35, H + 0.06, 0)} s={[3.3, 0.12, 5]} c="#EFE7D8" />
				<B p={off(-0.6, H + 0.06, -1.65)} s={[1.4, 0.12, 1.7]} c="#EFE7D8" />
				<B p={off(-0.6, H + 0.06, 1.25)} s={[1.4, 0.12, 2.5]} c="#EFE7D8" />
			</>
		) : <B p={off(0, H + 0.06, 0)} s={[6, 0.12, 5]} c="#EFE7D8" />}
	</group>
);
/** Exterior: pitched roof house shell. */
const House: React.FC<{hole: boolean}> = ({hole}) => (
	<group>
		<B p={off(0, H / 2, -2.55)} s={[6.2, H, 0.1]} c="#E3D2B4" />
		<B p={off(-3.05, H / 2, 0)} s={[0.1, H, 5.1]} c="#E3D2B4" />
		<B p={off(3.05, H / 2, 0)} s={[0.1, H, 5.1]} c="#E3D2B4" />
		{[-1, 1].map((s) => <B key={s} p={off(s * 1.6, H + 0.9, 0)} s={[3.5, 0.15, 5.6]} r={[0, 0, -s * 0.5]} c="#9C3D2E" />)}
		{hole ? <B p={off(-0.6, H + 1.12, -0.4)} s={[1.3, 0.2, 1.3]} r={[0, 0, 0.5]} c="#111111" /> : null}
	</group>
);

export const Gravity3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
	const frame = useCurrentFrame();
	const last = tl.end - 1;
	const cues = shotCues(tl);
	const endStart = last - PRE;
	const ending = frame >= endStart;
	const fr = ending ? 0 : frame;
	const shot: Shot = ending ? 'hook' : shotAt(cues, frame);
	const idx = SHOTS.indexOf(shot);
	const next = idx + 1 < SHOTS.length ? cues[SHOTS[idx + 1]!] : endStart;
	const k = Math.max(0, Math.min(1, (fr - cues[shot]) / Math.max(1, next - cues[shot])));
	const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
	const blink = fr % 80 < 3;
	const mouth = Math.max(0, Math.sin(fr * 0.9));
	const bob = (s: number) => 0.08 * Math.sin(fr * 0.09 + s);

	let you: React.ReactNode = null;
	let camera: Cam;
	let pose: Pose = POSES.stand;
	let expr: Expression = 'happy';
	let extra: React.ReactNode = null;
	const holeOpen = shot === 'snip' ? fr >= at('snip', 'roof') : shot === 'orbit' || shot === 'loop';
	const inside = shot === 'hook' || shot === 'tape' || shot === 'hustle' || shot === 'repo' || (shot === 'snip' && fr < at('snip', 'shoot'));

	const briefcase = (p: Vec3, spin = 0, s = 1) => <group position={p} rotation={[spin, spin * 0.6, 0.2]}><Briefcase open={0.35} cash scale={s} /></group>;

	if (shot === 'hook') {
		/* Upside down on the ceiling, hugging the briefcase, cereal floating. Camera already pushing in. */
		const yp = off(-0.6, H, -0.4);
		you = <group position={yp} rotation={[Math.PI, 0, 0]}><Character {...HERO} position={[0, 0, 0]} facing={Math.PI} pose={POSES.holdMoney} expression="happy" blink={blink} talk={fr < at("hook", "Genius") ? mouth : 0} /></group>;
		extra = <>{briefcase(off(-0.25, H - 1.15, 0.1), Math.PI, 1)}<Cereal frame={fr} /></>;
		camera = cam(off(0.8, 1.4, 2.2), off(-0.6, H - 1.0, -0.4), lerp(58, 48, sm(fr / 40)));
		camera = snapZoom(camera, fr, at('hook', 'Genius'), 0.8, 5);
		camera = handheld(camera, fr, 0.6, 1);
	} else if (shot === 'tape') {
		/* Standing on the floor thanks to bowling balls; sofa and lamp floating. */
		const yp = off(-0.6, 0.38, 0.3);
		you = <Character {...HERO} position={yp} facing={0.3} pose={POSES.cheer} expression="smug" blink={blink} talk={mouth} />;
		extra = (
			<>
				{[-0.17, 0.17].map((x) => <React.Fragment key={x}><BowlingBall p={off(-0.6 + x, 0.2, 0.3)} c={x < 0 ? '#2B2D7A' : '#C0392B'} /><Tape p={off(-0.6 + x, 0.4, 0.3)} /></React.Fragment>)}
				{briefcase(off(0.6, 1.7 + bob(1), 0.6), 0.4 + fr * 0.01, 0.9)}
				<Cereal frame={fr} n={14} />
			</>
		);
		camera = cam(off(1.8, 2.0, 4.0), off(-0.5, 1.2, 0.2), 54);
		camera = snapZoom(camera, fr, at('tape', 'bowling'), 0.85, 4);
		camera = handheld(camera, fr, 0.5, 2);
	} else if (shot === 'hustle') {
		const yp = off(-0.6, 0.38, 0.3);
		pose = POSES.holdMoney;
		you = <Character {...HERO} position={yp} facing={0.5} pose={pose} expression="happy" blink={blink} talk={mouth} />;
		const cols = ['#E5533D', '#3E8ED0', '#6BBF59', '#F4B23E', '#9B6BD3'];
		extra = (
			<>
				{[-0.17, 0.17].map((x) => <React.Fragment key={x}><BowlingBall p={off(-0.6 + x, 0.2, 0.3)} c={x < 0 ? '#2B2D7A' : '#C0392B'} /><Tape p={off(-0.6 + x, 0.4, 0.3)} /></React.Fragment>)}
				{Array.from({length: 9}, (_, i) => <FoodPack key={i} p={off(-1.8 + (i % 3) * 1.1, 1.5 + Math.floor(i / 3) * 0.6 + bob(i), -0.5 + (i % 2) * 0.8)} r={fr * 0.03 + i} c={cols[i % 5]!} />)}
				<group position={off(1.2, 2.9, -2.44)}><Sign w={2.4} h={0.5} text="SPACE AGENCY" lit opts={{fg: '#FFFFFF', bg: '#1B2B5A', face: 'sans', weight: 900}} res={160} /></group>
				{fr >= at('hustle', 'ten') ? <group position={off(-0.6, 0, 0.3)}><MoneyRain frame={fr} start={at('hustle', 'ten') - 20} area={{width: 2, depth: 1.5, top: 4}} density={1} fall={30} linger={6} scale={4} /></group> : null}
			</>
		);
		camera = cam(off(2.0, 2.1, 4.0), off(-0.4, 1.3, 0), 56);
		camera = snapZoom(camera, fr, at('hustle', 'ten'), 0.8, 4);
		camera = handheld(camera, fr, 0.5, 3);
	} else if (shot === 'repo' || (shot === 'snip' && inside)) {
		/* Chewbert bursts in from the right with a REPO visor and huge scissors. */
		const yp = off(-0.6, 0.38, 0.3);
		const arrive = shot === 'repo' ? sm((fr - at('repo', 'Chewbert') + 4) / 8) : 1;
		const cp = off(lerp(3.5, 0.5, arrive), 0, 0.6);
		const snip = shot === 'snip';
		you = <Character {...HERO} position={yp} facing={0.9} pose={POSES.shocked} expression={shot === 'repo' && fr < at('repo', 'Chewbert') ? 'worried' : 'shocked'} blink={blink} talk={mouth} />;
		const blades = snip ? Math.max(0, 0.6 - (fr - cues.snip) * 0.08) : 0.6;
		extra = (
			<>
				{[-0.17, 0.17].map((x) => <React.Fragment key={x}><BowlingBall p={off(-0.6 + x, 0.2, 0.3)} c={x < 0 ? '#2B2D7A' : '#C0392B'} />{snip && fr >= at('snip', 'cuts') ? null : <Tape p={off(-0.6 + x, 0.4, 0.3)} />}</React.Fragment>)}
				<group position={cp} rotation={[0, -Math.PI / 2, 0]} scale={1.3}>
					<Chewbert frame={fr} chewing face={snip ? 'smug' : 'neutral'} />
					<B p={[0, 1.02, 0.15]} s={[0.36, 0.06, 0.4]} c="#C0392B" />
					<group position={[0, 0.98, 0.4]}><Sign w={0.4} h={0.1} text="REPO" lit opts={{fg: '#FFFFFF', bg: '#C0392B', face: 'sans', weight: 900}} res={120} /></group>
				</group>
				<group position={off(lerp(3.0, 0.0, arrive) - 0.1, 0.45, 0.5)} rotation={[0, 0, 0]}>
					<B p={[0.35, 0, 0]} s={[0.7, 0.04, 0.06]} r={[0, 0, blades]} c="#D0D4DA" />
					<B p={[0.35, 0, 0]} s={[0.7, 0.04, 0.06]} r={[0, 0, -blades]} c="#D0D4DA" />
					<mesh position={[-0.05, 0.06, 0]}><torusGeometry args={[0.07, 0.025, 6, 12]} /><meshStandardMaterial color="#E53935" /></mesh>
				</group>
			</>
		);
		camera = cam(off(1.2, 1.9, 4.2), off(0.3, 1.0, 0.3), 56);
		if (shot === 'repo') camera = snapZoom(camera, fr, at('repo', 'Chewbert'), 0.75, 4);
		if (snip) camera = cam(off(0.8, 1.2, 2.6), off(-0.5, 0.5, 0.3), 50);
		camera = handheld(camera, fr, 0.6, 4);
	} else if (shot === 'snip') {
		/* Outside: you burst through the roof and rocket up over the city. */
		const t = fr - at('snip', 'shoot');
		const up = 6 + t * t * 0.09 + t * 0.6;
		const yp = off(-0.6, up, -0.4);
		you = <Character {...HERO} position={yp} facing={0.4} pose={POSES.panic} expression="shocked" blink={false} talk={mouth} />;
		extra = <>{briefcase([yp[0] + 0.5, yp[1] + 1.0, yp[2]], fr * 0.15, 1)}{Array.from({length: 10}, (_, i) => <B key={i} p={off(-0.6 + Math.cos(i) * (0.4 + t * 0.06), H + 1 + t * (0.2 + (i % 3) * 0.08), -0.4 + Math.sin(i * 1.7) * (0.4 + t * 0.05))} s={[0.25, 0.08, 0.2]} r={[i + t * 0.2, i, 0]} c="#9C3D2E" />)}</>;
		camera = cam([yp[0] + 5, yp[1] - 3, yp[2] + 7], [yp[0], yp[1] - 0.5, yp[2]], 55);
		camera = impact(camera, fr, at('snip', 'roof'), 1.2, 12);
	} else if (shot === 'orbit') {
		/* High over the city at dusk-blue: you tumble, the briefcase drifts away. */
		const yp = off(-0.6, 120, -0.4);
		const drift = sm(k * 1.3);
		you = <Character {...HERO} position={yp} facing={fr * 0.02} pose={POSES.panic} expression={fr >= at('orbit', 'broke') ? 'worried' : 'shocked'} blink={blink} talk={mouth} />;
		extra = briefcase([yp[0] + 0.6 + drift * 4, yp[1] + 1 + drift * 3, yp[2] - drift * 6], fr * 0.04, 1);
		camera = cam([yp[0] + 3.5, yp[1] + 2.2, yp[2] + 5.5], [yp[0] + 1 + drift * 1.5, yp[1] + 0.6, yp[2] - drift * 2], lerp(46, 58, drift));
		camera = handheld(camera, fr, 0.8, 5);
	} else {
		/* loop: you drift back down through the hole onto the ceiling. */
		const yp = off(-0.6, lerp(14, H + 0.4, sm(k * 1.15)), -0.4);
		you = <Character {...HERO} position={yp} facing={Math.PI * (1 - k)} pose={POSES.holdMoney} expression="happy" blink={blink} talk={mouth} />;
		extra = briefcase([yp[0] + 0.3, yp[1] + 0.6, yp[2] + 0.3], 0, 1);
		camera = cam(off(3, H + 1.5, 5), [yp[0], yp[1], yp[2]], 55);
	}

	return (
		<Stage3D width={width} height={height} camera={toStage(camera)} {...CITY_STAGE} {...(inside ? {dim: 0.45, envIntensity: 0.3, polish: {bloom: 0.12, vignette: 0.35, grain: 0.2, grade: 0.45}} : {})}>
			<City frame={fr} />
			<group position={O}>{inside ? <LivingRoom mood="evening" frame={fr} /> : null}</group>
			{inside ? <Ceiling hole={holeOpen} /> : <House hole={holeOpen} />}
			{you}
			{extra}
		</Stage3D>
	);
};
