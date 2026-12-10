import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import type { PropsWithChildren } from 'react';

import { settlementCurrency } from '@/shared/api';
import { readPreference, writePreference } from '@/shared/config';

import { CurrencyContext } from './currency-context';
import { currencyPreferenceKey, isCurrencyCode } from './currency-policy';
import { usableExchangeRates, watchRateFreshness } from './exchange-rate-freshness';
import { exchangeRatesQuery } from './exchange-rates';

export function CurrencyProvider({ children }: PropsWithChildren) {
  const [preferred, setPreferred] = useState(() => {
    const stored = readPreference(currencyPreferenceKey);
    return isCurrencyCode(stored) ? stored : settlementCurrency;
  });
  const { data } = useQuery(exchangeRatesQuery);
  const publicationDate = data?.publicationDate;
  const subscribe = useCallback(
    (changed: () => void) => watchRateFreshness(publicationDate, changed),
    [publicationDate],
  );
  const rates = useSyncExternalStore(
    subscribe,
    () => usableExchangeRates(data),
    () => undefined,
  );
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
