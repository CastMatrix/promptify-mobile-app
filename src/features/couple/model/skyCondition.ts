import type { SkyConditionId } from '../../location/model/types';
import type { GoogleWeatherId } from './googleWeather';

/**
 * Presentation catalog for every sky the app can draw: label, emoji, scene
 * colors, demo facts for previews, and the effects recipe that animates it.
 *
 * The vocabulary is provider-agnostic and mirrors the backend's
 * `SkyConditionId` union exactly. A future weather service only changes
 * how the backend fills these ids — this catalog, the effects engine, and
 * the card stay untouched. TypeScript enforces completeness: adding an id
 * to the union without a scene AND an effects recipe fails compilation.
 */
export interface SkySceneColors {
  base: string;
  glow: string;
  mist: string;
  ink: 'light' | 'dark';
  title: string;
}

export interface SkyDemoFacts {
  celsius: number;
  humidity: number;
  windKph: number;
  sunrise: string;
  sunset: string;
  sunProgress: number | null;
  moonPhase: number | null;
}

export interface SkyConditionInfo {
  id: SkyConditionId;
  label: string;
  emoji: string;
  scene: SkySceneColors;
  demo: SkyDemoFacts;
}

/**
 * What the effects layer draws for one condition. Counts and densities
 * (not booleans) so intensity variants share components: heavy rain is
 * rain with more drops, blowing snow is snow plus gusts, a hurricane is
 * the tropical recipe turned up. `bursts` pulses precipitation like
 * passing showers.
 */
export interface SkyEffects {
  clouds: number; // 0..1 cloud density
  rainCount: number;
  bursts: boolean;
  snowCount: number;
  hailCount: number;
  storm: boolean; // lightning bolts + sky flash
  fog: number; // 0..1 fog density
  wind: boolean; // drifting gusts
  dustCount: number; // fast horizontal dust/sand streaks
  smoke: boolean; // rising dark plumes
  funnel: boolean; // tornado
  spiral: boolean; // rotating tropical bands
  flood: boolean; // rising water at the bottom of the sky
  shimmer: boolean; // heat waves
  stars: number;
  motes: boolean; // golden floating sparkles
}

function sc(
  base: string,
  glow: string,
  mist: string,
  ink: SkySceneColors['ink'],
  title: string,
): SkySceneColors {
  return { base, glow, mist, ink, title };
}

function demoFacts(patch: Partial<SkyDemoFacts> = {}): SkyDemoFacts {
  return {
    celsius: 24,
    humidity: 60,
    windKph: 10,
    sunrise: '6:11 AM',
    sunset: '6:09 PM',
    sunProgress: 0.45,
    moonPhase: null,
    ...patch,
  };
}

function nightFacts(patch: Partial<SkyDemoFacts> = {}): SkyDemoFacts {
  return demoFacts({
    sunrise: '6:08 AM',
    sunset: '6:02 PM',
    sunProgress: null,
    moonPhase: 0.8,
    ...patch,
  });
}

function fx(patch: Partial<SkyEffects> = {}): SkyEffects {
  return {
    clouds: 0,
    rainCount: 0,
    bursts: false,
    snowCount: 0,
    hailCount: 0,
    storm: false,
    fog: 0,
    wind: false,
    dustCount: 0,
    smoke: false,
    funnel: false,
    spiral: false,
    flood: false,
    shimmer: false,
    stars: 0,
    motes: false,
    ...patch,
  };
}

function entry(
  id: SkyConditionId,
  label: string,
  emoji: string,
  scene: SkySceneColors,
  demo: SkyDemoFacts,
): SkyConditionInfo {
  return { id, label, emoji, scene, demo };
}

const CLEAR_DAY = sc('#3EB4EA', '#FFE08A', '#FF8A5B', 'dark', '#1C1917');
const CLEAR_NIGHT = sc('#0B1026', '#1B2A52', '#2C3E6B', 'light', '#FFF8F2');
const RAIN_MID = sc('#243E56', '#4E7594', '#1A3146', 'light', '#FFF8F2');
const SNOW_DAY = sc('#D7E8F4', '#FFFFFF', '#B9D4E8', 'dark', '#1C1917');

