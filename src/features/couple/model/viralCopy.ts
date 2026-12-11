import type { MoodWeather, RedHandedBadge } from './types';

export const RED_HANDED_BADGES: Record<RedHandedBadge['category'], string> = {
  scrolling: 'Scrolling Reels for 45 mins 👀',
  coding: 'Grinding on VS Code 💻',
  late_night: 'Up past 2 AM again 🚨',
};

export const WEATHER_LOOK: Record<
  MoodWeather['weatherMode'],
  { label: string; wash: string; accent: string }
> = {
  sunny_glow: { label: 'Sunny Glow', wash: '#FFD166', accent: '#FF6B6B' },
  cozy_rain: { label: 'Cozy Rain', wash: '#7EC8E3', accent: '#B087FA' },
  late_neon: { label: 'Late-Night Neon', wash: '#2A2040', accent: '#FF6B6B' },
  date_sparks: { label: 'Date Sparks', wash: '#FF6B6B', accent: '#FFD166' },
};

export const FOIL_COLOR = {
  gold: '#FFD166',
  silver: '#E4E4E7',
  rose: '#FF6B6B',
} as const;

export function moodToWeather(label: string): MoodWeather['weatherMode'] {
  if (label === 'Sleepy') {
    return 'late_neon';
  }
  if (label === 'Eating') {
    return 'cozy_rain';
  }
  if (label === 'Miss u') {
    return 'date_sparks';
  }
  return 'sunny_glow';
}
