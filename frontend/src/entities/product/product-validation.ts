import { isRecord, isUuid } from '@/shared/api';

import { maxMoneyMinor, percentScale, productTypes, settlementCurrency } from './product.constants';
import type { Money, ProductSummary, ProductType, Reference } from './product.types';

const recognizedProductTypes = new Set<unknown>(productTypes);

export function isProductType(value: unknown): value is ProductType {
  return recognizedProductTypes.has(value);
}

export function isProductSummary(value: unknown): value is ProductSummary {
  if (
    !isRecord(value) ||
    !isUuid(value.id) ||
    !isUuid(value.catalogItemId) ||
    !['slug', 'catalogItemSlug', 'name', 'imagePath'].every(
      (key) => typeof value[key] === 'string' && value[key] !== '',
    ) ||
    !isProductType(value.type) ||
    !(value.imageAlt === null || typeof value.imageAlt === 'string') ||
    !isReference(value.platform) ||
    !isReference(value.region)
  ) {
    return false;
  }

  if (value.available === false) {
    return value.price === null && value.referencePrice === null && value.discountPercent === null;
  }

  if (value.available !== true || !isMoney(value.price)) {
    return false;
  }

  if (value.referencePrice === null) {
    return value.discountPercent === null;
  }

  return (
    isMoney(value.referencePrice) &&
    value.referencePrice.amountMinor > value.price.amountMinor &&
    typeof value.discountPercent === 'number' &&
    Number.isInteger(value.discountPercent) &&
    value.discountPercent >= 0 &&
    value.discountPercent < percentScale
  );
}

export function isMoney(value: unknown): value is Money {
  return (
    isRecord(value) &&
    value.currency === settlementCurrency &&
    typeof value.amountMinor === 'number' &&
    Number.isSafeInteger(value.amountMinor) &&
    value.amountMinor > 0 &&
    value.amountMinor <= maxMoneyMinor
  );
}

export function isReference(value: unknown): value is Reference {
  return isRecord(value) && typeof value.code === 'string' && typeof value.name === 'string';
}
