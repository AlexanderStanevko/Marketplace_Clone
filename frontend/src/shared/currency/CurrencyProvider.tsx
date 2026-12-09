import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { settlementCurrency } from '@/shared/api';
import { readPreference, writePreference } from '@/shared/config';

import { CurrencyContext } from './currency-context';
import { currencyPreferenceKey, isCurrencyCode } from './currency-policy';
import { exchangeRatesQuery, usableExchangeRates } from './exchange-rates';

export function CurrencyProvider({ children }: PropsWithChildren) {
  const [preferred, setPreferred] = useState(() => {
    const stored = readPreference(currencyPreferenceKey);
    return isCurrencyCode(stored) ? stored : settlementCurrency;
  });
  const { data } = useQuery(exchangeRatesQuery);
  const rates = usableExchangeRates(data);
  const preference = useMemo(() => {
    const hasRate = (code: string) => code === settlementCurrency || Boolean(rates?.rates[code]);
    return {
      currency: hasRate(preferred) ? preferred : settlementCurrency,
      rates,
      setCurrency(code: string) {
        if (isCurrencyCode(code) && hasRate(code)) {
          setPreferred(code);
          writePreference(currencyPreferenceKey, code);
        }
      },
    };
  }, [preferred, rates]);

  return <CurrencyContext.Provider value={preference}>{children}</CurrencyContext.Provider>;
}
