import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Chewbert} from '../components/three/kit/Vending3D';
import {Banknote} from '../components/three/kit/Money3D';
import {toStage} from '../components/three/kit/CameraFX';
import type {Vec3} from '../components/three/kit/materials';

/** YouTube banner for the renamed channel "Chewbert" (2560x1440; phones show only the centre 1546x423). */
const Bill: React.FC = () => (
	<group position={[0.04, -0.03, -0.02]} rotation={[0.1, 0.5, 0.35]}>
		<mesh><boxGeometry args={[0.12, 0.01, 0.065]} /><meshStandardMaterial color="#1F8A4C" flatShading /></mesh>
		<mesh position={[0, 0.007, 0]}><boxGeometry args={[0.04, 0.004, 0.04]} /><meshStandardMaterial color="#F5C518" emissive="#E0A800" emissiveIntensity={0.5} /></mesh>
	</group>
);
const Notes: React.FC<{notes: Array<[Vec3, Vec3, number]>}> = ({notes}) => (
	<>{notes.map(([p, r, s], i) => <group key={i} position={p} rotation={r}><Banknote bend={i % 2 ? 0.4 : -0.3} scale={s} /></group>)}</>
);

const Inner: React.FC = () => (
	<AbsoluteFill style={{background: '#151517'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 38% 62% at 73% 46%, rgba(245,197,24,0.55) 0%, rgba(245,197,24,0.16) 45%, rgba(245,197,24,0) 100%), radial-gradient(circle at 30% 50%, #26262a 0%, #151517 70%)'}} />
		<Stage3D width={2560} height={1440} lowPoly camera={toStage({p: [-0.2, 0.85, 2.2], t: [-0.2, 0.83, 0.5], fov: 30})} floor={0} dim={1.1} fogNear={60} fogFar={120}>
			<group rotation={[0, 0.3, 0]}>
				<Chewbert frame={10} chewing={false} face="neutral" mouth={<Bill />} />
			</group>
			<Notes notes={[[[-1.05, 1.05, 0.2], [1.1, 0.3, 0.6], 2], [[0.95, 1.25, 0.3], [0.9, 0.8, -0.4], 2], [[-0.75, 0.35, 0.3], [1.2, -0.3, 0.3], 1.8], [[0.85, 0.45, 0.4], [0.8, 0.5, -0.8], 1.8]]} />
		</Stage3D>
		<div style={{position: 'absolute', left: 540, top: 600, width: 980}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 170, lineHeight: 0.9, color: '#F5C518', letterSpacing: 2, textShadow: '0 0 40px rgba(245,197,24,0.45), 0 10px 0 #0b0b0c'}}>CHEWBERT</div>
			<div style={{marginTop: 22, fontFamily: font.sans, fontWeight: 800, fontSize: 38, color: '#E9ECF5', letterSpacing: '0.04em'}}>Money mistakes. <span style={{color: '#3DDC84'}}>Explained wrong.</span></div>
		</div>
	</AbsoluteFill>
);
export const ChewbertBanner: React.FC = () => (useFontsReady() ? <Inner /> : <AbsoluteFill style={{background: '#151517'}} />);
