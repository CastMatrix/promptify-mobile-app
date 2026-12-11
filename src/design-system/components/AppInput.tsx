import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  helperText?: string;
}

export function AppInput({
  label,
  error,
  helperText,
  secureTextEntry,
  accessibilityHint,
  ...props
}: AppInputProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const describedBy = error ?? helperText;

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <View
        style={{
          minHeight: Dimensions.inputHeight,
          borderWidth: 1,
          borderColor: error ? theme.colors.error : theme.colors.border,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.inputBackground,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={accessibilityHint ?? describedBy}
          placeholderTextColor={theme.colors.textSecondary}
          secureTextEntry={secureTextEntry ? hidden : false}
          style={[
            theme.typography.body,
            {
              flex: 1,
              color: theme.colors.text,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
              minHeight: Dimensions.inputHeight,
            },
          ]}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              hidden ? t('auth.showPassword') : t('auth.hidePassword')
            }
            onPress={() => setHidden(value => !value)}
            style={{
              paddingHorizontal: theme.spacing.md,
              minHeight: Dimensions.touchTarget,
              justifyContent: 'center',
            }}
          >
            <AppText variant="label" color={theme.colors.accent}>
              {hidden ? t('auth.show') : t('auth.hide')}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {describedBy ? (
        <AppText
          variant="caption"
          color={error ? theme.colors.error : theme.colors.textSecondary}
        >
          {describedBy}
        </AppText>
      ) : null}
    </View>
  );
}