export const SKY_CONDITIONS: Record<SkyConditionId, SkyConditionInfo> = {
  // Clear sky group
  'clear-day': entry(
    'clear-day',
    'Sunny',
    '☀️',
    CLEAR_DAY,
    demoFacts({ celsius: 31, humidity: 41, windKph: 9 }),
  ),
  'clear-night': entry(
    'clear-night',
    'Clear Night',
    '🌙',
    CLEAR_NIGHT,
    nightFacts({ celsius: 17, humidity: 58, windKph: 6 }),
  ),
  'mostly-clear-day': entry(
    'mostly-clear-day',
    'Mostly Sunny',
    '🌤️',
    sc('#46B4E8', '#FFE08A', '#FF8A5B', 'dark', '#1C1917'),
    demoFacts({ celsius: 29, humidity: 45, sunProgress: 0.42 }),
  ),
  'mostly-clear-night': entry(
    'mostly-clear-night',
    'Mostly Clear',
    '🌙',
    sc('#101830', '#22335C', '#2C3E6B', 'light', '#FFF8F2'),
    nightFacts({ celsius: 18, humidity: 61 }),
  ),
  // Cloudy group
  'partly-cloudy-day': entry(
    'partly-cloudy-day',
    'Partly Cloudy',
    '🌤️',
    sc('#7BA7CB', '#F4F7FB', '#FFD166', 'dark', '#1C1917'),
    demoFacts({ celsius: 27, humidity: 52, windKph: 12, sunProgress: 0.4 }),
  ),
  'partly-cloudy-night': entry(
    'partly-cloudy-night',
    'Partly Cloudy',
    '🌥️',
    sc('#16213C', '#2A3A5E', '#3E5478', 'light', '#FFF8F2'),
    nightFacts({ celsius: 19, humidity: 66, windKph: 8 }),
  ),
  'mostly-cloudy-day': entry(
    'mostly-cloudy-day',
    'Mostly Cloudy',
    '⛅',
    sc('#5D7285', '#C5D0DC', '#74879B', 'light', '#1C1917'),
    demoFacts({ celsius: 26, humidity: 57, windKph: 12, sunProgress: 0.38 }),
  ),
  'mostly-cloudy-night': entry(
    'mostly-cloudy-night',
    'Mostly Cloudy',
    '☁️',
    sc('#1A2738', '#33475E', '#24344A', 'light', '#FFF8F2'),
    nightFacts({ celsius: 20, humidity: 68, moonPhase: 0.55 }),
  ),
  'cloudy-day': entry(
    'cloudy-day',
    'Cloudy',
    '☁️',
    sc('#54697C', '#C5D0DC', '#7E93A6', 'light', '#1C1917'),
    demoFacts({ celsius: 24, humidity: 63, windKph: 14, sunProgress: 0.35 }),
  ),
  'cloudy-night': entry(
    'cloudy-night',
    'Cloudy Night',
    '☁️',
    sc('#1E2A38', '#33475E', '#24344A', 'light', '#FFF8F2'),
    nightFacts({ celsius: 18, humidity: 70, moonPhase: 0.3 }),
  ),
  'overcast-day': entry(
    'overcast-day',
    'Overcast',
    '🌫️',
    sc('#6B7A88', '#A9B6C2', '#5C6B78', 'dark', '#1C1917'),
    demoFacts({ celsius: 21, humidity: 74, windKph: 9, sunProgress: 0.35 }),
  ),
  'overcast-night': entry(
    'overcast-night',
    'Overcast',
    '🌑',
    sc('#141C26', '#26344A', '#1B2635', 'light', '#FFF8F2'),
    nightFacts({ celsius: 16, humidity: 79, moonPhase: 0.3 }),
  ),
  // Rain group
  drizzle: entry(
    'drizzle',
    'Drizzle',
    '🌧️',
    sc('#4A6B84', '#7FA3BE', '#35536B', 'light', '#FFF8F2'),
    demoFacts({ celsius: 20, humidity: 81, sunProgress: 0.35 }),
  ),
  'freezing-drizzle': entry(
    'freezing-drizzle',
    'Freezing Drizzle',
    '🌨️',
    sc('#5E7C94', '#A8C4D8', '#476379', 'light', '#FFF8F2'),
    demoFacts({ celsius: 1, humidity: 85, sunProgress: 0.35 }),
  ),
  'light-rain': entry(
    'light-rain',
    'Light Rain',
    '🌦️',
    sc('#33536E', '#6E93B0', '#27425A', 'light', '#FFF8F2'),
    demoFacts({ celsius: 23, humidity: 76, windKph: 12, sunProgress: 0.4 }),
  ),
  rain: entry(
    'rain',
    'Moderate Rain',
    '🌧️',
    RAIN_MID,
    demoFacts({ celsius: 22, humidity: 84, windKph: 18, sunProgress: 0.4 }),
  ),
  'heavy-rain': entry(
    'heavy-rain',
    'Heavy Rain',
    '🌧️',
    sc('#152838', '#2E4C66', '#0E1C2B', 'light', '#FFF8F2'),
    demoFacts({ celsius: 21, humidity: 92, windKph: 24, sunProgress: 0.4 }),
  ),
  'freezing-rain': entry(
    'freezing-rain',
    'Freezing Rain',
    '🌧️',
    sc('#2E4A63', '#8FB4CC', '#22384C', 'light', '#FFF8F2'),
    demoFacts({ celsius: 0, humidity: 88, windKph: 16, sunProgress: 0.35 }),
  ),
  'rain-showers': entry(
    'rain-showers',
    'Rain Showers',
    '🌦️',
    sc('#3E6484', '#8FB0C9', '#2E4E6B', 'light', '#FFF8F2'),
    demoFacts({ celsius: 24, humidity: 72, windKph: 15, sunProgress: 0.4 }),
  ),
  'heavy-rain-showers': entry(
    'heavy-rain-showers',
    'Heavy Rain Showers',
    '🌧️',
    sc('#1E3449', '#446A88', '#162836', 'light', '#FFF8F2'),
    demoFacts({ celsius: 22, humidity: 85, windKph: 26, sunProgress: 0.4 }),
  ),
  // Thunderstorm group
  thunderstorm: entry(
    'thunderstorm',
    'Thunderstorm',
    '⛈️',
    sc('#14182C', '#5A3E86', '#1C2744', 'light', '#FFF8F2'),
    demoFacts({ celsius: 26, humidity: 88, windKph: 21, sunProgress: 0.4 }),
  ),
  'thunderstorm-rain': entry(
    'thunderstorm-rain',
    'Thunderstorm with Rain',
    '🌩️',
    sc('#1B2138', '#6B4E9E', '#232D4E', 'light', '#FFF8F2'),
    demoFacts({ celsius: 25, humidity: 90, windKph: 24, sunProgress: 0.4 }),
  ),
  'heavy-thunderstorm': entry(
    'heavy-thunderstorm',
    'Heavy Thunderstorm',
    '⛈️',
    sc('#10142A', '#7A55B8', '#182238', 'light', '#FFF8F2'),
    demoFacts({ celsius: 27, humidity: 93, windKph: 38, sunProgress: 0.4 }),
  ),
  'thunderstorm-hail': entry(
    'thunderstorm-hail',
    'Thunderstorm with Hail',
    '🌩️',
    sc('#232C44', '#7E93A6', '#2E3B54', 'light', '#FFF8F2'),
    demoFacts({ celsius: 18, humidity: 87, windKph: 29, sunProgress: 0.4 }),
  ),
  lightning: entry(
    'lightning',
    'Lightning',
    '🌩️',
    sc('#232A4D', '#8D7FE0', '#1A2140', 'light', '#FFF8F2'),
    demoFacts({ celsius: 24, humidity: 79, windKph: 13, sunProgress: 0.4 }),
  ),
  // Snow group
  'light-snow': entry(
    'light-snow',
    'Light Snow',
    '🌨️',
    sc('#E2EEF7', '#FFFFFF', '#C6DCEC', 'dark', '#1C1917'),
    demoFacts({ celsius: 1, humidity: 74, windKph: 11 }),
  ),
  snow: entry(
    'snow',
    'Moderate Snow',
    '❄️',
    SNOW_DAY,
    demoFacts({ celsius: -2, humidity: 81, windKph: 15 }),
  ),
  'heavy-snow': entry(
    'heavy-snow',
    'Heavy Snow',
    '🌨️',
    sc('#C3D7E8', '#F4F9FC', '#A5C2D9', 'dark', '#1C1917'),
    demoFacts({ celsius: -4, humidity: 89, windKph: 19 }),
  ),
  'snow-showers': entry(
    'snow-showers',
    'Snow Showers',
    '🌨️',
    SNOW_DAY,
    demoFacts({ celsius: -1, humidity: 83, windKph: 22 }),
  ),
  sleet: entry(
    'sleet',
    'Sleet',
    '🌨️',
    sc('#B9CCDC', '#EAF3FA', '#9FB8CC', 'dark', '#1C1917'),
    demoFacts({ celsius: 1, humidity: 85, windKph: 17 }),
  ),
  'ice-pellets': entry(
    'ice-pellets',
    'Ice Pellets',
    '🧊',
    sc('#A9C2D8', '#E8F2FA', '#8FABC4', 'dark', '#1C1917'),
    demoFacts({ celsius: -2, humidity: 86, windKph: 20 }),
  ),
  'blowing-snow': entry(
    'blowing-snow',
    'Blowing Snow',
    '❄️',
    sc('#CFE0EE', '#FFFFFF', '#AFC9DE', 'dark', '#1C1917'),
    demoFacts({ celsius: -6, humidity: 78, windKph: 42 }),
  ),
  hail: entry(
    'hail',
    'Hail',
    '🌨️',
    sc('#667E96', '#F7F9FB', '#8FA6BB', 'light', '#1C1917'),
    demoFacts({ celsius: 8, humidity: 77, windKph: 28, sunProgress: 0.4 }),
  ),
  // Atmospheric group
  fog: entry(
    'fog',
    'Fog',
    '🌫️',
    sc('#C9D1D8', '#F7F8F8', '#B0BAC2', 'dark', '#1C1917'),
    demoFacts({ celsius: 15, humidity: 96, windKph: 4, sunProgress: 0.3 }),
  ),
  'freezing-fog': entry(
    'freezing-fog',
    'Freezing Fog',
    '🌫️',
    sc('#D8DFE6', '#F7FAFC', '#BCC8D4', 'dark', '#1C1917'),
    demoFacts({ celsius: -3, humidity: 94, windKph: 5, sunProgress: 0.3 }),
  ),
  mist: entry(
    'mist',
    'Mist',
    '🌁',
    sc('#CBD5DC', '#F2F5F7', '#B4C0C8', 'dark', '#1C1917'),
    demoFacts({ celsius: 17, humidity: 88, windKph: 6, sunProgress: 0.35 }),
  ),
  haze: entry(
    'haze',
    'Haze',
    '🌫️',
    sc('#D9C6A5', '#F5E7C8', '#C4AF8B', 'dark', '#3A2E18'),
    demoFacts({ celsius: 33, humidity: 38, windKph: 8, sunProgress: 0.4 }),
  ),
  windy: entry(
    'windy',
    'Windy',
    '💨',
    sc('#5E7EAE', '#F0C14E', '#B9A0F0', 'light', '#1C1917'),
    demoFacts({ celsius: 26, humidity: 47, windKph: 42, sunProgress: 0.4 }),
  ),
  'dust-storm': entry(
    'dust-storm',
    'Dust Storm',
    '🌪️',
    sc('#C99B5F', '#EBCE9A', '#A87B45', 'dark', '#3A2410'),
    demoFacts({ celsius: 36, humidity: 18, windKph: 48, sunProgress: 0.4 }),
  ),
  sandstorm: entry(
    'sandstorm',
    'Sandstorm',
    '🌪️',
    sc('#B97F3E', '#E3B26A', '#8F5F2A', 'dark', '#33200A'),
    demoFacts({ celsius: 39, humidity: 12, windKph: 55, sunProgress: 0.4 }),
  ),
  smoke: entry(
    'smoke',
    'Smoke',
    '🌬️',
    sc('#4E4A4D', '#8A858A', '#37353A', 'light', '#F5EFE8'),
    demoFacts({ celsius: 29, humidity: 44, windKph: 11, sunProgress: 0.4 }),
  ),
  // Extreme group
  tornado: entry(
    'tornado',
    'Tornado',
    '🌪️',
    sc('#262A36', '#5A5E6E', '#191C26', 'light', '#FFF8F2'),
    demoFacts({ celsius: 24, humidity: 91, windKph: 72, sunProgress: 0.4 }),
  ),
  'tropical-storm': entry(
    'tropical-storm',
    'Tropical Storm',
    '🌀',
    sc('#1E3A52', '#4E7A94', '#122A40', 'light', '#FFF8F2'),
    demoFacts({ celsius: 28, humidity: 94, windKph: 65, sunProgress: 0.4 }),
  ),
  cyclone: entry(
    'cyclone',
    'Cyclone',
    '🌀',
    sc('#16283E', '#3E6484', '#0E1E30', 'light', '#FFF8F2'),
    demoFacts({ celsius: 29, humidity: 96, windKph: 95, sunProgress: 0.4 }),
  ),
  hurricane: entry(
    'hurricane',
    'Hurricane',
    '🌀',
    sc('#101E30', '#2E506E', '#0A1626', 'light', '#FFF8F2'),
    demoFacts({ celsius: 30, humidity: 97, windKph: 130, sunProgress: 0.4 }),
  ),
  flood: entry(
    'flood',
    'Flood',
    '🌊',
    RAIN_MID,
    demoFacts({ celsius: 23, humidity: 95, windKph: 20, sunProgress: 0.4 }),
  ),
  'extreme-heat': entry(
    'extreme-heat',
    'Extreme Heat',
    '🔥',
    sc('#E8763A', '#FFD23E', '#C94F2E', 'dark', '#3A1602'),
    demoFacts({ celsius: 47, humidity: 15, windKph: 12, sunProgress: 0.5 }),
  ),
  'extreme-cold': entry(
    'extreme-cold',
    'Extreme Cold',
    '🥶',
    sc('#B9D2E4', '#EAF4FC', '#8FB0CC', 'dark', '#10222E'),
    demoFacts({ celsius: -24, humidity: 58, windKph: 14, sunProgress: 0.4 }),
  ),
  // Sun-path moments
  sunrise: entry(
    'sunrise',
    'Sunrise',
    '🌅',
    sc('#F2997A', '#FFDF8E', '#B07BB8', 'dark', '#3A2418'),
    demoFacts({ celsius: 24, humidity: 55, windKph: 7, sunProgress: 0.06 }),
  ),
  sunset: entry(
    'sunset',
    'Sunset',
    '🌇',
    sc('#6D4C8F', '#FF9E64', '#2E2A55', 'light', '#FFF8F2'),
    demoFacts({ celsius: 28, humidity: 48, windKph: 9, sunProgress: 0.95 }),
  ),
};

