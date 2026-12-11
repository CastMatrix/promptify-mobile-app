import { useCallback, useEffect, useRef } from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { serverNow } from '../../../core/realtime/serverClock';
import { AppText } from '../../../design-system/components';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import {
  hapticNeedleDrop,
  hapticPause,
  hapticTonearmPickup,
  hapticTonearmReached,
  hapticTonearmRest,
} from '../../couple/model/haptics';
import {
  armForPosition,
  LIFT_BELOW,
  livePosition,
  ON_RECORD,
  positionForArm,
} from '../model/playback';
import type { PlaybackState, VinylSide } from '../model/types';
import { TogetherHearts } from './TogetherHearts';

const DISC = 208;
const CX = DISC / 2;
const LABEL = 112;
const PIVOT_X = DISC + 18;
const PIVOT_Y = 34;
const ARM_H = 118;
const ARM_TRAVEL = 110;
const ARM_DROP = {
  duration: 380,
  dampingRatio: 1,
  overshootClamping: true,
} as const;
const ARM_REST = { duration: 480, dampingRatio: 0.8 } as const;
const REST_DEG = -22;
const PLAY_DEG = 20;

export interface TurntableLabel {
  color: string;
  text: string | null;
  photoUrl: string | null;
}

function DiscFace({ label, side }: { label: TurntableLabel; side: VinylSide }) {
  const grooves = [0.9, 0.82, 0.74, 0.66, 0.58];
  return (
    <View style={{ width: DISC, height: DISC }}>
      <Svg width={DISC} height={DISC}>
        <Circle cx={CX} cy={CX} r={CX} fill="#141210" />
        <Circle
          cx={CX}
          cy={CX}
          r={CX - 5}
          fill="none"
          stroke="#3F3832"
          strokeWidth={7}
        />
        {grooves.map(scale => (
          <Circle
            key={scale}
            cx={CX}
            cy={CX}
            r={CX * scale}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth={1}
          />
        ))}
        <Path
          d={`M ${CX - 54} ${CX - 48} A 78 78 0 0 1 ${CX + 36} ${CX - 58}`}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          width: LABEL,
          height: LABEL,
          borderRadius: LABEL / 2,
          left: CX - LABEL / 2,
          top: CX - LABEL / 2,
          backgroundColor: label.color,
          borderWidth: 3,
          borderColor: '#F6E7C1',
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {label.photoUrl ? (
          <Image
            accessible={false}
            source={{ uri: label.photoUrl }}
            style={{ position: 'absolute', width: LABEL, height: LABEL }}
          />
        ) : (
          <View style={{ paddingHorizontal: 14, alignItems: 'center', gap: 2 }}>
            <AppText
              variant="caption"
              numberOfLines={2}
              style={{
                color: '#FFF8EC',
                textAlign: 'center',
                fontWeight: '700',
              }}
            >
              {label.text ?? ''}
            </AppText>
            <AppText
              variant="caption"
              style={{ color: '#FFF8EC', opacity: 0.8 }}
            >
              {`Side ${side}`}
            </AppText>
          </View>
        )}
        <View
          style={{
            position: 'absolute',
            width: 8,
            height: 8,
            borderRadius: 4,
            left: LABEL / 2 - 7,
            top: LABEL / 2 - 7,
            backgroundColor: '#141210',
          }}
        />
      </View>
    </View>
  );
}

export interface RecordTurntableProps {
  label: TurntableLabel;
  side: VinylSide;
  state: PlaybackState | null;
  durationMs: number;
  canPlay: boolean;
  together: boolean;
  heartColor: string;
  /** The needle came down at this point of the current track. */
  onDrop: (positionMs: number) => void;
  /** The needle was picked up while the record was playing. */
  onGrab: () => void;
  /** The arm went back to its rest. */
  onLift: () => void;
}

/**
 * The disc spins and the arm sits where the shared state says. While a finger holds
 * the arm, the finger wins; on release the turntable reports what happened.
 */
