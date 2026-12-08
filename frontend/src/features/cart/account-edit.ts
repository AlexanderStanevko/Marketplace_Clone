import type { QueryClient } from '@tanstack/react-query';

import type { Session } from '@/entities/session';
import { ApiError, clientErrorCodes, publicErrorCodes } from '@/shared/api';

import { changeAccount, publishCart } from './cart-api';
import type { CartChange } from './cart.types';
import { refreshAccountCart } from './checkout-cart';

export async function editAccountCart(
  client: QueryClient,
  session: Session,
  change: Extract<CartChange, { kind: 'set' | 'remove' | 'clear' }>,
) {
  try {
    const cart = await changeAccount(session, change);
    await publishCart(client, session.user.id, { cart, merge: [] });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === publicErrorCodes.cartOfferUnavailable ||
        error.code === publicErrorCodes.cartLimitExceeded ||
        error.code === publicErrorCodes.notFound)
    ) {
      await refreshAccountCart(client, session.user.id).catch(() => undefined);
    }
    if (
      !(error instanceof ApiError) ||
      error.code === clientErrorCodes.network ||
      error.code === clientErrorCodes.unexpected ||
      error.code === publicErrorCodes.internal ||
      error.code === publicErrorCodes.serviceUnavailable
    ) {
      const current = await refreshAccountCart(client, session.user.id).catch(() => undefined);
      if (current) {
        await publishCart(client, session.user.id, current);
      }
    }
    throw error;
  }
}
