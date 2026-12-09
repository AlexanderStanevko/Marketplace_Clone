import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import { BrowserRouter } from 'react-router';

import { watchSessionChanges } from '@/entities/session';
import { useCartReconciliation } from '@/features/cart';
import { CurrencyProvider } from '@/shared/currency';
import { i18n } from '@/shared/i18n';

import { queryClient } from './query/query-client';
import { AppRoutes } from './router/AppRoutes';

export function App() {
  useEffect(() => watchSessionChanges(queryClient), []);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <CurrencyProvider>
          <BrowserRouter>
            <CartReconciliation />
            <AppRoutes />
          </BrowserRouter>
        </CurrencyProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

function CartReconciliation() {
  useCartReconciliation();
  return null;
}
