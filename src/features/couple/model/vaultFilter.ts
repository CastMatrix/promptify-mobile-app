import type { ApiMemory } from './memoryParse';
import type { VaultFilter } from './types';

/**
 * Maps a Vault tab to the API memory kind it lists. The "moment" tab holds
 * mood memories; "all" leaves the kind unset so every kind comes back.
 */
export function vaultFilterToKind(
  filter: VaultFilter,
): ApiMemory['kind'] | undefined {
  switch (filter) {
    case 'all':
      return undefined;
    case 'moment':
      return 'mood';
    default:
      return filter;
  }
}
