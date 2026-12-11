import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type {
  CoupleStackParamList,
  FeatureId,
} from '../../../app/navigation/CoupleNavigator';
import { AppText, Screen } from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { PlayTileIcon, type PlayIconName } from '../components/PlayTileIcon';
import { QaBackdrop } from '../components/QaBackdrop';

type Segment = 'fun' | 'dates' | 'trip' | 'sync' | 'gifts';

type HubScreen = Exclude<
  keyof CoupleStackParamList,
  | 'Feature'
  | 'OnboardingInvite'
  | 'MainTabs'
  | 'RecordComposer'
  | 'RecordPlayer'
>;

type TileSlug =
  | 'decide'
  | 'badges'
  | 'walkie'
  | 'suitcase'
  | 'splitSnap'
  | 'telepathy'
  | 'radar'
  | 'dateJar'
  | 'trivia'
  | 'timeCapsules'
  | 'specialMoment'
  | 'companion'
  | 'flight'
  | 'freeTime'
  | 'watchParty'
  | 'qa'
  | 'coDraw'
  | 'ambient'
  | 'haptics'
  | 'onThisDay'
  | 'moodWeather'
  | 'memoryMap'
  | 'wrapped'
  | 'keepsakeBook'
  | 'wishlists';

type Tile = {
  slug: TileSlug;
  icon: PlayIconName;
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

const SEGMENTS: {
  id: Segment;
  wash: string;
  washDark: string;
}[] = [
  {
    id: 'fun',
    wash: '#FFF1F0',
    washDark: '#3A2428',
  },
  {
    id: 'dates',
    wash: '#F6F1FF',
    washDark: '#2A2440',
  },
  {
    id: 'trip',
    wash: '#FFF6DE',
    washDark: '#3A3020',
  },
  {
    id: 'sync',
    wash: '#F3F7FF',
    washDark: '#1E2A3A',
  },
  {
    id: 'gifts',
    wash: '#FFF4EA',
    washDark: '#3A2A24',
  },
];

const TILES: Record<Segment, Tile[]> = {
  fun: [
    {
      icon: 'wheel',
      slug: 'decide',
      kind: 'screen',
      screen: 'DecisionRoulette',
    },
    {
      icon: 'badge',
      slug: 'badges',
      kind: 'feature',
      feature: 'badges',
    },
    {
      icon: 'walkie',
      slug: 'walkie',
      kind: 'feature',
      feature: 'walkie',
    },
    {
      icon: 'suitcase',
      slug: 'suitcase',
      kind: 'feature',
      feature: 'suitcase',
    },
    {
      icon: 'camera',
      slug: 'splitSnap',
      kind: 'feature',
      feature: 'split-snap',
    },
    {
      icon: 'telepathy',
      slug: 'telepathy',
      kind: 'feature',
      feature: 'telepathy',
    },
    {
      icon: 'radar',
      slug: 'radar',
      kind: 'feature',
      feature: 'radar',
    },
  ],
  dates: [
    {
      icon: 'jar',
      slug: 'dateJar',
      kind: 'screen',
      screen: 'DateJar',
    },
    {
      icon: 'trivia',
      slug: 'trivia',
      kind: 'screen',
      screen: 'TriviaQuiz',
    },
    {
      icon: 'envelope',
      slug: 'timeCapsules',
      kind: 'screen',
      screen: 'TimeCapsule',
    },
    {
      icon: 'spark',
      slug: 'specialMoment',
      kind: 'screen',
      screen: 'SpecialMoment',
    },
    {
      icon: 'cat',
      slug: 'companion',
      kind: 'feature',
      feature: 'pet',
    },
  ],
  trip: [
    {
      icon: 'plane',
      slug: 'flight',
      kind: 'feature',
      feature: 'flight',
    },
    {
      icon: 'clock',
      slug: 'freeTime',
      kind: 'feature',
      feature: 'timezone',
    },
    {
      icon: 'film',
      slug: 'watchParty',
      kind: 'screen',
      screen: 'WatchParty',
    },
  ],
  sync: [
    {
      icon: 'chat',
      slug: 'qa',
      kind: 'screen',
      screen: 'Questions',
    },
    {
      icon: 'pencil',
      slug: 'coDraw',
      kind: 'screen',
      screen: 'CoDraw',
    },
    {
      icon: 'battery',
      slug: 'ambient',
      kind: 'screen',
      screen: 'AmbientSync',
    },
    {
      icon: 'pulse',
      slug: 'haptics',
      kind: 'feature',
      feature: 'haptics',
    },
    {
      icon: 'calendar',
      slug: 'onThisDay',
      kind: 'feature',
      feature: 'throwback',
    },
    {
      icon: 'weather',
      slug: 'moodWeather',
      kind: 'feature',
      feature: 'weather',
    },
  ],
  gifts: [
    {
      icon: 'pin',
      slug: 'memoryMap',
      kind: 'screen',
      screen: 'MemoryMap',
    },
    {
      icon: 'burst',
      slug: 'wrapped',
      kind: 'screen',
      screen: 'WrappedRecap',
    },
    {
      icon: 'book',
      slug: 'keepsakeBook',
      kind: 'screen',
      screen: 'KeepsakeBook',
    },
    {
      icon: 'gift',
      slug: 'wishlists',
      kind: 'screen',
      screen: 'Wishlist',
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
  const [segment, setSegment] = useState<Segment>('fun');
  const gap = theme.spacing.sm;
  const contentWidth =
    Math.min(width, responsive.contentMaxWidth) -
    responsive.horizontalPadding * 2;
  const tileWidth = (contentWidth - gap) / 2;
  const tiles = TILES[segment];
  const look = SEGMENTS.find(option => option.id === segment) ?? SEGMENTS[0];
  const tileWash =
    look === undefined
      ? theme.colors.surface
      : theme.mode === 'dark'
      ? look.washDark
      : look.wash;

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

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('play.kicker')}
        </AppText>
        <AppText variant="headline">{t('tabs.play')}</AppText>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {SEGMENTS.map(option => {
          const selected = option.id === segment;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setSegment(option.id)}
              style={{
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: selected
                  ? theme.colors.primary
                  : 'rgba(255,255,255,0.7)',
                backgroundColor: selected
                  ? theme.colors.primary
                  : 'rgba(255,255,255,0.55)',
              }}
            >
              <AppText
                variant="label"
                color={selected ? theme.colors.onPrimary : theme.colors.text}
              >
                {t(`play.segments.${option.id}`)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {tiles.map(tile => (
          <Pressable
            key={tile.slug}
            accessibilityRole="button"
            onPress={() => open(tile)}
            style={{
              width: tileWidth,
              gap: theme.spacing.sm,
              padding: theme.spacing.md,
              borderRadius: theme.radius.xl,
              backgroundColor: tileWash,
              ...theme.shadows.sm,
            }}
          >
            <PlayTileIcon name={tile.icon} />
            <View style={{ gap: 2 }}>
              <AppText variant="label">
                {t(`play.tiles.${tile.slug}.title`)}
              </AppText>
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {t(`play.tiles.${tile.slug}.caption`)}
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
