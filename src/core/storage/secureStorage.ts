import {
  ACCESSIBLE,
  getGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';

import { StorageError } from '../errors/AppError';
import { KeychainServices } from './storageKeys';

const options = {
  service: KeychainServices.session,
  accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const secureStorage = {
  async getSession(): Promise<string | null> {
    try {
      const result = await getGenericPassword(options);
      if (!result) {
        return null;
      }
      return result.password;
    } catch (error) {
      throw new StorageError('The secure session could not be read.', error);
    }
  },

  async setSession(value: string): Promise<void> {
    try {
      const saved = await setGenericPassword('session', value, options);
      if (!saved) {
        throw new StorageError('The secure session could not be saved.');
      }
    } catch (error) {
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError('The secure session could not be saved.', error);
    }
  },

  async clearSession(): Promise<void> {
    try {
      await resetGenericPassword(options);
    } catch (error) {
      throw new StorageError('The secure session could not be cleared.', error);
    }
  },
};
