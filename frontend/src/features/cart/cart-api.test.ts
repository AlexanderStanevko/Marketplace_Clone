import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { sessionQuery } from '@/entities/session';
import type { Session } from '@/entities/session';

import { accountCart, guestPreview, publishCart } from './cart-api';
import { parseCart } from './cart-validation';

const owner = '00000008-0000-4000-8000-000000000001';
const other = '00000008-0000-4000-8000-000000000002';
const fixture = {
  ownerId: owner,
  version: 5,
  quantity: 0,
  items: [],
  subtotalMinor: 0,
  currency: 'EUR',
} as const;

describe('cart server state', () => {
  it('keys one batched preview by the canonical offer set', () => {
    const first = { offerId: owner, quantity: 1 };
    const second = { offerId: other, quantity: 2 };
    expect(guestPreview([first, second]).queryKey).toEqual(guestPreview([second, first]).queryKey);
    expect(accountCart(owner).queryKey).not.toEqual(accountCart(other).queryKey);
  });

  it('does not replace a newer cart with an older replay or repopulate another buyer cache', async () => {
    const client = new QueryClient();
    const key = accountCart(owner).queryKey;
    const cart = parseCart(fixture, owner);
    const session: Session = {
      user: { id: owner, email: 'demo@example.invalid', displayName: 'Demo' },
      csrfToken: 'synthetic',
    };
    client.setQueryData(sessionQuery.queryKey, session);
    client.setQueryData(key, { cart, merge: [] });
    await publishCart(client, owner, { cart: { ...cart, version: 4 }, merge: [] });
    expect(client.getQueryData(key)?.cart.version).toBe(5);
    client.removeQueries({ queryKey: key });
    client.setQueryData(sessionQuery.queryKey, null);
    await publishCart(client, owner, { cart, merge: [] });
    expect(client.getQueryData(key)).toBeUndefined();
    client.clear();
  });

  it('rejects malformed cart responses and inconsistent subtotals', () => {
    expect(() => parseCart({ ...fixture, subtotalMinor: 100 }, owner)).toThrow();
    expect(() => parseCart({ ...fixture, quantity: 1 }, owner)).toThrow();
    expect(() => parseCart({ ...fixture, version: -1 }, owner)).toThrow();
    expect(() => parseCart(fixture, other)).toThrow();
  });

  it('keeps cart lines with missing artwork and rejects unsafe artwork URLs', () => {
    const product = { slug: 'variant', name: 'Test variant', platform: 'Steam', region: 'Global' };
    const line = {
      offerId: other,
      quantity: 1,
      seller: 'Test seller',
      availability: 'AVAILABLE',
      availableQuantity: 1,
      initialPriceMinor: 1200,
      unitPriceMinor: 1200,
      lineTotalMinor: 1200,
      priceChanged: false,
    };
    const cart = { ...fixture, quantity: 1, subtotalMinor: 1200 };
    const response = (imageUrl: string) => ({
      ...cart,
      items: [{ ...line, product: { ...product, imageUrl } }],
    });

    expect(parseCart(response(''), owner).items[0]?.product?.imageUrl).toBe('');
    expect(() => parseCart(response('https://example.invalid/art.webp'), owner)).toThrow();
  });
});
