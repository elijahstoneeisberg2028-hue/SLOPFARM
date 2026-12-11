/**
 * Kitchen test: the same shot twice, stock kitchen vs the detailed KitchenHD set, so the upgrade can be judged
 * side by side before any episode uses it. 3 s, slow push in, hero at the kitchen spot, Chewbert by the fridge.
 *   npx remotion still src/index.ts KitchenBefore samples/kitchen-test/before.png --frame=45
 *   npx remotion still src/index.ts KitchenAfter  samples/kitchen-test/after.png  --frame=45
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {RoomSet, ROOMS, roomStage} from '../components/three/kit/Rooms3D';
import {KitchenHD} from '../components/three/kit/KitchenHD';
import {Character, HERO, POSES} from '../components/three/kit/Characters3D';
import {Chewbert} from '../components/three/kit/Vending3D';
import {mixCam, type Cam} from '../components/three/kit/City3D';
import {handheld, toStage} from '../components/three/kit/CameraFX';
import {POLISH} from '../components/three/kit/Style3D';

export const KITCHEN_TEST_FRAMES = 90;
const MOOD = 'evening' as const;

const shot = (frame: number): Cam => {
	const [a, b] = ROOMS.kitchen.wide;
	const k = Math.min(1, frame / (KITCHEN_TEST_FRAMES - 1));
	const s = k * k * (3 - 2 * k);
	return handheld(mixCam({p: a.position, t: a.target, fov: a.fov ?? 46}, {p: b.position, t: b.target, fov: b.fov ?? 46}, s), frame, 0.4, 0);
};

const Cast: React.FC<{frame: number}> = ({frame}) => (
	<>
		<Character {...HERO} position={ROOMS.kitchen.spot} facing={ROOMS.kitchen.facing} pose={POSES.stand} expression="happy" blink={frame % 70 > 66} talk={0} />
		<group position={[1.25, 0, -1.2]} rotation={[0, -0.6, 0]} scale={1.1}>
			<Chewbert frame={frame} chewing face="smug" />
		</group>
	</>
);

export const KitchenBefore: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill>
			<Stage3D width={width} height={height} camera={toStage(shot(frame))} {...roomStage('kitchen', MOOD)} polish={{...POLISH, bloom: 0.24, vignette: 0.4, grade: 0.45}}>
				<RoomSet kind="kitchen" mood={MOOD} frame={frame} />
				<Cast frame={frame} />
			</Stage3D>
		</AbsoluteFill>
	);
};

export const KitchenAfter: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	/* identical stage, camera and characters to KitchenBefore: only the room changes (the set opts out of the low-poly
	 * pass, so the hero and Chewbert keep their usual chunky look) */
	return (
		<AbsoluteFill>
			<Stage3D width={width} height={height} camera={toStage(shot(frame))} {...roomStage('kitchen', MOOD)} polish={{...POLISH, bloom: 0.24, vignette: 0.4, grade: 0.45}}>
				<KitchenHD mood={MOOD} frame={frame} />
				<Cast frame={frame} />
			</Stage3D>
		</AbsoluteFill>
	);
};
