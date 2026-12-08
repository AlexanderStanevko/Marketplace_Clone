import { useEffect, useState } from 'react';

import type { CheckoutQuote } from './checkout.types';

export function useQuoteExpiry(quote: CheckoutQuote | undefined) {
  const [expiredToken, setExpiredToken] = useState<string>();
  useEffect(() => {
    if (!quote) {
      return;
    }
    const timer = window.setTimeout(
      () => setExpiredToken(quote.quoteToken),
      Math.max(0, Date.parse(quote.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [quote]);

  return !!quote && quote.quoteToken === expiredToken;
}
