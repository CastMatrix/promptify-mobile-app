import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useResponsive } from '../../shared/hooks/useResponsive';
import { useTheme } from '../themes/ThemeContext';

type ScreenEdge = 'top' | 'bottom' | 'left' | 'right';

interface ScreenProps extends ViewProps {
  scroll?: boolean;
  edges?: readonly ScreenEdge[];
  backdrop?: ReactNode;
}

export function Screen({
  children,
  scroll = true,
  edges = ['top', 'bottom', 'left', 'right'],
  backdrop,
  style,
  ...props
}: ScreenProps) {
  const theme = useTheme();
  const responsive = useResponsive();
  const content = (
    <View
      style={[
        {
          width: '100%',
          maxWidth: responsive.contentMaxWidth,
          alignSelf: 'center',
          paddingHorizontal: responsive.horizontalPadding,
          paddingVertical: theme.spacing.xl,
          gap: theme.spacing.lg,
          flexGrow: 1,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      edges={edges}
    >
      {backdrop}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
