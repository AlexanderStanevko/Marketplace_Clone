import { useTranslation } from 'react-i18next';

import { localeForLanguage } from '@/shared/i18n';

import { useCurrency } from './currency-context';
import type { DisplayMoney } from './currency.types';
import { formatEstimate, formatMoney, formatOriginalAmount } from './format-money';

export function usePriceFormat() {
  const { t, i18n } = useTranslation('common');
  const { currency, rates } = useCurrency();
  const locale = localeForLanguage(i18n.language);

  function estimate(money: DisplayMoney) {
    const amount = formatEstimate(money, locale, currency, rates);
    return amount ? t('preferences.approximate', { amount }) : undefined;
  }

  return {
    display: (money: DisplayMoney) => estimate(money) ?? formatMoney(money, locale),
    transaction: (money: DisplayMoney) => {
      const converted = estimate(money);
      return converted
        ? t('preferences.original', {
            original: formatOriginalAmount(money, locale),
            estimate: converted,
          })
        : formatMoney(money, locale);
    },
  };
}
