jest.mock('react-native-config', () => ({
  APP_ENV: 'development',
  API_BASE_URL: 'http://10.0.2.2:3000',
  API_TIMEOUT_MS: '15000',
}));

jest.mock('react-native-mmkv', () => ({
  createMMKV: () => {
    const data = new Map<string, string>();
    return {
      set: (key: string, value: string) => data.set(key, value),
      getString: (key: string) => data.get(key),
      remove: (key: string) => data.delete(key),
      clearAll: () => data.clear(),
    };
  },
}));

jest.mock('react-native-keychain', () => {
  let secret: string | null = null;
  return {
    ACCESSIBLE: {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WhenUnlockedThisDeviceOnly',
    },
    setGenericPassword: async (_username: string, password: string) => {
      secret = password;
      return true;
    },
    getGenericPassword: async () =>
      secret
        ? { username: 'session', password: secret, service: 'test' }
        : false,
    resetGenericPassword: async () => {
      secret = null;
      return true;
    },
  };
});

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: () => () => undefined,
  fetch: async () => ({
    isConnected: true,
    isInternetReachable: true,
    type: 'wifi',
  }),
}));

jest.mock('react-native-localize', () => ({
  getLocales: () => [
    {
      languageCode: 'en',
      countryCode: 'US',
      languageTag: 'en-US',
      isRTL: false,
    },
  ],
  getNumberFormatSettings: () => ({
    decimalSeparator: '.',
    groupingSeparator: ',',
  }),
  getCalendar: () => 'gregorian',
  getCountry: () => 'US',
  getCurrencies: () => ['USD'],
  getTemperatureUnit: () => 'celsius',
  getTimeZone: () => 'UTC',
  uses24HourClock: () => false,
  usesMetricSystem: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
}));
