import { Image, Pressable, useWindowDimensions, View } from 'react-native';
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
import { PlayTileIcon, type PlayIconName } from '../components/PlayTileIcon';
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
  icon: PlayIconName;
  image?: ImageSourcePropType;
  tint: string;
  tintDark: string;
  badge?: boolean;
  spotlight?: boolean;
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

type Group = {
  id: GroupId;
  tiles: Tile[];
};

const GROUPS: Group[] = [
  {
    id: 'fun',
    tiles: [
      {
        icon: 'wheel',
        slug: 'decide',
        kind: 'screen',
        screen: 'DecisionRoulette',
        image: decideArt,
        tint: '#FCE0D8',
        tintDark: '#4A2C28',
      },
      {
        icon: 'telepathy',
        slug: 'telepathy',
        kind: 'screen',
        screen: 'Telepathy',
        image: telepathyArt,
        tint: '#E6DFFA',
        tintDark: '#2E2A4E',
      },
      {
        icon: 'trivia',
        slug: 'trivia',
        kind: 'screen',
        screen: 'TriviaQuiz',
        image: triviaArt,
        tint: '#DEE4FB',
        tintDark: '#252C4E',
      },
      {
        icon: 'camera',
        slug: 'splitSnap',
        kind: 'screen',
        screen: 'SplitSnap',
        image: splitSnapArt,
        tint: '#EFE3F8',
        tintDark: '#35254E',
      },
      {
        icon: 'scratch',
        slug: 'scratchOff',
        kind: 'screen',
        screen: 'ScratchOff',
        image: scratchOffArt,
        tint: '#F7E8C9',
        tintDark: '#3D3220',
      },
    ],
  },
  {
    id: 'dates',
    tiles: [
      {
        icon: 'envelope',
        slug: 'timeCapsules',
        kind: 'screen',
        screen: 'TimeCapsule',
        image: timeCapsulesArt,
        tint: '#FADCE4',
        tintDark: '#462636',
      },
      {
        icon: 'spark',
        slug: 'specialMoment',
        kind: 'screen',
        screen: 'SpecialMoment',
        image: specialMomentArt,
        tint: '#FBEED3',
        tintDark: '#4A3A18',
      },
    ],
  },
  {
    id: 'trip',
    tiles: [
      {
        icon: 'plane',
        slug: 'flight',
        kind: 'feature',
        feature: 'flight',
        image: flightArt,
        tint: '#DCEFFB',
        tintDark: '#1E3448',
        spotlight: true,
      },
      {
        icon: 'film',
        slug: 'watchParty',
        kind: 'screen',
        screen: 'WatchParty',
        image: watchPartyArt,
        tint: '#FBDDE3',
        tintDark: '#47242F',
      },
    ],
  },
  {
    id: 'live',
    tiles: [
      {
        icon: 'walkie',
        slug: 'walkie',
        kind: 'screen',
        screen: 'WalkieTalkie',
        image: walkieArt,
        tint: '#E1E4FB',
        tintDark: '#2A2C4E',
        spotlight: true,
      },
      {
        icon: 'pencil',
        slug: 'coDraw',
        kind: 'screen',
        screen: 'CoDraw',
        image: coDrawArt,
        tint: '#FAF3E3',
        tintDark: '#3C3626',
      },
      {
        icon: 'pulse',
        slug: 'haptics',
        kind: 'feature',
        feature: 'haptics',
        image: hapticsArt,
        tint: '#FBE3E8',
        tintDark: '#452732',
      },
      {
        icon: 'calendar',
        slug: 'onThisDay',
        kind: 'feature',
        feature: 'throwback',
        image: onThisDayArt,
        tint: '#FDEBD8',
        tintDark: '#4A3220',
        spotlight: true,
      },
      {
        icon: 'pin',
        slug: 'memoryMap',
        kind: 'screen',
        screen: 'MemoryMap',
        image: memoryMapArt,
        tint: '#DFF2E2',
        tintDark: '#224434',
      },
      {
        icon: 'burst',
        slug: 'wrapped',
        kind: 'screen',
        screen: 'WrappedRecap',
        image: wrappedArt,
        tint: '#FDEBD2',
        tintDark: '#4A3620',
        spotlight: true,
      },
      {
        icon: 'gift',
        slug: 'wishlists',
        kind: 'screen',
        screen: 'Wishlist',
        image: wishlistsArt,
        tint: '#FAE0E4',
        tintDark: '#46262E',
      },
    ],
  },
];