export function RecordTurntable({
  label,
  side,
  state,
  durationMs,
  canPlay,
  together,
  heartColor,
  onDrop,
  onGrab,
  onLift,
}: RecordTurntableProps) {
  const reduced = useReducedMotion();
  const spin = useSharedValue(0);
  const arm = useSharedValue(0);
  const { t } = useTranslation();
  const turn = useSharedValue(1);
  const dragStart = useSharedValue(0);
  const reachedRecord = useSharedValue(false);
  const dragging = useSharedValue(false);
  const lastSide = useRef(side);

  const playing = state?.status === 'playing';
  const onTrack = Boolean(state?.trackId) && state?.status !== 'stopped';

  useEffect(() => {
    if (!playing || reduced) {
      cancelAnimation(spin);
      return;
    }
    const current = ((spin.value % 360) + 360) % 360;
    spin.value = current;
    spin.value = withRepeat(
      withTiming(current + 360, { duration: 2800, easing: Easing.linear }),
      -1,
      false,
    );
  }, [playing, reduced, spin]);

  // The arm follows the shared position, so the partner's needle moves here too.
  useEffect(() => {
    if (dragging.value) {
      return;
    }
    cancelAnimation(arm);
    if (!state || !onTrack) {
      arm.value = withSpring(0, ARM_REST);
      return;
    }
    const position = livePosition(state, serverNow(), durationMs);
    const target = armForPosition(position, durationMs);
    if (!playing) {
      arm.value = withSpring(target, ARM_DROP);
      return;
    }
    const remaining = Math.max(0, durationMs - position);
    arm.value = withSpring(target, ARM_DROP, finished => {
      if (finished && remaining > 0) {
        arm.value = withTiming(1, {
          duration: Math.max(0, remaining - ARM_DROP.duration),
          easing: Easing.linear,
        });
      }
    });
  }, [arm, dragging, durationMs, onTrack, playing, state]);

  useEffect(() => {
    if (lastSide.current === side) {
      return;
    }
    lastSide.current = side;
    turn.value = 0;
    turn.value = withTiming(1, {
      duration: reduced ? 1 : 520,
      easing: Easing.out(Easing.cubic),
    });
  }, [reduced, side, turn]);

  const grab = useCallback(
    (wasOnRecord: boolean) => {
      if (wasOnRecord) {
        hapticPause();
        if (playing) {
          onGrab();
        }
      } else {
        hapticTonearmPickup();
      }
    },
    [onGrab, playing],
  );

  const release = useCallback(
    (placed: boolean, at: number) => {
      if (placed) {
        hapticNeedleDrop();
        onDrop(positionForArm(at, durationMs));
      } else {
        hapticTonearmRest();
        onLift();
      }
    },
    [durationMs, onDrop, onLift],
  );

  const armPan = usePanGesture({
    enabled: canPlay,
    minDistance: 2,
    hitSlop: { horizontal: 16, vertical: 8 },
    onActivate: () => {
      'worklet';
      cancelAnimation(arm);
      dragging.value = true;
      dragStart.value = arm.value;
      const onRecord = arm.value >= ON_RECORD;
      reachedRecord.value = onRecord;
      runOnJS(grab)(onRecord);
    },
    onUpdate: event => {
      'worklet';
      const raw = dragStart.value - event.translationX / ARM_TRAVEL;
      const eased = raw < 0 ? raw * 0.2 : raw > 1 ? 1 + (raw - 1) * 0.2 : raw;
      arm.value = Math.min(1.05, Math.max(-0.05, eased));
      if (arm.value >= ON_RECORD && !reachedRecord.value) {
        reachedRecord.value = true;
        runOnJS(hapticTonearmReached)();
      } else if (arm.value < LIFT_BELOW && reachedRecord.value) {
        reachedRecord.value = false;
      }
    },
    onDeactivate: event => {
      'worklet';
      dragging.value = false;
      const velocity = -event.velocityX / ARM_TRAVEL;
      const projected = arm.value + velocity * 0.12;
      const placed =
        arm.value >= ON_RECORD || (arm.value >= 0.45 && projected >= 0.9);
      const at = Math.min(1, Math.max(ON_RECORD, arm.value));
      arm.value = withSpring(placed ? at : 0, {
        ...(placed ? ARM_DROP : ARM_REST),
        velocity,
      });
      runOnJS(release)(placed, at);
    },
  });

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));
  const armStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${REST_DEG + (PLAY_DEG - REST_DEG) * arm.value}deg` },
    ],
  }));
  const turnStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${(1 - turn.value) * 86}deg` },
    ],
  }));

  return (
    <View style={{ height: DISC + 20, alignItems: 'center' }}>
      <View style={{ width: DISC + 78, height: DISC + 12, marginTop: 4 }}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 28,
            top: DISC - 2,
            width: DISC - 56,
            height: 16,
            borderRadius: 8,
            backgroundColor: 'rgba(28, 25, 23, 0.16)',
          }}
        />
        <Animated.View
          collapsable={false}
          style={[{ marginTop: 4, width: DISC, height: DISC }, turnStyle]}
        >
          <Animated.View style={spinStyle}>
            <DiscFace label={label} side={side} />
          </Animated.View>
        </Animated.View>
        {together && playing ? <TogetherHearts color={heartColor} /> : null}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: PIVOT_X + 22,
            top: PIVOT_Y + 74,
            width: 14,
            height: 18,
            borderRadius: 4,
            backgroundColor: '#C4B8A8',
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: PIVOT_X - 14,
            top: PIVOT_Y - 14,
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: '#E7E2DA',
            borderWidth: 2,
            borderColor: '#8A8178',
          }}
        />
        <GestureDetector gesture={armPan}>
          <Animated.View
            collapsable={false}
            accessible
            accessibilityRole="button"
            accessibilityLabel={t('vinyl.tonearm')}
            accessibilityState={{ disabled: !canPlay }}
            accessibilityHint={
              playing ? t('vinyl.tonearmLiftHint') : t('vinyl.tonearmDropHint')
            }
            accessibilityActions={[{ name: 'activate' }]}
            onAccessibilityAction={() => {
              if (!canPlay) {
                return;
              }
              if (playing) {
                onGrab();
              } else {
                onDrop(
                  state && onTrack
                    ? livePosition(state, serverNow(), durationMs)
                    : 0,
                );
              }
            }}
            style={[
              {
                position: 'absolute',
                left: PIVOT_X - 22,
                top: PIVOT_Y,
                width: 44,
                height: ARM_H,
                alignItems: 'center',
                transformOrigin: '22px 0px',
              },
              armStyle,
            ]}
          >
            <View
              style={{
                width: 5,
                height: 78,
                borderRadius: 3,
                backgroundColor: '#D9D3CC',
              }}
            />
            <View
              style={{
                width: 18,
                height: 12,
                marginTop: -3,
                borderRadius: 3,
                backgroundColor: '#2A2420',
              }}
            />
            <View
              style={{
                width: 2,
                height: 7,
                marginTop: -1,
                borderRadius: 1,
                backgroundColor: '#E7E2DA',
              }}
            />
          </Animated.View>
        </GestureDetector>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: PIVOT_X - 6,
            top: PIVOT_Y - 6,
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: '#F7F3EE',
            borderWidth: 2,
            borderColor: '#8A8178',
          }}
        />
      </View>
    </View>
  );
}
