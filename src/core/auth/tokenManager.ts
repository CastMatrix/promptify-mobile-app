import { ApiContractError } from '../errors/AppError';
import { secureStorage } from '../storage/secureStorage';
import type { TokenPair } from '../api/apiTypes';

export interface TokenStore {
  read(): Promise<TokenPair | null>;
  write(tokens: TokenPair): Promise<void>;
  clear(): Promise<void>;
}

export interface TokenManager {
  load(): Promise<TokenPair | null>;
  getAccessToken(): string | null;
  save(tokens: TokenPair): Promise<void>;
  clear(): Promise<void>;
  refresh(): Promise<TokenPair>;
}

function isTokenPair(value: unknown): value is TokenPair {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.accessToken === 'string' &&
    typeof record.refreshToken === 'string'
  );
}

export function parseStoredSession(raw: string | null): TokenPair | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isTokenPair(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export const keychainTokenStore: TokenStore = {
  async read() {
    return parseStoredSession(await secureStorage.getSession());
  },
  async write(tokens) {
    await secureStorage.setSession(JSON.stringify(tokens));
  },
  async clear() {
    await secureStorage.clearSession();
  },
};

export function createTokenManager(options: {
  store: TokenStore;
  refreshTokens: (refreshToken: string) => Promise<TokenPair>;
}): TokenManager {
  let memory: TokenPair | null = null;
  let inFlight: Promise<TokenPair> | null = null;

  return {
    async load() {
      memory = await options.store.read();
      return memory;
    },
    getAccessToken() {
      return memory?.accessToken ?? null;
    },
    async save(tokens) {
      memory = tokens;
      await options.store.write(tokens);
    },
    async clear() {
      memory = null;
      inFlight = null;
      await options.store.clear();
    },
    refresh() {
      const refreshToken = memory?.refreshToken;
      if (!refreshToken) {
        return Promise.reject(
          new ApiContractError(
            'There is no refresh token to renew the session.',
          ),
        );
      }
      if (!inFlight) {
        inFlight = options
          .refreshTokens(refreshToken)
          .then(async next => {
            memory = next;
            await options.store.write(next);
            return next;
          })
          .finally(() => {
            inFlight = null;
          });
      }
      return inFlight;
    },
  };
}
