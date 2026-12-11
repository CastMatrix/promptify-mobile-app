import i18n from '../../localization/i18n';

export class AppError extends Error {
  readonly code: string;
  readonly userMessage: string;

  constructor(
    code: string,
    userMessage: string,
    options?: { cause?: unknown },
  ) {
    super(userMessage);
    this.name = 'AppError';
    this.code = code;
    this.userMessage = userMessage;
    if (options?.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}

export class ConfigurationError extends AppError {
  constructor(userMessage: string) {
    super('configuration', userMessage);
    this.name = 'ConfigurationError';
  }
}

export class ApiContractError extends AppError {
  constructor(userMessage: string) {
    super('api_contract', userMessage);
    this.name = 'ApiContractError';
  }
}

export class StorageError extends AppError {
  constructor(userMessage: string, cause?: unknown) {
    super('storage', userMessage, { cause });
    this.name = 'StorageError';
  }
}

/**
 * Localized message for display. Known error codes resolve through
 * translation files (`errors.<code>`); anything else falls back to
 * the message carried by the error (server/throw-site copy).
 */
export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) {
    return i18n.t(`errors.${error.code}`, {
      defaultValue: error.userMessage,
    });
  }
  return i18n.t('errors.generic');
}
