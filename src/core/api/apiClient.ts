import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { getEnv } from '../config/appConfig';
import { endSession, tokenManager } from '../auth/sessionManager';
import { logger, sanitizeForLog } from '../logging/logger';
import { toApiError } from './apiError';

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient = axios.create({
  headers: { Accept: 'application/json' },
});

apiClient.interceptors.request.use(config => {
  const env = getEnv();
  config.baseURL = env.API_BASE_URL;
  config.timeout = config.timeout ?? env.API_TIMEOUT_MS;
  const token = tokenManager.getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  if (__DEV__) {
    logger.debug('API request', {
      method: config.method,
      url: config.url,
      headers: sanitizeForLog(config.headers),
    });
  }
  return config;
});

apiClient.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    if (error.response?.status === 401 && config && !config._retry) {
      config._retry = true;
      try {
        const next = await tokenManager.refresh();
        config.headers.set('Authorization', `Bearer ${next.accessToken}`);
        return apiClient.request(config);
      } catch (refreshError) {
        await endSession();
        return Promise.reject(toApiError(refreshError));
      }
    }
    if (__DEV__) {
      logger.warn('API response error', {
        status: error.response?.status,
        code: error.code,
        message: error.message,
        baseURL: config?.baseURL,
        url: config?.url,
      });
    }
    return Promise.reject(toApiError(error));
  },
);

export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

export async function uploadMultipart(
  path: string,
  file: UploadFile,
  fieldName = 'file',
  signal?: AbortSignal,
) {
  const body = new FormData();
  body.append(fieldName, {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);
  return apiClient.post(path, body, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal,
  });
}

export async function downloadBinary(
  path: string,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const response = await apiClient.get<ArrayBuffer>(path, {
    responseType: 'arraybuffer',
    signal,
  });
  return response.data;
}
