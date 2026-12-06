import type { ReactNode } from 'react';
import { StatusBar, View, useColorScheme } from 'react-native';

import { ThemeProvider as DesignThemeProvider } from '../../design-system/themes/ThemeContext';
import { darkTheme, lightTheme } from '../../design-system/themes';
import { usePreferencesStore } from '../../features/settings/store/preferencesStore';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = usePreferencesStore(state => state.theme);
  const system = useColorScheme();
  const mode =
    preference === 'system'
      ? system === 'dark'
        ? 'dark'
        : 'light'
      : preference;
  const theme = mode === 'dark' ? darkTheme : lightTheme;

  return (
    <DesignThemeProvider theme={theme}>
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        {children}
      </View>
    </DesignThemeProvider>
  );
}
