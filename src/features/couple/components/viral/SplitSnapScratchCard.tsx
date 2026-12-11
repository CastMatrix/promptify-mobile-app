import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  formatNumber,
  formatPaddedNumber,
} from '../../../../localization/formatting';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { FOIL_COLOR } from '../../model/viralCopy';
import type { ScratchOff } from '../../model/types';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

const FOILS: ScratchOff['foilTheme'][] = ['gold', 'silver', 'rose'];

export function SplitSnapScratchCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const snap = useCoupleStore(state => state.splitSnap);
  const scratch = useCoupleStore(state => state.scratchOff);
  const startSplitSnap = useCoupleStore(state => state.startSplitSnap);
  const tickSplitSnap = useCoupleStore(state => state.tickSplitSnap);
  const captureSplitSide = useCoupleStore(state => state.captureSplitSide);
  const setPartnerSnapped = useCoupleStore(state => state.setPartnerSnapped);
  const scratchMore = useCoupleStore(state => state.scratchMore);
  const setFoilTheme = useCoupleStore(state => state.setFoilTheme);
  const resetScratch = useCoupleStore(state => state.resetScratch);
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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {FOILS.map(themeName => (
          <AppButton
            key={themeName}
            label={t(`splitSnap.foils.${themeName}`, {
              defaultValue: themeName,
            })}
            variant={scratch.foilTheme === themeName ? 'secondary' : 'outline'}
            fullWidth={false}
            onPress={() => setFoilTheme(themeName)}
          />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('splitSnap.scratchA11y')}
        onPress={scratchMore}
        style={{
          minHeight: 120,
          borderRadius: theme.radius.xl,
          overflow: 'hidden',
          justifyContent: 'flex-end',
          padding: theme.spacing.md,
          backgroundColor: theme.colors.surfaceElevated,
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: FOIL_COLOR[scratch.foilTheme],
            opacity: scratch.isScratched ? 0 : 1 - scratch.scratchPercent / 140,
          }}
        />
        <AppText variant="title">
          {scratch.isScratched
            ? scratch.secretCaption
            : t('splitSnap.keepScratching')}
        </AppText>
        <AppText variant="label">{`${formatNumber(
          scratch.scratchPercent,
        )}%`}</AppText>
      </Pressable>
      <AppButton
        label={t('splitSnap.resetButton')}
        variant="ghost"
        onPress={resetScratch}
      />
    </LabCard>
  );
}
