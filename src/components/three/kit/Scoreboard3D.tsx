import React, {useMemo} from 'react';
import * as THREE from 'three';

/**
 * The running "YOU 0 | GOAT N" scoreboard: a real stadium-style board standing in the set (owner, 10 Dec 2026).
 * It is part of the 3D world, not an overlay (captions stay the only overlay). `lit` 0 -> 1 flips the goat's
 * number from the last score to the new one, so the reveal can "score" a point for Chewbert.
 */
const boardTexture = (goat: number, you: number) => {
	const c = document.createElement('canvas');
	c.width = 1024;
	c.height = 640;
	const g = c.getContext('2d')!;
	g.fillStyle = '#14161C';
	g.fillRect(0, 0, c.width, c.height);
	g.strokeStyle = '#F2C230';
	g.lineWidth = 18;
	g.strokeRect(20, 20, c.width - 40, c.height - 40);
	g.fillStyle = '#F2C230';
	g.font = '900 120px Arial Black, Arial, sans-serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	// YOU on the left, GOAT on the right: Chewbert stands on the right of the reveal shot, the hero on the left
	g.fillText('YOU', 270, 150);
	g.fillText('GOAT', 754, 150);
	g.font = '900 300px Arial Black, Arial, sans-serif';
	g.fillStyle = '#FF4A3D';
	g.fillText(String(you), 270, 410);
	g.fillStyle = '#FFFFFF';
	g.fillText(String(goat), 754, 410);
	g.fillStyle = '#F2C230';
	g.fillRect(506, 90, 12, 460);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
};

const POST = new THREE.MeshStandardMaterial({color: '#3A3F4A', roughness: 0.6, metalness: 0.3});
const FRAME = new THREE.MeshStandardMaterial({color: '#22252C', roughness: 0.5, metalness: 0.2});

/** 2.4 m wide board on two posts; the face is at +z. Bottom edge 1.6 m up so people stand in front of it. */
export const Scoreboard3D: React.FC<{goat: number; you?: number; lit?: number}> = ({goat, you = 0, lit = 1}) => {
	const shown = lit >= 0.5 ? goat : Math.max(0, goat - 1);
	const tex = useMemo(() => boardTexture(shown, you), [shown, you]);
	const pop = lit > 0 && lit < 1 ? 1 + 0.08 * Math.sin(lit * Math.PI) : 1;
	return (
		<group>
			{[-0.95, 0.95].map((x) => (
				<mesh key={x} position={[x, 1.1, -0.08]} castShadow material={POST}>
					<boxGeometry args={[0.12, 2.2, 0.12]} />
				</mesh>
			))}
			<group position={[0, 2.35, 0]} scale={pop}>
				<mesh castShadow material={FRAME}>
					<boxGeometry args={[2.5, 1.6, 0.14]} />
				</mesh>
				<mesh position={[0, 0, 0.075]}>
					<planeGeometry args={[2.4, 1.5]} />
					<meshBasicMaterial map={tex} toneMapped={false} />
				</mesh>
			</group>
		</group>
	);
};
