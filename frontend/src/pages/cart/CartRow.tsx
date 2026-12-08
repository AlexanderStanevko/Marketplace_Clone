import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { formatMoney, productPath, settlementCurrency } from '@/entities/product';
import { availableIssue } from '@/features/cart';
import { Artwork, Button } from '@/shared/ui';

import type { CartRowProps } from './CartRow.types';

import styles from './CartPage.module.css';

export function CartRow({ line, limit, disabled, onQuantity, onRemove }: CartRowProps) {
  const { t, i18n } = useTranslation('cart');
  const { product, seller, quantity } = line;
  const name = product?.name ?? t('missingProduct');
  const href = product && productPath(product.slug);
  const money = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: settlementCurrency }, i18n.language);
  const available = line.availability === availableIssue;
  return (
    <li className={styles.row}>
      {product && <Artwork className={styles.art} path={product.imageUrl} alt="" />}
      <div className={styles.description}>
        <h2>{href ? <Link to={href}>{name}</Link> : name}</h2>
        {product && (
          <p>{t('platformRegion', { platform: product.platform, region: product.region })}</p>
        )}
        {seller && <p>{t('seller', { name: seller })}</p>}
        <p className={available ? styles.available : styles.warning}>
          {t(`issue.${line.availability}`)}
        </p>
        {line.priceChanged && line.initialPriceMinor !== null && (
          <p className={styles.warning}>
            {t('priceChanged', { price: money(line.initialPriceMinor) })}
          </p>
        )}
      </div>
      <div className={styles.lineActions}>
        <strong>{line.lineTotalMinor === null ? t('noPrice') : money(line.lineTotalMinor)}</strong>
        {line.unitPriceMinor !== null && (
          <span>{t('unitPrice', { price: money(line.unitPriceMinor) })}</span>
        )}
        <div className={styles.quantity}>
          <Button
            variant="quiet"
            aria-label={t('decrease', { product: name })}
            disabled={disabled || quantity <= 1}
            onClick={() => onQuantity(quantity - 1)}
            className={styles.iconOnly}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16">
              <path d="M3 8h10" />
            </svg>
          </Button>
          <output aria-label={t('quantity', { product: name })}>{quantity}</output>
          <Button
            variant="quiet"
            aria-label={t('increase', { product: name })}
            disabled={disabled || !available || quantity >= Math.min(limit, line.availableQuantity)}
            onClick={() => onQuantity(quantity + 1)}
            className={styles.iconOnly}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16">
              <path d="M3 8h10M8 3v10" />
            </svg>
          </Button>
          <Button
            variant="quiet"
            aria-label={t('remove', { product: name })}
            disabled={disabled}
            onClick={onRemove}
            className={`${styles.iconOnly} ${styles.remove}`}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16">
              <path d="M2 4h12M6 4V2h4v2M4 4l1 10h6l1-10M7 6v5m2-5v5" />
            </svg>
          </Button>
        </div>
      </div>
    </li>
  );
}
