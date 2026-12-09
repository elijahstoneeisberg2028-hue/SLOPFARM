import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {City, CITY_GOLDEN} from '../components/three/kit/City3D';
import {B} from '../components/three/kit/Rooms3D';
import {launch, squash, fly, MoneyBurst, Debris} from '../components/three/kit/Physics3D';
export const PhysicsTest: React.FC = () => {
	const f = useCurrentFrame();
	const car = launch([-6, 0.4, 16], f, 5, {up: 7, forward: 5, radius: 0.4});
	const ball = fly([2, 3, 15], [0.5, 0, 0], f, 0, {bounce: 0.6, radius: 0.3});
	return (
		<AbsoluteFill>
			<Stage3D width={1080} height={1920} camera={{position: [0, 4, 28], target: [0, 2, 15], fov: 50}} {...CITY_GOLDEN}>
				<City frame={f} golden />
				<group position={car.p} rotation={car.r} scale={squash(car.sinceHit)}><B p={[0, 0, 0]} s={[2, 0.8, 1]} c="#C0392B" /></group>
				<mesh position={ball.p} scale={squash(ball.sinceHit)}><sphereGeometry args={[0.3, 16, 12]} /><meshStandardMaterial color="#2B2D7A" /></mesh>
				<MoneyBurst center={[4, 1, 15]} frame={f} at={8} power={1.3} />
				<Debris center={[-1, 1, 14]} n={14} frame={f} at={10} opts={{speed: 5, up: 6, radius: 0.12}} piece={(i) => <B p={[0, 0, 0]} s={[0.3, 0.15, 0.2]} c={i % 2 ? '#B5483F' : '#9C3D2E'} />} />
			</Stage3D>
		</AbsoluteFill>
	);
};
