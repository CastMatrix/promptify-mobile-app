import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type ViewStyle,
} from 'react-native';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

export function AppButton({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = true,
  accessibilityLabel,
  ...props
}: AppButtonProps) {
  const theme = useTheme();
  const inactive = disabled || loading;
  const height = Dimensions.buttonHeight[size];
  const palette = colorsFor(variant, theme.colors, inactive);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      style={({ pressed }) => [
        {
          minHeight: height,
          paddingHorizontal: theme.spacing.lg,
          borderRadius: theme.radius.xl,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          backgroundColor:
            pressed && !inactive ? palette.pressed : palette.background,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: palette.border,
          opacity: inactive ? 0.7 : 1,
        } satisfies ViewStyle,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={palette.label} />
      ) : (
        // Full width, or Android can measure the label too narrow and wrap it.
        <AppText
          variant="button"
          align="center"
          color={palette.label}
          style={fullWidth ? { alignSelf: 'stretch' } : undefined}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

function colorsFor(
  variant: ButtonVariant,
  colors: ReturnType<typeof useTheme>['colors'],
  inactive: boolean,
) {
  if (inactive) {
    return {
      background: colors.disabled,
      pressed: colors.disabled,
      label: colors.onDisabled,
      border: colors.disabled,
    };
  }
  switch (variant) {
    case 'secondary':
      return {
        background: colors.secondary,
        pressed: colors.primaryPressed,
        label: colors.onSecondary,
        border: colors.secondary,
      };
    case 'outline':
      return {
        background: 'transparent',
        pressed: colors.surface,
        label: colors.text,
        border: colors.border,
      };
    case 'ghost':
      return {
        background: 'transparent',
        pressed: colors.surface,
        label: colors.text,
        border: 'transparent',
      };
    case 'danger':
      return {
        background: colors.danger,
        pressed: colors.error,
        label: colors.onDanger,
        border: colors.danger,
      };
    default:
      return {
        background: colors.primary,
        pressed: colors.primaryPressed,
        label: colors.onPrimary,
        border: colors.primary,
      };
  }
}
