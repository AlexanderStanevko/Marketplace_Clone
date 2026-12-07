import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { i18n } from '@/shared/i18n';

import { parseHomepage } from './homepage-api';
import { HomepageSections } from './HomepageSections';

const sectionBase = {
  id: '00000014-0000-4000-8000-000000000001',
  code: 'section',
  titleKey: null,
  status: 'ready',
  items: [],
};
const banner = {
  id: '00000015-0000-4000-8000-000000000001',
  title: 'Featured title from data',
  description: null,
  imagePath: '/images/demo-placeholder.png',
  targetPath: '/products',
};

describe('homepage sections', () => {
  it('keeps API order, omits ready empty sections and displays a failed provider', () => {
    const data = parseHomepage({
      sections: [
        { ...sectionBase, id: '00000014-0000-4000-8000-000000000002', type: 'BEST_SELLERS' },
        { ...sectionBase, type: 'HERO_BANNERS', items: [banner] },
        {
          ...sectionBase,
          id: '00000014-0000-4000-8000-000000000003',
          type: 'DEALS',
          status: 'unavailable',
        },
      ],
    });

    const markup = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <HomepageSections {...data} catalogTo={banner.targetPath} />
        </MemoryRouter>
      </I18nextProvider>,
    );

    expect(markup.indexOf(banner.title)).toBeLessThan(markup.indexOf('Deals'));
    expect(markup).not.toContain('Best sellers');
    expect(markup).toContain('This collection is temporarily unavailable.');
    expect(markup).toContain('Browse catalog');
  });

  it('rejects external banner targets and failed sections containing payloads', () => {
    const hero = { ...sectionBase, type: 'HERO_BANNERS' };
    expect(() =>
      parseHomepage({
        sections: [{ ...hero, items: [{ ...banner, targetPath: '//example.invalid' }] }],
      }),
    ).toThrow();
    expect(() =>
      parseHomepage({ sections: [{ ...hero, status: 'unavailable', items: [banner] }] }),
    ).toThrow();
  });

  it('rejects a response exceeding the section or per-section item limit', () => {
    const hero = { ...sectionBase, type: 'HERO_BANNERS', items: [banner] };
    expect(
      parseHomepage({ sections: Array.from({ length: 48 }, () => hero) }).sections,
    ).toHaveLength(48);
    expect(() => parseHomepage({ sections: Array.from({ length: 49 }, () => hero) })).toThrow();

    const full = { ...hero, items: Array.from({ length: 48 }, () => banner) };
    expect(parseHomepage({ sections: [full] }).sections[0]?.items).toHaveLength(48);
    expect(() =>
      parseHomepage({ sections: [{ ...full, items: [...full.items, banner] }] }),
    ).toThrow();
    expect(() =>
      parseHomepage({ sections: [{ ...hero, items: [{ ...banner, id: 'invalid' }] }] }),
    ).toThrow();
  });
});
