import { create } from 'zustand';

import { localStorage } from '../../../core/storage/localStorage';
import { StorageKeys } from '../../../core/storage/storageKeys';

function readFlag(key: string): boolean {
  return localStorage.getString(key) === 'true';
}

interface LocationSharingState {
  sharingEnabled: boolean;
  /** The entry prompt has run on this device, so the OS dialog is not shown again. */
  permissionAsked: boolean;
  /** The last known answer from the OS permission prompt. */
  permissionGranted: boolean;
  setSharingEnabled: (enabled: boolean) => void;
  setPermissionAsked: (asked: boolean) => void;
  setPermissionGranted: (granted: boolean) => void;
}

/**
 * The user's opt-in and permission answers, remembered on this device like
 * the theme preference. The entry prompt in useLocationSharing asks once;
 * after that the Settings switch drives everything from these flags.
 */
export const useLocationSharingStore = create<LocationSharingState>(set => ({
  sharingEnabled: readFlag(StorageKeys.locationSharing),
  permissionAsked: readFlag(StorageKeys.locationPermissionAsked),
  permissionGranted: readFlag(StorageKeys.locationPermissionGranted),
  setSharingEnabled: enabled => {
    localStorage.setString(
      StorageKeys.locationSharing,
      enabled ? 'true' : 'false',
    );
    set({ sharingEnabled: enabled });
  },
  setPermissionAsked: asked => {
    localStorage.setString(
      StorageKeys.locationPermissionAsked,
      asked ? 'true' : 'false',
    );
    set({ permissionAsked: asked });
  },
  setPermissionGranted: granted => {
    localStorage.setString(
      StorageKeys.locationPermissionGranted,
      granted ? 'true' : 'false',
    );
    set({ permissionGranted: granted });
  },
}));
