import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

import { sessionQuery } from '@/entities/session';

import { accountCart, guestPreview, watchCartChanges } from './cart-api';
import { needsReview, runCartChange } from './cart-operations';
import { emptyCartStorage, readCartStorage, subscribeCart } from './cart-storage';
import type { CartChange, PurchaseCartStatus } from './cart.types';
import { reconcilePurchase } from './checkout-cart';

export function useCartMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: CartChange) => runCartChange(client, change),
    networkMode: 'always',
    gcTime: 0,
    retry: false,
  });
}

function useCartState(showPreview = false) {
  const session = useQuery(sessionQuery);
  const { items, pending, unreadable, invalidPending } = useSyncExternalStore(
    subscribeCart,
    readCartStorage,
    emptyCartStorage,
  );
  const buyer = session.isSuccess ? session.data?.user.id : undefined;
  const guest = session.isSuccess && session.data === null;
  const merging = buyer !== undefined && items.length > 0;
  const holdingMerge =
    merging && (!pending || (pending.owner === buyer && pending.operation === 'merge'));
  const review = pending !== null && pending.owner === buyer && needsReview(pending);
  const account = useQuery({
    ...accountCart(buyer ?? ''),
    enabled: !!buyer && (!holdingMerge || review),
  });
  const preview = useQuery({
    ...guestPreview(items),
    enabled: guest && showPreview && items.length > 0,
    ...(guest && items.length > 0 ? { placeholderData: keepPreviousData } : {}),
  });
  const state = buyer ? account.data?.cart : guest && items.length > 0 ? preview.data : undefined;
  const blocked = pending !== null || merging || invalidPending || (!!buyer && unreadable);
  const error = session.error ?? (buyer ? account.error : guest ? preview.error : null);
  return {
    state,
    signedOut: guest,
    quantity: buyer
      ? (state?.quantity ?? 0)
      : guest
        ? items.reduce((sum, item) => sum + item.quantity, 0)
        : 0,
    merge: buyer ? (account.data?.merge ?? []) : [],
    awaitingIdentity: session.isPending,
    refreshingSelection: guest && preview.isPlaceholderData,
    awaitingData:
      (guest && items.length > 0 && preview.isPending && showPreview) ||
      (!!buyer && !merging && account.isPending),
    error,
    blocked,
    purchaseItems: guest && !unreadable ? items : buyer ? account.data?.cart.items : undefined,
    storageError: invalidPending || (!!buyer && unreadable),
    wrongAccount: session.isSuccess && pending !== null && pending.owner !== buyer,
    review,
    reviewMerge: pending?.operation === 'merge',
    canRetry:
      !!buyer && !unreadable && !invalidPending && (pending ? pending.owner === buyer : merging),
    retryRead() {
      if (session.isError) {
        return session.refetch();
      }
      return buyer ? account.refetch() : preview.refetch();
    },
  };
}

export function usePurchaseCart() {
  const { purchaseItems, blocked, error, signedOut } = useCartState();
  let status: PurchaseCartStatus = 'checkingCart';
  if (blocked) {
    status = 'pending';
  } else if (error || (signedOut && !purchaseItems)) {
    status = 'cartStatusUnavailable';
  } else if (purchaseItems) {
    status = 'ready';
  }
  return {
    items: purchaseItems,
    status,
  };
}

export function useCart(showPreview = false) {
  const state = useCartState(showPreview);
  const mutation = useCartMutation();
  return {
    ...state,
    change: mutation.mutateAsync,
    isChanging: mutation.isPending,
    changeError: mutation.error,
  };
}

export function useCartReconciliation() {
  const client = useQueryClient();
  const session = useQuery(sessionQuery);
  const { items, pending, unreadable, invalidPending } = useSyncExternalStore(
    subscribeCart,
    readCartStorage,
    emptyCartStorage,
  );
  const owner = session.isSuccess ? session.data?.user.id : undefined;
  useEffect(() => watchCartChanges(client, (buyer) => reconcilePurchase(client, buyer)), [client]);
  useEffect(() => {
    if (owner && items.length > 0 && !pending && !unreadable && !invalidPending) {
      // The persisted retry record drives error recovery in the cart.
      void runCartChange(client, { kind: 'merge' }).catch(() => undefined);
    }
  }, [client, items, owner, pending, unreadable, invalidPending]);
}
