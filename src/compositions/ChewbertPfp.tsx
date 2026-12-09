import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Chewbert} from '../components/three/kit/Vending3D';
import {toStage} from '../components/three/kit/CameraFX';

const Bill: React.FC = () => (
	<group position={[0.04, -0.03, -0.02]} rotation={[0.1, 0.5, 0.35]}>
		<mesh><boxGeometry args={[0.12, 0.01, 0.065]} /><meshStandardMaterial color="#1F8A4C" flatShading /></mesh>
		<mesh position={[0, 0.007, 0]}><boxGeometry args={[0.04, 0.004, 0.04]} /><meshStandardMaterial color="#F5C518" emissive="#E0A800" emissiveIntensity={0.5} /></mesh>
	</group>
);

/** Channel profile picture: Chewbert on charcoal with a gold glow. Square, centred head-and-shoulders. */
export const ChewbertPfp: React.FC = () => (
	<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 46%, #6b5314 0%, #3a3118 22%, #1f1f22 48%, #151517 100%)'}}>
		<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 44%, rgba(245,197,24,0.55) 0%, rgba(245,197,24,0.18) 28%, rgba(245,197,24,0) 52%)'}} />
		<Stage3D width={1080} height={1080} lowPoly camera={toStage({p: [0.1, 0.86, 1.42], t: [0.1, 0.83, 0.5], fov: 30})} floor={0} dim={1.1} fogNear={40} fogFar={80}>
			<group rotation={[0, 0.3, 0]} position={[0, 0, 0]}>
				<Chewbert frame={10} chewing={false} face="neutral" mouth={<Bill />} />
			</group>
		</Stage3D>
		<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)'}} />
	</AbsoluteFill>
);
