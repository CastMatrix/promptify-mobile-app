import { useEffect } from 'react';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { isHapticPattern, playHapticPattern } from '../model/haptics';
import { useCoupleStore } from '../store/useCoupleStore';

export const HAPTIC_RECEIVED_EVENT = 'haptic:received';

/**
 * Listens for haptic pulses from the linked partner and plays them on
 * this phone right away: the store drives the card ripple and caption,
 * the pattern sequence drives the vibration. Unknown payloads are
 * ignored so a stray event can never buzz nonsense.
 */
export function useHapticPulse(): void {
  useEffect(() => {
    const unsubscribe = realtimeClient.on(HAPTIC_RECEIVED_EVENT, payload => {
      const pattern = (payload as { pattern?: unknown } | null)?.pattern;
      if (!isHapticPattern(pattern)) {
        return;
      }
      useCoupleStore.getState().receiveHaptic(pattern);
      playHapticPattern(pattern);
    });
    return unsubscribe;
  }, []);
}
