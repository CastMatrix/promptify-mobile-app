import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../../localization/formatting';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import type { HalfHeartPair, ProximityRadar } from '../../model/types';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

const STAGES: ProximityRadar['stageLabel'][] = [
  '1.2 km',
  '400 m',
  '50 m',
  'Look behind you!',
];
const MOTIFS: HalfHeartPair['motif'][] = ['locket', 'cassette', 'map'];

export function RadarHalfHeartCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const radar = useCoupleStore(state => state.proximityRadar);
  const heart = useCoupleStore(state => state.halfHeartPair);
  const setRadarStage = useCoupleStore(state => state.setRadarStage);
  const setHalfMotif = useCoupleStore(state => state.setHalfMotif);
  const snapPhones = useCoupleStore(state => state.snapPhones);
  const pulse = useRef(new Animated.Value(0)).current;
  const merge = useRef(
    new Animated.Value(heart.phonesSnappedTogether ? 1 : 0),
  ).current;

  useEffect(() => {
    if (!radar.activeWithin5km || reducedMotion) {
      pulse.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1600,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, radar.activeWithin5km, reducedMotion]);

  useEffect(() => {
    Animated.timing(merge, {
      toValue: heart.phonesSnappedTogether ? 1 : 0,
      duration: reducedMotion ? 0 : 500,
      useNativeDriver: false,
    }).start();
  }, [heart.phonesSnappedTogether, merge, reducedMotion]);

  const gap = merge.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });
  const stageDisplay = (stage: string) =>
    stage === 'Look behind you!' ? t('radarCard.stageBehind') : stage;

  return (
    <LabCard title={t('radarCard.title')}>
      <View
        style={{
          height: 140,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {[88, 60, 32].map(size => (
          <Animated.View
            key={size}
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: 2,
              borderColor: theme.colors.primary,
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.7, 0.15],
              }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.85, 1.15],
                  }),
                },
              ],
            }}
          />
        ))}
        <AppText variant="title">{stageDisplay(radar.stageLabel)}</AppText>
      </View>
      <AppText color={theme.colors.textSecondary}>
        {t('radarCard.distanceLine', {
          meters: formatNumber(radar.distanceMeters),
        })}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {STAGES.map(stage => (
          <AppButton
            key={stage}
            label={stageDisplay(stage)}
            variant={radar.stageLabel === stage ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setRadarStage(stage)}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {MOTIFS.map(motif => (
          <AppButton
            key={motif}
            label={t(`radarCard.motifs.${motif}`, { defaultValue: motif })}
            variant={heart.motif === motif ? 'secondary' : 'outline'}
            fullWidth={false}
            onPress={() => setHalfMotif(motif)}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Half motif={heart.motif} side="left" />
        <Animated.View style={{ width: gap }} />
        <Half motif={heart.motif} side="right" />
      </View>
      <AppButton
        label={
          heart.phonesSnappedTogether
            ? t('radarCard.pullApart')
            : t('radarCard.touchPhones')
        }
        onPress={() => snapPhones(!heart.phonesSnappedTogether)}
      />
    </LabCard>
  );
}

function Half({
  motif,
  side,
}: {
  motif: HalfHeartPair['motif'];
  side: 'left' | 'right';
}) {
  const theme = useTheme();
  const glyph = { locket: '♡', cassette: '▮', map: '🗺️' }[motif];

  return (
    <View
      style={{
        flex: 1,
        minHeight: 72,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor:
          side === 'left' ? theme.colors.primary : theme.colors.lavender,
        borderTopLeftRadius: side === 'left' ? theme.radius.lg : 0,
        borderBottomLeftRadius: side === 'left' ? theme.radius.lg : 0,
        borderTopRightRadius: side === 'right' ? theme.radius.lg : 0,
        borderBottomRightRadius: side === 'right' ? theme.radius.lg : 0,
      }}
    >
      <AppText variant="title" color={theme.colors.onPrimary}>
        {glyph}
      </AppText>
    </View>
  );
}
