import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppIcon, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';

export function WishlistHeader({
  eyebrow,
  title,
  subtitle,
  onClose,
  closeLabel,
  trailing,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  closeLabel?: string;
  trailing?: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          style={{ letterSpacing: 1.4 }}
        >
          {eyebrow}
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {trailing}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeLabel ?? t('common.close')}
            onPress={onClose}
            hitSlop={8}
            style={{
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon
              name="close"
              size="sm"
              color={theme.colors.textSecondary}
            />
          </Pressable>
        </View>
      </View>
      <AppText variant="headline">{title}</AppText>
      {subtitle ? (
        <AppText color={theme.colors.textSecondary}>{subtitle}</AppText>
      ) : null}
    </View>
  );
}
