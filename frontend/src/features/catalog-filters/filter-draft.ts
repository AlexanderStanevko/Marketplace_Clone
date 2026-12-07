import { euroFractionDigits, maxMoneyMinor, minorUnitsPerEuro } from '@/entities/product';

import type { PriceBounds, PriceDraft } from './filter-draft.types';

export function isPriceInput(value: string) {
  return /^\d*(?:[.,]\d*)?$/.test(value);
}

function euros(price: number | null) {
  if (price === null) {
    return '';
  }
  const whole = Math.floor(price / minorUnitsPerEuro);
  const fraction = price % minorUnitsPerEuro;
  return fraction
    ? `${whole}.${String(fraction).padStart(euroFractionDigits, '0')}`
    : String(whole);
}

function cents(input: string) {
  if (!input) {
    return null;
  }
  const [whole = '', fraction] = input.split(/[.,]/);
  if (!isPriceInput(input) || (fraction?.length ?? 0) > euroFractionDigits) {
    return Number.NaN;
  }
  if (fraction === '') {
    return undefined;
  }
  return Number(`${whole}${(fraction ?? '').padEnd(euroFractionDigits, '0')}`);
}

function isInvalidAmount(value: number | null | undefined) {
  return typeof value === 'number' && (!Number.isSafeInteger(value) || value > maxMoneyMinor);
}

export function createPriceDraft({ minPrice, maxPrice }: PriceBounds): PriceDraft {
  return { minPrice: euros(minPrice), maxPrice: euros(maxPrice) };
}

export function validatePriceDraft(draft: PriceDraft) {
  const minPrice = cents(draft.minPrice);
  const maxPrice = cents(draft.maxPrice);
  const minInvalid = isInvalidAmount(minPrice);
  const maxInvalid = isInvalidAmount(maxPrice);
  const crossed =
    !minInvalid &&
    !maxInvalid &&
    typeof minPrice === 'number' &&
    typeof maxPrice === 'number' &&
    minPrice > maxPrice;
  const ready =
    !minInvalid && !maxInvalid && !crossed && minPrice !== undefined && maxPrice !== undefined;
  return { minInvalid, maxInvalid, crossed, prices: ready ? { minPrice, maxPrice } : null };
}
