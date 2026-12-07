import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { DashboardStack } from '../model/types';
import { fontPreset, frameChrome } from '../model/widgetStyle';
import { useCoupleStore } from '../store/useCoupleStore';

const LOCK: DashboardStack['lockScreenWidget'][] = [
  'Countdown',
  'Mood',
  'Doodle',
];
const PRIMARY: DashboardStack['homePrimaryWidget'][] = [
  'Doodle',
  'Photo Frame',
  'Countdown',
];
const SECONDARY: DashboardStack['homeSecondaryWidget'][] = [
  'Pet & Streak',
  'Now Playing',
  'Flight Tracker',
];

export function MultiWidgetStackScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const stack = useCoupleStore(state => state.dashboardStack);
  const widgetTheme = useCoupleStore(state => state.widgetTheme);
  const meetupTitle = useCoupleStore(state => state.meetupTitle);
  const pet = useCoupleStore(state => state.companionPet);
  const track = useCoupleStore(state => state.nowPlaying);
  const flight = useCoupleStore(state => state.flightTracker);
  const setLockWidget = useCoupleStore(state => state.setLockWidget);
  const setHomePrimaryWidget = useCoupleStore(
    state => state.setHomePrimaryWidget,
  );
  const setHomeSecondaryWidget = useCoupleStore(
    state => state.setHomeSecondaryWidget,
  );
  const font = fontPreset(widgetTheme.fontStyle);
  const copy: Record<string, string> = {
    Countdown: meetupTitle,
    Mood: 'Miss u',
    Doodle: 'Shared doodle',
    'Photo Frame': 'Latest snap',
    'Pet & Streak': `${pet.name} · ${pet.streakDays}d`,
    'Now Playing': track.trackTitle,
    'Flight Tracker': `${flight.originCode} → ${flight.destinationCode}`,
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Widget stack</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <SlotPicker
        title="Lock Screen"
        options={LOCK}
        selected={stack.lockScreenWidget}
        onSelect={setLockWidget}
      />
      <SlotPicker
        title="Home Widget A"
        options={PRIMARY}
        selected={stack.homePrimaryWidget}
        onSelect={setHomePrimaryWidget}
      />
      <SlotPicker
        title="Home Widget B"
        options={SECONDARY}
        selected={stack.homeSecondaryWidget}
        onSelect={setHomeSecondaryWidget}
      />
      <View
        style={{
          gap: theme.spacing.md,
          padding: theme.spacing.lg,
          borderRadius: theme.radius.xl,
          backgroundColor: theme.colors.text,
        }}
      >
        <AppText variant="label" color={theme.colors.background}>
          Lock screen
        </AppText>
        <MiniTile
          label={stack.lockScreenWidget}
          detail={copy[stack.lockScreenWidget] ?? ''}
          font={font}
        />
        <AppText variant="label" color={theme.colors.background}>
          Home screen
        </AppText>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <MiniTile
            label={stack.homePrimaryWidget}
            detail={copy[stack.homePrimaryWidget] ?? ''}
            font={font}
            framed
          />
          <MiniTile
            label={stack.homeSecondaryWidget}
            detail={copy[stack.homeSecondaryWidget] ?? ''}
            font={font}
          />
        </View>
      </View>
    </Screen>
  );
}

function SlotPicker<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText variant="label">{title}</AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {options.map(option => (
          <AppButton
            key={option}
            label={option}
            variant={selected === option ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => onSelect(option)}
          />
        ))}
      </View>
    </View>
  );
}

function MiniTile({
  label,
  detail,
  font,
  framed = false,
}: {
  label: string;
  detail: string;
  font: ReturnType<typeof fontPreset>;
  framed?: boolean;
}) {
  const theme = useTheme();
  const widgetTheme = useCoupleStore(state => state.widgetTheme);

  return (
    <View
      style={[
        {
          flex: 1,
          minHeight: 96,
          padding: theme.spacing.md,
          backgroundColor: theme.colors.surface,
          justifyContent: 'space-between',
        },
        framed
          ? frameChrome(widgetTheme.activeFrame, theme.colors.border)
          : { borderRadius: theme.radius.lg },
      ]}
    >
      <AppText variant="caption" style={font}>
        {label}
      </AppText>
      <AppText variant="label" style={font}>
        {detail}
      </AppText>
    </View>
  );
}
