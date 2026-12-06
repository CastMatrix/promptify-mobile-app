import { ConfigurationError } from '../../core/errors/AppError';
import { parseEnv } from '../../core/config/env';

describe('parseEnv', () => {
  it('accepts the emulator development URL', () => {
    expect(
      parseEnv({
        APP_ENV: 'development',
        API_BASE_URL: 'http://10.0.2.2:3000',
        API_TIMEOUT_MS: '15000',
      }).API_BASE_URL,
    ).toBe('http://10.0.2.2:3000');
  });

  it('rejects a production placeholder URL', () => {
    expect(() =>
      parseEnv({
        APP_ENV: 'production',
        API_BASE_URL: 'https://api.promptify.invalid',
        API_TIMEOUT_MS: '15000',
      }),
    ).toThrow(ConfigurationError);
  });

  it('rejects cleartext production URLs', () => {
    expect(() =>
      parseEnv({
        APP_ENV: 'production',
        API_BASE_URL: 'http://api.promptify.com',
        API_TIMEOUT_MS: '15000',
      }),
    ).toThrow(ConfigurationError);
  });
});
