import { Route, Routes } from 'react-router';

import { AuthPage } from '@/pages/auth';
import { CartPage } from '@/pages/cart';
import { CatalogPage } from '@/pages/catalog';
import { CheckoutPage } from '@/pages/checkout';
import { MarketplacePage } from '@/pages/marketplace';
import { NotFoundPage } from '@/pages/not-found';
import { OrderPage, OrdersPage } from '@/pages/orders';
import { ProductDetailPage } from '@/pages/product-detail';

import { AuthLayout } from '../layout/AuthLayout';
import { CheckoutLayout } from '../layout/CheckoutLayout';
import { MarketplaceLayout } from '../layout/MarketplaceLayout';
import { routes } from './routes';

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
        <Route path={routes.product} element={<ProductDetailPage homeTo={routes.home} />} />
        <Route path={routes.cart} element={<CartPage />} />
        <Route path={routes.notFound} element={<NotFoundPage homeTo={routes.home} />} />
      </Route>
    </Routes>
  );
}
