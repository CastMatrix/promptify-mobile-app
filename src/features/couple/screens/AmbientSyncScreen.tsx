import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import {
  AppButton,
  AppSwitch,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { SoftCard } from '../components/SoftCard';
import { formatMemoryDate } from '../model/time';
import { useCoupleStore } from '../store/useCoupleStore';

function formatSteps(value: number): string {
  return value.toLocaleString();
}

export function AmbientSyncScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const partner = useCoupleStore(state => state.partner);
  const telemetry = useCoupleStore(state => state.partnerTelemetry);
  const sleep = useCoupleStore(state => state.sleepState);
  const setTelemetrySharing = useCoupleStore(
    state => state.setTelemetrySharing,
  );
  const setPartnerCharging = useCoupleStore(state => state.setPartnerCharging);
  const setSleepStatus = useCoupleStore(state => state.setSleepStatus);
  const setAutoDetectSleep = useCoupleStore(state => state.setAutoDetectSleep);
  const lowBattery = telemetry.batteryLevel <= 15;
  const stepProgress = Math.min(
    1,
    telemetry.stepGoal === 0 ? 0 : telemetry.stepsToday / telemetry.stepGoal,
  );
  const sleepLabel =
    sleep.status === 'sleeping'
      ? 'Sleeping 🌙'
      : sleep.status === 'good_morning'
      ? 'Awake & Up ☀️'
      : 'Awake';

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Ambient sync</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <SoftCard>
        <AppText variant="title">{`${partner}'s battery and steps`}</AppText>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          <AppText variant="display">{`${telemetry.batteryLevel}%`}</AppText>
          {lowBattery ? (
            <View
              style={{
                backgroundColor: theme.colors.primary,
                borderRadius: theme.radius.pill,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
              }}
            >
              <AppText variant="label" color={theme.colors.onPrimary}>
                {`${telemetry.batteryLevel}% Low Battery`}
              </AppText>
            </View>
          ) : null}
          {telemetry.isCharging ? (
            <AppText accessibilityLabel="Charging">⚡ Charging</AppText>
          ) : null}
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 0,
            max: telemetry.stepGoal,
            now: telemetry.stepsToday,
          }}
          style={{
            height: 12,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.border,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${Math.round(stepProgress * 100)}%`,
              height: '100%',
              backgroundColor: theme.colors.secondary,
            }}
          />
        </View>
        <AppText>
          {`${formatSteps(telemetry.stepsToday)} / ${formatSteps(
            telemetry.stepGoal,
          )} steps`}
        </AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {telemetry.syncEnabled
            ? 'Last synced just now'
            : 'Sharing is paused on this phone'}
        </AppText>
        <AppSwitch
          label="Share my battery and steps"
          value={telemetry.syncEnabled}
          onValueChange={setTelemetrySharing}
        />
        <AppButton
          label={
            telemetry.isCharging ? 'Simulate unplugged' : 'Simulate charging'
          }
          variant="outline"
          onPress={() => setPartnerCharging(!telemetry.isCharging)}
        />
      </SoftCard>
      <SoftCard>
        <AppText variant="title">Sleep and wake</AppText>
        <AppText variant="headline">{sleepLabel}</AppText>
        <AppButton
          label="Going to Sleep"
          onPress={() => setSleepStatus('sleeping')}
        />
        <AppButton
          label="Good Morning"
          variant="secondary"
          onPress={() => setSleepStatus('good_morning')}
        />
        <AppSwitch
          label="Auto-detect from phone activity"
          value={sleep.autoDetectEnabled}
          onValueChange={setAutoDetectSleep}
        />
        <View
          style={{
            backgroundColor: theme.colors.surfaceElevated,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.md,
          }}
        >
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {sleep.autoDetectEnabled
              ? 'This preview will later read quiet hours from the phone. It does not read activity yet.'
              : 'Bedtime and wake-up change only when you tap the buttons above.'}
          </AppText>
        </View>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {`Last sleep ${formatMemoryDate(
            sleep.lastSleepAt,
          )} · Last wake ${formatMemoryDate(sleep.lastWakeAt)}`}
        </AppText>
      </SoftCard>
    </Screen>
  );
}
