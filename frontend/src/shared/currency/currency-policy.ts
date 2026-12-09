export const currencyPreferenceKey = 'marketplace-display-currency';
export const exchangeRateMaxAgeMs = 7 * 24 * 60 * 60_000;

export const isCurrencyCode = (value: string | null): value is string =>
  value !== null && /^[A-Z]{3}$/u.test(value);
