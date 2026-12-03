import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router';

import { HealthPage } from '@/pages/health';

import '@/shared/styles/index.css';

import { queryClient } from './query/query-client';
import { NotFoundPage } from './router/NotFoundPage';
import { routes } from './router/routes';

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path={routes.health} element={<HealthPage />} />
          <Route path={routes.notFound} element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
