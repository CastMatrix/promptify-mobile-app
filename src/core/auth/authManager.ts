import axios from 'axios';

import { apiContract } from '../api/contracts/endpoints';
import {
  expiresInToTimestamp,
  isRecord,
  readSuccessData,
} from '../api/envelope';
import type { TokenPair } from '../api/apiTypes';
import { getEnv } from '../config/appConfig';
import { toApiError } from '../api/apiError';
import { ApiContractError, AppError } from '../errors/AppError';

/**
 * Dedicated client so a failed refresh cannot re-enter the refresh interceptor.
 */
const refreshClient = axios.create();

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterDetails extends LoginCredentials {
  name: string;
}

function requireEndpoint(
  name: string,
  endpoint: { confirmed: boolean; path: string },
): string {
  if (!endpoint.confirmed || endpoint.path.trim().length === 0) {
    throw new ApiContractError(
      'This authentication API is not connected yet. Confirm the Node.js routes before using it.',
    );
  }
  return endpoint.path;
}

export function parseTokenResponse(payload: unknown): TokenPair {
  const data = readSuccessData(payload);
  if (
    !isRecord(data) ||
    typeof data.accessToken !== 'string' ||
    typeof data.refreshToken !== 'string'
  ) {
    throw new ApiContractError(
      'The authentication response did not include access and refresh tokens.',
    );
  }
  const expiresAt =
    typeof data.expiresIn === 'string'
      ? expiresInToTimestamp(data.expiresIn)
      : undefined;
  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    ...(expiresAt !== undefined ? { accessTokenExpiresAt: expiresAt } : {}),
  };
}

export async function login(credentials: LoginCredentials): Promise<TokenPair> {
  const path = requireEndpoint('auth.login', apiContract.auth.login);
  const env = getEnv();
  try {
    const response = await axios.post(
      path,
      { email: credentials.email, password: credentials.password },
      { baseURL: env.API_BASE_URL, timeout: env.API_TIMEOUT_MS },
    );
    return parseTokenResponse(response.data);
  } catch (error) {
    throw error instanceof AppError ? error : toApiError(error);
  }
}

export async function register(details: RegisterDetails): Promise<TokenPair> {
  const path = requireEndpoint('auth.register', apiContract.auth.register);
  const env = getEnv();
  try {
    const response = await axios.post(
      path,
      { name: details.name, email: details.email, password: details.password },
      { baseURL: env.API_BASE_URL, timeout: env.API_TIMEOUT_MS },
    );
    return parseTokenResponse(response.data);
  } catch (error) {
    throw error instanceof AppError ? error : toApiError(error);
  }
}

export async function refreshSession(refreshToken: string): Promise<TokenPair> {
  const path = requireEndpoint('auth.refresh', apiContract.auth.refresh);
  const env = getEnv();
  try {
    const response = await refreshClient.post(
      path,
      { refreshToken },
      { baseURL: env.API_BASE_URL, timeout: env.API_TIMEOUT_MS },
    );
    return parseTokenResponse(response.data);
  } catch (error) {
    throw error instanceof AppError ? error : toApiError(error);
  }
}

async function postWithAccessToken(
  path: string,
  accessToken: string | null,
): Promise<void> {
  if (!accessToken) {
    return;
  }
  const env = getEnv();
  await axios.post(
    path,
    {},
    {
      baseURL: env.API_BASE_URL,
      timeout: env.API_TIMEOUT_MS,
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
}

export async function logoutRequest(accessToken: string | null): Promise<void> {
  const endpoint = apiContract.auth.logout;
  if (!endpoint.confirmed || endpoint.path.trim().length === 0) {
    return;
  }
  await postWithAccessToken(endpoint.path, accessToken);
}

export async function logoutAllRequest(
  accessToken: string | null,
): Promise<void> {
  const endpoint = apiContract.auth.logoutAll;
  if (!endpoint.confirmed || endpoint.path.trim().length === 0) {
    return;
  }
  await postWithAccessToken(endpoint.path, accessToken);
}
