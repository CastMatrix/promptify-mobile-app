import { Platform } from 'react-native';

import { apiClient } from '../api/apiClient';
import { apiContract } from '../api/contracts/endpoints';
import { tokenManager } from '../auth/sessionManager';
import { logger } from '../logging/logger';
import { getPushToken } from './messaging';

/**
 * Tells the server where to send pushes for this phone. Until FCM is configured
 * getPushToken returns null and nothing is sent.
 */
export async function registerPushToken(): Promise<void> {
  const session = tokenManager.getAccessToken();
  if (!session || session === 'local') {
    return;
  }
  const token = await getPushToken();
  if (!token) {
    return;
  }
  try {
    await apiClient.put(apiContract.devices.registerPushToken.path, {
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
    });
  } catch (error) {
    logger.warn('Push token registration failed', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
