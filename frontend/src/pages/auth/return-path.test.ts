import { describe, expect, it } from 'vitest';

import { safeReturnPath } from './return-path';

describe('safe authentication return path', () => {
  it('keeps catalog criteria and published product routes', () => {
    const catalog = '/products?q=Neon+Harbor&platform=steam&page=2';
    expect(safeReturnPath(catalog)).toBe(catalog);
    expect(safeReturnPath('/products/neon-harbor')).toBe('/products/neon-harbor');
  });

  it('rejects external, transformed and unsupported route paths', () => {
    for (const value of [
      'https://outside.invalid',
      '//outside.invalid',
      '/\\outside.invalid',
      '/%2foutside.invalid',
      '/login',
      '/products/filters',
      '/products/../login',
      '/\noutside.invalid',
    ]) {
      expect(safeReturnPath(value)).toBe('/');
    }
  });
});
