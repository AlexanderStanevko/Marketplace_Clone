import { minorUnitsPerEuro, settlementCurrency } from '@/shared/api';

import type { DisplayMoney, ExchangeRates } from './currency.types';

const numberFormat = (
  locale: string,
  currency: string,
  currencyDisplay: 'symbol' | 'code' = 'symbol',
) => new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay });

export function formatMoney({ amountMinor, currency }: DisplayMoney, locale: string) {
  return numberFormat(locale, currency).format(amountMinor / minorUnitsPerEuro);
}

export function formatEstimate(
  money: DisplayMoney,
  locale: string,
  currency: string,
  snapshot: ExchangeRates | undefined,
) {
  if (money.currency !== settlementCurrency || currency === settlementCurrency) {
    return undefined;
  }
  const rate = snapshot?.rates[currency];
  if (!rate) {
    return undefined;
  }
  const amount = (money.amountMinor / minorUnitsPerEuro) * rate;
  return Number.isFinite(amount) ? numberFormat(locale, currency).format(amount) : undefined;
}

export function formatOriginalAmount(money: DisplayMoney, locale: string) {
  return numberFormat(locale, money.currency, 'code').format(money.amountMinor / minorUnitsPerEuro);
}
