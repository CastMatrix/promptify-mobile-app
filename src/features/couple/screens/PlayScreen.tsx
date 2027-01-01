import { useWindowDimensions, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type {
  CoupleStackParamList,
  FeatureId,
} from '../../../app/navigation/CoupleNavigator';
import { AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import {
  ArchWindows,
  CinemaScene,
  GameCarousel,
  SkyScene,
  WindingTrail,
  type PlaySceneItem,
} from '../components/PlayScenes';
import { QaBackdrop } from '../components/QaBackdrop';

import decideArt from '../../../assets/images/play-decide1.png';
import telepathyArt from '../../../assets/images/play-telepathy1.png';
import triviaArt from '../../../assets/images/play-trivia1.png';
import splitSnapArt from '../../../assets/images/play-split-snap1.png';
import scratchOffArt from '../../../assets/images/play-scratchoff1.png';
import hapticsArt from '../../../assets/images/play-haptics1.png';
import timeCapsulesArt from '../../../assets/images/play-time-capsules1.png';
import specialMomentArt from '../../../assets/images/play-special-moment1.png';
import flightArt from '../../../assets/images/play-flight1.png';
import watchPartyArt from '../../../assets/images/play-watch-party1.png';
import walkieArt from '../../../assets/images/play-walkie1.png';
import coDrawArt from '../../../assets/images/play-co-draw1.png';
import onThisDayArt from '../../../assets/images/play-on-this-day1.png';
import memoryMapArt from '../../../assets/images/play-memory-map1.png';
import wrappedArt from '../../../assets/images/play-wrapped1.png';
import wishlistsArt from '../../../assets/images/play-wishlist1.png';

type GroupId = 'fun' | 'dates' | 'trip' | 'live';

type HubScreen = Exclude<
  keyof CoupleStackParamList,
  | 'SpecialMomentCreate'
  | 'SpecialMomentDetail'
  | 'Feature'
  | 'OnboardingInvite'
  | 'MainTabs'
  | 'RecordComposer'
  | 'RecordPlayer'
  | 'WishDetail'
  | 'MemoryMapAdd'
  | 'MemoryMapDetail'
  | 'MemoryMapJourney'
  | 'SplitSnapCamera'
  | 'SplitSnapTimeline'
  | 'SplitSnapVault'
>;

type TileSlug =
  | 'decide'
  | 'telepathy'
  | 'trivia'
  | 'splitSnap'
  | 'scratchOff'
  | 'timeCapsules'
  | 'specialMoment'
  | 'flight'
  | 'watchParty'
  | 'walkie'
  | 'coDraw'
  | 'haptics'
  | 'onThisDay'
  | 'memoryMap'
  | 'wrapped'
  | 'wishlists';

type Tile = {
  slug: TileSlug;
  image: ImageSourcePropType;
  tint: string;
  tintDark: string;
} & (
  | {
      kind: 'feature';
      feature: FeatureId;
    }
  | {
      kind: 'screen';
      screen: HubScreen;
    }
);

const GROUPS: Record<GroupId, Tile[]> = {
  fun: [
    {
      slug: 'decide',
      kind: 'screen',
      screen: 'DecisionRoulette',
      image: decideArt,
      tint: '#FFC4B2',
      tintDark: '#4A2C28',
    },
    {
      slug: 'telepathy',
      kind: 'screen',
      screen: 'Telepathy',
      image: telepathyArt,
      tint: '#D3C3FF',
      tintDark: '#2E2A4E',
    },
    {
      slug: 'trivia',
      kind: 'screen',
      screen: 'TriviaHome',
      image: triviaArt,
      tint: '#BFCBFF',
      tintDark: '#252C4E',
    },
    {
      slug: 'splitSnap',
      kind: 'screen',
      screen: 'SplitSnap',
      image: splitSnapArt,
      tint: '#E3C6F7',
      tintDark: '#35254E',
    },
    {
      slug: 'scratchOff',
      kind: 'screen',
      screen: 'ScratchOff',
      image: scratchOffArt,
      tint: '#FBDD9A',
      tintDark: '#3D3220',
    },
  ],
  dates: [
    {
      slug: 'timeCapsules',
      kind: 'screen',
      screen: 'TimeCapsule',
      image: timeCapsulesArt,
      tint: '#FADCE4',
      tintDark: '#462636',
    },
    {
      slug: 'specialMoment',
      kind: 'screen',
      screen: 'SpecialMoment',
      image: specialMomentArt,
      tint: '#FBEED3',
      tintDark: '#4A3A18',
    },
  ],
  trip: [
    {
      slug: 'flight',
      kind: 'feature',
      feature: 'flight',
      image: flightArt,
      tint: '#DCEFFB',
      tintDark: '#1E3448',
    },
    {
      slug: 'watchParty',
      kind: 'screen',
      screen: 'WatchParty',
      image: watchPartyArt,
      tint: '#FBDDE3',
      tintDark: '#47242F',
    },
  ],
  live: [
    {
      slug: 'walkie',
      kind: 'screen',
      screen: 'WalkieTalkie',
      image: walkieArt,
      tint: '#E1E4FB',
      tintDark: '#2A2C4E',
    },
    {
      slug: 'coDraw',
      kind: 'screen',
      screen: 'CoDraw',
      image: coDrawArt,
      tint: '#FAF3E3',
      tintDark: '#3C3626',
    },
    {
      slug: 'haptics',
      kind: 'feature',
      feature: 'haptics',
      image: hapticsArt,
      tint: '#FBE3E8',
      tintDark: '#452732',
    },
    {
      slug: 'onThisDay',
      kind: 'feature',
      feature: 'throwback',
      image: onThisDayArt,
      tint: '#FDEBD8',
      tintDark: '#4A3220',
    },
    {
      slug: 'memoryMap',
      kind: 'screen',
      screen: 'MemoryMap',
      image: memoryMapArt,
      tint: '#DFF2E2',
      tintDark: '#224434',
    },
    {
      slug: 'wrapped',
      kind: 'screen',
      screen: 'WrappedRecap',
      image: wrappedArt,
      tint: '#FDEBD2',
      tintDark: '#4A3620',
    },
    {
      slug: 'wishlists',
      kind: 'screen',
      screen: 'Wishlist',
      image: wishlistsArt,
      tint: '#FAE0E4',
      tintDark: '#46262E',
    },
  ],
};

export function PlayScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const { width } = useWindowDimensions();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const viewportWidth = Math.min(width, responsive.contentMaxWidth);
  const contentWidth = viewportWidth - responsive.horizontalPadding * 2;

  const open = (tile: Tile) => {
    const parent =
      navigation.getParent<NativeStackNavigationProp<CoupleStackParamList>>();
    const target = parent ?? navigation;
    if (tile.kind === 'feature') {
      target.navigate('Feature', { feature: tile.feature });
      return;
    }
    target.navigate(tile.screen);
  };

  const itemsOf = (group: GroupId): PlaySceneItem[] =>
    GROUPS[group].map(tile => ({
      id: tile.slug,
      title: t(`play.tiles.${tile.slug}.title`),
      caption: t(`play.tiles.${tile.slug}.caption`),
      image: tile.image,
      tint: tile.tint,
      tintDark: tile.tintDark,
      onPress: () => open(tile),
    }));

  const heading = (group: GroupId) => (
    <AppText variant="title" accessibilityRole="header">
      {t(`play.groups.${group}`)}
    </AppText>
  );

  const [flight, watchParty] = itemsOf('trip');

  return (
    <Screen
      edges={['top', 'left', 'right']}
      backdrop={<QaBackdrop />}
      tabBarInset
      style={{ gap: theme.spacing.xl }}
    >
      <View>
        <AppText variant="display">{t('tabs.play')}</AppText>
        <AppText variant="body" color={theme.colors.textSecondary}>
          {t('play.kicker')}
        </AppText>
      </View>
      <View>
        {heading('fun')}
        <View style={{ marginHorizontal: -responsive.horizontalPadding }}>
          <GameCarousel items={itemsOf('fun')} viewportWidth={viewportWidth} />
        </View>
      </View>
      <View style={{ gap: theme.spacing.md }}>
        {heading('dates')}
        <ArchWindows items={itemsOf('dates')} width={contentWidth} />
      </View>
      <View style={{ gap: theme.spacing.md }}>
        {heading('trip')}
        {flight ? <SkyScene item={flight} width={contentWidth} /> : null}
        {watchParty ? (
          <CinemaScene item={watchParty} width={contentWidth} />
        ) : null}
      </View>
      <View style={{ gap: theme.spacing.sm }}>
        {heading('live')}
        <WindingTrail items={itemsOf('live')} width={contentWidth} />
      </View>
    </Screen>
  );
}
