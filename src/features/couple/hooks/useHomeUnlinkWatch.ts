import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import i18n from '../../../localization/i18n';
import { realtimeClient } from '../../../core/realtime/socketClient';
import { useToast } from '../../../design-system/components/AppToast';
import type { PartnerHome } from '../../vinyl/model/types';
import { vinylKeys } from '../../vinyl/hooks/useVinylRecords';

export const HOME_UNLINKED_EVENT = 'home:unlinked';

/**
 * When either partner unlinks, the server tells both phones live. The
 * initiator already refreshed their home query; this covers the other
 * phone, whose gate effect then drops it back to the invite screen and
 * stops location watching.
 */
export function useHomeUnlinkWatch(): void {
  const client = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    const unsubscribe = realtimeClient.on(HOME_UNLINKED_EVENT, payload => {
      void client
        .invalidateQueries({ queryKey: vinylKeys.home })
        .catch(() => undefined);
      // The initiator already saw the confirmation in Settings; only the
      // partner phone needs telling.
      const byUserId = (payload as { byUserId?: unknown } | null)?.byUserId;
      const youId = client.getQueryData<PartnerHome>(vinylKeys.home)?.youId;
      if (byUserId !== youId) {
        toast.show(i18n.t('home.unlinkedToast'));
      }
    });
    return unsubscribe;
  }, [client, toast]);
}
