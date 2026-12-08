import { describe, expect, it } from 'vitest';

import { safeReturnPath } from './return-path';

describe('safe authentication return path', () => {
  it('keeps catalog criteria and published product routes', () => {
    const catalog = '/products?q=Neon+Harbor&platform=steam&page=2';
    expect(safeReturnPath(catalog)).toBe(catalog);
    expect(safeReturnPath('/products/neon-harbor')).toBe('/products/neon-harbor');
  });

  it('preserves checkout and valid order destinations for sign-in', () => {
    const id = '00000000-0000-4000-8000-000000000001';
    expect(safeReturnPath('/checkout')).toBe('/checkout');
    expect(safeReturnPath('/checkout/success/' + id)).toBe('/checkout/success/' + id);
    expect(safeReturnPath('/orders?before=' + id)).toBe('/orders?before=' + id);
    expect(safeReturnPath('/orders/' + id)).toBe('/orders/' + id);
    expect(safeReturnPath('/orders/foreign')).toBe('/');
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
