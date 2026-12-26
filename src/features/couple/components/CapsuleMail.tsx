import { useEffect, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import Video from 'react-native-video';
import { useTranslation } from 'react-i18next';

import {
  formatNumber,
  formatPaddedNumber,
} from '../../../localization/formatting';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import type { CapsuleViewItem } from '../model/capsule';

const HAND_REGULAR = 'Caveat-Regular';
const HAND_BOLD = 'Caveat-Bold';

const PAPER = '#F6E7C1';
const FLAP = '#E7D3A1';
const INK = '#3A2E28';
const WAX = '#C45C5C';

/**
 * Wax-sealed envelope for one server capsule. Dragging the seal up opens it:
 * the author may preview anytime, the partner only after the unlock moment
 * (the pan only engages when canRead, and the screen stamps the open).
 */
export function CapsuleMail({
  capsule,
  partner,
  unlockDateLabel,
  daysRemaining,
  onOpened,
}: {
  capsule: CapsuleViewItem;
  partner: string;
  unlockDateLabel: string;
  daysRemaining: number;
  onOpened?: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const canRead = capsule.unlocked || capsule.mine;

  useEffect(() => {
    setBroken(false);
  }, [capsule.id]);

  if (!broken) {
    return (
      <View style={{ flexGrow: 1, justifyContent: 'center' }}>
        <Envelope
          capsule={capsule}
          partner={partner}
          unlockDateLabel={unlockDateLabel}
          daysRemaining={daysRemaining}
          canRead={canRead}
          onOpen={() => {
            onOpened?.();
            setBroken(true);
          }}
        />
      </View>
    );
  }
  if (capsule.mediaType === 'photo') {
    return <PhotoAlbum capsule={capsule} unlockDateLabel={unlockDateLabel} />;
  }
  if (capsule.mediaType === 'video') {
    return <VideoCapsule capsule={capsule} unlockDateLabel={unlockDateLabel} />;
  }
  return (
    <HandwrittenLetter capsule={capsule} unlockDateLabel={unlockDateLabel} />
  );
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
  unlockDateLabel,
  daysRemaining,
  canRead,
  onOpen,
}: {
  capsule: CapsuleViewItem;
  partner: string;
  unlockDateLabel: string;
  daysRemaining: number;
  canRead: boolean;
  onOpen: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);
  const reducedMotion = useSharedValue(reduced);
  const waiting = capsule.mine
    ? t('capsuleMail.closedFor', {
        partner,
        date: unlockDateLabel,
      })
    : t('capsuleMail.unlocksIn', {
        days: formatNumber(daysRemaining),
        date: unlockDateLabel,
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
    ? capsule.mine && !capsule.unlocked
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

function HandwrittenLetter({
  capsule,
  unlockDateLabel,
}: {
  capsule: CapsuleViewItem;
  unlockDateLabel: string;
}) {
  const theme = useTheme();
  const responsive = useResponsive();
  const { t } = useTranslation();
  const titleSize = responsive.fontSize(34);
  const bodySize = responsive.fontSize(26);
  const dateSize = responsive.fontSize(20);
  return (
    <View
      style={{
        width: '100%',
        paddingTop: theme.spacing.md,
        paddingBottom: theme.spacing.xl,
        gap: theme.spacing.lg,
      }}
    >
      <AppText
        color={theme.colors.textSecondary}
        style={{
          fontFamily: HAND_REGULAR,
          fontWeight: '400',
          fontSize: dateSize,
          lineHeight: Math.round(dateSize * 1.3),
        }}
      >
        {unlockDateLabel}
      </AppText>
      <AppText
        color={theme.colors.text}
        style={{
          fontFamily: HAND_BOLD,
          fontWeight: '400',
          fontSize: titleSize,
          lineHeight: Math.round(titleSize * 1.2),
        }}
      >
        {capsule.title}
      </AppText>
      <AppText
        color={theme.colors.text}
        style={{
          fontFamily: HAND_REGULAR,
          fontWeight: '400',
          fontSize: bodySize,
          lineHeight: Math.round(bodySize * 1.4),
        }}
      >
        {capsule.body ?? t('capsule.defaultPreview')}
      </AppText>
      <AppText
        color={theme.colors.text}
        align="right"
        style={{
          fontFamily: HAND_REGULAR,
          fontWeight: '400',
          fontSize: bodySize,
          lineHeight: Math.round(bodySize * 1.3),
          marginTop: theme.spacing.md,
        }}
      >
        {t('capsuleMail.yoursSignoff')}
      </AppText>
    </View>
  );
}

function PhotoAlbum({
  capsule,
  unlockDateLabel,
}: {
  capsule: CapsuleViewItem;
  unlockDateLabel: string;
}) {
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
        {t('capsuleMail.albumLine', { date: unlockDateLabel })}
      </AppText>
      <View
        style={{
          backgroundColor: '#FFFEFB',
          padding: theme.spacing.md,
          paddingBottom: theme.spacing.lg,
          ...theme.shadows.sm,
        }}
      >
        {capsule.mediaUrl ? (
          <Image
            source={{ uri: capsule.mediaUrl }}
            accessibilityLabel={capsule.title}
            resizeMode="cover"
            style={{ width: '100%', height: 220 }}
          />
        ) : (
          <View style={{ height: 150, backgroundColor: '#F3D7B5' }} />
        )}
        {capsule.body ? (
          <AppText
            variant="caption"
            color={INK}
            style={{
              marginTop: theme.spacing.sm,
              fontFamily: 'serif',
              fontStyle: 'italic',
            }}
          >
            {capsule.body}
          </AppText>
        ) : null}
      </View>
      <AppText variant="label" color={INK} align="center">
        {capsule.title}
      </AppText>
    </View>
  );
}

function VideoCapsule({
  capsule,
  unlockDateLabel,
}: {
  capsule: CapsuleViewItem;
  unlockDateLabel: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  const [second, setSecond] = useState(0);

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
          {playing
            ? t('capsuleMail.playWord')
            : `${t('capsuleMail.tapeWord')} · ${unlockDateLabel}`}
        </AppText>
        <AppText variant="caption" color={playing ? '#FF6B6B' : '#8A7568'}>
          {playing
            ? t('capsuleMail.playingClock', { clock })
            : `● ${t('capsuleMail.standby')}`}
        </AppText>
      </View>
      <View
        style={{
          height: 210,
          borderRadius: theme.radius.md,
          overflow: 'hidden',
          backgroundColor: '#000000',
        }}
      >
        {capsule.mediaUrl ? (
          <Video
            source={{ uri: capsule.mediaUrl }}
            resizeMode="contain"
            paused={!playing}
            repeat={false}
            playInBackground={false}
            style={{ width: '100%', height: '100%' }}
            onProgress={event => setSecond(Math.floor(event.currentTime))}
            onEnd={() => {
              setPlaying(false);
              setSecond(0);
            }}
            onError={() => setPlaying(false)}
          />
        ) : null}
      </View>
      {capsule.body ? (
        <AppText color="#E7F6D8" style={{ lineHeight: 26 }}>
          {capsule.body}
        </AppText>
      ) : null}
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
