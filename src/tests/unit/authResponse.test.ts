import { parseTokenResponse } from '../../core/auth/authManager';
import { expiresInToTimestamp } from '../../core/api/envelope';

describe('auth response', () => {
  it('reads tokens from the API envelope and expiry duration', () => {
    const now = 1_700_000_000_000;
    expect(expiresInToTimestamp('15m', now)).toBe(now + 15 * 60_000);
    expect(
      parseTokenResponse({
        success: true,
        message: 'Logged in',
        data: {
          accessToken: 'access',
          refreshToken: 'refresh',
          expiresIn: '15m',
          tokenType: 'Bearer',
        },
      }),
    ).toEqual({
      accessToken: 'access',
      refreshToken: 'refresh',
      accessTokenExpiresAt: expect.any(Number),
    });
  });
});
