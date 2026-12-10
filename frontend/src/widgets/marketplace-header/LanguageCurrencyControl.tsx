import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { settlementCurrency } from '@/shared/api';
import { useCurrency } from '@/shared/currency';
import {
  isSupportedLanguage,
  localeForLanguage,
  resolveLanguage,
  supportedLanguages,
} from '@/shared/i18n';
import { Select, useDisclosure } from '@/shared/ui';

import { CurrencyIcon, GlobeIcon } from './HeaderIcons';
import type { PreferenceSelector } from './LanguageCurrencyControl.types';

import controls from './HeaderControls.module.css';
import styles from './LanguageCurrencyControl.module.css';

const languageOptions = Object.keys(supportedLanguages)
  .filter(isSupportedLanguage)
  .map((value) => ({
    value,
    label: supportedLanguages[value].name,
    language: value,
  }));
const currencySearchThreshold = 10;

export function LanguageCurrencyControl() {
  const { t, i18n } = useTranslation('common');
  const { currency, rates, setCurrency } = useCurrency();
  const language = resolveLanguage(i18n.language);
  const locale = localeForLanguage(language);
  const { ref, summary } = useDisclosure();
  const [expanded, setExpanded] = useState<PreferenceSelector | null>(null);
  const codes = rates ? Object.keys(rates.rates).sort() : [settlementCurrency];
  const names = new Intl.DisplayNames(locale, { type: 'currency' });
  const currencies = codes.map((value) => ({
    value,
    code: value,
    label: names.of(value) ?? value,
  }));
  const search =
    codes.length > currencySearchThreshold
      ? { label: t('preferences.searchCurrency'), empty: t('preferences.noCurrencies'), locale }
      : undefined;

  function setSelector(selector: PreferenceSelector, open: boolean) {
    setExpanded((current) => (open ? selector : current === selector ? null : current));
  }

  return (
    <details className={styles.disclosure} ref={ref} onToggle={() => setExpanded(null)}>
      <summary
        ref={summary}
        className={controls.control}
        aria-label={t('preferences.title')}
        title={t('preferences.title')}
      >
        <GlobeIcon />
      </summary>
      <div className={styles.panel}>
        <Select
          className={styles.selector ?? ''}
          label={t('preferences.language')}
          value={language}
          options={languageOptions}
          icon={<GlobeIcon />}
          open={expanded === 'language'}
          onOpenChange={(open) => setSelector('language', open)}
          onChange={(value) => {
            if (value !== language) {
              void i18n.changeLanguage(value);
            }
          }}
        />
        <Select
          className={styles.selector ?? ''}
          label={t('preferences.currency')}
          value={currency}
          options={currencies}
          icon={<CurrencyIcon />}
          open={expanded === 'currency'}
          onOpenChange={(open) => setSelector('currency', open)}
          onChange={setCurrency}
          {...(search ? { search } : {})}
        />
      </div>
    </details>
  );
}
