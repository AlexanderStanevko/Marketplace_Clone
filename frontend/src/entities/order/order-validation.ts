import {
  ApiError,
  cartLimits,
  clientErrorCodes,
  isRecord,
  isUuid,
  maxMoneyMinor,
  settlementCurrency,
} from '@/shared/api';
import { isArtworkPath } from '@/shared/ui';

import type { HistoryEntry, OrderItem, OrderPreview, PurchasedKey, Receipt } from './order.types';

const maxOrderTotal = maxMoneyMinor * cartLimits.units;
const previewLimit = 3;
export const orderPageSize = 20;

export function unexpected(): never {
  throw new ApiError(clientErrorCodes.unexpected);
}

export function owned(value: unknown, owner: string): unknown {
  if (!isRecord(value) || value.ownerId !== owner) {
    return unexpected();
  }
  return value.data;
}

export function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function timestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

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
    return unexpected();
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
    !positiveInteger(totalQuantity) ||
    totalQuantity > cartLimits.units ||
    !positiveInteger(lineCount) ||
    lineCount > cartLimits.offers ||
    lineCount > totalQuantity ||
    totalQuantity > lineCount * cartLimits.perOffer ||
    !Array.isArray(preview) ||
    preview.length !== Math.min(previewLimit, lineCount) ||
    !preview.every(validPreview) ||
    new Set(preview.map(({ id }) => id)).size !== preview.length
  ) {
    return unexpected();
  }
  return { ...receipt, totalQuantity, lineCount, preview };
}

export function isReceipt(value: unknown): value is Receipt {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    typeof value.orderNumber === 'string' &&
    /^[1-9][0-9]*$/u.test(value.orderNumber) &&
    positiveInteger(value.totalMinor) &&
    value.totalMinor <= maxOrderTotal &&
    value.currency === settlementCurrency &&
    value.status === 'COMPLETED' &&
    timestamp(value.createdAt)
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
    positiveInteger(value.quantity) &&
    value.quantity <= cartLimits.perOffer &&
    positiveInteger(value.unitPriceMinor) &&
    value.unitPriceMinor <= maxMoneyMinor &&
    positiveInteger(value.lineTotalMinor) &&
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
    return unexpected();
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
    return unexpected();
  }
  return value;
}
