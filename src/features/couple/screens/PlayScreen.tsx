import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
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

type Tile = {
  title: string;
  caption: string;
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
  label: string;
  wash: string;
  washDark: string;
}[] = [
  {
    id: 'fun',
    label: 'Fun',
    wash: '#FFF1F0',
    washDark: '#3A2428',
  },
  {
    id: 'dates',
    label: 'Dates',
    wash: '#F6F1FF',
    washDark: '#2A2440',
  },
  {
    id: 'trip',
    label: 'Trip',
    wash: '#FFF6DE',
    washDark: '#3A3020',
  },
  {
    id: 'sync',
    label: 'Sync',
    wash: '#F3F7FF',
    washDark: '#1E2A3A',
  },
  {
    id: 'gifts',
    label: 'Gifts',
    wash: '#FFF4EA',
    washDark: '#3A2A24',
  },
];

const TILES: Record<Segment, Tile[]> = {
  fun: [
    {
      icon: 'wheel',
      title: 'Decide',
      caption: 'Names on the wheel',
      kind: 'screen',
      screen: 'DecisionRoulette',
    },
    {
      icon: 'badge',
      title: 'Badges & dinner',
      caption: 'Red-handed and the candle',
      kind: 'feature',
      feature: 'badges',
    },
    {
      icon: 'walkie',
      title: 'Walkie-talkie',
      caption: 'Hold to speak',
      kind: 'feature',
      feature: 'walkie',
    },
    {
      icon: 'suitcase',
      title: 'Suitcase & care',
      caption: 'Bring the pet back',
      kind: 'feature',
      feature: 'suitcase',
    },
    {
      icon: 'camera',
      title: 'Split-snap',
      caption: 'Two-minute window and foil',
      kind: 'feature',
      feature: 'split-snap',
    },
    {
      icon: 'telepathy',
      title: 'Telepathy',
      caption: 'Ten-second match',
      kind: 'feature',
      feature: 'telepathy',
    },
    {
      icon: 'radar',
      title: 'Radar',
      caption: 'Distance and half-heart',
      kind: 'feature',
      feature: 'radar',
    },
  ],
  dates: [
    {
      icon: 'jar',
      title: 'Date jar',
      caption: 'Movies, food, and trips',
      kind: 'screen',
      screen: 'DateJar',
    },
    {
      icon: 'trivia',
      title: 'Trivia',
      caption: 'Weekly couple quiz',
      kind: 'screen',
      screen: 'TriviaQuiz',
    },
    {
      icon: 'envelope',
      title: 'Time capsules',
      caption: 'Letters for later',
      kind: 'screen',
      screen: 'TimeCapsule',
    },
    {
      icon: 'spark',
      title: 'Special moment',
      caption: 'Save a day you shared',
      kind: 'screen',
      screen: 'SpecialMoment',
    },
    {
      icon: 'cat',
      title: 'Companion',
      caption: 'Check in with the pet',
      kind: 'feature',
      feature: 'pet',
    },
  ],
  trip: [
    {
      icon: 'plane',
      title: 'Flight',
      caption: 'Track a flight code',
      kind: 'feature',
      feature: 'flight',
    },
    {
      icon: 'clock',
      title: 'Free time',
      caption: 'Overlap across time zones',
      kind: 'feature',
      feature: 'timezone',
    },
    {
      icon: 'film',
      title: 'Watch party',
      caption: 'Count down to play',
      kind: 'screen',
      screen: 'WatchParty',
    },
  ],
  sync: [
    {
      icon: 'chat',
      title: 'Q&A',
      caption: "Today's question for two",
      kind: 'screen',
      screen: 'Questions',
    },
    {
      icon: 'pencil',
      title: 'Co-draw',
      caption: 'Draw on one canvas',
      kind: 'screen',
      screen: 'CoDraw',
    },
    {
      icon: 'battery',
      title: 'Ambient',
      caption: 'Battery, steps, sleep',
      kind: 'screen',
      screen: 'AmbientSync',
    },
    {
      icon: 'pulse',
      title: 'Haptics',
      caption: 'Send a pulse',
      kind: 'feature',
      feature: 'haptics',
    },
    {
      icon: 'calendar',
      title: 'On this day',
      caption: 'Pin a throwback',
      kind: 'feature',
      feature: 'throwback',
    },
    {
      icon: 'weather',
      title: 'Mood weather',
      caption: 'Wallpaper for the widget',
      kind: 'feature',
      feature: 'weather',
    },
  ],
  gifts: [
    {
      icon: 'pin',
      title: 'Memory map',
      caption: 'Pins from your trips',
      kind: 'screen',
      screen: 'MemoryMap',
    },
    {
      icon: 'burst',
      title: 'Wrapped',
      caption: 'Year and month recap',
      kind: 'screen',
      screen: 'WrappedRecap',
    },
    {
      icon: 'book',
      title: 'Keepsake book',
      caption: 'Reserve a printed book',
      kind: 'screen',
      screen: 'KeepsakeBook',
    },
    {
      icon: 'gift',
      title: 'Wishlists',
      caption: 'Hints and spoiler shield',
      kind: 'screen',
      screen: 'Wishlist',
    },
  ],
};

export function PlayScreen() {
  const theme = useTheme();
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
          Things to do together
        </AppText>
        <AppText variant="headline">Play</AppText>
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
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {tiles.map(tile => (
          <Pressable
            key={tile.title}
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
              <AppText variant="label">{tile.title}</AppText>
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {tile.caption}
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
