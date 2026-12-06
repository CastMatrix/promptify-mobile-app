type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const SENSITIVE_KEY = /token|password|secret|authorization|email|phone|cookie/i;

export function sanitizeForLog(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => sanitizeForLog(item));
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([key, entry]) => [
        key,
        SENSITIVE_KEY.test(key) ? '[redacted]' : sanitizeForLog(entry),
      ],
    );
    return Object.fromEntries(entries);
  }
  return value;
}

function write(level: LogLevel, message: string, details?: unknown): void {
  if (!__DEV__) {
    return;
  }
  const payload = details === undefined ? '' : sanitizeForLog(details);
  const method = level === 'debug' ? 'debug' : level;
  console[method](`[promptify] ${message}`, payload);
}

export const logger = {
  debug(message: string, details?: unknown) {
    write('debug', message, details);
  },
  info(message: string, details?: unknown) {
    write('info', message, details);
  },
  warn(message: string, details?: unknown) {
    write('warn', message, details);
  },
  error(message: string, details?: unknown) {
    write('error', message, details);
  },
};
