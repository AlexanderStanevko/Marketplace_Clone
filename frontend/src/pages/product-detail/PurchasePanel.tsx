import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { formatMoney, percentScale } from '@/entities/product';
import { Button } from '@/shared/ui';

import type { PurchasePanelProps } from './detail.types';
import { offerDiscount } from './offer-discount';
import { SellerFeedback } from './SellerFeedback';

import styles from './PurchasePanel.module.css';

export function PurchasePanel({ product, selected, selectionLost }: PurchasePanelProps) {
  const { t, i18n } = useTranslation('product');
  const unavailable = useId();
  const heading = useId();
  const language = i18n.language;
  const { price: minimum, referencePrice } = product;
  const discount = selected ? offerDiscount(selected.price, referencePrice) : null;
  const percent = new Intl.NumberFormat(language, { style: 'percent' });
  return (
    <aside className={styles.purchase} aria-labelledby={heading}>
      <h2 id={heading}>{t('purchase')}</h2>
      <div aria-live="polite" aria-atomic="true">
        {selected ? (
          <div className={styles.selection}>
            <p className={styles.price}>{formatMoney(selected.price, language)}</p>
            {referencePrice && discount !== null && (
              <p className={styles.reference}>
                <s>{t('referencePrice', { price: formatMoney(referencePrice, language) })}</s>
                {discount > 0 && (
                  <strong>
                    {t('offerDiscount', { percent: percent.format(discount / percentScale) })}
                  </strong>
                )}
              </p>
            )}
            {minimum && minimum.amountMinor < selected.price.amountMinor && (
              <p className={styles.minimum}>
                {t('minimum', { price: formatMoney(minimum, language) })}
              </p>
            )}
            <div className={styles.seller}>
              <p>{t('seller', { name: selected.seller.name })}</p>
              <SellerFeedback seller={selected.seller} />
              <strong className={styles.stock}>
                {t('stock', { count: selected.availableQuantity })}
              </strong>
            </div>
          </div>
        ) : (
          <p>
            {t(
              selectionLost
                ? 'selectionLost'
                : product.available
                  ? 'chooseSeller'
                  : 'priceUnavailable',
            )}
          </p>
        )}
      </div>
      <Button disabled aria-describedby={unavailable}>
        {t('addToCart')}
      </Button>
      <p className={styles.note} id={unavailable}>
        {t('cartUnavailable')}
      </p>
    </aside>
  );
}
