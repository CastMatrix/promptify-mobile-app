import { logger } from '../logging/logger';
import { remoteConfigDefaults, type RemoteConfigValues } from './firebaseTypes';

let current: RemoteConfigValues = { ...remoteConfigDefaults };

export function getRemoteConfigValues(): RemoteConfigValues {
  return current;
}

export function isVersionLower(
  currentVersion: string,
  minimumVersion: string,
): boolean {
  const toParts = (value: string) =>
    value.split('.').map(part => {
      const parsed = Number.parseInt(part, 10);
      return Number.isFinite(parsed) ? parsed : 0;
    });
  const currentParts = toParts(currentVersion);
  const minimumParts = toParts(minimumVersion);
  const length = Math.max(currentParts.length, minimumParts.length);
  for (let index = 0; index < length; index += 1) {
    const currentPart = currentParts[index] ?? 0;
    const minimumPart = minimumParts[index] ?? 0;
    if (currentPart < minimumPart) {
      return true;
    }
    if (currentPart > minimumPart) {
      return false;
    }
  }
  return false;
}

export async function refreshRemoteConfig(): Promise<RemoteConfigValues> {
  logger.info(
    'Remote Config is using built-in defaults until Firebase is configured.',
  );
  current = { ...remoteConfigDefaults };
  return current;
}
