import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { exchangeRateMaxAgeMs } from './currency-policy';
import type { ExchangeRates } from './currency.types';
import { usableExchangeRates, watchRateFreshness } from './exchange-rate-freshness';

const publicationDate = '2026-12-01';
const rates: ExchangeRates = { publicationDate, baseCurrency: 'EUR', rates: { EUR: 1, USD: 1.25 } };
const expires = Date.parse(publicationDate) + exchangeRateMaxAgeMs;

describe('currency snapshot freshness', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(expires - 5_000);
    vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, clearTimeout }));
    vi.stubGlobal('document', new EventTarget());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('notifies at the exact idle expiry without requesting rates', () => {
    const changed = vi.fn();
    const unsubscribe = watchRateFreshness(publicationDate, changed);

    vi.advanceTimersByTime(4_999);
    expect(changed).not.toHaveBeenCalled();
    expect(usableExchangeRates(rates)).toBe(rates);
    vi.advanceTimersByTime(1);

    expect(changed).toHaveBeenCalledTimes(1);
    expect(usableExchangeRates(rates)).toBeUndefined();
    expect(vi.getTimerCount()).toBe(1);
    unsubscribe();
  });

  it('resynchronizes on background return and clock changes with a single timer', () => {
    const changed = vi.fn();
    const unsubscribe = watchRateFreshness(publicationDate, changed);

    vi.setSystemTime(expires + 40_000);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(usableExchangeRates(rates)).toBeUndefined();
    vi.setSystemTime(expires - 2_000);
    window.dispatchEvent(new Event('pageshow'));
    expect(usableExchangeRates(rates)).toBe(rates);
    expect(changed).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(1);

    unsubscribe();
    expect(vi.getTimerCount()).toBe(0);
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('pageshow'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('rechecks the wall clock while foregrounded and accepts a fresh replacement', () => {
    vi.setSystemTime(expires - 3_600_000);
    const changed = vi.fn();
    const unsubscribe = watchRateFreshness(publicationDate, changed);
    vi.setSystemTime(expires + 3_600_000);
    vi.advanceTimersByTime(60_000);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(usableExchangeRates(rates)).toBeUndefined();
    const replacement = { ...rates, publicationDate: '2026-12-08' };
    expect(usableExchangeRates(replacement)).toBe(replacement);
    unsubscribe();
  });
});
