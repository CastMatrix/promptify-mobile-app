import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { View } from 'react-native';

import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

interface ToastContextValue {
  show: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const [message, setMessage] = useState<string | null>(null);

  const show = useCallback((next: string) => {
    setMessage(next);
    setTimeout(
      () => setMessage(current => (current === next ? null : current)),
      3000,
    );
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {message ? (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{
              position: 'absolute',
              left: theme.spacing.lg,
              right: theme.spacing.lg,
              bottom: theme.spacing.xxxl,
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radius.md,
              padding: theme.spacing.lg,
            }}
          >
            <AppText color={theme.colors.onPrimary}>{message}</AppText>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider.');
  }
  return context;
}
