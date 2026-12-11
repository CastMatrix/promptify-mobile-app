import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../../localization/formatting';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

export function WalkieTalkieCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const walkie = useCoupleStore(state => state.walkieTalkie);
  const setTransmitting = useCoupleStore(state => state.setTransmitting);
  const setIncomingWalkie = useCoupleStore(state => state.setIncomingWalkie);
  const setSilentWalkie = useCoupleStore(state => state.setSilentWalkie);
  const startedAt = useRef<number | null>(null);
  const [bars, setBars] = useState([8, 14, 10, 18, 12]);

  useEffect(() => {
    if (!walkie.isTransmitting && !walkie.incomingActive) {
      return undefined;
    }
    const timer = setInterval(() => {
      setBars(
        [8, 12, 16, 20, 14].map(size => size + Math.round(Math.random() * 10)),
      );
    }, 140);
    return () => clearInterval(timer);
  }, [walkie.incomingActive, walkie.isTransmitting]);

  return (
    <LabCard title={t('play.tiles.walkie.title')}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('walkie.holdToSpeakA11y')}
        onPressIn={() => {
          startedAt.current = Date.now();
          setTransmitting(true);
        }}
        onPressOut={() => {
          const started = startedAt.current ?? Date.now();
          const clipSec = Math.min(
            15,
            Math.max(1, Math.round((Date.now() - started) / 1000)),
          );
          setTransmitting(false, clipSec);
          startedAt.current = null;
        }}
        style={{
          minHeight: 72,
          borderRadius: theme.radius.xl,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: walkie.isTransmitting
            ? theme.colors.primary
            : theme.colors.surfaceElevated,
        }}
      >
        <AppText
          variant="label"
          color={
            walkie.isTransmitting ? theme.colors.onPrimary : theme.colors.text
          }
        >
          {walkie.isTransmitting
            ? t('walkie.transmitting')
            : t('walkie.holdToSpeak')}
        </AppText>
      </Pressable>
      <View
        style={{
          height: 36,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: theme.spacing.xs,
        }}
      >
        {bars.map((height, index) => (
          <View
            key={`bar-${index}`}
            style={{
              width: 8,
              height,
              borderRadius: theme.radius.pill,
              backgroundColor: walkie.incomingActive
                ? theme.colors.lavender
                : theme.colors.primary,
              opacity:
                walkie.isTransmitting || walkie.incomingActive ? 1 : 0.35,
            }}
          />
        ))}
      </View>
      <AppText color={theme.colors.textSecondary}>
        {t('walkie.lastClip', {
          seconds: formatNumber(walkie.lastClipDurationSec),
        })}
      </AppText>
      {walkie.silentModeBanner ? (
        <AppText variant="label">{t('walkie.silentBanner')}</AppText>
      ) : null}
      {walkie.incomingActive ? (
        <AppText variant="label" color={theme.colors.lavender}>
          {t('walkie.incomingWave')}
        </AppText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label={
            walkie.incomingActive
              ? t('walkie.stopIncoming')
              : t('walkie.previewIncoming')
          }
          variant="outline"
          fullWidth={false}
          onPress={() => setIncomingWalkie(!walkie.incomingActive)}
        />
        <AppButton
          label={
            walkie.silentModeBanner
              ? t('walkie.ringerOn')
              : t('walkie.silentBannerButton')
          }
          variant="secondary"
          fullWidth={false}
          onPress={() => setSilentWalkie(!walkie.silentModeBanner)}
        />
      </View>
    </LabCard>
  );
}
