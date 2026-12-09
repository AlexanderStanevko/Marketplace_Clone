import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { getJSON, readOwnedPayload } from '@/shared/api';
import type * as apiModule from '@/shared/api';

import { orderHistory } from './order-api';
import { parseHistoryEntry, parseKeys, parseOrder } from './order-validation';

vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof apiModule>()),
  getJSON: vi.fn(),
}));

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
    expect(parseOrder(readOwnedPayload({ ownerId: owner, data: detail }, owner), id)).toEqual(
      detail,
    );
    expect(() => readOwnedPayload({ ownerId: id, data: detail }, owner)).toThrow();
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
    expect(parseHistoryEntry(entry)).toEqual(entry);
    expect(parseHistoryEntry(detail.order)).toEqual(detail.order);
    expect(() =>
      parseHistoryEntry({
        ...entry,
        preview: [{ ...preview, imageUrl: 'https://other.invalid/img.png' }],
      }),
    ).toThrow();
    expect(() => parseHistoryEntry({ ...entry, lineCount: 2 })).toThrow();
    expect(() =>
      parseOrder({ ...detail, items: [{ ...detail.items[0], imageUrl: '/outside.jpg' }] }, id),
    ).toThrow();
  });

  it('decodes the Go response for receipt-only history on migration 014', async () => {
    const client = new QueryClient();
    vi.mocked(getJSON).mockResolvedValueOnce({
      ownerId: owner,
      data: {
        items: [{ ...detail.order, totalQuantity: 0, lineCount: 0, preview: null }],
        nextCursor: null,
      },
    });

    await expect(client.fetchQuery(orderHistory(owner))).resolves.toEqual({
      items: [detail.order],
      nextCursor: null,
    });
    client.clear();
  });

  it('keeps strict owner, preview, cursor and receipt checks for legacy-compatible history', async () => {
    const query = orderHistory(owner);
    const currentEntry = {
      ...detail.order,
      totalQuantity: 2,
      lineCount: 1,
      preview: [{ id, productName: 'First', imageUrl: null }],
    };
    const mismatches = [
      { ownerId: id, data: { items: [currentEntry], nextCursor: null } },
      { ownerId: owner, data: { items: [currentEntry], nextCursor: owner } },
      { ownerId: owner, data: { items: [{ ...currentEntry, orderNumber: 10 }], nextCursor: null } },
      {
        ownerId: owner,
        data: { items: [{ ...currentEntry, lineCount: 0, preview: null }], nextCursor: null },
      },
    ];
    vi.mocked(getJSON).mockResolvedValueOnce({
      ownerId: owner,
      data: { items: [currentEntry], nextCursor: id },
    });
    const client = new QueryClient();
    await expect(client.fetchQuery(query)).resolves.toEqual({
      items: [currentEntry],
      nextCursor: id,
    });
    client.clear();

    await Promise.all(
      mismatches.map(async (response) => {
        vi.mocked(getJSON).mockResolvedValueOnce(response);
        const request = new QueryClient();
        await expect(request.fetchQuery(query)).rejects.toThrow();
        request.clear();
      }),
    );
  });
});
