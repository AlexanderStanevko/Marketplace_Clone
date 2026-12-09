import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';

import { ProductSearch } from '@/features/product-search';
import { Container, SearchIcon } from '@/shared/ui';

import { AccountControl } from './AccountControl';
import { CartControl } from './CartControl';
import { LanguageCurrencyControl } from './LanguageCurrencyControl';
import type { MarketplaceHeaderProps } from './MarketplaceHeader.types';

import styles from './MarketplaceHeader.module.css';

export function MarketplaceHeader({
  homeTo,
  catalogTo,
  cartQuantity,
  cartRef,
}: MarketplaceHeaderProps) {
  const { t } = useTranslation('shell');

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
          <ProductSearch catalogTo={catalogTo} icon={<SearchIcon />} />
        </div>
        <div className={styles.actions}>
          <CartControl quantity={cartQuantity} linkRef={cartRef} />
          <AccountControl />
          <LanguageCurrencyControl />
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
        </div>
      </Container>
    </header>
  );
}
