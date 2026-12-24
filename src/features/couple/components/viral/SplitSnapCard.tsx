import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  formatNumber,
  formatPaddedNumber,
} from '../../../../localization/formatting';
import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

/** Split-snap: start the window, both capture their side, mark each other. */
export function SplitSnapCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const snap = useCoupleStore(state => state.splitSnap);
  const startSplitSnap = useCoupleStore(state => state.startSplitSnap);
  const tickSplitSnap = useCoupleStore(state => state.tickSplitSnap);
  const captureSplitSide = useCoupleStore(state => state.captureSplitSide);
  const setPartnerSnapped = useCoupleStore(state => state.setPartnerSnapped);
  const minutes = Math.floor(snap.secondsLeft / 60);
  const seconds = formatPaddedNumber(snap.secondsLeft % 60);

  useEffect(() => {
    if (!snap.windowActive) {
      return undefined;
    }
    const timer = setInterval(() => tickSplitSnap(), 1000);
    return () => clearInterval(timer);
  }, [snap.windowActive, tickSplitSnap]);

  return (
    <LabCard title={t('splitSnap.title')}>
      <AppText>
        {snap.windowActive
          ? t('splitSnap.windowLine', {
              time: `${formatNumber(minutes)}:${seconds}`,
            })
          : t('splitSnap.windowClosed')}
      </AppText>
      <AppButton label={t('splitSnap.startButton')} onPress={startSplitSnap} />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('splitSnap.frontA11y')}
          onPress={() => captureSplitSide('front')}
          style={{
            flex: 1,
            minHeight: 96,
            borderRadius: theme.radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.primary,
          }}
        >
          <AppText color={theme.colors.onPrimary}>{snap.frontLabel}</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('splitSnap.rearA11y')}
          onPress={() => captureSplitSide('back')}
          style={{
            flex: 1,
            minHeight: 96,
            borderRadius: theme.radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.lavender,
          }}
        >
          <AppText color={theme.colors.onPrimary}>{snap.backLabel}</AppText>
        </Pressable>
      </View>
      <AppButton
        label={
          snap.partnerSnapped
            ? t('splitSnap.partnerSnapped')
            : t('splitSnap.markPartnerSnapped')
        }
        variant="outline"
        onPress={() => setPartnerSnapped(!snap.partnerSnapped)}
      />
    </LabCard>
  );
}
