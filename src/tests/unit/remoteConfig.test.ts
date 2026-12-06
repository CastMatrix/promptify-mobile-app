import { isVersionLower } from '../../core/firebase/remoteConfig';
import { resolveNotificationRoute } from '../../core/firebase/messaging';
import { sanitizeForLog } from '../../core/logging/logger';

describe('safety helpers', () => {
  it('compares versions numerically', () => {
    expect(isVersionLower('1.0.0', '1.2.0')).toBe(true);
    expect(isVersionLower('1.2.0', '1.2.0')).toBe(false);
    expect(isVersionLower('2.0.0', '1.9.0')).toBe(false);
  });

  it('accepts only known notification routes', () => {
    expect(resolveNotificationRoute({ route: 'Profile' })).toBe('Profile');
    expect(
      resolveNotificationRoute({ route: 'https://evil.example' }),
    ).toBeNull();
  });

  it('redacts sensitive log fields', () => {
    expect(sanitizeForLog({ accessToken: 'secret', screen: 'home' })).toEqual({
      accessToken: '[redacted]',
      screen: 'home',
    });
  });
});
