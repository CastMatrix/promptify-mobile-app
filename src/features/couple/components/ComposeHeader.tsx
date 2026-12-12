import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { PlayTileIcon } from './PlayTileIcon';

/**
 * Shared header for the Today compose screens (Draw, Snap, Set Mood):
 * a frosted back circle, the mode title, and an optional purple send
 * circle (Snap sends from its composer bar instead).
 */
export function ComposeHeader({
  title,
  onBack,
  onSend,
  sendLabel,
  showClose = true,
}: {
  title: string;
  onBack: () => void;
  onSend?: () => void;
  sendLabel?: string;
  showClose?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const pageDark = theme.mode === 'dark';
  const glassBg = pageDark ? 'rgba(12,16,28,0.38)' : 'rgba(255,255,255,0.55)';
  const glassBorder = pageDark
    ? 'rgba(255,255,255,0.18)'
    : 'rgba(255,255,255,0.7)';
  const ink = pageDark ? '#FAF7F2' : '#2C2420';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingHorizontal: responsive.horizontalPadding,
        paddingTop: theme.spacing.md,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={onBack}
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: glassBg,
          borderWidth: 1,
          borderColor: glassBorder,
        }}
      >
        <AppText variant="title" color={ink}>
          {'←'}
        </AppText>
      </Pressable>
      <AppText
        variant="title"
        color={theme.colors.text}
        style={{ flex: 1 }}
        numberOfLines={1}
      >
        {title}
      </AppText>
      {onSend ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sendLabel}
          onPress={onSend}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.primary,
          }}
        >
          <PlayTileIcon name="send" size={20} color={theme.colors.onPrimary} />
        </Pressable>
      ) : null}
      {showClose ? (
        <AppButton
          label={t('common.close')}
          variant="ghost"
          fullWidth={false}
          onPress={onBack}
        />
      ) : null}
    </View>
  );
}
