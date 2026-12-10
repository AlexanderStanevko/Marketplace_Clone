import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { i18n } from '@/shared/i18n';

import { AppRoutes } from './AppRoutes';
import { routes } from './routes';

function renderRoute(path: string) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe('marketplace routes', () => {
  it('renders the shared landmarks and only marks the marketplace route current on home', () => {
    const home = routes.home;

    const markup = renderRoute(home);

    expect(markup).toContain('<header');
    expect(markup.match(/<main\b/g)).toHaveLength(1);
    expect(markup).toMatch(/<main[^>]*tabindex="-1"/u);
    expect(markup).toContain('<footer');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain('role="combobox"');
    expect(markup).toContain(`href="${routes.cart}"`);
    expect(markup.match(/disabled=""/g)).toHaveLength(1);
  });

  it('renders the localized not-found state inside the shell and links back home', () => {
    const missingPath = '/missing-page';
    const title = i18n.t('notFound.title');
    const back = i18n.t('notFound.back');

    const markup = renderRoute(missingPath);

    expect(markup).toContain(title);
    expect(markup).toMatch(new RegExp(`href="${routes.home}"[^>]*>${back}</a>`));
    expect(markup).not.toContain('aria-current="page"');
    expect(markup.match(/<main\b/g)).toHaveLength(1);
  });
});
