/**
 * Display-cabinet gallery for the 3D kit: items stand on lit shelves, three per row,
 * slowly turning, each with a name plaque. One canvas per gallery (cheap to render).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../../../design/fonts';
import {color} from '../../../design/tokens';
import {Stage3D} from './Stage3D';
import {MAT, labelTexture} from './materials';

export type GalleryItem = {
	/** Stable id, e.g. "cashStack". */
	name: string;
	/** Plaque text, e.g. "Cash stack". */
	label: string;
	/** Renders the asset at the origin (floor level, facing +Z). `frame` drives any built-in animation. */
	render: (frame: number) => React.ReactNode;
	/** Uniform display scale so items of different sizes read well on a shelf (default 1). */
	fit?: number;
};

export const KitGallery: React.FC<{items: GalleryItem[]; title: string; cell?: number; columns?: number}> = ({items, title, cell = 2.2, columns = 3}) => {
	const frame = useCurrentFrame();
	const ready = useFontsReady();
	if (!ready) return <AbsoluteFill style={{background: color.ink}} />;
	const rows = Math.max(1, Math.ceil(items.length / columns));
	const rowH = cell * 1.05;
	const totalH = rows * rowH;
	const cx = 0;
	const cy = totalH / 2 - 0.2;
	// Fit the cabinet to a 9:16 frame at fov 30.
	const fov = 30;
	const fitH = Math.max(totalH + 1.2, ((columns * cell + 0.6) * 16) / 9);
	const dist = fitH / 2 / Math.tan(((fov / 2) * Math.PI) / 180);
	return (
		<AbsoluteFill style={{background: `radial-gradient(ellipse 90% 60% at 50% 30%, #2B2A2E 0%, ${color.charcoal} 50%, ${color.ink} 100%)`}}>
			<Stage3D width={1080} height={1920} camera={{position: [cx, cy + 1.2, dist], target: [cx, cy, 0], fov}} floor={0} fogNear={dist + 4} fogFar={dist + 40}>
				{items.map((it, i) => {
					const r = Math.floor(i / columns);
					const c = i % columns;
					const x = (c - (columns - 1) / 2) * cell;
					const y = totalH - (r + 1) * rowH;
					const turn = 0.55 + Math.sin((frame + i * 17) / 55) * 0.45;
					return (
						<group key={it.name} position={[x, y, 0]}>
							{/* shelf */}
							<mesh position={[0, -0.06, 0]} receiveShadow castShadow material={MAT.slate}>
								<boxGeometry args={[cell * 0.94, 0.12, cell * 0.7]} />
							</mesh>
							<mesh position={[0, -0.06, cell * 0.35 + 0.005]} material={MAT.goldDeep}>
								<boxGeometry args={[cell * 0.94, 0.12, 0.01]} />
							</mesh>
							{/* plaque */}
							<mesh position={[0, -0.06, cell * 0.35 + 0.012]}>
								<planeGeometry args={[cell * 0.9, 0.11]} />
								<meshBasicMaterial map={labelTexture(it.label.toUpperCase(), {fg: color.ink, face: 'sans', weight: 650, w: 1024, h: 64, size: 50})} transparent toneMapped={false} />
							</mesh>
							<group rotation={[0, turn, 0]} scale={it.fit ?? 1}>
								{it.render(frame)}
							</group>
						</group>
					);
				})}
			</Stage3D>
			<div style={{position: 'absolute', left: 84, top: 120, fontFamily: '"Archivo", sans-serif', fontWeight: 650, fontStretch: '78%', letterSpacing: '0.22em', fontSize: 26, textTransform: 'uppercase', color: color.gold}}>
				3D kit · {title} · {items.length} assets
			</div>
		</AbsoluteFill>
	);
};
