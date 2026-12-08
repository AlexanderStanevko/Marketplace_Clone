import type { QueryClient } from '@tanstack/react-query';

import { sessionQuery } from '@/entities/session';
import type { Session } from '@/entities/session';
import { ApiError, clientErrorCodes, publicErrorCodes, refreshMarketplace } from '@/shared/api';
import { requestTimeoutMs } from '@/shared/config';

import { editAccountCart } from './account-edit';
import { accountSession, publishCart, sendPending } from './cart-api';
import { cartStorage } from './cart-policy';
import { exclusiveCart, readCartStorage, writeGuest, writePending } from './cart-storage';
import type { CartChange, PendingCart } from './cart.types';
import { refreshAccountCart } from './checkout-cart';
import { changeGuest } from './guest-operations';
import { remainingGuest } from './storage-codec';

export function needsReview(pending: PendingCart) {
  const age = Date.now() - pending.created;
  return pending.review === true || age < 0 || age >= cartStorage.retryWindowMs;
}

async function retryPending(client: QueryClient, session: Session, pending: PendingCart) {
  if (needsReview(pending)) {
    if (!pending.review) {
      writePending({ ...pending, review: true });
    }
    throw new ApiError(publicErrorCodes.idempotencyExpired);
  }
  let outcome;
  try {
    outcome = await sendPending(session, pending);
  } catch (error) {
    if (error instanceof ApiError) {
      if (
        error.code === publicErrorCodes.idempotencyExpired ||
        error.code === publicErrorCodes.idempotencyConflict
      ) {
        writePending({ ...pending, review: true });
      } else if (
        pending.operation === 'add' &&
        (error.code === publicErrorCodes.cartLimitExceeded ||
          error.code === publicErrorCodes.cartOfferUnavailable)
      ) {
        writePending(null);
      }
    }
    throw error;
  }
  await publishCart(client, session.user.id, outcome);
  if (pending.operation === 'merge') {
    writeGuest(remainingGuest(readCartStorage().items, pending.items), true);
  }
  writePending(null);
}

export function runCartChange(client: QueryClient, change: CartChange) {
  const requestedSession = accountSession(client);
  const wait =
    change.kind === 'set' ||
    change.kind === 'remove' ||
    change.kind === 'clear' ||
    change.kind === 'merge'
      ? AbortSignal.timeout(requestTimeoutMs)
      : undefined;
  return exclusiveCart(async () => {
    const session = accountSession(client);
    const { items, pending, unreadable, invalidPending } = readCartStorage();
    if (invalidPending) {
      throw new ApiError(clientErrorCodes.cartStorage);
    }
    if (
      session === undefined ||
      requestedSession === undefined ||
      session?.user.id !== requestedSession?.user.id
    ) {
      throw new ApiError(publicErrorCodes.authenticationRequired);
    }
    if (pending) {
      if (session?.user.id !== pending.owner) {
        throw new ApiError(clientErrorCodes.cartBusy);
      }
      if (change.kind === 'retry') {
        return retryPending(client, session, pending);
      }
      if (change.kind === 'review' && needsReview(pending)) {
        await refreshAccountCart(client, session.user.id);
        if (accountSession(client)?.user.id !== pending.owner) {
          throw new ApiError(publicErrorCodes.authenticationRequired);
        }
        if (pending.operation === 'merge') {
          // Expired outcomes are ambiguous. This is the buyer's explicit discard after review.
          writeGuest(remainingGuest(readCartStorage().items, pending.items), true);
        }
        writePending(null);
        return;
      }
      throw new ApiError(clientErrorCodes.cartBusy);
    }
    if (!session) {
      return changeGuest(client, items, change);
    }
    if (unreadable) {
      throw new ApiError(clientErrorCodes.cartStorage);
    }
    if (change.kind === 'merge' || (change.kind === 'retry' && items.length > 0)) {
      if (items.length > 0) {
        const intent: PendingCart = {
          key: crypto.randomUUID(),
          owner: session.user.id,
          operation: 'merge',
          items,
          created: Date.now(),
        };
        writePending(intent);
        await retryPending(client, session, intent);
      }
      return;
    }
    if (items.length > 0) {
      throw new ApiError(clientErrorCodes.cartBusy);
    }
    if (change.kind === 'add') {
      const intent: PendingCart = {
        key: crypto.randomUUID(),
        owner: session.user.id,
        operation: 'add',
        items: [{ offerId: change.offerId, quantity: 1 }],
        created: Date.now(),
      };
      writePending(intent);
      await retryPending(client, session, intent);
    } else if (change.kind === 'remove' || change.kind === 'clear' || change.kind === 'set') {
      await editAccountCart(client, session, change);
    }
  }, wait).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === publicErrorCodes.cartOfferUnavailable) {
      void refreshMarketplace(client);
    }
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
