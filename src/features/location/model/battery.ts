/** How a battery level reads at a glance. */
export type BatteryBand = 'healthy' | 'normal' | 'amber' | 'red';

export function batteryBand(level: number): BatteryBand {
  if (level >= 80) {
    return 'healthy';
  }
  if (level >= 50) {
    return 'normal';
  }
  if (level >= 20) {
    return 'amber';
  }
  return 'red';
}

export type BatteryState = 'full' | 'charging' | 'discharging';

export function batteryState(level: number, isCharging: boolean): BatteryState {
  if (level >= 100) {
    return 'full';
  }
  return isCharging ? 'charging' : 'discharging';
}

/** Check-ins older than this are presented as last known instead of fresh. */
export const BATTERY_STALE_MS = 15 * 60_000;

export function isStaleBattery(
  updatedAtIso: string | null,
  nowMs: number,
): boolean {
  if (!updatedAtIso) {
    return false;
  }
  const time = Date.parse(updatedAtIso);
  return Number.isFinite(time) && nowMs - time > BATTERY_STALE_MS;
}

/** Compact check-in age: "58s", "15m", "2h", "3d" — or "now" within 5 seconds. */
export type BatteryAge =
  | { amount: number; unit: 's' | 'm' | 'h' | 'd' }
  | 'now';

export function batteryAge(
  updatedAtIso: string | null,
  nowMs: number,
): BatteryAge {
  if (!updatedAtIso) {
    return 'now';
  }
  const time = Date.parse(updatedAtIso);
  if (!Number.isFinite(time)) {
    return 'now';
  }
  const seconds = Math.floor((nowMs - time) / 1000);
  if (seconds < 5) {
    return 'now';
  }
  if (seconds < 60) {
    return { amount: seconds, unit: 's' };
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return { amount: minutes, unit: 'm' };
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return { amount: hours, unit: 'h' };
  }
  return { amount: Math.floor(hours / 24), unit: 'd' };
}