export const SKY_EFFECTS: Record<SkyConditionId, SkyEffects> = {
  'clear-day': fx({ motes: true }),
  'clear-night': fx({ stars: 44 }),
  'mostly-clear-day': fx({ clouds: 0.1, motes: true }),
  'mostly-clear-night': fx({ clouds: 0.08, stars: 34 }),
  'partly-cloudy-day': fx({ clouds: 0.45, motes: true }),
  'partly-cloudy-night': fx({ clouds: 0.45, stars: 22 }),
  'mostly-cloudy-day': fx({ clouds: 0.75 }),
  'mostly-cloudy-night': fx({ clouds: 0.75, stars: 10 }),
  'cloudy-day': fx({ clouds: 1 }),
  'cloudy-night': fx({ clouds: 1, stars: 4 }),
  'overcast-day': fx({ clouds: 1, fog: 0.25 }),
  'overcast-night': fx({ clouds: 1, fog: 0.2 }),
  drizzle: fx({ clouds: 0.8, rainCount: 12 }),
  'freezing-drizzle': fx({ clouds: 0.8, rainCount: 14, fog: 0.15 }),
  'light-rain': fx({ clouds: 0.85, rainCount: 16 }),
  rain: fx({ clouds: 0.9, rainCount: 26 }),
  'heavy-rain': fx({ clouds: 1, rainCount: 38 }),
  'freezing-rain': fx({ clouds: 0.9, rainCount: 24, fog: 0.2 }),
  'rain-showers': fx({ clouds: 0.7, rainCount: 26, bursts: true }),
  'heavy-rain-showers': fx({
    clouds: 0.95,
    rainCount: 36,
    bursts: true,
    wind: true,
  }),
  thunderstorm: fx({ clouds: 1, rainCount: 30, storm: true }),
  'thunderstorm-rain': fx({
    clouds: 1,
    rainCount: 38,
    storm: true,
    wind: true,
  }),
  'heavy-thunderstorm': fx({
    clouds: 1,
    rainCount: 42,
    storm: true,
    wind: true,
  }),
  'thunderstorm-hail': fx({
    clouds: 1,
    rainCount: 22,
    hailCount: 16,
    storm: true,
  }),
  lightning: fx({ clouds: 0.9, storm: true }),
  'light-snow': fx({ clouds: 0.6, snowCount: 12 }),
  snow: fx({ clouds: 0.8, snowCount: 22 }),
  'heavy-snow': fx({ clouds: 1, snowCount: 36, fog: 0.15 }),
  'snow-showers': fx({ clouds: 0.7, snowCount: 26, bursts: true }),
  sleet: fx({ clouds: 0.8, snowCount: 16, hailCount: 12, rainCount: 6 }),
  'ice-pellets': fx({ clouds: 0.85, hailCount: 26, snowCount: 6 }),
  'blowing-snow': fx({ clouds: 0.7, snowCount: 22, wind: true }),
  hail: fx({ clouds: 0.9, hailCount: 20, rainCount: 8 }),
  fog: fx({ fog: 1 }),
  'freezing-fog': fx({ fog: 1 }),
  mist: fx({ fog: 0.5 }),
  haze: fx({ fog: 0.45 }),
  windy: fx({ clouds: 0.5, wind: true, motes: true }),
  'dust-storm': fx({ clouds: 0.35, fog: 0.3, dustCount: 26, wind: true }),
  sandstorm: fx({ clouds: 0.3, fog: 0.45, dustCount: 40, wind: true }),
  smoke: fx({ clouds: 0.3, fog: 0.35, smoke: true }),
  tornado: fx({
    clouds: 1,
    rainCount: 18,
    wind: true,
    dustCount: 12,
    funnel: true,
  }),
  'tropical-storm': fx({ clouds: 1, rainCount: 34, wind: true, spiral: true }),
  cyclone: fx({ clouds: 1, rainCount: 40, wind: true, spiral: true }),
  hurricane: fx({ clouds: 1, rainCount: 44, wind: true, spiral: true }),
  flood: fx({ clouds: 0.9, rainCount: 26, wind: true, flood: true }),
  'extreme-heat': fx({ motes: true, shimmer: true }),
  'extreme-cold': fx({ clouds: 0.25, fog: 0.3 }),
  sunrise: fx({ stars: 10, motes: true }),
  sunset: fx({ clouds: 0.5, stars: 12, motes: true }),
};

