import { describe, expect, it } from 'vitest';

import { usableExchangeRates } from './exchange-rate-freshness';
import { parseExchangeRates } from './exchange-rates';
import { formatEstimate, formatMoney, formatOriginalAmount } from './format-money';

const publicationDate = new Date().toISOString().slice(0, 10);
const fixture = { baseCurrency: 'EUR', publicationDate, rates: { EUR: 1, USD: 1.25, JPY: 180.5 } };
const money = { amountMinor: 103, currency: 'EUR' };

describe('reference rate display', () => {
  it('shows approximate converted money using currency-specific precision and locale', () => {
    const snapshot = parseExchangeRates(fixture);

    expect(formatEstimate(money, 'en', 'JPY', snapshot)).toBe('¥186');
    expect(formatEstimate(money, 'en', 'USD', snapshot)).toBe('$1.29');
    expect(formatEstimate(money, 'lt-LT', 'USD', snapshot)).toContain('1,29');
    expect(formatMoney(money, 'ru-RU')).toContain('1,03');
    expect(formatOriginalAmount(money, 'en')).toContain('EUR');
    expect(money).toEqual({ amountMinor: 103, currency: 'EUR' });
  });

  it('preserves canonical amounts and returns no estimates for unsupported or expired rates', () => {
    const snapshot = parseExchangeRates(fixture);
    const expired = usableExchangeRates(
      snapshot,
      Date.parse(publicationDate) + 8 * 24 * 60 * 60_000,
    );

    expect(expired).toBeUndefined();
    expect(formatEstimate(money, 'en', 'USD', expired)).toBeUndefined();
    expect(formatEstimate(money, 'en', 'RUB', snapshot)).toBeUndefined();
    expect(formatMoney(money, 'en')).toBe('€1.03');
    expect(
      formatEstimate({ amountMinor: 103, currency: 'USD' }, 'en', 'JPY', snapshot),
    ).toBeUndefined();
  });

  it('requires a valid base, publication date, code and positive finite rate', () => {
    for (const value of [
      { ...fixture, baseCurrency: 'USD' },
      { ...fixture, publicationDate: '2000-02-31' },
      { ...fixture, publicationDate: '2999-01-01' },
      { ...fixture, publicationDate: null },
      { ...fixture, rates: { EUR: 1, US1: 1.25 } },
      { ...fixture, rates: { EUR: 1, USD: -1 } },
      { ...fixture, rates: { EUR: 1, USD: 0 } },
      { ...fixture, rates: { EUR: 1, USD: Infinity } },
    ]) {
      expect(() => parseExchangeRates(value)).toThrow();
    }
    expect(
      parseExchangeRates({ ...fixture, publicationDate: null, rates: { EUR: 1 } }).rates,
    ).toEqual({ EUR: 1 });
  });
});
