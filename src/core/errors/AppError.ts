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

export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.userMessage;
  }
  return 'Something went wrong. Try again.';
}
