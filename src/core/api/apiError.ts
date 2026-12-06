import axios from 'axios';

import { AppError } from '../errors/AppError';
import type { FieldErrors } from './apiTypes';

export class ApiError extends AppError {
  readonly status: number | null;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;
  readonly fieldErrors: FieldErrors;

  constructor(options: {
    code: string;
    userMessage: string;
    status?: number | null;
    isNetworkError?: boolean;
    isTimeout?: boolean;
    fieldErrors?: FieldErrors;
    cause?: unknown;
  }) {
    super(options.code, options.userMessage, { cause: options.cause });
    this.name = 'ApiError';
    this.status = options.status ?? null;
    this.isNetworkError = options.isNetworkError ?? false;
    this.isTimeout = options.isTimeout ?? false;
    this.fieldErrors = options.fieldErrors ?? {};
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function acceptFieldMessage(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const message = value.trim();
  if (message.length === 0 || message.length > 180) {
    return null;
  }
  return message;
}

function fieldNameFromPath(path: string): string | null {
  const parts = path.split('.').filter(part => part.length > 0);
  const name = parts[parts.length - 1];
  if (!name || name === 'body' || name === 'query') {
    return null;
  }
  return name;
}

export function readFieldErrors(data: unknown): FieldErrors {
  if (!isRecord(data)) {
    return {};
  }
  const fields: FieldErrors = {};
  if (isRecord(data.fields)) {
    for (const [key, value] of Object.entries(data.fields)) {
      const message = acceptFieldMessage(value);
      if (message) {
        fields[key] = message;
      }
    }
  }
  const details = isRecord(data.error) ? data.error.details : undefined;
  if (!Array.isArray(details)) {
    return fields;
  }
  for (const item of details) {
    if (!isRecord(item) || typeof item.path !== 'string') {
      continue;
    }
    const name = fieldNameFromPath(item.path);
    const message = acceptFieldMessage(item.message);
    if (name && message && fields[name] === undefined) {
      fields[name] = message;
    }
  }
  return fields;
}

function readServerMessage(data: unknown): string | null {
  if (!isRecord(data)) {
    return null;
  }
  return acceptFieldMessage(data.message);
}

function readServerCode(data: unknown): string | null {
  if (!isRecord(data) || !isRecord(data.error)) {
    return null;
  }
  const code = data.error.code;
  if (typeof code !== 'string' || !/^[A-Z0-9_]{1,64}$/.test(code)) {
    return null;
  }
  return code;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_CANCELED') {
      return new ApiError({
        code: 'cancelled',
        userMessage: 'The request was cancelled.',
        cause: error,
      });
    }
    if (error.code === 'ECONNABORTED') {
      return new ApiError({
        code: 'timeout',
        userMessage: 'The request timed out. Try again.',
        isTimeout: true,
        cause: error,
      });
    }
    if (!error.response) {
      return new ApiError({
        code: 'network',
        userMessage:
          'You appear to be offline. Check your connection and try again.',
        isNetworkError: true,
        cause: error,
      });
    }

    const status = error.response.status;
    const fieldErrors = readFieldErrors(error.response.data);
    const message =
      readServerMessage(error.response.data) ?? messageForStatus(status);
    return new ApiError({
      code: readServerCode(error.response.data) ?? `http_${status}`,
      userMessage: message,
      status,
      fieldErrors,
      cause: error,
    });
  }

  return new ApiError({
    code: 'unknown',
    userMessage: 'Something went wrong. Try again.',
    cause: error,
  });
}

function messageForStatus(status: number): string {
  if (status === 401) {
    return 'Those credentials were not accepted.';
  }
  if (status === 403) {
    return "You don't have access to that.";
  }
  if (status === 404) {
    return "We couldn't find that.";
  }
  if (status === 408) {
    return 'The request timed out. Try again.';
  }
  if (status === 409) {
    return 'That information is already in use.';
  }
  if (status === 422 || status === 400) {
    return "Some of the information isn't valid.";
  }
  if (status === 429) {
    return 'Too many attempts. Wait a moment and try again.';
  }
  if (status >= 500) {
    return 'Something went wrong on our side. Try again shortly.';
  }
  return 'Something went wrong. Try again.';
}
