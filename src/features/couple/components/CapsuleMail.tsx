import { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import {
  formatNumber,
  formatPaddedNumber,
} from '../../../localization/formatting';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import type { TimeCapsule } from '../model/types';

const PAPER = '#F6E7C1';
const FLAP = '#E7D3A1';
const INK = '#3A2E28';
const WAX = '#C45C5C';

export function CapsuleMail({
  capsule,
  partner,
}: {
  capsule: TimeCapsule;
  partner: string;
}) {
  const [broken, setBroken] = useState(false);
  const canRead = capsule.isUnlocked || capsule.authoredByYou;

  useEffect(() => {
    setBroken(false);
  }, [capsule.id]);

  if (!broken) {
    return (
      <Envelope
        capsule={capsule}
        partner={partner}
        canRead={canRead}
        onOpen={() => setBroken(true)}
      />
    );
  }
  if (capsule.mediaType === 'photo') {
    return <PhotoAlbum capsule={capsule} />;
  }
  if (capsule.mediaType === 'video') {
    return <Camcorder capsule={capsule} />;
  }
  return <HandwrittenLetter capsule={capsule} />;
}

const LIFT = 130;
const FLAP_H = 118;
const SEAL = 54;

function flapPath(width: number, radius: number) {
  const r = Math.min(radius, width / 2);
  const mid = width / 2;
  return `M 0 ${r} Q 0 0 ${r} 0 L ${
    width - r
  } 0 Q ${width} 0 ${width} ${r} L ${mid} ${FLAP_H} Z`;
}

function Envelope({
  capsule,
  partner,
  canRead,
  onOpen,
}: {
  capsule: TimeCapsule;
  partner: string;
  canRead: boolean;
  onOpen: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);
  const reducedMotion = useSharedValue(reduced);
  const waiting = capsule.authoredByYou
    ? t('capsuleMail.closedFor', {
        partner,
        date: capsule.unlockDateLabel,
      })
    : t('capsuleMail.unlocksIn', {
        days: formatNumber(capsule.daysRemaining),
        date: capsule.unlockDateLabel,
      });

  useEffect(() => {
    progress.value = 0;
    reducedMotion.value = reduced;
  }, [capsule.id, progress, reduced, reducedMotion]);

  const canReadRef = useRef(canRead);
  const onOpenRef = useRef(onOpen);
  canReadRef.current = canRead;
  onOpenRef.current = onOpen;

  const flapStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateX: `${progress.value * -170}deg` },
    ],
  }));

  const finishOpen = () => {
    onOpenRef.current();
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => canReadRef.current,
      onMoveShouldSetPanResponder: () => canReadRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_event, gesture) => {
        const lifted = Math.min(LIFT, Math.max(0, -gesture.dy));
        progress.value = lifted / LIFT;
      },
      onPanResponderRelease: () => {
        if (progress.value > 0.55) {
          progress.value = withTiming(
            1,
            { duration: reducedMotion.value ? 1 : 280 },
            finished => {
              if (finished) {
                runOnJS(finishOpen)();
              }
            },
          );
          return;
        }
        progress.value = withTiming(0, {
          duration: reducedMotion.value ? 1 : 220,
        });
      },
    }),
  ).current;

  const hint = canRead
    ? capsule.authoredByYou && !capsule.isUnlocked
      ? t('capsuleMail.dragSealClosed', { partner })
      : t('capsuleMail.dragSealUp')
    : waiting;

  return (
    <View style={{ width: '100%', gap: theme.spacing.sm }}>
      <View
        onLayout={event => {
          const next = Math.round(event.nativeEvent.layout.width);
          setWidth(current => (current === next ? current : next));
        }}
        style={{ width: '100%', height: 210 }}
      >
        <View
          style={{
            height: 210,
            borderRadius: theme.radius.lg,
            backgroundColor: PAPER,
            overflow: 'hidden',
            ...theme.shadows.md,
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: theme.spacing.lg,
              right: theme.spacing.lg,
              top: FLAP_H + SEAL / 2 + 10,
              alignItems: 'center',
              gap: theme.spacing.xs,
            }}
          >
            <AppText variant="caption" color="#8A7568">
              {t('capsuleMail.toPartner', { partner })}
            </AppText>
            <AppText variant="label" color={INK}>
              {capsule.title}
            </AppText>
          </View>
        </View>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel={canRead ? t('capsuleMail.dragA11y') : hint}
          collapsable={false}
          {...(canRead ? pan.panHandlers : {})}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: FLAP_H + SEAL / 2,
            zIndex: 4,
          }}
        >
          <Animated.View
            collapsable={false}
            style={[
              { height: FLAP_H + SEAL / 2, transformOrigin: 'top' },
              flapStyle,
            ]}
          >
            {width > 0 ? (
              <Svg width={width} height={FLAP_H + 2}>
                <Path d={flapPath(width, theme.radius.lg)} fill={FLAP} />
                <Path
                  d={`M 0 ${Math.min(theme.radius.lg, width / 2)} L ${
                    width / 2
                  } ${FLAP_H} L ${width} ${Math.min(
                    theme.radius.lg,
                    width / 2,
                  )}`}
                  stroke="#D4BC8A"
                  strokeWidth={1.5}
                  fill="none"
                />
              </Svg>
            ) : null}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: FLAP_H - SEAL / 2,
                left: Math.max(0, width / 2 - SEAL / 2),
                width: SEAL,
                height: SEAL,
                borderRadius: SEAL / 2,
                backgroundColor: WAX,
                borderWidth: 3,
                borderColor: '#A33C3C',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText variant="title" color="#FFF8F2">
                ♥
              </AppText>
            </View>
          </Animated.View>
        </View>
      </View>
      <AppText
        variant="caption"
        color={theme.colors.textSecondary}
        align="center"
      >
        {hint}
      </AppText>
    </View>
  );
}

