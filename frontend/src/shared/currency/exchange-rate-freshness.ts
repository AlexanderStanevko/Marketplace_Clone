import { exchangeRateMaxAgeMs } from './currency-policy';
import type { ExchangeRates } from './currency.types';

// Browsers have no clock-change event. Recheck the wall clock while waiting for the deadline.
const clockCheckMs = 60_000;

export function usableExchangeRates(snapshot: ExchangeRates | undefined, now = Date.now()) {
  if (!snapshot?.publicationDate) {
    return undefined;
  }
  const age = now - Date.parse(snapshot.publicationDate);
  return age >= 0 && age < exchangeRateMaxAgeMs ? snapshot : undefined;
}

export function watchRateFreshness(
  publicationDate: string | null | undefined,
  changed: () => void,
) {
  if (!publicationDate) {
    return () => {};
  }
  const published = Date.parse(publicationDate);
  const expires = published + exchangeRateMaxAgeMs;
  let timer: number | undefined;

  function schedule() {
    const now = Date.now();
    const boundary = now < published ? published : expires;
    const delay = now < boundary ? Math.min(clockCheckMs, boundary - now) : clockCheckMs;
    timer = window.setTimeout(sync, delay);
  }

  function sync() {
    window.clearTimeout(timer);
    schedule();
    changed();
  }

  window.addEventListener('focus', sync);
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', sync);
  schedule();
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('focus', sync);
    window.removeEventListener('pageshow', sync);
    document.removeEventListener('visibilitychange', sync);
  };
}
