import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { formatMoney } from '@/entities/product';

import type { OfferListProps } from './detail.types';
import { SellerFeedback } from './SellerFeedback';

import styles from './OfferList.module.css';

export function OfferList({ offers, hasMore, selectedId, onSelect }: OfferListProps) {
  const { t, i18n } = useTranslation('product');
  const group = useId();
  return (
    <section className={styles.offers}>
      <h2>{t('sellers')}</h2>
      {offers.length === 0 ? (
        <p>{t('noOffers')}</p>
      ) : (
        <fieldset className={styles.list}>
          <legend>{t('selectSeller')}</legend>
          {offers.every((offer) => !offer.purchasable) && <p>{t('onlySoldOut')}</p>}
          {offers.map(({ id, seller, price, purchasable, availableQuantity }) => (
            <label key={id} className={styles.offer} aria-labelledby={`${group}-${id}`}>
              <input
                type="radio"
                name={group}
                value={id}
                checked={selectedId === id}
                disabled={!purchasable}
                aria-describedby={`${group}-amount-${id}`}
                onChange={() => onSelect(id)}
              />
              <span className={styles.sellerIcon} aria-hidden="true" />
              <span className={styles.seller}>
                <strong id={`${group}-${id}`}>{seller.name}</strong>
                <SellerFeedback seller={seller} />
              </span>
              <span id={`${group}-amount-${id}`} className={styles.amount}>
                <strong>{formatMoney(price, i18n.language)}</strong>
                <span className={purchasable ? styles.stock : undefined}>
                  {purchasable ? t('stock', { count: availableQuantity }) : t('soldOut')}
                </span>
              </span>
              <span className={styles.action} aria-hidden="true">
                {t(
                  purchasable
                    ? selectedId === id
                      ? 'selectedOffer'
                      : 'selectOffer'
                    : 'offerUnavailable',
                )}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {hasMore && <p>{t('moreOffers', { count: offers.length })}</p>}
    </section>
  );
}
