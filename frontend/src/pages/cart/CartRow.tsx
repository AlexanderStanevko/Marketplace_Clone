import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { productPath, settlementCurrency, snapshotReferenceLabel } from '@/entities/product';
import { availableIssue, useCartMutation } from '@/features/cart';
import { usePriceFormat } from '@/shared/currency';
import { getApiErrorKey } from '@/shared/i18n';
import { Artwork, Button } from '@/shared/ui';

import type { CartRowProps } from './CartRow.types';

import styles from './CartPage.module.css';

export function CartRow({ line, limit, disabled }: CartRowProps) {
  const { t } = useTranslation('cart');
  const { t: catalog } = useTranslation('catalog');
  const prices = usePriceFormat();
  const { t: errorText } = useTranslation('errors');
  const mutation = useCartMutation();
  const { offerId, product, seller, quantity } = line;
  const controlsDisabled = disabled || mutation.isPending;
  const name = product?.name ?? t('missingProduct');
  const href = product && productPath(product.slug);
  const money = (amountMinor: number) =>
    prices.display({ amountMinor, currency: settlementCurrency });
  const available = line.availability === availableIssue;
  function setQuantity(next: number) {
    mutation.mutate({ kind: 'set', offerId, quantity: next });
  }
  return (
    <li className={styles.row} aria-busy={mutation.isPending}>
      {product && <Artwork className={styles.art} path={product.imageUrl} alt="" />}
      <div className={styles.description}>
        <h2>{href ? <Link to={href}>{name}</Link> : name}</h2>
        {product && (
          <p>
            {t('platformRegion', {
              platform: snapshotReferenceLabel(product.platform, 'platform', catalog),
              region: snapshotReferenceLabel(product.region, 'region', catalog),
            })}
          </p>
        )}
        {seller && <p>{t('seller', { name: seller })}</p>}
        <p className={available ? styles.available : styles.unavailable}>
          {t(`issue.${line.availability}`)}
        </p>
        {line.priceChanged && line.initialPriceMinor !== null && (
          <p className={styles.warning}>
            {t('priceChanged', { price: money(line.initialPriceMinor) })}
          </p>
        )}
        {mutation.error && (
          <p role="alert" className={styles.warning}>
            {errorText(getApiErrorKey(mutation.error))}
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
            disabled={controlsDisabled || quantity <= 1}
            onClick={() => setQuantity(quantity - 1)}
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
            disabled={
              controlsDisabled || !available || quantity >= Math.min(limit, line.availableQuantity)
            }
            onClick={() => setQuantity(quantity + 1)}
            className={styles.iconOnly}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16">
              <path d="M3 8h10M8 3v10" />
            </svg>
          </Button>
          <Button
            variant="quiet"
            aria-label={t('remove', { product: name })}
            disabled={controlsDisabled}
            onClick={() => mutation.mutate({ kind: 'remove', offerId })}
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
