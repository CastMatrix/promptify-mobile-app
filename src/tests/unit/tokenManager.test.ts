import {
  createTokenManager,
  type TokenStore,
} from '../../core/auth/tokenManager';
import type { TokenPair } from '../../core/api/apiTypes';

function memoryStore(): TokenStore & { calls: number } {
  let value: TokenPair | null = null;
  return {
    calls: 0,
    async read() {
      return value;
    },
    async write(tokens) {
      value = tokens;
    },
    async clear() {
      value = null;
    },
  };
}

describe('token refresh single flight', () => {
  it('shares one refresh across concurrent callers', async () => {
    let refreshCalls = 0;
    const store = memoryStore();
    const manager = createTokenManager({
      store,
      refreshTokens: async () => {
        refreshCalls += 1;
        await new Promise<void>(resolve => {
          setTimeout(() => resolve(), 20);
        });
        return { accessToken: 'next-access', refreshToken: 'next-refresh' };
      },
    });
    await manager.save({ accessToken: 'access', refreshToken: 'refresh' });

    const results = await Promise.all([
      manager.refresh(),
      manager.refresh(),
      manager.refresh(),
    ]);

    expect(refreshCalls).toBe(1);
    expect(results.every(token => token.accessToken === 'next-access')).toBe(
      true,
    );
    expect(manager.getAccessToken()).toBe('next-access');
  });
});
