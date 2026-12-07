import { Route, Routes } from 'react-router';

import { CatalogPage } from '@/pages/catalog';
import { MarketplacePage } from '@/pages/marketplace';
import { NotFoundPage } from '@/pages/not-found';

import { MarketplaceLayout } from '../layout/MarketplaceLayout';
import { routes } from './routes';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MarketplaceLayout />}>
        <Route path={routes.home} element={<MarketplacePage catalogTo={routes.catalog} />} />
        <Route path={routes.catalog} element={<CatalogPage />} />
        <Route path={routes.notFound} element={<NotFoundPage homeTo={routes.home} />} />
      </Route>
    </Routes>
  );
}
