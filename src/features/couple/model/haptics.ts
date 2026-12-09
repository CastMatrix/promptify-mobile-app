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

let iosPulses: ReturnType<typeof setTimeout>[] = [];

function playIosPattern(sequence: number[]): void {
  iosPulses.forEach(clearTimeout);
  iosPulses = [];
  let elapsed = 0;
  sequence.forEach((step, index) => {
    if (index % 2 === 1) {
      const at = elapsed;
      iosPulses.push(
        setTimeout(() => {
          Vibration.vibrate(step);
        }, at),
      );
    }
    elapsed += step;
  });
}

export function playHapticPattern(pattern: HapticPattern): void {
  const sequence = SEQUENCES[pattern];
  try {
    if (Platform.OS === 'android') {
      Vibration.vibrate(sequence);
      return;
    }
    if (Platform.OS === 'ios') {
      playIosPattern(sequence);
    }
  } catch {
    // Devices without a vibrator, including web, ignore the tap.
  }
}
