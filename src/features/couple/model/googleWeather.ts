export const GOOGLE_WEATHER = [
  { id: 'CLEAR', label: 'Clear', emoji: '☀️', effect: 'sun', strength: 1 },
  {
    id: 'MOSTLY_CLEAR',
    label: 'Mostly clear',
    emoji: '🌤️',
    effect: 'sun',
    strength: 1,
  },
  {
    id: 'PARTLY_CLOUDY',
    label: 'Partly cloudy',
    emoji: '⛅',
    effect: 'cloud',
    strength: 1,
  },
  {
    id: 'MOSTLY_CLOUDY',
    label: 'Mostly cloudy',
    emoji: '🌥️',
    effect: 'cloud',
    strength: 2,
  },
  { id: 'CLOUDY', label: 'Cloudy', emoji: '☁️', effect: 'cloud', strength: 3 },
  {
    id: 'LIGHT_RAIN',
    label: 'Light rain',
    emoji: '🌦️',
    effect: 'rain',
    strength: 1,
  },
  {
    id: 'RAIN',
    label: 'Moderate rain',
    emoji: '🌧️',
    effect: 'rain',
    strength: 2,
  },
  {
    id: 'HEAVY_RAIN',
    label: 'Heavy rain',
    emoji: '🌧️',
    effect: 'rain',
    strength: 3,
  },
  {
    id: 'RAIN_SHOWERS',
    label: 'Rain showers',
    emoji: '🌦️',
    effect: 'rain',
    strength: 1,
  },
  {
    id: 'HEAVY_RAIN_SHOWERS',
    label: 'Heavy rain showers',
    emoji: '🌧️',
    effect: 'rain',
    strength: 3,
  },
  {
    id: 'THUNDERSTORM',
    label: 'Thunderstorm',
    emoji: '⛈️',
    effect: 'storm',
    strength: 2,
  },
  {
    id: 'HEAVY_THUNDERSTORM',
    label: 'Heavy thunderstorm',
    emoji: '⛈️',
    effect: 'storm',
    strength: 3,
  },
  { id: 'SNOW', label: 'Snow', emoji: '❄️', effect: 'snow', strength: 2 },
  { id: 'HAIL', label: 'Hail', emoji: '🌨️', effect: 'hail', strength: 2 },
  { id: 'FOG', label: 'Fog', emoji: '🌫️', effect: 'fog', strength: 2 },
  { id: 'WINDY', label: 'Windy', emoji: '💨', effect: 'wind', strength: 2 },
] as const;

export type GoogleWeatherId = (typeof GOOGLE_WEATHER)[number]['id'];
export type SkyEffect = (typeof GOOGLE_WEATHER)[number]['effect'];

export function skyById(id: GoogleWeatherId) {
  const match = GOOGLE_WEATHER.find(item => item.id === id);
  const fallback = GOOGLE_WEATHER[0];
  if (match) {
    return match;
  }
  if (!fallback) {
    throw new Error('Weather catalog is empty');
  }
  return fallback;
}

export function nextSky(id: GoogleWeatherId): GoogleWeatherId {
  const index = GOOGLE_WEATHER.findIndex(item => item.id === id);
  const following = GOOGLE_WEATHER[index + 1] ?? GOOGLE_WEATHER[0];
  return following ? following.id : 'CLEAR';
}

export interface SkyScene {
  base: string;
  glow: string;
  mist: string;
  ink: 'light' | 'dark';
  title: string;
}

