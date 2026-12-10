export interface ClockSample {
  sentAt: number;
  receivedAt: number;
  serverTime: number;
}

/**
 * Estimates server time minus local time from round trips. The sample with the
 * shortest round trip is the most accurate, so it wins.
 */
export function offsetFromSamples(
  samples: readonly ClockSample[],
): number | null {
  let best: { rtt: number; offset: number } | null = null;
  for (const sample of samples) {
    const rtt = sample.receivedAt - sample.sentAt;
    if (rtt < 0) {
      continue;
    }
    const offset = sample.serverTime - (sample.sentAt + rtt / 2);
    if (!best || rtt < best.rtt) {
      best = { rtt, offset };
    }
  }
  return best ? Math.round(best.offset) : null;
}

let offsetMs = 0;

export function setServerOffset(next: number): void {
  offsetMs = next;
}

/** Both phones schedule playback against this clock so their needles line up. */
export function serverNow(): number {
  return Date.now() + offsetMs;
}
