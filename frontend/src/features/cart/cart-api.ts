import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { accountQueryNamespace, csrfHeader, sessionQuery } from '@/entities/session';
import type { Session } from '@/entities/session';
import { ApiError, clientErrorCodes, getJSON, idempotencyHeader, sendJSON } from '@/shared/api';

import { cartPath, cartQueryPolicy, cartStorage } from './cart-policy';
import { canonicalItems, parseCart, parseOutcome } from './cart-validation';
import type { CartChange, CartItem, CartView, PendingCart } from './cart.types';

const routes = {
  me: cartPath,
  items: cartPath + '/items',
  preview: cartPath + '/preview',
  merge: cartPath + '/merge',
};
const changeMessage = 'cart-changed';
const purchaseMessage = 'purchase-completed';
let channel: BroadcastChannel | undefined;

export function guestPreview(items: CartItem[]) {
  const canonical = canonicalItems(items);
  return queryOptions({
    ...cartQueryPolicy,
    queryKey: ['cart-preview', canonical] as const,
    queryFn: async ({ signal }) =>
      parseCart(
        await sendJSON('POST', routes.preview, { items: canonical }, undefined, signal),
        null,
      ),
  });
}

export function accountCart(owner: string) {
  const queryKey = [accountQueryNamespace, owner, 'cart'] as const;
  return queryOptions({
    ...cartQueryPolicy,
    queryKey,
    queryFn: async ({ signal, client }): Promise<CartView> => {
      const cart = parseCart(await getJSON(routes.me, signal), owner);
      signal.throwIfAborted();
      const previous = client.getQueryData<CartView>(queryKey);
      return previous && previous.cart.version > cart.version
        ? previous
        : { cart, merge: previous?.merge ?? [] };
    },
  });
}

export function accountSession(client: QueryClient) {
  const state = client.getQueryState(sessionQuery.queryKey);
  return state?.status === 'success' ? state.data : undefined;
}

export async function publishCart(client: QueryClient, owner: string, value: CartView) {
  const { queryKey } = accountCart(owner);
  await client.cancelQueries({ queryKey, exact: true });
  if (accountSession(client)?.user.id !== owner || value.cart.ownerId !== owner) {
    return;
  }
  client.setQueryData<CartView>(queryKey, (previous) => ({
    cart: previous && previous.cart.version > value.cart.version ? previous.cart : value.cart,
    merge: value.merge.length ? value.merge : (previous?.merge ?? []),
  }));
  // BroadcastChannel is origin-scoped and accepts only the message argument.
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  channel?.postMessage(changeMessage);
}

export function publishPurchase() {
  // BroadcastChannel is origin-scoped.
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  channel?.postMessage(purchaseMessage);
}

export function watchCartChanges(
  client: QueryClient,
  onPurchase: (owner: string | undefined) => void,
) {
  if (typeof BroadcastChannel === 'undefined') {
    return;
  }
  const open = new BroadcastChannel(cartStorage.channel);
  channel = open;
  open.addEventListener('message', async ({ data }: MessageEvent<unknown>) => {
    const owner = accountSession(client)?.user.id;
    if (data === purchaseMessage) {
      onPurchase(owner);
    } else if (data === changeMessage && owner) {
      const { queryKey } = accountCart(owner);
      await client.cancelQueries({ queryKey, exact: true });
      await client.invalidateQueries({ queryKey, exact: true });
    }
  });
  return () => {
    channel = undefined;
    open.close();
  };
}

export async function sendPending(session: Session, pending: PendingCart) {
  const headers = { [csrfHeader]: session.csrfToken, [idempotencyHeader]: pending.key };
  const merge = pending.operation === 'merge';
  const result = parseOutcome(
    await sendJSON(
      'POST',
      merge ? routes.merge : routes.items,
      merge ? { items: pending.items } : pending.items[0],
      headers,
    ),
    session.user.id,
  );
  const reports = new Map(
    result.merge.map((line) => [line.offerId, line.accepted + line.rejected]),
  );
  const complete = merge
    ? reports.size === pending.items.length &&
      result.merge.length === pending.items.length &&
      pending.items.every(({ offerId, quantity }) => reports.get(offerId) === quantity)
    : result.merge.length === 0;
  if (!complete) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return result;
}

export async function changeAccount(
  session: Session,
  change: Extract<CartChange, { kind: 'set' | 'remove' }> | { kind: 'clear' },
) {
  const headers = { [csrfHeader]: session.csrfToken };
  if (change.kind === 'clear') {
    return parseCart(await sendJSON('DELETE', routes.items, undefined, headers), session.user.id);
  }
  const url = routes.items + '/' + change.offerId;
  return parseCart(
    await (change.kind === 'set'
      ? sendJSON('PATCH', url, { quantity: change.quantity }, headers)
      : sendJSON('DELETE', url, undefined, headers)),
    session.user.id,
  );
}
