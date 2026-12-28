import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Video from 'react-native-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  AppButton,
  AppIcon,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { reliveFrames, type MomentViewItem } from '../../model/moment';
import { CategoryArt } from './CategoryArt';
import { BeatingHeart, HeartBurst } from './motion';
import { HAND_BOLD } from './momentUi';

const THEME = require('../../assets/audio/relive_theme.wav');
const FRAME_MS = 4600;

/** Plays a moment back: photos in turn, the story line by line, a last word. */
export function ReliveMoment({
  moment,
  partner,
  onClose,
}: {
  moment: MomentViewItem;
  partner: string;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const frames = useMemo(() => reliveFrames(moment), [moment]);
  const [index, setIndex] = useState(0);
  const [sound, setSound] = useState(false);
  const ended = index >= frames.length;
  const frame = frames[Math.min(index, frames.length - 1)]!;

  useEffect(() => {
    if (ended) {
      return;
    }
    const timer = setTimeout(() => setIndex(current => current + 1), FRAME_MS);
    return () => clearTimeout(timer);
  }, [ended, index]);

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: '#17101F' }}>
        <Backdrop
          key={frame.photo ?? 'art'}
          photo={frame.photo}
          moment={moment}
          still={reducedMotion}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: ended
                ? 'rgba(23,16,31,0.78)'
                : 'rgba(23,16,31,0.38)',
            },
          ]}
        />
        <Video
          source={THEME}
          paused={!sound}
          repeat
          volume={0.45}
          playInBackground={false}
          style={{ width: 0, height: 0 }}
          onError={() => setSound(false)}
        />

        {ended ? (
          <Animated.View
            entering={reducedMotion ? undefined : FadeIn.duration(900)}
            style={{
              flex: 1,
              justifyContent: 'center',
              padding: theme.spacing.xxxl,
              gap: theme.spacing.xl,
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <BeatingHeart size={54} />
            </View>
            <AppText
              color="#FFFFFF"
              align="center"
              style={{ fontFamily: HAND_BOLD, fontSize: 36, lineHeight: 42 }}
            >
              {t('specialMoment.relive.closing', { partner })}
            </AppText>
            <AppButton
              label={t('specialMoment.relive.again')}
              onPress={() => setIndex(0)}
            />
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <AppText variant="button" color="#FFFFFF" align="center">
                {t('common.close')}
              </AppText>
            </Pressable>
            <HeartBurst trigger={1} />
          </Animated.View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('specialMoment.relive.next')}
            onPress={() => setIndex(current => current + 1)}
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              padding: theme.spacing.xxl,
              paddingBottom: insets.bottom + 56,
              gap: theme.spacing.sm,
            }}
          >
            {index === 0 ? (
              <Animated.View
                entering={reducedMotion ? undefined : FadeInDown.duration(700)}
              >
                <AppText variant="label" color="#FFE3EC">
                  {moment.title}
                </AppText>
              </Animated.View>
            ) : null}
            {frame.line || index === 0 ? (
              <Animated.View
                key={frame.line ?? 'title'}
                entering={
                  reducedMotion
                    ? undefined
                    : FadeInDown.delay(350).duration(800)
                }
              >
                <AppText
                  color="#FFFFFF"
                  style={{
                    fontFamily: HAND_BOLD,
                    fontSize: 34,
                    lineHeight: 40,
                    textShadowColor: 'rgba(0,0,0,0.5)',
                    textShadowRadius: 8,
                  }}
                >
                  {frame.line ?? moment.title}
                </AppText>
              </Animated.View>
            ) : null}
          </Pressable>
        )}

        <View
          style={{
            position: 'absolute',
            top: insets.top + theme.spacing.sm,
            left: theme.spacing.lg,
            right: theme.spacing.lg,
            gap: theme.spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {frames.map((_, position) => (
              <View
                key={position}
                style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor:
                    position <= index ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
                }}
              />
            ))}
          </View>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: sound }}
              accessibilityLabel={t('specialMoment.relive.music')}
              onPress={() => setSound(current => !current)}
              style={{
                minHeight: 44,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                backgroundColor: sound
                  ? theme.colors.primary
                  : 'rgba(0,0,0,0.35)',
              }}
            >
              <AppIcon name="mixtape" size="sm" color="#FFFFFF" filled />
              <AppText variant="caption" color="#FFFFFF">
                {t(
                  sound
                    ? 'specialMoment.relive.musicOn'
                    : 'specialMoment.relive.musicOff',
                )}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(0,0,0,0.35)',
              }}
            >
              <AppIcon name="close" color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Slow drift towards the photo while it is on screen. */
function Backdrop({
  photo,
  moment,
  still,
}: {
  photo: string | null;
  moment: MomentViewItem;
  still: boolean;
}) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!still) {
      scale.value = withTiming(1.14, {
        duration: FRAME_MS * 2,
        easing: Easing.out(Easing.quad),
      });
    }
  }, [scale, still]);
  const drift = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View
      entering={still ? undefined : FadeIn.duration(900)}
      exiting={still ? undefined : FadeOut.duration(900)}
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
    >
      {photo ? (
        <Animated.Image
          source={{ uri: photo }}
          accessibilityLabel={moment.title}
          resizeMode="cover"
          style={[{ width: '100%', height: '100%' }, drift]}
        />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <CategoryArt category={moment.category} height={420} />
        </View>
      )}
    </Animated.View>
  );
}
