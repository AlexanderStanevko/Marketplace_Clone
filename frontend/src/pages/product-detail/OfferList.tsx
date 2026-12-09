import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { usePriceFormat } from '@/shared/currency';

import type { OfferListProps } from './detail.types';
import { SellerFeedback } from './SellerFeedback';

import styles from './OfferList.module.css';

export function OfferList({ offers, hasMore, selectedId, onSelect, pending }: OfferListProps) {
  const { t } = useTranslation('product');
  const prices = usePriceFormat();
  const group = useId();
  if (offers.length === 0) {
    return null;
  }

  return (
    <section className={styles.offers} aria-busy={pending}>
      <h2 id={group}>{t('sellers')}</h2>
      <fieldset className={styles.list} aria-labelledby={group} inert={pending}>
        {offers.map(({ id, seller, price, purchasable, availableQuantity }) => {
          const amount = `${group}-amount-${id}`;
          const status = `${group}-status-${id}`;
          return (
            <label key={id} className={styles.offer}>
              <input
                type="radio"
                name={group}
                value={id}
                checked={selectedId === id}
                disabled={!purchasable}
                aria-labelledby={`${group}-${id}`}
                aria-describedby={`${amount} ${status}`}
                onChange={() => onSelect(id)}
              />
              <span className={styles.seller}>
                <span className={styles.sellerIcon} aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  >
                    <path d="M5 10v10h14V10M3 10l2-6h14l2 6H3Zm7 10v-6h4v6" />
                  </svg>
                </span>
                <span className={styles.sellerDetails}>
                  <strong id={`${group}-${id}`}>{seller.name}</strong>
                  <SellerFeedback seller={seller} />
                  {purchasable && (
                    <span id={status} className={styles.stock}>
                      {t('stock', { count: availableQuantity })}
                    </span>
                  )}
                </span>
              </span>
              <span className={styles.commerce}>
                <strong id={amount} className={styles.amount}>
                  {prices.display(price)}
                </strong>
                <span
                  id={purchasable ? undefined : status}
                  className={styles.action}
                  aria-hidden={purchasable}
                >
                  {t(
                    purchasable ? (selectedId === id ? 'selectedOffer' : 'selectOffer') : 'soldOut',
                  )}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      {hasMore && <p>{t('moreOffers', { count: offers.length })}</p>}
    </section>
  );
}
