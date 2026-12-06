module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: [
    'node_modules/',
    'android/',
    'ios/',
    'coverage/',
    'package-lock.json',
  ],
  rules: {
    // Colors and spacing are applied from the theme at render time.
    'react-native/no-inline-styles': 'off',
    // `void` marks promises that are intentionally not awaited.
    'no-void': 'off',
    'react/no-unstable-nested-components': ['error', { allowAsProps: true }],
  },
};
