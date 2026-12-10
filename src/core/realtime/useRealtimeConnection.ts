import { useEffect } from 'react';

import { useFeature } from '../features/featureFlags';
import { registerPushToken } from '../firebase/pushRegistration';
import { realtimeClient } from './socketClient';

/** Keeps one realtime connection open while a signed-in user has the app in front. */
export function useRealtimeConnection(): void {
  const vinylRecords = useFeature('vinylRecords');

  useEffect(() => {
    registerPushToken().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!vinylRecords) {
      return undefined;
    }
    return realtimeClient.acquire();
  }, [vinylRecords]);
}
