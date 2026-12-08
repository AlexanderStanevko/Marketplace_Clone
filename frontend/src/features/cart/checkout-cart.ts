import type { QueryClient } from '@tanstack/react-query';

import { orderScope } from '@/entities/order';
import { sessionQuery } from '@/entities/session';
import type { Session } from '@/entities/session';
import { ApiError, clientErrorCodes, publicErrorCodes, refreshMarketplace } from '@/shared/api';

import { accountCart, accountSession, publishPurchase } from './cart-api';
import { availableIssue } from './cart-policy';
import { exclusiveCart, readCartStorage } from './cart-storage';
import type { CartState } from './cart.types';

export async function refreshAccountCart(client: QueryClient, owner: string, cancelCurrent = true) {
  const query = accountCart(owner);
  if (cancelCurrent) {
    await client.cancelQueries({ queryKey: query.queryKey, exact: true });
  }
  return client.fetchQuery({ ...query, staleTime: 0, networkMode: 'always' });
}

export function withCheckoutCart<T>(
  client: QueryClient,
  owner: string,
  work: (session: Session) => Promise<T>,
  wait?: AbortSignal,
) {
  return exclusiveCart(async () => {
    const { items, pending, unreadable, invalidPending } = readCartStorage();
    const session = accountSession(client);
    if (session?.user.id !== owner) {
      throw new ApiError(publicErrorCodes.authenticationRequired);
    }
    if (items.length || pending || unreadable || invalidPending) {
      throw new ApiError(clientErrorCodes.cartBusy);
    }
    const result = await work(session);
    if (accountSession(client)?.user.id !== owner) {
      throw new ApiError(publicErrorCodes.authenticationRequired);
    }
    return result;
  }, wait).catch((error: unknown) => {
    if (
      error instanceof ApiError &&
      (error.code === publicErrorCodes.authenticationRequired ||
        error.code === publicErrorCodes.csrfValidationFailed)
    ) {
      void client.invalidateQueries({ queryKey: sessionQuery.queryKey, exact: true });
    }
    throw error;
  });
}

export function canCheckout(cart: CartState | undefined) {
  return !!cart?.items.length && cart.items.every((line) => line.availability === availableIssue);
}

export function refreshAfterPurchase(client: QueryClient, owner: string) {
  publishPurchase();
  return reconcilePurchase(client, owner);
}

export function reconcilePurchase(client: QueryClient, owner: string | undefined) {
  const orders = owner ? { queryKey: orderScope(owner) } : undefined;
  if (orders) {
    void client.cancelQueries(orders).then(() => client.invalidateQueries(orders));
  }
  void refreshMarketplace(client);
  if (owner && accountSession(client)?.user.id === owner) {
    const cart = { queryKey: accountCart(owner).queryKey, exact: true };
    void client.cancelQueries(cart).then(() => client.invalidateQueries(cart));
  }
}
