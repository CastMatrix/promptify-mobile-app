import { countdownParts, padTime } from '../../features/couple/model/time';
import { strokeToPath } from '../../features/couple/model/doodle';

describe('couple helpers', () => {
  it('formats a countdown and an empty doodle path', () => {
    expect(countdownParts(1_000_000, 1_000_000).ended).toBe(true);
    expect(countdownParts(86_400_000 + 3_600_000, 0)).toEqual({
      days: 1,
      hours: 1,
      minutes: 0,
      ended: false,
    });
    expect(padTime(6)).toBe('06');
    expect(strokeToPath([])).toBe('');
  });
});
