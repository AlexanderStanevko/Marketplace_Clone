import { useLayoutEffect, useRef } from 'react';
import { matchPath, NavigationType, Outlet, useLocation, useNavigationType } from 'react-router';

import { useCart } from '@/features/cart';
import { MarketplaceFooter } from '@/widgets/marketplace-footer';
import { FloatingCart, MarketplaceHeader } from '@/widgets/marketplace-header';

import { routes } from '../router/routes';

import styles from './MarketplaceLayout.module.css';

const shoppingRoutes = [routes.home, routes.catalog, routes.product];

export function MarketplaceLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);
  const headerCart = useRef<HTMLAnchorElement>(null);
  const { quantity } = useCart();
  const shopping = shoppingRoutes.some((route) => matchPath(route, pathname));

  useLayoutEffect(() => {
    if (previousPath.current === pathname) {
      return;
    }
    previousPath.current = pathname;

    if (!main.current?.contains(document.activeElement)) {
      main.current?.focus({ preventScroll: true });
    }
    if (navigationType !== NavigationType.Pop) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, navigationType]);

  return (
    <div className={styles.shell}>
      <div className={styles.viewport}>
        <MarketplaceHeader
          homeTo={routes.home}
          catalogTo={routes.catalog}
          cartQuantity={quantity}
          cartRef={headerCart}
        />
        <main className={styles.main} ref={main} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <MarketplaceFooter homeTo={routes.home} />
      {shopping && (
        <FloatingCart key={pathname} quantity={quantity} primaryRef={headerCart} mainRef={main} />
      )}
    </div>
  );
}
