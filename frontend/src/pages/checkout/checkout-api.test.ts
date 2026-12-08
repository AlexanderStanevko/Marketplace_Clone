import { describe, expect, it } from 'vitest';

import { parseQuote } from './checkout-api';

const sample = {
  quoteToken: 'eyJ2IjoxfQ.' + 'x'.repeat(43),
  expiresAt: '2026-12-08T12:05:00Z',
  cartVersion: 3,
  totalMinor: 3199,
  currency: 'EUR',
  items: [
    {
      offerId: '00000000-0000-4000-8000-000000000001',
      quantity: 2,
      unitPriceMinor: 1000,
      productName: 'First',
      seller: 'First seller',
    },
    {
      offerId: '00000000-0000-4000-8000-000000000002',
      quantity: 1,
      unitPriceMinor: 1199,
      productName: 'Second',
      seller: 'Second seller',
    },
  ],
};

describe('checkout quote response', () => {
  it('accepts a complete ordered quote with an exact EUR total', () => {
    expect(parseQuote(sample)).toEqual(sample);
  });

  it('rejects duplicate or reordered lines, fractional prices and inconsistent totals', () => {
    expect(() => parseQuote({ ...sample, items: [sample.items[0], sample.items[0]] })).toThrow();
    expect(() => parseQuote({ ...sample, items: [sample.items[1], sample.items[0]] })).toThrow();
    expect(() =>
      parseQuote({ ...sample, items: [{ ...sample.items[0], unitPriceMinor: 1000.5 }] }),
    ).toThrow();
    expect(() => parseQuote({ ...sample, totalMinor: 3299 })).toThrow();
  });
});
