import {
  formatDistanceKm,
  haversineMeters,
  isStaleLocation,
  lastUpdatedLabel,
  shouldSendFix,
  type SentFix,
} from '../../features/location/model/geo';
import { readDistanceView } from '../../features/location/model/locationParse';
import type { CoordinateFix } from '../../features/location/model/types';

const BASE: CoordinateFix = {
  latitude: 12.9716,
  longitude: 77.5946,
  accuracyMeters: 15,
};

function fixNorthOf(meters: number): CoordinateFix {
  // One degree of latitude is about 111,195 m.
  return {
    ...BASE,
    latitude: BASE.latitude + meters / 111195,
  };
}

describe('haversineMeters', () => {
  it('measures a degree of longitude at the equator', () => {
    const meters = haversineMeters(
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 1 },
    );
    expect(meters).toBeGreaterThan(111_000);
    expect(meters).toBeLessThan(111_400);
  });

  it('is zero for the same point', () => {
    expect(haversineMeters(BASE, BASE)).toBe(0);
  });
});

describe('shouldSendFix (adaptive sending)', () => {
  const last: SentFix = {
    latitude: BASE.latitude,
    longitude: BASE.longitude,
    sentAtMs: 1_000_000,
  };

  it('always sends the first fix', () => {
    expect(shouldSendFix(null, BASE, 1_000_000)).toBe(true);
  });

  it('sends often while moving, at most every 30 seconds', () => {
    expect(shouldSendFix(last, fixNorthOf(150), 1_010_000)).toBe(false);
    expect(shouldSendFix(last, fixNorthOf(150), 1_031_000)).toBe(true);
  });

  it('sends slower movement every 60 seconds', () => {
    expect(shouldSendFix(last, fixNorthOf(60), 1_030_000)).toBe(false);
    expect(shouldSendFix(last, fixNorthOf(60), 1_061_000)).toBe(true);
  });

  it('holds back GPS wobble while stationary', () => {
    expect(shouldSendFix(last, fixNorthOf(10), 1_060_000)).toBe(false);
    expect(shouldSendFix(last, fixNorthOf(10), 1_600_000)).toBe(false);
  });

  it('heartbeats every 15 minutes when nothing moved', () => {
    expect(shouldSendFix(last, BASE, 1_000_000 + 15 * 60_000)).toBe(true);
  });
});

describe('formatDistanceKm', () => {
  it('formats the pill label', () => {
    expect(formatDistanceKm(0.4)).toBe('Under 1 km apart');
    expect(formatDistanceKm(1)).toBe('1 km apart');
    expect(formatDistanceKm(5)).toBe('5 km apart');
    expect(formatDistanceKm(290.4)).toBe('290.4 km apart');
  });
});

describe('freshness labels', () => {
  const t0 = Date.parse('2026-12-10T10:30:00.000Z');
  const iso = '2026-12-10T10:30:00.000Z';

  it('treats fixes older than 30 minutes as stale', () => {
    expect(isStaleLocation(null, t0)).toBe(false);
    expect(isStaleLocation(iso, t0 + 5 * 60_000)).toBe(false);
    expect(isStaleLocation(iso, t0 + 45 * 60_000)).toBe(true);
  });

  it('labels the age in friendly units', () => {
    expect(lastUpdatedLabel(null, t0)).toBeNull();
    expect(lastUpdatedLabel(iso, t0 + 10_000)).toBe('just now');
    expect(lastUpdatedLabel(iso, t0 + 5 * 60_000)).toBe('5 min ago');
    expect(lastUpdatedLabel(iso, t0 + 2 * 3_600_000)).toBe('2 hr ago');
    expect(lastUpdatedLabel(iso, t0 + 26 * 3_600_000)).toBe('1 day ago');
    expect(lastUpdatedLabel(iso, t0 + 3 * 86_400_000)).toBe('3 days ago');
  });
});

describe('readDistanceView', () => {
  it('reads a full server view', () => {
    expect(
      readDistanceView({
        sharing: true,
        partnerSharing: true,
        distanceKm: 290.4,
        partnerCity: 'Chennai',
        ownCity: 'Bengaluru',
        lastUpdatedAt: '2026-12-10T10:30:00.000Z',
        isPartnerOnline: true,
        serverTime: 1765359000000,
        stored: true,
        reason: null,
      }),
    ).toEqual({
      sharing: true,
      partnerSharing: true,
      distanceKm: 290.4,
      partnerCity: 'Chennai',
      ownCity: 'Bengaluru',
      lastUpdatedAt: '2026-12-10T10:30:00.000Z',
      isPartnerOnline: true,
      serverTime: 1765359000000,
    });
  });

  it('defaults missing fields', () => {
    expect(readDistanceView({})).toEqual({
      sharing: false,
      partnerSharing: false,
      distanceKm: null,
      partnerCity: null,
      ownCity: null,
      lastUpdatedAt: null,
      isPartnerOnline: false,
      serverTime: 0,
    });
  });

  it('rejects non-object payloads', () => {
    expect(() => readDistanceView('nope')).toThrow();
    expect(() => readDistanceView(null)).toThrow();
  });
});
