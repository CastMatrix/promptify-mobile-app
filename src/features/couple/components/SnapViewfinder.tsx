import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';

export function SnapViewfinder({
  height,
  photoUri,
  onCamera,
  onGallery,
  onClear,
}: {
  height: number;
  photoUri: string | null;
  onCamera: () => void;
  onGallery: () => void;
  onClear: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  if (photoUri) {
    return (
      <View
        style={{
          height,
          borderRadius: theme.radius.xl,
          overflow: 'hidden',
        }}
      >
        <Image
          source={{ uri: photoUri }}
          style={{ flex: 1 }}
          resizeMode="cover"
          accessibilityLabel={t('snapCapture.hint')}
        />
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: theme.spacing.sm,
            padding: theme.spacing.md,
          }}
        >
          <SnapButton
            label={t('snapCapture.retake')}
            onPress={onCamera}
            primary
          />
          <SnapButton
            label={t('snapCapture.choosePhoto')}
            onPress={onGallery}
          />
          <SnapButton label={t('snapCapture.removePhoto')} onPress={onClear} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        height,
        borderRadius: theme.radius.xl,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
      }}
    >
      <AppText variant="body" align="center" color={theme.colors.textSecondary}>
        {t('snapCapture.hint')}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: theme.spacing.sm,
        }}
      >
        <SnapButton
          label={t('snapCapture.takePhoto')}
          onPress={onCamera}
          primary
        />
        <SnapButton label={t('snapCapture.choosePhoto')} onPress={onGallery} />
      </View>
    </View>
  );
}

function SnapButton({
  label,
  onPress,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.sm,
        backgroundColor: primary ? theme.colors.primary : theme.colors.surface,
      }}
    >
      <AppText
        variant="label"
        color={primary ? theme.colors.onPrimary : theme.colors.text}
      >
        {label}
      </AppText>
    </Pressable>
  );
}
