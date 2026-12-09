import { useTranslation } from 'react-i18next';

import { PackageIcon } from '@/shared/ui';

import type { SellerStockProps } from './detail.types';

import styles from './SellerStock.module.css';

export function SellerStock({ id, quantity }: SellerStockProps) {
  const { t } = useTranslation('product');
  return (
    <span id={id} className={styles.stock}>
      <PackageIcon />
      {t('stock', { count: quantity })}
    </span>
  );
}
