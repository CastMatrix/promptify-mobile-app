import { vaultFilterToKind } from '../../features/couple/model/vaultFilter';

describe('vaultFilterToKind', () => {
  it('leaves the kind unset for the all tab', () => {
    expect(vaultFilterToKind('all')).toBeUndefined();
  });

  it('maps the moment tab to mood memories', () => {
    expect(vaultFilterToKind('moment')).toBe('mood');
  });

  it('passes doodle, snap, and qa through unchanged', () => {
    expect(vaultFilterToKind('doodle')).toBe('doodle');
    expect(vaultFilterToKind('snap')).toBe('snap');
    expect(vaultFilterToKind('qa')).toBe('qa');
  });
});
