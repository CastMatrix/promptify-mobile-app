import Config from 'react-native-config';

import { parseEnv, type AppEnv } from './env';

export const appConfig = {
  name: 'Promptify',
  version: '1.0.0',
  androidApplicationId: 'com.castmatrix.promptify',
  iosBundleId: 'com.castmatrix.promptify',
  deepLinkScheme: 'promptify',
} as const;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv({
      APP_ENV: Config.APP_ENV,
      API_BASE_URL: Config.API_BASE_URL,
      API_TIMEOUT_MS: Config.API_TIMEOUT_MS,
    });
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
