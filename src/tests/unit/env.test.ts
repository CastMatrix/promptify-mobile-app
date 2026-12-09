import { ConfigurationError } from '../../core/errors/AppError';
import {
  apiBaseUrlForAndroidDevice,
  isEmulatorBuild,
  parseEnv,
} from '../../core/config/env';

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

  it('sends a physical phone to the Metro host and leaves the emulator host alone', () => {
    expect(
      apiBaseUrlForAndroidDevice('http://10.0.2.2:3000', {
        emulator: false,
        devServerHost: 'localhost:8081',
      }),
    ).toBe('http://localhost:3000');
    expect(
      apiBaseUrlForAndroidDevice('http://10.0.2.2:3000', {
        emulator: true,
        devServerHost: '10.0.2.2:8081',
      }),
    ).toBe('http://10.0.2.2:3000');
    expect(
      isEmulatorBuild({
        fingerprint: 'google/sdk_gphone64_arm64/emu64a:17/generic',
        model: 'sdk_gphone64_arm64',
        manufacturer: 'Google',
      }),
    ).toBe(true);
    expect(
      isEmulatorBuild({
        fingerprint: 'OPPO/CPH2649IN/OP5D55L1:17/user',
        model: 'CPH2649',
        brand: 'OPPO',
        manufacturer: 'OPPO',
      }),
    ).toBe(false);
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