/** Every condition in the order the weather-card preview cycles through them. */
export const PREVIEW_CONDITIONS: readonly SkyConditionId[] = [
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
];

const FALLBACK_INFO = SKY_CONDITIONS['clear-day'];

export function skyConditionById(
  id: SkyConditionId | null | undefined,
): SkyConditionInfo {
  if (!id) {
    return FALLBACK_INFO;
  }
  return SKY_CONDITIONS[id] ?? FALLBACK_INFO;
}

const NIGHT_CONDITIONS: ReadonlySet<SkyConditionId> = new Set([
  'clear-night',
  'mostly-clear-night',
  'partly-cloudy-night',
  'mostly-cloudy-night',
  'cloudy-night',
  'overcast-night',
]);

export function isNightCondition(id: SkyConditionId): boolean {
  return NIGHT_CONDITIONS.has(id);
}

export interface ResolvedSky {
  previewCondition: SkyConditionId | null;
  activeCondition: SkyConditionId;
  activeInfo: SkyConditionInfo;
  moonPhase: number | null;
}

/**
 * Picks the sky Today shows: a tapped-through preview wins, then the
 * partner's live weather, then the caller's own live weather (when the
 * partner is not sharing), then the demo sky.
 */
export function resolveActiveSky(input: {
  previewIndex: number | null;
  liveAvailable: boolean;
  liveCondition: SkyConditionId | null;
  liveMoonPhase: number | null;
  ownAvailable?: boolean;
  ownCondition?: SkyConditionId | null;
  ownMoonPhase?: number | null;
  mockCondition: SkyConditionId;
}): ResolvedSky {
  const previewCondition =
    input.previewIndex != null
      ? PREVIEW_CONDITIONS[input.previewIndex] ?? null
      : null;
  const activeCondition =
    previewCondition ??
    input.liveCondition ??
    input.ownCondition ??
    input.mockCondition;
  const activeInfo = skyConditionById(activeCondition);
  const moonPhase = previewCondition
    ? activeInfo.demo.moonPhase
    : input.liveAvailable
    ? input.liveMoonPhase
    : input.ownAvailable
    ? input.ownMoonPhase ?? null
    : activeInfo.demo.moonPhase;
  return { previewCondition, activeCondition, activeInfo, moonPhase };
}

