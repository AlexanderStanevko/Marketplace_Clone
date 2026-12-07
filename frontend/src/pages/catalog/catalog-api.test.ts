import { describe, expect, it } from 'vitest';

import { catalogParamsFor, readCatalogCriteria, updateCatalogCriteria } from '@/entities/product';

import { catalogQuery, parseCatalog } from './catalog-api';

describe('catalog query criteria', () => {
  it('preserves filters and sort while paginating with a canonical URL', () => {
    const raw =
      'genre=action&q=+Neon++Harbor+&platform=steam&platform=console&platform=steam&minPrice=1000&sort=price-desc&page=2&pageSize=8';
    const criteria = readCatalogCriteria(new URLSearchParams(raw));

    const next = catalogParamsFor({ ...criteria, page: 3 }).toString();

    expect(next).toBe(
      'q=Neon+Harbor&platform=console&platform=steam&genre=action&minPrice=1000&sort=price-desc&page=3&pageSize=8',
    );
    expect(readCatalogCriteria(new URLSearchParams(next))).toEqual({ ...criteria, page: 3 });
    const reordered = readCatalogCriteria(
      new URLSearchParams(
        'q=Neon+Harbor&pageSize=8&platform=console&platform=steam&minPrice=1000&genre=action&sort=price-desc&page=2',
      ),
    );
    expect(catalogQuery(criteria).queryKey).toEqual(catalogQuery(reordered).queryKey);
    expect(
      updateCatalogCriteria(criteria, { sort: 'name-asc', genres: ['strategy'] }),
    ).toMatchObject({
      page: 1,
      pageSize: 8,
      sort: 'name-asc',
      genres: ['strategy'],
      platforms: ['console', 'steam'],
    });
  });

  it('normalizes ambiguous or invalid options before building the API request', () => {
    const raw =
      'page=0&page=2&pageSize=500&sort=relevance&minPrice=1002&maxPrice=1001&availability=unknown&platform=BAD&future=1';
    const parsed = readCatalogCriteria(new URLSearchParams(raw));

    expect(parsed).toMatchObject({
      page: 1,
      pageSize: 12,
      sort: 'newest',
      minPrice: null,
      maxPrice: null,
      availability: 'all',
      platforms: [],
    });
    expect(catalogParamsFor(parsed).toString()).toBe('');
  });

  it('accepts empty pages and rejects mismatched metadata', () => {
    const request = { page: 2, pageSize: 12 };
    const payload = { ...request, items: [], hasNext: false };

    expect(parseCatalog(payload, request)).toEqual(payload);
    expect(() => parseCatalog({ ...payload, page: 1 }, request)).toThrow();
  });

  it('rejects metadata beyond the contract even when it matches the supplied options', () => {
    for (const invalid of [
      { page: 10_001, pageSize: 1 },
      { page: 1, pageSize: 49 },
    ]) {
      expect(() => parseCatalog({ ...invalid, items: [], hasNext: false }, invalid)).toThrow();
    }
  });
});
