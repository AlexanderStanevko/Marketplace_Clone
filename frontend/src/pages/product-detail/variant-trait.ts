import type { TFunction } from 'i18next';

import { formatMoney } from '@/entities/product';
import { defaultLanguage } from '@/shared/i18n';

import type { VariantCharacteristics } from './detail.types';

const editionKeys = ['standard', 'deluxe'] as const;

export function variantTrait(
  { edition, giftCard, subscription }: VariantCharacteristics,
  language: string,
  t: TFunction<'product'>,
) {
  if (edition) {
    const key = editionKeys.find(
      (entry) => t(`editions.${entry}`, { lng: defaultLanguage }) === edition,
    );
    return { label: t('edition'), value: key ? t(`editions.${key}`) : edition };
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
