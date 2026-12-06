import type { LinkingOptions } from '@react-navigation/native';

import type { RootStackParamList } from './navigationTypes';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['promptify://'],
  config: {
    screens: {
      Auth: 'auth',
      Main: 'app',
    },
  },
};
