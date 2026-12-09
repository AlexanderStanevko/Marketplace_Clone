import { describe, expect, it } from 'vitest';

import { sellerRatingBand } from './seller-rating';

describe('seller rating colors', () => {
  it.each([
    [100, 'excellent'],
    [95, 'excellent'],
    [94, 'good'],
    [80, 'good'],
    [79, 'fair'],
    [60, 'fair'],
    [59, 'poor'],
    [0, 'poor'],
  ] as const)('maps %i%% to %s', (percent, band) => {
    expect(sellerRatingBand(percent)).toBe(band);
  });
});
