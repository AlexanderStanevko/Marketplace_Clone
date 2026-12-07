import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';

import { Container, IconButton, Input } from '@/shared/ui';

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
          <Input
            type="search"
            label={t('searchLabel')}
            placeholder={t('searchPlaceholder')}
            leadingIcon={<span className={icons.magnifier} />}
            aria-describedby={statusId}
            className={styles.searchInput}
            disabled
          />
        </div>
        <div className={styles.actions}>
          <IconButton
            label={t('account')}
            icon={<span className={icons.person} />}
            aria-describedby={statusId}
            collapseLabelOnNarrowViewport
            disabled
          />
          <IconButton
            label={t('cart')}
            icon={<span className={icons.cart} />}
            aria-describedby={statusId}
            collapseLabelOnNarrowViewport
            disabled
          />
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
