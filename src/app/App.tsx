import { useEffect } from 'react';
import { create } from 'zustand';

import { AppErrorState, AppLoader } from '../design-system/components';
import { toUserMessage } from '../core/errors/AppError';
import { ErrorBoundary } from '../core/errors/ErrorBoundary';
import { AppProviders } from './providers/AppProviders';
import { initializeApp } from './bootstrap/initializeApp';
import { useHomeWidgetSync } from '../features/couple/widget/syncHomeWidget';
import { RootNavigator } from './navigation/RootNavigator';

type BootstrapStatus = 'idle' | 'loading' | 'ready' | 'error';

interface BootstrapState {
  status: BootstrapStatus;
  message: string | null;
  start: () => Promise<void>;
}

const useBootstrapStore = create<BootstrapState>((set, get) => ({
  status: 'idle',
  message: null,
  start: async () => {
    const current = get().status;
    if (current === 'loading' || current === 'ready') {
      return;
    }
    set({ status: 'loading', message: null });
    try {
      await initializeApp();
      set({ status: 'ready' });
    } catch (error) {
      set({ status: 'error', message: toUserMessage(error) });
    }
  },
}));

function AppGate() {
  const status = useBootstrapStore(state => state.status);
  const message = useBootstrapStore(state => state.message);
  const start = useBootstrapStore(state => state.start);

  useEffect(() => {
    void start();
  }, [start]);
  useHomeWidgetSync();

  if (status === 'error') {
    return (
      <AppErrorState
        title="Promptify cannot start"
        message={
          message ?? 'Check the environment configuration and try again.'
        }
        onAction={() => {
          useBootstrapStore.setState({ status: 'idle' });
          void start();
        }}
      />
    );
  }

  if (status !== 'ready') {
    return <AppLoader label="Starting Promptify" />;
  }

  return <RootNavigator />;
}

export default function App() {
  return (
    <AppProviders>
      <ErrorBoundary>
        <AppGate />
      </ErrorBoundary>
    </AppProviders>
  );
}
