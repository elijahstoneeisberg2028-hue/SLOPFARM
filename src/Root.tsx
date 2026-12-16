import React from 'react';
import {Composition, Still} from 'remotion';
import {EpisodeComposition, calculateEpisodeMetadata} from './compositions/Episode';
import {ThumbnailComposition, type ThumbnailProps} from './compositions/Thumbnail';
import {ChannelAvatar, ChannelBanner} from './compositions/ChannelArt';
import {MMBanner, MMLogo} from './compositions/MoneyMistakesArt';
import {ChewbertPfp} from './compositions/ChewbertPfp';
import {ChewbertBanner} from './compositions/ChewbertBanner';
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
import {BananaPassword, BANANA_FRAMES} from './compositions/BananaPassword';
import {FriendBroke, FRIEND_FRAMES} from './compositions/FriendBroke';
import {AutocorrectYacht, AUTOCORRECT_FRAMES} from './compositions/AutocorrectYacht';
import {SantaOath, SANTA_FRAMES} from './compositions/SantaOath';
import {BuyLowSellHigh, BUYLOW_FRAMES} from './compositions/BuyLowSellHigh';
import {FutureYou, FUTUREYOU_FRAMES} from './compositions/FutureYou';
import {SoldTuesday, TUESDAY_FRAMES} from './compositions/SoldTuesday';
import {SoldTuesdayStyleTest, STYLE_TEST_FRAMES} from './compositions/SoldTuesdayStyleTest';
import {VendingMachines, VENDING_FRAMES} from './compositions/VendingMachines';
import {MoneyJob, MONEY_JOB_FRAMES} from './compositions/MoneyJob';
import {SplitBill, SPLIT_BILL_FRAMES} from './compositions/SplitBill';
import {CreditCard, CREDIT_CARD_FRAMES} from './compositions/CreditCard';
import {TattooGoat, TATTOO_GOAT_FRAMES} from './compositions/TattooGoat';
import {Dollar2010, DOLLAR_2010_FRAMES} from './compositions/Dollar2010';
import {CashBack, CASH_BACK_FRAMES} from './compositions/CashBack';
import {PiggyBirth, PIGGY_FRAMES} from './compositions/PiggyBirth';
import {GoatBitcoin, GOAT_BTC_FRAMES} from './compositions/GoatBitcoin';
import {AtmTip, ATM_TIP_FRAMES} from './compositions/AtmTip';
import {ArmLeg, ARM_LEG_FRAMES} from './compositions/ArmLeg';
import {Tap2010, TAP_2010_FRAMES} from './compositions/Tap2010';
import {Pocket, POCKET_FRAMES} from './compositions/Pocket';
import {Spend, SPEND_FRAMES} from './compositions/Spend';
import {Liquid, LIQUID_FRAMES} from './compositions/Liquid';
import {Runaway, RUNAWAY_FRAMES} from './compositions/Runaway';
import {Haircut, HAIRCUT_FRAMES} from './compositions/Haircut';
import {Bitcoin12, BITCOIN12_FRAMES} from './compositions/Bitcoin12';
import {AtmDouble, ATMDOUBLE_FRAMES} from './compositions/AtmDouble';
import {CityTest} from './compositions/CityTest';
import {FxTest} from './compositions/FxTest';
import {SpeedBump, SPEEDBUMP_FRAMES} from './compositions/SpeedBump';
import {Gravity, GRAVITY_FRAMES} from './compositions/Gravity';
import {Heartbeat, HEARTBEAT_FRAMES} from './compositions/Heartbeat';
import {UpgradeTest} from './compositions/UpgradeTest';
import {PhysicsTest} from './compositions/PhysicsTest';
import {MotionTest} from './compositions/MotionTest';
import {Catapult, CATAPULT_FRAMES} from './compositions/Catapult';
import {RedLight, REDLIGHT_FRAMES} from './compositions/RedLight';
import {Brick2016, BRICK2016_FRAMES} from './compositions/Brick2016';
import {Backyard, BACKYARD_FRAMES} from './compositions/Backyard';
import {Price99, PRICE99_FRAMES} from './compositions/Price99';
import {Blink, BLINK_FRAMES} from './compositions/Blink';
import {Auction, AUCTION_FRAMES} from './compositions/Auction';
import {PizzaBtc, PIZZABTC_FRAMES} from './compositions/PizzaBtc';
import {Rent, RENT_FRAMES} from './compositions/Rent';
import {Blink2, BLINK2_FRAMES} from './compositions/Blink2';
import {Breath, BREATH_FRAMES} from './compositions/Breath';
import {Yawn, YAWN_FRAMES} from './compositions/Yawn';
import {Hiccup, HICCUP_FRAMES} from './compositions/Hiccup';
import {Sneeze, SNEEZE_FRAMES} from './compositions/Sneeze';
import {Asleep, ASLEEP_FRAMES} from './compositions/Asleep';
import {HighFive, HIGHFIVE_FRAMES} from './compositions/HighFive';
import {Doorbell, DOORBELL_FRAMES} from './compositions/Doorbell';
import {Bro, BRO_FRAMES} from './compositions/Bro';
import {Beatcoin, BEATCOIN_FRAMES} from './compositions/Beatcoin';
import {KitchenBefore, KitchenAfter, KITCHEN_TEST_FRAMES} from './compositions/KitchenTest';
import {CityShowcase, SHOWCASE_FRAMES} from './compositions/CityShowcase';
import {CityMini, CITY_MINI_FRAMES} from './compositions/CityMini';
import {EngineEpisode, ENGINE_DEFAULT_PROPS, calculateEngineMetadata} from './compositions/EngineEpisode';
import {Face, FACE_FRAMES} from './compositions/Face';
import {Revolving, REVOLVING_FRAMES} from './compositions/Revolving';
import {RoomsShowcase, ROOMS_SHOWCASE_FRAMES} from './compositions/RoomsShowcase';
import {LookShowcase, LOOK_SHOWCASE_FRAMES} from './compositions/LookShowcase';
import {FacesShowcase, FACES_SHOWCASE_FRAMES} from './compositions/FacesShowcase';
import {DressedRoomsShowcase, DRESSED_ROOMS_SHOWCASE_FRAMES} from './compositions/DressedRoomsShowcase';
import {MovesShowcase, MOVES_SHOWCASE_FRAMES} from './compositions/MovesShowcase';
import {StreetsShowcase, STREETS_SHOWCASE_FRAMES} from './compositions/StreetsShowcase';
import {AreasShowcase, AREAS_SHOWCASE_FRAMES} from './compositions/AreasShowcase';
import {BuildingsShowcase, BUILDINGS_SHOWCASE_FRAMES} from './compositions/BuildingsShowcase';
import {LairShowcase, LAIR_SHOWCASE_FRAMES} from './compositions/LairShowcase';
import {CityAnimsShowcase, CITY_ANIMS_SHOWCASE_FRAMES} from './compositions/CityAnimsShowcase';
import {CastShowcase, CAST_FRAMES} from './compositions/CastShowcase';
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
		<Composition id="BananaPassword" component={BananaPassword} width={1080} height={1920} fps={30} durationInFrames={BANANA_FRAMES} />
		<Composition id="FriendBroke" component={FriendBroke} width={1080} height={1920} fps={30} durationInFrames={FRIEND_FRAMES} />
		<Composition id="AutocorrectYacht" component={AutocorrectYacht} width={1080} height={1920} fps={30} durationInFrames={AUTOCORRECT_FRAMES} />
		<Composition id="SantaOath" component={SantaOath} width={1080} height={1920} fps={30} durationInFrames={SANTA_FRAMES} />
		<Composition id="BuyLowSellHigh" component={BuyLowSellHigh} width={1080} height={1920} fps={30} durationInFrames={BUYLOW_FRAMES} />
		<Composition id="FutureYou" component={FutureYou} width={1080} height={1920} fps={30} durationInFrames={FUTUREYOU_FRAMES} />
		<Composition id="SoldTuesday" component={SoldTuesday} width={1080} height={1920} fps={30} durationInFrames={TUESDAY_FRAMES} />
		<Composition id="SoldTuesdayStyleTest" component={SoldTuesdayStyleTest} width={1080} height={1920} fps={30} durationInFrames={STYLE_TEST_FRAMES} />
		<Composition id="VendingMachines" component={VendingMachines} width={1080} height={1920} fps={30} durationInFrames={VENDING_FRAMES} />
		<Composition id="MoneyJob" component={MoneyJob} width={1080} height={1920} fps={30} durationInFrames={MONEY_JOB_FRAMES} />
		<Composition id="SplitBill" component={SplitBill} width={1080} height={1920} fps={30} durationInFrames={SPLIT_BILL_FRAMES} />
		<Composition id="CreditCard" component={CreditCard} width={1080} height={1920} fps={30} durationInFrames={CREDIT_CARD_FRAMES} />
		<Composition id="TattooGoat" component={TattooGoat} width={1080} height={1920} fps={30} durationInFrames={TATTOO_GOAT_FRAMES} />
		<Composition id="Dollar2010" component={Dollar2010} width={1080} height={1920} fps={30} durationInFrames={DOLLAR_2010_FRAMES} />
			<Composition id="CashBack" component={CashBack} width={1080} height={1920} fps={30} durationInFrames={CASH_BACK_FRAMES} />
			<Composition id="PiggyBirth" component={PiggyBirth} width={1080} height={1920} fps={30} durationInFrames={PIGGY_FRAMES} />
			<Composition id="GoatBitcoin" component={GoatBitcoin} width={1080} height={1920} fps={30} durationInFrames={GOAT_BTC_FRAMES} />
			<Composition id="AtmTip" component={AtmTip} width={1080} height={1920} fps={30} durationInFrames={ATM_TIP_FRAMES} />
			<Composition id="ArmLeg" component={ArmLeg} width={1080} height={1920} fps={30} durationInFrames={ARM_LEG_FRAMES} />
			<Composition id="Tap2010" component={Tap2010} width={1080} height={1920} fps={30} durationInFrames={TAP_2010_FRAMES} />
			<Composition id="Pocket" component={Pocket} width={1080} height={1920} fps={30} durationInFrames={POCKET_FRAMES} />
			<Composition id="Spend" component={Spend} width={1080} height={1920} fps={30} durationInFrames={SPEND_FRAMES} />
			<Composition id="Liquid" component={Liquid} width={1080} height={1920} fps={30} durationInFrames={LIQUID_FRAMES} />
			<Composition id="Runaway" component={Runaway} width={1080} height={1920} fps={30} durationInFrames={RUNAWAY_FRAMES} />
			<Composition id="Haircut" component={Haircut} width={1080} height={1920} fps={30} durationInFrames={HAIRCUT_FRAMES} />
			<Composition id="Bitcoin12" component={Bitcoin12} width={1080} height={1920} fps={30} durationInFrames={BITCOIN12_FRAMES} />
			<Composition id="AtmDouble" component={AtmDouble} width={1080} height={1920} fps={30} durationInFrames={ATMDOUBLE_FRAMES} />
			<Composition id="CityTest" component={CityTest} width={1080} height={1920} fps={30} durationInFrames={60} />
			<Composition id="Revolving" component={Revolving} width={1080} height={1920} fps={30} durationInFrames={REVOLVING_FRAMES} />
			<Composition id="FxTest" component={FxTest} width={1080} height={1920} fps={30} durationInFrames={70} />
			<Composition id="SpeedBump" component={SpeedBump} width={1080} height={1920} fps={30} durationInFrames={SPEEDBUMP_FRAMES} />
			<Composition id="Gravity" component={Gravity} width={1080} height={1920} fps={30} durationInFrames={GRAVITY_FRAMES} />
			<Composition id="Heartbeat" component={Heartbeat} width={1080} height={1920} fps={30} durationInFrames={HEARTBEAT_FRAMES} />
			<Composition id="Catapult" component={Catapult} width={1080} height={1920} fps={30} durationInFrames={CATAPULT_FRAMES} />
			<Composition id="RedLight" component={RedLight} width={1080} height={1920} fps={30} durationInFrames={REDLIGHT_FRAMES} />
			<Composition id="Brick2016" component={Brick2016} width={1080} height={1920} fps={30} durationInFrames={BRICK2016_FRAMES} />
			<Composition id="Backyard" component={Backyard} width={1080} height={1920} fps={30} durationInFrames={BACKYARD_FRAMES} />
			<Composition id="Price99" component={Price99} width={1080} height={1920} fps={30} durationInFrames={PRICE99_FRAMES} />
			<Composition id="Blink" component={Blink} width={1080} height={1920} fps={30} durationInFrames={BLINK_FRAMES} />
			<Composition id="Auction" component={Auction} width={1080} height={1920} fps={30} durationInFrames={AUCTION_FRAMES} />
			<Composition id="PizzaBtc" component={PizzaBtc} width={1080} height={1920} fps={30} durationInFrames={PIZZABTC_FRAMES} />
			<Composition id="Rent" component={Rent} width={1080} height={1920} fps={30} durationInFrames={RENT_FRAMES} />
			<Composition id="Blink2" component={Blink2} width={1080} height={1920} fps={30} durationInFrames={BLINK2_FRAMES} />
			<Composition id="Breath" component={Breath} width={1080} height={1920} fps={30} durationInFrames={BREATH_FRAMES} />
			<Composition id="Yawn" component={Yawn} width={1080} height={1920} fps={30} durationInFrames={YAWN_FRAMES} />
			<Composition id="Hiccup" component={Hiccup} width={1080} height={1920} fps={30} durationInFrames={HICCUP_FRAMES} />
			<Composition id="Sneeze" component={Sneeze} width={1080} height={1920} fps={30} durationInFrames={SNEEZE_FRAMES} />
			<Composition id="Asleep" component={Asleep} width={1080} height={1920} fps={30} durationInFrames={ASLEEP_FRAMES} />
			<Composition id="HighFive" component={HighFive} width={1080} height={1920} fps={30} durationInFrames={HIGHFIVE_FRAMES} />
			<Composition id="Doorbell" component={Doorbell} width={1080} height={1920} fps={30} durationInFrames={DOORBELL_FRAMES} />
			<Composition id="Bro" component={Bro} width={1080} height={1920} fps={30} durationInFrames={BRO_FRAMES} />
			<Composition id="Beatcoin" component={Beatcoin} width={1080} height={1920} fps={30} durationInFrames={BEATCOIN_FRAMES} />
			<Composition id="KitchenBefore" component={KitchenBefore} width={1080} height={1920} fps={30} durationInFrames={KITCHEN_TEST_FRAMES} />
			<Composition id="KitchenAfter" component={KitchenAfter} width={1080} height={1920} fps={30} durationInFrames={KITCHEN_TEST_FRAMES} />
			<Composition id="CityShowcase" component={CityShowcase} width={1080} height={1920} fps={30} durationInFrames={SHOWCASE_FRAMES} />
			<Composition id="CityMini" component={CityMini} width={1080} height={1920} fps={30} durationInFrames={CITY_MINI_FRAMES} />
			<Composition id="EngineEpisode" component={EngineEpisode} width={1080} height={1920} fps={30} durationInFrames={ENGINE_DEFAULT_PROPS.timeline.end} defaultProps={ENGINE_DEFAULT_PROPS} calculateMetadata={calculateEngineMetadata} />
			<Composition id="Face" component={Face} width={1080} height={1920} fps={30} durationInFrames={FACE_FRAMES} />
			<Composition id="MotionTest" component={MotionTest} width={1080} height={1920} fps={30} durationInFrames={90} />
			<Composition id="PhysicsTest" component={PhysicsTest} width={1080} height={1920} fps={30} durationInFrames={90} />
			<Composition id="UpgradeTest" component={UpgradeTest} width={1080} height={1920} fps={30} durationInFrames={60} />
		<Composition id="RoomsShowcase" component={RoomsShowcase} width={1080} height={1920} fps={30} durationInFrames={ROOMS_SHOWCASE_FRAMES} />
		<Composition id="LookShowcase" component={LookShowcase} width={1080} height={1920} fps={30} durationInFrames={LOOK_SHOWCASE_FRAMES} />
		<Composition id="FacesShowcase" component={FacesShowcase} width={1080} height={1920} fps={30} durationInFrames={FACES_SHOWCASE_FRAMES} />
		<Composition id="DressedRoomsShowcase" component={DressedRoomsShowcase} width={1080} height={1920} fps={30} durationInFrames={DRESSED_ROOMS_SHOWCASE_FRAMES} />
		<Composition id="MovesShowcase" component={MovesShowcase} width={1080} height={1920} fps={30} durationInFrames={MOVES_SHOWCASE_FRAMES} />
		<Composition id="StreetsShowcase" component={StreetsShowcase} width={1080} height={1920} fps={30} durationInFrames={STREETS_SHOWCASE_FRAMES} />
		<Composition id="AreasShowcase" component={AreasShowcase} width={1080} height={1920} fps={30} durationInFrames={AREAS_SHOWCASE_FRAMES} />
		<Composition id="BuildingsShowcase" component={BuildingsShowcase} width={1080} height={1920} fps={30} durationInFrames={BUILDINGS_SHOWCASE_FRAMES} />
		<Composition id="LairShowcase" component={LairShowcase} width={1080} height={1920} fps={30} durationInFrames={LAIR_SHOWCASE_FRAMES} />
		<Composition id="CityAnimsShowcase" component={CityAnimsShowcase} width={1080} height={1920} fps={30} durationInFrames={CITY_ANIMS_SHOWCASE_FRAMES} />
		<Composition id="CastShowcase" component={CastShowcase} width={1080} height={1920} fps={30} durationInFrames={CAST_FRAMES} />
		<Composition id="Kit3D-Characters" component={KitCharacters} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Composition id="Kit3D-Money" component={KitMoney} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Composition id="Kit3D-Buildings" component={KitBuildings} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Composition id="Kit3D-Markets" component={KitMarkets} width={1080} height={1920} fps={30} durationInFrames={240} />
		<Still id="Thumbnail" component={ThumbnailComposition} width={1080} height={1920} defaultProps={{episode: SHOWCASE, data: {}, variant: 'vertical'} as ThumbnailProps} />
		<Still id="ThumbnailWide" component={ThumbnailComposition} width={1280} height={720} defaultProps={{episode: SHOWCASE, data: {}, variant: 'wide'} as ThumbnailProps} />
		<Still id="ChannelAvatar" component={ChannelAvatar} width={800} height={800} />
		<Still id="ChannelBanner" component={ChannelBanner} width={2560} height={1440} />
		<Still id="MoneyMistakes-Logo" component={MMLogo} width={800} height={800} />
		<Still id="ChewbertPfp" component={ChewbertPfp} width={1080} height={1080} />
		<Still id="ChewbertBanner" component={ChewbertBanner} width={2560} height={1440} />
		<Still id="MoneyMistakes-Banner" component={MMBanner} width={2560} height={1440} />
	</>
);
