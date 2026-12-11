import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../localization/formatting';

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
  const { t } = useTranslation();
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
    Mood: t('widgetStack.copyMood'),
    Doodle: t('widgetStack.copyDoodle'),
    'Photo Frame': t('widgetStack.copyPhotoFrame'),
    'Pet & Streak': t('widgetStack.petStreakDetail', {
      name: pet.name,
      days: formatNumber(pet.streakDays),
    }),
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
        <AppText variant="headline">{t('widgetStack.headline')}</AppText>
        <AppButton
          label={t('common.close')}
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <SlotPicker
        title={t('widgetStack.lockScreenSlot')}
        options={LOCK}
        selected={stack.lockScreenWidget}
        onSelect={setLockWidget}
      />
      <SlotPicker
        title={t('widgetStack.homeWidgetA')}
        options={PRIMARY}
        selected={stack.homePrimaryWidget}
        onSelect={setHomePrimaryWidget}
      />
      <SlotPicker
        title={t('widgetStack.homeWidgetB')}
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
          {t('widgetStack.lockScreenLabel')}
        </AppText>
        <MiniTile
          label={stack.lockScreenWidget}
          detail={copy[stack.lockScreenWidget] ?? ''}
          font={font}
        />
        <AppText variant="label" color={theme.colors.background}>
          {t('widgetStack.homeScreenLabel')}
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
  const { t } = useTranslation();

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
            label={t(`widgetStack.options.${option}`, {
              defaultValue: option,
            })}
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
  const { t } = useTranslation();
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
        {t(`widgetStack.options.${label}`, { defaultValue: label })}
      </AppText>
      <AppText variant="label" style={font}>
        {detail}
      </AppText>
    </View>
  );
}
