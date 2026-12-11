import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

interface AppHeaderProps {
  title: string;
  onBack?: () => void;
}

export function AppHeader({ title, onBack }: AppHeaderProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: insets.top,
        minHeight: Dimensions.headerHeight + insets.top,
        paddingHorizontal: theme.spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        backgroundColor: theme.colors.background,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
      }}
    >
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.goBack')}
          onPress={onBack}
          style={{
            minWidth: Dimensions.touchTarget,
            minHeight: Dimensions.touchTarget,
            justifyContent: 'center',
          }}
        >
          <AppText variant="bodyStrong">{t('common.back')}</AppText>
        </Pressable>
      ) : null}
      <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </AppText>
    </View>
  );
}
