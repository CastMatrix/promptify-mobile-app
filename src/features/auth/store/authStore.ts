import { create } from 'zustand';

import {
  logoutAllRequest,
  logoutRequest,
} from '../../../core/auth/authManager';
import {
  endSession,
  restoreSession,
  setSessionListener,
  tokenManager,
  type SessionStatus,
} from '../../../core/auth/sessionManager';

async function endServerSession(everywhere: boolean): Promise<void> {
  const accessToken = tokenManager.getAccessToken();
  try {
    if (accessToken && accessToken !== 'local') {
      if (everywhere) {
        await logoutAllRequest(accessToken);
      } else {
        await logoutRequest(accessToken);
      }
    }
  } catch {
    // The phone session still ends when the server cannot be reached.
  }
  await endSession();
}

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
    await endServerSession(false);
    set({ status: 'unauthenticated' });
  },
  logoutEverywhere: async () => {
    await endServerSession(true);
    set({ status: 'unauthenticated' });
  },
}));

setSessionListener(status => {
  useAuthStore.setState({ status });
});
