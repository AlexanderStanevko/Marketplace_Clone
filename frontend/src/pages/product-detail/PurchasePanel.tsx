import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { percentScale } from '@/entities/product';
import { AddToCart } from '@/features/cart';
import { usePriceFormat } from '@/shared/currency';
import { localeForLanguage } from '@/shared/i18n';
import { RequestState } from '@/shared/ui';

import type { PurchasePanelProps } from './detail.types';
import { offerDiscount } from './offer-discount';
import { SellerFeedback } from './SellerFeedback';

import styles from './PurchasePanel.module.css';

export function PurchasePanel({
  product,
  selected,
  selectionLost,
  pending,
  pricesVary,
  hasOffers,
}: PurchasePanelProps) {
  const { t, i18n } = useTranslation('product');
  const heading = useId();
  const unavailableDescription = `${heading}-unavailable`;
  const language = localeForLanguage(i18n.language);
  const prices = usePriceFormat();
  const { price: minimum, referencePrice } = product;
  const discount = selected ? offerDiscount(selected.price, referencePrice) : null;
  const percent = new Intl.NumberFormat(language, { style: 'percent' });
  return (
    <aside className={styles.purchase} aria-labelledby={heading}>
      <h2 id={heading}>{t('purchase')}</h2>
      <div className={styles.body}>
        <div className={styles.actions} inert={pending}>
          <div aria-live="polite" aria-atomic="true">
            {selected ? (
              <div className={styles.selection}>
                <p className={styles.price}>{prices.display(selected.price)}</p>
                {referencePrice && (
                  <p className={`${styles.reference} ${styles.priceNote}`}>
                    {discount !== null && (
                      <>
                        <s>{t('referencePrice', { price: prices.display(referencePrice) })}</s>
                        {discount > 0 && (
                          <strong>
                            {t('offerDiscount', {
                              percent: percent.format(discount / percentScale),
                            })}
                          </strong>
                        )}
                      </>
                    )}
                  </p>
                )}
                {pricesVary && minimum && (
                  <p className={styles.priceNote}>
                    {minimum.amountMinor < selected.price.amountMinor &&
                      t('minimum', { price: prices.display(minimum) })}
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
              <p id={unavailableDescription} className={styles.unavailable}>
                {t(
                  selectionLost
                    ? 'selectionLost'
                    : product.available
                      ? 'chooseSeller'
                      : hasOffers
                        ? 'noStock'
                        : 'noOffers',
                )}
              </p>
            )}
          </div>
          <AddToCart
            key={selected?.id}
            offerId={selected?.id}
            availableQuantity={selected?.availableQuantity}
            unavailableDescriptionId={selected ? undefined : unavailableDescription}
          />
        </div>
        {pending && <RequestState kind="loading" />}
      </div>
    </aside>
  );
}
