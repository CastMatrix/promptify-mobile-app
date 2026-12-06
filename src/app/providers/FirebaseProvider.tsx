import { useEffect, type ReactNode } from 'react';

import { refreshRemoteConfig } from '../../core/firebase/remoteConfig';

export function FirebaseProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    void refreshRemoteConfig();
  }, []);
  return children;
}
