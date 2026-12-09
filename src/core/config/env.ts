import { z } from 'zod';

import { ConfigurationError } from '../errors/AppError';

const LOCAL_HTTP_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '10.0.2.2',
  '10.0.3.2',
]);

const envSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']),
  API_BASE_URL: z.url(),
  API_TIMEOUT_MS: z.coerce.number().int().positive().max(60_000),
});

export type AppEnvironment = z.infer<typeof envSchema>['APP_ENV'];

export interface AppEnv {
  APP_ENV: AppEnvironment;
  API_BASE_URL: string;
  API_TIMEOUT_MS: number;
}

export function isEmulatorBuild(signals: {
  fingerprint?: string;
  model?: string;
  brand?: string;
  manufacturer?: string;
}): boolean {
  const fingerprint = (signals.fingerprint ?? '').toLowerCase();
  const model = (signals.model ?? '').toLowerCase();
  const brand = (signals.brand ?? '').toLowerCase();
  const manufacturer = (signals.manufacturer ?? '').toLowerCase();
  return (
    fingerprint.includes('generic') ||
    fingerprint.includes('emulator') ||
    fingerprint.includes('ranchu') ||
    fingerprint.includes('goldfish') ||
    fingerprint.includes('/sdk_') ||
    model.includes('sdk_gphone') ||
    model.includes('emulator') ||
    model.includes('android sdk built for') ||
    brand === 'generic' ||
    manufacturer === 'genymotion' ||
    (manufacturer === 'google' && model.startsWith('sdk'))
  );
}

const EMULATOR_ORIGIN =
  /^http:\/\/(10\.0\.2\.2|10\.0\.3\.2)(:\d+)?([/?#].*)?$/i;

/**
 * `10.0.2.2` is the emulator's name for the development machine. A physical
 * phone uses the same host that is already serving Metro.
 */
export function apiBaseUrlForAndroidDevice(
  baseUrl: string,
  options: { emulator: boolean; devServerHost?: string | null },
): string {
  const match = EMULATOR_ORIGIN.exec(baseUrl.trim());
  if (!match) {
    return baseUrl;
  }
  const configuredHost = match[1] ?? '';
  const port = match[2] ?? '';
  const rest = match[3] && match[3] !== '/' ? match[3] : '';
  const serverHost =
    options.devServerHost?.split(':')[0]?.trim().toLowerCase() ?? '';
  let host = configuredHost;
  if (serverHost === '10.0.2.2' || serverHost === '10.0.3.2') {
    host = serverHost;
  } else if (serverHost.length > 0) {
    host = serverHost;
  } else if (!options.emulator) {
    host = 'localhost';
  }
  if (host === configuredHost) {
    return baseUrl;
  }
  return `http://${host}${port}${rest}`;
}

export function isPlaceholderHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.invalid') ||
    hostname.endsWith('.example') ||
    hostname === 'example.com'
  );
}

export function parseEnv(source: Record<string, string | undefined>): AppEnv {
  const parsed = envSchema.safeParse({
    APP_ENV: source.APP_ENV,
    API_BASE_URL: source.API_BASE_URL,
    API_TIMEOUT_MS: source.API_TIMEOUT_MS,
  });

  if (!parsed.success) {
    throw new ConfigurationError(
      'The app environment is incomplete. Check APP_ENV, API_BASE_URL, and API_TIMEOUT_MS.',
    );
  }

  let url: URL;
  try {
    url = new URL(parsed.data.API_BASE_URL);
  } catch {
    throw new ConfigurationError('API_BASE_URL is not a valid URL.');
  }

  if (parsed.data.APP_ENV === 'production') {
    if (url.protocol !== 'https:') {
      throw new ConfigurationError('Production API must use HTTPS.');
    }
    if (isPlaceholderHost(url.hostname) || url.hostname === '10.0.2.2') {
      throw new ConfigurationError(
        'Production API_BASE_URL is still a placeholder. Set the real backend URL before releasing.',
      );
    }
  }

  if (parsed.data.APP_ENV === 'staging' && url.protocol !== 'https:') {
    throw new ConfigurationError('Staging API must use HTTPS.');
  }

  if (
    parsed.data.APP_ENV === 'development' &&
    url.protocol === 'http:' &&
    !LOCAL_HTTP_HOSTS.has(url.hostname)
  ) {
    throw new ConfigurationError(
      'Development HTTP is only allowed for localhost or the Android emulator.',
    );
  }

  return parsed.data;
}
