import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import {
  checkoutPath,
  isReceipt,
  orderHistory,
  owned,
  positiveInteger,
  timestamp,
  unexpected,
} from '@/entities/order';
import { maxMoneyMinor, settlementCurrency } from '@/entities/product';
import { csrfHeader } from '@/entities/session';
import {
  canCheckout,
  cartLimits,
  refreshAccountCart,
  refreshAfterPurchase,
  withCheckoutCart,
} from '@/features/cart';
import {
  ApiError,
  accountQueryNamespace,
  idempotencyHeader,
  isRecord,
  isUuid,
  postJSON,
  publicErrorCodes,
} from '@/shared/api';
import { requestTimeoutMs } from '@/shared/config';

import { checkoutQuotePolicy } from './checkout-policy';
import type { CheckoutAttempt, CheckoutLine, CheckoutQuote } from './checkout.types';

const endpoints = { quote: checkoutPath + '/quote', confirm: checkoutPath + '/confirm' };
const tokenPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/u;
const maxTokenBytes = 8192;

function isLine(value: unknown): value is CheckoutLine {
  return (
    isRecord(value) &&
    isUuid(value.offerId) &&
    positiveInteger(value.quantity) &&
    value.quantity <= cartLimits.perOffer &&
    positiveInteger(value.unitPriceMinor) &&
    value.unitPriceMinor <= maxMoneyMinor &&
    typeof value.productName === 'string' &&
    typeof value.seller === 'string'
  );
}

export function parseQuote(value: unknown): CheckoutQuote {
  if (
    !isRecord(value) ||
    typeof value.quoteToken !== 'string' ||
    value.quoteToken.length > maxTokenBytes ||
    !tokenPattern.test(value.quoteToken) ||
    !timestamp(value.expiresAt) ||
    !positiveInteger(value.cartVersion) ||
    value.currency !== settlementCurrency ||
    !positiveInteger(value.totalMinor) ||
    !Array.isArray(value.items) ||
    !value.items.length ||
    value.items.length > cartLimits.offers ||
    !value.items.every(isLine) ||
    value.items.some((line, index, list) => {
      const previous = list[index - 1]?.offerId;
      return previous !== undefined && previous >= line.offerId;
    }) ||
    value.items.reduce((sum, line) => sum + line.quantity, 0) > cartLimits.units ||
    value.items.reduce((sum, line) => sum + line.quantity * line.unitPriceMinor, 0) !==
      value.totalMinor
  ) {
    return unexpected();
  }
  return {
    cartVersion: value.cartVersion,
    items: value.items,
    currency: value.currency,
    expiresAt: value.expiresAt,
    quoteToken: value.quoteToken,
    totalMinor: value.totalMinor,
  };
}

export function checkoutQuote(owner: string, entry: string) {
  return queryOptions({
    ...checkoutQuotePolicy,
    queryKey: [accountQueryNamespace, owner, 'checkout-quote', entry],
    // Let the bounded read complete when StrictMode reattaches to the same entry.
    queryFn: ({ client }) => requestQuote(client, owner),
  });
}

function requestQuote(client: QueryClient, owner: string) {
  return withCheckoutCart(
    client,
    owner,
    async (session) => {
      const history = orderHistory(owner);
      await client.cancelQueries({ queryKey: history.queryKey, exact: true });
      const [basket] = await Promise.all([
        refreshAccountCart(client, owner, false),
        client.fetchQuery({ ...history, staleTime: 0, networkMode: 'always' }),
      ]);
      if (!canCheckout(basket.cart)) {
        throw new ApiError(
          basket.cart.items.length ? publicErrorCodes.offerUnavailable : publicErrorCodes.cartEmpty,
        );
      }
      const result = await postJSON(endpoints.quote, {}, { [csrfHeader]: session.csrfToken });
      return parseQuote(owned(result, owner));
    },
    AbortSignal.timeout(requestTimeoutMs),
  );
}

export function confirmQuote(client: QueryClient, owner: string, attempt: CheckoutAttempt) {
  return withCheckoutCart(client, owner, async (session) => {
    const { key, ...input } = attempt;
    const value = owned(
      await postJSON(endpoints.confirm, input, {
        [csrfHeader]: session.csrfToken,
        [idempotencyHeader]: key,
      }),
      owner,
    );
    if (!isReceipt(value)) {
      return unexpected();
    }
    refreshAfterPurchase(client, owner);
    return value;
  });
}
