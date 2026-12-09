import { Platform } from 'react-native';
import Config from 'react-native-config';

import {
  apiBaseUrlForAndroidDevice,
  isEmulatorBuild,
  parseEnv,
  type AppEnv,
} from './env';

export const appConfig = {
  name: 'Promptify',
  version: '1.0.0',
  androidApplicationId: 'com.castmatrix.promptify',
  iosBundleId: 'com.castmatrix.promptify',
  deepLinkScheme: 'promptify',
} as const;

let cachedEnv: AppEnv | null = null;

function runningOnAndroidEmulator(): boolean {
  if (Platform.OS !== 'android') {
    return false;
  }
  const constants = Platform.constants as {
    Fingerprint?: string;
    Model?: string;
    Brand?: string;
    Manufacturer?: string;
    ServerHost?: string;
  };
  return isEmulatorBuild({
    fingerprint: constants.Fingerprint,
    model: constants.Model,
    brand: constants.Brand,
    manufacturer: constants.Manufacturer,
  });
}

function androidDevServerHost(): string | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  const constants = Platform.constants as { ServerHost?: string };
  const host = constants.ServerHost?.trim() ?? '';
  return host.length > 0 ? host : null;
}

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    const parsed = parseEnv({
      APP_ENV: Config.APP_ENV,
      API_BASE_URL: Config.API_BASE_URL,
      API_TIMEOUT_MS: Config.API_TIMEOUT_MS,
    });
    cachedEnv = {
      ...parsed,
      API_BASE_URL:
        Platform.OS === 'android'
          ? apiBaseUrlForAndroidDevice(parsed.API_BASE_URL, {
              emulator: runningOnAndroidEmulator(),
              devServerHost: androidDevServerHost(),
            })
          : parsed.API_BASE_URL,
    };
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

/** Public Spotify client id. The client secret stays on the server. */
export function getSpotifyClientId(): string | null {
  const value = Config.SPOTIFY_CLIENT_ID?.trim() ?? '';
  return value.length > 0 ? value : null;
}
