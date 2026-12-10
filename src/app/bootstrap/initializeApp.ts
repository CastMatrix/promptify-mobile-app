import { getEnv } from '../../core/config/appConfig';
import { logAnalyticsEvent } from '../../core/firebase/analytics';
import { refreshRemoteConfig } from '../../core/firebase/remoteConfig';
import {
  refreshFeatureFlags,
  startFeatureFlagSync,
} from '../../core/features/featureFlags';
import { logger } from '../../core/logging/logger';
import { startNetworkMonitor } from '../../core/network/networkMonitor';
import { useAuthStore } from '../../features/auth/store/authStore';

export async function initializeApp(): Promise<void> {
  const env = getEnv();
  logger.info('Starting Promptify', {
    environment: env.APP_ENV,
    api: env.API_BASE_URL,
  });
  await Promise.all([useAuthStore.getState().restore(), refreshFeatureFlags()]);
  startFeatureFlagSync();
  startNetworkMonitor();
  await refreshRemoteConfig();
  await logAnalyticsEvent('app_opened');
}