const SCENES: Record<GoogleWeatherId, SkyScene> = {
  CLEAR: {
    base: '#3EB4EA',
    glow: '#FFE08A',
    mist: '#FF8A5B',
    ink: 'dark',
    title: '#1C1917',
  },
  MOSTLY_CLEAR: {
    base: '#5AAFE0',
    glow: '#FFF1B8',
    mist: '#F7C9A2',
    ink: 'dark',
    title: '#1C1917',
  },
  PARTLY_CLOUDY: {
    base: '#7BA7CB',
    glow: '#F4F7FB',
    mist: '#FFD166',
    ink: 'dark',
    title: '#1C1917',
  },
  MOSTLY_CLOUDY: {
    base: '#60788F',
    glow: '#D5DEE8',
    mist: '#8EA0B3',
    ink: 'light',
    title: '#1C1917',
  },
  CLOUDY: {
    base: '#54697C',
    glow: '#C5D0DC',
    mist: '#7E93A6',
    ink: 'light',
    title: '#1C1917',
  },
  LIGHT_RAIN: {
    base: '#355772',
    glow: '#6E93B0',
    mist: '#243E54',
    ink: 'light',
    title: '#102033',
  },
  RAIN: {
    base: '#243E56',
    glow: '#4E7594',
    mist: '#1A3146',
    ink: 'light',
    title: '#FFF8F2',
  },
  HEAVY_RAIN: {
    base: '#152838',
    glow: '#2E4C66',
    mist: '#0E1C2B',
    ink: 'light',
    title: '#FFF8F2',
  },
  RAIN_SHOWERS: {
    base: '#3A6280',
    glow: '#F2D48A',
    mist: '#2A4A62',
    ink: 'light',
    title: '#1C1917',
  },
  HEAVY_RAIN_SHOWERS: {
    base: '#1A3144',
    glow: '#3E627E',
    mist: '#101E2C',
    ink: 'light',
    title: '#FFF8F2',
  },
  THUNDERSTORM: {
    base: '#14182C',
    glow: '#5A3E86',
    mist: '#1C2744',
    ink: 'light',
    title: '#FFF8F2',
  },
  HEAVY_THUNDERSTORM: {
    base: '#0B1020',
    glow: '#6B3A6E',
    mist: '#12182E',
    ink: 'light',
    title: '#FFF8F2',
  },
  SNOW: {
    base: '#D7E8F4',
    glow: '#FFFFFF',
    mist: '#B9D4E8',
    ink: 'dark',
    title: '#1C1917',
  },
  HAIL: {
    base: '#667E96',
    glow: '#F7F9FB',
    mist: '#8FA6BB',
    ink: 'light',
    title: '#1C1917',
  },
  FOG: {
    base: '#C9D1D8',
    glow: '#F7F8F8',
    mist: '#B0BAC2',
    ink: 'dark',
    title: '#1C1917',
  },
  WINDY: {
    base: '#5E7EAE',
    glow: '#F0C14E',
    mist: '#B9A0F0',
    ink: 'light',
    title: '#1C1917',
  },
};

const FALLBACK_SCENE: SkyScene = {
  base: '#3EB4EA',
  glow: '#FFE08A',
  mist: '#FF8A5B',
  ink: 'dark',
  title: '#1C1917',
};

export function skyScene(id: GoogleWeatherId): SkyScene {
  return SCENES[id] ?? FALLBACK_SCENE;
}

export interface SkyHour {
  hour: string;
  celsius: number;
}

export interface SkyReading {
  location: string;
  celsius: number;
  humidity: number;
  windKph: number;
  sunrise: string;
  sunset: string;
  hourly: SkyHour[];
}

const FACTS: Record<
  SkyEffect,
  {
    celsius: number;
    humidity: number;
    windKph: number;
    sunrise: string;
    sunset: string;
  }
> = {
  sun: {
    celsius: 31,
    humidity: 41,
    windKph: 9,
    sunrise: '6:11',
    sunset: '6:09',
  },
  cloud: {
    celsius: 26,
    humidity: 63,
    windKph: 14,
    sunrise: '6:11',
    sunset: '6:09',
  },
  rain: {
    celsius: 22,
    humidity: 84,
    windKph: 18,
    sunrise: '6:14',
    sunset: '5:58',
  },
  storm: {
    celsius: 20,
    humidity: 91,
    windKph: 36,
    sunrise: '6:14',
    sunset: '5:58',
  },
  snow: {
    celsius: 2,
    humidity: 74,
    windKph: 11,
    sunrise: '7:02',
    sunset: '5:21',
  },
  hail: {
    celsius: 8,
    humidity: 77,
    windKph: 28,
    sunrise: '6:40',
    sunset: '5:40',
  },
  fog: {
    celsius: 18,
    humidity: 96,
    windKph: 4,
    sunrise: '6:28',
    sunset: '5:52',
  },
  wind: {
    celsius: 27,
    humidity: 48,
    windKph: 42,
    sunrise: '6:11',
    sunset: '6:09',
  },
};

const HOURS = ['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM'];

export type CoupleName = 'Aarav' | 'Diya';

const PLACES: Record<
  CoupleName,
  { city: string; sunrise: string; sunset: string; shift: number }
> = {
  Aarav: { city: 'Bengaluru', sunrise: '6:14', sunset: '5:58', shift: 0 },
  Diya: { city: 'London', sunrise: '7:48', sunset: '3:52', shift: -12 },
};

export function coupleName(name: string): CoupleName {
  return name === 'Aarav' ? 'Aarav' : 'Diya';
}

export function cityFor(name: string): string {
  return PLACES[coupleName(name)].city;
}

export function skyReading(id: GoogleWeatherId, name: string): SkyReading {
  const sky = skyById(id);
  const facts = FACTS[sky.effect] ?? FACTS.sun;
  const place = PLACES[coupleName(name)];
  const celsius = Math.max(1, facts.celsius - (sky.strength - 1) + place.shift);
  return {
    location: place.city,
    celsius,
    humidity: facts.humidity,
    windKph: facts.windKph,
    sunrise: place.sunrise,
    sunset: place.sunset,
    hourly: HOURS.map((hour, index) => ({
      hour,
      celsius: Math.max(1, celsius - 1 + (index % 3)),
    })),
  };
}
