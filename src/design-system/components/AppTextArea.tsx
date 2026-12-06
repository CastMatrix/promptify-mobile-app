import { TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

interface AppTextAreaProps extends Omit<TextInputProps, 'style' | 'multiline'> {
  label: string;
  error?: string;
}

export function AppTextArea({ label, error, ...props }: AppTextAreaProps) {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        multiline
        textAlignVertical="top"
        placeholderTextColor={theme.colors.textSecondary}
        style={[
          theme.typography.body,
          {
            minHeight: 120,
            color: theme.colors.text,
            borderWidth: 1,
            borderColor: error ? theme.colors.error : theme.colors.border,
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.inputBackground,
            padding: theme.spacing.lg,
          },
        ]}
        {...props}
      />
      {error ? (
        <AppText variant="caption" color={theme.colors.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