/** Skies where the sun itself is visible; everywhere else it stays hidden. */
export const SUN_CONDITIONS: ReadonlySet<SkyConditionId> = new Set([
  'clear-day',
  'mostly-clear-day',
  'partly-cloudy-day',
  'sunrise',
  'sunset',
  'extreme-heat',
]);

/** Bridges the older mock sky ids onto the unified condition vocabulary. */
const GOOGLE_TO_SKY: Record<GoogleWeatherId, SkyConditionId> = {
  CLEAR: 'clear-day',
  MOSTLY_CLEAR: 'mostly-clear-day',
  PARTLY_CLOUDY: 'partly-cloudy-day',
  MOSTLY_CLOUDY: 'mostly-cloudy-day',
  CLOUDY: 'cloudy-day',
  LIGHT_RAIN: 'light-rain',
  RAIN: 'rain',
  HEAVY_RAIN: 'heavy-rain',
  RAIN_SHOWERS: 'rain-showers',
  HEAVY_RAIN_SHOWERS: 'heavy-rain-showers',
  THUNDERSTORM: 'thunderstorm',
  HEAVY_THUNDERSTORM: 'heavy-thunderstorm',
  SNOW: 'snow',
  HAIL: 'hail',
  FOG: 'fog',
  WINDY: 'windy',
};

