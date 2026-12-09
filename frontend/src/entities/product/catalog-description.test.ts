import { describe, expect, it } from 'vitest';

import { i18n, supportedLanguages } from '@/shared/i18n';

import { catalogDescription } from './catalog-description';
import { snapshotReferenceLabel } from './reference-label';

describe('localized catalogue data', () => {
  const slug = 'neon-harbor';
  const description = supportedLanguages.en.resources.product.demoDescriptions[slug];

  it('uses the localized copy for an exact match to the demo content', () => {
    expect(catalogDescription(slug, description, i18n.getFixedT('lt', 'product'))).toBe(
      'Sutemus tyrinėkite pajūrio miestelį.',
    );
    expect(catalogDescription(slug, description, i18n.getFixedT('ru', 'product'))).toBe(
      'Исследуйте прибрежный городок после наступления темноты.',
    );
  });

  it('keeps new products and revised descriptions in their authored form', () => {
    const t = i18n.getFixedT('ru', 'product');
    const revised = 'New publisher-provided description.';
    expect(catalogDescription(slug, revised, t)).toBe(revised);
    expect(catalogDescription('other-product', description, t)).toBe(description);
  });

  it('localizes known snapshot labels and preserves custom values and trademarks', () => {
    const t = i18n.getFixedT('lt', 'catalog');
    expect(snapshotReferenceLabel('Global', 'region', t)).toBe('Visame pasaulyje');
    expect(snapshotReferenceLabel('Steam', 'platform', t)).toBe('Steam');
    expect(snapshotReferenceLabel('Special edition', 'platform', t)).toBe('Special edition');
  });
});
