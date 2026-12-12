import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import type {
  BatteryShare,
  BatteryView,
  DistanceView,
  PartnerWeather,
  SkyConditionId,
} from './types';

const SKY_CONDITIONS: ReadonlySet<string> = new Set([
  'clear-day',
  'clear-night',
  'mostly-clear-day',
  'mostly-clear-night',
  'partly-cloudy-day',
  'partly-cloudy-night',
  'mostly-cloudy-day',
  'mostly-cloudy-night',
  'cloudy-day',
  'cloudy-night',
  'overcast-day',
  'overcast-night',
  'drizzle',
  'freezing-drizzle',
  'light-rain',
  'rain',
  'heavy-rain',
  'freezing-rain',
  'rain-showers',
  'heavy-rain-showers',
  'thunderstorm',
  'thunderstorm-rain',
  'heavy-thunderstorm',
  'thunderstorm-hail',
  'lightning',
  'light-snow',
  'snow',
  'heavy-snow',
  'snow-showers',
  'sleet',
  'ice-pellets',
  'blowing-snow',
  'hail',
  'fog',
  'freezing-fog',
  'mist',
  'haze',
  'windy',
  'dust-storm',
  'sandstorm',
  'smoke',
  'tornado',
  'tropical-storm',
  'cyclone',
  'hurricane',
  'flood',
  'extreme-heat',
  'extreme-cold',
  'sunrise',
  'sunset',
]);

function skyConditionOrNull(value: unknown): SkyConditionId | null {
  return typeof value === 'string' && SKY_CONDITIONS.has(value)
    ? (value as SkyConditionId)
    : null;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Accepts both the REST view and the socket ack, which carries the same fields plus send metadata. */
export function readPartnerWeather(value: unknown): PartnerWeather {
  if (!isRecord(value)) {
    fail('partner weather');
  }
  return {
    available: value.available === true,
    condition: skyConditionOrNull(value.condition),
    temperatureC: finiteOrNull(value.temperatureC),
    feelsLikeC: finiteOrNull(value.feelsLikeC),
    humidityPercent: finiteOrNull(value.humidityPercent),
    windKph: finiteOrNull(value.windKph),
    sunriseAt: textOrNull(value.sunriseAt),
    sunsetAt: textOrNull(value.sunsetAt),
    timezone: textOrNull(value.timezone),
    isDay: value.isDay === true,
    sunProgress: finiteOrNull(value.sunProgress),
    moonPhase: finiteOrNull(value.moonPhase),
    moonIllumination: finiteOrNull(value.moonIllumination),
    moonLabel: textOrNull(value.moonLabel),
    source:
      value.source === 'open-meteo' || value.source === 'demo'
        ? value.source
        : null,
  };
}

export function readDistanceView(value: unknown): DistanceView {
  if (!isRecord(value)) {
    fail('location view');
  }
  return {
    sharing: value.sharing === true,
    partnerSharing: value.partnerSharing === true,
    distanceKm: finiteOrNull(value.distanceKm),
    partnerCity: textOrNull(value.partnerCity),
    ownCity: textOrNull(value.ownCity),
    lastUpdatedAt: textOrNull(value.lastUpdatedAt),
    isPartnerOnline: value.isPartnerOnline === true,
    serverTime: finiteOrNull(value.serverTime) ?? 0,
  };
}

export function readBatteryShare(value: unknown): BatteryShare | null {
  if (!isRecord(value)) {
    return null;
  }
  const level = finiteOrNull(value.level);
  if (level === null) {
    return null;
  }
  return {
    level: Math.min(100, Math.max(0, Math.round(level))),
    isCharging: value.isCharging === true,
    updatedAt: textOrNull(value.updatedAt),
  };
}

export function readBatteryView(value: unknown): BatteryView {
  if (!isRecord(value)) {
    fail('battery view');
  }
  return {
    yours: readBatteryShare(value.yours),
    partner: readBatteryShare(value.partner),
  };
}
