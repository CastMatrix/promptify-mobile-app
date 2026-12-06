module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/src/tests/mocks/native.ts'],
  testMatch: [
    '<rootDir>/src/tests/**/*.test.ts',
    '<rootDir>/src/tests/**/*.test.tsx',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-reanimated|react-native-worklets|react-native-gesture-handler|react-native-screens|react-native-svg|react-native-mmkv|react-native-nitro-modules|@react-native-community|react-native-config|react-native-keychain)/)',
  ],
};
