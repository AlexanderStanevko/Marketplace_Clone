import { describe, expect, it } from 'vitest';

import { isHistoryEntry, owned, parseKeys, parseOrder } from './order-validation';

const owner = '00000000-0000-4000-8000-000000000001';
const id = '00000000-0000-4000-8000-000000000002';
const detail = {
  order: {
    id,
    orderNumber: '10',
    totalMinor: 2000,
    currency: 'EUR',
    status: 'COMPLETED',
    createdAt: '2026-12-08T12:00:00Z',
  },
  items: [
    {
      id,
      productName: 'First',
      productType: 'GAME',
      seller: 'Seller',
      platform: 'Platform',
      region: 'Region',
      quantity: 2,
      unitPriceMinor: 1000,
      lineTotalMinor: 2000,
    },
  ],
};

describe('order responses', () => {
  it('requires the requested session owner and order ID', () => {
    expect(parseOrder(owned({ ownerId: owner, data: detail }, owner), id)).toEqual(detail);
    expect(() => owned({ ownerId: id, data: detail }, owner)).toThrow();
    expect(() => parseOrder(detail, owner)).toThrow();
  });

  it('rejects inconsistent line totals and duplicate key assignments', () => {
    const key = { id, lineId: id, value: 'SYNTHETIC' };
    expect(() =>
      parseOrder({ ...detail, order: { ...detail.order, totalMinor: 1000 } }, id),
    ).toThrow();
    expect(() => parseKeys([key, key])).toThrow();
  });

  it('accepts a bounded preview and preserves older receipt-only history entries', () => {
    const preview = { id, productName: 'First', imageUrl: '/images/first.webp' };
    const entry = { ...detail.order, totalQuantity: 2, lineCount: 1, preview: [preview] };
    expect(isHistoryEntry(entry)).toBe(true);
    expect(isHistoryEntry(detail.order)).toBe(true);
    expect(
      isHistoryEntry({
        ...entry,
        preview: [{ ...preview, imageUrl: 'https://other.invalid/img.png' }],
      }),
    ).toBe(false);
    expect(isHistoryEntry({ ...entry, lineCount: 2 })).toBe(false);
    expect(() =>
      parseOrder({ ...detail, items: [{ ...detail.items[0], imageUrl: '/outside.jpg' }] }, id),
    ).toThrow();
  });
});