export function PlayScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const { width } = useWindowDimensions();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const gap = theme.spacing.sm;
  const contentWidth =
    Math.min(width, responsive.contentMaxWidth) -
    responsive.horizontalPadding * 2;
  const tileWidth = (contentWidth - gap) / 2;
  const cardHeight = responsive.isLandscape ? 124 : 168;
  const spotlightHeight = responsive.isLandscape ? 96 : 108;
  const dark = theme.mode === 'dark';
  const ink = dark ? '#FAF7F2' : '#2C2420';
  const inkSoft = dark ? 'rgba(250,247,242,0.68)' : 'rgba(44,36,32,0.62)';
  const cardBorder = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.7)';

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

  const renderBadge = () => (
    <View
      style={{
        position: 'absolute',
        top: theme.spacing.sm,
        right: theme.spacing.sm,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 2,
        backgroundColor: dark
          ? 'rgba(255,255,255,0.18)'
          : 'rgba(255,255,255,0.78)',
      }}
    >
      <AppText
        variant="caption"
        color={dark ? '#F5E7CE' : '#8A5A2B'}
        numberOfLines={1}
      >
        {t('play.badgePopular')}
      </AppText>
    </View>
  );

  const renderArt = (tile: Tile, spotlight: boolean) => {
    if (tile.image) {
      return (
        <Image
          source={tile.image}
          resizeMode="contain"
          style={
            spotlight
              ? { width: 108, height: '82%' }
              : { width: '88%', height: '58%' }
          }
          accessibilityIgnoresInvertColors
        />
      );
    }
    return <PlayTileIcon name={tile.icon} size={spotlight ? 48 : 54} />;
  };

  const renderTile = (tile: Tile) => {
    const backgroundColor = dark ? tile.tintDark : tile.tint;
    const label = t(`play.tiles.${tile.slug}.title`);
    const caption = t(`play.tiles.${tile.slug}.caption`);

    if (tile.spotlight) {
      return (
        <Pressable
          key={tile.slug}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => open(tile)}
          style={{
            width: contentWidth,
            height: spotlightHeight,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: theme.spacing.md,
            gap: theme.spacing.md,
            borderRadius: theme.radius.xl,
            borderWidth: 1,
            borderColor: cardBorder,
            backgroundColor,
          }}
        >
          {renderArt(tile, true)}
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" color={ink} numberOfLines={1}>
              {label}
            </AppText>
            <AppText
              variant="caption"
              color={inkSoft}
              numberOfLines={2}
              style={{ textAlign: 'left' }}
            >
              {caption}
            </AppText>
          </View>
          {tile.badge ? renderBadge() : null}
        </Pressable>
      );
    }

    return (
      <Pressable
        key={tile.slug}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => open(tile)}
        style={{
          width: tileWidth,
          height: cardHeight,
          alignItems: 'center',
          paddingHorizontal: theme.spacing.sm,
          paddingTop: theme.spacing.sm,
          paddingBottom: theme.spacing.sm,
          borderRadius: theme.radius.xl,
          borderWidth: 1,
          borderColor: cardBorder,
          backgroundColor,
        }}
      >
        {renderArt(tile, false)}
        <AppText
          variant="label"
          color={ink}
          numberOfLines={1}
          style={{ marginTop: theme.spacing.xs, textAlign: 'center' }}
        >
          {label}
        </AppText>
        <AppText
          variant="caption"
          color={inkSoft}
          numberOfLines={2}
          style={{ textAlign: 'center' }}
        >
          {caption}
        </AppText>
        {tile.badge ? renderBadge() : null}
      </Pressable>
    );
  };

  return (
    <Screen
      edges={['top', 'left', 'right']}
      backdrop={<QaBackdrop />}
      tabBarInset
    >
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('play.kicker')}
        </AppText>
        <AppText variant="headline">{t('tabs.play')}</AppText>
      </View>
      {GROUPS.map((group, groupIndex) => (
        <View
          key={group.id}
          style={{
            marginTop: groupIndex === 0 ? theme.spacing.md : theme.spacing.lg,
            gap: theme.spacing.sm,
          }}
        >
          <AppText variant="label" color={theme.colors.text}>
            {t(`play.groups.${group.id}`)}
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {group.tiles.map(renderTile)}
          </View>
        </View>
      ))}
    </Screen>
  );
}
