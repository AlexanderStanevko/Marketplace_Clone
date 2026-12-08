import { useTranslation } from 'react-i18next';

import styles from './OrdersPage.module.css';

export function OrderStatus() {
  const { t } = useTranslation('checkout');
  return (
    <span className={styles.status}>
      <span className={styles.check} aria-hidden="true" />
      {t('completed')}
    </span>
  );
}
