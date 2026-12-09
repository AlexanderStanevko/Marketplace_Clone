import {
  cartLimits,
  isPositiveInteger,
  isRecord,
  isTimestamp,
  isUuid,
  maxMoneyMinor,
  settlementCurrency,
  unexpectedResponse,
} from '@/shared/api';
import { isArtworkPath } from '@/shared/ui';

import type { HistoryEntry, OrderItem, OrderPreview, PurchasedKey, Receipt } from './order.types';

const maxOrderTotal = maxMoneyMinor * cartLimits.units;
const previewLimit = 3;
export const orderPageSize = 20;

function nonempty(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function validPreview(value: unknown): value is OrderPreview {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    nonempty(value.productName) &&
    (value.imageUrl === null || isArtworkPath(value.imageUrl))
  );
}

export function parseHistoryEntry(value: unknown): HistoryEntry {
  if (!isRecord(value) || !isReceipt(value)) {
    return unexpectedResponse();
  }
  const { totalQuantity, lineCount, preview, ...receipt } = value;
  if (
    (totalQuantity === undefined && lineCount === undefined && preview === undefined) ||
    // The Go DTO emits zero counts and a nil preview for receipts returned by migration 014.
    (totalQuantity === 0 && lineCount === 0 && preview === null)
  ) {
    return receipt;
  }
  if (
    !isPositiveInteger(totalQuantity) ||
    totalQuantity > cartLimits.units ||
    !isPositiveInteger(lineCount) ||
    lineCount > cartLimits.offers ||
    lineCount > totalQuantity ||
    totalQuantity > lineCount * cartLimits.perOffer ||
    !Array.isArray(preview) ||
    preview.length !== Math.min(previewLimit, lineCount) ||
    !preview.every(validPreview) ||
    new Set(preview.map(({ id }) => id)).size !== preview.length
  ) {
    return unexpectedResponse();
  }
  return { ...receipt, totalQuantity, lineCount, preview };
}

export function isReceipt(value: unknown): value is Receipt {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    typeof value.orderNumber === 'string' &&
    /^[1-9][0-9]*$/u.test(value.orderNumber) &&
    isPositiveInteger(value.totalMinor) &&
    value.totalMinor <= maxOrderTotal &&
    value.currency === settlementCurrency &&
    value.status === 'COMPLETED' &&
    isTimestamp(value.createdAt)
  );
}

function isLine(value: unknown): value is OrderItem {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    nonempty(value.productName) &&
    nonempty(value.productType) &&
    nonempty(value.seller) &&
    nonempty(value.platform) &&
    nonempty(value.region) &&
    isPositiveInteger(value.quantity) &&
    value.quantity <= cartLimits.perOffer &&
    isPositiveInteger(value.unitPriceMinor) &&
    value.unitPriceMinor <= maxMoneyMinor &&
    isPositiveInteger(value.lineTotalMinor) &&
    (value.imageUrl === null || value.imageUrl === undefined || isArtworkPath(value.imageUrl)) &&
    value.lineTotalMinor === value.quantity * value.unitPriceMinor
  );
}

export function parseOrder(value: unknown, id: string) {
  if (
    !isRecord(value) ||
    !isReceipt(value.order) ||
    value.order.id !== id ||
    !Array.isArray(value.items) ||
    value.items.length === 0 ||
    value.items.length > cartLimits.offers ||
    !value.items.every(isLine) ||
    new Set(value.items.map((line) => line.id)).size !== value.items.length ||
    value.items.reduce((sum, line) => sum + line.quantity, 0) > cartLimits.units ||
    value.items.reduce((sum, line) => sum + line.lineTotalMinor, 0) !== value.order.totalMinor
  ) {
    return unexpectedResponse();
  }
  return { order: value.order, items: value.items };
}

function isKey(value: unknown): value is PurchasedKey {
  return isRecord(value) && isUuid(value.id) && isUuid(value.lineId) && nonempty(value.value);
}

export function parseKeys(value: unknown) {
  if (
    !Array.isArray(value) ||
    value.length > cartLimits.units ||
    !value.every(isKey) ||
    new Set(value.map((key) => key.id)).size !== value.length
  ) {
    return unexpectedResponse();
  }
  return value;
}
