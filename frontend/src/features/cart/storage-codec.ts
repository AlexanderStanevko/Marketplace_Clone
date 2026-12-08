import { isRecord, isUuid } from '@/shared/api';

import { cartStorage } from './cart-policy';
import { bounded, canonicalItems, validItems } from './cart-validation';
import type { CartItem, PendingCart } from './cart.types';

function decode(raw: string | null): Record<string, unknown> | null {
  if (!raw || raw.length > cartStorage.maxBytes) {
    return null;
  }
  try {
    const data: unknown = JSON.parse(raw);
    return isRecord(data) && data.version === cartStorage.version ? data : null;
  } catch {
    return null;
  }
}

export function decodeGuest(raw: string | null): CartItem[] {
  const data = decode(raw);
  return validItems(data?.items) ? canonicalItems(data.items) : [];
}

export function decodePending(raw: string | null): PendingCart | null {
  const data = decode(raw);
  if (
    !data ||
    !isUuid(data.owner) ||
    !isUuid(data.key) ||
    !bounded(data.created, 1, Number.MAX_SAFE_INTEGER) ||
    !(data.operation === 'add' || data.operation === 'merge') ||
    !validItems(data.items) ||
    data.items.length === 0 ||
    (data.operation === 'add' && data.items.length !== 1) ||
    !(data.review === undefined || data.review === true)
  ) {
    return null;
  }
  return {
    owner: data.owner,
    key: data.key,
    operation: data.operation,
    items: canonicalItems(data.items),
    created: data.created,
    ...(data.review === true ? { review: true as const } : {}),
  };
}

export function encodeStorage(payload: object) {
  return JSON.stringify({ version: cartStorage.version, ...payload });
}

export function remainingGuest(items: CartItem[], processed: CartItem[]) {
  const subtract = new Map(processed.map(({ offerId, quantity }) => [offerId, quantity]));
  return items
    .map(({ offerId, quantity }) => ({
      offerId,
      quantity: quantity - (subtract.get(offerId) ?? 0),
    }))
    .filter(({ quantity }) => quantity > 0);
}
