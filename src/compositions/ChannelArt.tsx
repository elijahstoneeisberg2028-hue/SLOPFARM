/**
 * YouTube channel art: profile picture (800×800, survives the circular crop)
 * and banner (2560×1440, key content inside the 1546×423 all-device safe area).
 * Built from the same mark, palette and type as the episodes.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useFontsReady} from '../design/fonts';
import {color, font} from '../design/tokens';
import {Logo, Wordmark} from '../components/Brand';
import {Grain} from '../components/Background';

const Ground: React.FC<{children: React.ReactNode}> = ({children}) => (
	<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 42%, ${color.graphite} 0%, ${color.charcoal} 45%, ${color.ink} 100%)`}}>
		{children}
		<Grain amount={0.35} />
	</AbsoluteFill>
);

/** Profile picture: the mark centred well inside the circle YouTube crops to. */
export const ChannelAvatar: React.FC = () => {
	const ready = useFontsReady();
	if (!ready) return <AbsoluteFill style={{background: color.ink}} />;
	return (
		<Ground>
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<Logo size={430} />
			</AbsoluteFill>
		</Ground>
	);
};

/** Channel banner: mark + wordmark + tagline, all inside the centre safe area. */
export const ChannelBanner: React.FC = () => {
	const ready = useFontsReady();
	if (!ready) return <AbsoluteFill style={{background: color.ink}} />;
	return (
		<Ground>
			{/* faint ledger rules across the full width (decorative, outside the safe area is fine) */}
			<AbsoluteFill style={{backgroundImage: `repeating-linear-gradient(0deg, ${color.rule} 0 1px, transparent 1px 72px)`, opacity: 0.35}} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 56}}>
					<Logo size={240} />
					<div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
						<Wordmark size={92} />
						<div style={{height: 3, background: color.gold, opacity: 0.7, width: '100%'}} />
						<div style={{fontFamily: font.serif, fontStyle: 'italic', fontWeight: 500, fontSize: 56, color: color.creamDim, letterSpacing: '-0.01em'}}>
							True financial scandals, <span style={{color: color.crimsonBright}}>documented.</span>
						</div>
					</div>
				</div>
			</AbsoluteFill>
		</Ground>
	);
};
