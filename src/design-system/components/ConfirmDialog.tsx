import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../themes/ThemeContext';
import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { AppModal } from './overlays';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Renders the confirm button in the danger style for irreversible actions. */
  destructive?: boolean;
}

interface ConfirmContextValue {
  /**
   * Shows the shared confirmation dialog and resolves true only when the
   * user taps the confirm button. Backdrop taps, Android back, and a newer
   * request all resolve false, so callers can simply bail out.
   */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  const confirm = useCallback((next: ConfirmOptions) => {
    resolver.current?.(false);
    setOptions(next);
    return new Promise<boolean>(resolve => {
      resolver.current = resolve;
    });
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <AppModal
        visible={options !== null}
        title={options?.title ?? ''}
        onClose={() => settle(false)}
      >
        {options ? (
          <View style={{ gap: theme.spacing.lg }}>
            {options.message ? (
              <AppText variant="body" color={theme.colors.textSecondary}>
                {options.message}
              </AppText>
            ) : null}
            <View
              style={{
                flexDirection: 'row',
                gap: theme.spacing.md,
              }}
            >
              <View style={{ flex: 1 }}>
                <AppButton
                  label={options.cancelLabel ?? t('common.cancel')}
                  variant="outline"
                  onPress={() => settle(false)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={options.confirmLabel ?? t('common.confirm')}
                  variant={options.destructive ? 'danger' : 'primary'}
                  onPress={() => settle(true)}
                />
              </View>
            </View>
          </View>
        ) : null}
      </AppModal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within ConfirmProvider.');
  }
  return context;
}
