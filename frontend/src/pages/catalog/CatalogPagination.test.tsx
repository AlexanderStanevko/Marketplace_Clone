import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it, vi } from 'vitest';

import { i18n } from '@/shared/i18n';

import { CatalogPagination } from './CatalogPagination';

function renderPagination(page: number, hasNext: boolean) {
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <CatalogPagination page={page} hasNext={hasNext} onPageChange={vi.fn()} />
    </I18nextProvider>,
  );
}

describe('catalog pagination', () => {
  it('renders no controls for a single page', () => {
    expect(renderPagination(1, false)).toBe('');
  });

  it.each([
    [1, true, 'Previous page'],
    [2, false, 'Next page'],
  ])('disables the unavailable direction on page %i', (page, hasNext, disabledLabel) => {
    const markup = renderPagination(page, hasNext);
    const disabled = markup
      .match(/<button[^>]+>/g)
      ?.find((button) => button.includes(`aria-label="${disabledLabel}"`));
    expect(disabled).toContain('disabled=""');
    expect(markup.match(/disabled=""/g)).toHaveLength(1);
    expect(markup).toContain(`aria-current="page" aria-label="Page ${page}">${page}<`);
  });
});
