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
  const { pathname, search } = useLocation();
  const location = pathname + search;
  const previous = useRef(location);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previous.current !== location) {
      previous.current = location;
      if (!main.current?.contains(document.activeElement)) {
        main.current?.focus();
      }
    }
  }, [location]);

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
