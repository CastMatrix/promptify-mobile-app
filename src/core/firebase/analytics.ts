import { logger, sanitizeForLog } from '../logging/logger';
import type { AnalyticsEventName, AnalyticsParams } from './firebaseTypes';

/**
 * Native Firebase Analytics is not linked. Config files from the Firebase
 * console are required before @react-native-firebase/analytics can be added.
 * Events are validated and dropped here so callers stay stable.
 */
export async function logAnalyticsEvent(
  name: AnalyticsEventName,
  params?: AnalyticsParams,
): Promise<void> {
  logger.debug('Analytics event skipped until Firebase is configured', {
    name,
    params: sanitizeForLog(params),
  });
}