export function conditionFromGoogle(id: GoogleWeatherId): SkyConditionId {
  return GOOGLE_TO_SKY[id] ?? 'clear-day';
}

const MOON_LABELS = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
] as const;

const MOON_KEYS = [
  'newMoon',
  'waxingCrescent',
  'firstQuarter',
  'waxingGibbous',
  'fullMoon',
  'waningGibbous',
  'lastQuarter',
  'waningCrescent',
] as const;

function moonPhaseIndex(phase: number): number {
  const normalized = ((phase % 1) + 1) % 1;
  return Math.floor(((normalized + 1 / 16) % 1) * 8);
}

/** Localization key suffix for a moon phase (weather.moon.<key>). */
export function moonPhaseKey(phase: number): string {
  return MOON_KEYS[moonPhaseIndex(phase)] ?? 'newMoon';
}

/** Mirrors the backend moon-phase naming so previews read the same as live data. */
export function moonLabelForPhase(phase: number): string {
  return MOON_LABELS[moonPhaseIndex(phase)] ?? 'New Moon';
}

export function moonIlluminationForPhase(phase: number): number {
  return (1 - Math.cos(2 * Math.PI * phase)) / 2;
}

/** Formats an ISO instant in the partner's timezone, falling back to the raw time. */
export function formatSunTime(
  iso: string | null,
  timezone: string | null,
): string {
  if (!iso) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone ?? undefined,
    }).format(new Date(iso));
  } catch {
    return iso.slice(11, 16);
  }
}
