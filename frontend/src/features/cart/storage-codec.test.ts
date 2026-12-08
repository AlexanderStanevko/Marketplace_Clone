import { describe, expect, it } from 'vitest';

import { needsReview } from './cart-operations';
import { cartStorage } from './cart-policy';
import { decodeGuest, decodePending, encodeStorage, remainingGuest } from './storage-codec';

const first = '00000008-0000-4000-8000-000000000001';
const second = '00000008-0000-4000-8000-000000000002';
const items = [
  { offerId: second, quantity: 1 },
  { offerId: first, quantity: 2 },
];

describe('persisted cart data', () => {
  it('restores a canonical guest snapshot with only offer identifiers and quantities', () => {
    const stored = encodeStorage({ items: [{ ...items[0], seller: 'discarded' }, items[1]] });
    expect(decodeGuest(stored)).toEqual([items[1], items[0]]);
  });

  it('rejects malformed, duplicate or out-of-range guest positions', () => {
    expect(decodeGuest('{')).toEqual([]);
    expect(decodeGuest(encodeStorage({ items: [items[0], items[0]] }))).toEqual([]);
    expect(decodeGuest(encodeStorage({ items: [{ offerId: first, quantity: 11 }] }))).toEqual([]);
    expect(decodeGuest(JSON.stringify({ version: 99, items }))).toEqual([]);
  });

  it('subtracts only processed quantities and preserves unrelated guest positions', () => {
    expect(remainingGuest(items, [{ offerId: first, quantity: 1 }])).toEqual([
      items[0],
      { offerId: first, quantity: 1 },
    ]);
  });

  it('preserves the original retry owner, key and canonical intent until its finite window closes', () => {
    const pending = { owner: first, key: second, operation: 'merge', items, created: Date.now() };
    const restored = decodePending(encodeStorage(pending));
    expect(restored).toEqual({ ...pending, items: [items[1], items[0]] });
    expect(decodePending(encodeStorage({ ...pending, operation: 'add' }))).toBeNull();
    expect(restored && needsReview(restored)).toBe(false);
    expect(
      restored && needsReview({ ...restored, created: Date.now() - cartStorage.retryWindowMs }),
    ).toBe(true);
  });
});
