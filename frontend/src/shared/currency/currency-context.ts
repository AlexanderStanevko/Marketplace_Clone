import { createContext, useContext } from 'react';

import { settlementCurrency } from '@/shared/api';

import type { CurrencyPreference } from './currency.types';

export const CurrencyContext = createContext<CurrencyPreference>({
  currency: settlementCurrency,
  rates: undefined,
  setCurrency: () => undefined,
});

export function useCurrency() {
  return useContext(CurrencyContext);
}
