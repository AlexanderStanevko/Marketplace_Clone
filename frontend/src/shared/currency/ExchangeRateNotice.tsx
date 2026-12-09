import { useTranslation } from 'react-i18next';

import { settlementCurrency } from '@/shared/api';
import { localeForLanguage } from '@/shared/i18n';

import { useCurrency } from './currency-context';

import styles from './ExchangeRateNotice.module.css';

export function ExchangeRateNotice() {
  const { t, i18n } = useTranslation('common');
  const { currency, rates } = useCurrency();
  const date = rates?.publicationDate;
  if (currency === settlementCurrency || !date) {
    return null;
  }
  const label = new Intl.DateTimeFormat(localeForLanguage(i18n.language), {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(date));
  return <p className={styles.notice}>{t('preferences.notice', { date: label })}</p>;
}
