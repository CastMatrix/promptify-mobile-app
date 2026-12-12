import {
  conditionFromGoogle,
  formatSunTime,
  isNightCondition,
  moonIlluminationForPhase,
  moonLabelForPhase,
  PREVIEW_CONDITIONS,
  resolveActiveSky,
  SKY_CONDITIONS,
  SKY_EFFECTS,
  SUN_CONDITIONS,
  skyConditionById,
} from '../../features/couple/model/skyCondition';
import { readPartnerWeather } from '../../features/location/model/locationParse';

describe('readPartnerWeather', () => {
  it('parses a full live payload', () => {
    const weather = readPartnerWeather({
      available: true,
      condition: 'rain',
      temperatureC: 22.4,
      feelsLikeC: 23.1,
      humidityPercent: 84,
      windKph: 18,
      sunriseAt: '2026-12-10T00:44:00.000Z',
      sunsetAt: '2026-12-10T12:28:00.000Z',
      timezone: 'Asia/Kolkata',
      isDay: true,
      sunProgress: 0.5,
      moonPhase: 0.62,
      moonIllumination: 0.71,
      moonLabel: 'Waxing Gibbous',
      source: 'demo',
    });

    expect(weather.available).toBe(true);
    expect(weather.condition).toBe('rain');
    expect(weather.temperatureC).toBe(22.4);
    expect(weather.sunriseAt).toBe('2026-12-10T00:44:00.000Z');
    expect(weather.timezone).toBe('Asia/Kolkata');
    expect(weather.source).toBe('demo');
  });

  it('defaults an unavailable payload to nulls', () => {
    const weather = readPartnerWeather({
      available: false,
      condition: null,
      temperatureC: null,
      source: 'carrier-pigeon',
    });

    expect(weather.available).toBe(false);
    expect(weather.condition).toBeNull();
    expect(weather.temperatureC).toBeNull();
    expect(weather.isDay).toBe(false);
    expect(weather.source).toBeNull();
  });

  it('rejects unknown conditions instead of guessing', () => {
    const weather = readPartnerWeather({
      available: true,
      condition: 'locusts',
    });
    expect(weather.condition).toBeNull();
  });

  it('throws for non-object payloads', () => {
    expect(() => readPartnerWeather(null)).toThrow();
    expect(() => readPartnerWeather('rain')).toThrow();
  });
});

describe('sky condition catalog', () => {
  it('covers every preview condition and every catalog id', () => {
    expect(Object.keys(SKY_CONDITIONS).sort()).toEqual(
      [...PREVIEW_CONDITIONS].sort(),
    );
    expect(PREVIEW_CONDITIONS).toHaveLength(50);
  });

  it('falls back to clear day for unknown ids', () => {
    expect(skyConditionById(null).id).toBe('clear-day');
    expect(skyConditionById('clear-night').id).toBe('clear-night');
  });

  it('marks night conditions', () => {
    expect(isNightCondition('clear-night')).toBe(true);
    expect(isNightCondition('cloudy-night')).toBe(true);
    expect(isNightCondition('clear-day')).toBe(false);
    expect(isNightCondition('sunset')).toBe(false);
  });

  it('gives every condition visible effects', () => {
    for (const id of PREVIEW_CONDITIONS) {
      const fx = SKY_EFFECTS[id];
      const visible =
        fx.clouds > 0 ||
        fx.rainCount > 0 ||
        fx.snowCount > 0 ||
        fx.hailCount > 0 ||
        fx.storm ||
        fx.fog > 0 ||
        fx.wind ||
        fx.dustCount > 0 ||
        fx.smoke ||
        fx.funnel ||
        fx.spiral ||
        fx.flood ||
        fx.shimmer ||
        fx.stars > 0 ||
        fx.motes ||
        SUN_CONDITIONS.has(id);
      expect(visible).toBe(true);
    }
    expect(Object.keys(SKY_EFFECTS).sort()).toEqual(
      [...PREVIEW_CONDITIONS].sort(),
    );
  });

  it('keeps the sun on sunny skies only and stars plus moon at night', () => {
    expect([...SUN_CONDITIONS].sort()).toEqual(
      [
        'clear-day',
        'extreme-heat',
        'mostly-clear-day',
        'partly-cloudy-day',
        'sunrise',
        'sunset',
      ].sort(),
    );
    for (const id of PREVIEW_CONDITIONS) {
      if (isNightCondition(id)) {
        expect(SUN_CONDITIONS.has(id)).toBe(false);
        // Every night sky but the fully overcast one shows stars.
        if (id !== 'overcast-night') {
          expect(SKY_EFFECTS[id].stars).toBeGreaterThan(0);
        }
        expect(SKY_CONDITIONS[id].demo.moonPhase).not.toBeNull();
      }
      if (SUN_CONDITIONS.has(id)) {
        expect(SKY_CONDITIONS[id].demo.sunProgress).not.toBeNull();
      }
    }
  });

  it('sunrise and sunset demos keep their sun at the day edges', () => {
    expect(SKY_CONDITIONS.sunrise.demo.sunProgress ?? 1).toBeLessThan(0.15);
    expect(SKY_CONDITIONS.sunset.demo.sunProgress ?? 0).toBeGreaterThan(0.85);
    expect(SKY_CONDITIONS['clear-night'].demo.moonPhase).not.toBeNull();
  });
});

