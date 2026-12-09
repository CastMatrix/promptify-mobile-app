import type { TokenPair } from '../api/apiTypes';
import { refreshSession } from './authManager';
import {
  createTokenManager,
  keychainTokenStore,
  type TokenManager,
} from './tokenManager';

export type SessionStatus = 'authenticated' | 'unauthenticated';

type SessionListener = (status: SessionStatus) => void;

let listener: SessionListener | null = null;

const localSession: TokenPair = {
  accessToken: 'local',
  refreshToken: 'local',
};

export const tokenManager: TokenManager = createTokenManager({
  store: keychainTokenStore,
  refreshTokens: refreshToken => refreshSession(refreshToken),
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

export async function startLocalSession(): Promise<void> {
  await establishSession(localSession);
}

export async function endSession(): Promise<void> {
  await tokenManager.clear();
  listener?.('unauthenticated');
}

export async function endAllSessions(): Promise<void> {
  await endSession();
}
