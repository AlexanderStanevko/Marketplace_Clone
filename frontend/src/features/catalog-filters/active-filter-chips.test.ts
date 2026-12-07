import { describe, expect, it } from 'vitest';

import {
  countCatalogFilters,
  readCatalogCriteria,
  updateCatalogCriteria,
} from '@/entities/product';
import { i18n } from '@/shared/i18n';

import { activeFilterChips } from './active-filter-chips';

const t = i18n.getFixedT('en', 'catalog');

describe('active filter chips', () => {
  it('counts individual values, one price range and a non-default availability', () => {
    const criteria = readCatalogCriteria(
      new URLSearchParams(
        'q=Neon&sort=price-desc&page=2&platform=steam&platform=console&minPrice=1000&maxPrice=2500&availability=in-stock',
      ),
    );
    const chips = activeFilterChips(criteria, undefined, 'en', t);
    expect(countCatalogFilters(criteria)).toBe(4);
    expect(chips.map(({ label }) => label)).toEqual([
      'Platform',
      'Platform',
      '€10.00–€25.00',
      'In stock',
    ]);
    const price = chips.find(({ key }) => key === 'price');
    expect(price?.remove(criteria)).toEqual({ minPrice: null, maxPrice: null });
  });

  it('uses the fetched reference name and removes only that value from the latest criteria', () => {
    const criteria = readCatalogCriteria(new URLSearchParams('platform=steam&page=2'));
    const [chip] = activeFilterChips(
      criteria,
      {
        types: [],
        platforms: [{ code: 'steam', name: 'Steam' }],
        regions: [],
        genres: [],
      },
      'en',
      t,
    );
    const latest = { ...criteria, platforms: ['steam', 'console'] };

    expect(chip).toMatchObject({ label: 'Steam', description: 'Platform: Steam' });
    expect(chip && updateCatalogCriteria(latest, chip.remove(latest))).toMatchObject({
      page: 1,
      platforms: ['console'],
    });
  });

  it('excludes search, sort and pagination and displays a zero-valued bound', () => {
    const criteria = readCatalogCriteria(
      new URLSearchParams('q=Neon&sort=price-desc&page=2&pageSize=4'),
    );
    expect(countCatalogFilters(criteria)).toBe(0);
    expect(activeFilterChips(criteria, undefined, 'en', t)).toEqual([]);
    expect(activeFilterChips({ ...criteria, maxPrice: 0 }, undefined, 'en', t)[0]?.label).toBe(
      'Up to €0.00',
    );
    expect(activeFilterChips({ ...criteria, minPrice: 125 }, undefined, 'en', t)[0]?.label).toBe(
      'From €1.25',
    );
  });
});
