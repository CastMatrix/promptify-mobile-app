export const StorageKeys = {
  theme: 'preferences.theme',
  locationSharing: 'preferences.locationSharing',
  locationPermissionAsked: 'preferences.locationPermissionAsked',
  locationPermissionGranted: 'preferences.locationPermissionGranted',
  session: 'auth.session',
  appConfig: 'remote.appConfig',
  chatFabPosition: 'preferences.chatFabPosition',
} as const;

export const KeychainServices = {
  session: 'com.castmatrix.promptify.session',
} as const;
