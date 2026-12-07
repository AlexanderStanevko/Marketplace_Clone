import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';

import { MarketplaceFooter } from '@/widgets/marketplace-footer';
import { MarketplaceHeader } from '@/widgets/marketplace-header';

import { routes } from '../router/routes';

import styles from './MarketplaceLayout.module.css';

const mainContentId = 'main-content';

export function MarketplaceLayout() {
  const { t } = useTranslation('shell');
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previous.current !== pathname) {
      previous.current = pathname;
      main.current?.focus();
    }
  }, [pathname]);

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href={`#${mainContentId}`}>
        {t('skipLink')}
      </a>
      <MarketplaceHeader homeTo={routes.home} />
      <main className={styles.main} id={mainContentId} ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <MarketplaceFooter homeTo={routes.home} />
    </div>
  );
}
