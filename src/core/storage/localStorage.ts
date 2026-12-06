import { createMMKV } from 'react-native-mmkv';

import { logger } from '../logging/logger';

export interface KeyValueStore {
  getString(key: string): string | undefined;
  setString(key: string, value: string): void;
  remove(key: string): void;
  clearAll(): void;
}

function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getString: key => data.get(key),
    setString: (key, value) => {
      data.set(key, value);
    },
    remove: key => {
      data.delete(key);
    },
    clearAll: () => {
      data.clear();
    },
  };
}

function createLocalStore(): KeyValueStore {
  try {
    const mmkv = createMMKV({ id: 'promptify.preferences' });
    return {
      getString: key => mmkv.getString(key),
      setString: (key, value) => {
        mmkv.set(key, value);
      },
      remove: key => {
        mmkv.remove(key);
      },
      clearAll: () => {
        mmkv.clearAll();
      },
    };
  } catch (error) {
    logger.error(
      'MMKV is unavailable. Preferences will stay in memory for this launch.',
      error,
    );
    return memoryStore();
  }
}

export const localStorage: KeyValueStore = createLocalStore();
