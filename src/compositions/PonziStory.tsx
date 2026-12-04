/**
 * Sample Short (not an episode): "Your friend just made 50% in 90 days" — an ILLUSTRATIVE 3D
 * explainer of how a Ponzi scheme works, narrated, with word-synced captions.
 * Timeline (shot cue frames + caption pages) is generated from the narration into
 * samples/ponzi-story/timeline.json; audio (voice + music + sfx) is mixed and muxed by ffmpeg.
 * Render: npx remotion render src/index.ts PonziStory out.mp4 --gl=angle --concurrency=1
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {color, font, label} from '../design/tokens';
import {Grain, Vignette} from '../components/Background';
import {ChannelBug, HonestyTag, Stamp} from '../components/Brand';
import {Captions} from '../components/Captions';
import type {CaptionPage} from '../lib/types';
import {PonziStory3D, type StoryCues} from '../components/three/scenes/PonziStory3D';
import timeline from '../../samples/ponzi-story/timeline.json';

export const PONZI_STORY_FRAMES = (timeline as {cues: StoryCues}).cues.end;

const CAPTIONS = {enabled: true, position: 'lower', fontSize: 68, maxWordsPerPage: 4, maxCharsPerPage: 24, minPageSeconds: 0.7, offsetSeconds: 0, style: 'editorial', uppercase: false, autoEmphasis: false, safeZone: 'shorts'} as const;

/**
 * The hook's giant number: "+50%" fills the top of the frame from frame 0 (with a punch when the
 * narrator says it). In the sting it comes back, gets struck through and becomes YOUR MONEY,
 * then the video loops to frame 0.
 */
const BigNumber: React.FC<{frame: number; mode: 'hook' | 'sting'; local: number; flipAt: number; punchAt: number}> = ({frame, mode, local, flipAt, punchAt}) => {
	const sinceFlip = local - flipAt;
	const flipped = mode === 'sting' && sinceFlip >= 0;
	const punch = local >= punchAt ? Math.max(0, 1 - (local - punchAt) / 9) : 0;
	const scale = 1 + 0.018 * Math.sin(frame * 0.18) + 0.09 * punch;
	const strike = flipped ? Math.min(1, sinceFlip / 6) : 0;
	const stamp = flipped ? Math.min(1, sinceFlip / 5) : 0;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 318, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{position: 'relative', transform: `scale(${scale})`, filter: 'drop-shadow(0 10px 0 rgba(0,0,0,0.55)) drop-shadow(0 0 40px rgba(0,0,0,0.8))'}}>
				<div
					style={{
						fontFamily: font.sans,
						fontWeight: 800,
						fontStretch: '78%',
						fontSize: 330,
						lineHeight: 0.86,
						letterSpacing: '-0.025em',
						background: `linear-gradient(180deg, #F3DDA0 0%, ${color.goldBright} 38%, ${color.gold} 70%, ${color.goldDeep} 100%)`,
						WebkitBackgroundClip: 'text',
						backgroundClip: 'text',
						color: 'transparent',
						opacity: flipped ? 0.55 : 1,
					}}
				>
					+50%
				</div>
				{strike > 0 ? (
					<div style={{position: 'absolute', left: -14, right: -14, top: '50%', height: 22, background: color.crimsonBright, transformOrigin: 'left center', transform: `translateY(-50%) rotate(-6deg) scaleX(${strike})`, boxShadow: '0 4px 14px rgba(0,0,0,0.6)'}} />
				) : null}
			</div>
			{flipped ? (
				<div
					style={{
						marginTop: 10,
						fontFamily: font.sans,
						fontWeight: 800,
						fontStretch: '80%',
						fontSize: 118,
						lineHeight: 1,
						letterSpacing: '0.01em',
						color: color.crimsonBright,
						textShadow: '0 6px 0 rgba(0,0,0,0.6), 0 0 30px rgba(0,0,0,0.85)',
						transform: `scale(${1.6 - 0.6 * stamp})`,
						opacity: stamp,
					}}
				>
					YOUR MONEY
				</div>
			) : (
				<div style={{...label(44, color.cream), marginTop: 18, fontWeight: 760, letterSpacing: '0.3em', textShadow: '0 3px 0 rgba(0,0,0,0.7), 0 0 20px rgba(0,0,0,0.9)'}}>in 90 days</div>
			)}
		</div>
	);
};

const Inner: React.FC = () => {
	const frame = useCurrentFrame();
	const {cues, pages} = timeline as {cues: StoryCues; pages: CaptionPage[]};
	const sec = (t: number) => Math.round(t * 30);
	const stingPages = pages.filter((p) => p.sceneId === 'sting');
	const flipAt = sec(stingPages[stingPages.length - 1]?.start ?? 0) - cues.sting;
	const hookPunch = pages.flatMap((p) => p.words).find((w) => /fifty/i.test(w.text));
	const stingPunch = stingPages.flatMap((p) => p.words).find((w) => /fifty/i.test(w.text));
	const big =
		frame < cues.pitch
			? {mode: 'hook' as const, local: frame, punchAt: sec(hookPunch?.start ?? 1)}
			: frame >= cues.sting
				? {mode: 'sting' as const, local: frame - cues.sting, punchAt: sec(stingPunch?.start ?? 0) - cues.sting}
				: null;
	const flash = frame >= cues.collapse ? Math.max(0, 1 - (frame - cues.collapse) / 6) : 0;
	return (
		<AbsoluteFill style={{background: `radial-gradient(ellipse 90% 60% at 50% 30%, #2B2A2E 0%, ${color.charcoal} 50%, ${color.ink} 100%)`}}>
			<AbsoluteFill>
				<PonziStory3D width={1080} height={1920} cues={cues} />
			</AbsoluteFill>
			{/* darken the top and bottom so text reads over the set */}
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,10,11,0.85) 0%, rgba(10,10,11,0.45) 14%, rgba(10,10,11,0) 20%, rgba(10,10,11,0) 62%, rgba(10,10,11,0.7) 70%, rgba(10,10,11,0.92) 100%)'}} />
			<Vignette strength={0.6} />
			<div style={{position: 'absolute', left: 84, right: 120, top: 236, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
				<div style={label(22, color.gold)}>How a Ponzi scheme works</div>
				<HonestyTag text="Illustrative" delay={-14} />
			</div>
			{frame >= cues.collapse + 20 && frame < cues.sting ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 1110, display: 'flex', justifyContent: 'center'}}>
					<Stamp text="Collapsed" delay={cues.collapse + 20} size={58} />
				</div>
			) : null}
			{big ? <BigNumber frame={frame} mode={big.mode} local={big.local} flipAt={flipAt} punchAt={big.punchAt} /> : null}
			<Captions pages={pages} cfg={CAPTIONS as never} />
			{flash > 0 ? <AbsoluteFill style={{background: color.crimsonBright, opacity: flash * 0.35, mixBlendMode: 'screen'}} /> : null}
			<Grain amount={0.5} />
			<ChannelBug opacity={0.92} />
		</AbsoluteFill>
	);
};

export const PonziStory: React.FC = () => {
	const ready = useFontsReady();
	return ready ? <Inner /> : <AbsoluteFill style={{background: color.ink}} />;
};
