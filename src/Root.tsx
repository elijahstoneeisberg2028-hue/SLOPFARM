import React from 'react';
import {Composition, Still} from 'remotion';
import {EpisodeComposition, calculateEpisodeMetadata} from './compositions/Episode';
import {ThumbnailComposition, type ThumbnailProps} from './compositions/Thumbnail';
import {ChannelAvatar, ChannelBanner} from './compositions/ChannelArt';
import {SHOWCASE} from './library/showcase';
import type {EpisodeProps} from './lib/types';

const showcaseProps: EpisodeProps = {episode: SHOWCASE, manifest: null, data: {}};

export const RemotionRoot: React.FC = () => (
	<>
		<Composition
			id="Episode"
			component={EpisodeComposition}
			width={1080}
			height={1920}
			fps={30}
			durationInFrames={300}
			defaultProps={showcaseProps}
			calculateMetadata={calculateEpisodeMetadata}
		/>
		<Composition
			id="Library"
			component={EpisodeComposition}
			width={1080}
			height={1920}
			fps={30}
			durationInFrames={300}
			defaultProps={showcaseProps}
			calculateMetadata={calculateEpisodeMetadata}
		/>
		<Still id="Thumbnail" component={ThumbnailComposition} width={1080} height={1920} defaultProps={{episode: SHOWCASE, data: {}, variant: 'vertical'} as ThumbnailProps} />
		<Still id="ThumbnailWide" component={ThumbnailComposition} width={1280} height={720} defaultProps={{episode: SHOWCASE, data: {}, variant: 'wide'} as ThumbnailProps} />
		<Still id="ChannelAvatar" component={ChannelAvatar} width={800} height={800} />
		<Still id="ChannelBanner" component={ChannelBanner} width={2560} height={1440} />
	</>
);
