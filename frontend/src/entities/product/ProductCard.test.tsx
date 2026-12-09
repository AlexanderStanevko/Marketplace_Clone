import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { i18n } from '@/shared/i18n';

import { isProductSummary } from './product-validation';
import type { ProductSummary } from './product.types';
import { ProductCard } from './ProductCard';

const product: ProductSummary = {
  id: '00000005-0000-4000-8000-000000000001',
  slug: 'variant',
  catalogItemId: '00000004-0000-4000-8000-000000000001',
  catalogItemSlug: 'item',
  name: 'Fictional variant',
  type: 'GAME',
  imagePath: '/images/neon-harbor.webp',
  imageAlt: null,
  platform: { code: 'steam', name: 'Steam' },
  region: { code: 'global', name: 'Global' },
  available: true,
  price: { amountMinor: 1200, currency: 'EUR' },
  lowestPricedOfferId: '00000008-0000-4000-8000-000000000001',
  lowestPricedOfferAvailableQuantity: 2,
  referencePrice: { amountMinor: 2000, currency: 'EUR' },
  discountPercent: 40,
};

function render(value: ProductSummary) {
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <ProductCard product={value} />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe('ProductCard', () => {
  it('formats the server-provided price, reference and discount', () => {
    const markup = render(product);

    expect(markup).toContain('€12.00');
    expect(markup).toContain('€20.00');
    expect(markup).toContain('−40%');
    expect(markup).toContain('Steam · Global');
    expect(markup).toContain('href="/products/variant"');
  });

  it('shows an unavailable state without requesting an unsafe or generic image', () => {
    const unavailable = {
      ...product,
      available: false,
      price: null,
      lowestPricedOfferId: null,
      lowestPricedOfferAvailableQuantity: null,
      referencePrice: null,
      discountPercent: null,
      imagePath: '//example.invalid/unsafe.png',
    };

    const markup = render(unavailable);

    expect(markup).toContain('Unavailable');
    expect(markup).not.toContain('€');
    expect(markup).not.toContain('<img');
  });

  it('renders the supplied cover lazily and keeps a product with no artwork visible', () => {
    const withoutArtwork = { ...product, imagePath: '' };
    expect(render(product)).toContain('src="/images/neon-harbor.webp"');
    expect(render(product)).toContain('loading="lazy"');
    expect(isProductSummary(withoutArtwork)).toBe(true);
    expect(render(withoutArtwork)).not.toContain('<img');
    expect(render(withoutArtwork)).toContain(product.name);
  });

  it('rejects inconsistent availability, unavailable zero prices, and wrong currencies', () => {
    expect(isProductSummary(product)).toBe(true);
    expect(isProductSummary({ ...product, available: false })).toBe(false);
    expect(isProductSummary({ ...product, price: { amountMinor: 0, currency: 'EUR' } })).toBe(
      false,
    );
    expect(isProductSummary({ ...product, price: { amountMinor: 1200, currency: 'USD' } })).toBe(
      false,
    );
  });

  it('keeps the artwork action outside the product link and validates the displayed offer', () => {
    const markup = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <ProductCard
            product={product}
            artworkAction={<button type="button" aria-label={i18n.t('add', { ns: 'cart' })} />}
          />
        </MemoryRouter>
      </I18nextProvider>,
    );
    expect(markup).toMatch(/<button[^>]*><\/button>.*<a[^>]*href="\/products\/variant"/);
    expect(isProductSummary({ ...product, lowestPricedOfferId: null })).toBe(false);
    expect(isProductSummary({ ...product, lowestPricedOfferId: 'invalid' })).toBe(false);
    const soldOut = {
      ...product,
      available: false,
      price: null,
      lowestPricedOfferAvailableQuantity: null,
      referencePrice: null,
      discountPercent: null,
    };
    expect(isProductSummary(soldOut)).toBe(false);
    expect(isProductSummary({ ...soldOut, lowestPricedOfferId: null })).toBe(true);
  });

  it('accepts priced and sold-out summaries served before the offer ID was added', () => {
    const { lowestPricedOfferId, lowestPricedOfferAvailableQuantity, ...legacy } = product;
    expect(lowestPricedOfferId).toBeDefined();
    expect(lowestPricedOfferAvailableQuantity).toBeDefined();
    expect(isProductSummary(legacy)).toBe(true);
    expect(render(legacy)).toContain('href="/products/variant"');
    expect(
      isProductSummary({
        ...legacy,
        available: false,
        price: null,
        referencePrice: null,
        discountPercent: null,
      }),
    ).toBe(true);
  });

  it('accepts a legacy offer without inventory and rejects invalid quantities for current offers', () => {
    const { lowestPricedOfferAvailableQuantity, ...legacy } = product;
    expect(lowestPricedOfferAvailableQuantity).toBe(2);
    expect(isProductSummary(legacy)).toBe(true);
    expect(isProductSummary({ ...product, lowestPricedOfferAvailableQuantity: 0 })).toBe(false);
    expect(isProductSummary({ ...product, lowestPricedOfferAvailableQuantity: 1.5 })).toBe(false);
    expect(isProductSummary({ ...product, lowestPricedOfferAvailableQuantity: null })).toBe(false);
  });

  it('enforces the documented money bound on the price and the reference price', () => {
    expect(
      isProductSummary({
        ...product,
        price: { ...product.price, currency: 'EUR', amountMinor: 1_000_000_000 },
        referencePrice: null,
        discountPercent: null,
      }),
    ).toBe(true);
    for (const field of ['price', 'referencePrice']) {
      expect(
        isProductSummary({
          ...product,
          [field]: { currency: 'EUR', amountMinor: 1_000_000_001 },
        }),
      ).toBe(false);
    }
    expect(isProductSummary({ ...product, catalogItemId: 'invalid' })).toBe(false);
  });
});