function HandwrittenLetter({ capsule }: { capsule: TimeCapsule }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        minHeight: 280,
        borderRadius: 4,
        backgroundColor: '#FBF6EA',
        padding: theme.spacing.xl,
        gap: theme.spacing.md,
        borderWidth: 1,
        borderColor: '#E7DCC8',
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="caption" color="#8A7568">
        {capsule.unlockDateLabel}
      </AppText>
      <AppText
        variant="title"
        color={INK}
        style={{ fontFamily: 'serif', fontStyle: 'italic' }}
      >
        {capsule.title}
      </AppText>
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: '#E7D3B0',
          paddingTop: theme.spacing.md,
        }}
      >
        <AppText
          color={INK}
          style={{
            fontFamily: 'serif',
            fontStyle: 'italic',
            lineHeight: 32,
          }}
        >
          {capsule.previewText}
        </AppText>
      </View>
      <AppText
        variant="label"
        color={INK}
        align="right"
        style={{ fontFamily: 'serif', fontStyle: 'italic' }}
      >
        {t('capsuleMail.yoursSignoff')}
      </AppText>
    </View>
  );
}

function PhotoAlbum({ capsule }: { capsule: TimeCapsule }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        borderRadius: theme.radius.lg,
        backgroundColor: '#EFE2C9',
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="caption" color="#8A7568">
        {t('capsuleMail.albumLine', { date: capsule.unlockDateLabel })}
      </AppText>
      <View
        style={{
          backgroundColor: '#FFFEFB',
          padding: theme.spacing.md,
          paddingBottom: theme.spacing.lg,
          ...theme.shadows.sm,
        }}
      >
        <View style={{ height: 150, backgroundColor: '#F3D7B5' }}>
          <View style={{ flex: 1, backgroundColor: '#F7E2B8' }} />
          <View style={{ height: 54, backgroundColor: '#C4A484' }} />
          <View
            style={{
              position: 'absolute',
              left: 24,
              bottom: 28,
              width: 36,
              height: 48,
              borderRadius: 18,
              backgroundColor: '#8D6E63',
            }}
          />
        </View>
        <AppText
          variant="caption"
          color={INK}
          style={{
            marginTop: theme.spacing.sm,
            fontFamily: 'serif',
            fontStyle: 'italic',
          }}
        >
          {capsule.previewText}
        </AppText>
      </View>
      <AppText variant="label" color={INK} align="center">
        {capsule.title}
      </AppText>
    </View>
  );
}

function Camcorder({ capsule }: { capsule: TimeCapsule }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  const [second, setSecond] = useState(0);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const timer = setInterval(() => {
      setSecond(current => current + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [playing]);

  const clock = `${formatPaddedNumber(
    Math.floor(second / 60),
  )}:${formatPaddedNumber(second % 60)}`;

  return (
    <View
      style={{
        borderRadius: theme.radius.xl,
        backgroundColor: '#1C1917',
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="caption" color="#F6E7C1">
          {playing ? t('capsuleMail.playWord') : t('capsuleMail.tapeWord')}
        </AppText>
        <AppText variant="caption" color={playing ? '#FF6B6B' : '#8A7568'}>
          {playing
            ? t('capsuleMail.playingClock', { clock })
            : `● ${t('capsuleMail.standby')}`}
        </AppText>
      </View>
      <View
        style={{
          minHeight: 180,
          borderRadius: theme.radius.md,
          borderWidth: 8,
          borderColor: '#3A342C',
          backgroundColor: '#102017',
          padding: theme.spacing.lg,
          justifyContent: 'center',
        }}
      >
        <AppText variant="caption" color="#9FBEA4">
          {capsule.title}
        </AppText>
        {playing ? (
          <AppText color="#E7F6D8" style={{ lineHeight: 26 }}>
            {capsule.previewText}
          </AppText>
        ) : (
          <AppText variant="label" color="#9FBEA4">
            {t('capsuleMail.pressPlay')}
          </AppText>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          playing
            ? t('capsuleMail.pauseRecordingA11y')
            : t('capsuleMail.playRecordingA11y')
        }
        onPress={() => setPlaying(current => !current)}
        style={{
          alignSelf: 'center',
          minWidth: 72,
          minHeight: 72,
          borderRadius: 36,
          backgroundColor: playing ? '#3A342C' : '#C45C5C',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText variant="label" color="#FFF8F2">
          {playing ? t('capsuleMail.pauseButton') : t('capsuleMail.playButton')}
        </AppText>
      </Pressable>
    </View>
  );
}
