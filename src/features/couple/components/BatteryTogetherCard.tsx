import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { formatNumber } from '../../../localization/formatting';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import {
  batteryAge,
  batteryBand,
  batteryState,
  isStaleBattery,
  type BatteryBand,
} from '../../location/model/battery';
import type { BatteryShare } from '../../location/model/types';

interface BatteryTogetherCardProps {
  yours: BatteryShare | null;
  partner: BatteryShare | null;
  partnerName: string;
}

type AnimatedStyleProp = ReturnType<typeof useAnimatedStyle>;

export function BatteryTogetherCard({
  yours,
  partner,
  partnerName,
}: BatteryTogetherCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const dark = theme.mode === 'dark';
  const muted = dark ? 'rgba(250,247,242,0.76)' : '#5C534C';
  const bothCharging =
    (yours?.isCharging ?? false) && (partner?.isCharging ?? false);

  const heartLoop = useSharedValue(1);
  const heartPop = useSharedValue(1);
  const pulse = useSharedValue(1);
  const partnerBoltPop = useSharedValue(1);
  const prevPartnerCharging = useRef(false);
  const prevPartnerLevel = useRef<number | null>(null);

  // The connecting heart beats gently, and faster while both phones charge.
  useEffect(() => {
    if (reducedMotion) {
      heartLoop.value = 1;
      return;
    }
    const peak = bothCharging ? 1.28 : 1.16;
    const half = bothCharging ? 320 : 480;
    heartLoop.value = withRepeat(
      withSequence(
        withTiming(peak, { duration: half }),
        withTiming(1, { duration: half }),
      ),
      -1,
    );
  }, [bothCharging, heartLoop, reducedMotion]);

  // Soft pulse shared by charging bolts and low-battery bars.
  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 700 }),
        withTiming(1, { duration: 700 }),
      ),
      -1,
    );
  }, [pulse, reducedMotion]);

  const partnerCharging = partner?.isCharging ?? false;
  const partnerLevel = partner?.level ?? null;
  useEffect(() => {
    if (reducedMotion) {
      prevPartnerCharging.current = partnerCharging;
      prevPartnerLevel.current = partnerLevel;
      return;
    }
    // Partner just plugged in: the bolt pops once on this screen.
    if (partnerCharging && !prevPartnerCharging.current) {
      partnerBoltPop.value = withSequence(
        withTiming(1.6, { duration: 180 }),
        withSpring(1, { damping: 8 }),
      );
    }
    prevPartnerCharging.current = partnerCharging;
    // Partner reaches full: the heart celebrates.
    if (
      partnerLevel === 100 &&
      prevPartnerLevel.current !== null &&
      prevPartnerLevel.current !== 100
    ) {
      heartPop.value = withSequence(
        withTiming(1.45, { duration: 200 }),
        withSpring(1, { damping: 7 }),
      );
    }
    prevPartnerLevel.current = partnerLevel;
  }, [heartPop, partnerBoltPop, partnerCharging, partnerLevel, reducedMotion]);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartLoop.value * heartPop.value }],
  }));
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const partnerBoltStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: partnerBoltPop.value }],
  }));

  const yourAccent = {
    wash: dark ? '#34245E' : '#F2EAFF',
    border: 'rgba(142,84,248,0.45)',
    normal: theme.colors.primary,
    bar: theme.colors.primary,
  };
  const partnerAccent = {
    wash: dark ? '#23265C' : '#EEF0FF',
    border: 'rgba(99,102,241,0.42)',
    normal: '#4F46E5',
    bar: '#6366F1',
  };
  const dotStyle = {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FDA4AF',
  };
  const partnerFull = !!partner && partner.level >= 100;
  const partnerLow =
    !!partner && !partner.isCharging && batteryBand(partner.level) === 'red';
  const footer = partnerFull
    ? t('battery.partnerFullMsg')
    : partnerLow
    ? t('battery.lowMsg')
    : `${t('battery.connectedApart')} ✨`;

  return (
    <View
      style={{
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        borderColor: dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
        backgroundColor: dark
          ? 'rgba(12,16,28,0.38)'
          : 'rgba(255,255,255,0.55)',
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="title">{t('battery.title')}</AppText>
        <AppText variant="caption" color={muted}>
          {t('battery.subtitle')}
        </AppText>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: theme.spacing.xs,
        }}
      >
        <MemberBatteryCard
          label={t('battery.you')}
          share={yours}
          accent={yourAccent}
          boltStyle={pulseStyle}
          fillStyle={pulseStyle}
        />
        <View
          style={{ width: 42, alignItems: 'center', justifyContent: 'center' }}
        >
          <View
            style={{
              position: 'absolute',
              top: '50%',
              left: -2,
              width: 46,
              borderTopWidth: 2,
              borderStyle: 'dashed',
              borderColor: 'rgba(244,63,94,0.35)',
            }}
          />
          <Animated.View
            style={[pulseStyle, { position: 'absolute', top: -9, right: 4 }]}
          >
            <Sparkle size={10} color="#FB7185" />
          </Animated.View>
          <Animated.View
            style={[pulseStyle, { position: 'absolute', bottom: -7, left: 0 }]}
          >
            <Sparkle size={8} color="#F9A8D4" />
          </Animated.View>
          <Animated.View
            style={[pulseStyle, { position: 'absolute', top: 8, left: -9 }]}
          >
            <Sparkle size={7} color="#FDA4AF" />
          </Animated.View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Animated.View style={[pulseStyle, dotStyle]} />
            <Animated.View
              style={[
                heartStyle,
                {
                  shadowColor: '#F43F5E',
                  shadowOpacity: 0.55,
                  shadowRadius: 9,
                  shadowOffset: { width: 0, height: 0 },
                  elevation: 4,
                },
              ]}
            >
              <AppIcon name="today" size="lg" color="#F43F5E" filled />
            </Animated.View>
            <Animated.View style={[pulseStyle, dotStyle]} />
          </View>
        </View>
        <MemberBatteryCard
          label={partnerName}
          share={partner}
          accent={partnerAccent}
          boltStyle={partnerBoltStyle}
          fillStyle={pulseStyle}
        />
      </View>
      <AppText variant="caption" color={muted} align="center">
        {footer}
      </AppText>
    </View>
  );
}

