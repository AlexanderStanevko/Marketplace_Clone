import { describe, expect, it } from 'vitest';

import { parseProductDetails } from './detail-validation';
import type { ProductDetails } from './detail.types';

const slug = 'sample-gift-usd';
const productId = '00000005-0000-4000-8000-000000000001';
const variantId = '00000005-0000-4000-8000-000000000002';
const fixture: ProductDetails = {
  product: {
    id: productId,
    slug,
    catalogItemId: '00000004-0000-4000-8000-000000000001',
    catalogItemSlug: 'sample-gift',
    name: 'Fictional credit',
    type: 'GIFT_CARD',
    imagePath: '/images/demo-placeholder.png',
    imageAlt: null,
    platform: { code: 'example', name: 'Example' },
    region: { code: 'global', name: 'Global' },
    price: { amountMinor: 2300, currency: 'EUR' },
    lowestPricedOfferId: '00000008-0000-4000-8000-000000000001',
    available: true,
    referencePrice: null,
    discountPercent: null,
  },
  description: 'Fictional digital credit.',
  characteristics: {
    edition: null,
    giftCard: { faceValueMinor: 2500, currency: 'USD' },
    subscription: null,
    game: null,
  },
  genres: [],
  artwork: [],
  variants: [],
  hasMoreVariants: false,
  offers: [
    {
      id: '00000008-0000-4000-8000-000000000001',
      seller: {
        id: '00000007-0000-4000-8000-000000000001',
        name: 'Example seller',
        positiveFeedback: 25,
        totalFeedback: 27,
        positivePercent: 93,
      },
      price: { amountMinor: 2300, currency: 'EUR' },
      availableQuantity: 2,
      purchasable: true,
    },
  ],
  hasMoreOffers: false,
};

describe('parseProductDetails', () => {
  it('accepts distinct gift-card and settlement currencies', () => {
    expect(parseProductDetails(fixture, slug)).toEqual(fixture);
  });

  it('accepts DLC without optional game metadata', () => {
    const dlc = {
      ...fixture,
      product: { ...fixture.product, type: 'DLC' },
      characteristics: { ...fixture.characteristics, edition: 'Standard', giftCard: null },
    };

    expect(parseProductDetails(dlc, slug).characteristics.game).toBeNull();
    expect(() =>
      parseProductDetails({ ...dlc, product: { ...dlc.product, type: 'GAME' } }, slug),
    ).toThrow();
  });

  it('rejects mismatched variants, unsafe artwork, and oversized collections', () => {
    const { product, characteristics } = fixture;
    const variant = { ...product, ...characteristics, id: variantId, slug: 'sample-gift-eur' };
    const artwork = { id: variantId, path: '//other.example/a.png', type: 'SCREENSHOT', alt: null };

    expect(parseProductDetails({ ...fixture, variants: [variant] }, slug).variants[0]?.slug).toBe(
      variant.slug,
    );
    for (const invalid of [
      { ...fixture, variants: [{ ...variant, slug: 'filters' }] },
      { ...fixture, variants: [{ ...variant, id: productId }] },
      { ...fixture, offers: Array.from({ length: 33 }, () => fixture.offers[0]) },
      { ...fixture, artwork: [artwork] },
    ]) {
      expect(() => parseProductDetails(invalid, slug)).toThrow();
    }
    expect(() => parseProductDetails(fixture, 'another-product')).toThrow();
  });

  it('rejects inconsistent offer stock, ratings, money bounds, and minimum price', () => {
    const [offer] = fixture.offers;
    if (!offer) {
      throw new Error('Expected a seeded offer');
    }
    const invalidOffers = [
      { ...offer, availableQuantity: 0 },
      { ...offer, seller: { ...offer.seller, positivePercent: 100 } },
      { ...offer, price: { ...offer.price, amountMinor: 1_000_000_001 } },
      { ...offer, price: { ...offer.price, amountMinor: 2299 } },
    ];

    for (const invalid of invalidOffers) {
      expect(() => parseProductDetails({ ...fixture, offers: [invalid] }, slug)).toThrow();
    }
  });
});
