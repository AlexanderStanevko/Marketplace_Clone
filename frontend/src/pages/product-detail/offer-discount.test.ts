import { describe, expect, it } from 'vitest';

import type { Money } from '@/entities/product';

import { offerDiscount } from './offer-discount';

const reference: Money = { amountMinor: 2400, currency: 'EUR' };

describe('offerDiscount', () => {
  it('rounds each selected offer down against the reference amount', () => {
    expect(offerDiscount({ ...reference, amountMinor: 1500 }, reference)).toBe(37);
    expect(offerDiscount({ ...reference, amountMinor: 1900 }, reference)).toBe(20);
    expect(offerDiscount({ ...reference, amountMinor: 2399 }, reference)).toBe(0);
  });

  it('returns no comparison when the reference is absent, equal, or lower', () => {
    expect(offerDiscount(reference, null)).toBeNull();
    expect(offerDiscount(reference, reference)).toBeNull();
    expect(offerDiscount({ ...reference, amountMinor: 2500 }, reference)).toBeNull();
  });
});
