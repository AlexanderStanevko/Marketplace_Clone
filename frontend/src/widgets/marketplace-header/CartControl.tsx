import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { cartPath, useCart } from '@/features/cart';
import { CartIcon } from '@/shared/ui';

import styles from './AccountControl.module.css';
import icons from './HeaderIcons.module.css';

export function CartControl() {
  const { t } = useTranslation('cart');
  const { t: shell } = useTranslation('shell');
  const { quantity } = useCart();
  return (
    <Link
      className={styles.control}
      to={cartPath}
      aria-label={quantity ? t('cartCount', { count: quantity }) : shell('cart')}
    >
      <CartIcon className={icons.cart ?? ''} />
      <span className={styles.label}>{shell('cart')}</span>
      {quantity > 0 && (
        <span className={styles.count} aria-hidden="true">
          {quantity}
        </span>
      )}
    </Link>
  );
}