describe('resolveActiveSky cascade', () => {
  const base = {
    previewIndex: null,
    liveAvailable: false,
    liveCondition: null,
    liveMoonPhase: null,
    mockCondition: 'light-rain' as const,
  };

  it('puts a tapped preview above live and own skies', () => {
    const resolved = resolveActiveSky({
      ...base,
      previewIndex: 0,
      liveAvailable: true,
      liveCondition: 'rain',
      liveMoonPhase: 0.1,
      ownAvailable: true,
      ownCondition: 'snow',
      ownMoonPhase: 0.2,
    });
    expect(resolved.previewCondition).toBe(PREVIEW_CONDITIONS[0]);
    expect(resolved.activeCondition).toBe(PREVIEW_CONDITIONS[0]);
  });

  it("prefers the partner's live sky over the caller's own", () => {
    const resolved = resolveActiveSky({
      ...base,
      liveAvailable: true,
      liveCondition: 'rain',
      liveMoonPhase: 0.1,
      ownAvailable: true,
      ownCondition: 'snow',
      ownMoonPhase: 0.2,
    });
    expect(resolved.activeCondition).toBe('rain');
    expect(resolved.moonPhase).toBe(0.1);
  });

  it("falls back to the caller's own sky when the partner is not sharing", () => {
    const resolved = resolveActiveSky({
      ...base,
      ownAvailable: true,
      ownCondition: 'snow',
      ownMoonPhase: 0.25,
    });
    expect(resolved.activeCondition).toBe('snow');
    expect(resolved.moonPhase).toBe(0.25);
  });

  it('falls back to the mock sky when neither member shares', () => {
    const resolved = resolveActiveSky(base);
    expect(resolved.previewCondition).toBeNull();
    expect(resolved.activeCondition).toBe('light-rain');
    expect(resolved.moonPhase).toBe(
      skyConditionById('light-rain').demo.moonPhase,
    );
  });
});

describe('conditionFromGoogle', () => {
  it('maps the legacy mock skies onto unified conditions', () => {
    expect(conditionFromGoogle('CLEAR')).toBe('clear-day');
    expect(conditionFromGoogle('PARTLY_CLOUDY')).toBe('partly-cloudy-day');
    expect(conditionFromGoogle('LIGHT_RAIN')).toBe('light-rain');
    expect(conditionFromGoogle('HEAVY_RAIN_SHOWERS')).toBe(
      'heavy-rain-showers',
    );
    expect(conditionFromGoogle('MOSTLY_CLEAR')).toBe('mostly-clear-day');
    expect(conditionFromGoogle('MOSTLY_CLOUDY')).toBe('mostly-cloudy-day');
    expect(conditionFromGoogle('THUNDERSTORM')).toBe('thunderstorm');
    expect(conditionFromGoogle('FOG')).toBe('fog');
    expect(conditionFromGoogle('WINDY')).toBe('windy');
  });
});

describe('moon helpers', () => {
  it('names new and full moons', () => {
    expect(moonLabelForPhase(0)).toBe('New Moon');
    expect(moonLabelForPhase(0.5)).toBe('Full Moon');
    expect(moonLabelForPhase(0.25)).toBe('First Quarter');
    expect(moonLabelForPhase(0.75)).toBe('Last Quarter');
  });

  it('computes illumination', () => {
    expect(moonIlluminationForPhase(0)).toBeCloseTo(0);
    expect(moonIlluminationForPhase(0.5)).toBeCloseTo(1);
    expect(moonIlluminationForPhase(0.25)).toBeCloseTo(0.5);
  });
});

describe('formatSunTime', () => {
  it('formats in the given timezone', () => {
    expect(formatSunTime('2026-12-10T00:44:00.000Z', 'Asia/Kolkata')).toMatch(
      /6:14/,
    );
  });

  it('falls back to the raw UTC time for bad zones', () => {
    expect(formatSunTime('2026-12-10T00:44:00.000Z', 'Nowhere/Special')).toBe(
      '00:44',
    );
  });

  it('returns empty for missing values', () => {
    expect(formatSunTime(null, 'UTC')).toBe('');
  });
});
