import { describe, expect, it } from 'vitest';

import { catalogQuery, parseCatalog, readPagination, withPage } from './catalog-api';

describe('catalog pagination', () => {
  it('uses the URL for accepted parameters and preserves unrelated future filters in links', () => {
    const params = new URLSearchParams('page=2&pageSize=8&future=keep');
    const page = readPagination(params);

    expect(page).toEqual({ page: 2, pageSize: 8 });
    expect(withPage(params, 3)).toBe('?page=3&pageSize=8&future=keep');
    expect(catalogQuery(page).queryKey).toEqual(['catalog', { page: 2, pageSize: 8 }]);
  });

  it('normalizes ambiguous or invalid options before building the API request', () => {
    expect(readPagination(new URLSearchParams('page=0&page=2&pageSize=500'))).toEqual({
      page: 1,
      pageSize: 12,
    });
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
