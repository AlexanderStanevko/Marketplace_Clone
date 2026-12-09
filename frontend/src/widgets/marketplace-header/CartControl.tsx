import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { cartPath } from '@/features/cart';
import { CartIcon } from '@/shared/ui';

import type { CartControlProps } from './MarketplaceHeader.types';

import styles from './HeaderControls.module.css';

export function CartControl({ quantity, linkRef, floating = false }: CartControlProps) {
  const { t } = useTranslation('cart');
  const { t: shell } = useTranslation('shell');
  const count = quantity ? t('cartCount', { count: quantity }) : undefined;
  const label = shell('cart');
  return (
    <Link
      ref={linkRef}
      className={floating ? `${styles.control} ${styles.floating}` : styles.control}
      data-visible={floating ? false : undefined}
      to={cartPath}
      aria-label={floating ? label : (count ?? label)}
      aria-description={floating ? count : undefined}
      tabIndex={floating ? -1 : undefined}
      title={floating ? t('view') : label}
    >
      <CartIcon />
      {quantity > 0 && (
        <span className={styles.count} aria-hidden="true">
          {quantity}
        </span>
      )}
    </Link>
  );
}
