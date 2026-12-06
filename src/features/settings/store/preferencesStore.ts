import { create } from 'zustand';

import { localStorage } from '../../../core/storage/localStorage';
import { StorageKeys } from '../../../core/storage/storageKeys';

export type ThemePreference = 'system' | 'light' | 'dark';

function readTheme(): ThemePreference {
  const value = localStorage.getString(StorageKeys.theme);
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
}

interface PreferencesState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

export const usePreferencesStore = create<PreferencesState>(set => ({
  theme: readTheme(),
  setTheme: theme => {
    localStorage.setString(StorageKeys.theme, theme);
    set({ theme });
  },
}));
