import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { absoluteUrl } from '../../vinyl/api/vinylApi';
import {
  readRandomWish,
  readWishDetail,
  readWishlistView,
  type SurpriseStatus,
  type WishDetailView,
  type WishReaction,
  type WishStatus,
  type WishView,
  type WishWriteInput,
  type WishlistView,
} from '../model/wishlist';

function withAbsoluteMedia(wish: WishView): WishView {
  return {
    ...wish,
    coverUrl: wish.coverUrl ? absoluteUrl(wish.coverUrl) : null,
    mediaUrls: wish.mediaUrls.map(url => absoluteUrl(url)),
  };
}

function readBoard(payload: unknown): WishlistView {
  const view = readWishlistView(payload);
  return { ...view, wishes: view.wishes.map(withAbsoluteMedia) };
}

export async function fetchWishlist(): Promise<WishlistView> {
  const response = await apiClient.get(apiContract.couples.wishlistView.path);
  return readBoard(readSuccessData(response.data));
}

export async function fetchWish(wishId: string): Promise<WishDetailView> {
  const response = await apiClient.get(
    fillPath(apiContract.couples.wishDetail.path, { wishId }),
  );
  const detail = readWishDetail(readSuccessData(response.data));
  return {
    ...withAbsoluteMedia(detail),
    comments: detail.comments,
    history: detail.history,
  };
}

export async function createWish(input: WishWriteInput): Promise<WishlistView> {
  const response = await apiClient.post(
    apiContract.couples.wishCreate.path,
    input,
  );
  return readBoard(readSuccessData(response.data));
}

export async function updateWish(
  wishId: string,
  input: Partial<WishWriteInput>,
): Promise<WishlistView> {
  const response = await apiClient.patch(
    fillPath(apiContract.couples.wishUpdate.path, { wishId }),
    input,
  );
  return readBoard(readSuccessData(response.data));
}

export async function deleteWish(wishId: string): Promise<WishlistView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.wishDelete.path, { wishId }),
  );
  return readBoard(readSuccessData(response.data));
}

export async function changeWishStatus(
  wishId: string,
  status: WishStatus,
): Promise<WishlistView> {
  const response = await apiClient.patch(
    fillPath(apiContract.couples.wishStatus.path, { wishId }),
    { status },
  );
  return readBoard(readSuccessData(response.data));
}

export async function reactToWish(
  wishId: string,
  reaction: WishReaction,
): Promise<WishlistView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishReact.path, { wishId }),
    { reaction },
  );
  return readBoard(readSuccessData(response.data));
}

export async function removeWishReaction(
  wishId: string,
): Promise<WishlistView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.wishUnreact.path, { wishId }),
  );
  return readBoard(readSuccessData(response.data));
}

export async function commentOnWish(
  wishId: string,
  body: string,
): Promise<WishDetailView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishComment.path, { wishId }),
    { body },
  );
  const detail = readWishDetail(readSuccessData(response.data));
  return {
    ...withAbsoluteMedia(detail),
    comments: detail.comments,
    history: detail.history,
  };
}

export async function deleteWishComment(
  wishId: string,
  commentId: string,
): Promise<WishDetailView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.wishCommentDelete.path, { wishId, commentId }),
  );
  const detail = readWishDetail(readSuccessData(response.data));
  return {
    ...withAbsoluteMedia(detail),
    comments: detail.comments,
    history: detail.history,
  };
}

export async function confirmWishMatch(matchId: string): Promise<WishlistView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishMatchConfirm.path, { matchId }),
    {},
  );
  return readBoard(readSuccessData(response.data));
}

export async function dismissWishMatch(matchId: string): Promise<WishlistView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishMatchDismiss.path, { matchId }),
    {},
  );
  return readBoard(readSuccessData(response.data));
}

export async function planWishSurprise(
  wishId: string,
  status: SurpriseStatus,
): Promise<WishlistView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishSurprise.path, { wishId }),
    { status },
  );
  return readBoard(readSuccessData(response.data));
}

export async function updateWishSurprise(
  wishId: string,
  status: SurpriseStatus,
): Promise<WishlistView> {
  const response = await apiClient.patch(
    fillPath(apiContract.couples.wishSurprise.path, { wishId }),
    { status },
  );
  return readBoard(readSuccessData(response.data));
}

export async function endWishSurprise(wishId: string): Promise<WishlistView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.wishSurprise.path, { wishId }),
  );
  return readBoard(readSuccessData(response.data));
}

export async function pickRandomWish(
  excludeIds: string[],
): Promise<WishView | null> {
  const response = await apiClient.get(apiContract.couples.wishRandom.path, {
    params:
      excludeIds.length > 0 ? { exclude: excludeIds.join(',') } : undefined,
  });
  const wish = readRandomWish(readSuccessData(response.data));
  return wish ? withAbsoluteMedia(wish) : null;
}

export async function completeWish(
  wishId: string,
  input: { mediaKey?: string; note?: string },
): Promise<WishlistView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishComplete.path, { wishId }),
    input,
  );
  return readBoard(readSuccessData(response.data));
}

export async function planWishDate(
  wishId: string,
  meetupAt: string,
): Promise<WishlistView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.wishPlan.path, { wishId }),
    { meetupAt },
  );
  return readBoard(readSuccessData(response.data));
}
