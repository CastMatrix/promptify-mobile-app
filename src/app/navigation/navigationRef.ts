import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from './navigationTypes';

/**
 * The app-wide navigation ref. Components that live outside a navigator
 * (the floating chat button, push-notification deep links) drive
 * navigation through this ref instead of hooks — `useNavigationState`
 * and friends only work inside a navigator's subtree.
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** Navigate by name from anywhere (no-op until the container is ready). */
export function navigateFromRoot(name: string, params?: object): void {
  if (!navigationRef.isReady()) {
    return;
  }
  (navigationRef.navigate as (n: string, p?: object) => void)(name, params);
}
