export interface CoordinateFix {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
}

/**
 * One member's view of the shared distance, as computed by the server.
 * `partner*` fields always describe the other member of the home.
 */
export type SkyConditionId =
  // Clear sky group
  | 'clear-day'
  | 'clear-night'
  | 'mostly-clear-day'
  | 'mostly-clear-night'
  // Cloudy group
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'mostly-cloudy-day'
  | 'mostly-cloudy-night'
  | 'cloudy-day'
  | 'cloudy-night'
  | 'overcast-day'
  | 'overcast-night'
  // Rain group
  | 'drizzle'
  | 'freezing-drizzle'
  | 'light-rain'
  | 'rain'
  | 'heavy-rain'
  | 'freezing-rain'
  | 'rain-showers'
  | 'heavy-rain-showers'
  // Thunderstorm group
  | 'thunderstorm'
  | 'thunderstorm-rain'
  | 'heavy-thunderstorm'
  | 'thunderstorm-hail'
  | 'lightning'
  // Snow group
  | 'light-snow'
  | 'snow'
  | 'heavy-snow'
  | 'snow-showers'
  | 'sleet'
  | 'ice-pellets'
  | 'blowing-snow'
  | 'hail'
  // Atmospheric group
  | 'fog'
  | 'freezing-fog'
  | 'mist'
  | 'haze'
  | 'windy'
  | 'dust-storm'
  | 'sandstorm'
  | 'smoke'
  // Extreme group
  | 'tornado'
  | 'tropical-storm'
  | 'cyclone'
  | 'hurricane'
  | 'flood'
  | 'extreme-heat'
  | 'extreme-cold'
  // Sun-path moments
  | 'sunrise'
  | 'sunset';

/** The partner's weather at their latest shared fix, as computed by the backend. */
export interface PartnerWeather {
  available: boolean;
  condition: SkyConditionId | null;
  temperatureC: number | null;
  feelsLikeC: number | null;
  humidityPercent: number | null;
  windKph: number | null;
  sunriseAt: string | null;
  sunsetAt: string | null;
  timezone: string | null;
  isDay: boolean;
  sunProgress: number | null;
  moonPhase: number | null;
  moonIllumination: number | null;
  moonLabel: string | null;
  source: 'demo' | 'open-meteo' | null;
}

/** One member's latest battery check-in. */
export interface BatteryShare {
  level: number;
  isCharging: boolean;
  updatedAt: string | null;
}

/** Viewer-relative battery view: `yours` always describes the caller. */
export interface BatteryView {
  yours: BatteryShare | null;
  partner: BatteryShare | null;
}

export interface DistanceView {
  sharing: boolean;
  partnerSharing: boolean;
  distanceKm: number | null;
  partnerCity: string | null;
  ownCity: string | null;
  lastUpdatedAt: string | null;
  isPartnerOnline: boolean;
  serverTime: number;
}
