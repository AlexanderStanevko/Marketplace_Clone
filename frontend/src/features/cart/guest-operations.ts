import type { QueryClient } from '@tanstack/react-query';

import { ApiError, clientErrorCodes, publicErrorCodes } from '@/shared/api';

import { accountSession, guestPreview } from './cart-api';
import { availableIssue } from './cart-policy';
import { writeGuest } from './cart-storage';
import { canonicalItems, validItems } from './cart-validation';
import type { CartChange, CartItem } from './cart.types';

export async function changeGuest(client: QueryClient, items: CartItem[], change: CartChange) {
  if (change.kind === 'clear') {
    writeGuest([]);
    return;
  }
  if (change.kind !== 'add' && change.kind !== 'set' && change.kind !== 'remove') {
    throw new ApiError(clientErrorCodes.cartBusy);
  }
  const previous = items.find(({ offerId }) => offerId === change.offerId)?.quantity ?? 0;
  const quantity =
    change.kind === 'add' ? previous + 1 : change.kind === 'set' ? change.quantity : 0;
  if (quantity === previous) {
    return;
  }
  const next = canonicalItems([
    ...items.filter(({ offerId }) => offerId !== change.offerId),
    ...(quantity ? [{ offerId: change.offerId, quantity }] : []),
  ]);
  if (!validItems(next)) {
    throw new ApiError(publicErrorCodes.cartLimitExceeded);
  }
  if (next.length > 0) {
    const preview = await client.fetchQuery({
      ...guestPreview(next),
      staleTime: 0,
      networkMode: 'always',
    });
    if (
      quantity > previous &&
      preview.items.find(({ offerId }) => offerId === change.offerId)?.availability !==
        availableIssue
    ) {
      // Recheck the committed quantities separately from the rejected proposed ones.
      void client.invalidateQueries({ queryKey: guestPreview(items).queryKey, exact: true });
      throw new ApiError(publicErrorCodes.cartOfferUnavailable);
    }
    if (accountSession(client) !== null) {
      throw new ApiError(publicErrorCodes.authenticationRequired);
    }
  }
  writeGuest(next);
}
