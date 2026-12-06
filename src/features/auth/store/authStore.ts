import { create } from 'zustand';

import {
  endAllSessions,
  endSession,
  restoreSession,
  setSessionListener,
  type SessionStatus,
} from '../../../core/auth/sessionManager';

interface AuthState {
  status: SessionStatus | 'unknown';
  restore: () => Promise<void>;
  logout: () => Promise<void>;
  logoutEverywhere: () => Promise<void>;
}

export const useAuthStore = create<AuthState>(set => ({
  status: 'unknown',
  restore: async () => {
    const status = await restoreSession();
    set({ status });
  },
  logout: async () => {
    await endSession();
    set({ status: 'unauthenticated' });
  },
  logoutEverywhere: async () => {
    await endAllSessions();
    set({ status: 'unauthenticated' });
  },
}));

setSessionListener(status => {
  useAuthStore.setState({ status });
});
