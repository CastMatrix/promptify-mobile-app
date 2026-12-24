import { Image, Modal, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import type { WishView } from '../../model/wishlist';
import { categoryTint } from './wishlistUi';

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
            backgroundColor: theme.colors.background,
            borderRadius: theme.radius.xl,
            padding: theme.spacing.xl,
            gap: theme.spacing.lg,
          }}
        >
          <AppText
            variant="caption"
            color={theme.colors.textSecondary}
            style={{ letterSpacing: 1.2 }}
          >
            {t('wishlist.pickTitle')}
          </AppText>
          <AppText variant="title">{t('wishlist.pickSubtitle')}</AppText>
          {wish ? (
            <Animated.View
              key={wish.id}
              entering={reducedMotion ? undefined : FadeIn.duration(220)}
              style={{
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.xl,
                overflow: 'hidden',
              }}
            >
              {wish.coverUrl ? (
                <Image
                  source={{ uri: wish.coverUrl }}
                  style={{ width: '100%', height: 168 }}
                />
              ) : (
                <View
                  style={{
                    height: 88,
                    backgroundColor: categoryTint(theme, wish.category),
                  }}
                />
              )}
              <View
                style={{ padding: theme.spacing.lg, gap: theme.spacing.sm }}
              >
                <AppText variant="title">{wish.title}</AppText>
                {wish.description ? (
                  <AppText color={theme.colors.textSecondary} numberOfLines={3}>
                    {wish.description}
                  </AppText>
                ) : null}
              </View>
            </Animated.View>
          ) : (
            <AppText color={theme.colors.textSecondary}>
              {loading ? t('wishlist.loading') : t('wishlist.pickEmpty')}
            </AppText>
          )}
          {wish ? (
            <>
              <AppButton label={t('wishlist.openWish')} onPress={onOpen} />
              <AppButton
                label={t('wishlist.reroll')}
                variant="ghost"
                onPress={onReroll}
              />
            </>
          ) : (
            <AppButton
              label={t('common.close')}
              variant="outline"
              onPress={onClose}
            />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
