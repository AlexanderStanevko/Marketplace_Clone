import { queryOptions } from '@tanstack/react-query';

import { getJSON, isRecord, settlementCurrency, unexpectedResponse } from '@/shared/api';

import { exchangeRateMaxAgeMs, isCurrencyCode } from './currency-policy';
import type { ExchangeRates } from './currency.types';

const exchangeRatesPath = '/exchange-rates';
const refreshMs = 60 * 60_000;
const unavailableRefreshMs = 5 * 60_000;
const maxRates = 129;

export function parseExchangeRates(value: unknown): ExchangeRates {
  if (!isRecord(value) || value.baseCurrency !== settlementCurrency || !isRecord(value.rates)) {
    return unexpectedResponse();
  }
  const date = value.publicationDate;
  const rates = value.rates;
  if (
    (date !== null && (typeof date !== 'string' || !validDate(date))) ||
    rates[settlementCurrency] !== 1 ||
    Object.keys(rates).length > maxRates ||
    (date === null && Object.keys(rates).length !== 1)
  ) {
    return unexpectedResponse();
  }
  const verified: Record<string, number> = {};
  for (const [code, rate] of Object.entries(rates)) {
    if (!isCurrencyCode(code) || typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
      return unexpectedResponse();
    }
    verified[code] = rate;
  }
  return { baseCurrency: settlementCurrency, publicationDate: date, rates: verified };
}

function validDate(date: string) {
  const instant = new Date(date);
  return (
    /^\d{4}-\d{2}-\d{2}$/u.test(date) &&
    Number.isFinite(instant.getTime()) &&
    instant.toISOString().slice(0, 10) === date &&
    instant.getTime() <= Date.now()
  );
}

export function usableExchangeRates(snapshot: ExchangeRates | undefined, now = Date.now()) {
  return snapshot?.publicationDate &&
    now - Date.parse(snapshot.publicationDate) <= exchangeRateMaxAgeMs
    ? snapshot
    : undefined;
}

export const exchangeRatesQuery = queryOptions({
  queryKey: ['exchange-rates'],
  queryFn: async ({ signal }) => parseExchangeRates(await getJSON(exchangeRatesPath, signal)),
  staleTime: (query) => (query.state.data?.publicationDate ? refreshMs : unavailableRefreshMs),
  refetchInterval: (query) =>
    query.state.data?.publicationDate ? refreshMs : unavailableRefreshMs,
  retry: false,
});
