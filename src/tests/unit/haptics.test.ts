import {
  HAPTIC_OPTIONS,
  isHapticPattern,
} from '../../features/couple/model/haptics';

describe('isHapticPattern', () => {
  it('accepts every catalog pattern', () => {
    for (const option of HAPTIC_OPTIONS) {
      expect(isHapticPattern(option.id)).toBe(true);
    }
  });

  it('rejects anything else', () => {
    expect(isHapticPattern('sparkle')).toBe(false);
    expect(isHapticPattern('')).toBe(false);
    expect(isHapticPattern(undefined)).toBe(false);
    expect(isHapticPattern(null)).toBe(false);
    expect(isHapticPattern(42)).toBe(false);
    expect(isHapticPattern({ pattern: 'kiss' })).toBe(false);
  });
});
