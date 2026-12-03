import { QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Route, Routes } from 'react-router';

import '@/shared/styles/index.css';

import { queryClient } from './query/query-client';
import { NotFoundPage } from './router/NotFoundPage';
import { routes } from './router/routes';

export function App() {
  const { t } = useTranslation('common');

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            path={routes.home}
            element={
              <main>
                <h1>{t('marketplaceTitle')}</h1>
              </main>
            }
          />
          <Route path={routes.notFound} element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
