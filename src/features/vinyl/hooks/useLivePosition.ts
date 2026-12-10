import { useEffect, useState } from 'react';

import { serverNow } from '../../../core/realtime/serverClock';
import { livePosition } from '../model/playback';
import type { PlaybackState } from '../model/types';

/** The needle position for labels, refreshed a few times a second while playing. */
export function useLivePosition(
  state: PlaybackState | null,
  durationMs: number,
): number {
  const read = () => (state ? livePosition(state, serverNow(), durationMs) : 0);
  const [position, setPosition] = useState(read);

  useEffect(() => {
    const sample = () =>
      setPosition(state ? livePosition(state, serverNow(), durationMs) : 0);
    sample();
    if (state?.status !== 'playing') {
      return undefined;
    }
    const timer = setInterval(sample, 250);
    return () => clearInterval(timer);
  }, [durationMs, state]);

  return position;
}

export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
