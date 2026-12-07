import type { TFunction } from 'i18next';

import { formatMoney } from '@/entities/product';

import type { VariantCharacteristics } from './detail.types';

export function variantTrait(
  { edition, giftCard, subscription }: VariantCharacteristics,
  language: string,
  t: TFunction<'product'>,
) {
  if (edition) {
    return { label: t('edition'), value: edition };
  }
  if (giftCard) {
    const value = formatMoney(
      { amountMinor: giftCard.faceValueMinor, currency: giftCard.currency },
      language,
    );
    return { label: t('faceValue'), value };
  }
  if (subscription) {
    return {
      label: t('subscription'),
      value: t(`duration.${subscription.unit}`, { count: subscription.duration }),
    };
  }
  return null;
}
