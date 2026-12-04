/**
 * Channel art for "Money Mistakes": the YouTube banner (2560×1440; everything that matters sits in
 * the centre 1546×423 safe area that phones show) and the profile picture (800×800, shown as a circle).
 * Same cast and bright comedy look as the Money Mistakes Shorts. Generic characters, no real people.
 * Render: npx remotion still src/index.ts MoneyMistakes-Banner banner.png --gl=angle
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {font} from '../design/tokens';
import {Stage3D} from '../components/three/kit/Stage3D';
import {Character, POSES} from '../components/three/kit/Characters3D';
import {House} from '../components/three/kit/Buildings3D';
import {Banknote} from '../components/three/kit/Money3D';
import {BusStop, GoldWatch, Road, SportsCar, Sunglasses} from '../components/three/kit/Comedy3D';
import type {Vec3} from '../components/three/kit/materials';

const YELLOW = '#FFD400';
const RED = '#FF3B3B';
const SKY = '#BFE3F2';
const HERO_TOP = '#3FA7F5';

const outline = (w: number): React.CSSProperties => ({
	WebkitTextStroke: `${w}px #111`,
	paintOrder: 'stroke fill',
	textShadow: `0 ${w * 0.6}px 0 #111`,
});

/** Banknotes tumbling in the air: [position, rotation, scale]. */
const Notes: React.FC<{notes: Array<[Vec3, Vec3, number]>}> = ({notes}) => (
	<>
		{notes.map(([p, r, s], i) => (
			<group key={i} position={p} rotation={r}>
				<Banknote bend={i % 2 ? 0.4 : -0.3} scale={s} />
			</group>
		))}
	</>
);

const Influencer: React.FC = () => (
	<Character
		position={[0, 0, 0]}
		facing={Math.PI / 2}
		outfit="generic"
		top="#1B1B1F"
		hair="short"
		pose={{...POSES.sit, rArm: {fwd: 1.1, out: 0.3, bend: 0.4}}}
		expression="smug"
		headProp={<Sunglasses />}
		leftHand={<GoldWatch />}
	/>
);

// ── banner ──────────────────────────────────────────────────────────────────────────────────────

export const MM_BANNER = {width: 2560, height: 1440};

const BannerInner: React.FC = () => (
	<AbsoluteFill style={{background: SKY}}>
		<Stage3D width={MM_BANNER.width} height={MM_BANNER.height} camera={{position: [0, 1.55, 16], target: [0, 1.15, 0], fov: 30}} look="day" fogNear={26} fogFar={70}>
			{[-7.5, 0, 7.5].map((x) => (
				<group key={x} position={[x, 0, -7]} scale={2}>
					<House lightsOn={0.2} frame={0} />
				</group>
			))}
			<group position={[0, 0, 1.2]}>
				<Road length={60} width={3.4} />
			</group>
			{/* left: the hero, broke, at the bus stop */}
			<group position={[-4.5, 0.12, -0.6]}>
				<BusStop />
			</group>
			<Character position={[-4.5, 0.04, -0.82]} facing={0} outfit="generic" top={HERO_TOP} hair="short" pose={POSES.sit} expression="worried" />
			{/* right: the influencer, still in his car */}
			<group position={[3.9, 0, 1.0]} rotation={[0, 0.4, 0]}>
				<SportsCar scale={0.72} driver={<Influencer />} />
			</group>
			<Notes
				notes={[
					[[-2.6, 3.3, 1.5], [1.1, 0.3, 0.6], 3],
					[[2.6, 3.5, 1.2], [0.9, 0.8, -0.4], 3],
					[[-6.6, 3.8, 0.5], [1.2, -0.3, 0.3], 3.2],
					[[6.8, 3.4, 0.5], [0.8, 0.5, -0.8], 3.2],
					[[-0.9, 4.4, 0], [1.3, 1.2, 0.2], 2.6],
				]}
			/>
		</Stage3D>
		{/* title, centred in the safe area */}
		<div style={{position: 'absolute', left: 0, right: 0, top: 528, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{fontFamily: font.sans, fontWeight: 900, fontStretch: '80%', fontSize: 150, lineHeight: 0.92, color: YELLOW, textAlign: 'center', transform: 'rotate(-3deg)', ...outline(14)}}>
				MONEY
				<br />
				MISTAKES
			</div>
			<div style={{marginTop: 20, padding: '8px 28px', borderRadius: 16, background: '#fff', border: '6px solid #111', boxShadow: '0 8px 0 #111', fontFamily: font.sans, fontWeight: 800, fontSize: 38, color: '#111', transform: 'rotate(-1.5deg)'}}>
				Money gone <span style={{color: RED}}>wrong</span>. Fast.
			</div>
		</div>
	</AbsoluteFill>
);

export const MMBanner: React.FC = () => (useFontsReady() ? <BannerInner /> : <AbsoluteFill style={{background: SKY}} />);

// ── profile picture ────────────────────────────────────────────────────────────────────────────

export const MM_LOGO = {width: 800, height: 800};

const LogoInner: React.FC = () => (
	<AbsoluteFill style={{background: YELLOW}}>
		<Stage3D width={MM_LOGO.width} height={MM_LOGO.height} camera={{position: [0, 1.6, 1.25], target: [0, 1.58, 0], fov: 34}} look="day" sky={YELLOW} floor={0} fogNear={30} fogFar={80}>
			<Character position={[0, 0, 0]} facing={0} outfit="generic" top={HERO_TOP} hair="short" pose={POSES.panic} expression="shocked" />
			<Notes
				notes={[
					[[-0.3, 1.88, -0.1], [1.1, 0.4, 0.7], 1.6],
					[[0.31, 1.9, -0.12], [0.9, -0.6, -0.6], 1.6],
					[[-0.33, 1.33, 0], [1.3, 0.2, 0.4], 1.5],
					[[0.34, 1.31, 0], [1.0, 0.9, -0.3], 1.5],
				]}
			/>
		</Stage3D>
	</AbsoluteFill>
);

export const MMLogo: React.FC = () => (useFontsReady() ? <LogoInner /> : <AbsoluteFill style={{background: YELLOW}} />);
