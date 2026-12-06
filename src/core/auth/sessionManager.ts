import { logoutAllRequest, logoutRequest, refreshSession } from './authManager';
import {
  createTokenManager,
  keychainTokenStore,
  type TokenManager,
} from './tokenManager';

export type SessionStatus = 'authenticated' | 'unauthenticated';

type SessionListener = (status: SessionStatus) => void;

let listener: SessionListener | null = null;

export const tokenManager: TokenManager = createTokenManager({
  store: keychainTokenStore,
  refreshTokens: refreshSession,
});

export function setSessionListener(next: SessionListener): void {
  listener = next;
}

export async function restoreSession(): Promise<SessionStatus> {
  const tokens = await tokenManager.load();
  const status: SessionStatus = tokens ? 'authenticated' : 'unauthenticated';
  listener?.(status);
  return status;
}

export async function establishSession(
  tokens: Parameters<TokenManager['save']>[0],
): Promise<void> {
  await tokenManager.save(tokens);
  listener?.('authenticated');
}

async function clearLocalSession(
  revoke: (accessToken: string | null) => Promise<void>,
): Promise<void> {
  const accessToken = tokenManager.getAccessToken();
  try {
    await revoke(accessToken);
  } catch {
    // Local credentials are still removed when the server cannot be reached.
  }
  await tokenManager.clear();
  listener?.('unauthenticated');
}

export async function endSession(): Promise<void> {
  await clearLocalSession(logoutRequest);
}

export async function endAllSessions(): Promise<void> {
  await clearLocalSession(logoutAllRequest);
}
