/**
 * Animated map built from Natural Earth (public domain) country outlines via
 * the world-atlas package. Supports country highlights, pulsing markers and
 * great-circle routes drawn over time.
 */
import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {geoGraticule10, geoInterpolate, geoNaturalEarth1, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {Topology, GeometryCollection} from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import {accentColor, color, font} from '../design/tokens';
import {easeInOut, prog} from '../design/motion';
import type {Accent} from '../schema/episode';

type LonLat = [number, number];

const COUNTRIES = (() => {
	const topo = world as unknown as Topology<{countries: GeometryCollection<{name: string}>}>;
	return feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, {name: string}>;
})();

/** Small countries vanish at 110m resolution — draw them as discs so highlights stay visible. */
const SMALL_COUNTRY_POINTS: Record<string, LonLat> = {
	Singapore: [103.82, 1.35],
	'Hong Kong': [114.17, 22.32],
	Luxembourg: [6.13, 49.61],
	Monaco: [7.42, 43.74],
	Bahrain: [50.55, 26.07],
	Malta: [14.37, 35.9],
	Liechtenstein: [9.55, 47.16],
	Bermuda: [-64.75, 32.3],
	'Cayman Islands': [-81.25, 19.31],
};

export const knownCountry = (name: string) => COUNTRIES.features.some((f) => f.properties.name === name) || name in SMALL_COUNTRY_POINTS;

export const WorldMap: React.FC<{
	width: number;
	height: number;
	center: LonLat;
	zoom: number;
	zoomTo?: number;
	highlight: string[];
	markers: Array<{label: string; at: LonLat; accent: Accent; delay: number}>;
	routes: Array<{from: LonLat; to: LonLat; label?: string; accent: Accent; delay: number}>;
}> = ({width, height, center, zoom, zoomTo, highlight, markers, routes}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const z = zoomTo ? interpolate(frame, [0, durationInFrames], [zoom, zoomTo], {easing: easeInOut, extrapolateRight: 'clamp'}) : zoom;

	const projection = useMemo(() => {
		const base = width / 5.6;
		return geoNaturalEarth1()
			.rotate([-center[0], 0])
			.center([0, center[1]])
			.scale(base * z)
			.translate([width / 2, height / 2]);
	}, [width, height, center, z]);
	const path = useMemo(() => geoPath(projection), [projection]);
	const graticule = useMemo(() => path(geoGraticule10()) ?? '', [path]);
	const reveal = prog(frame, 0, 24);

	return (
		<svg width={width} height={height} style={{overflow: 'hidden'}}>
			<defs>
				<radialGradient id="map-sea" cx="0.5" cy="0.45" r="0.7">
					<stop offset="0" stopColor="#17171a" />
					<stop offset="1" stopColor="#0a0a0b" />
				</radialGradient>
				<filter id="map-glow" x="-50%" y="-50%" width="200%" height="200%">
					<feGaussianBlur stdDeviation="6" />
				</filter>
			</defs>
			<rect width={width} height={height} fill="url(#map-sea)" />
			<path d={graticule} fill="none" stroke={color.cream} strokeOpacity={0.06 * reveal} strokeWidth={1} />
			{COUNTRIES.features.map((f, i) => {
				const hl = highlight.includes(f.properties.name);
				const hp = hl ? prog(frame, 10 + highlight.indexOf(f.properties.name) * 8, 20) : 0;
				const d = path(f) ?? '';
				return (
					<path
						key={i}
						d={d}
						fill={hl ? `rgba(196,162,92,${0.08 + 0.42 * hp})` : 'rgba(239,230,210,0.055)'}
						stroke={hl ? color.goldBright : color.cream}
						strokeOpacity={hl ? 0.4 + 0.6 * hp : 0.22 * reveal}
						strokeWidth={hl ? 2 : 0.8}
					/>
				);
			})}
			{highlight
				.filter((h) => h in SMALL_COUNTRY_POINTS)
				.map((h) => {
					const pt = projection(SMALL_COUNTRY_POINTS[h]);
					if (!pt) return null;
					const hp = prog(frame, 10 + highlight.indexOf(h) * 8, 20);
					return <circle key={h} cx={pt[0]} cy={pt[1]} r={10 + 8 * hp} fill="rgba(196,162,92,0.45)" stroke={color.goldBright} strokeWidth={2} opacity={hp} />;
				})}
			{routes.map((r, i) => {
				const interp = geoInterpolate(r.from, r.to);
				const start = Math.round(r.delay * fps);
				const p = prog(frame, start, Math.round(fps * 1.6), easeInOut);
				const pts: string[] = [];
				const N = 64;
				for (let k = 0; k <= Math.round(N * p); k++) {
					const xy = projection(interp(k / N));
					if (xy) pts.push(`${xy[0].toFixed(1)},${xy[1].toFixed(1)}`);
				}
				const head = projection(interp(p));
				const c = accentColor(r.accent, color.crimsonBright);
				return (
					<g key={`r${i}`}>
						<polyline points={pts.join(' ')} fill="none" stroke={c} strokeWidth={10} opacity={0.25} filter="url(#map-glow)" />
						<polyline points={pts.join(' ')} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeDasharray="14 8" strokeDashoffset={-frame * 1.5} />
						{head && p > 0 ? <circle cx={head[0]} cy={head[1]} r={9} fill={c} /> : null}
						{r.label && p > 0.98
							? (() => {
									const mid = projection(interp(0.5));
									if (!mid) return null;
									return (
										<g opacity={prog(frame, start + Math.round(fps * 1.6), 10)}>
											<rect x={mid[0] - 110} y={mid[1] + 22} width={220} height={44} fill="rgba(10,10,11,0.85)" stroke={c} strokeWidth={1.5} />
											<text x={mid[0]} y={mid[1] + 53} textAnchor="middle" fontFamily="IBM Plex Mono" fontSize={26} fill={color.cream}>
												{r.label}
											</text>
										</g>
									);
								})()
							: null}
					</g>
				);
			})}
			{markers.map((m, i) => {
				const xy = projection(m.at);
				if (!xy) return null;
				const p = prog(frame, Math.round(m.delay * fps) + 6, 16);
				const pulse = (frame % 45) / 45;
				const c = accentColor(m.accent, color.goldBright);
				const labelLeft = xy[0] < width * 0.5;
				return (
					<g key={`m${i}`} opacity={p}>
						<circle cx={xy[0]} cy={xy[1]} r={10 + pulse * 34} fill="none" stroke={c} strokeWidth={2} opacity={1 - pulse} />
						<circle cx={xy[0]} cy={xy[1]} r={9} fill={c} stroke={color.ink} strokeWidth={3} />
						<line x1={xy[0]} y1={xy[1]} x2={xy[0] + (labelLeft ? -40 : 40)} y2={xy[1] - 40} stroke={c} strokeWidth={2} />
						<text
							x={xy[0] + (labelLeft ? -48 : 48)}
							y={xy[1] - 46}
							textAnchor={labelLeft ? 'end' : 'start'}
							fontFamily="Archivo"
							fontWeight={700}
							fontSize={30}
							letterSpacing="0.16em"
							fill={color.cream}
							style={{fontStretch: '78%'}}
						>
							{m.label.toUpperCase()}
						</text>
					</g>
				);
			})}
		</svg>
	);
};

export const _mapFont = font;
