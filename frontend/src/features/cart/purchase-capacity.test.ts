import { describe, expect, it } from 'vitest';

import { cartLimits } from './cart-policy';
import { purchaseCapacity } from './purchase-capacity';

const offer = 'first';
const other = 'second';

describe('remaining offer capacity', () => {
  it('distinguishes an unknown cart from a confirmed empty cart', () => {
    expect(purchaseCapacity(undefined, offer, 1).remaining).toBeUndefined();
    expect(purchaseCapacity([], offer, undefined).remaining).toBeUndefined();
    expect(purchaseCapacity([], offer, 1)).toMatchObject({ quantity: 0, remaining: 1 });
  });

  it('subtracts the selected offer only and differentiates sold out from already in cart', () => {
    const items = [{ offerId: offer, quantity: 2 }];
    expect(purchaseCapacity(items, offer, 4)).toMatchObject({ quantity: 2, remaining: 2 });
    expect(purchaseCapacity(items, offer, 2)).toMatchObject({
      remaining: 0,
      reason: 'stockInCart',
    });
    expect(purchaseCapacity(items, offer, 0)).toMatchObject({ remaining: 0, reason: 'soldOut' });
    expect(purchaseCapacity(items, other, 1)).toMatchObject({ quantity: 0, remaining: 1 });
  });

  it('distinguishes per-offer, distinct offer and aggregate unit limits', () => {
    expect(
      purchaseCapacity([{ offerId: offer, quantity: cartLimits.perOffer }], offer, 15).reason,
    ).toBe('offerCap');
    const distinct = Array.from({ length: cartLimits.offers }, (_, index) => ({
      offerId: String(index),
      quantity: 1,
    }));
    expect(purchaseCapacity(distinct, offer, 1).reason).toBe('lineCap');
    expect(purchaseCapacity(distinct, '0', 2).remaining).toBe(1);
    const total = Array.from({ length: cartLimits.units / cartLimits.perOffer }, (_, index) => ({
      offerId: String(index),
      quantity: cartLimits.perOffer,
    }));
    expect(purchaseCapacity(total, offer, 1).reason).toBe('unitCap');
  });
});
