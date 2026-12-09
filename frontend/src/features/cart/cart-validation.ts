import { maxMoneyMinor, productPath, settlementCurrency } from '@/entities/product';
import { ApiError, clientErrorCodes, isRecord, isUuid } from '@/shared/api';
import { isArtworkPath } from '@/shared/ui';

import { availableIssue, cartIssues, cartLimits } from './cart-policy';
import type {
  CartIssue,
  CartItem,
  CartLine,
  CartProduct,
  CartState,
  CartView,
  MergeLine,
} from './cart.types';

const issues: ReadonlySet<unknown> = new Set(cartIssues);

export function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

function isIssue(value: unknown): value is CartIssue {
  return issues.has(value);
}

function cartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) && isUuid(value.offerId) && bounded(value.quantity, 1, cartLimits.perOffer)
  );
}

export function canonicalItems(items: CartItem[]) {
  return items
    .map(({ offerId, quantity }) => ({ offerId: offerId.toLowerCase(), quantity }))
    .sort((a, b) => a.offerId.localeCompare(b.offerId, 'en'));
}

export function validItems(items: unknown): items is CartItem[] {
  return (
    Array.isArray(items) &&
    items.length <= cartLimits.offers &&
    items.every(cartItem) &&
    new Set(items.map(({ offerId }) => offerId.toLowerCase())).size === items.length &&
    items.reduce((sum, { quantity }) => sum + quantity, 0) <= cartLimits.units
  );
}

function product(value: unknown): value is CartProduct {
  return (
    isRecord(value) &&
    typeof value.slug === 'string' &&
    productPath(value.slug) !== null &&
    typeof value.name === 'string' &&
    typeof value.platform === 'string' &&
    typeof value.region === 'string' &&
    (value.imageUrl === '' || isArtworkPath(value.imageUrl))
  );
}

function line(value: unknown): value is CartLine {
  if (
    !isRecord(value) ||
    !cartItem(value) ||
    !isIssue(value.availability) ||
    !bounded(value.availableQuantity, 0, Number.MAX_SAFE_INTEGER) ||
    !(value.product === null || product(value.product)) ||
    !(value.seller === null || typeof value.seller === 'string') ||
    !(value.initialPriceMinor === null || bounded(value.initialPriceMinor, 1, maxMoneyMinor)) ||
    !(value.unitPriceMinor === null || bounded(value.unitPriceMinor, 1, maxMoneyMinor))
  ) {
    return false;
  }
  const price = value.unitPriceMinor;
  return (
    value.lineTotalMinor === (price === null ? null : price * value.quantity) &&
    value.priceChanged ===
      (value.initialPriceMinor !== null && price !== null && price !== value.initialPriceMinor)
  );
}

export function parseCart(value: unknown, ownerId: string | null): CartState {
  if (
    !isRecord(value) ||
    value.ownerId !== ownerId ||
    !bounded(value.version, 0, Number.MAX_SAFE_INTEGER) ||
    value.currency !== settlementCurrency ||
    !validItems(value.items) ||
    !value.items.every(line) ||
    value.quantity !== value.items.reduce((sum, item) => sum + item.quantity, 0) ||
    value.subtotalMinor !==
      value.items.reduce(
        (sum, item) =>
          sum + (item.availability === availableIssue ? (item.lineTotalMinor ?? 0) : 0),
        0,
      )
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return {
    items: value.items,
    ownerId,
    currency: value.currency,
    version: value.version,
    quantity: value.quantity,
    subtotalMinor: value.subtotalMinor,
  };
}

function mergeLine(value: unknown): value is MergeLine {
  return (
    isRecord(value) &&
    isUuid(value.offerId) &&
    bounded(value.accepted, 0, cartLimits.perOffer) &&
    bounded(value.rejected, 0, cartLimits.perOffer) &&
    bounded(value.accepted + value.rejected, 1, cartLimits.perOffer) &&
    (value.rejected === 0
      ? value.reason === null
      : isIssue(value.reason) && value.reason !== availableIssue)
  );
}

export function parseOutcome(value: unknown, ownerId: string): CartView {
  if (
    !isRecord(value) ||
    !Array.isArray(value.merge) ||
    value.merge.length > cartLimits.offers ||
    !value.merge.every(mergeLine) ||
    !bounded(value.appliedVersion, 0, Number.MAX_SAFE_INTEGER) ||
    typeof value.replayed !== 'boolean'
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  const cart = parseCart(value.cart, ownerId);
  if (cart.version < value.appliedVersion) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return { cart, merge: value.merge };
}
