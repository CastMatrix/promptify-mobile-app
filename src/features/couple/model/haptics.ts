import { Platform, Vibration } from 'react-native';

import type { HapticPattern } from './types';

const SEQUENCES: Record<HapticPattern, number[]> = {
  heartbeat: [0, 90, 70, 120],
  double_tap: [0, 45, 90, 45],
  gentle_wave: [0, 30, 50, 30, 50, 30, 70, 30],
};

export const HAPTIC_OPTIONS: {
  id: HapticPattern;
  emoji: string;
  label: string;
}[] = [
  { id: 'heartbeat', emoji: '❤️', label: 'Lub-dub' },
  { id: 'double_tap', emoji: '✨', label: 'Tap-tap' },
  { id: 'gentle_wave', emoji: '🌊', label: 'Pulse' },
];

export function hapticTitle(pattern: HapticPattern): string {
  if (pattern === 'heartbeat') {
    return 'Heartbeat';
  }
  if (pattern === 'double_tap') {
    return 'Double Tap';
  }
  return 'Gentle Wave';
}

export function playHapticPattern(pattern: HapticPattern): void {
  const sequence = SEQUENCES[pattern];
  try {
    if (Platform.OS === 'android') {
      Vibration.vibrate(sequence);
      return;
    }
    if (Platform.OS === 'ios') {
      Vibration.vibrate(sequence[1] ?? 40);
    }
  } catch {
    // Devices without a vibrator, including web, ignore the tap.
  }
}
