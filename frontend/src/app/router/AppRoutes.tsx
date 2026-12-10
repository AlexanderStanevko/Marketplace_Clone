import { lazy } from 'react';
import { Route, Routes } from 'react-router';

import { AuthPage } from '@/pages/auth';
import { CartPage } from '@/pages/cart';
import { CatalogPage } from '@/pages/catalog';
import { MarketplacePage } from '@/pages/marketplace';
import { NotFoundPage } from '@/pages/not-found';

import { AuthLayout } from '../layout/AuthLayout';
import { CheckoutLayout } from '../layout/CheckoutLayout';
import { MarketplaceLayout } from '../layout/MarketplaceLayout';
import { RouteLoadBoundary } from './RouteLoadBoundary';
import { routes } from './routes';

const CheckoutPage = lazy(async () => ({
  default: (await import('@/pages/checkout')).CheckoutPage,
}));
const OrdersPage = lazy(async () => ({ default: (await import('@/pages/orders')).OrdersPage }));
const OrderPage = lazy(async () => ({ default: (await import('@/pages/orders')).OrderPage }));
const ProductDetailPage = lazy(async () => ({
  default: (await import('@/pages/product-detail')).ProductDetailPage,
}));

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path={routes.signIn} element={<AuthPage key={routes.signIn} />} />
        <Route path={routes.signUp} element={<AuthPage key={routes.signUp} register />} />
      </Route>
      <Route element={<CheckoutLayout />}>
        <Route path={routes.checkout} element={<CheckoutPage />} />
        <Route path={routes.success} element={<OrderPage success />} />
        <Route path={routes.orders} element={<OrdersPage />} />
        <Route path={routes.order} element={<OrderPage />} />
      </Route>
      <Route element={<MarketplaceLayout />}>
        <Route path={routes.home} element={<MarketplacePage catalogTo={routes.catalog} />} />
        <Route path={routes.catalog} element={<CatalogPage />} />
        <Route
          path={routes.product}
          element={
            <RouteLoadBoundary>
              <ProductDetailPage homeTo={routes.home} />
            </RouteLoadBoundary>
          }
        />
        <Route path={routes.cart} element={<CartPage />} />
        <Route path={routes.notFound} element={<NotFoundPage homeTo={routes.home} />} />
      </Route>
    </Routes>
  );
}