function MemberBatteryCard({
  label,
  share,
  accent,
  boltStyle,
  fillStyle,
}: {
  label: string;
  share: BatteryShare | null;
  accent: { wash: string; border: string; normal: string; bar: string };
  boltStyle: AnimatedStyleProp;
  fillStyle: AnimatedStyleProp;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const dark = theme.mode === 'dark';
  const muted = dark ? 'rgba(250,247,242,0.76)' : '#5C534C';
  const band: BatteryBand | null = share ? batteryBand(share.level) : null;
  const bandColor =
    band === 'healthy'
      ? '#22A06B'
      : band === 'amber'
      ? '#D97706'
      : band === 'red'
      ? '#DC2626'
      : accent.bar;
  const percentColor = !share
    ? muted
    : band === 'normal'
    ? accent.normal
    : bandColor;
  const state = share ? batteryState(share.level, share.isCharging) : null;
  const stateText = !share
    ? t('battery.unavailable')
    : state === 'full'
    ? t('battery.fullyCharged')
    : state === 'charging'
    ? t('battery.charging')
    : t('battery.notCharging');
  const animateFill = share != null && (share.isCharging || band === 'red');
  const updatedLabel = (() => {
    if (!share?.updatedAt) {
      return t('battery.notSharedYet');
    }
    const age = batteryAge(share.updatedAt, Date.now());
    if (age === 'now') {
      return t('battery.updatedNow', { time: t('battery.justNow') });
    }
    const key = isStaleBattery(share.updatedAt, Date.now())
      ? 'battery.lastSeen'
      : 'battery.updated';
    return t(key, { time: `${age.amount}${age.unit}` });
  })();

  return (
    <View
      accessibilityLabel={
        share
          ? `${label}: ${formatNumber(share.level)}%, ${stateText}`
          : `${label}: ${t('battery.unavailable')}`
      }
      style={{
        flex: 1,
        backgroundColor: accent.wash,
        borderWidth: 1.5,
        borderColor: accent.border,
        borderRadius: theme.radius.lg,
        padding: theme.spacing.sm,
        gap: 4,
        shadowColor: accent.normal,
        shadowOpacity: dark ? 0.3 : 0.16,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <AppText variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </AppText>
        <MiniBattery
          level={share?.level ?? 0}
          color={share ? bandColor : muted}
        />
      </View>
      <AppText
        variant="headline"
        color={percentColor}
        style={
          band === 'healthy'
            ? {
                textShadowColor: 'rgba(34, 160, 107, 0.45)',
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 10,
              }
            : band === 'normal' && share
            ? {
                textShadowColor: `${accent.normal}59`,
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 8,
              }
            : undefined
        }
      >
        {share ? `${formatNumber(share.level)}%` : '—'}
      </AppText>
      <View
        style={{
          height: 8,
          borderRadius: theme.radius.pill,
          backgroundColor: dark
            ? 'rgba(255,255,255,0.22)'
            : 'rgba(90,70,110,0.14)',
          overflow: 'hidden',
        }}
      >
        {share && band ? (
          <Animated.View
            style={[
              {
                width: `${share.level}%`,
                height: '100%',
                borderRadius: theme.radius.pill,
                backgroundColor: bandColor,
                shadowColor: bandColor,
                shadowOpacity: 0.55,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 0 },
                elevation: 3,
              },
              animateFill ? fillStyle : undefined,
            ]}
          >
            <View
              style={{
                position: 'absolute',
                top: 1,
                left: 5,
                right: 5,
                height: 2,
                borderRadius: theme.radius.pill,
                backgroundColor: 'rgba(255,255,255,0.55)',
              }}
            />
          </Animated.View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {share?.isCharging ? (
          <Animated.View style={boltStyle}>
            <AppText variant="caption" color={muted}>
              ⚡
            </AppText>
          </Animated.View>
        ) : null}
        <AppText
          variant="caption"
          color={muted}
          numberOfLines={1}
          style={{ flexShrink: 1 }}
        >
          {stateText}
        </AppText>
      </View>
      <AppText variant="caption" color={muted}>
        {updatedLabel}
      </AppText>
    </View>
  );
}

function MiniBattery({ level, color }: { level: number; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View
        style={{
          width: 22,
          height: 12,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: color,
          padding: 1.5,
        }}
      >
        <View
          style={{
            width: `${level}%`,
            height: '100%',
            borderRadius: 1.5,
            backgroundColor: color,
          }}
        />
      </View>
      <View
        style={{
          width: 2.5,
          height: 6,
          borderRadius: 1.5,
          backgroundColor: color,
          marginLeft: 1,
        }}
      />
    </View>
  );
}

function Sparkle({ size, color }: { size: number; color: string }) {
  const thickness = Math.max(2, size * 0.28);
  const offset = (size - thickness) / 2;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: thickness,
          top: offset,
          left: 0,
          borderRadius: 999,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: thickness,
          height: size,
          left: offset,
          top: 0,
          borderRadius: 999,
          backgroundColor: color,
        }}
      />
    </View>
  );
}
