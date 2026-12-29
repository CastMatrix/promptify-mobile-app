import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import type { WishView } from '../../model/wishlist';
import { HAND_BOLD } from '../moments/momentUi';
import { PressScale } from '../moments/motion';
import { DreamCategoryArt } from './DreamCategoryArt';
import { Moon } from './DreamSky';

export function RandomDreamReveal({
  visible,
  wish,
  loading,
  onClose,
  onOpen,
  onReroll,
}: {
  visible: boolean;
  wish: WishView | null;
  loading: boolean;
  onClose: () => void;
  onOpen: () => void;
  onReroll: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: theme.colors.overlay,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        }}
      >
        <Pressable
          onPress={() => undefined}
          style={{
            borderRadius: 28,
            overflow: 'hidden',
            backgroundColor: '#3B2B73',
            padding: theme.spacing.xl,
            gap: theme.spacing.lg,
          }}
        >
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {/* Keyed so the gradient is drawn again when the card grows. */}
            <Svg key={wish?.id ?? 'empty'} width="100%" height="100%">
              <Defs>
                <LinearGradient id="revealNight" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#1C1747" />
                  <Stop offset="1" stopColor="#6A459F" />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#revealNight)" />
            </Svg>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Moon size={72} />
            <AppText variant="caption" align="center" color="#FFE9C9">
              {t('wishlist.pickTitle')}
            </AppText>
            <AppText variant="title" align="center" color="#FFFFFF">
              {t('wishlist.pickSubtitle')}
            </AppText>
          </View>
          {wish ? (
            <Animated.View
              key={wish.id}
              entering={
                reducedMotion
                  ? FadeIn.duration(150)
                  : ZoomIn.springify().damping(14)
              }
              style={{ alignItems: 'center' }}
            >
              <View
                style={{
                  width: '86%',
                  padding: 10,
                  paddingBottom: 16,
                  borderRadius: 6,
                  backgroundColor: '#FFFDF8',
                  transform: [{ rotate: '-2deg' }],
                }}
              >
                {wish.coverUrl ? (
                  <Image
                    source={{ uri: wish.coverUrl }}
                    style={{ width: '100%', height: 176, borderRadius: 3 }}
                  />
                ) : (
                  <DreamCategoryArt category={wish.category} height={150} />
                )}
                <AppText
                  align="center"
                  color="#2C2420"
                  numberOfLines={2}
                  style={{
                    fontFamily: HAND_BOLD,
                    fontWeight: 'normal',
                    fontSize: 30,
                    lineHeight: 34,
                    paddingTop: 10,
                  }}
                >
                  {wish.title}
                </AppText>
                {wish.description ? (
                  <AppText
                    variant="caption"
                    align="center"
                    color="#7A6A60"
                    numberOfLines={3}
                  >
                    {wish.description}
                  </AppText>
                ) : null}
              </View>
            </Animated.View>
          ) : (
            <AppText align="center" color="#FFFFFF">
              {loading ? t('wishlist.loading') : t('wishlist.pickEmpty')}
            </AppText>
          )}
          {wish ? (
            <AppButton label={t('wishlist.openWish')} onPress={onOpen} />
          ) : null}
          <PressScale
            disabled={loading}
            onPress={wish ? onReroll : onClose}
            style={{ alignItems: 'center', paddingVertical: 10 }}
          >
            <AppText variant="label" color="#FFFFFF">
              {wish ? t('wishlist.reroll') : t('common.close')}
            </AppText>
          </PressScale>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
