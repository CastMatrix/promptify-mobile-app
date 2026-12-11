import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppSwitch,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { formatMemoryDate } from '../model/time';
import { useCoupleStore } from '../store/useCoupleStore';
import { formatNumber } from '../../../localization/formatting';

export function AmbientSyncScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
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
      ? t('ambient.sleepSleeping')
      : sleep.status === 'good_morning'
      ? t('ambient.sleepAwakeUp')
      : t('ambient.sleepAwake');

  const syncWash = theme.mode === 'dark' ? '#1E2A3A' : '#F3F7FF';
  const sleepWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';

  return (
    <PlayFrame
      kicker={t('play.segments.sync')}
      title={t('play.tiles.ambient.title')}
    >
      <SoftCard style={{ backgroundColor: syncWash }}>
        <AppText variant="title">
          {t('ambient.batteryStepsTitle', { partner })}
        </AppText>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          <AppText variant="display">
            {t('ambient.batteryPercent', { level: telemetry.batteryLevel })}
          </AppText>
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
                {t('ambient.lowBattery', { level: telemetry.batteryLevel })}
              </AppText>
            </View>
          ) : null}
          {telemetry.isCharging ? (
            <AppText accessibilityLabel={t('ambient.chargingA11y')}>
              {t('ambient.chargingChip')}
            </AppText>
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
          {t('ambient.stepsLine', {
            current: formatNumber(telemetry.stepsToday),
            goal: formatNumber(telemetry.stepGoal),
          })}
        </AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {telemetry.syncEnabled
            ? t('ambient.lastSynced')
            : t('ambient.sharingPaused')}
        </AppText>
        <AppSwitch
          label={t('ambient.shareSwitch')}
          value={telemetry.syncEnabled}
          onValueChange={setTelemetrySharing}
        />
        <AppButton
          label={
            telemetry.isCharging
              ? t('ambient.simulateUnplugged')
              : t('ambient.simulateCharging')
          }
          variant="outline"
          onPress={() => setPartnerCharging(!telemetry.isCharging)}
        />
      </SoftCard>
      <SoftCard style={{ backgroundColor: sleepWash }}>
        <AppText variant="title">{t('ambient.sleepTitle')}</AppText>
        <AppText variant="headline">{sleepLabel}</AppText>
        <AppButton
          label={t('ambient.goingToSleep')}
          onPress={() => setSleepStatus('sleeping')}
        />
        <AppButton
          label={t('ambient.goodMorning')}
          variant="secondary"
          onPress={() => setSleepStatus('good_morning')}
        />
        <AppSwitch
          label={t('ambient.autoDetectSwitch')}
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
              ? t('ambient.autoDetectOn')
              : t('ambient.autoDetectOff')}
          </AppText>
        </View>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('ambient.lastSleepWake', {
            sleep: formatMemoryDate(sleep.lastSleepAt),
            wake: formatMemoryDate(sleep.lastWakeAt),
          })}
        </AppText>
      </SoftCard>
    </PlayFrame>
  );
}
