import {
  batteryAge,
  batteryBand,
  batteryState,
  isStaleBattery,
  BATTERY_STALE_MS,
} from '../../features/location/model/battery';
import { readBatteryView } from '../../features/location/model/locationParse';

describe('batteryBand', () => {
  it('maps levels onto the four glance bands', () => {
    expect(batteryBand(100)).toBe('healthy');
    expect(batteryBand(80)).toBe('healthy');
    expect(batteryBand(79)).toBe('normal');
    expect(batteryBand(50)).toBe('normal');
    expect(batteryBand(49)).toBe('amber');
    expect(batteryBand(20)).toBe('amber');
    expect(batteryBand(19)).toBe('red');
    expect(batteryBand(0)).toBe('red');
  });
});

describe('batteryState', () => {
  it('calls a full battery full regardless of the plug', () => {
    expect(batteryState(100, true)).toBe('full');
    expect(batteryState(100, false)).toBe('full');
  });

  it('splits charging from discharging below full', () => {
    expect(batteryState(82, true)).toBe('charging');
    expect(batteryState(82, false)).toBe('discharging');
  });
});

describe('isStaleBattery', () => {
  const now = Date.parse('2026-12-12T10:00:00Z');

  it('treats missing timestamps as not stale', () => {
    expect(isStaleBattery(null, now)).toBe(false);
  });

  it('marks check-ins older than the stale window', () => {
    const fresh = new Date(now - 60_000).toISOString();
    const stale = new Date(now - BATTERY_STALE_MS - 60_000).toISOString();
    expect(isStaleBattery(fresh, now)).toBe(false);
    expect(isStaleBattery(stale, now)).toBe(true);
  });
});

describe('readBatteryView', () => {
  it('parses a full viewer-relative payload', () => {
    expect(
      readBatteryView({
        yours: {
          level: 82,
          isCharging: true,
          updatedAt: '2026-12-12T10:00:00Z',
        },
        partner: {
          level: 64,
          isCharging: false,
          updatedAt: '2026-12-12T09:58:00Z',
        },
      }),
    ).toEqual({
      yours: {
        level: 82,
        isCharging: true,
        updatedAt: '2026-12-12T10:00:00Z',
      },
      partner: {
        level: 64,
        isCharging: false,
        updatedAt: '2026-12-12T09:58:00Z',
      },
    });
  });

  it('defaults missing sides and clamps levels into range', () => {
    expect(readBatteryView({})).toEqual({ yours: null, partner: null });
    expect(
      readBatteryView({ yours: { level: 140, isCharging: true } }),
    ).toEqual({
      yours: { level: 100, isCharging: true, updatedAt: null },
      partner: null,
    });
  });

  it('rejects non-object payloads', () => {
    expect(() => readBatteryView('nope')).toThrow();
    expect(() => readBatteryView(null)).toThrow();
  });
});

describe('batteryAge', () => {
  const now = Date.parse('2026-12-12T10:00:00Z');
  const ago = (ms: number) => new Date(now - ms).toISOString();

  it('calls the last few seconds now', () => {
    expect(batteryAge(ago(0), now)).toBe('now');
    expect(batteryAge(ago(4_000), now)).toBe('now');
    expect(batteryAge(ago(-60_000), now)).toBe('now');
    expect(batteryAge(null, now)).toBe('now');
    expect(batteryAge('not-a-date', now)).toBe('now');
  });

  it('compacts seconds, minutes, hours and days', () => {
    expect(batteryAge(ago(5_000), now)).toEqual({ amount: 5, unit: 's' });
    expect(batteryAge(ago(59_000), now)).toEqual({ amount: 59, unit: 's' });
    expect(batteryAge(ago(60_000), now)).toEqual({ amount: 1, unit: 'm' });
    expect(batteryAge(ago(59 * 60_000), now)).toEqual({
      amount: 59,
      unit: 'm',
    });
    expect(batteryAge(ago(60 * 60_000), now)).toEqual({ amount: 1, unit: 'h' });
    expect(batteryAge(ago(23 * 3_600_000), now)).toEqual({
      amount: 23,
      unit: 'h',
    });
    expect(batteryAge(ago(24 * 3_600_000), now)).toEqual({
      amount: 1,
      unit: 'd',
    });
    expect(batteryAge(ago(36 * 3_600_000), now)).toEqual({
      amount: 1,
      unit: 'd',
    });
  });
});
