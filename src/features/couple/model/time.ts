export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  ended: boolean;
}

export function countdownParts(
  target: number,
  now = Date.now(),
): CountdownParts {
  const remaining = target - now;
  if (remaining <= 0) {
    return { days: 0, hours: 0, minutes: 0, ended: true };
  }
  return {
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor((remaining % 86_400_000) / 3_600_000),
    minutes: Math.floor((remaining % 3_600_000) / 60_000),
    ended: false,
  };
}

export function padTime(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatMemoryDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export function mergeDateKeepingTime(previous: number, nextDate: Date): number {
  const merged = new Date(nextDate);
  const prior = new Date(previous);
  merged.setHours(prior.getHours(), prior.getMinutes(), 0, 0);
  return merged.getTime();
}
