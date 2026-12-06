import { logger } from '../logging/logger';

const SENSITIVE = /token|password|secret|authorization|email|phone/i;

export function sanitizeErrorContext(
  context?: Record<string, string>,
): Record<string, string> | undefined {
  if (!context) {
    return undefined;
  }
  const safe: Record<string, string> = {};
  for (const [key, value] of Object.entries(context)) {
    if (!SENSITIVE.test(key) && !SENSITIVE.test(value)) {
      safe[key] = value.slice(0, 120);
    }
  }
  return safe;
}

export async function recordError(
  error: unknown,
  context?: Record<string, string>,
): Promise<void> {
  const message = error instanceof Error ? error.message : 'Unknown error';
  logger.error(
    'Crash report skipped until Firebase Crashlytics is configured',
    {
      name: error instanceof Error ? error.name : 'Error',
      message,
      context: sanitizeErrorContext(context),
    },
  );
}
