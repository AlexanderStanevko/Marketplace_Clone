import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { NavigationType, Outlet, useLocation, useNavigationType } from 'react-router';

import { MarketplaceFooter } from '@/widgets/marketplace-footer';
import { MarketplaceHeader } from '@/widgets/marketplace-header';

import { routes } from '../router/routes';

import styles from './MarketplaceLayout.module.css';

const mainContentId = 'main-content';

export function MarketplaceLayout() {
  const { t } = useTranslation('shell');
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);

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
      <a className={styles.skipLink} href={`#${mainContentId}`}>
        {t('skipLink')}
      </a>
      <MarketplaceHeader homeTo={routes.home} catalogTo={routes.catalog} />
      <main className={styles.main} id={mainContentId} ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <MarketplaceFooter homeTo={routes.home} />
    </div>
  );
}
