import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';

import { ProductSearch } from '@/features/product-search';
import { Container, IconButton } from '@/shared/ui';

import { AccountControl } from './AccountControl';
import type { MarketplaceHeaderProps } from './MarketplaceHeader.types';

import icons from './HeaderIcons.module.css';
import styles from './MarketplaceHeader.module.css';

export function MarketplaceHeader({ homeTo, catalogTo }: MarketplaceHeaderProps) {
  const { t } = useTranslation('shell');
  const statusId = useId();

  return (
    <header className={styles.header}>
      <Container className={styles.inner}>
        <Link
          className={styles.brand}
          to={homeTo}
          aria-label={t('brandHome', { brand: t('brand') })}
        >
          <span className={styles.mark} aria-hidden="true" />
          <span>{t('brand')}</span>
        </Link>
        <div className={styles.search}>
          <ProductSearch catalogTo={catalogTo} icon={<span className={icons.magnifier} />} />
        </div>
        <div className={styles.actions}>
          <IconButton
            label={t('cart')}
            icon={
              <svg
                className={icons.cart}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 3h3l3 13h11l3-9H6" />
                <circle cx="9" cy="21" r="1" />
                <circle cx="18" cy="21" r="1" />
              </svg>
            }
            aria-describedby={statusId}
            collapseLabelOnNarrowViewport
            disabled
          />
          <AccountControl />
        </div>
        <div className={styles.lower}>
          <nav className={styles.navigation} aria-label={t('navigationLabel')}>
            <NavLink className={styles.navigationLink ?? ''} to={homeTo} end>
              {t('marketplace')}
            </NavLink>
            <NavLink className={styles.navigationLink ?? ''} to={catalogTo} end>
              {t('catalog')}
            </NavLink>
          </nav>
          <p className={styles.status} id={statusId}>
            {t('controlsUnavailable')}
          </p>
        </div>
      </Container>
    </header>
  );
}
