import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchWish, fetchWishlist } from '../api/wishlistApi';
import { absoluteUrl } from '../../vinyl/api/vinylApi';
import {
  readWishlistView,
  type WishDetailView,
  type WishlistView,
} from '../model/wishlist';

function withAbsoluteBoard(view: WishlistView): WishlistView {
  return {
    ...view,
    wishes: view.wishes.map(wish => ({
      ...wish,
      coverUrl: wish.coverUrl ? absoluteUrl(wish.coverUrl) : null,
      mediaUrls: wish.mediaUrls.map(url => absoluteUrl(url)),
    })),
  };
}

export const WISHLIST_UPDATE_EVENT = 'partner:wishlist:update';

export const wishlistKeys = {
  view: ['couple', 'wishlist'] as const,
  wish: (wishId: string) => ['couple', 'wishlist', wishId] as const,
};

export function useWishlistView() {
  return useQuery({
    queryKey: wishlistKeys.view,
    queryFn: fetchWishlist,
    staleTime: 10_000,
    retry: false,
  });
}

export function useWishDetail(wishId: string) {
  return useQuery({
    queryKey: wishlistKeys.wish(wishId),
    queryFn: () => fetchWish(wishId),
    staleTime: 5_000,
    retry: false,
  });
}

/** Partner pushes replace the board. Detail screens refetch so comments stay current. */
export function useWishlistSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(WISHLIST_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<WishlistView>(
          wishlistKeys.view,
          withAbsoluteBoard(readWishlistView(payload)),
        );
        void client.invalidateQueries({ queryKey: ['couple', 'wishlist'] });
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}

export function writeWishlist(
  client: ReturnType<typeof useQueryClient>,
  view: WishlistView,
): void {
  client.setQueryData(wishlistKeys.view, view);
}

export function writeWishDetail(
  client: ReturnType<typeof useQueryClient>,
  detail: WishDetailView,
): void {
  client.setQueryData(wishlistKeys.wish(detail.id), detail);
}
