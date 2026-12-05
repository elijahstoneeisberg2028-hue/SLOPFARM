import React from 'react';
import {Composition, Still} from 'remotion';
import {EpisodeComposition, calculateEpisodeMetadata} from './compositions/Episode';
import {ThumbnailComposition, type ThumbnailProps} from './compositions/Thumbnail';
import {ChannelAvatar, ChannelBanner} from './compositions/ChannelArt';
import {MMBanner, MMLogo} from './compositions/MoneyMistakesArt';
import {SHOWCASE} from './library/showcase';
import {SketchSample} from './compositions/SketchSample';
import {KitCharacters, KitMoney, KitBuildings, KitMarkets} from './compositions/Kit3D';
import {Ponzi3DSample} from './compositions/Ponzi3DSample';
import {PonziStory, PONZI_STORY_FRAMES} from './compositions/PonziStory';
import {LotteryWinner, LOTTERY_FRAMES} from './compositions/LotteryWinner';
import {AiTrader, AI_TRADER_FRAMES} from './compositions/AiTrader';
import {Broke2010, BROKE_2010_FRAMES} from './compositions/Broke2010';
import {Penny, PENNY_FRAMES} from './compositions/Penny';
import {BankLoan, BANK_LOAN_FRAMES} from './compositions/BankLoan';
import {MansionCard, MANSION_CARD_FRAMES} from './compositions/MansionCard';
import {Grandma, GRANDMA_FRAMES} from './compositions/Grandma';
import {PONZI3D_FRAMES} from './components/three/scenes/Ponzi3D';
import {PONZI_FRAMES} from './components/sketch/PonziScene';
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
		<Composition id="SketchSample" component={SketchSample} width={1080} height={1920} fps={30} durationInFrames={PONZI_FRAMES} />
		<Composition id="Ponzi3DSample" component={Ponzi3DSample} width={1080} height={1920} fps={30} durationInFrames={PONZI3D_FRAMES} />
		<Composition id="PonziStory" component={PonziStory} width={1080} height={1920} fps={30} durationInFrames={PONZI_STORY_FRAMES} />
		<Composition id="LotteryWinner" component={LotteryWinner} width={1080} height={1920} fps={30} durationInFrames={LOTTERY_FRAMES} />
		<Composition id="AiTrader" component={AiTrader} width={1080} height={1920} fps={30} durationInFrames={AI_TRADER_FRAMES} />
		<Composition id="Broke2010" component={Broke2010} width={1080} height={1920} fps={30} durationInFrames={BROKE_2010_FRAMES} />
		<Composition id="Penny" component={Penny} width={1080} height={1920} fps={30} durationInFrames={PENNY_FRAMES} />
		<Composition id="BankLoan" component={BankLoan} width={1080} height={1920} fps={30} durationInFrames={BANK_LOAN_FRAMES} />
		<Composition id="MansionCard" component={MansionCard} width={1080} height={1920} fps={30} durationInFrames={MANSION_CARD_FRAMES} />
		<Composition id="Grandma" component={Grandma} width={1080} height={1920} fps={30} durationInFrames={GRANDMA_FRAMES} />
		<Composition id="Kit3D-Characters" component={KitCharacters} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Composition id="Kit3D-Money" component={KitMoney} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Composition id="Kit3D-Buildings" component={KitBuildings} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Composition id="Kit3D-Markets" component={KitMarkets} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Still id="Thumbnail" component={ThumbnailComposition} width={1080} height={1920} defaultProps={{episode: SHOWCASE, data: {}, variant: 'vertical'} as ThumbnailProps} />
		<Still id="ThumbnailWide" component={ThumbnailComposition} width={1280} height={720} defaultProps={{episode: SHOWCASE, data: {}, variant: 'wide'} as ThumbnailProps} />
		<Still id="ChannelAvatar" component={ChannelAvatar} width={800} height={800} />
		<Still id="ChannelBanner" component={ChannelBanner} width={2560} height={1440} />
		<Still id="MoneyMistakes-Logo" component={MMLogo} width={800} height={800} />
		<Still id="MoneyMistakes-Banner" component={MMBanner} width={2560} height={1440} />
	</>
);
