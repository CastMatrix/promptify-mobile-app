import { Platform, Vibration } from 'react-native';

import type { HapticPattern } from './types';

/**
 * Timing patterns for Vibration.vibrate: [delay, vibrate, pause, vibrate, ...].
 * Longer vibrate steps stand in for stronger intensity on phones without amplitude control.
 */
const SEQUENCES: Record<HapticPattern, number[]> = {
  // Two gentle pulses, short pause, then the pair again.
  heartbeat: [0, 55, 70, 90, 180, 55, 70, 90],
  kiss: [0, 22, 55, 22],
  hug: [0, 90, 45, 220, 70, 70],
  miss_you: [0, 45, 240, 75, 240, 120],
  love_you: [0, 40, 110, 40, 110, 40],
  good_night: [0, 55, 200, 40, 240, 28],
  gentle_touch: [0, 32],
  // Slow, calming pulses.
  reassurance: [0, 50, 280, 50, 280, 50],
};

export const HAPTIC_OPTIONS: {
  id: HapticPattern;
  emoji: string;
  label: string;
  meaning: string;
}[] = [
  {
    id: 'heartbeat',
    emoji: '💓',
    label: 'Heartbeat',
    meaning: "I'm thinking about you.",
  },
  {
    id: 'kiss',
    emoji: '😘',
    label: 'Kiss',
    meaning: 'Sending you a kiss.',
  },
  {
    id: 'hug',
    emoji: '🫂',
    label: 'Hug',
    meaning: "Imagine I'm hugging you.",
  },
  {
    id: 'miss_you',
    emoji: '🥺',
    label: 'Miss You',
    meaning: 'I wish you were here.',
  },
  {
    id: 'love_you',
    emoji: '❤️',
    label: 'Love You',
    meaning: 'I love you.',
  },
  {
    id: 'good_night',
    emoji: '🌙',
    label: 'Good Night',
    meaning: 'Sleep well. I am here.',
  },
  {
    id: 'gentle_touch',
    emoji: '✨',
    label: 'Gentle Touch',
    meaning: 'Sending you a little touch.',
  },
  {
    id: 'reassurance',
    emoji: '🕊️',
    label: 'Reassurance',
    meaning: 'You are safe. I am with you.',
  },
];

export function hapticTitle(pattern: HapticPattern): string {
  return HAPTIC_OPTIONS.find(option => option.id === pattern)?.label ?? 'Pulse';
}

export function hapticMeaning(pattern: HapticPattern): string {
  return (
    HAPTIC_OPTIONS.find(option => option.id === pattern)?.meaning ??
    'Thinking of you.'
  );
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

const PATTERN_IDS: ReadonlySet<string> = new Set(
  HAPTIC_OPTIONS.map(option => option.id),
);

export function isHapticPattern(value: unknown): value is HapticPattern {
  return typeof value === 'string' && PATTERN_IDS.has(value);
}

export function playHapticPattern(pattern: HapticPattern): void {
  playSequence(SEQUENCES[pattern]);
}

export function hapticTonearmPickup(): void {
  playSequence([0, 20]);
}

export function hapticTonearmRest(): void {
  playSequence([0, 20]);
}

export function hapticTonearmReached(): void {
  playSequence([0, 50]);
}

export function hapticNeedleDrop(): void {
  playSequence([0, 14]);
}

export function hapticPause(): void {
  playSequence([0, 20]);
}

export function hapticChangeRecord(): void {
  playSequence([0, 16, 110, 16]);
}

export function hapticFlipSide(): void {
  playSequence([0, 32]);
}

/** One ratchet click as a wheel slice passes the pointer while spinning. */
export function hapticWheelTick(): void {
  playSequence([0, 9]);
}

/** A soft double-thump when the wheel settles on its slice. */
export function hapticWheelLand(): void {
  playSequence([0, 22, 70, 14, 60, 30]);
}

function playSequence(sequence: number[]): void {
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
