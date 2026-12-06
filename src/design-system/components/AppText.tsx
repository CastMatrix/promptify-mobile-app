import { Text, type TextProps, type TextStyle } from 'react-native';

import type { TextVariant } from '../tokens/typography';
import { useTheme } from '../themes/ThemeContext';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
}

export function AppText({
  variant = 'body',
  color,
  align,
  style,
  maxFontSizeMultiplier = 1.4,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  const token = theme.typography[variant];

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        token,
        { color: color ?? theme.colors.text, textAlign: align },
        style,
      ]}
      {...props}
    />
  );
}
