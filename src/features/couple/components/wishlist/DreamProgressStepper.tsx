import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { WISH_STATUSES, type WishStatus } from '../../model/wishlist';
import { HeartBurst, PressScale } from '../moments/motion';

export const PHASE_EMOJI: Record<WishStatus, string> = {
  dreamed: '💭',
  planning: '🗓️',
  in_progress: '✨',
  completed: '🎉',
};

export function DreamProgressStepper({
  status,
  onSelect,
}: {
  status: WishStatus;
  onSelect: (status: WishStatus) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const currentIndex = WISH_STATUSES.indexOf(status);
  const previousIndex = useRef(currentIndex);
  const [burst, setBurst] = useState(0);

  const progress = useSharedValue(currentIndex / (WISH_STATUSES.length - 1));

  useEffect(() => {
    const target = currentIndex / (WISH_STATUSES.length - 1);
    progress.value = reducedMotion
      ? target
      : withSpring(target, { damping: 16, stiffness: 140 });
    if (currentIndex > previousIndex.current) {
      setBurst(count => count + 1);
    }
    previousIndex.current = currentIndex;
  }, [currentIndex, progress, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(1, progress.value)) * 100}%`,
  }));

  const nextCta =
    status === 'completed' ? null : t(`wishlist.phases.${status}.next`);
  const nextStatus =
    currentIndex < WISH_STATUSES.length - 1
      ? WISH_STATUSES[currentIndex + 1]
      : null;

  const choose = (step: WishStatus) => {
    if (step === status) {
      return;
    }
    onSelect(step);
  };

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: 28,
        padding: theme.spacing.lg,
        gap: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <AppText variant="label">{t('wishlist.progressTitle')}</AppText>
        <AppText variant="caption" color={theme.colors.primary}>
          {`${currentIndex + 1} / ${WISH_STATUSES.length}`}
        </AppText>
      </View>

      {/* Track + interactive phase nodes */}
      <View style={{ position: 'relative', paddingTop: 4 }}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 23,
            left: '12%',
            right: '12%',
            height: 4,
            borderRadius: 2,
            backgroundColor: theme.colors.border,
            overflow: 'hidden',
          }}
        >
          <Animated.View
            style={[
              {
                height: '100%',
                borderRadius: 2,
                backgroundColor: theme.colors.primary,
              },
              fillStyle,
            ]}
          />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          {WISH_STATUSES.map((step, index) => (
            <PhaseNode
              key={step}
              step={step}
              label={t(`wishlist.statuses.${step}`)}
              reached={index <= currentIndex}
              active={step === status}
              onPress={() => choose(step)}
            />
          ))}
        </View>
        <HeartBurst trigger={burst} />
      </View>

      <Animated.View
        key={status}
        entering={reducedMotion ? undefined : FadeIn.duration(220)}
        style={{ gap: theme.spacing.md }}
      >
        <AppText align="center" color={theme.colors.textSecondary}>
          {t(`wishlist.phases.${status}.hint`)}
        </AppText>
        {nextStatus && nextCta ? (
          <PressScale
            accessibilityLabel={nextCta}
            onPress={() => choose(nextStatus)}
            style={{
              height: 52,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.primary,
            }}
          >
            <AppText variant="label" color={theme.colors.onPrimary}>
              {nextCta}
            </AppText>
          </PressScale>
        ) : null}
      </Animated.View>
    </View>
  );
}

function PhaseNode({
  step,
  label,
  reached,
  active,
  onPress,
}: {
  step: WishStatus;
  label: string;
  reached: boolean;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(active ? 1.12 : 1);

  useEffect(() => {
    const next = active ? 1.12 : 1;
    scale.value = reducedMotion ? next : withTiming(next, { duration: 180 });
  }, [active, reducedMotion, scale]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <PressScale
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={label}
        onPress={onPress}
      >
        <Animated.View
          style={[
            {
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active
                ? theme.colors.primary
                : reached
                ? theme.mode === 'dark'
                  ? '#3A2A55'
                  : '#EDE4FC'
                : theme.colors.background,
              borderWidth: 2,
              borderColor:
                active || reached ? theme.colors.primary : theme.colors.border,
            },
            animated,
          ]}
        >
          <AppText style={{ fontSize: 18, lineHeight: 22 }}>
            {PHASE_EMOJI[step]}
          </AppText>
        </Animated.View>
      </PressScale>
      <AppText
        variant="caption"
        align="center"
        numberOfLines={2}
        color={active ? theme.colors.text : theme.colors.textSecondary}
        style={{ fontWeight: active ? '600' : '400' }}
      >
        {label}
      </AppText>
    </View>
  );
}
