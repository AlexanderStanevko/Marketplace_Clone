import { isReference, maxMoneyMinor, productPath } from '@/entities/product';
import type { ProductType } from '@/entities/product';
import { isRecord, isUuid } from '@/shared/api';

import { durationUnits, faceCurrencies, maxInt32 } from './detail-policy';
import type { Characteristics, DetailVariant, VariantCharacteristics } from './detail.types';

export function isInteger(
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

export function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && [...value].length <= max;
}

function date(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

function variantCharacteristics(
  value: unknown,
  type: ProductType,
): value is VariantCharacteristics {
  if (!isRecord(value)) {
    return false;
  }
  const { edition, giftCard, subscription } = value;
  return (
    (type === 'GAME' || type === 'DLC' ? text(edition, 100) : edition === null) &&
    (type === 'GIFT_CARD'
      ? isRecord(giftCard) &&
        isInteger(giftCard.faceValueMinor, 1, maxMoneyMinor) &&
        faceCurrencies.some((currency) => currency === giftCard.currency)
      : giftCard === null) &&
    (type === 'SUBSCRIPTION'
      ? isRecord(subscription) &&
        isInteger(subscription.duration, 1, maxInt32) &&
        durationUnits.some((unit) => unit === subscription.unit)
      : subscription === null)
  );
}

export function characteristics(value: unknown, type: ProductType): value is Characteristics {
  if (!isRecord(value)) {
    return false;
  }
  const { game } = value;
  if (!variantCharacteristics(value, type)) {
    return false;
  }
  return game === null
    ? type !== 'GAME'
    : (type === 'GAME' || type === 'DLC') &&
        isRecord(game) &&
        text(game.developer, 150) &&
        text(game.publisher, 150) &&
        (game.releaseDate === null || date(game.releaseDate));
}

export function variant(value: unknown, type: ProductType): value is DetailVariant {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    typeof value.slug === 'string' &&
    Boolean(productPath(value.slug)) &&
    text(value.name, 255) &&
    isReference(value.platform) &&
    isReference(value.region) &&
    variantCharacteristics(value, type)
  );
}
