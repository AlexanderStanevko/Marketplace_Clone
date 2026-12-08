import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

import { sessionQuery } from '@/entities/session';

import { accountCart, guestPreview, watchCartChanges } from './cart-api';
import { needsReview, runCartChange } from './cart-operations';
import { cartLimits } from './cart-policy';
import { emptyCartStorage, readCartStorage, subscribeCart } from './cart-storage';
import type { CartChange } from './cart.types';

export function useCartMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: CartChange) => runCartChange(client, change),
    networkMode: 'always',
    gcTime: 0,
    retry: false,
  });
}

export function useCart(showPreview = false) {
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
  });
  const mutation = useCartMutation();
  const state = buyer ? account.data?.cart : guest ? preview.data : undefined;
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
    awaitingData:
      (guest && items.length > 0 && preview.isPending && showPreview) ||
      (!!buyer && !merging && account.isPending),
    error: session.error ?? (buyer ? account.error : guest ? preview.error : null),
    blocked: pending !== null || merging || invalidPending || (!!buyer && unreadable),
    storageError: invalidPending || (!!buyer && unreadable),
    wrongAccount: session.isSuccess && pending !== null && pending.owner !== buyer,
    review,
    reviewMerge: pending?.operation === 'merge',
    canRetry:
      !!buyer && !unreadable && !invalidPending && (pending ? pending.owner === buyer : merging),
    change: mutation.mutateAsync,
    isChanging: mutation.isPending,
    lastChangeSucceeded: mutation.isSuccess,
    changeError: mutation.error,
    retryRead() {
      if (session.isError) {
        return session.refetch();
      }
      return buyer ? account.refetch() : preview.refetch();
    },
    perOfferLimit: cartLimits.perOffer,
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
  useEffect(() => watchCartChanges(client), [client]);
  useEffect(() => {
    if (owner && items.length > 0 && !pending && !unreadable && !invalidPending) {
      // The persisted retry record drives error recovery in the cart.
      void runCartChange(client, { kind: 'merge' }).catch(() => undefined);
    }
  }, [client, items, owner, pending, unreadable, invalidPending]);
}
